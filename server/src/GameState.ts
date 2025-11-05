import {
  WorldStateData,
  TileData,
  ObjectData,
  DroppedItemData,
} from './NetworkProtocol';

interface StoredObject {
  x: number;
  z: number;
  type: string;
  metadata?: any;
}

interface StoredItem {
  x: number;
  z: number;
  itemType: string;
}

/**
 * GameState manages the server-side world state
 */
export class GameState {
  private width: number;
  private height: number;
  private seed: number;
  private objects: Map<string, StoredObject> = new Map();
  private droppedItems: Map<string, StoredItem> = new Map();

  constructor(width: number, height: number, seed?: number) {
    this.width = width;
    this.height = height;
    this.seed = seed || Math.floor(Math.random() * 1000000);
  }

  /**
   * Generate world (populate with objects)
   */
  public generateWorld(): void {
    // For now, we'll generate a simple world with some trees and rocks
    // In a full implementation, this would use the same WorldGenerator as the client

    const halfWidth = Math.floor(this.width / 2);
    const halfHeight = Math.floor(this.height / 2);

    // Generate random objects
    const objectCount = 200; // Total objects to spawn

    for (let i = 0; i < objectCount; i++) {
      const x = Math.floor(Math.random() * this.width) - halfWidth;
      const z = Math.floor(Math.random() * this.height) - halfHeight;

      // Skip spawn area
      if (Math.abs(x) < 10 && Math.abs(z) < 10) {
        continue;
      }

      // Random object type
      const rand = Math.random();
      let type = 'tree';
      if (rand > 0.7) type = 'rock';
      else if (rand > 0.9) type = 'boulder';

      this.addObject(x, z, type);
    }

    console.log(`🌲 Generated ${this.objects.size} objects`);
  }

  /**
   * Create tile key
   */
  private getTileKey(x: number, z: number): string {
    return `${x},${z}`;
  }

  /**
   * Add object to world
   */
  public addObject(x: number, z: number, type: string, metadata?: any): void {
    const key = this.getTileKey(x, z);
    this.objects.set(key, { x, z, type, metadata });
  }

  /**
   * Remove object from world
   */
  public removeObject(x: number, z: number): void {
    const key = this.getTileKey(x, z);
    this.objects.delete(key);
  }

  /**
   * Get object at position
   */
  public getObject(x: number, z: number): StoredObject | undefined {
    const key = this.getTileKey(x, z);
    return this.objects.get(key);
  }

  /**
   * Add dropped item
   */
  public addDroppedItem(x: number, z: number, itemType: string): void {
    const key = this.getTileKey(x, z);
    this.droppedItems.set(key, { x, z, itemType });
  }

  /**
   * Remove dropped item
   */
  public removeDroppedItem(x: number, z: number): void {
    const key = this.getTileKey(x, z);
    this.droppedItems.delete(key);
  }

  /**
   * Get dropped item at position
   */
  public getDroppedItem(x: number, z: number): StoredItem | undefined {
    const key = this.getTileKey(x, z);
    return this.droppedItems.get(key);
  }

  /**
   * Serialize world state for sending to clients
   */
  public serialize(): WorldStateData {
    // Convert objects to array
    const objects: ObjectData[] = Array.from(this.objects.values()).map((obj) => ({
      x: obj.x,
      z: obj.z,
      type: obj.type,
      metadata: obj.metadata,
    }));

    // Convert dropped items to array
    const droppedItems: DroppedItemData[] = Array.from(this.droppedItems.values()).map((item) => ({
      x: item.x,
      z: item.z,
      itemType: item.itemType,
    }));

    // For tiles, we just send metadata - the client will generate the terrain from the seed
    // We only need to send tiles that have been modified (for now, none)
    const tiles: TileData[] = [];

    return {
      seed: this.seed,
      width: this.width,
      height: this.height,
      tiles,
      objects,
      droppedItems,
    };
  }

  /**
   * Get world seed
   */
  public getSeed(): number {
    return this.seed;
  }

  /**
   * Get world dimensions
   */
  public getDimensions(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }
}
