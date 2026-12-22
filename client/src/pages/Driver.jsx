import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Map from '../components/Map';
import StopCard from '../components/StopCard';
import { HQ_ADDRESS, HQ_COORDS, DELIVERY_RADIUS_MILES } from '../utils/constants';
import { mapsUrl, splitLegs } from '../utils/legs';


function Driver() {
  const { routeId } = useParams();
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [includeHQ, setIncludeHQ] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  useEffect(() => {
    const fetchRoute = async () => {
      try {
        const res = await fetch(`/api/routes/${routeId}`);
        if (!res.ok) throw new Error('This route link has expired');
        const data = await res.json();
        setRoute(data);
        setCustomStart(data.routeSettings?.startAddress || HQ_ADDRESS);
        setCustomEnd(data.routeSettings?.endAddress || HQ_ADDRESS);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchRoute();
  }, [routeId]);

  const getRouteLegs = () => splitLegs((route?.stops || []).map((s) => s.address_formatted),
    includeHQ ? { start: customStart, end: customEnd } : {});

  const openLegInGoogleMaps = (leg) => window.open(mapsUrl(leg), '_blank', 'noopener');

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-lg text-gray-600">Loading route...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-lg text-gray-600">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-black text-white px-4 py-3 sticky top-0 z-10">
        <h1 className="text-xl font-bold text-center">Delivery Route</h1>
        {route?.summary && (
          <div className="flex justify-center gap-6 mt-2 text-sm">
            <span>{route.stops?.length} stops</span>
            <span>{route.summary.totalMiles?.toFixed(1)} mi</span>
            <span>{route.summary.totalTime}</span>
          </div>
        )}
      </header>

      {/* Navigation Controls */}
      <div className="bg-gray-50 border-b border-gray-200 px-4 py-3">
        {/* HQ Toggle */}
        <div className="flex items-center justify-between mb-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeHQ}
              onChange={(e) => setIncludeHQ(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            Include start/end address in Google Maps
          </label>
        </div>

        {/* Custom Start/End (only shown when includeHQ is true) */}
        {includeHQ && (
          <div className="space-y-2 mb-3">
            <input
              type="text"
              placeholder="Start address"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              placeholder="End address"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
        )}

        {/* Map Toggle */}
        <button
          onClick={() => setShowMap(!showMap)}
          className="w-full px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium text-sm mb-3"
        >
          {showMap ? 'Hide Map' : 'Show Map'}
        </button>

        {/* Google Maps Buttons */}
        {(() => {
          const legs = getRouteLegs();
          if (legs.length === 0) return null;

          if (legs.length === 1) {
            return (
              <button
                onClick={() => openLegInGoogleMaps(legs[0])}
                className="w-full px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-lg font-medium text-sm"
              >
                Open in Google Maps
              </button>
            );
          }

          return (
            <div className="space-y-2">
              <div className="text-sm text-gray-600 font-medium">
                Route split into {legs.length} legs (Google Maps limit)
              </div>
              {legs.map((leg, idx) => (
                <button
                  key={idx}
                  onClick={() => openLegInGoogleMaps(leg)}
                  className="w-full px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-lg font-medium text-sm"
                >
                  Open Leg {idx + 1}: Stops {leg.from}-{leg.to}
                </button>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Map (collapsible) */}
      {showMap && (
        <div className="h-64 border-b border-gray-200">
          <Map
            stops={route?.stops || []}
            hqCoords={HQ_COORDS}
            radiusMiles={DELIVERY_RADIUS_MILES}
            routeSettings={route?.routeSettings}
          />
        </div>
      )}

      {/* Delivery List */}
      <div className="p-4 space-y-3">
        {route?.stops?.map((stop, idx) => (
          <StopCard key={idx} stop={stop} number={idx + 1} />
        ))}
      </div>
    </div>
  );
}

export default Driver;
