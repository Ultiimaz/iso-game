/**
 * Color palette for the bright & beautiful fantasy/medieval world
 */

export const Colors = {
  // Nature & Grass
  grass: {
    vibrant: 0x2ecc71,
    lime: 0xa8e063,
    dark: 0x27ae60,
  },

  // Stone & Paths
  stone: {
    grey: 0x95a5a6,
    tan: 0xd4c5b9,
    dark: 0x7f8c8d,
  },

  // Wood & Trees
  wood: {
    rich: 0x8b6f47,
    honey: 0xc19a6b,
    bark: 0x6b5344,
  },

  // Water
  water: {
    bright: 0x7dd3fc, // Beautiful light blue
    aqua: 0x5fd3f3,   // Light turquoise
    deep: 0x4299e1,   // Lighter deep blue
  },

  // Magic & Accents
  magic: {
    purple: 0x9b59b6,
    gold: 0xf39c12,
    cyan: 0x1abc9c,
  },

  // Character colors
  character: {
    skin: {
      peachy: 0xffbe76,
      warm: 0xff9a76,
    },
    clothing: {
      red: 0xe74c3c,
      blue: 0x3498db,
      green: 0x27ae60,
      yellow: 0xf1c40f,
    },
  },

  // Shadows & Ambient
  shadow: 0x2c3e50,
  ambient: 0xffffff,
  sky: 0x87ceeb,
} as const;

export type ColorPalette = typeof Colors;
