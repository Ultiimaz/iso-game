import { TileType } from '../types';
import { BiomeType, BIOMES, getBiomeFromClimate } from './Biome';
import { GameObjectType } from '../entities/GameObject';
import { createNoise2D, NoiseFunction2D } from 'simplex-noise';
import alea from 'alea';

/**
 * Procedural world generation with seed support and biome system
 * Uses Perlin/Simplex noise for natural terrain generation
 */
export class WorldGenerator {
  private seed: number;
  private noise2D: NoiseFunction2D;

  // Multiple noise layers for different terrain features
  private continentalnessNoise: NoiseFunction2D;
  private erosionNoise: NoiseFunction2D;
  private temperatureNoise: NoiseFunction2D;
  private moistureNoise: NoiseFunction2D;
  private detailNoise: NoiseFunction2D;

  constructor(seed?: number) {
    this.seed = seed ?? Math.floor(Math.random() * 1000000);
    console.log(`🌍 World seed: ${this.seed}`);

    // Initialize noise generators with seeded PRNGs
    const prng = alea(this.seed.toString());
    this.noise2D = createNoise2D(prng);

    // Create separate noise layers for different terrain features
    this.continentalnessNoise = createNoise2D(alea((this.seed + 1).toString()));
    this.erosionNoise = createNoise2D(alea((this.seed + 2).toString()));
    this.temperatureNoise = createNoise2D(alea((this.seed + 3).toString()));
    this.moistureNoise = createNoise2D(alea((this.seed + 4).toString()));
    this.detailNoise = createNoise2D(alea((this.seed + 5).toString()));
  }

  /**
   * Seeded random number generator (kept for legacy compatibility)
   */
  private seededRandom(x: number, z: number): number {
    const value = Math.sin(x * 12.9898 + z * 78.233 + this.seed) * 43758.5453;
    return value - Math.floor(value);
  }

  /**
   * Multi-octave Perlin noise (Fractal Brownian Motion)
   * Combines multiple octaves of noise at different frequencies and amplitudes
   */
  private fbm(x: number, z: number, octaves: number = 4, persistence: number = 0.5, lacunarity: number = 2.0, noiseFunc: NoiseFunction2D = this.noise2D, scale: number = 0.01): number {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0; // Used for normalizing result to 0.0 - 1.0

    for (let i = 0; i < octaves; i++) {
      total += noiseFunc(x * frequency * scale, z * frequency * scale) * amplitude;

      maxValue += amplitude;

      amplitude *= persistence;
      frequency *= lacunarity;
    }

    return total / maxValue;
  }

  /**
   * Get continentalness value (-1 to 1)
   * Determines if area is inland (high) or oceanic (low)
   * Very large scale for huge continent-sized features
   */
  private getContinentalness(x: number, z: number): number {
    return this.fbm(x, z, 3, 0.5, 2.0, this.continentalnessNoise, 0.003);
  }

  /**
   * Get erosion value (-1 to 1)
   * Determines if terrain is flat (low erosion) or mountainous (high erosion)
   * Large scale for mountain ranges
   */
  private getErosion(x: number, z: number): number {
    return this.fbm(x, z, 3, 0.5, 2.0, this.erosionNoise, 0.004);
  }

  /**
   * Get temperature value (-1 to 1)
   * Determines hot vs cold climate
   * Medium-large scale for temperature zones
   */
  private getTemperature(x: number, z: number): number {
    return this.fbm(x, z, 2, 0.6, 2.0, this.temperatureNoise, 0.005);
  }

  /**
   * Get moisture value (-1 to 1)
   * Determines dry vs wet climate
   * Medium scale for rainfall patterns
   */
  private getMoisture(x: number, z: number): number {
    return this.fbm(x, z, 2, 0.6, 2.0, this.moistureNoise, 0.006);
  }

  /**
   * Multi-octave noise for terrain height variation
   * Smaller scale for local height details
   */
  private multiOctaveNoise(x: number, z: number): number {
    return this.fbm(x, z, 4, 0.5, 2.0, this.detailNoise, 0.015);
  }

  /**
   * Get biome for position using enhanced climate system
   * Uses 4 climate factors: continentalness, erosion, temperature, moisture
   */
  private getBiome(x: number, z: number): BiomeType {
    const continentalness = this.getContinentalness(x, z);
    const erosion = this.getErosion(x, z);
    const temperature = this.getTemperature(x, z);
    const moisture = this.getMoisture(x, z);

    // Very rare mushroom fields (0.5% chance in specific conditions)
    if (continentalness > 0.2 && continentalness < 0.4 && moisture > 0.6 && this.seededRandom(x, z) < 0.005) {
      return BiomeType.MUSHROOM_FIELDS;
    }

    // Use continentalness and erosion to modify biome selection
    // Very low continentalness = deep ocean
    if (continentalness < -0.5) {
      return BiomeType.DEEP_OCEAN;
    }
    // Low continentalness = ocean
    if (continentalness < -0.3) {
      return BiomeType.OCEAN;
    }
    // Medium-low continentalness = beach (with variants)
    if (continentalness < 0.0) {
      // Stone beach near mountains
      if (erosion > 0.3) {
        return BiomeType.STONE_BEACH;
      }
      return BiomeType.BEACH;
    }

    // High erosion with high continentalness = mountains
    if (erosion > 0.4 && continentalness > 0.3) {
      // Check temperature for mountain type
      if (temperature < -0.3) {
        return BiomeType.SNOWY_MOUNTAINS;
      }
      return BiomeType.MOUNTAINS;
    }

    // Medium erosion = hills
    if (erosion > 0.2 && erosion <= 0.4) {
      return BiomeType.ROCKY_HILLS;
    }

    // Use temperature and moisture for flat terrain biomes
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

      // Add Perlin noise for organic lake shape
      const shapeNoise = this.detailNoise(x * 0.3, z * 0.3) * 1.5;

      if (dist < lakeSize + shapeNoise) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get biome with neighbor checking for smoother transitions
   * Applies transition logic at biome boundaries
   */
  private getBiomeWithTransition(x: number, z: number): BiomeType {
    const centerBiome = this.getBiome(x, z);

    // Check 4 cardinal neighbors
    const northBiome = this.getBiome(x, z - 1);
    const southBiome = this.getBiome(x, z + 1);
    const eastBiome = this.getBiome(x + 1, z);
    const westBiome = this.getBiome(x - 1, z);

    const neighbors = [northBiome, southBiome, eastBiome, westBiome];

    // Count different biomes around this tile
    const uniqueNeighbors = new Set(neighbors);
    const hasMultipleBiomes = uniqueNeighbors.size > 1;

    // If we're at a biome boundary, apply transition logic
    if (hasMultipleBiomes) {
      // Ocean to land transitions -> Beach or Stone Beach
      if (neighbors.some(b => b === BiomeType.OCEAN || b === BiomeType.DEEP_OCEAN)) {
        if (centerBiome === BiomeType.MOUNTAINS || centerBiome === BiomeType.SNOWY_MOUNTAINS) {
          return BiomeType.STONE_BEACH;
        }
        if (centerBiome !== BiomeType.OCEAN && centerBiome !== BiomeType.DEEP_OCEAN && centerBiome !== BiomeType.BEACH) {
          return BiomeType.BEACH;
        }
      }

      // Forest transitions
      if (centerBiome === BiomeType.DARK_FOREST && neighbors.some(b => b === BiomeType.PLAINS || b === BiomeType.FLOWER_PLAINS)) {
        // 50% chance to transition to regular forest at edge
        if (this.seededRandom(x, z) < 0.5) {
          return BiomeType.FOREST;
        }
      }

      // Cold to temperate transitions
      if ((centerBiome === BiomeType.ICE_PLAINS || centerBiome === BiomeType.SNOWY_TUNDRA) &&
          neighbors.some(b => b === BiomeType.PLAINS || b === BiomeType.FOREST)) {
        // Transition through tundra
        if (this.seededRandom(x + 100, z + 100) < 0.4) {
          return BiomeType.TUNDRA;
        }
      }
    }

    return centerBiome;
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

    // Get biome for this position with transition smoothing (beyond starting area)
    const biome = this.getBiomeWithTransition(x, z);
    const biomeConfig = BIOMES[biome];

    // Calculate height with smooth variation using Perlin noise
    const heightNoise = this.multiOctaveNoise(x, z);
    let height = biomeConfig.baseHeight + heightNoise * biomeConfig.heightVariation;

    // Add small-scale height details for more natural terrain
    const microDetail = this.fbm(x, z, 2, 0.4, 2.5, this.detailNoise, 0.05) * 0.02;
    height += microDetail;

    // Determine tile type with natural variation
    let tileType = biomeConfig.primaryTile;

    // Use Perlin noise for tile variation (more natural than random)
    if (biomeConfig.secondaryTile) {
      const variationNoise = this.fbm(x, z, 2, 0.5, 2.0, this.detailNoise, 0.08);
      // Map noise from -1..1 to 0..1
      const variation = (variationNoise + 1) / 2;

      // 50% chance of secondary tile, smoothly distributed
      if (variation > 0.5) {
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

  /**
   * Analyze biome distribution in a region (for debugging/visualization)
   */
  public analyzeBiomeDistribution(width: number, height: number): Map<BiomeType, number> {
    const biomeCount = new Map<BiomeType, number>();
    const halfWidth = Math.floor(width / 2);
    const halfHeight = Math.floor(height / 2);

    for (let x = -halfWidth; x < halfWidth; x++) {
      for (let z = -halfHeight; z < halfHeight; z++) {
        const biome = this.getBiomeWithTransition(x, z);
        biomeCount.set(biome, (biomeCount.get(biome) || 0) + 1);
      }
    }

    return biomeCount;
  }
}
