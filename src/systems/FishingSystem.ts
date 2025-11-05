import {
  Mesh,
  SphereGeometry,
  CylinderGeometry,
  MeshToonMaterial,
  Group,
  Scene,
  Vector3,
} from 'three';
import { ItemType } from './Inventory';
import { createMediumToonGradient } from '../rendering/ToonShading';

export enum FishingState {
  IDLE = 'idle',
  CASTING = 'casting',
  WAITING = 'waiting',
  CAUGHT = 'caught',
}

export interface FishCatch {
  fishType: ItemType;
  displayName: string;
  rarity: number; // 0-1, lower is rarer
}

/**
 * Fishing system that handles fishing mechanics and animations
 */
export class FishingSystem {
  private state: FishingState = FishingState.IDLE;
  private bobber: Group | null = null;
  private scene: Scene;
  private fishingPosition: Vector3 | null = null;
  private fishingStartTime: number = 0;
  private catchTime: number = 0;
  private bobberFloatOffset: number = 0;
  private bobberFloatSpeed: number = 2;

  // Fish rarity table
  private readonly fishTable: FishCatch[] = [
    { fishType: ItemType.RAW_FISH, displayName: 'Raw Fish', rarity: 0.7 },
    { fishType: ItemType.TROPICAL_FISH, displayName: 'Tropical Fish', rarity: 0.25 },
    { fishType: ItemType.GOLDEN_FISH, displayName: 'Golden Fish', rarity: 0.05 },
  ];

  constructor(scene: Scene) {
    this.scene = scene;
  }

  /**
   * Start fishing at a water tile position
   */
  public startFishing(worldPosition: Vector3): void {
    if (this.state !== FishingState.IDLE) {
      console.log('🎣 Already fishing!');
      return;
    }

    this.fishingPosition = worldPosition.clone();
    this.state = FishingState.CASTING;

    console.log('🎣 Casting fishing line...');

    // Create bobber
    this.createBobber(worldPosition);

    // Simulate cast time
    setTimeout(() => {
      this.state = FishingState.WAITING;
      this.fishingStartTime = Date.now();

      // Random catch time between 2-5 seconds
      this.catchTime = 2000 + Math.random() * 3000;

      console.log('🎣 Waiting for a bite...');
    }, 500);
  }

  /**
   * Create visual bobber at fishing position
   */
  private createBobber(position: Vector3): void {
    this.bobber = new Group();

    // Bobber float (red and white sphere)
    const bobberGeometry = new SphereGeometry(0.15, 8, 8);
    const bobberMaterial = new MeshToonMaterial({
      color: 0xff3333,
      gradientMap: createMediumToonGradient(),
    });
    const bobberMesh = new Mesh(bobberGeometry, bobberMaterial);

    // Add white stripe
    const stripeGeometry = new CylinderGeometry(0.15, 0.15, 0.08, 8);
    const stripeMaterial = new MeshToonMaterial({
      color: 0xffffff,
      gradientMap: createMediumToonGradient(),
    });
    const stripeMesh = new Mesh(stripeGeometry, stripeMaterial);
    stripeMesh.rotation.x = Math.PI / 2;

    bobberMesh.add(stripeMesh);
    this.bobber.add(bobberMesh);

    // Position bobber slightly above water
    this.bobber.position.copy(position);
    this.bobber.position.y = 0.3;

    this.scene.add(this.bobber);
  }

  /**
   * Update fishing animation
   */
  public update(deltaTime: number): void {
    if (this.state === FishingState.WAITING && this.bobber) {
      // Animate bobber floating
      this.bobberFloatOffset += deltaTime * this.bobberFloatSpeed;
      this.bobber.position.y = 0.3 + Math.sin(this.bobberFloatOffset) * 0.05;

      // Check if fish caught
      const timeElapsed = Date.now() - this.fishingStartTime;
      if (timeElapsed >= this.catchTime) {
        this.catchFish();
      }
    }

    // Animate caught state
    if (this.state === FishingState.CAUGHT && this.bobber) {
      // Pull bobber out of water with splash animation
      this.bobber.position.y += deltaTime * 3;
      this.bobber.rotation.y += deltaTime * 10;

      if (this.bobber.position.y > 2) {
        this.removeBobber();
        this.state = FishingState.IDLE;
      }
    }
  }

  /**
   * Catch a fish
   */
  private catchFish(): void {
    this.state = FishingState.CAUGHT;

    // Bobber splash animation
    if (this.bobber) {
      this.bobber.scale.set(1.3, 1.3, 1.3);
      setTimeout(() => {
        if (this.bobber) {
          this.bobber.scale.set(1, 1, 1);
        }
      }, 200);
    }

    console.log('🎣 Fish on the hook! Reeling in...');
  }

  /**
   * Reel in and get the caught fish
   */
  public reelIn(): FishCatch | null {
    if (this.state === FishingState.CAUGHT) {
      const fish = this.rollFish();
      console.log(`🐟 Caught a ${fish.displayName}!`);

      // Clean up
      this.removeBobber();
      this.state = FishingState.IDLE;
      this.fishingPosition = null;

      return fish;
    } else if (this.state === FishingState.WAITING) {
      // Early reel - cancel fishing
      console.log('🎣 Too early! The fish got away...');
      this.removeBobber();
      this.state = FishingState.IDLE;
      this.fishingPosition = null;
      return null;
    }

    return null;
  }

  /**
   * Roll for random fish based on rarity table
   */
  private rollFish(): FishCatch {
    const roll = Math.random();
    let cumulativeChance = 0;

    for (const fish of this.fishTable) {
      cumulativeChance += fish.rarity;
      if (roll <= cumulativeChance) {
        return fish;
      }
    }

    // Fallback to common fish
    return this.fishTable[0];
  }

  /**
   * Remove bobber from scene
   */
  private removeBobber(): void {
    if (this.bobber) {
      this.scene.remove(this.bobber);

      // Dispose geometries and materials
      this.bobber.traverse((child) => {
        if (child instanceof Mesh) {
          child.geometry.dispose();
          (child.material as MeshToonMaterial).dispose();
        }
      });

      this.bobber = null;
    }
  }

  /**
   * Check if currently fishing
   */
  public isFishing(): boolean {
    return this.state !== FishingState.IDLE;
  }

  /**
   * Get current fishing state
   */
  public getState(): FishingState {
    return this.state;
  }

  /**
   * Cancel fishing
   */
  public cancel(): void {
    if (this.state !== FishingState.IDLE) {
      console.log('🎣 Fishing cancelled');
      this.removeBobber();
      this.state = FishingState.IDLE;
      this.fishingPosition = null;
    }
  }
}
