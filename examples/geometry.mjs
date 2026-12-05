import { anaglyph, eyeOrder, foldedDisplay, project, screenCamera, stereoCameras } from '../web/spatial.mjs';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const vertices = Array.from({ length: 8 }, (_, n) =>
  [-.37 + (n & 1 ? .28 : -.28), .44 + (n & 2 ? .28 : -.28), .20 + (n & 4 ? .27 : -.27)]);
const cube = vertices.flatMap((point, index) => [1, 2, 4]
  .filter(axis => !(index & axis))
  .map(axis => [point, vertices[index | axis]]));
const circles = Array.from({ length: 3 }, (_, axis) => Array.from({ length: 48 }, (_, i) => {
  const point = step => {
    const theta = step * Math.PI / 24;
    const value = [.42, .47, -.02];
    value[(axis + 1) % 3] += .30 * Math.cos(theta);
    value[(axis + 2) % 3] += .30 * Math.sin(theta);
    return value;
  };
  return [point(i), point(i + 1)];
})).flat();
const floor = Array.from({ length: 9 }, (_, i) => {
  const p = i / 4 - 1;
  return [[[-1, 0, p], [1, 0, p]], [[p, 0, -1], [p, 0, 1]]];
}).flat();

function draw(camera, [left, top, width, height], filterColor) {
  const position = point => {
    const [x, y] = project(camera, point);
    return [left + width * (x + 1) / 2, top + height * (1 - y) / 2];
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  for (const [segments, color] of [[floor, '#42606f'], [cube, '#c2f1fa'], [circles, '#ebd9a5']]) {
    ctx.strokeStyle = filterColor ?? color;
    ctx.beginPath();
    for (const [a, b] of segments) {
      ctx.moveTo(...position(a));
      ctx.lineTo(...position(b));
    }
    ctx.stroke();
  }
  ctx.restore();
}

function render() {
  const mode = $('mode').value;
  const width = canvas.width, height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  const folded = mode === 'fold';
  $('angle-field').style.display = folded ? '' : 'none';
  $('separation-field').style.display = folded ? 'none' : '';
  if (folded) {
    $('guide').textContent = 'Two screen planes share the same eye and meet along an uninterrupted horizontal seam.';
    const display = foldedDisplay({ widthPixels: width, heightPixels: height, seam: .45, angle: +$('angle').value });
    const eye = [0, 1.4, 3.1], split = display.split;
    draw(screenCamera(display.upper, eye), [0, 0, width, split]);
    draw(screenCamera(display.lower, eye), [0, split, width, height - split]);
  } else if (mode === 'parallel' || mode === 'cross') {
    $('guide').textContent = mode === 'parallel' ? 'Look past the two images and relax your eyes until they merge.' :
      'Gently bring your eyes inward until the two images merge.';
    const gap = 12, eyeWidth = (width - gap) / 2, eyeHeight = eyeWidth / 1.45;
    const pair = stereoCameras({ aspect: 1.45, separation: +$('separation').value, distance: 3.1 });
    eyeOrder(mode).forEach((eye, i) => draw(pair[eye], [i * (eyeWidth + gap), (height - eyeHeight) / 2, eyeWidth, eyeHeight]));
  } else {
    $('guide').textContent = 'Use matching glasses, with red over the left eye.';
    const pair = stereoCameras({ aspect: width / height, separation: +$('separation').value, distance: 3.1 });
    const colors = [anaglyph([235, 235, 235], [0, 0, 0], mode), anaglyph([0, 0, 0], [235, 235, 235], mode)];
    ctx.globalCompositeOperation = 'lighter';
    pair.forEach((camera, index) => draw(camera, [0, 0, width, height], `rgb(${colors[index].join(',')})`));
    ctx.globalCompositeOperation = 'source-over';
  }
}

document.querySelector('form').addEventListener('input', render);
render();
