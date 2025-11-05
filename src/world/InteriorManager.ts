import { Scene } from 'three';
import { TileMap } from './TileMap';
import { Building } from './Village';
import { GameObjectType } from '../entities/GameObject';

/**
 * Manages interior dimensions (house interiors)
 */
export class InteriorManager {
  private interiorMaps: Map<string, TileMap> = new Map();
  private currentInterior: string | null = null;
  private overworldMap: TileMap | null = null;

  /**
   * Create an interior for a building
   */
  public createInterior(buildingId: string, building: Building): TileMap {
    // Create a small interior map (8x8)
    const interior = new TileMap(8, 8, 0);

    // Generate pretty interior tiles
    this.generateInteriorTiles(interior, building.type);

    // Add furniture based on building type
    this.addFurniture(interior, building.type);

    this.interiorMaps.set(buildingId, interior);
    console.log(`🏠 Created interior for ${building.type} (${buildingId})`);

    return interior;
  }

  /**
   * Generate interior tiles with pretty patterns
   */
  private generateInteriorTiles(interior: TileMap, buildingType: string): void {
    const size = 8;

    for (let x = 0; x < size; x++) {
      for (let z = 0; z < size; z++) {
        // Checkerboard pattern for floor
        const isLight = (x + z) % 2 === 0;

        if (x === 0 || x === size - 1 || z === 0 || z === size - 1) {
          // Walls around the perimeter
          interior.setTile(x, z, 'stone', 0);
        } else {
          // Interior floor
          if (buildingType === 'trading_post') {
            interior.setTile(x, z, isLight ? 'grass' : 'dirt', 0);
          } else {
            interior.setTile(x, z, isLight ? 'sand' : 'dirt', 0);
          }
        }
      }
    }

    // Add door/exit at entrance
    interior.setTile(4, size - 1, 'grass', 0);
  }

  /**
   * Add furniture to interior
   */
  private addFurniture(interior: TileMap, buildingType: string): void {
    if (buildingType === 'trading_post') {
      // Counter
      interior.addObject(GameObjectType.WORKBENCH, 2, 2);
      interior.addObject(GameObjectType.WORKBENCH, 3, 2);
      interior.addObject(GameObjectType.WORKBENCH, 4, 2);
      interior.addObject(GameObjectType.WORKBENCH, 5, 2);
    } else if (buildingType === 'house') {
      // Bed
      interior.addObject(GameObjectType.WORKBENCH, 2, 2);
      // Table
      interior.addObject(GameObjectType.WORKBENCH, 5, 5);
    }
  }

  /**
   * Enter an interior
   */
  public enterInterior(
    scene: Scene,
    buildingId: string,
    building: Building,
    overworldMap: TileMap
  ): TileMap | null {
    // Store overworld reference
    this.overworldMap = overworldMap;

    // Get or create interior
    let interior = this.interiorMaps.get(buildingId);
    if (!interior) {
      interior = this.createInterior(buildingId, building);
    }

    // Hide overworld
    overworldMap.getGroup().visible = false;

    // Show interior
    if (!scene.children.includes(interior.getGroup())) {
      scene.add(interior.getGroup());
    }
    interior.getGroup().visible = true;

    this.currentInterior = buildingId;
    console.log(`🚪 Entered interior: ${buildingId}`);

    return interior;
  }

  /**
   * Exit current interior back to overworld
   */
  public exitInterior(scene: Scene): TileMap | null {
    if (!this.currentInterior || !this.overworldMap) {
      return null;
    }

    // Hide current interior
    const interior = this.interiorMaps.get(this.currentInterior);
    if (interior) {
      interior.getGroup().visible = false;
    }

    // Show overworld
    this.overworldMap.getGroup().visible = true;

    console.log(`🚪 Exited interior: ${this.currentInterior}`);
    this.currentInterior = null;

    return this.overworldMap;
  }

  /**
   * Check if currently in an interior
   */
  public isInInterior(): boolean {
    return this.currentInterior !== null;
  }

  /**
   * Get current interior ID
   */
  public getCurrentInteriorId(): string | null {
    return this.currentInterior;
  }

  /**
   * Get current interior map
   */
  public getCurrentInteriorMap(): TileMap | null {
    if (!this.currentInterior) return null;
    return this.interiorMaps.get(this.currentInterior) || null;
  }
}
