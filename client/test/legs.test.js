import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_BETWEEN, mapsUrl, splitLegs } from '../src/utils/legs.js';

const pts = (n) => Array.from({ length: n }, (_, i) => `s${i + 1}`);
const walk = (legs) => [legs[0].origin, ...legs.flatMap((l) => [...l.between, l.destination])];

test('every stop is visited once, in order, at any length', () => {
  for (let n = 2; n <= 60; n++) {
    const plain = splitLegs(pts(n));
    assert.deepEqual(walk(plain), pts(n));
    const hq = splitLegs(pts(n), { start: 'HQ', end: 'HOME' });
    assert.deepEqual(walk(hq), ['HQ', ...pts(n), 'HOME']);
    for (const l of [...plain, ...hq]) assert.ok(l.between.length <= MAX_BETWEEN);
    assert.equal(plain.at(-1).to, n);
    assert.equal(hq.at(-1).to, n);
    assert.equal(hq[0].from, 1);
  }
});

test('one stop and no stops', () => {
  assert.deepEqual(splitLegs([]), []);
  assert.ok(!mapsUrl(splitLegs(['only'])[0]).includes('origin'));
});

test('addresses are escaped in the link', () => {
  const url = new URL(mapsUrl({ origin: '1 A&B St #2', destination: 'x', between: ['y', 'z'] }));
  assert.equal(url.searchParams.get('origin'), '1 A&B St #2');
  assert.equal(url.searchParams.get('waypoints'), 'y|z');
});
