// Open, unfulfilled orders that have an address and have not been cancelled or refunded.
export async function fetchOrders(env, fetchFn = fetch) {
  const host = env.SHOPIFY_STORE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const url = `https://${host}/admin/api/2024-10/orders.json?status=open&fulfillment_status=unfulfilled&limit=250`;
  const response = await fetchFn(url, { headers: { 'X-Shopify-Access-Token': env.SHOPIFY_ACCESS_TOKEN } });
  if (!response.ok) throw new Error(`Shopify answered ${response.status}`);
  const { orders = [] } = await response.json();
  return orders
    .filter((o) => !o.cancelled_at && !['refunded', 'voided'].includes(o.financial_status) && o.shipping_address)
    .map((o) => {
      const a = o.shipping_address;
      return {
        order_id: o.id,
        order_number: o.order_number,
        customer_name: `${a.first_name || ''} ${a.last_name || ''}`.trim() || 'Unknown',
        phone: a.phone || o.phone || '',
        address_formatted: `${a.address1}, ${a.city}, ${a.province_code || a.province || ''} ${a.zip || ''}`.trim(),
        items: (o.line_items || []).map((i) => `${i.title} (${i.quantity})`),
        notes: o.note || ''
      };
    });
}
