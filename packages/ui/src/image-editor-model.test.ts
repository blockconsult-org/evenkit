import { describe, expect, it } from "vitest";
import { ImageCropError, imageCropGeometry, type ImageCropSettings } from "./image-editor-model.js";

const crop: ImageCropSettings = { rotation: 0, zoom: 1, positionX: 0.5, positionY: 0.5, aspectRatio: 1 };
describe("image crop geometry", () => {
  it("crops within the rotated dimensions and applies position after zoom", () => {
    expect(imageCropGeometry(800, 400, { ...crop, rotation: 90 }, { maxWidth: 256, maxHeight: 256 })).toEqual({ rotatedWidth: 400, rotatedHeight: 800, cropX: 0, cropY: 200, cropWidth: 400, cropHeight: 400, outputWidth: 256, outputHeight: 256 });
    const positioned = imageCropGeometry(800, 400, { ...crop, rotation: 90, zoom: 2, positionX: 1, positionY: 0 });
    expect([positioned.cropX, positioned.cropY, positioned.cropWidth, positioned.cropHeight]).toEqual([200, 0, 200, 200]);
  });
  it("obeys dimension and pixel caps without enlarging a small source", () => {
    const bounded = imageCropGeometry(4000, 3000, { ...crop, aspectRatio: 16 / 9 }, { maxWidth: 1200, maxHeight: 1200, maxPixels: 250_000 });
    expect(bounded.outputWidth * bounded.outputHeight).toBeLessThanOrEqual(250_000);
    expect(bounded.outputWidth / bounded.outputHeight).toBeCloseTo(16 / 9, 2);
    expect(imageCropGeometry(40, 60, crop).outputWidth).toBe(40);
    expect(() => imageCropGeometry(40, 60, { ...crop, zoom: 2 }, { minWidth: 32 })).toThrow("at least");
    expect(() => imageCropGeometry(1000, 100, { ...crop, aspectRatio: 10 }, { maxPixels: 1 })).toThrow("at least");
    expect(() => imageCropGeometry(1, 1, { ...crop, zoom: 8 })).toThrow("at least");
  });
  it("exposes structured minimum dimensions without changing the legacy error", () => {
    try { imageCropGeometry(40, 60, { ...crop, zoom: 2 }, { minWidth: 32, minHeight: 24 }); }
    catch (error) {
      expect(error).toBeInstanceOf(RangeError);
      expect(error).toBeInstanceOf(ImageCropError);
      expect((error as ImageCropError).issue).toEqual({ code: "minimum", width: 32, height: 24 });
      expect((error as Error).message).toBe("The crop must provide at least 32 × 24 pixels. Reduce the zoom or choose a larger image.");
      return;
    }
    throw new Error("Expected the undersized crop to be rejected.");
  });
  it("rejects unsafe allocation limits and nonfinite crop parameters", () => {
    expect(() => imageCropGeometry(500, 500, { ...crop, zoom: NaN })).toThrow();
    expect(() => imageCropGeometry(500, 500, crop, { maxPixels: 100_000_000 })).toThrow();
    expect(() => imageCropGeometry(500, 500, { ...crop, positionX: 1.1 })).toThrow();
  });
});
