import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { GazeProvider } from '../contexts/GazeProvider';
import { useGaze } from '../contexts/useGaze';
import { useGazeTracker } from '../hooks/useGazeTracker';
import { TrackingState } from '../utils/gazeState';

vi.mock('../hooks/useGazeTracker');

// A simple test component to consume the context
const TestComponent = () => {
  const gaze = useGaze();
  return (
    <div>
      <div data-testid="is-active">{gaze.isActive.toString()}</div>
      <div data-testid="gaze-quality">{gaze.gazeQuality}</div>
      <button onClick={() => gaze.setIsActive(true)}>Enable</button>
      <button onClick={() => gaze.setIsActive(false)}>Disable</button>
    </div>
  );
};

describe('GazeProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders children successfully', () => {
    useGazeTracker.mockReturnValue({ isTracking: false, trackingState: TrackingState.TRACKING_OFF });

    render(
      <GazeProvider>
        <div data-testid="child">Child Content</div>
      </GazeProvider>
    );

    expect(screen.getByTestId('child')).toHaveTextContent('Child Content');
  });

  it('is active with good quality while the tracker is running, and can be turned off', () => {
    const stopTracking = vi.fn();
    useGazeTracker.mockReturnValue({
      isTracking: true,
      trackingState: TrackingState.TRACKING_ACTIVE,
      stopTracking,
    });

    render(
      <GazeProvider>
        <TestComponent />
      </GazeProvider>
    );

    expect(screen.getByTestId('is-active')).toHaveTextContent('true');
    expect(screen.getByTestId('gaze-quality')).toHaveTextContent('good');

    act(() => {
      screen.getByText('Disable').click();
    });
    expect(stopTracking).toHaveBeenCalledTimes(1);
  });

  it('becomes inactive when the tracker stops, and asks for consent before starting again', () => {
    const startTracking = vi.fn();
    useGazeTracker.mockReturnValue({
      isTracking: true,
      trackingState: TrackingState.TRACKING_ACTIVE,
      startTracking,
    });

    const { rerender } = render(
      <GazeProvider>
        <TestComponent />
      </GazeProvider>
    );
    expect(screen.getByTestId('is-active')).toHaveTextContent('true');

    useGazeTracker.mockReturnValue({
      isTracking: false,
      trackingState: TrackingState.ERROR,
      startTracking,
    });
    rerender(
      <GazeProvider>
        <TestComponent />
      </GazeProvider>
    );
    expect(screen.getByTestId('is-active')).toHaveTextContent('false');
    expect(screen.getByTestId('gaze-quality')).toHaveTextContent('none');

    act(() => {
      screen.getByText('Enable').click();
    });
    expect(startTracking).not.toHaveBeenCalled();

    act(() => {
      screen.getByText('Allow camera access').click();
    });
    expect(startTracking).toHaveBeenCalledTimes(1);
  });
});
