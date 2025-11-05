import {
  Group,
  Mesh,
  SphereGeometry,
  CapsuleGeometry,
  BoxGeometry,
  MeshToonMaterial,
} from 'three';
import { Colors } from '../config/colors';
import { createMediumToonGradient } from '../rendering/ToonShading';

/**
 * NPC Villager that can trade with player
 */
export class Villager {
  private group: Group;
  private gridX: number;
  private gridZ: number;
  private name: string;
  private idleTime: number = 0;

  constructor(x: number, z: number, tileHeight: number, name: string = 'Trader') {
    this.group = new Group();
    this.gridX = x;
    this.gridZ = z;
    this.name = name;

    // Store grid position in userData for raycasting
    this.group.userData = {
      isVillager: true,
      gridX: x,
      gridZ: z,
      name: name,
    };

    // Create villager appearance (similar to player but different colors)
    this.createVillager();

    // Position on tile
    this.group.position.set(x, tileHeight + 0.75, z);

    // Enable shadows
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  /**
   * Create villager mesh (simple character)
   */
  private createVillager(): void {
    // Head
    const headGeometry = new SphereGeometry(0.15, 8, 8);
    const headMaterial = new MeshToonMaterial({
      color: Colors.character.skin.peachy,
      gradientMap: createMediumToonGradient(),
    });
    const head = new Mesh(headGeometry, headMaterial);
    head.position.y = 0.45;
    this.group.add(head);

    // Body
    const bodyGeometry = new CapsuleGeometry(0.12, 0.3, 6, 8);
    const bodyMaterial = new MeshToonMaterial({
      color: 0x8b4513, // Brown clothing (different from player)
      gradientMap: createMediumToonGradient(),
    });
    const body = new Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.15;
    this.group.add(body);

    // Arms
    const armGeometry = new BoxGeometry(0.08, 0.25, 0.08);
    const armMaterial = new MeshToonMaterial({
      color: 0x8b4513,
      gradientMap: createMediumToonGradient(),
    });

    const leftArm = new Mesh(armGeometry, armMaterial);
    leftArm.position.set(-0.18, 0.2, 0);
    this.group.add(leftArm);

    const rightArm = new Mesh(armGeometry, armMaterial);
    rightArm.position.set(0.18, 0.2, 0);
    this.group.add(rightArm);

    // Legs
    const legGeometry = new BoxGeometry(0.08, 0.25, 0.08);
    const legMaterial = new MeshToonMaterial({
      color: 0x654321, // Dark brown pants
      gradientMap: createMediumToonGradient(),
    });

    const leftLeg = new Mesh(legGeometry, legMaterial);
    leftLeg.position.set(-0.08, -0.125, 0);
    this.group.add(leftLeg);

    const rightLeg = new Mesh(legGeometry, legMaterial);
    rightLeg.position.set(0.08, -0.125, 0);
    this.group.add(rightLeg);

    // Hat (to differentiate from player)
    const hatGeometry = new BoxGeometry(0.2, 0.05, 0.2);
    const hatMaterial = new MeshToonMaterial({
      color: 0x4a4a4a, // Dark gray
      gradientMap: createMediumToonGradient(),
    });
    const hat = new Mesh(hatGeometry, hatMaterial);
    hat.position.y = 0.58;
    this.group.add(hat);
  }

  /**
   * Update villager (idle animation)
   */
  public update(deltaTime: number): void {
    this.idleTime += deltaTime;

    // Gentle bobbing animation
    const baseY = this.group.position.y;
    this.group.position.y = Math.floor(baseY) + Math.sin(this.idleTime) * 0.02;
  }

  /**
   * Get villager group
   */
  public getGroup(): Group {
    return this.group;
  }

  /**
   * Get grid position
   */
  public getGridPosition(): { x: number; z: number } {
    return { x: this.gridX, z: this.gridZ };
  }

  /**
   * Get villager name
   */
  public getName(): string {
    return this.name;
  }

  /**
   * Cleanup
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
