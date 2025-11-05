import { Village, Building } from './Village';
import { TileMap } from './TileMap';
import { SimpleHouse } from '../entities/SimpleHouse';

/**
 * Generates villages in the world
 */
export class VillageGenerator {
  /**
   * Generate villages in the world
   */
  public static generateVillages(
    tileMap: TileMap,
    worldWidth: number,
    worldHeight: number,
    seed: number
  ): Village[] {
    const villages: Village[] = [];
    const numVillages = 3 + Math.floor(Math.random() * 3); // 3-5 villages (more for bigger world)

    console.log(`🏘️ Attempting to generate ${numVillages} villages in ${worldWidth}x${worldHeight} world...`);

    // Debug: Check a few tile types around spawn
    for (let i = 0; i < 5; i++) {
      const testX = 10 + i * 5;
      const testZ = 10 + i * 5;
      const tile = tileMap.getTileData(testX, testZ);
      console.log(`🔍 Tile at (${testX}, ${testZ}):`, tile ? tile.type : 'NULL');
    }

    // FIRST: Force spawn one village VERY close to spawn at fixed location (10, 10)
    const starterVillage = new Village(10, 10, 25); // Larger radius for more houses
    this.generateVillageBuildings(starterVillage, tileMap);
    villages.push(starterVillage);
    console.log(`✅ Starter village generated at (10, 10) - guaranteed spawn!`);

    // THEN: Try to spawn one more village nearby
    const nearVillage = this.findNearbyVillageLocation(tileMap, 0, 0, 20, 35, villages);
    if (nearVillage) {
      this.generateVillageBuildings(nearVillage, tileMap);
      villages.push(nearVillage);
      console.log(`✅ Second village generated at (${nearVillage.centerX}, ${nearVillage.centerZ})`);
    }

    // THEN: Generate remaining villages randomly
    for (let i = 0; i < numVillages - 1; i++) {
      const village = this.findVillageLocation(tileMap, worldWidth, worldHeight, villages);
      if (village) {
        this.generateVillageBuildings(village, tileMap);
        villages.push(village);
        console.log(`✅ Village ${villages.length} generated at (${village.centerX}, ${village.centerZ}) with ${village.buildings.length} buildings`);
      } else {
        console.log(`❌ Failed to find location for village ${villages.length + 1}`);
      }
    }

    console.log(`🏘️ Total villages generated: ${villages.length}`);
    return villages;
  }

  /**
   * Find village location near a specific point (for starter village near spawn)
   */
  private static findNearbyVillageLocation(
    tileMap: TileMap,
    centerX: number,
    centerZ: number,
    minDistance: number,
    maxDistance: number,
    existingVillages: Village[]
  ): Village | null {
    const attempts = 50;
    let rejectedCount = 0;
    let rejectionReasons: { [key: string]: number } = {};

    for (let i = 0; i < attempts; i++) {
      // Random angle and distance
      const angle = Math.random() * Math.PI * 2;
      const distance = minDistance + Math.random() * (maxDistance - minDistance);
      const x = Math.floor(centerX + Math.cos(angle) * distance);
      const z = Math.floor(centerZ + Math.sin(angle) * distance);

      // Check if location is suitable (grass or dirt)
      const tile = tileMap.getTileData(x, z);
      if (!tile || (tile.type !== 'grass' && tile.type !== 'dirt')) {
        rejectedCount++;
        const reason = tile ? tile.type : 'no_tile';
        rejectionReasons[reason] = (rejectionReasons[reason] || 0) + 1;
        continue;
      }

      // Check distance from other villages
      let tooClose = false;
      for (const village of existingVillages) {
        const dx = x - village.centerX;
        const dz = z - village.centerZ;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 25) {
          tooClose = true;
          break;
        }
      }

      if (!tooClose) {
        console.log(`✅ Found village location at (${x}, ${z}) after ${i + 1} attempts`);
        return new Village(x, z, 12);
      }
    }

    console.log(`❌ Failed to find nearby village location after ${attempts} attempts`);
    console.log(`   Rejected ${rejectedCount} locations due to:`, rejectionReasons);
    return null;
  }

  /**
   * Find suitable location for a village
   */
  private static findVillageLocation(
    tileMap: TileMap,
    worldWidth: number,
    worldHeight: number,
    existingVillages: Village[]
  ): Village | null {
    const minDistanceBetweenVillages = 30;
    const attempts = 50;

    for (let i = 0; i < attempts; i++) {
      const x = 10 + Math.floor(Math.random() * (worldWidth - 20));
      const z = 10 + Math.floor(Math.random() * (worldHeight - 20));

      // Check if location is suitable (grass or dirt, relatively flat)
      const tile = tileMap.getTileData(x, z);
      if (!tile || (tile.type !== 'grass' && tile.type !== 'dirt')) continue;

      // Check distance from other villages
      let tooClose = false;
      for (const village of existingVillages) {
        const dx = x - village.centerX;
        const dz = z - village.centerZ;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance < minDistanceBetweenVillages) {
          tooClose = true;
          break;
        }
      }

      if (!tooClose) {
        return new Village(x, z, 12);
      }
    }

    return null;
  }

  /**
   * Generate buildings in a village using new SimpleHouse system
   */
  private static generateVillageBuildings(village: Village, tileMap: TileMap): void {
    const numBuildings = 3; // Start with fewer houses for testing

    console.log(`🏘️ Generating ${numBuildings} houses for village...`);

    // Add houses in a circular pattern around village center
    for (let i = 0; i < numBuildings; i++) {
      const success = this.addSimpleHouse(village, tileMap);
      if (!success) {
        console.log(`⚠️ Failed to place house ${i + 1}`);
      }
    }

    console.log(`✅ Village has ${village.buildings.length} houses total`);
  }

  /**
   * Add a trading post to the village
   */
  private static addTradingPost(village: Village, tileMap: TileMap): void {
    const building: Building = {
      type: 'trading_post',
      x: village.centerX - 2,
      z: village.centerZ - 3,
      width: 4,  // 4 tiles wide
      depth: 6,  // 6 tiles deep
      doorX: 2,
      doorZ: 5, // Door at front
      hasInterior: true,
    };

    village.addBuilding(building);
    this.placeBuilding(building, tileMap);
  }

  /**
   * Add a simple block-based house to the village
   */
  private static addSimpleHouse(village: Village, tileMap: TileMap): boolean {
    // Try to find a spot around the village center
    const attempts = 100;
    const houseSize = 4; // 4x4 house

    for (let i = 0; i < attempts; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 5 + Math.random() * 15; // 5-20 tiles away
      const x = Math.floor(village.centerX + Math.cos(angle) * distance);
      const z = Math.floor(village.centerZ + Math.sin(angle) * distance);

      // Check if space is available for house
      if (this.isSpaceAvailable(x, z, houseSize, houseSize, village, tileMap)) {
        // Get tile height at this position
        const tileData = tileMap.getTileData(x, z);
        const tileHeight = tileData ? tileData.height : 0;

        // Create the house
        const house = new SimpleHouse(x, z, tileHeight);

        // Add to scene
        tileMap.getGroup().add(house.getGroup());

        // Mark tiles as occupied in village (for spacing)
        const building: Building = {
          type: 'house',
          x,
          z,
          width: houseSize,
          depth: houseSize,
          doorX: 1,
          doorZ: 0, // Front door
          hasInterior: false,
        };
        village.addBuilding(building);

        console.log(`  🏠 Simple house placed at (${x}, ${z})`);
        return true;
      }
    }
    return false;
  }

  /**
   * Check if space is available for a building
   */
  private static isSpaceAvailable(
    x: number,
    z: number,
    width: number,
    depth: number,
    village: Village,
    tileMap: TileMap
  ): boolean {
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < depth; dz++) {
        const checkX = x + dx;
        const checkZ = z + dz;

        // Check if occupied
        if (village.getBuildingAt(checkX, checkZ)) {
          return false;
        }

        // Check if tile is suitable (grass or dirt)
        const tile = tileMap.getTileData(checkX, checkZ);
        if (!tile || (tile.type !== 'grass' && tile.type !== 'dirt')) {
          return false;
        }

        // Check if object exists
        if (tileMap.getObject(checkX, checkZ)) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Place a building as a complete 3D model sliced across tiles
   */
  private static placeBuilding(building: Building, tileMap: TileMap): void {
    console.log(`🏗️ Building ${building.type} at (${building.x}, ${building.z}) size: ${building.width}x${building.depth}`);

    const width = building.width;
    const depth = building.depth;

    // Place each tile of the building with metadata about the complete structure
    for (let dz = 0; dz < depth; dz++) {
      for (let dx = 0; dx < width; dx++) {
        const x = building.x + dx;
        const z = building.z + dz;

        // Create metadata for this tile
        const metadata = {
          buildingX: building.x,
          buildingZ: building.z,
          width: building.width,
          depth: building.depth,
          doorX: building.doorX,
          doorZ: building.doorZ,
          buildingType: building.type,
        };

        // Place a BUILDING_HOUSE tile that will render its portion of the complete house
        tileMap.addObject(x, z, GameObjectType.BUILDING_HOUSE, undefined, metadata);
      }
    }

    console.log(`  ✅ Built ${building.type} with ${width * depth} tiles as complete 3D structure`);
  }
}
