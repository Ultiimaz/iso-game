import { ItemType, Inventory } from './Inventory';

/**
 * Recipe ingredient - item type and required quantity
 */
export interface RecipeIngredient {
  type: ItemType;
  quantity: number;
}

/**
 * Crafting recipe definition
 */
export interface CraftingRecipe {
  id: string;
  output: ItemType;
  outputQuantity: number;
  inputs: RecipeIngredient[];
  requiresWorkbench: boolean;
  category: 'tools' | 'materials' | 'furniture' | 'food';
}

/**
 * Crafting system for managing recipes and crafting logic
 */
export class CraftingSystem {
  private recipes: Map<string, CraftingRecipe>;

  constructor() {
    this.recipes = new Map();
    this.initializeRecipes();
  }

  /**
   * Initialize all crafting recipes
   */
  private initializeRecipes(): void {
    // Tools
    this.addRecipe({
      id: 'wooden_axe',
      output: ItemType.WOODEN_AXE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.WOOD, quantity: 3 },
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    this.addRecipe({
      id: 'stone_axe',
      output: ItemType.STONE_AXE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.STONE, quantity: 3 },
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    this.addRecipe({
      id: 'wooden_pickaxe',
      output: ItemType.WOODEN_PICKAXE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.WOOD, quantity: 3 },
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    this.addRecipe({
      id: 'stone_pickaxe',
      output: ItemType.STONE_PICKAXE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.STONE, quantity: 3 },
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    // Hoes
    this.addRecipe({
      id: 'wooden_hoe',
      output: ItemType.WOODEN_HOE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.WOOD, quantity: 2 },
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    this.addRecipe({
      id: 'stone_hoe',
      output: ItemType.STONE_HOE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.STONE, quantity: 2 },
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    this.addRecipe({
      id: 'iron_hoe',
      output: ItemType.IRON_HOE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.GOLD, quantity: 2 }, // Using GOLD as iron proxy
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    this.addRecipe({
      id: 'diamond_hoe',
      output: ItemType.DIAMOND_HOE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.GOLD, quantity: 5 }, // Using GOLD as diamond proxy
        { type: ItemType.PLANK, quantity: 2 },
      ],
      requiresWorkbench: true,
      category: 'tools',
    });

    // Building materials
    this.addRecipe({
      id: 'plank',
      output: ItemType.PLANK,
      outputQuantity: 4,
      inputs: [{ type: ItemType.WOOD, quantity: 1 }],
      requiresWorkbench: true,
      category: 'materials',
    });

    this.addRecipe({
      id: 'stone_brick',
      output: ItemType.STONE_BRICK,
      outputQuantity: 2,
      inputs: [{ type: ItemType.STONE, quantity: 2 }],
      requiresWorkbench: true,
      category: 'materials',
    });

    // Furniture
    this.addRecipe({
      id: 'workbench',
      output: ItemType.WORKBENCH,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.PLANK, quantity: 8 },
        { type: ItemType.WOOD, quantity: 4 },
      ],
      requiresWorkbench: false, // Can craft without workbench
      category: 'furniture',
    });

    this.addRecipe({
      id: 'chair',
      output: ItemType.CHAIR,
      outputQuantity: 1,
      inputs: [{ type: ItemType.PLANK, quantity: 3 }],
      requiresWorkbench: true,
      category: 'furniture',
    });

    this.addRecipe({
      id: 'table',
      output: ItemType.TABLE,
      outputQuantity: 1,
      inputs: [{ type: ItemType.PLANK, quantity: 6 }],
      requiresWorkbench: true,
      category: 'furniture',
    });

    this.addRecipe({
      id: 'bed',
      output: ItemType.BED,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.PLANK, quantity: 4 },
        { type: ItemType.GRASS, quantity: 10 },
      ],
      requiresWorkbench: true,
      category: 'furniture',
    });

    // Food
    this.addRecipe({
      id: 'cooked_meat',
      output: ItemType.COOKED_MEAT,
      outputQuantity: 1,
      inputs: [{ type: ItemType.FOOD, quantity: 1 }],
      requiresWorkbench: false, // Can cook anywhere for now
      category: 'food',
    });

    this.addRecipe({
      id: 'bread',
      output: ItemType.BREAD,
      outputQuantity: 1,
      inputs: [{ type: ItemType.WHEAT, quantity: 3 }],
      requiresWorkbench: false,
      category: 'food',
    });

    this.addRecipe({
      id: 'baked_potato',
      output: ItemType.BAKED_POTATO,
      outputQuantity: 1,
      inputs: [{ type: ItemType.POTATO, quantity: 1 }],
      requiresWorkbench: false,
      category: 'food',
    });

    this.addRecipe({
      id: 'beetroot_soup',
      output: ItemType.BEETROOT_SOUP,
      outputQuantity: 1,
      inputs: [{ type: ItemType.BEETROOT, quantity: 6 }],
      requiresWorkbench: false,
      category: 'food',
    });

    this.addRecipe({
      id: 'pumpkin_pie',
      output: ItemType.PUMPKIN_PIE,
      outputQuantity: 1,
      inputs: [
        { type: ItemType.PUMPKIN, quantity: 1 },
        { type: ItemType.WHEAT, quantity: 1 },
      ],
      requiresWorkbench: false,
      category: 'food',
    });
  }

  /**
   * Add a recipe to the system
   */
  private addRecipe(recipe: CraftingRecipe): void {
    this.recipes.set(recipe.id, recipe);
  }

  /**
   * Get all recipes
   */
  public getAllRecipes(): CraftingRecipe[] {
    return Array.from(this.recipes.values());
  }

  /**
   * Get recipes by category
   */
  public getRecipesByCategory(category: string): CraftingRecipe[] {
    return this.getAllRecipes().filter((r) => r.category === category);
  }

  /**
   * Check if player can craft a recipe
   */
  public canCraft(recipe: CraftingRecipe, inventory: Inventory, atWorkbench: boolean): boolean {
    // Check workbench requirement
    if (recipe.requiresWorkbench && !atWorkbench) {
      return false;
    }

    // Check if player has all required ingredients
    for (const ingredient of recipe.inputs) {
      const playerItem = inventory.getItem(ingredient.type);
      if (!playerItem || playerItem.quantity < ingredient.quantity) {
        return false;
      }
    }

    return true;
  }

  /**
   * Craft an item (consumes ingredients, adds output)
   */
  public craft(recipe: CraftingRecipe, inventory: Inventory, atWorkbench: boolean): boolean {
    if (!this.canCraft(recipe, inventory, atWorkbench)) {
      console.log(`❌ Cannot craft ${recipe.output}`);
      return false;
    }

    // Remove ingredients
    for (const ingredient of recipe.inputs) {
      inventory.removeItem(ingredient.type, ingredient.quantity);
    }

    // Add output
    const success = inventory.addItem(recipe.output, recipe.outputQuantity);

    if (success) {
      console.log(`✅ Crafted ${recipe.outputQuantity}x ${recipe.output}`);
    }

    return success;
  }

  /**
   * Get recipe by ID
   */
  public getRecipe(id: string): CraftingRecipe | undefined {
    return this.recipes.get(id);
  }
}
