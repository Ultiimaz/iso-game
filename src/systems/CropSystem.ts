import { ItemType } from './Inventory';
import { GridPosition } from '../types';

/**
 * Crop type enumeration
 */
export enum CropType {
  WHEAT = 'wheat',
  CARROT = 'carrot',
  POTATO = 'potato',
  BEETROOT = 'beetroot',
  PUMPKIN = 'pumpkin',
  MELON = 'melon',
  SWEET_BERRIES = 'sweet_berries',
}

/**
 * Information about a specific crop type
 */
export interface CropInfo {
  type: CropType;
  maxStage: number; // Maximum growth stage (0-indexed)
  growthTime: number; // Time in milliseconds to reach max stage
  harvestItem: ItemType; // Item obtained when harvested
  harvestQuantity: { min: number; max: number }; // Random quantity range
  seedItem: ItemType; // Seed/item used to plant
  seedDropChance: number; // Chance to drop seeds when harvested (0-1)
  seedDropQuantity: { min: number; max: number }; // Seed drop range
}

/**
 * Instance of a planted crop
 */
export interface PlantedCrop {
  id: string; // Unique identifier
  position: GridPosition;
  cropType: CropType;
  currentStage: number;
  plantedTime: number; // Timestamp when planted
  lastGrowthTime: number; // Timestamp of last growth update
}

/**
 * CropSystem manages all planted crops and their growth
 */
export class CropSystem {
  private crops: Map<string, PlantedCrop> = new Map();
  private onCropGrowCallback?: (crop: PlantedCrop) => void;
  private onCropMatureCallback?: (crop: PlantedCrop) => void;

  // Crop definitions
  private static readonly CROP_INFO: Record<CropType, CropInfo> = {
    [CropType.WHEAT]: {
      type: CropType.WHEAT,
      maxStage: 7, // 8 stages total (0-7)
      growthTime: 12 * 60 * 1000, // 12 minutes (1.2 in-game days, since 1 day = 10 min)
      harvestItem: ItemType.WHEAT,
      harvestQuantity: { min: 1, max: 1 },
      seedItem: ItemType.WHEAT_SEEDS,
      seedDropChance: 0.75,
      seedDropQuantity: { min: 1, max: 3 },
    },
    [CropType.CARROT]: {
      type: CropType.CARROT,
      maxStage: 3, // 4 stages total (0-3)
      growthTime: 10 * 60 * 1000, // 10 minutes (1 in-game day)
      harvestItem: ItemType.CARROT,
      harvestQuantity: { min: 2, max: 4 },
      seedItem: ItemType.CARROT,
      seedDropChance: 1.0, // Always drops carrots
      seedDropQuantity: { min: 1, max: 3 },
    },
    [CropType.POTATO]: {
      type: CropType.POTATO,
      maxStage: 3, // 4 stages total (0-3)
      growthTime: 10 * 60 * 1000, // 10 minutes (1 in-game day)
      harvestItem: ItemType.POTATO,
      harvestQuantity: { min: 2, max: 4 },
      seedItem: ItemType.POTATO,
      seedDropChance: 1.0, // Always drops potatoes
      seedDropQuantity: { min: 1, max: 3 },
    },
    [CropType.BEETROOT]: {
      type: CropType.BEETROOT,
      maxStage: 3, // 4 stages total (0-3)
      growthTime: 10 * 60 * 1000, // 10 minutes (1 in-game day)
      harvestItem: ItemType.BEETROOT,
      harvestQuantity: { min: 1, max: 1 },
      seedItem: ItemType.BEETROOT_SEEDS,
      seedDropChance: 0.8,
      seedDropQuantity: { min: 1, max: 3 },
    },
    [CropType.PUMPKIN]: {
      type: CropType.PUMPKIN,
      maxStage: 7, // Stem grows through 7 stages, then spawns pumpkin
      growthTime: 15 * 60 * 1000, // 15 minutes (1.5 in-game days)
      harvestItem: ItemType.PUMPKIN,
      harvestQuantity: { min: 1, max: 1 },
      seedItem: ItemType.PUMPKIN_SEEDS,
      seedDropChance: 0.5,
      seedDropQuantity: { min: 1, max: 2 },
    },
    [CropType.MELON]: {
      type: CropType.MELON,
      maxStage: 7, // Stem grows through 7 stages, then spawns melon
      growthTime: 15 * 60 * 1000, // 15 minutes (1.5 in-game days)
      harvestItem: ItemType.MELON_SLICE,
      harvestQuantity: { min: 3, max: 7 },
      seedItem: ItemType.MELON_SEEDS,
      seedDropChance: 0.4,
      seedDropQuantity: { min: 1, max: 2 },
    },
    [CropType.SWEET_BERRIES]: {
      type: CropType.SWEET_BERRIES,
      maxStage: 3, // 4 stages total (0-3)
      growthTime: 8 * 60 * 1000, // 8 minutes
      harvestItem: ItemType.SWEET_BERRIES,
      harvestQuantity: { min: 2, max: 3 },
      seedItem: ItemType.SWEET_BERRIES,
      seedDropChance: 0.9,
      seedDropQuantity: { min: 1, max: 2 },
    },
  };

  /**
   * Plant a crop at a specific position
   */
  public plantCrop(position: GridPosition, seedItem: ItemType): PlantedCrop | null {
    const cropType = this.seedItemToCropType(seedItem);
    if (!cropType) {
      console.error(`Cannot plant: ${seedItem} is not a valid seed`);
      return null;
    }

    // Check if crop already exists at this position
    const existingId = this.getPositionKey(position);
    if (this.crops.has(existingId)) {
      console.warn(`Crop already exists at (${position.x}, ${position.z})`);
      return null;
    }

    const now = Date.now();
    const crop: PlantedCrop = {
      id: existingId,
      position,
      cropType,
      currentStage: 0,
      plantedTime: now,
      lastGrowthTime: now,
    };

    this.crops.set(crop.id, crop);
    console.log(`🌱 Planted ${cropType} at (${position.x}, ${position.z})`);
    return crop;
  }

  /**
   * Remove a crop (when harvested or destroyed)
   */
  public removeCrop(position: GridPosition): PlantedCrop | null {
    const id = this.getPositionKey(position);
    const crop = this.crops.get(id);
    if (crop) {
      this.crops.delete(id);
      console.log(`🌾 Removed ${crop.cropType} at (${position.x}, ${position.z})`);
      return crop;
    }
    return null;
  }

  /**
   * Get crop at a specific position
   */
  public getCrop(position: GridPosition): PlantedCrop | null {
    const id = this.getPositionKey(position);
    return this.crops.get(id) || null;
  }

  /**
   * Get all planted crops
   */
  public getAllCrops(): PlantedCrop[] {
    return Array.from(this.crops.values());
  }

  /**
   * Check if crop is fully grown
   */
  public isMature(crop: PlantedCrop): boolean {
    const info = CropSystem.CROP_INFO[crop.cropType];
    return crop.currentStage >= info.maxStage;
  }

  /**
   * Get crop info for a crop type
   */
  public static getCropInfo(cropType: CropType): CropInfo {
    return CropSystem.CROP_INFO[cropType];
  }

  /**
   * Update crop growth (called every frame)
   */
  public update(deltaTime: number): void {
    const now = Date.now();

    this.crops.forEach((crop) => {
      if (this.isMature(crop)) return; // Already fully grown

      const info = CropSystem.CROP_INFO[crop.cropType];
      const timePerStage = info.growthTime / (info.maxStage + 1);
      const timeSinceLastGrowth = now - crop.lastGrowthTime;

      // Check if enough time has passed for next growth stage
      if (timeSinceLastGrowth >= timePerStage) {
        crop.currentStage++;
        crop.lastGrowthTime = now;

        console.log(
          `🌿 ${crop.cropType} at (${crop.position.x}, ${crop.position.z}) grew to stage ${crop.currentStage}/${info.maxStage}`
        );

        // Trigger growth callback
        if (this.onCropGrowCallback) {
          this.onCropGrowCallback(crop);
        }

        // Check if now mature
        if (this.isMature(crop)) {
          console.log(
            `✨ ${crop.cropType} at (${crop.position.x}, ${crop.position.z}) is now MATURE!`
          );
          if (this.onCropMatureCallback) {
            this.onCropMatureCallback(crop);
          }
        }
      }
    });
  }

  /**
   * Force a crop to grow instantly (for bone meal, etc.)
   */
  public forceCropGrowth(position: GridPosition, stages: number = 1): boolean {
    const crop = this.getCrop(position);
    if (!crop) return false;

    const info = CropSystem.CROP_INFO[crop.cropType];
    const newStage = Math.min(crop.currentStage + stages, info.maxStage);

    if (newStage !== crop.currentStage) {
      crop.currentStage = newStage;
      crop.lastGrowthTime = Date.now();

      console.log(
        `⚡ ${crop.cropType} at (${position.x}, ${position.z}) instantly grew to stage ${crop.currentStage}/${info.maxStage}`
      );

      if (this.onCropGrowCallback) {
        this.onCropGrowCallback(crop);
      }

      if (this.isMature(crop) && this.onCropMatureCallback) {
        this.onCropMatureCallback(crop);
      }

      return true;
    }

    return false;
  }

  /**
   * Get harvest result for a mature crop
   */
  public getHarvestResult(crop: PlantedCrop): {
    items: ItemType[];
    seeds: ItemType[];
  } {
    const info = CropSystem.CROP_INFO[crop.cropType];
    const result = { items: [] as ItemType[], seeds: [] as ItemType[] };

    // Roll for harvest items
    const itemCount = this.randomInt(info.harvestQuantity.min, info.harvestQuantity.max);
    for (let i = 0; i < itemCount; i++) {
      result.items.push(info.harvestItem);
    }

    // Roll for seed drops
    if (Math.random() < info.seedDropChance) {
      const seedCount = this.randomInt(info.seedDropQuantity.min, info.seedDropQuantity.max);
      for (let i = 0; i < seedCount; i++) {
        result.seeds.push(info.seedItem);
      }
    }

    return result;
  }

  /**
   * Convert seed ItemType to CropType
   */
  private seedItemToCropType(seedItem: ItemType): CropType | null {
    switch (seedItem) {
      case ItemType.WHEAT_SEEDS:
        return CropType.WHEAT;
      case ItemType.CARROT:
        return CropType.CARROT;
      case ItemType.POTATO:
        return CropType.POTATO;
      case ItemType.BEETROOT_SEEDS:
        return CropType.BEETROOT;
      case ItemType.PUMPKIN_SEEDS:
        return CropType.PUMPKIN;
      case ItemType.MELON_SEEDS:
        return CropType.MELON;
      case ItemType.SWEET_BERRIES:
        return CropType.SWEET_BERRIES;
      default:
        return null;
    }
  }

  /**
   * Check if an item is a valid seed
   */
  public static isSeedItem(item: ItemType): boolean {
    return [
      ItemType.WHEAT_SEEDS,
      ItemType.CARROT,
      ItemType.POTATO,
      ItemType.BEETROOT_SEEDS,
      ItemType.PUMPKIN_SEEDS,
      ItemType.MELON_SEEDS,
      ItemType.SWEET_BERRIES,
    ].includes(item);
  }

  /**
   * Generate position key for map lookup
   */
  private getPositionKey(position: GridPosition): string {
    return `${position.x},${position.z}`;
  }

  /**
   * Random integer between min and max (inclusive)
   */
  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Set callback for when crop grows
   */
  public setOnCropGrowCallback(callback: (crop: PlantedCrop) => void): void {
    this.onCropGrowCallback = callback;
  }

  /**
   * Set callback for when crop becomes mature
   */
  public setOnCropMatureCallback(callback: (crop: PlantedCrop) => void): void {
    this.onCropMatureCallback = callback;
  }

  /**
   * Serialize all crops to JSON
   */
  public toJSON(): any {
    return {
      crops: Array.from(this.crops.values()).map((crop) => ({
        position: crop.position,
        cropType: crop.cropType,
        currentStage: crop.currentStage,
        plantedTime: crop.plantedTime,
        lastGrowthTime: crop.lastGrowthTime,
      })),
    };
  }

  /**
   * Load crops from JSON
   */
  public fromJSON(data: any): void {
    this.crops.clear();

    if (data.crops) {
      data.crops.forEach((cropData: any) => {
        const crop: PlantedCrop = {
          id: this.getPositionKey(cropData.position),
          position: cropData.position,
          cropType: cropData.cropType,
          currentStage: cropData.currentStage,
          plantedTime: cropData.plantedTime,
          lastGrowthTime: cropData.lastGrowthTime,
        };
        this.crops.set(crop.id, crop);
      });

      console.log(`🌾 Loaded ${this.crops.size} crops from save data`);
    }
  }

  /**
   * Clear all crops
   */
  public clear(): void {
    this.crops.clear();
  }
}
