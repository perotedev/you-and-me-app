/** Size of the image being cropped, in pixels. */
export interface ImageSize {
  width: number;
  height: number;
}

/** The framed square: its centre in image pixels and a zoom (1 = the largest square). */
export interface Crop {
  cx: number;
  cy: number;
  zoom: number;
}

/** The square as fractions: `x` of the width, `y` of the height, `side` of the short side. */
export interface CropFractions {
  x: number;
  y: number;
  side: number;
}

export const MAX_ZOOM = 4;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Side of the framed square, in image pixels. */
export const sideOf = (crop: Crop, size: ImageSize) =>
  Math.min(size.width, size.height) / crop.zoom;

/** Keeps the zoom in range and the square inside the image. */
function fit(crop: Crop, size: ImageSize): Crop {
  const zoom = clamp(crop.zoom, 1, MAX_ZOOM);
  const half = Math.min(size.width, size.height) / zoom / 2;
  return {
    cx: clamp(crop.cx, half, size.width - half),
    cy: clamp(crop.cy, half, size.height - half),
    zoom,
  };
}

/** The centre square, as the app took it before. */
export const initialCrop = (size: ImageSize): Crop => ({
  cx: size.width / 2,
  cy: size.height / 2,
  zoom: 1,
});

/**
 * Moves the photo by a drag of `dx` × `dy` frame pixels in a `frame`-pixel frame: the photo
 * follows the finger, so the square moves the other way.
 */
export function panCrop(crop: Crop, size: ImageSize, dx: number, dy: number, frame: number): Crop {
  const scale = sideOf(crop, size) / frame;
  return fit({ ...crop, cx: crop.cx - dx * scale, cy: crop.cy - dy * scale }, size);
}

/** Sets the zoom around the current centre. */
export const zoomCrop = (crop: Crop, size: ImageSize, zoom: number): Crop =>
  fit({ ...crop, zoom }, size);

export function cropFractions(crop: Crop, size: ImageSize): CropFractions {
  const side = sideOf(crop, size);
  return {
    x: (crop.cx - side / 2) / size.width,
    y: (crop.cy - side / 2) / size.height,
    side: side / Math.min(size.width, size.height),
  };
}
