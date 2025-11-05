import type { Object3D } from 'three';

/**
 * Tile type enumeration for different ground types
 */
export enum TileType {
  GRASS = 'grass',
  STONE = 'stone',
  DIRT = 'dirt',
  WATER = 'water',
  SAND = 'sand',
  GRAVEL = 'gravel',
  COBBLESTONE = 'cobblestone',
  COARSE_DIRT = 'coarse_dirt',
  MOSSY_COBBLESTONE = 'mossy_cobblestone',
  MUD = 'mud',
  SNOW = 'snow',
  OAK_PLANKS = 'oak_planks',
  PODZOL = 'podzol',
  CLAY = 'clay',
  FARMLAND = 'farmland',
  FARMLAND_MOIST = 'farmland_moist',
}

/**
 * Detail layer types for tile decoration
 */
export enum DetailType {
  NONE = 'none',
  FLOWERS = 'flowers',
  CRACKS = 'cracks',
  GRASS_TUFTS = 'grass_tufts',
}

/**
 * Data structure for a single tile
 */
export interface TileData {
  x: number;
  z: number;
  baseType: TileType;
  detailType?: DetailType;
  objects: Object3D[];
  isWalkable: boolean;
  height: number;
}

/**
 * Position in grid coordinates
 */
export interface GridPosition {
  x: number;
  z: number;
}

/**
 * World position in 3D space
 */
export interface WorldPosition {
  x: number;
  y: number;
  z: number;
}

/**
 * Chunk data for large world management
 */
export interface ChunkData {
  chunkX: number;
  chunkZ: number;
  tiles: Map<string, TileData>;
  isLoaded: boolean;
}

/**
 * Path node for pathfinding
 */
export interface PathNode {
  x: number;
  z: number;
  g: number; // Cost from start
  h: number; // Heuristic to goal
  f: number; // Total cost (g + h)
  parent: PathNode | null;
}
