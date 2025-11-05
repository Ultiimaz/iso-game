import { TileType } from '../types';
import { BiomeType, BIOMES, getBiomeFromClimate } from './Biome';
import { GameObjectType } from '../entities/GameObject';

/**
 * Procedural world generation with seed support and biome system
 */
export class WorldGenerator {
  private seed: number;

  constructor(seed?: number) {
    this.seed = seed ?? Math.floor(Math.random() * 1000000);
    console.log(`🌍 World seed: ${this.seed}`);
  }

  /**
   * Seeded random number generator
   */
  private seededRandom(x: number, z: number): number {
    const value = Math.sin(x * 12.9898 + z * 78.233 + this.seed) * 43758.5453;
    return value - Math.floor(value);
  }

  /**
   * Get noise value for position
   */
  private noise(x: number, z: number, scale: number = 1): number {
    const scaledX = x * scale;
    const scaledZ = z * scale;
    return this.seededRandom(scaledX, scaledZ);
  }

  /**
   * Multi-octave noise for more natural terrain
   */
  private multiOctaveNoise(x: number, z: number): number {
    const noise1 = Math.sin(x * 0.2) * Math.cos(z * 0.2);
    const noise2 = Math.sin(x * 0.5 + this.seed) * Math.cos(z * 0.5 + this.seed);
    const noise3 = this.noise(x, z, 0.1);

    return (noise1 + noise2 * 0.5 + noise3 * 0.3) / 1.8;
  }

  /**
   * Get biome for position using climate system
   */
  private getBiome(x: number, z: number): BiomeType {
    // Use multiple scales of noise for more varied terrain
    const temp1 = Math.sin(x * 0.015) * Math.cos(z * 0.015);
    const temp2 = this.noise(x, z, 0.05) - 0.5;
    const temperature = (temp1 * 0.7 + temp2 * 0.3);

    // Add varied moisture patterns
    const moist1 = Math.sin(x * 0.02 + 50) * Math.cos(z * 0.02 + 50);
    const moist2 = this.noise(x + 1000, z + 1000, 0.04) - 0.5;
    const moisture = (moist1 * 0.6 + moist2 * 0.4);

    return getBiomeFromClimate(temperature, moisture);
  }

  /**
   * Check if position is inside a lake
   */
  private isLake(x: number, z: number): boolean {
    // Generate lakes at specific seed points
    // Check multiple potential lake centers
    const numLakes = 8; // Number of lakes to generate

    for (let i = 0; i < numLakes; i++) {
      // Generate lake center position using seed
      const lakeCenterX = Math.floor((this.seededRandom(i * 100, i * 200) - 0.5) * 80);
      const lakeCenterZ = Math.floor((this.seededRandom(i * 300, i * 400) - 0.5) * 80);

      // Don't spawn lakes in starting area
      const lakeCenterDist = Math.sqrt(lakeCenterX * lakeCenterX + lakeCenterZ * lakeCenterZ);
      if (lakeCenterDist < 20) continue;

      // Calculate distance from this lake center
      const dx = x - lakeCenterX;
      const dz = z - lakeCenterZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      // Lake size: random between 3-8 tiles radius
      const lakeSize = 3 + this.seededRandom(i * 500, i * 600) * 5;

      // Add noise for organic lake shape
      const shapeNoise = this.noise(x, z, 0.3) * 1.5;

      if (dist < lakeSize + shapeNoise) {
        return true;
      }
    }

    return false;
  }

  /**
   * Generate tile type and height for position using biome system
   */
  public generateTile(x: number, z: number): {
    type: TileType;
    height: number;
    shouldSpawnObject: boolean;
    objectType?: GameObjectType;
  } {
    const distance = Math.sqrt(x * x + z * z);

    // Spawn area - always safe stone platform (very small, just immediate spawn)
    if (distance < 2) {
      return {
        type: TileType.STONE,
        height: 0,
        shouldSpawnObject: false,
      };
    }

    // Check for lakes first (before starting area)
    if (this.isLake(x, z)) {
      return {
        type: TileType.WATER,
        height: -0.2, // Slightly lower than ground
        shouldSpawnObject: false,
      };
    }

    // Create ideal starting area with LOTS of grass/dirt for villages (15 tile radius)
    if (distance < 15) {
      // Use simple noise for slight variation in starting area
      const variation = this.seededRandom(x, z);
      const tileType = variation < 0.7 ? TileType.GRASS : TileType.DIRT;

      return {
        type: tileType,
        height: 0,
        shouldSpawnObject: variation < 0.15, // 15% chance of object
        objectType: variation < 0.1 ? GameObjectType.TREE : GameObjectType.BUSH,
      };
    }

    // Get biome for this position (beyond starting area)
    const biome = this.getBiome(x, z);
    const biomeConfig = BIOMES[biome];

    // Calculate height with variation
    const heightNoise = this.multiOctaveNoise(x, z);
    const height = biomeConfig.baseHeight + heightNoise * biomeConfig.heightVariation;

    // Determine tile type with more variation
    let tileType = biomeConfig.primaryTile;

    // Add variation with secondary tile (increased chance)
    if (biomeConfig.secondaryTile) {
      const variation = this.seededRandom(x, z);
      if (variation < 0.45) {  // Increased from 0.3 to 0.45 for more variety
        tileType = biomeConfig.secondaryTile;
      }
    }

    // Determine if object should spawn
    const objectRandom = this.seededRandom(x + 1000, z + 1000);
    const shouldSpawnObject = objectRandom < biomeConfig.objectDensity;

    let objectType: GameObjectType | undefined;
    if (shouldSpawnObject && biomeConfig.objectTypes.length > 0) {
      // Pick random object type from biome's available types
      const typeIndex = Math.floor(
        this.seededRandom(x + 2000, z + 2000) * biomeConfig.objectTypes.length
      );
      const objectTypeString = biomeConfig.objectTypes[typeIndex];

      // Convert string to GameObjectType
      objectType = this.stringToObjectType(objectTypeString);
    }

    return { type: tileType, height, shouldSpawnObject, objectType };
  }

  /**
   * Convert string to GameObjectType enum
   */
  private stringToObjectType(str: string): GameObjectType {
    switch (str) {
      case 'tree':
        return GameObjectType.TREE;
      case 'rock':
        return GameObjectType.ROCK;
      case 'boulder':
        return GameObjectType.BOULDER;
      case 'bush':
        return GameObjectType.BUSH;
      case 'grass_tuft':
        return GameObjectType.GRASS_TUFT;
      default:
        return GameObjectType.ROCK;
    }
  }

  /**
   * Get world seed
   */
  public getSeed(): number {
    return this.seed;
  }

  /**
   * Set world seed (for loading saved worlds)
   */
  public setSeed(seed: number): void {
    this.seed = seed;
  }
}
