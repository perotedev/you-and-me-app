import { describe, expect, it } from 'vitest';

import { MAX_ZOOM, cropFractions, initialCrop, panCrop, sideOf, zoomCrop } from './crop';

const wide = { width: 3000, height: 2000 };

describe('profile photo crop', () => {
  it('starts on the centre square', () => {
    const crop = initialCrop(wide);
    expect(crop).toEqual({ cx: 1500, cy: 1000, zoom: 1 });
    expect(sideOf(crop, wide)).toBe(2000);
    expect(cropFractions(crop, wide)).toEqual({ x: 500 / 3000, y: 0, side: 1 });
  });

  it('moves with the drag, scaled from the frame to the image', () => {
    // A 300 px frame shows 2000 image px: 1 frame px is 20/3 image px.
    const moved = panCrop(initialCrop(wide), wide, 30, 0, 300);
    expect(moved.cx).toBe(1300);
  });

  it('keeps the square inside the image', () => {
    const left = panCrop(initialCrop(wide), wide, 10_000, 10_000, 300);
    expect(left).toEqual({ cx: 1000, cy: 1000, zoom: 1 });
    const right = panCrop(initialCrop(wide), wide, -10_000, 0, 300);
    expect(right.cx).toBe(2000);
  });

  it('zooms between 1 and the maximum, then clamps the centre', () => {
    const atEdge = panCrop(zoomCrop(initialCrop(wide), wide, 2), wide, 10_000, 0, 300);
    expect(atEdge).toEqual({ cx: 500, cy: 1000, zoom: 2 });
    expect(cropFractions(atEdge, wide)).toEqual({ x: 0, y: 0.25, side: 0.5 });
    expect(zoomCrop(atEdge, wide, 0.2).zoom).toBe(1);
    expect(zoomCrop(atEdge, wide, 99).zoom).toBe(MAX_ZOOM);
    // Back at zoom 1 the larger square no longer fits at cx 500.
    expect(zoomCrop(atEdge, wide, 1).cx).toBe(1000);
  });

  it('works for a tall photo', () => {
    const tall = { width: 1000, height: 1600 };
    const down = panCrop(initialCrop(tall), tall, 0, -10_000, 250);
    expect(cropFractions(down, tall)).toEqual({ x: 0, y: 600 / 1600, side: 1 });
  });
});
