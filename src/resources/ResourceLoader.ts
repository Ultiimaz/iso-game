import * as THREE from 'three';

export interface ResourcePackMetadata {
  pack: {
    pack_format: number;
    description: string;
  };
}

/**
 * ResourceLoader handles loading Minecraft resource packs
 * Supports loading textures from the standard Minecraft resource pack structure:
 * assets/minecraft/textures/block/
 */
export class ResourceLoader {
  private textureCache: Map<string, THREE.Texture> = new Map();
  private textureLoader: THREE.TextureLoader;
  private resourcePackPath: string = '';
  private isLoaded: boolean = false;

  constructor() {
    this.textureLoader = new THREE.TextureLoader();
    // Use nearest filter for pixelated Minecraft-style textures
    this.textureLoader.setWithCredentials(false);
  }

  /**
   * Set the path to the resource pack
   * @param path - Path to the resource pack directory (e.g., '/resourcepacks/default/')
   */
  setResourcePack(path: string): void {
    this.resourcePackPath = path.endsWith('/') ? path : path + '/';
    this.textureCache.clear();
    this.isLoaded = false;
  }

  /**
   * Load a block texture from the resource pack
   * @param blockName - Name of the block (e.g., 'grass_block_top', 'stone', 'dirt')
   * @returns Promise that resolves to the loaded texture
   */
  async loadBlockTexture(blockName: string): Promise<THREE.Texture> {
    // Check cache first
    if (this.textureCache.has(blockName)) {
      return this.textureCache.get(blockName)!;
    }

    // Construct the path following Minecraft's structure
    const texturePath = `${this.resourcePackPath}assets/minecraft/textures/block/${blockName}.png`;

    return new Promise((resolve, reject) => {
      this.textureLoader.load(
        texturePath,
        (texture) => {
          // Configure texture for pixelated look
          texture.magFilter = THREE.NearestFilter;
          texture.minFilter = THREE.NearestMipmapLinearFilter;
          texture.generateMipmaps = true;
          texture.colorSpace = THREE.SRGBColorSpace;

          // Cache the texture
          this.textureCache.set(blockName, texture);
          this.isLoaded = true;
          console.log(`✅ Loaded texture: ${blockName}`);
          resolve(texture);
        },
        undefined,
        (error) => {
          console.error(`❌ Failed to load texture: ${blockName} from ${texturePath}`, error);
          reject(error);
        }
      );
    });
  }

  /**
   * Load a block texture synchronously (if already cached)
   * @param blockName - Name of the block
   * @returns The cached texture or null if not loaded
   */
  getBlockTexture(blockName: string): THREE.Texture | null {
    return this.textureCache.get(blockName) || null;
  }

  /**
   * Preload multiple block textures
   * @param blockNames - Array of block names to preload
   * @returns Promise that resolves when all textures are loaded
   */
  async preloadBlockTextures(blockNames: string[]): Promise<void> {
    const promises = blockNames.map(name =>
      this.loadBlockTexture(name).catch(err => {
        console.warn(`Failed to preload texture: ${name}`, err);
        return null;
      })
    );

    await Promise.all(promises);
  }

  /**
   * Load the pack.mcmeta file to get resource pack metadata
   * @returns Promise that resolves to the metadata object
   */
  async loadMetadata(): Promise<ResourcePackMetadata | null> {
    if (!this.resourcePackPath) {
      console.warn('Resource pack path not set');
      return null;
    }

    try {
      const response = await fetch(`${this.resourcePackPath}pack.mcmeta`);
      if (!response.ok) {
        console.warn('Could not load pack.mcmeta');
        return null;
      }
      return await response.json();
    } catch (error) {
      console.warn('Error loading pack.mcmeta:', error);
      return null;
    }
  }

  /**
   * Create a material with a texture from the resource pack
   * @param blockName - Name of the block texture
   * @param materialOptions - Additional material options
   * @returns Promise that resolves to a MeshToonMaterial with the texture applied
   */
  async createBlockMaterial(
    blockName: string,
    materialOptions: Partial<THREE.MeshToonMaterialParameters> = {}
  ): Promise<THREE.MeshToonMaterial> {
    try {
      const texture = await this.loadBlockTexture(blockName);
      return new THREE.MeshToonMaterial({
        map: texture,
        ...materialOptions
      });
    } catch (error) {
      console.warn(`Could not create material for ${blockName}, using fallback color`);
      return new THREE.MeshToonMaterial({
        color: 0x888888,
        ...materialOptions
      });
    }
  }

  /**
   * Clear all cached textures and free memory
   */
  dispose(): void {
    this.textureCache.forEach(texture => {
      texture.dispose();
    });
    this.textureCache.clear();
    this.isLoaded = false;
  }

  /**
   * Check if the resource loader has loaded any textures
   */
  get loaded(): boolean {
    return this.isLoaded;
  }

  /**
   * Get the number of cached textures
   */
  get cacheSize(): number {
    return this.textureCache.size;
  }
}

// Export a singleton instance
export const resourceLoader = new ResourceLoader();
