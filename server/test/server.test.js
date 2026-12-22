import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createStore } from '../src/store.js';
import { googleRoute, localRoute, miles, withTimes } from '../src/optimize.js';
import { fetchOrders } from '../src/shopify.js';
import { demoOrders } from '../src/demo.js';

const HQ = { lat: 41.8838, lng: -87.6249 };
const leg = (s = 60) => ({ distance: { value: 1000, text: '' }, duration: { value: s, text: '' } });

async function serve(env, fn) {
  const server = createApp({ env, store: createStore(':memory:') }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  try { await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); }
}
const post = (url, body, headers = {}) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('local route keeps every stop and beats the order they came in', () => {
  const { order, legs } = localRoute(demoOrders, HQ, HQ);
  assert.deepEqual(order.map((o) => o.order_id).sort(), demoOrders.map((o) => o.order_id));
  assert.equal(legs.length, demoOrders.length + 1);
  const len = (list) => [HQ, ...list, HQ].slice(1).reduce((sum, p, i) => sum + miles([HQ, ...list, HQ][i], p), 0);
  assert.ok(len(order) < len(demoOrders));
});

test('long Google routes keep one leg per stop across chunks', async () => {
  const stops = Array.from({ length: 60 }, (_, i) => ({ id: i, lat: 41.8 + i / 1000, lng: -87.6 }));
  const fake = async (url) => {
    const n = (url.searchParams.get('waypoints') || 'x').split('|').length - 1;
    assert.ok(n <= 23);
    return { json: async () => ({ status: 'OK', routes: [{ waypoint_order: [...Array(n).keys()].reverse(), legs: Array.from({ length: n + 1 }, () => leg()) }] }) };
  };
  const route = await googleRoute(stops, HQ, HQ, 'k', fake);
  assert.equal(route.legs.length, 61);
  assert.equal(new Set(route.order.map((s) => s.id)).size, 60);
});

test('arrival times include time spent at each stop', () => {
  const start = new Date(2026, 0, 5, 9, 0).getTime();
  const { optimizedStops, summary } = withTimes({ order: [{}, {}], legs: [leg(600), leg(600), leg(600)] }, start, 5);
  assert.deepEqual(optimizedStops.map((s) => s.eta), ['9:10 AM', '9:25 AM']);
  assert.equal(summary.estimatedReturn, '9:40 AM');
});

test('customer data needs the password; a driver link does not', async () => {
  await serve({ ADMIN_PASSWORD: 'open sesame' }, async (base) => {
    const auth = { Authorization: `Basic ${Buffer.from('me:open sesame').toString('base64')}` };
    for (const path of ['/', '/api/orders', '/api/geocode?address=x', '/api/routes/optimize']) assert.equal((await fetch(base + path)).status, 401, path);
    assert.equal((await post(`${base}/api/routes/share`, { stops: [HQ] })).status, 401);
    assert.equal((await fetch(`${base}/api/orders`, { headers: { Authorization: `Basic ${Buffer.from('me:wrong').toString('base64')}` } })).status, 401);
    assert.equal((await fetch(`${base}/api/orders`, { headers: auth })).status, 200);
    const { routeId } = await (await post(`${base}/api/routes/share`, { stops: [HQ] }, auth)).json();
    assert.equal((await fetch(`${base}/api/routes/${routeId}`)).status, 200);
  });
});

test('a real store will not start without a password', () => {
  assert.throws(() => createApp({ env: { SHOPIFY_STORE_URL: 'x', SHOPIFY_ACCESS_TOKEN: 'y', GOOGLE_MAPS_API_KEY: 'z' } }), /ADMIN_PASSWORD/);
});

test('bad input is refused', async () => {
  await serve({}, async (base) => {
    assert.equal((await post(`${base}/api/routes/optimize`, { stops: [{ lat: 'x' }], startCoords: HQ, endCoords: HQ })).status, 400);
    assert.equal((await post(`${base}/api/routes/optimize`, {})).status, 400);
    const ok = await (await post(`${base}/api/routes/optimize`, { stops: demoOrders, startCoords: HQ, endCoords: HQ })).json();
    assert.equal(ok.optimizedStops.length, demoOrders.length);
  });
});

test('shared routes delete themselves after a week', () => {
  let now = 0;
  const store = createStore(':memory:', { now: () => now });
  store.save('abc', { stops: [] });
  now = 6 * 86400000; assert.ok(store.get('abc'));
  now = 8 * 86400000; assert.equal(store.get('abc'), null);
});

test('cancelled, refunded and pickup orders are left out', async () => {
  const a = { first_name: 'A', last_name: 'B', address1: '1 X St', city: 'Y', province_code: 'IL', zip: '1' };
  const orders = [{ id: 1, shipping_address: a }, { id: 2, shipping_address: a, cancelled_at: 'x' }, { id: 3, shipping_address: a, financial_status: 'refunded' }, { id: 4 }];
  const got = await fetchOrders({ SHOPIFY_STORE_URL: 'https://s/', SHOPIFY_ACCESS_TOKEN: 't' }, async () => ({ ok: true, json: async () => ({ orders }) }));
  assert.deepEqual(got.map((o) => o.order_id), [1]);
});
