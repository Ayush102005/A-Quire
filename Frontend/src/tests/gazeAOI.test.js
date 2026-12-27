import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GazeAOI, AOI_TYPES } from '../utils/gazeAOI';

const WIDTH = 1000;
const HEIGHT = 800;

function addRegion(id, [left, top, right, bottom]) {
  const el = document.createElement('div');
  el.id = id;
  el.getBoundingClientRect = vi.fn(() => ({ left, top, right, bottom }));
  document.body.appendChild(el);
  return el;
}

describe('GazeAOI', () => {
  let aoi;

  beforeEach(() => {
    vi.stubGlobal('innerWidth', WIDTH);
    vi.stubGlobal('innerHeight', HEIGHT);
    aoi = new GazeAOI();
  });

  afterEach(() => {
    aoi.destroy();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('classifies points on the video, transcript and mentor panel', () => {
    addRegion('video-player-container', [0, 0, 600, 400]);
    addRegion('transcript-panel', [0, 450, 600, 800]);
    addRegion('mentor-panel', [650, 0, 1000, 800]);

    expect(aoi.classifyGaze(300, 200)).toBe(AOI_TYPES.VIDEO);
    expect(aoi.classifyGaze(300, 600)).toBe(AOI_TYPES.TRANSCRIPT);
    expect(aoi.classifyGaze(800, 200)).toBe(AOI_TYPES.MENTOR);
  });

  it('prefers the video when two regions overlap', () => {
    addRegion('transcript-panel', [0, 0, 600, 800]);
    addRegion('video-player-container', [0, 0, 600, 400]);

    expect(aoi.classifyGaze(300, 200)).toBe(AOI_TYPES.VIDEO);
    expect(aoi.classifyGaze(300, 600)).toBe(AOI_TYPES.TRANSCRIPT);
  });

  it('reports the rest of the page when the point is in no lesson region', () => {
    addRegion('video-player-container', [0, 0, 600, 400]);
    expect(aoi.classifyGaze(900, 700)).toBe(AOI_TYPES.OTHER_PAGE_AREA);
  });

  it('reports points beyond any edge as outside the viewport, even inside a region', () => {
    addRegion('video-player-container', [-100, -100, 1100, 900]);

    expect(aoi.classifyGaze(-1, 400)).toBe(AOI_TYPES.OUTSIDE_VIEWPORT);
    expect(aoi.classifyGaze(WIDTH + 1, 400)).toBe(AOI_TYPES.OUTSIDE_VIEWPORT);
    expect(aoi.classifyGaze(500, -1)).toBe(AOI_TYPES.OUTSIDE_VIEWPORT);
    expect(aoi.classifyGaze(500, HEIGHT + 1)).toBe(AOI_TYPES.OUTSIDE_VIEWPORT);
    expect(aoi.classifyGaze(WIDTH, HEIGHT)).toBe(AOI_TYPES.VIDEO);
  });

  it('measures a region once and measures it again after a scroll or resize', () => {
    const video = addRegion('video-player-container', [0, 0, 600, 400]);
    aoi.classifyGaze(300, 200);
    aoi.classifyGaze(310, 210);
    expect(video.getBoundingClientRect).toHaveBeenCalledTimes(1);

    video.getBoundingClientRect.mockReturnValue({ left: 0, top: -400, right: 600, bottom: 0 });
    window.dispatchEvent(new Event('scroll'));
    expect(aoi.classifyGaze(300, 200)).toBe(AOI_TYPES.OTHER_PAGE_AREA);

    vi.stubGlobal('innerWidth', 500);
    window.dispatchEvent(new Event('resize'));
    expect(aoi.classifyGaze(700, 200)).toBe(AOI_TYPES.OUTSIDE_VIEWPORT);
  });

  it('stops listening for scroll and resize after destroy()', () => {
    aoi.destroy();
    vi.stubGlobal('innerWidth', 500);
    window.dispatchEvent(new Event('resize'));
    expect(aoi.classifyGaze(700, 200)).toBe(AOI_TYPES.OTHER_PAGE_AREA);
  });
});
