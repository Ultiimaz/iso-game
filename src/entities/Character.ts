import {
  Group,
  SphereGeometry,
  CapsuleGeometry,
  BoxGeometry,
  Mesh,
  MeshToonMaterial,
  Vector3,
} from 'three';
import { Colors } from '../config/colors';
import { createMediumToonGradient } from '../rendering/ToonShading';

/**
 * Low-poly character for the game
 * Simple geometric shapes combined to create a stylized character
 */
export class Character {
  private group: Group;
  private body: Mesh;
  private head: Mesh;
  private leftArm: Mesh;
  private rightArm: Mesh;
  private leftLeg: Mesh;
  private rightLeg: Mesh;

  private currentPosition: Vector3;
  private targetPosition: Vector3 | null = null;
  private path: Vector3[] = [];
  private currentPathIndex: number = 0;
  private moveSpeed: number = 2.0; // units per second
  private currentTileHeight: number = 0; // Current tile elevation

  // Animation state
  private walkTime: number = 0;
  private isWalking: boolean = false;
  private isChopping: boolean = false;
  private isMining: boolean = false;
  private chopTime: number = 0;

  // Tile height constant (should match Tile.TILE_HEIGHT)
  private static readonly TILE_HEIGHT = 0.5;
  private static readonly CHARACTER_OFFSET = 0.25; // Extra height above tile

  constructor(x: number = 0, z: number = 0) {
    this.group = new Group();
    this.currentPosition = new Vector3(x, 0, z);

    // Create character parts
    this.head = this.createHead();
    this.body = this.createBody();
    this.leftArm = this.createArm(true);
    this.rightArm = this.createArm(false);
    this.leftLeg = this.createLeg(true);
    this.rightLeg = this.createLeg(false);

    // Add all parts to group
    this.group.add(this.head);
    this.group.add(this.body);
    this.group.add(this.leftArm);
    this.group.add(this.rightArm);
    this.group.add(this.leftLeg);
    this.group.add(this.rightLeg);

    // Position character on top of tiles
    this.group.position.copy(this.currentPosition);
    this.updateYPosition();

    // Enable shadows
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  /**
   * Create character head (sphere)
   */
  private createHead(): Mesh {
    const geometry = new SphereGeometry(0.15, 8, 8);
    const material = new MeshToonMaterial({
      color: Colors.character.skin.peachy,
      gradientMap: createMediumToonGradient(),
    });

    const head = new Mesh(geometry, material);
    head.position.y = 0.45; // Top of body

    return head;
  }

  /**
   * Create character body (capsule)
   */
  private createBody(): Mesh {
    const geometry = new CapsuleGeometry(0.12, 0.3, 6, 8);
    const material = new MeshToonMaterial({
      color: Colors.character.clothing.blue,
      gradientMap: createMediumToonGradient(),
    });

    const body = new Mesh(geometry, material);
    body.position.y = 0.15;

    return body;
  }

  /**
   * Create arm (box)
   */
  private createArm(isLeft: boolean): Mesh {
    const geometry = new BoxGeometry(0.08, 0.25, 0.08);
    const material = new MeshToonMaterial({
      color: Colors.character.clothing.blue,
      gradientMap: createMediumToonGradient(),
    });

    const arm = new Mesh(geometry, material);
    arm.position.x = isLeft ? -0.18 : 0.18;
    arm.position.y = 0.2;

    return arm;
  }

  /**
   * Create leg (box)
   */
  private createLeg(isLeft: boolean): Mesh {
    const geometry = new BoxGeometry(0.08, 0.25, 0.08);
    const material = new MeshToonMaterial({
      color: Colors.character.clothing.red,
      gradientMap: createMediumToonGradient(),
    });

    const leg = new Mesh(geometry, material);
    leg.position.x = isLeft ? -0.08 : 0.08;
    leg.position.y = -0.125;

    return leg;
  }

  /**
   * Update character animation and position
   */
  public update(deltaTime: number): void {
    if (this.targetPosition) {
      this.moveTowardsTarget(deltaTime);
    }

    if (this.isWalking) {
      this.animateWalk(deltaTime);
    } else if (this.isChopping) {
      this.animateChop(deltaTime);
    } else if (this.isMining) {
      this.animateMine(deltaTime);
    } else {
      // Reset to idle pose
      this.resetToIdlePose();
    }
  }

  /**
   * Move character towards target position
   */
  private moveTowardsTarget(deltaTime: number): void {
    if (!this.targetPosition) return;

    const direction = new Vector3()
      .subVectors(this.targetPosition, this.currentPosition)
      .normalize();

    const distance = this.currentPosition.distanceTo(this.targetPosition);
    const moveDistance = this.moveSpeed * deltaTime;

    if (distance < moveDistance) {
      // Reached current waypoint
      this.currentPosition.copy(this.targetPosition);

      // Check if there are more waypoints in the path
      if (this.path.length > 0 && this.currentPathIndex < this.path.length - 1) {
        // Move to next waypoint
        this.currentPathIndex++;
        this.targetPosition = this.path[this.currentPathIndex].clone();
      } else {
        // Reached final destination
        this.targetPosition = null;
        this.path = [];
        this.currentPathIndex = 0;
        this.isWalking = false;
      }
    } else {
      // Move towards target
      this.currentPosition.add(direction.multiplyScalar(moveDistance));
      this.isWalking = true;

      // Rotate to face movement direction
      const angle = Math.atan2(direction.x, direction.z);
      this.group.rotation.y = angle;
    }

    // Update visual position (keep on top of tiles)
    this.group.position.x = this.currentPosition.x;
    this.group.position.z = this.currentPosition.z;
    this.updateYPosition();
  }

  /**
   * Animate walking motion
   */
  private animateWalk(deltaTime: number): void {
    this.walkTime += deltaTime * 8; // Animation speed multiplier

    // Swing arms opposite to legs
    const armSwing = Math.sin(this.walkTime) * 0.3;
    this.leftArm.rotation.x = armSwing;
    this.rightArm.rotation.x = -armSwing;

    // Swing legs
    const legSwing = Math.sin(this.walkTime) * 0.4;
    this.leftLeg.rotation.x = legSwing;
    this.rightLeg.rotation.x = -legSwing;

    // Slight body bob (on top of tiles)
    const baseY = this.currentTileHeight + Character.TILE_HEIGHT + Character.CHARACTER_OFFSET;
    this.group.position.y = baseY + Math.abs(Math.sin(this.walkTime * 2)) * 0.02;
  }

  /**
   * Animate chopping motion (for trees)
   */
  private animateChop(deltaTime: number): void {
    this.chopTime += deltaTime * 6; // Chopping animation speed

    // Both arms swing down in chopping motion
    const chopSwing = Math.sin(this.chopTime) * 0.8 - 0.4; // Range from -1.2 to 0.4
    this.leftArm.rotation.x = chopSwing;
    this.rightArm.rotation.x = chopSwing;

    // Legs stay still
    this.leftLeg.rotation.x = 0;
    this.rightLeg.rotation.x = 0;

    // Slight forward body lean during chop
    this.body.rotation.x = Math.max(chopSwing * 0.2, 0);
  }

  /**
   * Animate mining motion (for rocks) - overhead swing
   */
  private animateMine(deltaTime: number): void {
    this.chopTime += deltaTime * 5; // Mining animation speed (slightly slower)

    // Arms swing overhead and down like a pickaxe
    const mineSwing = Math.sin(this.chopTime) * 1.2 - 0.6; // Range from -1.8 to 0.6
    this.leftArm.rotation.x = mineSwing;
    this.rightArm.rotation.x = mineSwing;

    // Legs stay planted
    this.leftLeg.rotation.x = 0;
    this.rightLeg.rotation.x = 0;

    // More pronounced body lean for overhead swing
    this.body.rotation.x = Math.max(mineSwing * 0.3, 0);
  }

  /**
   * Reset character to idle pose
   */
  private resetToIdlePose(): void {
    // Smoothly return to neutral position
    this.leftArm.rotation.x *= 0.9;
    this.rightArm.rotation.x *= 0.9;
    this.leftLeg.rotation.x *= 0.9;
    this.rightLeg.rotation.x *= 0.9;
    this.body.rotation.x *= 0.9;
  }

  /**
   * Update Y position based on current tile height
   */
  private updateYPosition(): void {
    const baseY = this.currentTileHeight + Character.TILE_HEIGHT + Character.CHARACTER_OFFSET;
    this.group.position.y = baseY;
  }

  /**
   * Set the current tile height (called when moving to new tiles)
   */
  public setTileHeight(height: number): void {
    this.currentTileHeight = height;
    this.updateYPosition();
  }

  /**
   * Set target position for character to walk to
   */
  public setTargetPosition(x: number, z: number): void {
    this.targetPosition = new Vector3(x, 0, z);
    this.isWalking = true;
  }

  /**
   * Set path for character to follow (step-by-step through waypoints)
   */
  public setPath(path: Vector3[]): void {
    if (path.length === 0) return;

    // Store the path
    this.path = path;
    this.currentPathIndex = 0;

    // Start moving to the first waypoint
    this.targetPosition = this.path[0].clone();
    this.isWalking = true;

    console.log(`🗺️ Character following path with ${path.length} waypoints`);
  }

  /**
   * Get current grid position
   */
  public getGridPosition(): { x: number; z: number } {
    return {
      x: Math.round(this.currentPosition.x),
      z: Math.round(this.currentPosition.z),
    };
  }

  /**
   * Get current world position
   */
  public getPosition(): Vector3 {
    return this.currentPosition.clone();
  }

  /**
   * Get the character group for adding to scene
   */
  public getGroup(): Group {
    return this.group;
  }

  /**
   * Check if character is currently moving
   */
  public isMoving(): boolean {
    return this.isWalking && this.targetPosition !== null;
  }

  /**
   * Make character face a specific grid position
   */
  public facePosition(gridX: number, gridZ: number): void {
    const charPos = this.currentPosition;
    const dx = gridX - charPos.x;
    const dz = gridZ - charPos.z;

    // Calculate angle to face the target
    const angle = Math.atan2(dx, dz);
    this.group.rotation.y = angle;

    console.log(`👀 Character facing position (${gridX}, ${gridZ})`);
  }

  /**
   * Start chopping animation (for trees)
   */
  public startChopping(): void {
    this.isChopping = true;
    this.isMining = false;
    this.chopTime = 0;
    console.log('🪓 Character started chopping animation');
  }

  /**
   * Start mining animation (for rocks)
   */
  public startMining(): void {
    this.isMining = true;
    this.isChopping = false;
    this.chopTime = 0;
    console.log('⛏️ Character started mining animation');
  }

  /**
   * Stop chopping/mining animation
   */
  public stopChopping(): void {
    this.isChopping = false;
    this.isMining = false;
    this.chopTime = 0;
    console.log('✋ Character stopped working animation');
  }

  /**
   * Stop character movement
   */
  public stop(): void {
    this.targetPosition = null;
    this.path = [];
    this.currentPathIndex = 0;
    this.isWalking = false;

    // Reset limb positions
    this.leftArm.rotation.x = 0;
    this.rightArm.rotation.x = 0;
    this.leftLeg.rotation.x = 0;
    this.rightLeg.rotation.x = 0;
  }

  /**
   * Change character clothing color
   */
  public setClothingColor(bodyColor: number, legColor: number): void {
    (this.body.material as MeshToonMaterial).color.setHex(bodyColor);
    (this.leftArm.material as MeshToonMaterial).color.setHex(bodyColor);
    (this.rightArm.material as MeshToonMaterial).color.setHex(bodyColor);
    (this.leftLeg.material as MeshToonMaterial).color.setHex(legColor);
    (this.rightLeg.material as MeshToonMaterial).color.setHex(legColor);
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.head.geometry.dispose();
    this.body.geometry.dispose();
    this.leftArm.geometry.dispose();
    this.rightArm.geometry.dispose();
    this.leftLeg.geometry.dispose();
    this.rightLeg.geometry.dispose();

    (this.head.material as MeshToonMaterial).dispose();
    (this.body.material as MeshToonMaterial).dispose();
    (this.leftArm.material as MeshToonMaterial).dispose();
    (this.rightArm.material as MeshToonMaterial).dispose();
    (this.leftLeg.material as MeshToonMaterial).dispose();
    (this.rightLeg.material as MeshToonMaterial).dispose();
  }
}
