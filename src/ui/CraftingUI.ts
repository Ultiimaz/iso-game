import { CraftingSystem, CraftingRecipe } from '../systems/CraftingSystem';
import { Inventory, ItemType } from '../systems/Inventory';
import { IconManager } from './IconManager';

/**
 * UI overlay for the crafting system
 */
export class CraftingUI {
  private container: HTMLDivElement;
  private craftingSystem: CraftingSystem;
  private inventory: Inventory;
  private isVisible: boolean = false;
  private atWorkbench: boolean = false;
  private onCraftCallback?: () => void;

  constructor(craftingSystem: CraftingSystem, inventory: Inventory) {
    this.craftingSystem = craftingSystem;
    this.inventory = inventory;
    this.container = this.createUI();
    document.body.appendChild(this.container);
  }

  /**
   * Create the UI overlay
   */
  private createUI(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'crafting-ui';
    container.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 600px;
      max-height: 80vh;
      background: rgba(40, 30, 20, 0.95);
      border: 4px solid #8b6914;
      border-radius: 8px;
      padding: 20px;
      display: none;
      flex-direction: column;
      z-index: 1000;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
    `;

    // Title
    const title = document.createElement('h2');
    title.textContent = 'Crafting';
    title.style.cssText = `
      color: #f4e4c1;
      margin: 0 0 15px 0;
      text-align: center;
      font-size: 28px;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    `;
    container.appendChild(title);

    // Category tabs
    const tabs = document.createElement('div');
    tabs.style.cssText = `
      display: flex;
      gap: 5px;
      margin-bottom: 15px;
      border-bottom: 2px solid #8b6914;
      padding-bottom: 10px;
    `;

    const categories = ['tools', 'materials', 'furniture', 'food'];
    categories.forEach((category) => {
      const tab = document.createElement('button');
      tab.textContent = category.charAt(0).toUpperCase() + category.slice(1);
      tab.dataset.category = category;
      tab.style.cssText = `
        flex: 1;
        padding: 8px;
        background: rgba(139, 105, 20, 0.5);
        border: 2px solid #8b6914;
        color: #f4e4c1;
        cursor: pointer;
        font-size: 14px;
        border-radius: 4px;
        transition: all 0.2s;
      `;
      tab.onmouseenter = () => {
        tab.style.background = 'rgba(139, 105, 20, 0.8)';
      };
      tab.onmouseleave = () => {
        tab.style.background = tab.classList.contains('active')
          ? 'rgba(139, 105, 20, 0.9)'
          : 'rgba(139, 105, 20, 0.5)';
      };
      tab.onclick = () => {
        tabs.querySelectorAll('button').forEach((b) => {
          b.classList.remove('active');
          (b as HTMLElement).style.background = 'rgba(139, 105, 20, 0.5)';
        });
        tab.classList.add('active');
        tab.style.background = 'rgba(139, 105, 20, 0.9)';
        this.showCategory(category);
      };
      tabs.appendChild(tab);
    });
    container.appendChild(tabs);

    // Recipe list container
    const recipeList = document.createElement('div');
    recipeList.id = 'recipe-list';
    recipeList.style.cssText = `
      flex: 1;
      overflow-y: auto;
      max-height: 400px;
      margin-bottom: 15px;
    `;
    container.appendChild(recipeList);

    // Close button
    const closeButton = document.createElement('button');
    closeButton.textContent = 'Close (ESC)';
    closeButton.style.cssText = `
      padding: 10px 20px;
      background: #8b1914;
      border: 2px solid #6b1410;
      color: #f4e4c1;
      cursor: pointer;
      font-size: 16px;
      border-radius: 4px;
      transition: all 0.2s;
      align-self: center;
    `;
    closeButton.onmouseenter = () => {
      closeButton.style.background = '#ab1914';
    };
    closeButton.onmouseleave = () => {
      closeButton.style.background = '#8b1914';
    };
    closeButton.onclick = () => {
      this.hide();
    };
    container.appendChild(closeButton);

    // Default to tools tab
    (tabs.querySelector('[data-category="tools"]') as HTMLElement)?.click();

    return container;
  }

  /**
   * Show recipes for a specific category
   */
  private showCategory(category: string): void {
    const recipeList = this.container.querySelector('#recipe-list') as HTMLDivElement;
    if (!recipeList) return;

    recipeList.innerHTML = '';

    const recipes = this.craftingSystem.getRecipesByCategory(category);

    if (recipes.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'No recipes in this category';
      empty.style.cssText = 'color: #999; text-align: center; padding: 20px;';
      recipeList.appendChild(empty);
      return;
    }

    recipes.forEach((recipe) => {
      const recipeCard = this.createRecipeCard(recipe);
      recipeList.appendChild(recipeCard);
    });
  }

  /**
   * Create a recipe card element
   */
  private createRecipeCard(recipe: CraftingRecipe): HTMLDivElement {
    const card = document.createElement('div');
    const canCraft = this.craftingSystem.canCraft(recipe, this.inventory, this.atWorkbench);

    card.style.cssText = `
      background: rgba(60, 50, 40, 0.8);
      border: 2px solid ${canCraft ? '#4a7c4a' : '#555'};
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: all 0.2s;
      opacity: ${canCraft ? '1' : '0.6'};
    `;

    if (canCraft) {
      card.style.cursor = 'pointer';
      card.onmouseenter = () => {
        card.style.background = 'rgba(70, 60, 50, 0.9)';
        card.style.borderColor = '#5a9c5a';
      };
      card.onmouseleave = () => {
        card.style.background = 'rgba(60, 50, 40, 0.8)';
        card.style.borderColor = '#4a7c4a';
      };
      card.onclick = () => {
        this.craftItem(recipe);
      };
    }

    // Left side: output info with icon
    const leftSide = document.createElement('div');
    leftSide.style.cssText = 'flex: 1; display: flex; gap: 12px; align-items: flex-start;';

    // Output icon
    const outputIconContainer = document.createElement('div');
    outputIconContainer.style.cssText = 'flex-shrink: 0;';
    const outputIcon = IconManager.createIconWithQuantity(recipe.output, recipe.outputQuantity, 48);
    outputIconContainer.appendChild(outputIcon);
    leftSide.appendChild(outputIconContainer);

    // Output info
    const outputInfo = document.createElement('div');
    outputInfo.style.cssText = 'flex: 1;';

    // Output name
    const outputName = document.createElement('div');
    outputName.textContent = `${this.getItemName(recipe.output)} ${recipe.outputQuantity > 1 ? `x${recipe.outputQuantity}` : ''}`;
    outputName.style.cssText = 'color: #f4e4c1; font-weight: bold; font-size: 16px; margin-bottom: 4px;';
    outputInfo.appendChild(outputName);

    // Output description
    const outputDesc = document.createElement('div');
    outputDesc.textContent = this.getItemDescription(recipe.output);
    outputDesc.style.cssText = 'color: #ccc; font-size: 12px; margin-bottom: 8px;';
    outputInfo.appendChild(outputDesc);

    // Ingredients with icons
    const ingredientsContainer = document.createElement('div');
    ingredientsContainer.style.cssText = 'display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px;';

    recipe.inputs.forEach((ingredient) => {
      const hasEnough = this.inventory.hasItem(ingredient.type, ingredient.quantity);
      const current = this.inventory.getQuantity(ingredient.type);

      const ingredientDiv = document.createElement('div');
      ingredientDiv.style.cssText = `
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        background: rgba(0, 0, 0, 0.3);
        border-radius: 4px;
        border: 1px solid ${hasEnough ? '#4a7c4a' : '#8b1914'};
      `;

      const ingredientIcon = IconManager.createIcon(ingredient.type, 20);
      ingredientDiv.appendChild(ingredientIcon);

      const ingredientText = document.createElement('span');
      ingredientText.textContent = `${current}/${ingredient.quantity}`;
      ingredientText.style.cssText = `
        color: ${hasEnough ? '#7cfc00' : '#ff6b6b'};
        font-size: 12px;
        font-weight: bold;
      `;
      ingredientDiv.appendChild(ingredientText);

      ingredientsContainer.appendChild(ingredientDiv);
    });

    outputInfo.appendChild(ingredientsContainer);

    // Workbench requirement
    if (recipe.requiresWorkbench) {
      const workbenchReq = document.createElement('div');
      workbenchReq.textContent = '⚒️ Requires Workbench';
      workbenchReq.style.cssText = 'color: #ff9; font-size: 11px; margin-top: 4px;';
      outputInfo.appendChild(workbenchReq);
    }

    leftSide.appendChild(outputInfo);
    card.appendChild(leftSide);

    // Right side: craft button or requirement warning
    const rightSide = document.createElement('div');
    rightSide.style.cssText = 'margin-left: 10px;';

    if (recipe.requiresWorkbench && !this.atWorkbench) {
      const warning = document.createElement('div');
      warning.textContent = 'Need Workbench';
      warning.style.cssText = `
        color: #ff6b6b;
        font-size: 12px;
        text-align: center;
      `;
      rightSide.appendChild(warning);
    } else if (canCraft) {
      const craftBtn = document.createElement('button');
      craftBtn.textContent = 'Craft';
      craftBtn.style.cssText = `
        padding: 8px 16px;
        background: #4a7c4a;
        border: 2px solid #3a6c3a;
        color: white;
        cursor: pointer;
        border-radius: 4px;
        font-size: 14px;
        font-weight: bold;
      `;
      craftBtn.onmouseenter = () => {
        craftBtn.style.background = '#5a9c5a';
      };
      craftBtn.onmouseleave = () => {
        craftBtn.style.background = '#4a7c4a';
      };
      rightSide.appendChild(craftBtn);
    } else {
      const cantCraft = document.createElement('div');
      cantCraft.textContent = 'Missing Items';
      cantCraft.style.cssText = `
        color: #999;
        font-size: 12px;
        text-align: center;
      `;
      rightSide.appendChild(cantCraft);
    }

    card.appendChild(rightSide);

    return card;
  }

  /**
   * Get ingredients text for display
   */
  private getIngredientsText(recipe: CraftingRecipe): string {
    return recipe.inputs
      .map((ingredient) => {
        const hasEnough = this.inventory.hasItem(ingredient.type, ingredient.quantity);
        const color = hasEnough ? '#7cfc00' : '#ff6b6b';
        const current = this.inventory.getQuantity(ingredient.type);
        return `<span style="color: ${color}">${this.getItemName(ingredient.type)} (${current}/${ingredient.quantity})</span>`;
      })
      .join(', ');
  }

  /**
   * Get item name from ItemType
   */
  private getItemName(type: ItemType): string {
    const item = this.inventory.getItem(type);
    if (item) return item.name;

    // Fallback - get from temporary inventory
    const tempInv = new Inventory();
    tempInv.addItem(type, 1);
    const tempItem = tempInv.getItem(type);
    return tempItem?.name || 'Unknown';
  }

  /**
   * Get item description from ItemType
   */
  private getItemDescription(type: ItemType): string {
    const item = this.inventory.getItem(type);
    if (item) return item.description;

    // Fallback
    const tempInv = new Inventory();
    tempInv.addItem(type, 1);
    const tempItem = tempInv.getItem(type);
    return tempItem?.description || '';
  }

  /**
   * Craft an item
   */
  private craftItem(recipe: CraftingRecipe): void {
    const success = this.craftingSystem.craft(recipe, this.inventory, this.atWorkbench);

    if (success) {
      // Refresh the current category to update available recipes
      const activeTab = this.container.querySelector('.active') as HTMLElement;
      if (activeTab && activeTab.dataset.category) {
        this.showCategory(activeTab.dataset.category);
      }

      // Notify game that inventory changed
      if (this.onCraftCallback) {
        this.onCraftCallback();
      }
    }
  }

  /**
   * Show the crafting UI
   */
  public show(atWorkbench: boolean = false): void {
    this.atWorkbench = atWorkbench;
    this.isVisible = true;
    this.container.style.display = 'flex';

    // Refresh the current category
    const activeTab = this.container.querySelector('.active') as HTMLElement;
    if (activeTab && activeTab.dataset.category) {
      this.showCategory(activeTab.dataset.category);
    }

    console.log(`📦 Crafting UI opened (at workbench: ${atWorkbench})`);
  }

  /**
   * Hide the crafting UI
   */
  public hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    console.log('📦 Crafting UI closed');
  }

  /**
   * Toggle visibility
   */
  public toggle(atWorkbench: boolean = false): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show(atWorkbench);
    }
  }

  /**
   * Check if UI is visible
   */
  public getIsVisible(): boolean {
    return this.isVisible;
  }

  /**
   * Set callback for when item is crafted
   */
  public setOnCraftCallback(callback: () => void): void {
    this.onCraftCallback = callback;
  }

  /**
   * Cleanup
   */
  public dispose(): void {
    this.container.remove();
  }
}
