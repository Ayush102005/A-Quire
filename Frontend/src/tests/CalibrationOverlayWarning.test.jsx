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

test('CalibrationOverlay shows the dot at its target without React update warnings', () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  useGazeTracker.mockReturnValue({
    isTracking: true,
    trackerMode: TRACKER_MODE.NEW,
    trackingState: TrackingState.CALIBRATION_REQUIRED,
    calibration: {
      status: 'collecting',
      snapshot: { currentTargetIndex: 2, currentTarget: { x: 640, y: 120, settlingUntil: 0 } },
    },
    startCalibration: vi.fn(),
    resetCalibration: vi.fn(),
    stream: null,
  });

  const { container } = render(<GazeProvider><CalibrationOverlay /></GazeProvider>);

  expect(screen.getByText('Look at the dot')).toBeInTheDocument();
  const dot = container.querySelector('[style*="left"]');
  expect(dot).toHaveStyle({ left: '640px', top: '120px' });

  const updateWarnings = consoleError.mock.calls.filter(
    ([message]) => String(message).includes('Cannot update a component')
  );
  expect(updateWarnings).toEqual([]);
  consoleError.mockRestore();
});
