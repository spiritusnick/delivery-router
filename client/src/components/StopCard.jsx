function StopCard({ stop, number, compact = false }) {
  if (compact) {
    return (
      <div className="px-4 py-3">
        <div className="flex items-start gap-3">
          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${stop.type === 'extra' ? 'bg-gray-500' : 'bg-black'}`}>
            {number}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium truncate">{stop.customer_name || stop.label}</div>
            <div className="text-sm text-gray-500 truncate">{stop.address_formatted}</div>
            {stop.eta && (
              <div className="text-xs text-gray-600 mt-1">ETA: {stop.eta}</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-start gap-4">
        <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${stop.type === 'extra' ? 'bg-gray-500' : 'bg-black'}`}>
          {number}
        </div>
        <div className="flex-1">
          <div className="flex justify-between items-start">
            <h3 className="font-semibold text-lg">{stop.customer_name || stop.label}</h3>
            {stop.eta && (
              <span className="text-gray-600 font-medium">ETA {stop.eta}</span>
            )}
          </div>
          <p className="text-gray-600 mt-1">{stop.address_formatted}</p>

          {stop.items?.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium text-gray-700">Items:</p>
              <ul className="text-sm text-gray-600 mt-1">
                {stop.items.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {stop.notes && (
            <div className="mt-3 p-2 bg-gray-100 rounded text-sm text-gray-700">
              <strong>Notes:</strong> {stop.notes}
            </div>
          )}

          {stop.phone && (
            <a
              href={`tel:${stop.phone}`}
              className="inline-block mt-3 text-black text-sm hover:underline"
            >
              Call: {stop.phone}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default StopCard;
