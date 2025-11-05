import { Group } from 'three';
import { Tile } from './Tile';
import { TileType, TileData, GridPosition } from '../types';
import { WorldGenerator } from './WorldGenerator';
import { GameObject } from '../entities/GameObject';
import { DroppedItem } from '../entities/DroppedItem';
import { ItemType } from '../systems/Inventory';
import { TileTransitions } from './TileTransitions';

/**
 * Manages a grid of tiles
 * Handles tile creation, retrieval, and spatial queries
 */
export class TileMap {
  private tiles: Map<string, Tile>;
  private tileData: Map<string, TileData>;
  private objects: Map<string, GameObject>;
  private droppedItems: Map<string, DroppedItem>;
  private transitionDecorations: Group;
  private group: Group;
  private width: number;
  private height: number;
  private worldGenerator: WorldGenerator;

  constructor(width: number, height: number, seed?: number) {
    this.width = width;
    this.height = height;
    this.tiles = new Map();
    this.tileData = new Map();
    this.objects = new Map();
    this.droppedItems = new Map();
    this.transitionDecorations = new Group();
    this.group = new Group();
    this.worldGenerator = new WorldGenerator(seed);

    // Add transition decorations to main group
    this.group.add(this.transitionDecorations);
  }

  /**
   * Generate a key for tile position
   */
  private getTileKey(x: number, z: number): string {
    return `${x},${z}`;
  }

  /**
   * Create and add a tile to the map
   */
  public addTile(
    x: number,
    z: number,
    baseType: TileType,
    height: number = 0
  ): Tile {
    const key = this.getTileKey(x, z);

    // Remove existing tile if present
    if (this.tiles.has(key)) {
      this.removeTile(x, z);
    }

    // Create new tile
    const tile = new Tile(x, z, baseType, undefined, height);
    this.tiles.set(key, tile);

    // Store tile data
    const data: TileData = {
      x,
      z,
      baseType,
      objects: [],
      isWalkable: tile.isWalkable(),
      height,
    };
    this.tileData.set(key, data);

    // Add to group
    this.group.add(tile.getMesh());

    return tile;
  }

  /**
   * Get tile at position
   */
  public getTile(x: number, z: number): Tile | undefined {
    const key = this.getTileKey(x, z);
    return this.tiles.get(key);
  }

  /**
   * Get tile data at position
   */
  public getTileData(x: number, z: number): TileData | undefined {
    const key = this.getTileKey(x, z);
    return this.tileData.get(key);
  }

  /**
   * Remove tile at position
   */
  public removeTile(x: number, z: number): void {
    const key = this.getTileKey(x, z);
    const tile = this.tiles.get(key);

    if (tile) {
      this.group.remove(tile.getMesh());
      tile.dispose();
      this.tiles.delete(key);
      this.tileData.delete(key);
    }
  }

  /**
   * Change the type of an existing tile
   */
  public changeTileType(x: number, z: number, newType: TileType): boolean {
    const key = this.getTileKey(x, z);
    const oldTile = this.tiles.get(key);
    const oldTileData = this.tileData.get(key);

    if (!oldTile || !oldTileData) {
      return false;
    }

    // Remove old tile
    this.group.remove(oldTile.getMesh());
    oldTile.dispose();

    // Create new tile with same position and height
    const newTile = this.addTile(x, z, newType, oldTileData.height);

    // Update tile data
    oldTileData.baseType = newType;

    console.log(`🔄 Changed tile at (${x}, ${z}) to ${newType}`);
    return true;
  }

  /**
   * Check if position is within map bounds
   */
  public isInBounds(x: number, z: number): boolean {
    const halfWidth = Math.floor(this.width / 2);
    const halfHeight = Math.floor(this.height / 2);

    return (
      x >= -halfWidth &&
      x < halfWidth &&
      z >= -halfHeight &&
      z < halfHeight
    );
  }

  /**
   * Check if tile at position is walkable
   */
  public isWalkable(x: number, z: number): boolean {
    if (!this.isInBounds(x, z)) {
      return false;
    }

    const tile = this.getTile(x, z);
    return tile ? tile.isWalkable() : false;
  }

  /**
   * Get neighboring tiles (4-directional)
   */
  public getNeighbors(x: number, z: number): GridPosition[] {
    const neighbors: GridPosition[] = [];
    const directions = [
      { x: 0, z: 1 },  // North
      { x: 1, z: 0 },  // East
      { x: 0, z: -1 }, // South
      { x: -1, z: 0 }, // West
    ];

    for (const dir of directions) {
      const nx = x + dir.x;
      const nz = z + dir.z;

      if (this.isInBounds(nx, nz)) {
        neighbors.push({ x: nx, z: nz });
      }
    }

    return neighbors;
  }

  /**
   * Get neighboring tiles (8-directional including diagonals)
   */
  public getNeighbors8(x: number, z: number): GridPosition[] {
    const neighbors: GridPosition[] = [];
    const directions = [
      { x: 0, z: 1 },   // North
      { x: 1, z: 1 },   // NE
      { x: 1, z: 0 },   // East
      { x: 1, z: -1 },  // SE
      { x: 0, z: -1 },  // South
      { x: -1, z: -1 }, // SW
      { x: -1, z: 0 },  // West
      { x: -1, z: 1 },  // NW
    ];

    for (const dir of directions) {
      const nx = x + dir.x;
      const nz = z + dir.z;

      if (this.isInBounds(nx, nz)) {
        neighbors.push({ x: nx, z: nz });
      }
    }

    return neighbors;
  }

  /**
   * Generate a procedural map with varied terrain using world generator
   */
  public generateProceduralMap(): void {
    const halfWidth = Math.floor(this.width / 2);
    const halfHeight = Math.floor(this.height / 2);

    for (let x = -halfWidth; x < halfWidth; x++) {
      for (let z = -halfHeight; z < halfHeight; z++) {
        const { type, height, shouldSpawnObject, objectType } =
          this.worldGenerator.generateTile(x, z);

        this.addTile(x, z, type, height);

        // Make water non-walkable
        if (type === TileType.WATER) {
          const tile = this.getTile(x, z);
          if (tile) {
            tile.setWalkable(false);
          }
        }

        // Spawn objects
        if (shouldSpawnObject && objectType) {
          this.addObject(x, z, objectType, height);
        }
      }
    }

    console.log(`✨ Generated world with ${this.objects.size} objects`);

    // Log biome distribution
    const biomeStats = this.worldGenerator.analyzeBiomeDistribution(this.width, this.height);
    console.log('🌍 Biome Distribution:');
    const sortedBiomes = Array.from(biomeStats.entries()).sort((a, b) => b[1] - a[1]);
    const totalTiles = this.width * this.height;
    sortedBiomes.forEach(([biome, count]) => {
      const percentage = ((count / totalTiles) * 100).toFixed(1);
      console.log(`  ${biome}: ${count} tiles (${percentage}%)`);
    });

    // Apply vertex color blending for smooth terrain transitions
    this.applyTileBlending();

    // Generate tile transition decorations (disabled to prevent water edge artifacts)
    // this.generateTileTransitions();
  }

  /**
   * Generate visual transitions between different tile types
   * Adds decorative details and edge softening to reduce harsh boundaries
   */
  private generateTileTransitions(): void {
    const halfWidth = Math.floor(this.width / 2);
    const halfHeight = Math.floor(this.height / 2);
    let transitionCount = 0;

    // Clear existing transitions
    this.transitionDecorations.clear();

    for (let x = -halfWidth; x < halfWidth; x++) {
      for (let z = -halfHeight; z < halfHeight; z++) {
        const tile = this.getTile(x, z);
        if (!tile) continue;

        const tileType = tile.getType();
        const tileData = this.getTileData(x, z);
        if (!tileData) continue;

        const height = tileData.height;

        // Check all four neighbors
        const neighbors = [
          { dir: 'north' as const, dx: 0, dz: -1 },
          { dir: 'south' as const, dx: 0, dz: 1 },
          { dir: 'east' as const, dx: 1, dz: 0 },
          { dir: 'west' as const, dx: -1, dz: 0 },
        ];

        for (const { dir, dx, dz } of neighbors) {
          const neighborTile = this.getTile(x + dx, z + dz);
          if (!neighborTile) continue;

          const neighborType = neighborTile.getType();

          // Check if we should add transition
          if (TileTransitions.shouldAddTransition(tileType, neighborType)) {
            const decoration = TileTransitions.createEdgeDecoration(
              x,
              z,
              dir,
              tileType,
              neighborType,
              height
            );

            if (decoration) {
              this.transitionDecorations.add(decoration);
              transitionCount++;
            }
          }
        }
      }
    }

    console.log(`🎨 Added ${transitionCount} tile transition decorations`);
  }

  /**
   * Apply vertex color blending to all tiles for smooth terrain transitions
   */
  private applyTileBlending(): void {
    const halfWidth = Math.floor(this.width / 2);
    const halfHeight = Math.floor(this.height / 2);
    let blendedCount = 0;

    for (let x = -halfWidth; x < halfWidth; x++) {
      for (let z = -halfHeight; z < halfHeight; z++) {
        const tile = this.getTile(x, z);
        if (!tile) continue;

        // Get all 8 neighbors
        const neighbors = {
          n: this.getTile(x, z - 1)?.getType(),      // North (negative Z)
          s: this.getTile(x, z + 1)?.getType(),      // South (positive Z)
          e: this.getTile(x + 1, z)?.getType(),      // East (positive X)
          w: this.getTile(x - 1, z)?.getType(),      // West (negative X)
          ne: this.getTile(x + 1, z - 1)?.getType(), // North-East
          nw: this.getTile(x - 1, z - 1)?.getType(), // North-West
          se: this.getTile(x + 1, z + 1)?.getType(), // South-East
          sw: this.getTile(x - 1, z + 1)?.getType(), // South-West
        };

        // Apply blending
        tile.applyBlending(neighbors);
        blendedCount++;
      }
    }

    console.log(`🎨 Applied vertex blending to ${blendedCount} tiles`);
  }

  /**
   * Add object to tile
   */
  public addObject(
    x: number,
    z: number,
    objectType: any,
    tileHeight?: number,
    metadata?: any
  ): void {
    // Get tile height if not provided
    if (tileHeight === undefined) {
      const tile = this.getTileData(x, z);
      tileHeight = tile ? tile.height : 0;
    }
    const key = this.getTileKey(x, z);

    // Remove existing object if present
    const existingObject = this.objects.get(key);
    if (existingObject) {
      this.group.remove(existingObject.getGroup());
      this.objects.delete(key);
      console.log(`🗑️ Removed existing ${existingObject.getType()} at (${x}, ${z}) to place ${objectType}`);
    }

    // Create object
    const gameObject = new GameObject(objectType, x, z, tileHeight, metadata);
    this.objects.set(key, gameObject);

    // Add to scene
    this.group.add(gameObject.getGroup());

    // Update tile walkability if object has collision
    if (gameObject.hasCollisionEnabled()) {
      const tile = this.getTile(x, z);
      if (tile) {
        tile.setWalkable(false);
      }

      // Update tile data
      const tileData = this.tileData.get(key);
      if (tileData) {
        tileData.isWalkable = false;
      }

      console.log(`🚫 Set tile (${x}, ${z}) as non-walkable due to ${objectType}`);
    }
  }

  /**
   * Get object at position
   */
  public getObject(x: number, z: number): GameObject | undefined {
    const key = this.getTileKey(x, z);
    return this.objects.get(key);
  }

  /**
   * Get all object groups for raycasting
   */
  public getAllObjectGroups(): any[] {
    return Array.from(this.objects.values()).map((obj) => obj.getGroup());
  }

  /**
   * Get all tile meshes for raycasting
   */
  public getAllTileMeshes(): any[] {
    return Array.from(this.tiles.values()).map((tile) => tile.getMesh());
  }

  /**
   * Remove object at position and drop item
   */
  public removeObject(x: number, z: number): void {
    const key = this.getTileKey(x, z);
    const obj = this.objects.get(key);

    if (obj) {
      // Remove from scene and dispose
      this.group.remove(obj.getGroup());
      obj.dispose();
      this.objects.delete(key);

      // Update tile walkability
      const tile = this.getTile(x, z);
      if (tile) {
        tile.setWalkable(true);
      }

      const tileData = this.tileData.get(key);
      if (tileData) {
        tileData.isWalkable = true;
      }

      console.log(`✂️ Removed object at (${x}, ${z})`);
    }
  }

  /**
   * Drop item at position
   */
  public dropItem(itemType: ItemType, x: number, z: number): void {
    const key = this.getTileKey(x, z);
    const tileData = this.getTileData(x, z);

    if (!tileData) return;

    // Create dropped item
    const droppedItem = new DroppedItem(itemType, x, z, tileData.height);
    this.droppedItems.set(key, droppedItem);
    this.group.add(droppedItem.getGroup());

    console.log(`📦 Dropped ${itemType} at (${x}, ${z})`);
  }

  /**
   * Pickup item at position
   */
  public pickupItem(x: number, z: number): ItemType | null {
    const key = this.getTileKey(x, z);
    const droppedItem = this.droppedItems.get(key);

    if (droppedItem) {
      const itemType = droppedItem.getItemType();

      // Remove from scene
      this.group.remove(droppedItem.getGroup());
      droppedItem.dispose();
      this.droppedItems.delete(key);

      console.log(`✅ Picked up ${itemType} at (${x}, ${z})`);
      return itemType;
    }

    return null;
  }

  /**
   * Check if there's a dropped item at position
   */
  public hasDroppedItem(x: number, z: number): boolean {
    const key = this.getTileKey(x, z);
    return this.droppedItems.has(key);
  }

  /**
   * Update all dropped items (bobbing animation)
   */
  public updateDroppedItems(deltaTime: number): void {
    for (const item of this.droppedItems.values()) {
      item.update(deltaTime);
    }
  }

  /**
   * Update all objects (animations)
   */
  public updateObjects(deltaTime: number): GameObject[] {
    const toRemove: GameObject[] = [];

    for (const obj of this.objects.values()) {
      const shouldRemove = obj.update(deltaTime);
      if (shouldRemove) {
        toRemove.push(obj);
      }
    }

    return toRemove;
  }

  /**
   * Get world seed
   */
  public getWorldSeed(): number {
    return this.worldGenerator.getSeed();
  }

  /**
   * Get all tiles
   */
  public getAllTiles(): Tile[] {
    return Array.from(this.tiles.values());
  }

  /**
   * Get the group for adding to scene
   */
  public getGroup(): Group {
    return this.group;
  }

  /**
   * Get map dimensions
   */
  public getDimensions(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  /**
   * Clear all tiles, objects, and dropped items
   */
  public clear(): void {
    for (const tile of this.tiles.values()) {
      this.group.remove(tile.getMesh());
      tile.dispose();
    }

    for (const obj of this.objects.values()) {
      this.group.remove(obj.getGroup());
      obj.dispose();
    }

    for (const item of this.droppedItems.values()) {
      this.group.remove(item.getGroup());
      item.dispose();
    }

    this.tiles.clear();
    this.tileData.clear();
    this.objects.clear();
    this.droppedItems.clear();
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.clear();
  }
}
