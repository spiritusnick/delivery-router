import { useState } from 'react';
import Map from '../components/Map';
import DeliveryList from '../components/DeliveryList';
import RouteSettings from '../components/RouteSettings';
import AddStopModal from '../components/AddStopModal';
import { HQ_ADDRESS, HQ_COORDS, DELIVERY_RADIUS_MILES, SHOP_NAME } from '../utils/constants';
import { getDistanceMiles } from '../utils/distance';
import { mapsUrl, splitLegs } from '../utils/legs';


function Admin() {
  const [stops, setStops] = useState([]);
  const [outOfRadius, setOutOfRadius] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddStop, setShowAddStop] = useState(false);
  const [includeHQInMaps, setIncludeHQInMaps] = useState(false);
  const [routeSettings, setRouteSettings] = useState({
    startAddress: HQ_ADDRESS,
    endAddress: HQ_ADDRESS,
    startCoords: HQ_COORDS,
    endCoords: HQ_COORDS
  });
  const [routeSummary, setRouteSummary] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();

      if (data.error) {
        alert(`Error: ${data.error}`);
        return;
      }

      if (data.orders && data.orders.length > 0) {
        // Geocode orders and check radius
        const geocodedOrders = [];
        const outOfRadiusOrders = [];

        let notFound = 0;
        for (const order of data.orders) {
          if (!order.address_formatted) continue;

          try {
            const geoRes = await fetch(`/api/geocode?address=${encodeURIComponent(order.address_formatted)}`);
            const geoData = await geoRes.json();
            if (!geoRes.ok) notFound++;

            if (geoData.lat && geoData.lng) {
              const distance = getDistanceMiles(HQ_COORDS.lat, HQ_COORDS.lng, geoData.lat, geoData.lng);

              const stopData = {
                ...order,
                lat: geoData.lat,
                lng: geoData.lng,
                distance_from_hq: distance,
                type: 'delivery'
              };

              if (distance <= DELIVERY_RADIUS_MILES) {
                geocodedOrders.push(stopData);
              } else {
                outOfRadiusOrders.push(stopData);
              }
            }
          } catch {
            notFound++;
          }
        }

        setStops(geocodedOrders);
        setOutOfRadius(outOfRadiusOrders);
        alert(`Loaded ${geocodedOrders.length} deliveries. ${outOfRadiusOrders.length} out of radius.${notFound ? ` ${notFound} address${notFound === 1 ? '' : 'es'} could not be found.` : ''}`);
      } else {
        alert('No orders found');
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      alert('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const optimizeRoute = async () => {
    if (stops.length === 0) {
      alert('No stops to optimize');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/routes/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stops,
          startCoords: routeSettings.startCoords,
          endCoords: routeSettings.endCoords
        })
      });
      const data = await res.json();

      if (!res.ok) {
        alert(`Failed to optimize route: ${data.error || 'Unknown error'}`);
        return;
      }

      if (data.optimizedStops) {
        setStops(data.optimizedStops);
        setRouteSummary(data.summary);
        alert(`Route optimized! ${data.optimizedStops.length} stops, ${data.summary?.totalMiles?.toFixed(1)} miles`);
      } else {
        alert('No optimized route returned');
      }
    } catch (err) {
      console.error('Failed to optimize route:', err);
      alert(`Failed to optimize route: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const shareRoute = async () => {
    try {
      const res = await fetch('/api/routes/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stops,
          routeSettings,
          summary: routeSummary
        })
      });
      const data = await res.json();
      if (data.routeId) {
        // prompt() works everywhere; the clipboard needs https.
        window.prompt('Send this link to your driver. It stops working after 7 days.', `${window.location.origin}/driver/${data.routeId}`);
      } else {
        alert(data.error || 'Failed to share route');
      }
    } catch (err) {
      console.error('Failed to share route:', err);
    }
  };

  const at = (p) => `${p.lat},${p.lng}`;
  const getRouteLegs = () => splitLegs(stops.map(at), includeHQInMaps
    ? { start: at(routeSettings.startCoords), end: at(routeSettings.endCoords) } : {});

  const openLegInGoogleMaps = (leg) => window.open(mapsUrl(leg), '_blank', 'noopener');

  const openGoogleMaps = () => {
    const legs = getRouteLegs();
    if (legs.length === 0) {
      alert('No stops to create route');
      return;
    }
    if (legs.length === 1) {
      openLegInGoogleMaps(legs[0]);
    } else {
      alert(`Route has ${stops.length} stops and needs to be split into ${legs.length} legs. Use the individual leg buttons below.`);
    }
  };

  const copyGoogleMapsLink = async () => {
    const legs = getRouteLegs();
    if (legs.length === 0) {
      alert('No stops to create route');
      return;
    }

    if (legs.length === 1) {
      const mapsUrl = mapsUrl(legs[0]);
      try {
        await navigator.clipboard.writeText(mapsUrl);
        alert('Google Maps link copied to clipboard! Send this to your driver.');
      } catch {
        prompt('Copy this Google Maps link:', mapsUrl);
      }
    } else {
      // Copy all leg URLs
      const allUrls = legs.map((leg, idx) =>
        `Leg ${idx + 1} (Stops ${leg.from}-${leg.to}):\n${mapsUrl(leg)}`
      ).join('\n\n');

      try {
        await navigator.clipboard.writeText(allUrls);
        alert(`${legs.length} leg links copied to clipboard!`);
      } catch {
        prompt('Copy these Google Maps links:', allUrls);
      }
    }
  };

  const handleAddExtraStop = (stop) => {
    setStops(prev => [...prev, { ...stop, type: 'extra' }]);
    setShowAddStop(false);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-black text-white px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold">{SHOP_NAME} Delivery Router</h1>
          <div className="flex gap-3">
            <button
              onClick={fetchOrders}
              disabled={loading}
              className="px-4 py-2 bg-white text-black hover:bg-gray-200 rounded-lg font-medium disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Fetch Orders'}
            </button>
            <button
              onClick={() => setShowAddStop(true)}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-medium"
            >
              Add Extra Stop
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left Panel */}
          <div className="lg:col-span-2 space-y-6">
            <RouteSettings
              settings={routeSettings}
              onSettingsChange={setRouteSettings}
            />

            {routeSummary && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-lg mb-2">Route Summary</h3>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-black">{stops.length}</div>
                    <div className="text-sm text-gray-500">Stops</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-black">{routeSummary.totalMiles?.toFixed(1)}</div>
                    <div className="text-sm text-gray-500">Miles</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-black">{routeSummary.totalTime}</div>
                    <div className="text-sm text-gray-500">Duration</div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex gap-3">
                <button
                  onClick={optimizeRoute}
                  disabled={loading || stops.length === 0}
                  className="flex-1 px-4 py-3 bg-black hover:bg-gray-800 text-white rounded-lg font-medium disabled:opacity-50"
                >
                  {loading ? 'Optimizing...' : 'Optimize Route'}
                </button>
                <button
                  onClick={shareRoute}
                  disabled={stops.length === 0}
                  className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg font-medium disabled:opacity-50"
                >
                  Share with Driver
                </button>
              </div>
              {/* Google Maps Controls */}
              <div className="space-y-3">
                {/* HQ Toggle */}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={includeHQInMaps}
                    onChange={(e) => setIncludeHQInMaps(e.target.checked)}
                    className="w-4 h-4 rounded"
                  />
                  Include HQ in Google Maps link
                </label>

                {/* Single leg or multiple legs */}
                {(() => {
                  const legs = getRouteLegs();
                  if (legs.length <= 1) {
                    return (
                      <div className="flex gap-3">
                        <button
                          onClick={openGoogleMaps}
                          disabled={stops.length === 0}
                          className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium disabled:opacity-50"
                        >
                          Open in Google Maps
                        </button>
                        <button
                          onClick={copyGoogleMapsLink}
                          disabled={stops.length === 0}
                          className="flex-1 px-4 py-3 bg-blue-800 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50"
                        >
                          Copy Maps Link
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2">
                      <div className="text-sm text-gray-600 font-medium bg-yellow-50 border border-yellow-200 rounded-lg p-2">
                        Route has {stops.length} stops, split into {legs.length} legs (Google Maps limit is ~9 stops per link)
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {legs.map((leg, idx) => (
                          <button
                            key={idx}
                            onClick={() => openLegInGoogleMaps(leg)}
                            className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium text-sm"
                          >
                            Leg {idx + 1}: Stops {leg.from}-{leg.to}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={copyGoogleMapsLink}
                        className="w-full px-4 py-2 bg-blue-800 hover:bg-blue-700 text-white rounded-lg font-medium text-sm"
                      >
                        Copy All Leg Links
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            <DeliveryList
              stops={stops}
              onStopsChange={setStops}
            />
          </div>

          {/* Right Panel - Map */}
          <div className="lg:col-span-3">
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden h-[600px]">
              <Map
                stops={stops}
                hqCoords={HQ_COORDS}
                radiusMiles={DELIVERY_RADIUS_MILES}
                routeSettings={routeSettings}
              />
            </div>
          </div>
        </div>

        {/* Out of Radius Orders */}
        {outOfRadius.length > 0 && (
          <div className="mt-6 bg-gray-100 border border-gray-300 rounded-lg p-4">
            <h3 className="font-semibold text-black mb-2">
              Out of Delivery Radius - Ship instead ({outOfRadius.length})
            </h3>
            <div className="space-y-2">
              {outOfRadius.map((order, idx) => (
                <div key={idx} className="text-sm text-gray-700">
                  {order.customer_name} - {order.address_formatted} ({order.distance_from_hq?.toFixed(1)} mi)
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Add Stop Modal */}
      {showAddStop && (
        <AddStopModal
          onClose={() => setShowAddStop(false)}
          onAdd={handleAddExtraStop}
        />
      )}
    </div>
  );
}

export default Admin;
