import { useEffect, useRef, useState } from 'react';
import RouteSketch from './RouteSketch';
import { MARKER_COLORS, SHOP_NAME } from '../utils/constants';

/* global google */

// Singleton promise to prevent duplicate loading
let googleMapsPromise = null;

const loadGoogleMaps = () => {
  // Return existing promise if already loading/loaded
  if (googleMapsPromise) return googleMapsPromise;

  // Return immediately if already loaded
  if (window.google?.maps) {
    return Promise.resolve(window.google);
  }

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) return Promise.resolve(null);

  // Check if script already exists
  const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
  if (existingScript) {
    googleMapsPromise = new Promise((resolve) => {
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        existingScript.addEventListener('load', () => resolve(window.google));
      }
    });
    return googleMapsPromise;
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    // Create a unique callback name
    const callbackName = '__googleMapsCallback';
    window[callbackName] = () => {
      resolve(window.google);
      delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      reject(new Error('Failed to load Google Maps script'));
      delete window[callbackName];
    };
    document.head.appendChild(script);
  });

  return googleMapsPromise;
};

function Map({ stops, hqCoords, radiusMiles, routeSettings }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const directionsRendererRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(null);

  // Initialize map once
  useEffect(() => {
    let mounted = true;

    loadGoogleMaps()
      .then((google) => {
        if (!mounted || !mapRef.current || mapInstanceRef.current) return;

        if (!google) {
          setError('Google Maps failed to load');
          return;
        }

        const mapInstance = new google.maps.Map(mapRef.current, {
          center: hqCoords,
          zoom: 12,
          mapTypeControl: false,
          streetViewControl: false
        });

      // Add HQ marker
      new google.maps.Marker({
        position: hqCoords,
        map: mapInstance,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: MARKER_COLORS.hq,
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2
        },
        title: `${SHOP_NAME} HQ`
      });

      // Add radius circle
      new google.maps.Circle({
        map: mapInstance,
        center: hqCoords,
        radius: radiusMiles * 1609.34,
        fillColor: '#000000',
        fillOpacity: 0.05,
        strokeColor: '#000000',
        strokeOpacity: 0.3,
        strokeWeight: 2
      });

      const renderer = new google.maps.DirectionsRenderer({
        map: mapInstance,
        suppressMarkers: true,
        polylineOptions: {
          strokeColor: '#000000',
          strokeWeight: 4
        }
      });

      mapInstanceRef.current = mapInstance;
      directionsRendererRef.current = renderer;
      setIsLoaded(true);
    })
    .catch((err) => {
      console.error('Google Maps load error:', err);
      if (mounted) setError(`Failed to load Google Maps: ${err.message}`);
    });

    return () => { mounted = false; };
  }, []);

  // Update markers when stops change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !window.google) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));

    // Add new markers
    const newMarkers = stops.map((stop, idx) => {
      const marker = new google.maps.Marker({
        position: { lat: stop.lat, lng: stop.lng },
        map: map,
        label: {
          text: String(idx + 1),
          color: '#fff',
          fontWeight: 'bold'
        },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 16,
          fillColor: stop.type === 'extra' ? MARKER_COLORS.extra : MARKER_COLORS.delivery,
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2
        }
      });

      // Built as text nodes, never HTML: order notes are typed by strangers.
      const card = document.createElement('div');
      card.style.cssText = 'padding:8px;max-width:250px;font-size:12px';
      [`Stop ${idx + 1}: ${stop.customer_name || stop.label || 'Delivery'}`, stop.address_formatted,
        stop.items?.length && `Items: ${stop.items.join(', ')}`, stop.notes && `Notes: ${stop.notes}`, stop.eta && `ETA: ${stop.eta}`]
        .filter(Boolean).forEach((line, n) => {
          const p = document.createElement(n ? 'p' : 'strong');
          p.textContent = line;
          card.append(p);
        });
      const infoWindow = new google.maps.InfoWindow({ content: card });

      marker.addListener('click', () => {
        infoWindow.open(map, marker);
      });

      return marker;
    });

    markersRef.current = newMarkers;

    if (newMarkers.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(hqCoords);
      newMarkers.forEach(marker => bounds.extend(marker.getPosition()));
      map.fitBounds(bounds, 50);
    }
  }, [isLoaded, stops, hqCoords]);

  // Draw route
  useEffect(() => {
    const map = mapInstanceRef.current;
    const renderer = directionsRendererRef.current;
    if (!map || !renderer || !window.google || stops.length === 0) return;

    const directionsService = new google.maps.DirectionsService();

    const waypoints = stops.map(stop => ({
      location: { lat: stop.lat, lng: stop.lng },
      stopover: true
    }));

    directionsService.route({
      origin: routeSettings?.startCoords || hqCoords,
      destination: routeSettings?.endCoords || hqCoords,
      waypoints: waypoints,
      travelMode: google.maps.TravelMode.DRIVING
    }, (result, status) => {
      if (status === 'OK') {
        renderer.setDirections(result);
      }
    });
  }, [isLoaded, stops, routeSettings, hqCoords]);

  if (!import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
    return <RouteSketch stops={stops} hqCoords={hqCoords} routeSettings={routeSettings} />;
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-red-50 text-red-600 p-4 text-center">
        <div>
          <p className="font-medium">Map Error</p>
          <p className="text-sm mt-1">{error}</p>
          <p className="text-xs mt-2 text-gray-500">Check browser console for details</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <div ref={mapRef} className="w-full h-full" />
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          <p className="text-gray-500">Loading map...</p>
        </div>
      )}
    </div>
  );
}

export default Map;
