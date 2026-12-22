// A plain drawing of the route, used when no Google Maps key is set.
function RouteSketch({ stops, hqCoords, routeSettings }) {
  const start = routeSettings?.startCoords || hqCoords;
  const end = routeSettings?.endCoords || hqCoords;
  const pts = [start, ...stops, end];
  const squeeze = Math.cos((start.lat * Math.PI) / 180);
  const xs = pts.map((p) => p.lng * squeeze);
  const ys = pts.map((p) => -p.lat);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY) || 1;
  const place = (p) => [60 + ((p.lng * squeeze - minX) / span) * 480, 60 + ((-p.lat - minY) / span) * 480];
  const routed = stops.some((s) => s.stop_number);
  return (
    <svg viewBox="0 0 600 600" className="w-full h-full bg-gray-50" role="img" aria-label="Sketch of the route">
      {routed && <polyline points={pts.map((p) => place(p).join(',')).join(' ')} fill="none" stroke="#000" strokeWidth="3" strokeLinejoin="round" />}
      <rect x={place(start)[0] - 11} y={place(start)[1] - 11} width="22" height="22" rx="4" fill="#374151" stroke="#fff" strokeWidth="2" />
      {stops.map((s, i) => {
        const [x, y] = place(s);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="15" fill={s.type === 'extra' ? '#6B7280' : '#000'} stroke="#fff" strokeWidth="2" />
            <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">{i + 1}</text>
          </g>
        );
      })}
      <text x="16" y="586" fontSize="14" fill="#6B7280">Sketch only. Add a Google Maps key for the real map.</text>
    </svg>
  );
}

export default RouteSketch;
