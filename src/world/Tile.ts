import {
  BoxGeometry,
  PlaneGeometry,
  Mesh,
  MeshToonMaterial,
  Group,
  DoubleSide,
} from 'three';
import { TileType, DetailType } from '../types';
import { Colors } from '../config/colors';
import { createMediumToonGradient } from '../rendering/ToonShading';
import { resourceLoader } from '../resources/ResourceLoader';
import { TileBlending } from './TileBlending';

/**
 * Single tile in the game world
 * Represents a square tile in isometric view
 */
export class Tile {
  private group: Group;
  private mesh: Mesh;
  private x: number;
  private z: number;
  private baseType: TileType;
  private detailType?: DetailType;
  private _isWalkable: boolean = true;
  private height: number = 0;

  // Tile dimensions
  private static readonly TILE_SIZE = 1;
  private static readonly TILE_HEIGHT = 0.5; // Half-block height for chunky look

  constructor(
    x: number,
    z: number,
    baseType: TileType,
    detailType?: DetailType,
    height: number = 0
  ) {
    this.x = x;
    this.z = z;
    this.baseType = baseType;
    this.detailType = detailType;
    this.height = height;

    this.group = new Group();
    this.mesh = this.createTileMesh();

    this.group.add(this.mesh);
    this.positionTile();
  }

  /**
   * Create the tile mesh based on type
   */
  private createTileMesh(): Mesh {
    // Special handling for water tiles - use flat plane instead of box
    const isWater = this.baseType === TileType.WATER;

    let geometry;
    if (isWater) {
      // Water tiles are completely flat planes with no edges
      // Make them larger to overlap significantly and eliminate all seams
      geometry = new PlaneGeometry(Tile.TILE_SIZE * 1.02, Tile.TILE_SIZE * 1.02);
    } else {
      // Regular tiles use boxes
      geometry = new BoxGeometry(
        Tile.TILE_SIZE,
        Tile.TILE_HEIGHT,
        Tile.TILE_SIZE
      );
    }

    // Try to get texture from resource loader
    const textureName = this.getMinecraftTextureName();
    const texture = resourceLoader.getBlockTexture(textureName);

    if (!texture && this.x === 0 && this.z === 0) {
      console.warn(`⚠️ No texture found for ${this.baseType} (${textureName}) at spawn`);
    }

    // For water, use blue color even with texture
    // IMPORTANT: Force the color to be the correct blue for water
    const waterColor = 0x7dd3fc; // Light blue color for water
    const materialColor = isWater ? waterColor : (texture ? 0xffffff : this.getTileColor());

    // Debug ALL water tiles to find the black water issue
    if (isWater) {
      console.log(`💧 Water tile at (${this.x}, ${this.z}): materialColor=0x${materialColor.toString(16)}`);
    }

    // Use MeshToonMaterial for cel-shading effect
    const material = new MeshToonMaterial({
      color: materialColor,
      map: texture || undefined,
      gradientMap: createMediumToonGradient(),
      transparent: false, // Make water fully opaque to eliminate any shine-through
      opacity: 1.0,
      depthWrite: !isWater, // Disable depth write for water to prevent z-fighting
      ...(isWater && { side: DoubleSide }), // Render water on both sides to prevent seeing through
    });

    const mesh = new Mesh(geometry, material);

    // Rotate water plane to be horizontal
    if (isWater) {
      mesh.rotation.x = -Math.PI / 2; // Rotate to lay flat
    }

    // Enable shadows
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }

  /**
   * Get color based on tile type
   */
  private getTileColor(): number {
    switch (this.baseType) {
      case TileType.GRASS:
        return Colors.grass.vibrant;
      case TileType.STONE:
        return Colors.stone.grey;
      case TileType.DIRT:
        return 0xa0826d; // Dirt brown
      case TileType.WATER:
        return Colors.water.bright;
      case TileType.SAND:
        return 0xf4e7c3; // Sandy color
      case TileType.GRAVEL:
        return 0x8a8a8a; // Grey gravel
      case TileType.COBBLESTONE:
        return 0x7f7f7f; // Dark grey stone
      case TileType.COARSE_DIRT:
        return 0x85654e; // Dark brown
      case TileType.MOSSY_COBBLESTONE:
        return 0x5a7f5a; // Mossy green-grey
      case TileType.MUD:
        return 0x42362f; // Dark mud brown
      case TileType.SNOW:
        return 0xffffff; // White snow
      case TileType.OAK_PLANKS:
        return Colors.wood.oak; // Wood color
      case TileType.PODZOL:
        return 0x57452f; // Dark earthy brown
      case TileType.CLAY:
        return 0xa0a7b2; // Light grey-blue
      case TileType.FARMLAND:
      case TileType.FARMLAND_MOIST:
        return 0x5a3a1a; // Dark brown farmland
      default:
        return Colors.grass.vibrant;
    }
  }

  /**
   * Map TileType to Minecraft texture name
   */
  private getMinecraftTextureName(): string {
    switch (this.baseType) {
      case TileType.GRASS:
        return 'grass_block_top';
      case TileType.STONE:
        return 'stone';
      case TileType.DIRT:
        return 'dirt';
      case TileType.WATER:
        return 'water_still';
      case TileType.SAND:
        return 'sand';
      case TileType.GRAVEL:
        return 'gravel';
      case TileType.COBBLESTONE:
        return 'cobblestone';
      case TileType.COARSE_DIRT:
        return 'coarse_dirt';
      case TileType.MOSSY_COBBLESTONE:
        return 'mossy_cobblestone';
      case TileType.MUD:
        return 'mud';
      case TileType.SNOW:
        return 'snow';
      case TileType.OAK_PLANKS:
        return 'oak_planks';
      case TileType.PODZOL:
        return 'podzol_top';
      case TileType.CLAY:
        return 'clay';
      case TileType.FARMLAND:
        return 'farmland';
      case TileType.FARMLAND_MOIST:
        return 'farmland_moist';
      default:
        return 'grass_block_top';
    }
  }

  /**
   * Position the tile in 3D space using grid coordinates
   */
  private positionTile(): void {
    // Direct 1:1 mapping for square tiles in isometric view
    // The isometric view is achieved through camera position
    // Offset by half tile height so bottom sits at height level
    // Water planes have no height, so just use the base height
    const isWater = this.baseType === TileType.WATER;
    const yOffset = isWater ? 0.26 : Tile.TILE_HEIGHT / 2; // Water sits above tiles to avoid z-fighting at edges

    this.group.position.set(
      this.x * Tile.TILE_SIZE,
      this.height + yOffset,
      this.z * Tile.TILE_SIZE
    );
  }

  /**
   * Add detail layer decoration
   */
  public addDetailLayer(): void {
    if (!this.detailType || this.detailType === DetailType.NONE) {
      return;
    }

    // Detail implementations can be added here
    // e.g., small flower meshes, grass tufts, etc.
  }

  /**
   * Set tile height (elevation)
   */
  public setHeight(height: number): void {
    this.height = height;
    const isWater = this.baseType === TileType.WATER;
    const yOffset = isWater ? 0.26 : Tile.TILE_HEIGHT / 2;
    this.group.position.y = height + yOffset;
  }

  /**
   * Set walkability
   */
  public setWalkable(walkable: boolean): void {
    this._isWalkable = walkable;
    // Water and non-walkable tiles remain opaque
  }

  /**
   * Get tile grid position
   */
  public getGridPosition(): { x: number; z: number } {
    return { x: this.x, z: this.z };
  }

  /**
   * Check if tile is walkable
   */
  public isWalkable(): boolean {
    return this._isWalkable;
  }

  /**
   * Get tile type
   */
  public getType(): TileType {
    return this.baseType;
  }

  /**
   * Get the mesh group for adding to scene
   */
  public getMesh(): Group {
    return this.group;
  }

  /**
   * Highlight tile (for hover/selection)
   */
  public highlight(enabled: boolean): void {
    const material = this.mesh.material as MeshToonMaterial;
    if (enabled) {
      material.emissive.setHex(0x666666);
      material.emissiveIntensity = 0.4;
    } else {
      material.emissive.setHex(0x000000);
      material.emissiveIntensity = 0;
    }
  }

  /**
   * Apply vertex color blending based on neighboring tiles
   */
  public applyBlending(neighbors: {
    n?: TileType;  // North
    s?: TileType;  // South
    e?: TileType;  // East
    w?: TileType;  // West
    ne?: TileType; // North-East
    nw?: TileType; // North-West
    se?: TileType; // South-East
    sw?: TileType; // South-West
  }): void {
    // Don't blend water tiles (keep sharp coastlines)
    if (this.baseType === TileType.WATER) {
      return;
    }

    // Apply blending to the tile's geometry
    TileBlending.applyBlending(this.mesh.geometry, this.baseType, neighbors);
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.mesh.geometry.dispose();
    const material = this.mesh.material as MeshToonMaterial;
    // Note: We don't dispose textures here as they're managed by the ResourceLoader
    // and may be shared across multiple tiles
    material.dispose();
  }
}

