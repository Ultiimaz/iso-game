import {
  Raycaster,
  Vector2,
  Vector3,
  Camera,
  Object3D,
  Intersection,
  PlaneGeometry,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import { GridPosition } from '../types';
import { ContextMenu } from '../ui/ContextMenu';
import { GameObjectType } from '../entities/GameObject';

/**
 * Handles mouse picking and raycasting for tile selection
 */
export class MousePicker {
  private raycaster: Raycaster;
  private mouse: Vector2;
  private camera: Camera;
  private groundPlane: Mesh;
  private clickCallback: ((gridPos: GridPosition) => void) | null = null;
  private hoverCallback: ((gridPos: GridPosition | null) => void) | null = null;
  private objectClickCallback: ((gridPos: GridPosition) => void) | null = null;
  private villagerClickCallback: ((gridPos: GridPosition) => void) | null = null;
  private fishCallback: ((gridPos: GridPosition) => void) | null = null;
  private currentHoverPos: GridPosition | null = null;
  private interactableObjects: Object3D[] = [];
  private tileMeshes: Object3D[] = [];
  private contextMenu: ContextMenu;
  private canvas: HTMLCanvasElement;
  private getTileTypeCallback: ((gridPos: GridPosition) => string | null) | null = null;

  constructor(camera: Camera, canvas: HTMLCanvasElement) {
    this.raycaster = new Raycaster();
    this.mouse = new Vector2();
    this.camera = camera;
    this.canvas = canvas;
    this.contextMenu = new ContextMenu();

    // Create invisible ground plane for reliable picking
    // Position at the center of base tile height (0.5 tile height / 2 = 0.25)
    const geometry = new PlaneGeometry(1000, 1000);
    const material = new MeshBasicMaterial({
      visible: false, // Invisible but still interactive
    });
    this.groundPlane = new Mesh(geometry, material);
    this.groundPlane.rotation.x = -Math.PI / 2; // Rotate to be horizontal
    this.groundPlane.position.y = 0.25; // Match tile center height

    // Setup event listeners
    this.setupEventListeners(canvas);
  }

  /**
   * Setup mouse event listeners
   */
  private setupEventListeners(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
    canvas.addEventListener('click', this.onClick.bind(this));
    canvas.addEventListener('contextmenu', this.onRightClick.bind(this));
  }

  /**
   * Handle mouse move event
   */
  private onMouseMove(event: MouseEvent): void {
    // Convert mouse position to normalized device coordinates (-1 to +1)
    const rect = (event.target as HTMLCanvasElement).getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Update hover position
    const gridPos = this.getGridPositionUnderMouse();

    // Only trigger callback if position changed
    if (this.hasPositionChanged(gridPos, this.currentHoverPos)) {
      this.currentHoverPos = gridPos;
      if (this.hoverCallback) {
        this.hoverCallback(gridPos);
      }
    }
  }

  /**
   * Handle click event
   */
  private onClick(event: MouseEvent): void {
    // Update mouse position
    const rect = (event.target as HTMLCanvasElement).getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Check for object clicks first
    if (this.interactableObjects.length > 0) {
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const objectIntersects = this.raycaster.intersectObjects(
        this.interactableObjects,
        true
      );

      // Debug: console.log(`🔍 Checking ${this.interactableObjects.length} objects, found ${objectIntersects.length} intersections`);

      if (objectIntersects.length > 0) {
        // Find the GameObject or Villager group by looking for userData
        let parentObject = objectIntersects[0].object;
        while (parentObject) {
          if (parentObject.userData && parentObject.userData.isVillager) {
            // Found a villager
            const gridPos = {
              x: parentObject.userData.gridX,
              z: parentObject.userData.gridZ,
            };

            if (this.villagerClickCallback) {
              this.villagerClickCallback(gridPos);
              return; // Don't process other clicks
            }
            break;
          } else if (parentObject.userData && parentObject.userData.isGameObject) {
            // Found the GameObject group with stored grid position
            const gridPos = {
              x: parentObject.userData.gridX,
              z: parentObject.userData.gridZ,
            };

            // Debug: console.log(`🎯 Clicked ${parentObject.userData.objectType} at grid (${gridPos.x}, ${gridPos.z})`);

            if (this.objectClickCallback) {
              this.objectClickCallback(gridPos);
              return; // Don't process tile click
            }
            break;
          }
          // Move up the hierarchy
          if (parentObject.parent && parentObject.parent.type !== 'Scene') {
            parentObject = parentObject.parent;
          } else {
            break;
          }
        }
      }
    }

    // Fall back to tile click
    const gridPos = this.getGridPositionUnderMouse();

    if (gridPos && this.clickCallback) {
      // Debug: console.log(`📍 Clicked tile at grid (${gridPos.x}, ${gridPos.z})`);
      this.clickCallback(gridPos);
    }
  }

  /**
   * Handle right-click event for context menu
   */
  private onRightClick(event: MouseEvent): void {
    event.preventDefault();

    // Update mouse position
    const rect = (event.target as HTMLCanvasElement).getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Check for object clicks first
    let contextActions: any[] = [];
    let foundObject = false;

    if (this.interactableObjects.length > 0) {
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const objectIntersects = this.raycaster.intersectObjects(
        this.interactableObjects,
        true
      );

      if (objectIntersects.length > 0) {
        // Find the GameObject by looking for userData
        let parentObject = objectIntersects[0].object;
        while (parentObject) {
          if (parentObject.userData && parentObject.userData.isGameObject) {
            const gridPos = {
              x: parentObject.userData.gridX,
              z: parentObject.userData.gridZ,
            };
            const objectType = parentObject.userData.objectType as GameObjectType;

            // Create context menu for this object
            contextActions = ContextMenu.getActionsForObject(objectType, gridPos, {
              onWalk: (pos) => this.clickCallback?.(pos),
              onChop: (pos) => this.objectClickCallback?.(pos),
              onMine: (pos) => this.objectClickCallback?.(pos),
              onGather: (pos) => this.objectClickCallback?.(pos),
            });

            foundObject = true;
            break;
          }
          // Move up the hierarchy
          if (parentObject.parent && parentObject.parent.type !== 'Scene') {
            parentObject = parentObject.parent;
          } else {
            break;
          }
        }
      }
    }

    // If no object found, show tile context menu
    if (!foundObject) {
      const gridPos = this.getGridPositionUnderMouse();
      if (gridPos) {
        // Check if tile is water
        const tileType = this.getTileTypeCallback?.(gridPos);
        const isWater = tileType === 'water';

        contextActions = ContextMenu.getActionsForTile(
          gridPos,
          {
            onWalk: (pos) => this.clickCallback?.(pos),
            onFish: (pos) => this.fishCallback?.(pos),
          },
          isWater
        );
      }
    }

    // Show context menu
    if (contextActions.length > 0) {
      this.contextMenu.show(event.clientX, event.clientY, contextActions);
    }
  }

  /**
   * Check if two grid positions are different
   */
  private hasPositionChanged(
    pos1: GridPosition | null,
    pos2: GridPosition | null
  ): boolean {
    if (pos1 === null && pos2 === null) return false;
    if (pos1 === null || pos2 === null) return true;
    return pos1.x !== pos2.x || pos1.z !== pos2.z;
  }

  /**
   * Get grid position under mouse cursor
   */
  private getGridPositionUnderMouse(): GridPosition | null {
    // Update raycaster
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // First try to raycast against actual tile meshes (accounts for height)
    if (this.tileMeshes.length > 0) {
      // Use recursive=true to raycast into tile groups
      const tileIntersects = this.raycaster.intersectObjects(this.tileMeshes, true);

      if (tileIntersects.length > 0) {
        const point = tileIntersects[0].point;
        const gridPos = {
          x: Math.floor(point.x + 0.5),
          z: Math.floor(point.z + 0.5),
        };

        // Debug logging (remove after testing)
        if (Math.random() < 0.01) { // Log 1% of the time to avoid spam
          console.log(`🎯 Raycast hit tile at world (${point.x.toFixed(2)}, ${point.z.toFixed(2)}) -> grid (${gridPos.x}, ${gridPos.z})`);
        }

        return gridPos;
      } else {
        // Debug: Raycasting didn't hit any tiles
        if (Math.random() < 0.01) {
          console.log(`⚠️ Raycast missed all tiles, have ${this.tileMeshes.length} tile meshes`);
        }
      }
    } else {
      // Debug: No tile meshes set
      if (Math.random() < 0.01) {
        console.log('⚠️ No tile meshes set for raycasting!');
      }
    }

    // Fallback to ground plane if no tiles hit
    const intersects = this.raycaster.intersectObject(this.groundPlane);

    if (intersects.length > 0) {
      const point = intersects[0].point;
      const gridPos = {
        x: Math.floor(point.x + 0.5),
        z: Math.floor(point.z + 0.5),
      };

      if (Math.random() < 0.01) {
        console.log(`📍 Using ground plane fallback: world (${point.x.toFixed(2)}, ${point.z.toFixed(2)}) -> grid (${gridPos.x}, ${gridPos.z})`);
      }

      return gridPos;
    }

    return null;
  }

  /**
   * Get intersections with specific objects
   */
  public getIntersections(objects: Object3D[]): Intersection[] {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    return this.raycaster.intersectObjects(objects, true);
  }

  /**
   * Set callback for click events
   */
  public onTileClick(callback: (gridPos: GridPosition) => void): void {
    this.clickCallback = callback;
  }

  /**
   * Set callback for hover events
   */
  public onTileHover(callback: (gridPos: GridPosition | null) => void): void {
    this.hoverCallback = callback;
  }

  /**
   * Set callback for object click events
   */
  public onObjectClick(callback: (gridPos: GridPosition) => void): void {
    this.objectClickCallback = callback;
  }

  /**
   * Set callback for villager click events
   */
  public onVillagerClick(callback: (gridPos: GridPosition) => void): void {
    this.villagerClickCallback = callback;
  }

  /**
   * Set callback for fishing events
   */
  public onFish(callback: (gridPos: GridPosition) => void): void {
    this.fishCallback = callback;
  }

  /**
   * Set callback to get tile type
   */
  public setTileTypeGetter(callback: (gridPos: GridPosition) => string | null): void {
    this.getTileTypeCallback = callback;
  }

  /**
   * Set interactable objects for clicking
   */
  public setInteractableObjects(objects: Object3D[]): void {
    this.interactableObjects = objects;
  }

  /**
   * Set tile meshes for raycasting (accounts for terrain height)
   */
  public setTileMeshes(meshes: Object3D[]): void {
    this.tileMeshes = meshes;
    console.log(`📐 MousePicker received ${meshes.length} tile meshes`);
  }

  /**
   * Get the ground plane mesh (to add to scene)
   */
  public getGroundPlane(): Mesh {
    return this.groundPlane;
  }

  /**
   * Get current mouse position in normalized device coordinates
   */
  public getMousePosition(): Vector2 {
    return this.mouse.clone();
  }

  /**
   * Get current hover grid position
   */
  public getCurrentHoverPosition(): GridPosition | null {
    return this.currentHoverPos;
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.groundPlane.geometry.dispose();
    (this.groundPlane.material as MeshBasicMaterial).dispose();
  }
}
