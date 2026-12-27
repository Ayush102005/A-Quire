import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { GazeProvider } from '../contexts/GazeProvider';
import { CalibrationOverlay } from '../components/CalibrationOverlay';
import { TRACKER_MODE, useGazeTracker } from '../hooks/useGazeTracker';
import { TrackingState } from '../utils/gazeState';

vi.mock('../hooks/useGazeTracker', async (importOriginal) => ({
  ...(await importOriginal()),
  useGazeTracker: vi.fn(),
}));

test('CalibrationOverlay closes in StrictMode when tracking falls back to the simple tracker', () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  const resetCalibration = vi.fn();
  const collecting = {
    isTracking: true,
    trackerMode: TRACKER_MODE.NEW,
    trackingState: TrackingState.CALIBRATION_REQUIRED,
    calibration: {
      status: 'collecting',
      snapshot: { currentTargetIndex: 0, currentTarget: { x: 100, y: 100, settlingUntil: 0 } },
    },
    startCalibration: vi.fn(),
    resetCalibration,
    stream: null,
  };
  const ui = () => (
    <StrictMode>
      <GazeProvider><CalibrationOverlay /></GazeProvider>
    </StrictMode>
  );

  useGazeTracker.mockReturnValue(collecting);
  const { rerender } = render(ui());
  expect(screen.getByText('Look at the dot')).toBeInTheDocument();
  expect(resetCalibration).not.toHaveBeenCalled();

  useGazeTracker.mockReturnValue({ ...collecting, trackerMode: TRACKER_MODE.LEGACY });
  rerender(ui());
  expect(screen.queryByText('Look at the dot')).not.toBeInTheDocument();
  expect(resetCalibration).toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalled();
  consoleError.mockRestore();
});
