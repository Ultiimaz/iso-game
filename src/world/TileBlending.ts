import { Color, BufferGeometry, BufferAttribute } from 'three';
import { TileType } from '../types';
import { Colors } from '../config/colors';

/**
 * Tile blending system for smooth terrain transitions
 * Eliminates harsh grid lines by blending vertex colors
 */
export class TileBlending {
  /**
   * Apply vertex color blending to a tile based on its neighbors
   */
  public static applyBlending(
    geometry: BufferGeometry,
    tileType: TileType,
    neighbors: {
      n?: TileType;  // North
      s?: TileType;  // South
      e?: TileType;  // East
      w?: TileType;  // West
      ne?: TileType; // North-East
      nw?: TileType; // North-West
      se?: TileType; // South-East
      sw?: TileType; // South-West
    }
  ): void {
    // Get the base color for this tile
    const baseColor = this.getTileColor(tileType);

    // BoxGeometry vertices are ordered in a specific way
    // We need to identify which vertices are at which corners
    const positionAttr = geometry.attributes.position;
    const vertexCount = positionAttr.count;

    // Create color attribute if it doesn't exist
    if (!geometry.attributes.color) {
      const colors = new Float32Array(vertexCount * 3);
      geometry.setAttribute('color', new BufferAttribute(colors, 3));
    }

    const colorAttr = geometry.attributes.color as BufferAttribute;

    // For each vertex, determine its position and blend accordingly
    for (let i = 0; i < vertexCount; i++) {
      const x = positionAttr.getX(i);
      const y = positionAttr.getY(i);
      const z = positionAttr.getZ(i);

      // Determine which corner this vertex is at (relative to tile center)
      // BoxGeometry is centered at origin, so we check relative positions
      const isNorth = z < -0.25;  // Negative Z
      const isSouth = z > 0.25;   // Positive Z
      const isEast = x > 0.25;    // Positive X
      const isWest = x < -0.25;   // Negative X
      const isTop = y > 0.1;      // Top face

      // Only blend top face vertices (visible surface)
      if (!isTop) {
        // Use base color for sides/bottom
        colorAttr.setXYZ(i, baseColor.r, baseColor.g, baseColor.b);
        continue;
      }

      // Determine which corner and get neighboring tiles
      let cornerNeighbors: TileType[] = [tileType];

      if (isNorth && isWest) {
        // North-West corner
        if (neighbors.n) cornerNeighbors.push(neighbors.n);
        if (neighbors.w) cornerNeighbors.push(neighbors.w);
        if (neighbors.nw) cornerNeighbors.push(neighbors.nw);
      } else if (isNorth && isEast) {
        // North-East corner
        if (neighbors.n) cornerNeighbors.push(neighbors.n);
        if (neighbors.e) cornerNeighbors.push(neighbors.e);
        if (neighbors.ne) cornerNeighbors.push(neighbors.ne);
      } else if (isSouth && isWest) {
        // South-West corner
        if (neighbors.s) cornerNeighbors.push(neighbors.s);
        if (neighbors.w) cornerNeighbors.push(neighbors.w);
        if (neighbors.sw) cornerNeighbors.push(neighbors.sw);
      } else if (isSouth && isEast) {
        // South-East corner
        if (neighbors.s) cornerNeighbors.push(neighbors.s);
        if (neighbors.e) cornerNeighbors.push(neighbors.e);
        if (neighbors.se) cornerNeighbors.push(neighbors.se);
      } else if (isNorth) {
        // North edge
        if (neighbors.n) cornerNeighbors.push(neighbors.n);
      } else if (isSouth) {
        // South edge
        if (neighbors.s) cornerNeighbors.push(neighbors.s);
      } else if (isEast) {
        // East edge
        if (neighbors.e) cornerNeighbors.push(neighbors.e);
      } else if (isWest) {
        // West edge
        if (neighbors.w) cornerNeighbors.push(neighbors.w);
      }

      // Blend colors from all tiles touching this corner
      const blendedColor = this.blendColors(cornerNeighbors);

      // Apply blended color to vertex
      colorAttr.setXYZ(i, blendedColor.r, blendedColor.g, blendedColor.b);
    }

    colorAttr.needsUpdate = true;
  }

  /**
   * Blend multiple tile colors together
   */
  private static blendColors(tileTypes: TileType[]): Color {
    if (tileTypes.length === 0) {
      return new Color(0xffffff);
    }

    // Average the colors
    let r = 0, g = 0, b = 0;

    for (const tileType of tileTypes) {
      const color = this.getTileColor(tileType);
      r += color.r;
      g += color.g;
      b += color.b;
    }

    const count = tileTypes.length;
    return new Color(r / count, g / count, b / count);
  }

  /**
   * Get base color for a tile type
   */
  private static getTileColor(tileType: TileType): Color {
    switch (tileType) {
      case TileType.GRASS:
        return new Color(Colors.grass.vibrant);
      case TileType.STONE:
        return new Color(Colors.stone.grey);
      case TileType.DIRT:
        return new Color(0xa0826d); // Dirt brown
      case TileType.WATER:
        return new Color(Colors.water.bright);
      case TileType.SAND:
        return new Color(0xf4e7c3); // Sandy color
      case TileType.GRAVEL:
        return new Color(0x8a8a8a); // Grey gravel
      case TileType.COBBLESTONE:
        return new Color(0x7f7f7f); // Dark grey stone
      case TileType.COARSE_DIRT:
        return new Color(0x85654e); // Dark brown
      case TileType.MOSSY_COBBLESTONE:
        return new Color(0x5a7f5a); // Mossy green-grey
      case TileType.MUD:
        return new Color(0x42362f); // Dark mud brown
      case TileType.SNOW:
        return new Color(0xffffff); // White snow
      case TileType.OAK_PLANKS:
        return new Color(Colors.wood.oak); // Wood color
      case TileType.PODZOL:
        return new Color(0x57452f); // Dark earthy brown
      case TileType.CLAY:
        return new Color(0xa0a7b2); // Light grey-blue
      default:
        return new Color(Colors.grass.vibrant);
    }
  }

  /**
   * Check if two tile types should blend
   * Some combinations might not blend (e.g., water with solid tiles)
   */
  public static shouldBlend(type1: TileType, type2: TileType): boolean {
    // Don't blend water with non-water (creates nice sharp coastlines)
    if ((type1 === TileType.WATER) !== (type2 === TileType.WATER)) {
      return false;
    }

    // All other combinations blend
    return true;
  }
}
