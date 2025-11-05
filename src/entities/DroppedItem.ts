import {
  Group,
  Mesh,
  CylinderGeometry,
  BoxGeometry,
  SphereGeometry,
  MeshToonMaterial,
} from 'three';
import { ItemType } from '../systems/Inventory';
import { Colors } from '../config/colors';
import { createMediumToonGradient } from '../rendering/ToonShading';

/**
 * Dropped item on the ground that can be picked up
 */
export class DroppedItem {
  private group: Group;
  private itemType: ItemType;
  private bobTime: number = 0;

  constructor(itemType: ItemType, x: number, z: number, tileHeight: number) {
    this.group = new Group();
    this.itemType = itemType;

    // Create visual representation
    this.createItemVisual(itemType);

    // Position on tile
    this.group.position.set(x, tileHeight + 0.5, z);

    // Enable shadows
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  /**
   * Create visual mesh based on item type
   */
  private createItemVisual(itemType: ItemType): void {
    switch (itemType) {
      case ItemType.WOOD:
        this.createLog();
        break;
      case ItemType.STONE:
        this.createStone();
        break;
      default:
        this.createGenericItem();
        break;
    }
  }

  /**
   * Create a log visual
   */
  private createLog(): void {
    // Horizontal log
    const geometry = new CylinderGeometry(0.08, 0.08, 0.3, 6);
    const material = new MeshToonMaterial({
      color: Colors.wood.rich,
      gradientMap: createMediumToonGradient(),
    });
    const log = new Mesh(geometry, material);
    log.rotation.z = Math.PI / 2; // Make it horizontal
    this.group.add(log);

    // Wood rings on ends
    const endGeometry = new CylinderGeometry(0.08, 0.08, 0.02, 6);
    const endMaterial = new MeshToonMaterial({
      color: Colors.wood.honey,
      gradientMap: createMediumToonGradient(),
    });
    const end1 = new Mesh(endGeometry, endMaterial);
    end1.rotation.z = Math.PI / 2;
    end1.position.x = 0.15;
    this.group.add(end1);

    const end2 = new Mesh(endGeometry, endMaterial);
    end2.rotation.z = Math.PI / 2;
    end2.position.x = -0.15;
    this.group.add(end2);
  }

  /**
   * Create a stone visual (cluster of small rocks)
   */
  private createStone(): void {
    // Main stone
    const mainGeometry = new SphereGeometry(0.12, 6, 5);
    const mainMaterial = new MeshToonMaterial({
      color: 0x8b9cb3, // Light blue-grey
      gradientMap: createMediumToonGradient(),
    });
    const mainStone = new Mesh(mainGeometry, mainMaterial);
    mainStone.scale.set(1, 0.7, 1);
    this.group.add(mainStone);

    // Small stone 1
    const smallGeometry = new SphereGeometry(0.07, 5, 4);
    const smallMaterial = new MeshToonMaterial({
      color: 0x6b7c93, // Darker shade
      gradientMap: createMediumToonGradient(),
    });
    const small1 = new Mesh(smallGeometry, smallMaterial);
    small1.position.set(0.1, 0, 0.08);
    small1.scale.set(0.8, 0.6, 0.8);
    this.group.add(small1);

    // Small stone 2
    const small2 = new Mesh(smallGeometry, smallMaterial);
    small2.position.set(-0.08, 0.02, -0.05);
    small2.scale.set(0.6, 0.5, 0.6);
    this.group.add(small2);
  }

  /**
   * Create generic item visual
   */
  private createGenericItem(): void {
    const geometry = new BoxGeometry(0.12, 0.12, 0.12);
    const material = new MeshToonMaterial({
      color: 0xffd700,
      gradientMap: createMediumToonGradient(),
    });
    const item = new Mesh(geometry, material);
    this.group.add(item);
  }

  /**
   * Update animation (bobbing)
   */
  public update(deltaTime: number): void {
    this.bobTime += deltaTime * 2;

    // Bob up and down
    const originalY = this.group.position.y;
    const baseY = Math.floor(originalY * 2) / 2; // Round to nearest 0.5
    this.group.position.y = baseY + Math.sin(this.bobTime) * 0.05;

    // Rotate slowly
    this.group.rotation.y += deltaTime * 0.5;
  }

  /**
   * Get item type
   */
  public getItemType(): ItemType {
    return this.itemType;
  }

  /**
   * Get group for adding to scene
   */
  public getGroup(): Group {
    return this.group;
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
