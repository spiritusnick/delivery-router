// Route ordering. Google does the real work when a key is set; localRoute() is the
// no-account fallback used by the demo.
export const MAX_WAYPOINTS = 23; // Google allows 25 per request, less with origin and destination

const RAD = Math.PI / 180;
export function miles(a, b) {
  const dLat = (b.lat - a.lat) * RAD;
  const dLng = (b.lng - a.lng) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * 3959 * Math.asin(Math.sqrt(h));
}

const pathMiles = (pts) => pts.slice(1).reduce((sum, p, i) => sum + miles(pts[i], p), 0);

// Nearest neighbour, then 2-opt: keep reversing stretches of the route while that shortens it.
export function localRoute(stops, start, end) {
  const left = [...stops];
  let order = [];
  let here = start;
  while (left.length) {
    let best = 0;
    left.forEach((s, i) => { if (miles(here, s) < miles(here, left[best])) best = i; });
    here = left.splice(best, 1)[0];
    order.push(here);
  }
  for (let improved = true; improved;) {
    improved = false;
    for (let i = 0; i < order.length - 1; i++) {
      for (let j = i + 1; j < order.length; j++) {
        const next = [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)];
        if (pathMiles([start, ...next, end]) < pathMiles([start, ...order, end]) - 1e-9) {
          order = next;
          improved = true;
        }
      }
    }
  }
  const pts = [start, ...order, end];
  const legs = pts.slice(1).map((p, i) => {
    const mi = miles(pts[i], p) * 1.3; // streets are longer than straight lines
    const seconds = Math.round((mi / 25) * 3600);
    return {
      distance: { value: mi * 1609.34, text: `${mi.toFixed(1)} mi` },
      duration: { value: seconds, text: `${Math.max(1, Math.round(seconds / 60))} min` }
    };
  });
  return { order, legs };
}

async function askGoogle(stops, start, end, key, fetchFn) {
  const at = (p) => `${p.lat},${p.lng}`;
  const url = new URL('https://maps.googleapis.com/maps/api/directions/json');
  url.searchParams.set('origin', at(start));
  url.searchParams.set('destination', at(end));
  if (stops.length) url.searchParams.set('waypoints', ['optimize:true', ...stops.map(at)].join('|'));
  url.searchParams.set('key', key);
  const data = await (await fetchFn(url)).json();
  if (data.status !== 'OK') throw new Error(`Google Directions: ${data.status}`);
  const route = data.routes[0];
  return { order: (route.waypoint_order || []).map((i) => stops[i]), legs: route.legs };
}

// Longer routes go out in chunks, nearest first. Each chunk but the last ends at its own
// farthest stop, which is the destination and not also a waypoint. That keeps exactly one leg per stop.
export async function googleRoute(stops, start, end, key, fetchFn = fetch) {
  const sorted = stops.length > MAX_WAYPOINTS
    ? [...stops].sort((a, b) => miles(start, a) - miles(start, b))
    : stops;
  const order = [];
  const legs = [];
  let from = start;
  for (let i = 0; i < sorted.length; i += MAX_WAYPOINTS) {
    const chunk = sorted.slice(i, i + MAX_WAYPOINTS);
    const last = i + MAX_WAYPOINTS >= sorted.length;
    const tail = last ? null : chunk.pop();
    const part = await askGoogle(chunk, from, last ? end : tail, key, fetchFn);
    order.push(...part.order, ...(tail ? [tail] : []));
    legs.push(...part.legs);
    from = order[order.length - 1];
  }
  return { order, legs };
}

const clock = (ms) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function withTimes({ order, legs }, startMs, minutesPerStop = 3) {
  let now = startMs;
  const stops = order.map((stop, i) => {
    now += legs[i].duration.value * 1000;
    const out = { ...stop, stop_number: i + 1, eta: clock(now), drive_time: legs[i].duration.text, distance: legs[i].distance.text };
    now += minutesPerStop * 60000;
    return out;
  });
  now += legs[order.length].duration.value * 1000;
  const minutes = Math.round((now - startMs) / 60000);
  return {
    optimizedStops: stops,
    summary: {
      totalMiles: legs.reduce((sum, l) => sum + l.distance.value, 0) / 1609.34,
      totalTime: minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`,
      totalStops: stops.length,
      estimatedReturn: clock(now)
    }
  };
}
