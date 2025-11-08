import { Platform } from 'react-native';

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

function pickLargestPolygon(geojson) {
  if (!geojson) return null;
  const toCoords = (ring) => ring.map(([lon, lat]) => ({ latitude: lat, longitude: lon }));

  if (geojson.type === 'Polygon') {
    const outer = geojson.coordinates?.[0] || [];
    return toCoords(outer);
  }

  if (geojson.type === 'MultiPolygon') {
    let largest = [];
    let largestArea = -1;
    (geojson.coordinates || []).forEach((poly) => {
      const ring = poly?.[0] || [];
      let area = 0;
      for (let i = 0; i < ring.length; i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[(i + 1) % ring.length];
        area += x1 * y2 - x2 * y1;
      }
      area = Math.abs(area) / 2;
      if (area > largestArea) {
        largestArea = area;
        largest = ring;
      }
    });
    return toCoords(largest);
  }

  return null;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(t);
  }
}

export async function fetchBairroGeometry({
  bairro,
  cidade = 'Fortaleza',
  estado = 'Ceará',
  pais = 'Brasil',
  lang = 'pt-BR',
  timeoutMs = 12000,
}) {
  if (!bairro) return null;

  const params = new URLSearchParams({
    format: 'json',
    q: `${bairro}, ${cidade}, ${estado}, ${pais}`,
    addressdetails: '0',
    polygon_geojson: '1',
    limit: '1',
    'accept-language': lang,
  });
  const url = `${NOMINATIM}?${params.toString()}`;

  const mobileHeaders =
    Platform.OS === 'ios' || Platform.OS === 'android'
      ? {
          'User-Agent': 'AppLazer/1.0 (contato: dev@app-lazer.example)',
          Referer: 'https://app-lazer.example',
          Accept: 'application/json',
        }
      : undefined;

  let res = await fetchWithTimeout(url, { headers: mobileHeaders }, timeoutMs);

  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 900));
    res = await fetchWithTimeout(url, { headers: mobileHeaders }, timeoutMs);
  }

  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);

  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) return null;

  const top = data[0];
  const bbox = top.boundingbox?.map(parseFloat); 
  const geojson = top.geojson;
  const polygonCoords = pickLargestPolygon(geojson);
  if (!bbox || bbox.length !== 4 || !polygonCoords?.length) return null;

  const [south, north, west, east] = bbox;

  const bboxCoords = [
    { latitude: north, longitude: west },
    { latitude: north, longitude: east }, 
    { latitude: south, longitude: east }, 
    { latitude: south, longitude: west }, 
  ];

  const center = {
    latitude: (north + south) / 2,
    longitude: (east + west) / 2,
  };

  return { polygonCoords, bboxCoords, center };
}
