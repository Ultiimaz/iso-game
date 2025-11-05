import {
  Group,
  Mesh,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  BoxGeometry,
  MeshToonMaterial,
} from 'three';
import { Colors } from '../config/colors';
import { createMediumToonGradient } from '../rendering/ToonShading';

/**
 * Types of game objects
 */
export enum GameObjectType {
  TREE = 'tree',
  ROCK = 'rock',
  BOULDER = 'boulder',
  BUSH = 'bush',
  GRASS_TUFT = 'grass_tuft',
  WORKBENCH = 'workbench',
  // Simplified building tiles (isometric RPG style)
  BUILDING_WALL_NS = 'building_wall_ns', // North-South wall (thin in Z direction)
  BUILDING_WALL_EW = 'building_wall_ew', // East-West wall (thin in X direction)
  BUILDING_CORNER = 'building_corner', // Corner wall (full tile)
  BUILDING_DOOR = 'building_door',
  BUILDING_ROOF = 'building_roof',
  BUILDING_ROOF_PEAK = 'building_roof_peak', // Top ridge of roof
  BUILDING_FLOOR = 'building_floor',
  BUILDING_HOUSE = 'building_house', // Complete 4x4 house (sliced per tile)
}

/**
 * Base class for game objects (trees, rocks, etc.)
 */
export class GameObject {
  private group: Group;
  private type: GameObjectType;
  private hasCollision: boolean;
  private gridX: number;
  private gridZ: number;
  private isBeingChopped: boolean = false;
  private chopTime: number = 0;
  private shakeMagnitude: number = 0;
  private metadata: any;

  constructor(type: GameObjectType, x: number, z: number, tileHeight: number, metadata?: any) {
    this.group = new Group();
    this.type = type;
    this.gridX = x;
    this.gridZ = z;
    this.metadata = metadata || {};
    this.hasCollision = this.shouldHaveCollision(type);

    // Store grid position in userData for easy raycasting retrieval
    this.group.userData = {
      isGameObject: true,
      gridX: x,
      gridZ: z,
      objectType: type,
      ...this.metadata,
    };

    // Create the object mesh based on type
    this.createObject(type);

    // Position on tile
    // Objects sit on top of tiles (tileHeight + TILE_HEIGHT/2 + object base offset)
    this.group.position.set(x, tileHeight + 0.25, z);

    // Enable shadows
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  /**
   * Determine if object type blocks movement
   */
  private shouldHaveCollision(type: GameObjectType): boolean {
    switch (type) {
      case GameObjectType.TREE:
      case GameObjectType.ROCK:
      case GameObjectType.BOULDER:
      case GameObjectType.WORKBENCH:
      case GameObjectType.WALL:
      case GameObjectType.BUILDING_WALL_NS:
      case GameObjectType.BUILDING_WALL_EW:
      case GameObjectType.BUILDING_CORNER:
        return true;
      case GameObjectType.BUILDING_HOUSE:
        // Houses have collision except for the door tile
        if (this.metadata && this.metadata.doorX !== undefined && this.metadata.doorZ !== undefined &&
            this.metadata.buildingX !== undefined && this.metadata.buildingZ !== undefined) {
          const relX = this.gridX - this.metadata.buildingX;
          const relZ = this.gridZ - this.metadata.buildingZ;
          const isDoor = relX === this.metadata.doorX && relZ === this.metadata.doorZ;
          return !isDoor; // No collision on door tiles
        }
        return true;
      case GameObjectType.BUSH:
      case GameObjectType.GRASS_TUFT:
      case GameObjectType.DOOR:
      case GameObjectType.BUILDING_DOOR:
        return false;
      default:
        return false;
    }
  }

  /**
   * Create object mesh based on type
   */
  private createObject(type: GameObjectType): void {
    switch (type) {
      case GameObjectType.TREE:
        this.createTree();
        break;
      case GameObjectType.ROCK:
        this.createRock();
        break;
      case GameObjectType.BOULDER:
        this.createBoulder();
        break;
      case GameObjectType.BUSH:
        this.createBush();
        break;
      case GameObjectType.GRASS_TUFT:
        this.createGrassTuft();
        break;
      case GameObjectType.WORKBENCH:
        this.createWorkbench();
        break;
      case GameObjectType.BUILDING_WALL_NS:
        this.createBuildingWallNS();
        break;
      case GameObjectType.BUILDING_WALL_EW:
        this.createBuildingWallEW();
        break;
      case GameObjectType.BUILDING_CORNER:
        this.createBuildingCorner();
        break;
      case GameObjectType.BUILDING_DOOR:
        this.createBuildingDoor();
        break;
      case GameObjectType.BUILDING_ROOF:
        this.createBuildingRoof();
        break;
      case GameObjectType.BUILDING_ROOF_PEAK:
        this.createBuildingRoofPeak();
        break;
      case GameObjectType.BUILDING_FLOOR:
        this.createBuildingFloor();
        break;
      case GameObjectType.BUILDING_HOUSE:
        this.createBuildingHouse();
        break;
    }
  }

  /**
   * Create a low-poly tree
   */
  private createTree(): void {
    // Trunk - make it taller and more visible
    const trunkGeometry = new CylinderGeometry(0.1, 0.15, 0.8, 6);
    const trunkMaterial = new MeshToonMaterial({
      color: 0x654321, // Darker brown for better contrast
      gradientMap: createMediumToonGradient(),
    });
    const trunk = new Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 0.4;
    this.group.add(trunk);

    // Use darker, more saturated green for foliage - stands out from grass
    const darkFoliageColor = 0x1a8a3c; // Dark forest green
    const midFoliageColor = 0x2eb84d;  // Medium green
    const lightFoliageColor = 0x4ddb6a; // Light green top

    // Foliage - bottom layer (darkest)
    const foliage1Geometry = new ConeGeometry(0.5, 0.6, 6);
    const foliage1Material = new MeshToonMaterial({
      color: darkFoliageColor,
      gradientMap: createMediumToonGradient(),
    });
    const foliage1 = new Mesh(foliage1Geometry, foliage1Material);
    foliage1.position.y = 0.95;
    this.group.add(foliage1);

    // Foliage - middle layer (medium green)
    const foliage2Geometry = new ConeGeometry(0.45, 0.55, 6);
    const foliage2Material = new MeshToonMaterial({
      color: midFoliageColor,
      gradientMap: createMediumToonGradient(),
    });
    const foliage2 = new Mesh(foliage2Geometry, foliage2Material);
    foliage2.position.y = 1.25;
    this.group.add(foliage2);

    // Foliage - top layer (lightest - catches light)
    const foliage3Geometry = new ConeGeometry(0.3, 0.4, 6);
    const foliage3Material = new MeshToonMaterial({
      color: lightFoliageColor,
      gradientMap: createMediumToonGradient(),
    });
    const foliage3 = new Mesh(foliage3Geometry, foliage3Material);
    foliage3.position.y = 1.5;
    this.group.add(foliage3);
  }

  /**
   * Create a medium rock (more visible than before)
   */
  private createRock(): void {
    // Base rock
    const geometry = new SphereGeometry(0.3, 8, 6);
    const material = new MeshToonMaterial({
      color: 0x8b9cb3, // Light blue-grey for better visibility
      gradientMap: createMediumToonGradient(),
    });
    const rock = new Mesh(geometry, material);
    rock.position.y = 0.2;
    rock.scale.set(1, 0.7, 1); // Flatten slightly
    this.group.add(rock);

    // Add smaller rocks around it for detail
    const smallGeometry = new SphereGeometry(0.15, 6, 5);
    const smallMaterial = new MeshToonMaterial({
      color: 0x6b7c93, // Darker shade
      gradientMap: createMediumToonGradient(),
    });

    const small1 = new Mesh(smallGeometry, smallMaterial);
    small1.position.set(0.2, 0.1, 0.15);
    small1.scale.set(0.8, 0.5, 0.8);
    this.group.add(small1);

    const small2 = new Mesh(smallGeometry, smallMaterial);
    small2.position.set(-0.15, 0.08, -0.2);
    small2.scale.set(0.6, 0.4, 0.6);
    this.group.add(small2);
  }

  /**
   * Create a large boulder
   */
  private createBoulder(): void {
    // Main boulder
    const geometry = new SphereGeometry(0.45, 8, 7);
    const material = new MeshToonMaterial({
      color: 0x7a8c9e, // Medium blue-grey
      gradientMap: createMediumToonGradient(),
    });
    const boulder = new Mesh(geometry, material);
    boulder.position.y = 0.3;
    boulder.scale.set(1, 0.8, 1);
    this.group.add(boulder);

    // Add darker accent rocks
    const accentGeometry = new SphereGeometry(0.2, 6, 5);
    const accentMaterial = new MeshToonMaterial({
      color: 0x5a6c7e, // Darker shade
      gradientMap: createMediumToonGradient(),
    });

    const accent1 = new Mesh(accentGeometry, accentMaterial);
    accent1.position.set(0.25, 0.15, 0.2);
    accent1.scale.set(0.9, 0.6, 0.9);
    this.group.add(accent1);

    const accent2 = new Mesh(accentGeometry, accentMaterial);
    accent2.position.set(-0.2, 0.12, -0.25);
    accent2.scale.set(0.7, 0.5, 0.7);
    this.group.add(accent2);
  }

  /**
   * Create a bush
   */
  private createBush(): void {
    const geometry = new SphereGeometry(0.25, 6, 5);
    const material = new MeshToonMaterial({
      color: Colors.grass.dark,
      gradientMap: createMediumToonGradient(),
    });
    const bush = new Mesh(geometry, material);
    bush.position.y = 0.15;
    bush.scale.set(1, 0.6, 1);
    this.group.add(bush);
  }

  /**
   * Create grass tuft decoration
   */
  private createGrassTuft(): void {
    const geometry = new BoxGeometry(0.1, 0.2, 0.02);
    const material = new MeshToonMaterial({
      color: Colors.grass.lime,
      gradientMap: createMediumToonGradient(),
    });

    // Create 3 blades in different rotations
    for (let i = 0; i < 3; i++) {
      const blade = new Mesh(geometry, material);
      blade.position.y = 0.1;
      blade.rotation.y = (Math.PI / 3) * i;
      this.group.add(blade);
    }
  }

  /**
   * Create a workbench (crafting station)
   */
  private createWorkbench(): void {
    // Table top
    const topGeometry = new BoxGeometry(0.6, 0.08, 0.5);
    const topMaterial = new MeshToonMaterial({
      color: Colors.wood.rich,
      gradientMap: createMediumToonGradient(),
    });
    const top = new Mesh(topGeometry, topMaterial);
    top.position.y = 0.4;
    this.group.add(top);

    // Table legs (4 corners)
    const legGeometry = new BoxGeometry(0.08, 0.4, 0.08);
    const legMaterial = new MeshToonMaterial({
      color: Colors.wood.honey,
      gradientMap: createMediumToonGradient(),
    });

    // Front left leg
    const leg1 = new Mesh(legGeometry, legMaterial);
    leg1.position.set(-0.22, 0.2, -0.18);
    this.group.add(leg1);

    // Front right leg
    const leg2 = new Mesh(legGeometry, legMaterial);
    leg2.position.set(0.22, 0.2, -0.18);
    this.group.add(leg2);

    // Back left leg
    const leg3 = new Mesh(legGeometry, legMaterial);
    leg3.position.set(-0.22, 0.2, 0.18);
    this.group.add(leg3);

    // Back right leg
    const leg4 = new Mesh(legGeometry, legMaterial);
    leg4.position.set(0.22, 0.2, 0.18);
    this.group.add(leg4);

    // Tools on top (decorative)
    // Small hammer
    const hammerHeadGeometry = new BoxGeometry(0.08, 0.04, 0.04);
    const hammerHandleGeometry = new CylinderGeometry(0.015, 0.015, 0.12, 4);
    const toolMaterial = new MeshToonMaterial({
      color: 0x8b7355, // Dark wood
      gradientMap: createMediumToonGradient(),
    });
    const metalMaterial = new MeshToonMaterial({
      color: 0x999999, // Grey metal
      gradientMap: createMediumToonGradient(),
    });

    const hammerHead = new Mesh(hammerHeadGeometry, metalMaterial);
    hammerHead.position.set(-0.15, 0.46, 0.1);
    this.group.add(hammerHead);

    const hammerHandle = new Mesh(hammerHandleGeometry, toolMaterial);
    hammerHandle.position.set(-0.15, 0.46, 0.05);
    hammerHandle.rotation.x = Math.PI / 2;
    this.group.add(hammerHandle);

    // Small plank
    const plankGeometry = new BoxGeometry(0.25, 0.02, 0.08);
    const plankMaterial = new MeshToonMaterial({
      color: Colors.wood.honey,
      gradientMap: createMediumToonGradient(),
    });
    const plank = new Mesh(plankGeometry, plankMaterial);
    plank.position.set(0.1, 0.45, -0.05);
    plank.rotation.y = 0.3;
    this.group.add(plank);
  }

  /**
   * Building wall tile - North-South orientation (top/bottom walls)
   * Thin in Z direction, wide in X direction
   */
  private createBuildingWallNS(): void {
    // Main wall (cleaner, shorter design)
    const wallGeometry = new BoxGeometry(0.95, 0.8, 0.25);
    const wallMaterial = new MeshToonMaterial({
      color: 0xd4a574, // Light tan/beige stone
      gradientMap: createMediumToonGradient(),
    });
    const wall = new Mesh(wallGeometry, wallMaterial);
    wall.position.y = 0.4;
    this.group.add(wall);

    // Subtle window accent
    const windowGeometry = new BoxGeometry(0.25, 0.15, 0.27);
    const windowMaterial = new MeshToonMaterial({
      color: 0x5a3a2a, // Dark brown window frame
      gradientMap: createMediumToonGradient(),
    });
    const window = new Mesh(windowGeometry, windowMaterial);
    window.position.y = 0.45;
    this.group.add(window);
  }

  /**
   * Building wall tile - East-West orientation (left/right walls)
   * Thin in X direction, wide in Z direction
   */
  private createBuildingWallEW(): void {
    // Main wall (cleaner, shorter design) - ROTATED 90 degrees
    const wallGeometry = new BoxGeometry(0.25, 0.8, 0.95);
    const wallMaterial = new MeshToonMaterial({
      color: 0xd4a574, // Light tan/beige stone
      gradientMap: createMediumToonGradient(),
    });
    const wall = new Mesh(wallGeometry, wallMaterial);
    wall.position.y = 0.4;
    this.group.add(wall);

    // Subtle window accent
    const windowGeometry = new BoxGeometry(0.27, 0.15, 0.25);
    const windowMaterial = new MeshToonMaterial({
      color: 0x5a3a2a, // Dark brown window frame
      gradientMap: createMediumToonGradient(),
    });
    const window = new Mesh(windowGeometry, windowMaterial);
    window.position.y = 0.45;
    this.group.add(window);
  }

  /**
   * Building corner tile - full block where walls meet
   */
  private createBuildingCorner(): void {
    // Corner block (full tile, shorter to match walls)
    const wallGeometry = new BoxGeometry(0.95, 0.8, 0.95);
    const wallMaterial = new MeshToonMaterial({
      color: 0xc89858, // Slightly darker tan for corners
      gradientMap: createMediumToonGradient(),
    });
    const wall = new Mesh(wallGeometry, wallMaterial);
    wall.position.y = 0.4;
    this.group.add(wall);

    // No window on corners - keep them clean
  }

  /**
   * Building door tile - warm wooden door with frame
   */
  private createBuildingDoor(): void {
    // Door frame (matches wall height)
    const frameGeometry = new BoxGeometry(0.6, 0.7, 0.2);
    const frameMaterial = new MeshToonMaterial({
      color: 0xc89858, // Tan to match walls
      gradientMap: createMediumToonGradient(),
    });
    const frame = new Mesh(frameGeometry, frameMaterial);
    frame.position.y = 0.35;
    this.group.add(frame);

    // Door itself (warm brown wood)
    const doorGeometry = new BoxGeometry(0.5, 0.6, 0.15);
    const doorMaterial = new MeshToonMaterial({
      color: 0x8b4513, // Saddle brown
      gradientMap: createMediumToonGradient(),
    });
    const door = new Mesh(doorGeometry, doorMaterial);
    door.position.set(0, 0.3, 0.03);
    this.group.add(door);

    // Simple handle
    const handleGeometry = new BoxGeometry(0.06, 0.06, 0.08);
    const handleMaterial = new MeshToonMaterial({
      color: 0x4a4a4a, // Dark gray metal
      gradientMap: createMediumToonGradient(),
    });
    const handle = new Mesh(handleGeometry, handleMaterial);
    handle.position.set(0.18, 0.3, 0.12);
    this.group.add(handle);
  }

  /**
   * Building roof tile - terracotta sloped roof (sits on top of walls)
   */
  private createBuildingRoof(): void {
    // Main roof tile (flatter, sits on top of walls)
    const roofGeometry = new BoxGeometry(1.0, 0.15, 1.0);
    const roofMaterial = new MeshToonMaterial({
      color: 0xa0522d, // Terracotta brown
      gradientMap: createMediumToonGradient(),
    });
    const roof = new Mesh(roofGeometry, roofMaterial);
    roof.position.y = 0.88; // Just above walls (wall height is 0.8)
    roof.rotation.x = -0.15; // Slight slope
    this.group.add(roof);

    // Darker shading on bottom edge for depth
    const shadowGeometry = new BoxGeometry(1.0, 0.08, 1.0);
    const shadowMaterial = new MeshToonMaterial({
      color: 0x8b3a1f, // Darker terracotta
      gradientMap: createMediumToonGradient(),
    });
    const shadow = new Mesh(shadowGeometry, shadowMaterial);
    shadow.position.y = 0.82;
    this.group.add(shadow);
  }

  /**
   * Building roof peak tile - ridge cap along center line
   */
  private createBuildingRoofPeak(): void {
    // Ridge cap (taller center piece)
    const roofGeometry = new BoxGeometry(1.0, 0.25, 1.0);
    const roofMaterial = new MeshToonMaterial({
      color: 0x8b3a1f, // Darker terracotta for ridge
      gradientMap: createMediumToonGradient(),
    });
    const roof = new Mesh(roofGeometry, roofMaterial);
    roof.position.y = 1.0; // Higher than regular roof
    roof.rotation.x = -0.15; // Match roof slope
    this.group.add(roof);

    // Top ridge cap detail
    const capGeometry = new BoxGeometry(1.05, 0.12, 0.15);
    const capMaterial = new MeshToonMaterial({
      color: 0x7a3318, // Even darker for contrast
      gradientMap: createMediumToonGradient(),
    });
    const cap = new Mesh(capGeometry, capMaterial);
    cap.position.y = 1.12;
    this.group.add(cap);
  }

  /**
   * Building floor tile - stone interior floor
   */
  private createBuildingFloor(): void {
    const geometry = new BoxGeometry(0.95, 0.06, 0.95);
    const material = new MeshToonMaterial({
      color: 0x9c8670, // Light gray-brown stone
      gradientMap: createMediumToonGradient(),
    });
    const floor = new Mesh(geometry, material);
    floor.position.y = 0.03;
    this.group.add(floor);
  }

  /**
   * Create a complete 4x4 house sliced per tile
   * Each tile shows its portion of a full 3D house model
   */
  private createBuildingHouse(): void {
    // Get building metadata (origin position)
    const buildingX = this.metadata.buildingX || 0;
    const buildingZ = this.metadata.buildingZ || 0;
    const width = this.metadata.width || 4;
    const depth = this.metadata.depth || 4;
    const doorX = this.metadata.doorX || 1;
    const doorZ = this.metadata.doorZ || 3;

    // Calculate this tile's position within the building (0-3, 0-3)
    const relX = this.gridX - buildingX;
    const relZ = this.gridZ - buildingZ;

    // Building dimensions
    const wallHeight = 1.2;
    const wallThickness = 0.15;
    const roofPeakHeight = 0.6; // Height of peak above walls

    // Materials
    const wallMaterial = new MeshToonMaterial({
      color: 0xd4a574, // Light tan/beige
      gradientMap: createMediumToonGradient(),
    });
    const roofMaterial = new MeshToonMaterial({
      color: 0xa0522d, // Terracotta
      gradientMap: createMediumToonGradient(),
    });
    const doorMaterial = new MeshToonMaterial({
      color: 0x8b4513, // Saddle brown
      gradientMap: createMediumToonGradient(),
    });
    const windowMaterial = new MeshToonMaterial({
      color: 0x87ceeb, // Sky blue (glass)
      gradientMap: createMediumToonGradient(),
    });

    // Determine what to show on this tile
    const isEdge = relX === 0 || relX === width - 1 || relZ === 0 || relZ === depth - 1;
    const isCorner = (relX === 0 || relX === width - 1) && (relZ === 0 || relZ === depth - 1);
    const isDoor = relX === doorX && relZ === doorZ;
    const isFrontOrBack = relZ === 0 || relZ === depth - 1;

    // STEP 1: Add perimeter walls (base rectangular walls)
    if (relZ === 0 && !isDoor) {
      // Front wall (North)
      const wallGeom = new BoxGeometry(1.0, wallHeight, wallThickness);
      const wall = new Mesh(wallGeom, wallMaterial);
      wall.position.set(0, wallHeight / 2, -0.5 + wallThickness / 2);
      this.group.add(wall);

      // Add window if not corner
      if (!isCorner) {
        const windowGeom = new BoxGeometry(0.4, 0.3, wallThickness + 0.02);
        const window = new Mesh(windowGeom, windowMaterial);
        window.position.set(0, wallHeight / 2, -0.5 + wallThickness / 2);
        this.group.add(window);
      }
    }

    if (relZ === depth - 1 && !isDoor) {
      // Back wall (South)
      const wallGeom = new BoxGeometry(1.0, wallHeight, wallThickness);
      const wall = new Mesh(wallGeom, wallMaterial);
      wall.position.set(0, wallHeight / 2, 0.5 - wallThickness / 2);
      this.group.add(wall);

      // Add window if not corner
      if (!isCorner) {
        const windowGeom = new BoxGeometry(0.4, 0.3, wallThickness + 0.02);
        const window = new Mesh(windowGeom, windowMaterial);
        window.position.set(0, wallHeight / 2, 0.5 - wallThickness / 2);
        this.group.add(window);
      }
    }

    if (relX === 0) {
      // Left wall (West) - full height to roof peak
      const wallGeom = new BoxGeometry(wallThickness, wallHeight, 1.0);
      const wall = new Mesh(wallGeom, wallMaterial);
      wall.position.set(-0.5 + wallThickness / 2, wallHeight / 2, 0);
      this.group.add(wall);

      // Add window if not corner and not front/back edge
      if (!isCorner && !isFrontOrBack) {
        const windowGeom = new BoxGeometry(wallThickness + 0.02, 0.3, 0.4);
        const window = new Mesh(windowGeom, windowMaterial);
        window.position.set(-0.5 + wallThickness / 2, wallHeight / 2, 0);
        this.group.add(window);
      }
    }

    if (relX === width - 1) {
      // Right wall (East) - full height to roof peak
      const wallGeom = new BoxGeometry(wallThickness, wallHeight, 1.0);
      const wall = new Mesh(wallGeom, wallMaterial);
      wall.position.set(0.5 - wallThickness / 2, wallHeight / 2, 0);
      this.group.add(wall);

      // Add window if not corner and not front/back edge
      if (!isCorner && !isFrontOrBack) {
        const windowGeom = new BoxGeometry(wallThickness + 0.02, 0.3, 0.4);
        const window = new Mesh(windowGeom, windowMaterial);
        window.position.set(0.5 - wallThickness / 2, wallHeight / 2, 0);
        this.group.add(window);
      }
    }

    // STEP 2: Add door if this is the door tile
    if (isDoor) {
      const doorGeom = new BoxGeometry(0.5, 0.8, wallThickness + 0.02);
      const door = new Mesh(doorGeom, doorMaterial);
      if (relZ === depth - 1) {
        door.position.set(0, 0.4, 0.5 - wallThickness / 2);
      } else if (relZ === 0) {
        door.position.set(0, 0.4, -0.5 + wallThickness / 2);
      }
      this.group.add(door);
    }

    // STEP 3: Add peaked roof (simple, clean approach)
    // Roof slopes from left (low) to center (high) to right (low)
    const centerTileX = (width - 1) / 2; // 1.5 for 4-wide building
    const halfWidth = width / 2;

    // Calculate height at this tile's position
    let roofY: number;
    if (relX <= 1) {
      // Left half: height increases from 0 to peak
      roofY = wallHeight + (roofPeakHeight * (relX + 0.5) / halfWidth);
    } else {
      // Right half: height decreases from peak to 0
      roofY = wallHeight + (roofPeakHeight * ((width - relX - 0.5) / halfWidth));
    }

    // Create flat roof tile at calculated height
    const roofGeom = new BoxGeometry(1.0, 0.12, 1.0);
    const roof = new Mesh(roofGeom, roofMaterial);
    roof.position.set(0, roofY, 0);
    this.group.add(roof);

    // STEP 4: Add floor for interior tiles
    if (!isEdge || isDoor) {
      const floorGeom = new BoxGeometry(1.0, 0.05, 1.0);
      const floorMaterial = new MeshToonMaterial({
        color: 0x9c8670, // Light gray-brown stone
        gradientMap: createMediumToonGradient(),
      });
      const floor = new Mesh(floorGeom, floorMaterial);
      floor.position.y = 0.03;
      this.group.add(floor);
    }
  }

  /**
   * Get object group for adding to scene
   */
  public getGroup(): Group {
    return this.group;
  }

  /**
   * Check if object blocks movement
   */
  public hasCollisionEnabled(): boolean {
    return this.hasCollision;
  }

  /**
   * Get object type
   */
  public getType(): GameObjectType {
    return this.type;
  }

  /**
   * Get grid position
   */
  public getGridPosition(): { x: number; z: number } {
    return { x: this.gridX, z: this.gridZ };
  }

  /**
   * Check if object can be interacted with
   */
  public canInteract(): boolean {
    return this.type === GameObjectType.TREE ||
           this.type === GameObjectType.ROCK ||
           this.type === GameObjectType.BOULDER ||
           this.type === GameObjectType.WORKBENCH ||
           this.type === GameObjectType.DOOR;
  }

  /**
   * Start chopping/mining animation
   */
  public startChopping(): void {
    if (!this.canInteract()) return;
    this.isBeingChopped = true;
    this.chopTime = 0;

    if (this.type === GameObjectType.TREE) {
      console.log('🪓 Chopping tree...');
    } else if (this.type === GameObjectType.ROCK || this.type === GameObjectType.BOULDER) {
      console.log('⛏️ Mining rock...');
    }
  }

  /**
   * Cancel chopping/mining animation
   */
  public cancelChopping(): void {
    if (this.isBeingChopped) {
      if (this.type === GameObjectType.TREE) {
        console.log('❌ Cancelled chopping tree');
      } else {
        console.log('❌ Cancelled mining rock');
      }
      this.isBeingChopped = false;
      this.chopTime = 0;
      this.shakeMagnitude = 0;
      // Reset all rotations
      this.group.rotation.x = 0;
      this.group.rotation.z = 0;
    }
  }

  /**
   * Update object animation
   */
  public update(deltaTime: number): boolean {
    if (this.isBeingChopped) {
      this.chopTime += deltaTime;

      if (this.type === GameObjectType.TREE) {
        // Tree shake animation (side to side)
        const shakeSpeed = 15;
        this.shakeMagnitude = Math.min(this.chopTime * 0.5, 0.15);
        const shake = Math.sin(this.chopTime * shakeSpeed) * this.shakeMagnitude;
        this.group.rotation.z = shake;
      } else if (this.type === GameObjectType.ROCK || this.type === GameObjectType.BOULDER) {
        // Rock vibration animation (all directions)
        const vibrateSpeed = 25;
        this.shakeMagnitude = Math.min(this.chopTime * 0.3, 0.08);
        const vibrateX = Math.sin(this.chopTime * vibrateSpeed) * this.shakeMagnitude;
        const vibrateZ = Math.cos(this.chopTime * vibrateSpeed * 1.3) * this.shakeMagnitude;
        this.group.rotation.x = vibrateX;
        this.group.rotation.z = vibrateZ;
      }

      // After 2 seconds, object is destroyed
      if (this.chopTime >= 2.0) {
        return true; // Signal that object should be removed
      }
    }

    return false;
  }

  /**
   * Check if currently being chopped
   */
  public isChopping(): boolean {
    return this.isBeingChopped;
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        (child.material as MeshToonMaterial).dispose();
      }
    });
  }
}
