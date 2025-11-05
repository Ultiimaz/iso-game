import {
  DataTexture,
  NearestFilter,
  RGBAFormat,
  UnsignedByteType,
  ClampToEdgeWrapping,
} from 'three';

/**
 * Utility functions for cel-shaded / toon rendering
 */

/**
 * Create a gradient map for toon shading
 * @param levels Number of color bands (2-5 typical for cel-shading)
 * @returns DataTexture for use with MeshToonMaterial
 */
export function createToonGradientMap(levels: number = 3): DataTexture {
  // Create gradient with distinct color bands
  const size = 256;
  const data = new Uint8Array(size * 4);

  for (let i = 0; i < size; i++) {
    // Quantize the gradient into discrete bands
    const value = Math.floor((i / size) * levels) / levels;
    const byte = Math.floor(value * 255);

    data[i * 4] = byte;     // R
    data[i * 4 + 1] = byte; // G
    data[i * 4 + 2] = byte; // B
    data[i * 4 + 3] = 255;  // A
  }

  const texture = new DataTexture(data, size, 1, RGBAFormat, UnsignedByteType);
  texture.needsUpdate = true;
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;

  return texture;
}

/**
 * Create a soft cel-shading gradient (more bands for subtlety)
 */
export function createSoftToonGradient(): DataTexture {
  return createToonGradientMap(4);
}

/**
 * Create a hard cel-shading gradient (fewer bands for strong effect)
 */
export function createHardToonGradient(): DataTexture {
  return createToonGradientMap(2);
}

/**
 * Create a medium cel-shading gradient (balanced)
 */
export function createMediumToonGradient(): DataTexture {
  return createToonGradientMap(3);
}
