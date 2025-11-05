import { TileType } from '../types';

/**
 * Biome types for world generation
 */
export enum BiomeType {
  OCEAN = 'ocean',
  BEACH = 'beach',
  PLAINS = 'plains',
  FOREST = 'forest',
  MOUNTAINS = 'mountains',
  DESERT = 'desert',
  SWAMP = 'swamp',
  TUNDRA = 'tundra',
  ROCKY_HILLS = 'rocky_hills',
  SAVANNA = 'savanna',
  BADLANDS = 'badlands',
}

/**
 * Biome configuration
 */
export interface BiomeConfig {
  name: string;
  primaryTile: TileType;
  secondaryTile?: TileType;
  baseHeight: number;
  heightVariation: number;
  objectDensity: number; // 0-1, how many objects spawn
  objectTypes: string[]; // Types of objects that spawn in this biome
}

/**
 * Biome definitions
 */
export const BIOMES: Record<BiomeType, BiomeConfig> = {
  [BiomeType.OCEAN]: {
    name: 'Ocean',
    primaryTile: TileType.WATER,
    baseHeight: -0.4,
    heightVariation: 0.1,
    objectDensity: 0,
    objectTypes: [],
  },
  [BiomeType.BEACH]: {
    name: 'Beach',
    primaryTile: TileType.SAND,
    secondaryTile: TileType.GRAVEL,
    baseHeight: 0,
    heightVariation: 0.05,
    objectDensity: 0.05,
    objectTypes: ['rock'],
  },
  [BiomeType.PLAINS]: {
    name: 'Plains',
    primaryTile: TileType.GRASS,
    secondaryTile: TileType.DIRT,
    baseHeight: 0,
    heightVariation: 0.1,
    objectDensity: 0.02,
    objectTypes: ['rock', 'grass_tuft'],
  },
  [BiomeType.FOREST]: {
    name: 'Forest',
    primaryTile: TileType.GRASS,
    secondaryTile: TileType.PODZOL,
    baseHeight: 0.1,
    heightVariation: 0.15,
    objectDensity: 0.3,
    objectTypes: ['tree', 'bush'],
  },
  [BiomeType.MOUNTAINS]: {
    name: 'Mountains',
    primaryTile: TileType.STONE,
    secondaryTile: TileType.COBBLESTONE,
    baseHeight: 0.4,
    heightVariation: 0.3,
    objectDensity: 0.1,
    objectTypes: ['rock', 'boulder'],
  },
  [BiomeType.DESERT]: {
    name: 'Desert',
    primaryTile: TileType.SAND,
    secondaryTile: TileType.CLAY,
    baseHeight: 0,
    heightVariation: 0.1,
    objectDensity: 0.03,
    objectTypes: ['rock'],
  },
  [BiomeType.SWAMP]: {
    name: 'Swamp',
    primaryTile: TileType.MUD,
    secondaryTile: TileType.COARSE_DIRT,
    baseHeight: -0.1,
    heightVariation: 0.05,
    objectDensity: 0.15,
    objectTypes: ['tree', 'bush'],
  },
  [BiomeType.TUNDRA]: {
    name: 'Tundra',
    primaryTile: TileType.SNOW,
    secondaryTile: TileType.COARSE_DIRT,
    baseHeight: 0.1,
    heightVariation: 0.1,
    objectDensity: 0.02,
    objectTypes: ['rock'],
  },
  [BiomeType.ROCKY_HILLS]: {
    name: 'Rocky Hills',
    primaryTile: TileType.COBBLESTONE,
    secondaryTile: TileType.MOSSY_COBBLESTONE,
    baseHeight: 0.2,
    heightVariation: 0.2,
    objectDensity: 0.15,
    objectTypes: ['rock', 'boulder'],
  },
  [BiomeType.SAVANNA]: {
    name: 'Savanna',
    primaryTile: TileType.COARSE_DIRT,
    secondaryTile: TileType.CLAY,
    baseHeight: 0.05,
    heightVariation: 0.08,
    objectDensity: 0.08,
    objectTypes: ['tree', 'bush', 'grass_tuft'],
  },
  [BiomeType.BADLANDS]: {
    name: 'Badlands',
    primaryTile: TileType.CLAY,
    secondaryTile: TileType.GRAVEL,
    baseHeight: 0.15,
    heightVariation: 0.2,
    objectDensity: 0.05,
    objectTypes: ['rock'],
  },
};

/**
 * Get biome based on temperature and moisture
 */
export function getBiomeFromClimate(
  temperature: number, // -1 to 1
  moisture: number // -1 to 1
): BiomeType {
  // Ocean - very cold
  if (temperature < -0.65) {
    return BiomeType.OCEAN;
  }

  // Beach - near ocean
  if (temperature < -0.45) {
    return BiomeType.BEACH;
  }

  // Tundra - cold
  if (temperature < -0.2) {
    return BiomeType.TUNDRA;
  }

  // Swamp - warm and wet
  if (temperature > -0.1 && temperature < 0.25 && moisture > 0.4) {
    return BiomeType.SWAMP;
  }

  // Desert - hot and very dry
  if (temperature > 0.4 && moisture < -0.3) {
    return BiomeType.DESERT;
  }

  // Badlands - hot and moderately dry
  if (temperature > 0.35 && moisture >= -0.3 && moisture < -0.05) {
    return BiomeType.BADLANDS;
  }

  // Savanna - warm and dry
  if (temperature > 0.2 && temperature <= 0.35 && moisture < 0.05) {
    return BiomeType.SAVANNA;
  }

  // Mountains - very high temperature (represents elevation)
  if (temperature > 0.55) {
    return BiomeType.MOUNTAINS;
  }

  // Rocky Hills - moderately high with varied moisture
  if (temperature > 0.25 && temperature <= 0.55 && moisture >= 0.05 && moisture < 0.25) {
    return BiomeType.ROCKY_HILLS;
  }

  // Forest - moderate temp, high moisture
  if (moisture > 0.25) {
    return BiomeType.FOREST;
  }

  // Plains - moderate conditions
  if (temperature > -0.1 && temperature < 0.25) {
    return BiomeType.PLAINS;
  }

  // Default to plains
  return BiomeType.PLAINS;
}
