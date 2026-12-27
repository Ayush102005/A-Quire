import { render } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { GazeProvider } from '../contexts/GazeProvider';
import { useGazeTracker } from '../hooks/useGazeTracker';
import { TrackingState } from '../utils/gazeState';

vi.mock('../hooks/useGazeTracker');

test('calibration starts by itself once per session, without React update warnings', () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  const startCalibration = vi.fn();
  const needsCalibration = {
    isTracking: true,
    trackingState: TrackingState.CALIBRATION_REQUIRED,
    calibration: { status: 'not_calibrated' },
    startCalibration,
  };
  const show = (gaze, rerender) => {
    useGazeTracker.mockReturnValue(gaze);
    const ui = <GazeProvider><div /></GazeProvider>;
    return rerender ? rerender(ui) : render(ui);
  };

  const { rerender } = show(needsCalibration);
  expect(startCalibration).toHaveBeenCalledTimes(1);

  // Nine separate targets, in pixels inside the window
  const targets = startCalibration.mock.calls[0][0];
  expect(targets).toHaveLength(9);
  expect(new Set(targets.map((t) => `${t.x},${t.y}`)).size).toBe(9);
  expect(Math.max(...targets.map((t) => t.x))).toBeGreaterThan(window.innerWidth / 2);
  expect(targets.every((t) => t.x > 0 && t.x < window.innerWidth && t.y > 0 && t.y < window.innerHeight)).toBe(true);

  // The student skips it: calibration is needed again, but must not restart
  show({ ...needsCalibration, trackingState: TrackingState.TRACKING_ACTIVE }, rerender);
  show({ ...needsCalibration }, rerender);
  expect(startCalibration).toHaveBeenCalledTimes(1);

  // Tracking is turned off and on again: a new session may calibrate
  show({ ...needsCalibration, isTracking: false }, rerender);
  show({ ...needsCalibration }, rerender);
  expect(startCalibration).toHaveBeenCalledTimes(2);

  const updateWarnings = consoleError.mock.calls.filter(
    ([message]) => String(message).includes('Cannot update a component')
  );
  expect(updateWarnings).toEqual([]);
  consoleError.mockRestore();
});
