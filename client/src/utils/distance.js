/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in miles
 */
export function getDistanceMiles(lat1, lon1, lat2, lon2) {
  const R = 3959; // Earth radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Check if coordinates are within delivery radius of HQ
 * @param {number} lat - Latitude to check
 * @param {number} lng - Longitude to check
 * @param {object} hqCoords - HQ coordinates { lat, lng }
 * @param {number} radiusMiles - Delivery radius in miles
 * @returns {boolean}
 */
export function isWithinRadius(lat, lng, hqCoords, radiusMiles) {
  const distance = getDistanceMiles(hqCoords.lat, hqCoords.lng, lat, lng);
  return distance <= radiusMiles;
}
