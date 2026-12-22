// Made-up orders around a Chicago landmark, so the app runs with no accounts.
const row = (n, name, address1, lat, lng, items, note = '') => ({
  order_id: n, order_number: n, customer_name: name, phone: '',
  address_formatted: `${address1}, Chicago, IL`, lat, lng, items, notes: note
});

export const demoOrders = [
  row(1001, 'Ada Example', '101 Sample St', 41.8955, -87.6290, ['House Blend (1)']),
  row(1002, 'Ben Placeholder', '202 Test Ave', 41.8690, -87.6420, ['Dark Roast (2)'], 'Leave with the front desk'),
  row(1003, 'Cleo Demo', '303 Fake Rd', 41.9105, -87.6480, ['Decaf (1)', 'House Blend (1)']),
  row(1004, 'Dev Sample', '404 Pretend Ln', 41.8570, -87.6260, ['Ethiopia (1)']),
  row(1005, 'Esme Mockingham', '505 Invented Way', 41.8840, -87.6700, ['Subscription (1)']),
  row(1006, 'Finn Fixture', '606 Notional Blvd', 41.9020, -87.6720, ['Dark Roast (1)']),
  row(1007, 'Gia Stub', '707 Dummy Ct', 41.8745, -87.6560, ['House Blend (3)'], 'Ring twice'),
  row(1008, 'Hal Outofrange', '808 Faraway Dr', 42.0500, -87.9000, ['Ethiopia (1)'])
];

export const demoGeocode = (address) => {
  const hit = demoOrders.find((o) => o.address_formatted.toLowerCase() === String(address).trim().toLowerCase());
  return hit && { lat: hit.lat, lng: hit.lng, formatted_address: hit.address_formatted };
};
