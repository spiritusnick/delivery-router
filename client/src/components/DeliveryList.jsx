import StopCard from './StopCard';

function DeliveryList({ stops, onStopsChange }) {
  const removeStop = (index) => {
    onStopsChange(stops.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    if (window.confirm(`Remove all ${stops.length} stops?`)) {
      onStopsChange([]);
    }
  };

  if (stops.length === 0) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center text-gray-500">
        <p>No delivery stops yet.</p>
        <p className="text-sm mt-1">Click "Fetch Orders" to load today's deliveries.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
        <h3 className="font-semibold">Delivery Manifest ({stops.length} stops)</h3>
        <button
          onClick={clearAll}
          className="text-sm text-gray-500 hover:text-black"
        >
          Clear All
        </button>
      </div>
      <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
        {stops.map((stop, idx) => (
          <div key={idx} className="relative flex items-center">
            <div className="flex-1">
              <StopCard stop={stop} number={idx + 1} compact />
            </div>
            <button
              onClick={() => removeStop(idx)}
              className="px-3 py-2 mr-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
              title="Remove stop"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default DeliveryList;
