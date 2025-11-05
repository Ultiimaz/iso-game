import {
  Mesh,
  PlaneGeometry,
  MeshToonMaterial,
  Group,
  DoubleSide,
} from 'three';
import { CropType, PlantedCrop } from '../systems/CropSystem';
import { resourceLoader } from '../resources/ResourceLoader';
import { createMediumToonGradient } from '../rendering/ToonShading';
import { GridPosition } from '../types';

/**
 * CropObject represents a crop visually in the 3D world
 * Uses billboard-style planes with crop growth textures
 */
export class CropObject {
  private group: Group;
  private mesh: Mesh;
  private cropData: PlantedCrop;
  private currentStage: number = 0;

  private static readonly CROP_HEIGHT = 0.8; // Height of crop above ground
  private static readonly CROP_SIZE = 0.6; // Size of crop plane

  constructor(cropData: PlantedCrop) {
    this.cropData = cropData;
    this.currentStage = cropData.currentStage;

    this.group = new Group();
    this.mesh = this.createCropMesh();
    this.group.add(this.mesh);

    this.positionCrop();
  }

  /**
   * Create the crop mesh with appropriate texture for current stage
   */
  private createCropMesh(): Mesh {
    // Use a plane geometry (billboard style)
    const geometry = new PlaneGeometry(CropObject.CROP_SIZE, CropObject.CROP_HEIGHT);

    // Get texture for current crop stage
    const texture = this.getCropTexture();

    // Create toon-shaded material
    const material = new MeshToonMaterial({
      map: texture,
      gradientMap: createMediumToonGradient(),
      transparent: true,
      alphaTest: 0.5, // Discard fully transparent pixels
      side: DoubleSide, // Render both sides
    });

    const mesh = new Mesh(geometry, material);

    // Enable shadows
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }

  /**
   * Get the texture name for the current crop and stage
   */
  private getCropTextureName(): string {
    const stage = this.currentStage;

    switch (this.cropData.cropType) {
      case CropType.WHEAT:
        return `wheat_stage${Math.min(stage, 7)}`;
      case CropType.CARROT:
        return `carrots_stage${Math.min(stage, 3)}`;
      case CropType.POTATO:
        return `potatoes_stage${Math.min(stage, 3)}`;
      case CropType.BEETROOT:
        return `beetroots_stage${Math.min(stage, 3)}`;
      case CropType.PUMPKIN:
        return stage >= 7 ? 'pumpkin_side' : `pumpkin_stem`;
      case CropType.MELON:
        return stage >= 7 ? 'melon_side' : `melon_stem`;
      case CropType.SWEET_BERRIES:
        return `sweet_berry_bush_stage${Math.min(stage, 3)}`;
      default:
        return 'wheat_stage0';
    }
  }

  /**
   * Get texture for current crop stage
   */
  private getCropTexture(): any {
    const textureName = this.getCropTextureName();
    const texture = resourceLoader.getBlockTexture(textureName);

    if (!texture) {
      console.warn(`No texture found for crop ${this.cropData.cropType} stage ${this.currentStage}: ${textureName}`);
    }

    return texture;
  }

  /**
   * Position the crop in 3D space
   */
  private positionCrop(): void {
    // Position at grid location, raised slightly above ground
    this.group.position.set(
      this.cropData.position.x,
      0.4, // Just above the tile surface
      this.cropData.position.z
    );
  }

  /**
   * Update crop visual to match current growth stage
   */
  public updateStage(newStage: number): void {
    if (newStage === this.currentStage) return;

    this.currentStage = newStage;
    this.cropData.currentStage = newStage;

    // Update texture
    const newTexture = this.getCropTexture();
    const material = this.mesh.material as MeshToonMaterial;
    material.map = newTexture;
    material.needsUpdate = true;

    console.log(`🌱 Updated crop at (${this.cropData.position.x}, ${this.cropData.position.z}) to stage ${newStage}`);
  }

  /**
   * Get the mesh group for adding to scene
   */
  public getMesh(): Group {
    return this.group;
  }

  /**
   * Get crop data
   */
  public getCropData(): PlantedCrop {
    return this.cropData;
  }

  /**
   * Get grid position
   */
  public getPosition(): GridPosition {
    return this.cropData.position;
  }

  /**
   * Get crop type
   */
  public getCropType(): CropType {
    return this.cropData.cropType;
  }

  /**
   * Get current growth stage
   */
  public getCurrentStage(): number {
    return this.currentStage;
  }

  /**
   * Highlight crop (for hover/selection)
   */
  public highlight(enabled: boolean): void {
    const material = this.mesh.material as MeshToonMaterial;
    if (enabled) {
      material.emissive.setHex(0x44ff44);
      material.emissiveIntensity = 0.3;
    } else {
      material.emissive.setHex(0x000000);
      material.emissiveIntensity = 0;
    }
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.mesh.geometry.dispose();
    const material = this.mesh.material as MeshToonMaterial;
    material.dispose();
  }
}
