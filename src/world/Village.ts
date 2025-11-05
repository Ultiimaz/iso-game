import { GameObjectType } from '../entities/GameObject';

/**
 * Building type in a village
 */
export interface Building {
  type: 'house' | 'trading_post' | 'workshop';
  x: number;
  z: number;
  width: number;
  depth: number;
  doorX: number; // Door position relative to building
  doorZ: number;
  hasInterior: boolean;
}

/**
 * Village data structure
 */
export class Village {
  public centerX: number;
  public centerZ: number;
  public radius: number;
  public buildings: Building[] = [];
  public id: string;

  constructor(centerX: number, centerZ: number, radius: number = 10) {
    this.centerX = centerX;
    this.centerZ = centerZ;
    this.radius = radius;
    this.id = `village_${centerX}_${centerZ}`;
  }

  /**
   * Add a building to the village
   */
  public addBuilding(building: Building): void {
    this.buildings.push(building);
  }

  /**
   * Check if a position is inside this village
   */
  public contains(x: number, z: number): boolean {
    const dx = x - this.centerX;
    const dz = z - this.centerZ;
    return Math.sqrt(dx * dx + dz * dz) <= this.radius;
  }

  /**
   * Get building at position (if any)
   */
  public getBuildingAt(x: number, z: number): Building | null {
    for (const building of this.buildings) {
      if (x >= building.x && x < building.x + building.width &&
          z >= building.z && z < building.z + building.depth) {
        return building;
      }
    }
    return null;
  }

  /**
   * Check if position is a door
   */
  public isDoorAt(x: number, z: number): Building | null {
    for (const building of this.buildings) {
      const doorWorldX = building.x + building.doorX;
      const doorWorldZ = building.z + building.doorZ;
      if (x === doorWorldX && z === doorWorldZ) {
        return building;
      }
    }
    return null;
  }
}
