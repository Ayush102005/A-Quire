import { describe, it, expect } from 'vitest';
import { isGazeSignalStrong, isBehaviorSignalStrong } from '../utils/gazeMetrics';

// struggleSignals.test.js covers how the two signals are combined; these
// tests cover the limits of each signal on its own.
describe('gazeMetrics', () => {
  it('treats gaze as a strong signal only after 4 seconds off the lesson', () => {
    expect(isGazeSignalStrong('off_lesson', 3999)).toBe(false);
    expect(isGazeSignalStrong('off_lesson', 4000)).toBe(true);
    expect(isGazeSignalStrong('on_lesson', 60000)).toBe(false);
    expect(isGazeSignalStrong('unknown', 60000)).toBe(false);
  });

  it('treats behaviour as a strong signal only when paused for more than 10 seconds', () => {
    const lastInteraction = 1000;
    expect(isBehaviorSignalStrong(false, lastInteraction, lastInteraction + 10000)).toBe(false);
    expect(isBehaviorSignalStrong(false, lastInteraction, lastInteraction + 10001)).toBe(true);
    expect(isBehaviorSignalStrong(true, lastInteraction, lastInteraction + 60000)).toBe(false);
  });
});
