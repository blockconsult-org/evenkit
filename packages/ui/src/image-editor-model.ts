export interface ImageCropSettings {
  rotation: 0 | 90 | 180 | 270;
  zoom: number;
  /** Positions from 0 to 1 within the available travel on each rotated axis. */
  positionX: number;
  positionY: number;
  aspectRatio: number;
}
export interface ImageOutputConstraints {
  maxWidth?: number;
  maxHeight?: number;
  maxPixels?: number;
  minWidth?: number;
  minHeight?: number;
}
export interface ImageCropGeometry {
  rotatedWidth: number; rotatedHeight: number;
  cropX: number; cropY: number; cropWidth: number; cropHeight: number;
  outputWidth: number; outputHeight: number;
}

export type ImageCropIssue =
  | { code: "sourceDimensions" | "settings" | "constraints" | "canvas" | "quality" | "export" | "crossOrigin" | "format" }
  | { code: "minimum"; width: number; height: number };
export function imageCropIssueMessage(issue: ImageCropIssue): string {
  switch (issue.code) {
    case "sourceDimensions": return "The source image dimensions are not supported.";
    case "settings": return "The crop settings are outside the supported range.";
    case "constraints": return "The output size constraints are invalid.";
    case "minimum": return `The crop must provide at least ${issue.width} × ${issue.height} pixels. Reduce the zoom or choose a larger image.`;
    case "canvas": return "Canvas image editing is unavailable in this browser.";
    case "quality": return "Image quality must be between 0 and 1.";
    case "export": return "The browser could not export this image.";
    case "crossOrigin": return "This image cannot be exported. Use a local file or a server that permits image access.";
    case "format": return "This browser does not support the selected output format. Choose PNG.";
  }
}
/** RangeError compatibility is retained for crop and output constraint failures. */
export class ImageCropError extends RangeError {
  readonly issue: ImageCropIssue;
  constructor(issue: ImageCropIssue) { super(imageCropIssueMessage(issue)); this.name = "ImageCropError"; this.issue = issue; }
}

/** Calculates a crop in rotated source pixels; output never enlarges the source. */
export function imageCropGeometry(width: number, height: number, settings: ImageCropSettings, constraints: ImageOutputConstraints = {}): ImageCropGeometry {
  if (![width, height].every(value => Number.isInteger(value) && value > 0 && value <= 32768)) throw new ImageCropError({ code: "sourceDimensions" });
  if (![0, 90, 180, 270].includes(settings.rotation) || !Number.isFinite(settings.zoom) || settings.zoom < 1 || settings.zoom > 8 || !Number.isFinite(settings.aspectRatio) || settings.aspectRatio < 0.1 || settings.aspectRatio > 10 || ![settings.positionX, settings.positionY].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) throw new ImageCropError({ code: "settings" });
  const maxWidth = constraints.maxWidth ?? 1024, maxHeight = constraints.maxHeight ?? 1024, maxPixels = constraints.maxPixels ?? 1_048_576;
  const minWidth = constraints.minWidth ?? 1, minHeight = constraints.minHeight ?? 1;
  if (![maxWidth, maxHeight, maxPixels, minWidth, minHeight].every(value => Number.isSafeInteger(value) && value > 0) || maxWidth > 8192 || maxHeight > 8192 || maxPixels > 16_777_216 || minWidth > maxWidth || minHeight > maxHeight) throw new ImageCropError({ code: "constraints" });
  const sideways = settings.rotation === 90 || settings.rotation === 270;
  const rotatedWidth = sideways ? height : width, rotatedHeight = sideways ? width : height;
  const cropWidth = Math.min(rotatedWidth, rotatedHeight * settings.aspectRatio) / settings.zoom;
  const cropHeight = cropWidth / settings.aspectRatio;
  const scale = Math.min(1, maxWidth / cropWidth, maxHeight / cropHeight, Math.sqrt(maxPixels / (cropWidth * cropHeight)));
  const outputWidth = Math.floor(cropWidth * scale);
  const outputHeight = Math.floor(cropHeight * scale);
  if (outputWidth < minWidth || outputHeight < minHeight) throw new ImageCropError({ code: "minimum", width: minWidth, height: minHeight });
  return { rotatedWidth, rotatedHeight, cropX: (rotatedWidth - cropWidth) * settings.positionX, cropY: (rotatedHeight - cropHeight) * settings.positionY, cropWidth, cropHeight, outputWidth, outputHeight };
}

export function drawImageCrop(canvas: HTMLCanvasElement, image: CanvasImageSource, width: number, height: number, settings: ImageCropSettings, constraints?: ImageOutputConstraints): ImageCropGeometry {
  const geometry = imageCropGeometry(width, height, settings, constraints);
  canvas.width = geometry.outputWidth; canvas.height = geometry.outputHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new ImageCropError({ code: "canvas" });
  context.scale(geometry.outputWidth / geometry.cropWidth, geometry.outputHeight / geometry.cropHeight);
  context.translate(-geometry.cropX, -geometry.cropY);
  context.translate(geometry.rotatedWidth / 2, geometry.rotatedHeight / 2);
  context.rotate(settings.rotation * Math.PI / 180);
  context.drawImage(image, -width / 2, -height / 2, width, height);
  return geometry;
}

export async function exportImageCrop(image: HTMLImageElement, settings: ImageCropSettings, constraints: ImageOutputConstraints = {}, type: "image/png" | "image/jpeg" | "image/webp" = "image/png", quality = 0.9): Promise<{ blob: Blob; width: number; height: number }> {
  if (!Number.isFinite(quality) || quality < 0 || quality > 1) throw new ImageCropError({ code: "quality" });
  const canvas = document.createElement("canvas");
  const geometry = drawImageCrop(canvas, image, image.naturalWidth, image.naturalHeight, settings, constraints);
  const blob = await new Promise<Blob>((resolve, reject) => {
    try { canvas.toBlob(value => value ? resolve(value) : reject(new ImageCropError({ code: "export" })), type, quality); }
    catch { reject(new ImageCropError({ code: "crossOrigin" })); }
  });
  // Some browsers silently fall back to PNG for unsupported encodings.
  if (blob.type !== type) throw new ImageCropError({ code: "format" });
  return { blob, width: geometry.outputWidth, height: geometry.outputHeight };
}
