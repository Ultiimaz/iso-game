import { GridPosition, PathNode } from '../types';
import { TileMap } from '../world/TileMap';

/**
 * A* pathfinding implementation for tile-based navigation
 */
export class AStar {
  private tileMap: TileMap;

  constructor(tileMap: TileMap) {
    this.tileMap = tileMap;
  }

  /**
   * Find path from start to goal using A* algorithm
   * Returns array of grid positions or null if no path found
   */
  public findPath(
    start: GridPosition,
    goal: GridPosition
  ): GridPosition[] | null {
    // Check if start and goal are valid positions
    if (!this.isValidPosition(start) || !this.isValidPosition(goal)) {
      return null;
    }

    // Check if goal is walkable (cannot walk TO water or obstacles)
    if (!this.tileMap.isWalkable(goal.x, goal.z)) {
      return null;
    }

    // If start equals goal, return empty path
    if (start.x === goal.x && start.z === goal.z) {
      return [start];
    }

    const openSet: PathNode[] = [];
    const closedSet = new Set<string>();

    // Create start node
    const startNode: PathNode = {
      x: start.x,
      z: start.z,
      g: 0,
      h: this.heuristic(start, goal),
      f: 0,
      parent: null,
    };
    startNode.f = startNode.g + startNode.h;

    openSet.push(startNode);

    while (openSet.length > 0) {
      // Get node with lowest f score
      const current = this.getLowestFScore(openSet);

      // Check if we reached the goal
      if (current.x === goal.x && current.z === goal.z) {
        return this.reconstructPath(current);
      }

      // Move current from open to closed
      this.removeFromArray(openSet, current);
      closedSet.add(this.getKey(current.x, current.z));

      // Check all neighbors
      const neighbors = this.tileMap.getNeighbors(current.x, current.z);

      for (const neighbor of neighbors) {
        const neighborKey = this.getKey(neighbor.x, neighbor.z);

        // Skip if in closed set
        if (closedSet.has(neighborKey)) {
          continue;
        }

        // Skip if not walkable
        const isWalkable = this.tileMap.isWalkable(neighbor.x, neighbor.z);
        if (!isWalkable) {
          // Debug: Log blocked tiles during pathfinding
          if (Math.random() < 0.001) { // Log 0.1% to avoid spam
            console.log(`🚫 A* skipping non-walkable tile at (${neighbor.x}, ${neighbor.z})`);
          }
          continue;
        }

        // Calculate tentative g score
        const tentativeG = current.g + 1; // Cost of 1 per tile

        // Check if neighbor is in open set
        const existingNode = openSet.find(
          (n) => n.x === neighbor.x && n.z === neighbor.z
        );

        if (existingNode && tentativeG >= existingNode.g) {
          // Not a better path
          continue;
        }

        // This is the best path so far
        const neighborNode: PathNode = {
          x: neighbor.x,
          z: neighbor.z,
          g: tentativeG,
          h: this.heuristic(neighbor, goal),
          f: 0,
          parent: current,
        };
        neighborNode.f = neighborNode.g + neighborNode.h;

        if (existingNode) {
          // Update existing node
          existingNode.g = neighborNode.g;
          existingNode.h = neighborNode.h;
          existingNode.f = neighborNode.f;
          existingNode.parent = neighborNode.parent;
        } else {
          // Add new node to open set
          openSet.push(neighborNode);
        }
      }
    }

    // No path found
    return null;
  }

  /**
   * Heuristic function (Manhattan distance)
   */
  private heuristic(a: GridPosition, b: GridPosition): number {
    return Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
  }

  /**
   * Get node with lowest f score from array
   */
  private getLowestFScore(nodes: PathNode[]): PathNode {
    let lowest = nodes[0];
    for (let i = 1; i < nodes.length; i++) {
      if (nodes[i].f < lowest.f) {
        lowest = nodes[i];
      }
    }
    return lowest;
  }

  /**
   * Remove node from array
   */
  private removeFromArray(array: PathNode[], node: PathNode): void {
    const index = array.indexOf(node);
    if (index > -1) {
      array.splice(index, 1);
    }
  }

  /**
   * Reconstruct path from goal node back to start
   */
  private reconstructPath(node: PathNode): GridPosition[] {
    const path: GridPosition[] = [];
    let current: PathNode | null = node;

    while (current !== null) {
      path.unshift({ x: current.x, z: current.z });
      current = current.parent;
    }

    return path;
  }

  /**
   * Get unique key for position
   */
  private getKey(x: number, z: number): string {
    return `${x},${z}`;
  }

  /**
   * Check if position is valid
   */
  private isValidPosition(pos: GridPosition): boolean {
    return this.tileMap.isInBounds(pos.x, pos.z);
  }

  /**
   * Find path and convert to world positions
   */
  public findPathWorldCoords(
    start: GridPosition,
    goal: GridPosition
  ): { x: number; y: number; z: number }[] | null {
    const gridPath = this.findPath(start, goal);

    if (!gridPath) {
      return null;
    }

    // Convert grid positions to world coordinates
    return gridPath.map((pos) => ({
      x: pos.x,
      y: 0,
      z: pos.z,
    }));
  }
}
