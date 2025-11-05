import { ItemType } from '../systems/Inventory';

/**
 * IconManager handles loading and caching Minecraft textures for UI display
 * Maps ItemType to texture paths and generates DOM image elements
 */
export class IconManager {
  private static textureCache: Map<ItemType, HTMLImageElement> = new Map();
  private static basePath = '/resourcepacks/default/assets/minecraft/textures/';

  /**
   * Get the texture path for an item type
   */
  private static getTexturePath(itemType: ItemType): string {
    const paths: Record<ItemType, string> = {
      // Raw resources
      [ItemType.WOOD]: 'block/oak_log.png',
      [ItemType.STONE]: 'block/stone.png',
      [ItemType.GRASS]: 'block/grass.png',
      [ItemType.WATER]: 'item/water_bucket.png',
      [ItemType.GOLD]: 'item/gold_ingot.png',
      [ItemType.FOOD]: 'item/bread.png', // Default food icon

      // Tools - Axes
      [ItemType.WOODEN_AXE]: 'item/wooden_axe.png',
      [ItemType.STONE_AXE]: 'item/stone_axe.png',

      // Tools - Pickaxes
      [ItemType.WOODEN_PICKAXE]: 'item/wooden_pickaxe.png',
      [ItemType.STONE_PICKAXE]: 'item/stone_pickaxe.png',

      // Tools - Hoes
      [ItemType.WOODEN_HOE]: 'item/wooden_hoe.png',
      [ItemType.STONE_HOE]: 'item/stone_hoe.png',
      [ItemType.IRON_HOE]: 'item/iron_hoe.png',
      [ItemType.DIAMOND_HOE]: 'item/diamond_hoe.png',

      // Building materials
      [ItemType.PLANK]: 'block/oak_planks.png',
      [ItemType.STONE_BRICK]: 'block/stone_bricks.png',

      // Furniture (using closest Minecraft textures)
      [ItemType.WORKBENCH]: 'block/crafting_table_front.png',
      [ItemType.CHAIR]: 'block/oak_planks.png', // No chair texture, use planks
      [ItemType.TABLE]: 'block/oak_planks.png', // No table texture, use planks
      [ItemType.BED]: 'item/red_bed.png',

      // Seeds
      [ItemType.WHEAT_SEEDS]: 'item/wheat_seeds.png',
      [ItemType.CARROT]: 'item/carrot.png',
      [ItemType.POTATO]: 'item/potato.png',
      [ItemType.BEETROOT_SEEDS]: 'item/beetroot_seeds.png',
      [ItemType.PUMPKIN_SEEDS]: 'item/pumpkin_seeds.png',
      [ItemType.MELON_SEEDS]: 'item/melon_seeds.png',

      // Crops
      [ItemType.WHEAT]: 'item/wheat.png',
      [ItemType.BEETROOT]: 'item/beetroot.png',
      [ItemType.PUMPKIN]: 'block/pumpkin_top.png',
      [ItemType.MELON]: 'block/melon_top.png',
      [ItemType.MELON_SLICE]: 'item/melon_slice.png',
      [ItemType.SWEET_BERRIES]: 'item/sweet_berries.png',

      // Food - Basic
      [ItemType.COOKED_MEAT]: 'item/cooked_beef.png',
      [ItemType.BREAD]: 'item/bread.png',
      [ItemType.BAKED_POTATO]: 'item/baked_potato.png',
      [ItemType.BEETROOT_SOUP]: 'item/beetroot_soup.png',
      [ItemType.PUMPKIN_PIE]: 'item/pumpkin_pie.png',

      // Fish
      [ItemType.RAW_FISH]: 'item/cod.png',
      [ItemType.COOKED_FISH]: 'item/cooked_cod.png',
      [ItemType.TROPICAL_FISH]: 'item/tropical_fish.png',
      [ItemType.GOLDEN_FISH]: 'item/golden_carrot.png', // Using golden_carrot as proxy

      // Utility
      [ItemType.BONE_MEAL]: 'item/bone_meal.png',
    };

    return paths[itemType] || 'block/dirt.png'; // Default fallback
  }

  /**
   * Create an icon element for an item type
   * @param itemType The type of item to create an icon for
   * @param size Size in pixels (default 32)
   * @returns HTMLImageElement with the item texture
   */
  public static createIcon(itemType: ItemType, size: number = 32): HTMLImageElement {
    // Check cache first
    let img = this.textureCache.get(itemType);

    if (!img) {
      // Create new image element
      img = document.createElement('img');
      const texturePath = this.getTexturePath(itemType);
      img.src = this.basePath + texturePath;
      img.alt = itemType;

      // Handle loading errors
      img.onerror = () => {
        console.warn(`Failed to load texture for ${itemType}: ${img!.src}`);
        // Set to a fallback dirt texture
        img!.src = this.basePath + 'block/dirt.png';
      };

      // Cache it
      this.textureCache.set(itemType, img);
    }

    // Clone the image so we can style it independently
    const clone = img.cloneNode(true) as HTMLImageElement;
    clone.style.width = `${size}px`;
    clone.style.height = `${size}px`;
    clone.style.imageRendering = 'pixelated'; // Keep pixelated look for Minecraft textures
    clone.style.objectFit = 'contain';

    return clone;
  }

  /**
   * Create an empty slot placeholder
   * @param size Size in pixels (default 32)
   * @returns HTMLDivElement representing an empty slot
   */
  public static createEmptySlot(size: number = 32): HTMLDivElement {
    const div = document.createElement('div');
    div.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      background: rgba(0, 0, 0, 0.4);
      border: 2px solid rgba(255, 255, 255, 0.1);
      box-sizing: border-box;
      border-radius: 2px;
    `;
    return div;
  }

  /**
   * Create an icon with quantity overlay
   * @param itemType The type of item
   * @param quantity The quantity to display
   * @param size Size in pixels (default 32)
   * @returns HTMLDivElement containing icon and quantity label
   */
  public static createIconWithQuantity(
    itemType: ItemType,
    quantity: number,
    size: number = 32
  ): HTMLDivElement {
    const container = document.createElement('div');
    container.style.cssText = `
      position: relative;
      width: ${size}px;
      height: ${size}px;
      display: inline-block;
    `;

    // Add icon
    const icon = this.createIcon(itemType, size);
    container.appendChild(icon);

    // Add quantity label if more than 1
    if (quantity > 1) {
      const label = document.createElement('div');
      label.textContent = quantity.toString();
      label.style.cssText = `
        position: absolute;
        bottom: 2px;
        right: 2px;
        color: white;
        font-size: ${Math.max(10, size / 4)}px;
        font-weight: bold;
        text-shadow: 2px 2px 0px #000;
        pointer-events: none;
        line-height: 1;
        font-family: 'Minecraft', monospace, sans-serif;
      `;
      container.appendChild(label);
    }

    return container;
  }

  /**
   * Get texture URL for an item (for use in CSS backgrounds, etc.)
   */
  public static getTextureURL(itemType: ItemType): string {
    return this.basePath + this.getTexturePath(itemType);
  }

  /**
   * Preload textures for better performance
   * @param itemTypes Array of item types to preload
   */
  public static preloadTextures(itemTypes: ItemType[]): Promise<void[]> {
    const promises = itemTypes.map((itemType) => {
      return new Promise<void>((resolve, reject) => {
        if (this.textureCache.has(itemType)) {
          resolve();
          return;
        }

        const img = document.createElement('img');
        const texturePath = this.getTexturePath(itemType);
        img.src = this.basePath + texturePath;

        img.onload = () => {
          this.textureCache.set(itemType, img);
          resolve();
        };

        img.onerror = () => {
          console.warn(`Failed to preload texture for ${itemType}`);
          // Still resolve to not block other textures
          resolve();
        };
      });
    });

    return Promise.all(promises);
  }

  /**
   * Clear texture cache (useful for hot-reloading)
   */
  public static clearCache(): void {
    this.textureCache.clear();
  }
}
