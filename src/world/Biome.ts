import { TileType } from '../types';

/**
 * Biome types for world generation
 */
export enum BiomeType {
  // Ocean and coast
  OCEAN = 'ocean',
  DEEP_OCEAN = 'deep_ocean',
  BEACH = 'beach',
  STONE_BEACH = 'stone_beach',

  // Plains variants
  PLAINS = 'plains',
  FLOWER_PLAINS = 'flower_plains',
  ICE_PLAINS = 'ice_plains',

  // Forest variants
  FOREST = 'forest',
  BIRCH_FOREST = 'birch_forest',
  DARK_FOREST = 'dark_forest',
  TAIGA = 'taiga',
  JUNGLE = 'jungle',

  // Mountains and hills
  MOUNTAINS = 'mountains',
  SNOWY_MOUNTAINS = 'snowy_mountains',
  ROCKY_HILLS = 'rocky_hills',

  // Hot biomes
  DESERT = 'desert',
  SAVANNA = 'savanna',
  BADLANDS = 'badlands',

  // Wet biomes
  SWAMP = 'swamp',

  // Cold biomes
  TUNDRA = 'tundra',
  SNOWY_TUNDRA = 'snowy_tundra',

  // Special
  MUSHROOM_FIELDS = 'mushroom_fields',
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
  [BiomeType.DEEP_OCEAN]: {
    name: 'Deep Ocean',
    primaryTile: TileType.WATER,
    baseHeight: -0.6,
    heightVariation: 0.1,
    objectDensity: 0,
    objectTypes: [],
  },
  [BiomeType.STONE_BEACH]: {
    name: 'Stone Beach',
    primaryTile: TileType.STONE,
    secondaryTile: TileType.GRAVEL,
    baseHeight: 0,
    heightVariation: 0.05,
    objectDensity: 0.1,
    objectTypes: ['rock', 'boulder'],
  },
  [BiomeType.FLOWER_PLAINS]: {
    name: 'Flower Plains',
    primaryTile: TileType.GRASS,
    secondaryTile: TileType.DIRT,
    baseHeight: 0,
    heightVariation: 0.08,
    objectDensity: 0.08,
    objectTypes: ['grass_tuft', 'bush'],
  },
  [BiomeType.ICE_PLAINS]: {
    name: 'Ice Plains',
    primaryTile: TileType.SNOW,
    secondaryTile: TileType.DIRT,
    baseHeight: 0,
    heightVariation: 0.05,
    objectDensity: 0.01,
    objectTypes: ['rock'],
  },
  [BiomeType.BIRCH_FOREST]: {
    name: 'Birch Forest',
    primaryTile: TileType.GRASS,
    secondaryTile: TileType.DIRT,
    baseHeight: 0.1,
    heightVariation: 0.1,
    objectDensity: 0.25,
    objectTypes: ['tree', 'bush', 'grass_tuft'],
  },
  [BiomeType.DARK_FOREST]: {
    name: 'Dark Forest',
    primaryTile: TileType.PODZOL,
    secondaryTile: TileType.COARSE_DIRT,
    baseHeight: 0.12,
    heightVariation: 0.15,
    objectDensity: 0.45,
    objectTypes: ['tree'],
  },
  [BiomeType.TAIGA]: {
    name: 'Taiga',
    primaryTile: TileType.GRASS,
    secondaryTile: TileType.PODZOL,
    baseHeight: 0.1,
    heightVariation: 0.15,
    objectDensity: 0.25,
    objectTypes: ['tree', 'bush'],
  },
  [BiomeType.JUNGLE]: {
    name: 'Jungle',
    primaryTile: TileType.GRASS,
    secondaryTile: TileType.PODZOL,
    baseHeight: 0.05,
    heightVariation: 0.12,
    objectDensity: 0.5,
    objectTypes: ['tree', 'bush'],
  },
  [BiomeType.SNOWY_MOUNTAINS]: {
    name: 'Snowy Mountains',
    primaryTile: TileType.SNOW,
    secondaryTile: TileType.STONE,
    baseHeight: 0.5,
    heightVariation: 0.3,
    objectDensity: 0.05,
    objectTypes: ['rock', 'boulder'],
  },
  [BiomeType.SNOWY_TUNDRA]: {
    name: 'Snowy Tundra',
    primaryTile: TileType.SNOW,
    secondaryTile: TileType.DIRT,
    baseHeight: 0.1,
    heightVariation: 0.08,
    objectDensity: 0.01,
    objectTypes: ['rock'],
  },
  [BiomeType.MUSHROOM_FIELDS]: {
    name: 'Mushroom Fields',
    primaryTile: TileType.MUD,
    secondaryTile: TileType.GRASS,
    baseHeight: 0.05,
    heightVariation: 0.05,
    objectDensity: 0.2,
    objectTypes: ['bush', 'grass_tuft'],
  },
};

/**
 * Get biome based on temperature and moisture
 * Enhanced with more biome variants for natural variety
 */
export function getBiomeFromClimate(
  temperature: number, // -1 to 1
  moisture: number // -1 to 1
): BiomeType {
  // Very cold biomes
  if (temperature < -0.5) {
    if (moisture > 0.3) {
      return BiomeType.SNOWY_TUNDRA;
    }
    return BiomeType.ICE_PLAINS;
  }

  // Cold biomes
  if (temperature < -0.2) {
    if (moisture > 0.4) {
      return BiomeType.TAIGA;
    }
    return BiomeType.TUNDRA;
  }

  // Cool biomes
  if (temperature < 0) {
    if (moisture > 0.5) {
      return BiomeType.DARK_FOREST;
    } else if (moisture > 0.2) {
      return BiomeType.BIRCH_FOREST;
    }
    return BiomeType.PLAINS;
  }

  // Moderate temperature biomes
  if (temperature < 0.25) {
    // Very wet
    if (moisture > 0.4) {
      return BiomeType.SWAMP;
    }
    // Wet
    if (moisture > 0.25) {
      return BiomeType.FOREST;
    }
    // Moderate moisture
    if (moisture > 0) {
      return BiomeType.FLOWER_PLAINS;
    }
    // Dry
    return BiomeType.PLAINS;
  }

  // Warm biomes
  if (temperature < 0.5) {
    // Very wet - jungle
    if (moisture > 0.5) {
      return BiomeType.JUNGLE;
    }
    // Wet
    if (moisture > 0.2) {
      return BiomeType.FOREST;
    }
    // Moderate
    if (moisture > -0.1) {
      return BiomeType.SAVANNA;
    }
    // Dry
    if (moisture > -0.3) {
      return BiomeType.BADLANDS;
    }
    // Very dry
    return BiomeType.DESERT;
  }

  // Hot biomes
  if (moisture < -0.2) {
    return BiomeType.DESERT;
  }
  if (moisture < 0.1) {
    return BiomeType.BADLANDS;
  }

  return BiomeType.SAVANNA;
}
