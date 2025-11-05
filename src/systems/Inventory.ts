/**
 * Inventory system for managing player items
 */

export enum ItemType {
  // Raw resources
  WOOD = 'wood',
  STONE = 'stone',
  GRASS = 'grass',
  WATER = 'water',
  GOLD = 'gold',
  FOOD = 'food',

  // Tools
  WOODEN_AXE = 'wooden_axe',
  STONE_AXE = 'stone_axe',
  WOODEN_PICKAXE = 'wooden_pickaxe',
  STONE_PICKAXE = 'stone_pickaxe',

  // Building materials
  PLANK = 'plank',
  STONE_BRICK = 'stone_brick',

  // Furniture
  WORKBENCH = 'workbench',
  CHAIR = 'chair',
  TABLE = 'table',
  BED = 'bed',

  // Food
  COOKED_MEAT = 'cooked_meat',
  BREAD = 'bread',

  // Fish
  RAW_FISH = 'raw_fish',
  COOKED_FISH = 'cooked_fish',
  TROPICAL_FISH = 'tropical_fish',
  GOLDEN_FISH = 'golden_fish',
}

export interface InventoryItem {
  type: ItemType;
  name: string;
  description: string;
  quantity: number;
  maxStack: number;
}

export class Inventory {
  private items: Map<ItemType, InventoryItem>;
  private maxSlots: number;

  constructor(maxSlots: number = 20) {
    this.items = new Map();
    this.maxSlots = maxSlots;
  }

  /**
   * Add item to inventory
   */
  public addItem(type: ItemType, quantity: number = 1): boolean {
    const existingItem = this.items.get(type);

    if (existingItem) {
      // Add to existing stack
      const newQuantity = existingItem.quantity + quantity;
      if (newQuantity <= existingItem.maxStack) {
        existingItem.quantity = newQuantity;
        return true;
      } else {
        // Would exceed stack size
        const overflow = newQuantity - existingItem.maxStack;
        existingItem.quantity = existingItem.maxStack;
        console.log(`Stack full! ${overflow} ${type} not added.`);
        return false;
      }
    } else {
      // Create new item
      if (this.items.size >= this.maxSlots) {
        console.log('Inventory full!');
        return false;
      }

      const itemData = this.getItemData(type);
      this.items.set(type, {
        type,
        name: itemData.name,
        description: itemData.description,
        quantity,
        maxStack: itemData.maxStack,
      });
      return true;
    }
  }

  /**
   * Remove item from inventory
   */
  public removeItem(type: ItemType, quantity: number = 1): boolean {
    const item = this.items.get(type);
    if (!item) {
      return false;
    }

    if (item.quantity >= quantity) {
      item.quantity -= quantity;
      if (item.quantity === 0) {
        this.items.delete(type);
      }
      return true;
    }

    return false;
  }

  /**
   * Get item from inventory
   */
  public getItem(type: ItemType): InventoryItem | undefined {
    return this.items.get(type);
  }

  /**
   * Get quantity of specific item
   */
  public getQuantity(type: ItemType): number {
    return this.items.get(type)?.quantity ?? 0;
  }

  /**
   * Get all items
   */
  public getAllItems(): InventoryItem[] {
    return Array.from(this.items.values());
  }

  /**
   * Check if has item
   */
  public hasItem(type: ItemType, quantity: number = 1): boolean {
    return this.getQuantity(type) >= quantity;
  }

  /**
   * Clear inventory
   */
  public clear(): void {
    this.items.clear();
  }

  /**
   * Get item metadata
   */
  private getItemData(type: ItemType): {
    name: string;
    description: string;
    maxStack: number;
  } {
    switch (type) {
      case ItemType.WOOD:
        return {
          name: 'Wood',
          description: 'Timber from trees',
          maxStack: 64,
        };
      case ItemType.STONE:
        return {
          name: 'Stone',
          description: 'Solid rock material',
          maxStack: 64,
        };
      case ItemType.GRASS:
        return {
          name: 'Grass',
          description: 'Fresh green grass',
          maxStack: 64,
        };
      case ItemType.WATER:
        return {
          name: 'Water Bucket',
          description: 'A bucket of water',
          maxStack: 16,
        };
      case ItemType.GOLD:
        return {
          name: 'Gold',
          description: 'Valuable gold ore',
          maxStack: 32,
        };
      case ItemType.FOOD:
        return {
          name: 'Food',
          description: 'Sustenance for survival',
          maxStack: 16,
        };

      // Tools
      case ItemType.WOODEN_AXE:
        return {
          name: 'Wooden Axe',
          description: 'Chop trees faster',
          maxStack: 1,
        };
      case ItemType.STONE_AXE:
        return {
          name: 'Stone Axe',
          description: 'Chop trees much faster',
          maxStack: 1,
        };
      case ItemType.WOODEN_PICKAXE:
        return {
          name: 'Wooden Pickaxe',
          description: 'Mine rocks faster',
          maxStack: 1,
        };
      case ItemType.STONE_PICKAXE:
        return {
          name: 'Stone Pickaxe',
          description: 'Mine rocks much faster',
          maxStack: 1,
        };

      // Building materials
      case ItemType.PLANK:
        return {
          name: 'Plank',
          description: 'Processed wood planks',
          maxStack: 64,
        };
      case ItemType.STONE_BRICK:
        return {
          name: 'Stone Brick',
          description: 'Refined stone bricks',
          maxStack: 64,
        };

      // Furniture
      case ItemType.WORKBENCH:
        return {
          name: 'Workbench',
          description: 'Craft advanced items',
          maxStack: 1,
        };
      case ItemType.CHAIR:
        return {
          name: 'Chair',
          description: 'A simple wooden chair',
          maxStack: 16,
        };
      case ItemType.TABLE:
        return {
          name: 'Table',
          description: 'A sturdy wooden table',
          maxStack: 8,
        };
      case ItemType.BED:
        return {
          name: 'Bed',
          description: 'A comfortable bed',
          maxStack: 1,
        };

      // Food
      case ItemType.COOKED_MEAT:
        return {
          name: 'Cooked Meat',
          description: 'Tasty cooked meat',
          maxStack: 16,
        };
      case ItemType.BREAD:
        return {
          name: 'Bread',
          description: 'Fresh baked bread',
          maxStack: 16,
        };

      // Fish
      case ItemType.RAW_FISH:
        return {
          name: 'Raw Fish',
          description: 'Fresh fish from the water',
          maxStack: 64,
        };
      case ItemType.COOKED_FISH:
        return {
          name: 'Cooked Fish',
          description: 'Delicious cooked fish',
          maxStack: 64,
        };
      case ItemType.TROPICAL_FISH:
        return {
          name: 'Tropical Fish',
          description: 'Colorful tropical fish',
          maxStack: 64,
        };
      case ItemType.GOLDEN_FISH:
        return {
          name: 'Golden Fish',
          description: 'Rare and valuable golden fish!',
          maxStack: 16,
        };

      default:
        return {
          name: 'Unknown',
          description: 'Unknown item',
          maxStack: 1,
        };
    }
  }

  /**
   * Serialize inventory to JSON
   */
  public toJSON(): any {
    return {
      maxSlots: this.maxSlots,
      items: Array.from(this.items.entries()).map(([type, item]) => ({
        type,
        quantity: item.quantity,
      })),
    };
  }

  /**
   * Load inventory from JSON
   */
  public fromJSON(data: any): void {
    this.clear();
    this.maxSlots = data.maxSlots;

    for (const itemData of data.items) {
      this.addItem(itemData.type, itemData.quantity);
    }
  }
}
