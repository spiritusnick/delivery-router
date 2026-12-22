// Set these in client/.env. The defaults are a Chicago landmark for the demo.
const env = import.meta.env;
export const SHOP_NAME = env.VITE_SHOP_NAME || 'Demo Coffee';
export const HQ_ADDRESS = env.VITE_HQ_ADDRESS || '78 E Washington St, Chicago, IL';
export const HQ_COORDS = { lat: Number(env.VITE_HQ_LAT || 41.8838), lng: Number(env.VITE_HQ_LNG || -87.6249) };
export const DELIVERY_RADIUS_MILES = Number(env.VITE_RADIUS_MILES || 6);

export const MARKER_COLORS = { delivery: '#000000', extra: '#6B7280', hq: '#374151' };
