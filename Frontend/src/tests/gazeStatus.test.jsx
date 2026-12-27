import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import GazeStatusPill from '../components/GazeStatusPill';
import { useGaze } from '../contexts/GazeProvider';
import { TrackingState, AttentionState } from '../utils/gazeState';

vi.mock('../contexts/GazeProvider', () => ({ useGaze: vi.fn() }));

const healthyGaze = {
  isTracking: true,
  trackerMode: 'new',
  trackerHealth: { status: 'healthy', fallbackReason: null },
  trackingState: TrackingState.TRACKING_ACTIVE,
  attentionState: AttentionState.ON_LESSON,
  detectedObjects: [],
  startTracking: vi.fn(),
  startCalibration: vi.fn(),
  retryTracking: vi.fn(),
};

const renderPill = (overrides = {}) => {
  useGaze.mockReturnValue({ ...healthyGaze, ...overrides });
  render(<GazeStatusPill />);
};

describe('gaze status shown to the student', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the failure whenever the tracker has failed, regardless of anything else', () => {
    renderPill({ trackerHealth: { status: 'failed', fallbackReason: 'camera_denied' } });
    expect(screen.getByText('Failed: camera_denied')).toBeInTheDocument();
    expect(screen.queryByText(/Looking at lesson/)).not.toBeInTheDocument();
  });

  it('offers to enable tracking when it is off, even if an old attention state remains', () => {
    renderPill({ isTracking: false });
    screen.getByText('Enable focus tracking').click();
    expect(healthyGaze.startTracking).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Looking at lesson/)).not.toBeInTheDocument();
  });

  it('does not claim the student is looking at the lesson when the face is not visible', () => {
    renderPill({
      trackingState: TrackingState.FACE_NOT_VISIBLE,
      attentionState: AttentionState.UNKNOWN,
    });
    expect(screen.getByText('Gaze tracking active')).toBeInTheDocument();
    expect(screen.queryByText(/Looking at lesson/)).not.toBeInTheDocument();
  });

  it('shows "Looking at lesson" when tracking works and the gaze is on the lesson', () => {
    renderPill();
    expect(screen.getByText('Gaze tracking active · Looking at lesson')).toBeInTheDocument();
  });

  it('shows "Looking away" when tracking works but the gaze is off the lesson', () => {
    renderPill({ attentionState: AttentionState.OFF_LESSON });
    expect(screen.getByText('Gaze tracking active · Looking away')).toBeInTheDocument();
  });
});
