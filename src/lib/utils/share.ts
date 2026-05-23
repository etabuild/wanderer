import LZString from 'lz-string';

export interface RouteData {
  coords: [number, number][];
  timestamp?: number;
  name?: string;
}

/**
 * Compresses route coordinates and metadata into a URL-safe Base64 string.
 */
export function compressRoute(data: RouteData): string {
  // Round coordinates to 6 decimal places (~11cm accuracy) to minimize serialized size
  const simplifiedCoords = data.coords.map(([lat, lon]) => [
    parseFloat(lat.toFixed(6)),
    parseFloat(lon.toFixed(6))
  ]) as [number, number][];

  const simplifiedData = {
    c: simplifiedCoords, // Use shorter keys to reduce JSON payload size
    t: data.timestamp || Date.now(),
    n: data.name || 'My Walk'
  };

  const str = JSON.stringify(simplifiedData);
  return LZString.compressToEncodedURIComponent(str);
}

/**
 * Decompresses and restores route data from a compressed URL-safe string.
 */
export function decompressRoute(compressed: string): RouteData | null {
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(compressed);
    if (!decompressed) return null;

    const data = JSON.parse(decompressed);
    
    // Restore long keys from compressed representation
    if (data && Array.isArray(data.c)) {
      return {
        coords: data.c,
        timestamp: data.t,
        name: data.n
      };
    }
    
    return null;
  } catch (e) {
    console.error('Failed to decompress route:', e);
    return null;
  }
}
