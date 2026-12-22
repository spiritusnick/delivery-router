// Google Maps links take an origin, a destination and about 8 stops between them.
// Split a long route into links that pick up where the last one ended.
export const MAX_BETWEEN = 8;

export function splitLegs(points, { start, end } = {}) {
  if (!points.length) return [];
  const all = [...(start ? [start] : []), ...points, ...(end ? [end] : [])];
  const offset = start ? 0 : 1; // stop number of all[0]
  if (all.length === 1) return [{ origin: null, destination: all[0], between: [], from: 1, to: 1 }];
  const legs = [];
  for (let i = 0; i < all.length - 1; i += MAX_BETWEEN + 1) {
    const part = all.slice(i, i + MAX_BETWEEN + 2);
    legs.push({
      origin: part[0],
      destination: part[part.length - 1],
      between: part.slice(1, -1),
      from: Math.max(1, i + offset),
      to: Math.min(points.length, i + part.length - 1 + offset)
    });
  }
  return legs;
}

export function mapsUrl(leg) {
  const url = new URL('https://www.google.com/maps/dir/?api=1&travelmode=driving');
  if (leg.origin) url.searchParams.set('origin', leg.origin);
  url.searchParams.set('destination', leg.destination);
  if (leg.between.length) url.searchParams.set('waypoints', leg.between.join('|'));
  return url.href;
}
