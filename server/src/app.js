import express from 'express';
import { existsSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';
import { requirePassword } from './auth.js';
import { demoGeocode, demoOrders } from './demo.js';
import { fetchOrders } from './shopify.js';
import { googleRoute, localRoute, withTimes } from './optimize.js';

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '../../client/dist');
const isPoint = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
const MAX_STOPS = 150;

export function createApp({ env, store }) {
  const live = Boolean(env.SHOPIFY_STORE_URL && env.SHOPIFY_ACCESS_TOKEN);
  const mapsKey = env.GOOGLE_MAPS_API_KEY;
  if (live && !env.ADMIN_PASSWORD) throw new Error('Set ADMIN_PASSWORD before connecting a real store.');
  if (live && !mapsKey) throw new Error('Set GOOGLE_MAPS_API_KEY before connecting a real store.');

  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' });
    next();
  });
  if (env.ADMIN_PASSWORD) app.use(requirePassword(env.ADMIN_PASSWORD));
  app.use(express.json({ limit: '300kb' }));

  const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
    console.error(err.message);
    res.status(502).json({ error: 'That did not work. The server log has the reason.' });
  });

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.get('/api/orders', wrap(async (req, res) => {
    const orders = live ? await fetchOrders(env) : demoOrders;
    res.json({ orders, demo: !live });
  }));

  app.get('/api/geocode', wrap(async (req, res) => {
    const address = String(req.query.address || '').slice(0, 300);
    if (!address) return res.status(400).json({ error: 'Address is required' });
    if (!mapsKey) {
      const hit = demoGeocode(address);
      return hit ? res.json(hit) : res.status(404).json({ error: 'The demo only knows its sample addresses' });
    }
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('address', address);
    url.searchParams.set('key', mapsKey);
    const data = await (await fetch(url)).json();
    const hit = data.status === 'OK' && data.results?.[0];
    if (!hit) return res.status(404).json({ error: 'Address not found' });
    res.json({ ...hit.geometry.location, formatted_address: hit.formatted_address });
  }));

  app.post('/api/routes/optimize', wrap(async (req, res) => {
    const { stops, startCoords, endCoords, startTime } = req.body || {};
    if (!Array.isArray(stops) || !stops.length || stops.length > MAX_STOPS || !stops.every(isPoint)) {
      return res.status(400).json({ error: `Send 1 to ${MAX_STOPS} stops with coordinates` });
    }
    if (!isPoint(startCoords) || !isPoint(endCoords)) return res.status(400).json({ error: 'Start and end are required' });
    const at = startTime ? Date.parse(startTime) : Date.now();
    if (Number.isNaN(at)) return res.status(400).json({ error: 'Bad start time' });
    const route = mapsKey
      ? await googleRoute(stops, startCoords, endCoords, mapsKey)
      : localRoute(stops, startCoords, endCoords);
    res.json(withTimes(route, at));
  }));

  app.post('/api/routes/share', wrap(async (req, res) => {
    const { stops, routeSettings, summary } = req.body || {};
    if (!Array.isArray(stops) || !stops.length || stops.length > MAX_STOPS) return res.status(400).json({ error: 'Stops are required' });
    const routeId = nanoid(21);
    store.save(routeId, { stops, routeSettings, summary });
    res.json({ routeId });
  }));

  app.get('/api/routes/:routeId', wrap(async (req, res) => {
    const route = store.get(req.params.routeId);
    return route ? res.json(route) : res.status(404).json({ error: 'This route link has expired' });
  }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  if (existsSync(DIST)) {
    app.use(express.static(DIST));
    app.get('*', (req, res) => res.sendFile(join(DIST, 'index.html')));
  }
  return app;
}
