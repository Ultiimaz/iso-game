import {
  BoxGeometry,
  Mesh,
  MeshToonMaterial,
  Group,
  PlaneGeometry,
  DoubleSide,
  CylinderGeometry,
} from 'three';
import { TileType } from '../types';
import { Colors } from '../config/colors';
import { createMediumToonGradient } from '../rendering/ToonShading';

/**
 * Handles visual transitions between different tile types
 * Adds decorative details and edge softening to reduce harsh boundaries
 */
export class TileTransitions {
  private static readonly DETAIL_OFFSET = 0.02; // Small offset to prevent z-fighting

  /**
   * Check if two tile types should have transition details
   */
  static shouldAddTransition(type1: TileType, type2: TileType): boolean {
    if (type1 === type2) return false;

    // Don't add transitions with water (handle separately)
    if (type1 === TileType.WATER || type2 === TileType.WATER) {
      return false;
    }

    return true;
  }

  /**
   * Create edge decoration based on tile types
   * Places small details along the boundary between two different tiles
   */
  static createEdgeDecoration(
    x: number,
    z: number,
    direction: 'north' | 'south' | 'east' | 'west',
    tileType: TileType,
    neighborType: TileType,
    height: number
  ): Group | null {
    const group = new Group();

    // Determine position along edge
    const offset = 0.45; // Place near edge
    let posX = x;
    let posZ = z;
    let rotation = 0;

    switch (direction) {
      case 'north':
        posZ -= offset;
        rotation = 0;
        break;
      case 'south':
        posZ += offset;
        rotation = Math.PI;
        break;
      case 'east':
        posX += offset;
        rotation = Math.PI / 2;
        break;
      case 'west':
        posX -= offset;
        rotation = -Math.PI / 2;
        break;
    }

    // Add decorative elements based on tile types
    const details = this.generateEdgeDetails(tileType, neighborType, height);

    details.forEach(detail => {
      detail.position.set(posX, height + detail.position.y, posZ);
      detail.rotation.y = rotation;
      group.add(detail);
    });

    // Add subtle edge darkening
    const edgeDarkening = this.createEdgeDarkening(direction, height);
    if (edgeDarkening) {
      edgeDarkening.position.set(x, height + 0.25 + this.DETAIL_OFFSET, z);
      group.add(edgeDarkening);
    }

    return group.children.length > 0 ? group : null;
  }

  /**
   * Generate small decorative meshes for edge details
   */
  private static generateEdgeDetails(
    tileType: TileType,
    neighborType: TileType,
    height: number
  ): Mesh[] {
    const details: Mesh[] = [];

    // Add random small details with lower probability
    if (Math.random() > 0.7) {
      // Grass/dirt transitions get grass tufts
      if (
        (tileType === TileType.GRASS && neighborType === TileType.DIRT) ||
        (tileType === TileType.DIRT && neighborType === TileType.GRASS)
      ) {
        details.push(this.createGrassTuft());
      }

      // Stone/grass transitions get small pebbles
      else if (
        (tileType === TileType.STONE && neighborType === TileType.GRASS) ||
        (tileType === TileType.GRASS && neighborType === TileType.STONE)
      ) {
        if (Math.random() > 0.5) {
          details.push(this.createSmallPebble());
        }
      }

      // Sand transitions get variation
      else if (tileType === TileType.SAND || neighborType === TileType.SAND) {
        if (Math.random() > 0.7) {
          details.push(this.createSmallPebble());
        }
      }
    }

    return details;
  }

  /**
   * Create a small grass tuft decoration
   */
  private static createGrassTuft(): Mesh {
    const geometry = new PlaneGeometry(0.15, 0.15);
    const material = new MeshToonMaterial({
      color: Colors.grass.vibrant,
      gradientMap: createMediumToonGradient(),
      side: DoubleSide,
      transparent: true,
      opacity: 0.8,
    });

    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.28;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    return mesh;
  }

  /**
   * Create a small pebble decoration
   */
  private static createSmallPebble(): Mesh {
    const size = 0.05 + Math.random() * 0.05;
    const geometry = new BoxGeometry(size, size * 0.5, size);
    const material = new MeshToonMaterial({
      color: Colors.stone.grey,
      gradientMap: createMediumToonGradient(),
    });

    const mesh = new Mesh(geometry, material);
    mesh.position.y = 0.27;
    mesh.rotation.y = Math.random() * Math.PI;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }

  /**
   * Create edge darkening overlay to soften tile boundaries
   */
  private static createEdgeDarkening(
    direction: 'north' | 'south' | 'east' | 'west',
    height: number
  ): Mesh | null {
    // Create a thin dark strip along the edge
    const width = direction === 'north' || direction === 'south' ? 1.0 : 0.08;
    const depth = direction === 'north' || direction === 'south' ? 0.08 : 1.0;

    const geometry = new PlaneGeometry(width, depth);
    const material = new MeshToonMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.15, // Very subtle darkening
      side: DoubleSide,
    });

    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    // Position along the edge
    switch (direction) {
      case 'north':
        mesh.position.z = -0.46;
        break;
      case 'south':
        mesh.position.z = 0.46;
        break;
      case 'east':
        mesh.position.x = 0.46;
        break;
      case 'west':
        mesh.position.x = -0.46;
        break;
    }

    return mesh;
  }

  /**
   * Create corner decoration where multiple tile types meet
   */
  static createCornerDecoration(
    x: number,
    z: number,
    cornerType: 'nw' | 'ne' | 'sw' | 'se',
    tileType: TileType,
    height: number
  ): Mesh | null {
    // Add very subtle corner darkening
    const size = 0.15;
    const geometry = new PlaneGeometry(size, size);
    const material = new MeshToonMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.1,
      side: DoubleSide,
    });

    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;

    const offset = 0.42;
    switch (cornerType) {
      case 'nw':
        mesh.position.set(x - offset, height + 0.25 + this.DETAIL_OFFSET, z - offset);
        break;
      case 'ne':
        mesh.position.set(x + offset, height + 0.25 + this.DETAIL_OFFSET, z - offset);
        break;
      case 'sw':
        mesh.position.set(x - offset, height + 0.25 + this.DETAIL_OFFSET, z + offset);
        break;
      case 'se':
        mesh.position.set(x + offset, height + 0.25 + this.DETAIL_OFFSET, z + offset);
        break;
    }

    mesh.castShadow = false;
    mesh.receiveShadow = false;

    return mesh;
  }
}
