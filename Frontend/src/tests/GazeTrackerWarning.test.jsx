import { render, act } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { GazeProvider } from '../contexts/GazeProvider';
import { GazeTracker } from '../components/lesson/GazeTracker';

test('GazeTracker rendering does not trigger GazeProvider state updates', () => {
  vi.useFakeTimers();
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

  render(
    <GazeProvider>
      <GazeTracker />
    </GazeProvider>
  );
  act(() => {
    vi.advanceTimersByTime(2000);
  });

  const updateWarnings = consoleError.mock.calls.filter(
    ([message]) => String(message).includes('Cannot update a component')
  );
  expect(updateWarnings).toEqual([]);

  consoleError.mockRestore();
  vi.useRealTimers();
});
