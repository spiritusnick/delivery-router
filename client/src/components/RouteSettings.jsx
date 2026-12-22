import { useState } from 'react';
import { HQ_ADDRESS, HQ_COORDS } from '../utils/constants';

function RouteSettings({ settings, onSettingsChange }) {
  const [startInput, setStartInput] = useState(settings.startAddress);
  const [endInput, setEndInput] = useState(settings.endAddress);
  const [geocoding, setGeocoding] = useState(false);

  const geocodeAddress = async (address) => {
    try {
      const res = await fetch(`/api/geocode?address=${encodeURIComponent(address)}`);
      const data = await res.json();
      if (data.lat && data.lng) {
        return { lat: data.lat, lng: data.lng };
      }
    } catch (err) {
      console.error('Geocoding failed:', err);
    }
    return null;
  };

  const resetToHQ = () => {
    setStartInput(HQ_ADDRESS);
    setEndInput(HQ_ADDRESS);
    onSettingsChange({
      startAddress: HQ_ADDRESS,
      endAddress: HQ_ADDRESS,
      startCoords: HQ_COORDS,
      endCoords: HQ_COORDS
    });
  };

  const handleStartBlur = async () => {
    if (startInput === settings.startAddress) return;

    if (startInput === HQ_ADDRESS) {
      onSettingsChange({ ...settings, startAddress: HQ_ADDRESS, startCoords: HQ_COORDS });
      return;
    }

    setGeocoding(true);
    const coords = await geocodeAddress(startInput);
    setGeocoding(false);

    if (coords) {
      onSettingsChange({ ...settings, startAddress: startInput, startCoords: coords });
    } else {
      alert('Could not geocode start address. Resetting to HQ.');
      setStartInput(HQ_ADDRESS);
      onSettingsChange({ ...settings, startAddress: HQ_ADDRESS, startCoords: HQ_COORDS });
    }
  };

  const handleEndBlur = async () => {
    if (endInput === settings.endAddress) return;

    if (endInput === HQ_ADDRESS) {
      onSettingsChange({ ...settings, endAddress: HQ_ADDRESS, endCoords: HQ_COORDS });
      return;
    }

    setGeocoding(true);
    const coords = await geocodeAddress(endInput);
    setGeocoding(false);

    if (coords) {
      onSettingsChange({ ...settings, endAddress: endInput, endCoords: coords });
    } else {
      alert('Could not geocode end address. Resetting to HQ.');
      setEndInput(HQ_ADDRESS);
      onSettingsChange({ ...settings, endAddress: HQ_ADDRESS, endCoords: HQ_COORDS });
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-semibold">Route Settings</h3>
        <button
          onClick={resetToHQ}
          className="text-sm text-gray-600 hover:text-black"
          disabled={geocoding}
        >
          Reset to HQ
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Start Location
          </label>
          <input
            type="text"
            value={startInput}
            onChange={(e) => setStartInput(e.target.value)}
            onBlur={handleStartBlur}
            autoComplete="off"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-black"
            placeholder="Enter start address"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            End Location
          </label>
          <input
            type="text"
            value={endInput}
            onChange={(e) => setEndInput(e.target.value)}
            onBlur={handleEndBlur}
            autoComplete="off"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-black"
            placeholder="Enter end address"
          />
        </div>

        {geocoding && (
          <div className="text-sm text-gray-500">Geocoding address...</div>
        )}
      </div>
    </div>
  );
}

export default RouteSettings;
