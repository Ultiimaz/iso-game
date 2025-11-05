import {
  Group,
  Mesh,
  BoxGeometry,
  MeshToonMaterial,
} from 'three';
import { createMediumToonGradient } from '../rendering/ToonShading';
import { resourceLoader } from '../resources/ResourceLoader';

/**
 * Simple 3D block-based house
 * Built from individual blocks: walls, roof, door, windows
 */
export class SimpleHouse {
  private group: Group;
  private x: number;
  private z: number;
  private width: number;
  private depth: number;
  private height: number;

  constructor(x: number, z: number, tileHeight: number = 0) {
    this.group = new Group();
    this.x = x;
    this.z = z;
    this.width = 4; // 4 blocks wide
    this.depth = 4; // 4 blocks deep
    this.height = 3; // 3 blocks tall

    // Position the house at the given coordinates
    this.group.position.set(x, tileHeight, z);

    // Build the house from individual blocks
    this.buildHouse();

    // Enable shadows
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  /**
   * Build the house from individual block pieces
   */
  private buildHouse(): void {
    // Build foundation/floor
    this.buildFloor();

    // Build walls (4 walls with door opening in front)
    this.buildWalls();

    // Build roof
    this.buildRoof();

    // Add door
    this.buildDoor();

    // Add windows
    this.buildWindows();
  }

  /**
   * Build floor from oak planks
   */
  private buildFloor(): void {
    const blockSize = 1.0;
    const floorHeight = 0.2;

    for (let dx = 0; dx < this.width; dx++) {
      for (let dz = 0; dz < this.depth; dz++) {
        const block = this.createBlock(
          'oak_planks',
          0xb8956a,
          blockSize,
          floorHeight,
          blockSize
        );
        block.position.set(
          dx * blockSize - (this.width * blockSize) / 2 + blockSize / 2,
          floorHeight / 2,
          dz * blockSize - (this.depth * blockSize) / 2 + blockSize / 2
        );
        this.group.add(block);
      }
    }
  }

  /**
   * Build walls from cobblestone blocks
   */
  private buildWalls(): void {
    const blockSize = 1.0;
    const wallHeight = 1.0;
    const floorHeight = 0.2;

    // Front wall (with door opening in middle)
    for (let dx = 0; dx < this.width; dx++) {
      // Skip middle 2 blocks for door opening
      if (dx === 1 || dx === 2) continue;

      for (let dy = 0; dy < this.height; dy++) {
        const block = this.createBlock('cobblestone', 0x7f7f7f);
        block.position.set(
          dx * blockSize - (this.width * blockSize) / 2 + blockSize / 2,
          floorHeight + dy * wallHeight + wallHeight / 2,
          -(this.depth * blockSize) / 2
        );
        this.group.add(block);
      }
    }

    // Back wall (solid)
    for (let dx = 0; dx < this.width; dx++) {
      for (let dy = 0; dy < this.height; dy++) {
        const block = this.createBlock('cobblestone', 0x7f7f7f);
        block.position.set(
          dx * blockSize - (this.width * blockSize) / 2 + blockSize / 2,
          floorHeight + dy * wallHeight + wallHeight / 2,
          (this.depth * blockSize) / 2
        );
        this.group.add(block);
      }
    }

    // Left wall (solid)
    for (let dz = 1; dz < this.depth - 1; dz++) {
      for (let dy = 0; dy < this.height; dy++) {
        const block = this.createBlock('cobblestone', 0x7f7f7f);
        block.position.set(
          -(this.width * blockSize) / 2,
          floorHeight + dy * wallHeight + wallHeight / 2,
          dz * blockSize - (this.depth * blockSize) / 2 + blockSize / 2
        );
        this.group.add(block);
      }
    }

    // Right wall (solid)
    for (let dz = 1; dz < this.depth - 1; dz++) {
      for (let dy = 0; dy < this.height; dy++) {
        const block = this.createBlock('cobblestone', 0x7f7f7f);
        block.position.set(
          (this.width * blockSize) / 2,
          floorHeight + dy * wallHeight + wallHeight / 2,
          dz * blockSize - (this.depth * blockSize) / 2 + blockSize / 2
        );
        this.group.add(block);
      }
    }
  }

  /**
   * Build peaked roof from oak planks
   */
  private buildRoof(): void {
    const blockSize = 1.0;
    const wallHeight = 1.0;
    const floorHeight = 0.2;
    const roofBaseY = floorHeight + this.height * wallHeight;

    // Create a peaked roof by stacking blocks from edges to center
    const roofLayers = Math.ceil(this.width / 2);

    for (let layer = 0; layer < roofLayers; layer++) {
      const startX = layer;
      const endX = this.width - layer - 1;

      for (let dz = 0; dz < this.depth; dz++) {
        // Left side of roof
        if (startX <= endX) {
          const block = this.createBlock('oak_planks', 0xa0522d);
          block.position.set(
            startX * blockSize - (this.width * blockSize) / 2 + blockSize / 2,
            roofBaseY + layer * wallHeight + wallHeight / 2,
            dz * blockSize - (this.depth * blockSize) / 2 + blockSize / 2
          );
          this.group.add(block);
        }

        // Right side of roof (only if different from left)
        if (startX < endX) {
          const block = this.createBlock('oak_planks', 0xa0522d);
          block.position.set(
            endX * blockSize - (this.width * blockSize) / 2 + blockSize / 2,
            roofBaseY + layer * wallHeight + wallHeight / 2,
            dz * blockSize - (this.depth * blockSize) / 2 + blockSize / 2
          );
          this.group.add(block);
        }
      }
    }
  }

  /**
   * Build door from oak planks
   */
  private buildDoor(): void {
    const blockSize = 1.0;
    const wallHeight = 1.0;
    const floorHeight = 0.2;
    const doorWidth = 2 * blockSize;
    const doorHeight = 2 * wallHeight;

    // Door is 2 blocks wide, 2 blocks tall
    const doorGeometry = new BoxGeometry(doorWidth, doorHeight, 0.15);
    const doorTexture = resourceLoader.getBlockTexture('oak_door_bottom');
    const doorMaterial = new MeshToonMaterial({
      color: doorTexture ? 0xffffff : 0x8b4513,
      map: doorTexture || undefined,
      gradientMap: createMediumToonGradient(),
    });
    const door = new Mesh(doorGeometry, doorMaterial);
    door.position.set(
      0, // Center
      floorHeight + doorHeight / 2,
      -(this.depth * blockSize) / 2 - 0.05 // Slightly in front of wall
    );
    this.group.add(door);
  }

  /**
   * Build windows from glass blocks
   */
  private buildWindows(): void {
    const blockSize = 1.0;
    const wallHeight = 1.0;
    const floorHeight = 0.2;
    const windowY = floorHeight + wallHeight + wallHeight / 2; // Second level

    // Left wall window
    const leftWindow = this.createBlock('glass', 0x87ceeb, 0.15, wallHeight * 0.7, wallHeight * 0.7);
    leftWindow.position.set(
      -(this.width * blockSize) / 2 - 0.05,
      windowY,
      0
    );
    this.group.add(leftWindow);

    // Right wall window
    const rightWindow = this.createBlock('glass', 0x87ceeb, 0.15, wallHeight * 0.7, wallHeight * 0.7);
    rightWindow.position.set(
      (this.width * blockSize) / 2 + 0.05,
      windowY,
      0
    );
    this.group.add(rightWindow);

    // Back wall windows
    const backWindow1 = this.createBlock('glass', 0x87ceeb, wallHeight * 0.7, wallHeight * 0.7, 0.15);
    backWindow1.position.set(
      -blockSize,
      windowY,
      (this.depth * blockSize) / 2 + 0.05
    );
    this.group.add(backWindow1);

    const backWindow2 = this.createBlock('glass', 0x87ceeb, wallHeight * 0.7, wallHeight * 0.7, 0.15);
    backWindow2.position.set(
      blockSize,
      windowY,
      (this.depth * blockSize) / 2 + 0.05
    );
    this.group.add(backWindow2);
  }

  /**
   * Create a single block with texture
   */
  private createBlock(
    textureName: string,
    fallbackColor: number,
    width: number = 1.0,
    height: number = 1.0,
    depth: number = 1.0
  ): Mesh {
    const geometry = new BoxGeometry(width, height, depth);
    const texture = resourceLoader.getBlockTexture(textureName);
    const material = new MeshToonMaterial({
      color: texture ? 0xffffff : fallbackColor,
      map: texture || undefined,
      gradientMap: createMediumToonGradient(),
    });
    return new Mesh(geometry, material);
  }

  /**
   * Get the house group for adding to scene
   */
  public getGroup(): Group {
    return this.group;
  }

  /**
   * Get house dimensions (for collision detection)
   */
  public getDimensions(): { width: number; depth: number; height: number } {
    return {
      width: this.width,
      depth: this.depth,
      height: this.height,
    };
  }

  /**
   * Get house position
   */
  public getPosition(): { x: number; z: number } {
    return { x: this.x, z: this.z };
  }

  /**
   * Check if a grid position is inside the house (for collision)
   */
  public containsPosition(x: number, z: number): boolean {
    const halfWidth = (this.width * 1.0) / 2;
    const halfDepth = (this.depth * 1.0) / 2;

    return (
      x >= this.x - halfWidth &&
      x < this.x + halfWidth &&
      z >= this.z - halfDepth &&
      z < this.z + halfDepth
    );
  }

  /**
   * Check if a position is the door (walkable)
   */
  public isDoorPosition(x: number, z: number): boolean {
    // Door is in the front middle (2 blocks wide)
    const halfWidth = (this.width * 1.0) / 2;
    const halfDepth = (this.depth * 1.0) / 2;
    const frontZ = this.z - halfDepth;

    // Check if on front wall
    if (Math.abs(z - frontZ) < 0.5) {
      // Check if in middle 2 blocks
      const centerX = this.x;
      return Math.abs(x - centerX) < 1.0;
    }

    return false;
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        const material = child.material as MeshToonMaterial;
        material.dispose();
        // Note: Textures are managed by ResourceLoader and shared
      }
    });
  }
}
