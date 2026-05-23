/**
 * Generates coordinate paths along geometric shapes for simulation and testing.
 */
export function generateMockRoute(
  shape: 'heart' | 'star' | 'infinity' | 'square',
  center: [number, number]
): [number, number][] {
  const coords: [number, number][] = [];
  const [lat, lon] = center;
  const steps = 80;
  const scale = 0.0015; // Roughly 150m size

  switch (shape) {
    case 'heart':
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * 2 * Math.PI;
        // Parametric equations for a heart
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        // Normalize, scale, and offset
        coords.push([
          lat + (y / 16) * scale,
          lon + (x / 16) * scale * 1.2 // slight stretch to counteract Mercator distortion
        ]);
      }
      break;

    case 'star':
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * 2 * Math.PI;
        // Parametric equation for a 5-pointed star
        const points = 5;
        const r = 0.5 + 0.3 * Math.cos(points * t);
        const x = r * Math.sin(t);
        const y = r * Math.cos(t);
        coords.push([
          lat + y * scale * 1.5,
          lon + x * scale * 1.5
        ]);
      }
      break;

    case 'infinity':
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * 2 * Math.PI - Math.PI;
        // Lemniscate of Bernoulli
        const denom = 1 + Math.sin(t) * Math.sin(t);
        const x = Math.cos(t) / denom;
        const y = (Math.sin(t) * Math.cos(t)) / denom;
        coords.push([
          lat + y * scale * 2.0,
          lon + x * scale * 2.0
        ]);
      }
      break;

    case 'square':
    default:
      // A simple square path
      const half = scale;
      const vertices = [
        [lat - half, lon - half],
        [lat - half, lon + half],
        [lat + half, lon + half],
        [lat + half, lon - half],
        [lat - half, lon - half]
      ];
      // Interpolate points between vertices
      const ptsPerEdge = Math.floor(steps / 4);
      for (let edge = 0; edge < 4; edge++) {
        const start = vertices[edge];
        const end = vertices[edge + 1];
        for (let j = 0; j < ptsPerEdge; j++) {
          const ratio = j / ptsPerEdge;
          coords.push([
            start[0] + (end[0] - start[0]) * ratio,
            start[1] + (end[1] - start[1]) * ratio
          ]);
        }
      }
      coords.push(vertices[4] as [number, number]);
      break;
  }

  return coords;
}
