const subtract = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = ([a, b, c], [x, y, z]) => [b*z - c*y, c*x - a*z, a*y - b*x];
const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const positive = value => Number.isFinite(value) && value > 0;

function unit(v) {
  const magnitude = Math.hypot(...v);
  if (!positive(magnitude)) throw new RangeError('Degenerate screen axis');
  return v.map(value => value / magnitude);
}

export function foldedDisplay({ widthPixels, heightPixels, seam, angle, width = 2 }) {
  if (!Number.isSafeInteger(widthPixels) || widthPixels < 1 ||
      !Number.isSafeInteger(heightPixels) || heightPixels < 2 ||
      !positive(width) || !Number.isFinite(seam) || seam <= 0 || seam >= 1 ||
      !Number.isFinite(angle) || angle <= 0 || angle > 180) {
    throw new RangeError('Invalid viewport or fold geometry');
  }
  const split = Math.min(heightPixels - 1, Math.max(1, Math.round(heightPixels * seam)));
  const scale = width / widthPixels;
  const upperLength = scale * split, lowerLength = scale * (heightPixels - split);
  const fold = angle * Math.PI / 180;
  const left = -width / 2, right = width / 2;
  return {
    split, upperLength, lowerLength,
    upper: { bottomLeft: [left, 0, 0], bottomRight: [right, 0, 0],
      topLeft: [left, upperLength * Math.sin(fold), upperLength * Math.cos(fold)] },
    lower: { bottomLeft: [left, 0, lowerLength], bottomRight: [right, 0, lowerLength],
      topLeft: [left, 0, 0] },
  };
}

export function screenCamera(panel, eye, near = .1) {
  const { bottomLeft, bottomRight, topLeft } = panel;
  if (![bottomLeft, bottomRight, topLeft, eye].every(vector) || !positive(near)) {
    throw new RangeError('Invalid camera input');
  }
  const right = unit(subtract(bottomRight, bottomLeft));
  const up = unit(subtract(topLeft, bottomLeft));
  if (Math.abs(dot(right, up)) > 1e-8) throw new RangeError('Screen axes must be perpendicular');
  const normal = cross(right, up);
  const corner = subtract(bottomLeft, eye);
  const depth = -dot(corner, normal);
  if (!positive(depth)) throw new RangeError('Eye must be in front of the screen');
  const factor = near / depth;
  return { eye: [...eye], right, up, normal, near, bounds: [
    dot(right, corner) * factor, dot(right, subtract(bottomRight, eye)) * factor,
    dot(up, corner) * factor, dot(up, subtract(topLeft, eye)) * factor,
  ] };
}

export function project(camera, point) {
  if (!vector(point)) throw new RangeError('Invalid scene point');
  const ray = subtract(point, camera.eye);
  const depth = -dot(ray, camera.normal);
  if (!positive(depth)) throw new RangeError('Point must be in front of the eye');
  const [left, right, bottom, top] = camera.bounds;
  const scale = camera.near / depth;
  return [
    2 * (dot(ray, camera.right) * scale - left) / (right - left) - 1,
    2 * (dot(ray, camera.up) * scale - bottom) / (top - bottom) - 1,
    depth,
  ];
}

export function stereoCameras({ aspect, separation, distance, height = 2 }) {
  if (!positive(aspect) || !positive(distance) || !positive(height) ||
      !Number.isFinite(separation) || separation < 0) throw new RangeError('Invalid stereo geometry');
  const y = height / 2, x = y * aspect;
  const panel = { bottomLeft: [-x, -y, 0], bottomRight: [x, -y, 0], topLeft: [-x, y, 0] };
  const half = separation / 2;
  return [screenCamera(panel, [-half, 0, distance]), screenCamera(panel, [half, 0, distance])];
}

export function eyeOrder(mode) {
  if (mode === 'parallel') return [0, 1];
  if (mode === 'cross') return [1, 0];
  throw new RangeError('Unknown stereo order');
}

export function anaglyph(left, right, filter) {
  if (filter === 'red-cyan') return [left[0], right[1], right[2]];
  if (filter === 'red-blue') return [left[0], 0, right[2]];
  throw new RangeError('Unknown stereo filter');
}
