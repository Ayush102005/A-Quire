import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRawGaze } from '../utils/rawGazeTracker';
import { GazeCalibration } from '../utils/gazeCalibration';

const WIDTH = 1920;
const HEIGHT = 1080;
const GRID = [0.1, 0.5, 0.9];

// Face landmarks for someone looking at (sx, sy), as fractions of the screen.
// The iris moves between 30% and 70% of the eye opening, left to right in the
// camera image as the gaze moves right.
function landmarksLookingAt(sx, sy) {
  const lm = new Array(478).fill(null).map(() => ({ x: 0.5, y: 0.5, z: 0 }));
  const irisX = (sx - 0.5) * 0.04;
  const irisY = (sy - 0.5) * 0.016;
  lm[1] = { x: 0.5, y: 0.5, z: -0.1 };
  lm[33] = { x: 0.35, y: 0.4, z: 0 };
  lm[133] = { x: 0.45, y: 0.4, z: 0 };
  lm[159] = { x: 0.4, y: 0.38, z: 0 };
  lm[145] = { x: 0.4, y: 0.42, z: 0 };
  lm[468] = { x: 0.4 + irisX, y: 0.4 + irisY, z: 0 };
  lm[362] = { x: 0.55, y: 0.4, z: 0 };
  lm[263] = { x: 0.65, y: 0.4, z: 0 };
  lm[386] = { x: 0.6, y: 0.38, z: 0 };
  lm[374] = { x: 0.6, y: 0.42, z: 0 };
  lm[473] = { x: 0.6 + irisX, y: 0.4 + irisY, z: 0 };
  return lm;
}

function calibrate() {
  const calibration = new GazeCalibration();
  const targets = GRID.flatMap((sy) => GRID.map((sx) => ({ sx, sy }))).map(({ sx, sy }, index) => ({
    key: `target-${index}`, index, sx, sy, x: sx * WIDTH, y: sy * HEIGHT,
  }));
  calibration.startCalibration(targets);
  for (const { sx, sy } of targets) {
    const { key, settlingUntil } = calibration.getCurrentTarget();
    for (let i = 0; i < 15; i++) {
      const raw = createRawGaze(landmarksLookingAt(sx, sy));
      calibration.addSample({ ...raw, targetKey: key, capturedAt: settlingUntil + i });
    }
    calibration.advanceTarget();
  }
  expect(calibration.fit().ok).toBe(true);
  return calibration;
}

const gazeAt = (calibration, sx, sy) =>
  calibration.predict(createRawGaze(landmarksLookingAt(sx, sy)).features);

describe('Coordinate pipeline: face landmarks to screen position', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('returns the position in the same CSS pixels as the calibration targets', () => {
    const calibration = calibrate();
    for (const [sx, sy] of [[0.1, 0.1], [0.5, 0.5], [0.9, 0.9], [0.3, 0.7]]) {
      const gaze = gazeAt(calibration, sx, sy);
      expect(Math.abs(gaze.x - sx * WIDTH)).toBeLessThan(WIDTH * 0.03);
      expect(Math.abs(gaze.y - sy * HEIGHT)).toBeLessThan(HEIGHT * 0.03);
    }
  });

  it('does not clamp the prediction, so looking past an edge stays detectable', () => {
    const calibration = calibrate();
    expect(gazeAt(calibration, -0.2, 0.5).x).toBeLessThan(0);
    expect(gazeAt(calibration, 1.2, 0.5).x).toBeGreaterThan(WIDTH);
    expect(gazeAt(calibration, 0.5, -0.2).y).toBeLessThan(0);
    expect(gazeAt(calibration, 0.5, 1.2).y).toBeGreaterThan(HEIGHT);
  });

  it('keeps x and y separate and pointing the right way', () => {
    const calibration = calibrate();
    const center = gazeAt(calibration, 0.5, 0.5);
    const left = gazeAt(calibration, 0.2, 0.5);
    const top = gazeAt(calibration, 0.5, 0.2);

    expect(left.x).toBeLessThan(center.x - WIDTH * 0.2);
    expect(Math.abs(left.y - center.y)).toBeLessThan(HEIGHT * 0.03);
    expect(top.y).toBeLessThan(center.y - HEIGHT * 0.2);
    expect(Math.abs(top.x - center.x)).toBeLessThan(WIDTH * 0.03);
  });

  it('gives the same position on normal and high-density screens', () => {
    vi.stubGlobal('devicePixelRatio', 1);
    const normal = gazeAt(calibrate(), 0.3, 0.7);
    vi.stubGlobal('devicePixelRatio', 2);
    const highDensity = gazeAt(calibrate(), 0.3, 0.7);
    expect(highDensity).toEqual(normal);
  });
});
