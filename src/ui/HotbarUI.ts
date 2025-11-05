import { Inventory, ItemType, InventoryItem } from '../systems/Inventory';
import { IconManager } from './IconManager';

/**
 * HotbarUI displays a quick-access bar at the bottom of the screen
 * Allows player to quickly select and use items (6 slots)
 */
export class HotbarUI {
  private container: HTMLDivElement;
  private slots: HTMLDivElement[] = [];
  private selectedSlot: number = 0;
  private inventory: Inventory;
  private hotbarItems: (ItemType | null)[] = [null, null, null, null, null, null];

  private static readonly SLOT_COUNT = 6;
  private static readonly SLOT_SIZE = 50;
  private static readonly SLOT_PADDING = 4;

  constructor(inventory: Inventory) {
    this.inventory = inventory;
    this.container = this.createUI();
    this.setupKeyBindings();
    this.setupMouseWheelBindings();
    this.refresh();
  }

  /**
   * Create the hotbar UI
   */
  private createUI(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'hotbar';
    container.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: ${HotbarUI.SLOT_PADDING}px;
      background: rgba(0, 0, 0, 0.6);
      padding: 8px;
      border-radius: 8px;
      border: 2px solid rgba(139, 105, 20, 0.8);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
      z-index: 1000;
      backdrop-filter: blur(4px);
    `;

    // Create slots
    for (let i = 0; i < HotbarUI.SLOT_COUNT; i++) {
      const slot = this.createSlot(i);
      this.slots.push(slot);
      container.appendChild(slot);
    }

    document.body.appendChild(container);
    return container;
  }

  /**
   * Create a single hotbar slot
   */
  private createSlot(index: number): HTMLDivElement {
    const slot = document.createElement('div');
    slot.className = 'hotbar-slot';
    slot.dataset.index = index.toString();
    slot.style.cssText = `
      width: ${HotbarUI.SLOT_SIZE}px;
      height: ${HotbarUI.SLOT_SIZE}px;
      background: rgba(0, 0, 0, 0.4);
      border: 2px solid rgba(255, 255, 255, 0.2);
      border-radius: 4px;
      position: relative;
      cursor: pointer;
      transition: all 0.15s ease;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    // Add number label
    const label = document.createElement('div');
    label.textContent = (index + 1).toString();
    label.style.cssText = `
      position: absolute;
      top: 2px;
      left: 4px;
      color: rgba(255, 255, 255, 0.6);
      font-size: 10px;
      font-weight: bold;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
      pointer-events: none;
      font-family: monospace;
    `;
    slot.appendChild(label);

    // Click to select
    slot.addEventListener('click', () => {
      this.selectSlot(index);
    });

    // Hover effect
    slot.addEventListener('mouseenter', () => {
      if (index !== this.selectedSlot) {
        slot.style.borderColor = 'rgba(255, 255, 255, 0.5)';
      }
    });

    slot.addEventListener('mouseleave', () => {
      if (index !== this.selectedSlot) {
        slot.style.borderColor = 'rgba(255, 255, 255, 0.2)';
      }
    });

    return slot;
  }

  /**
   * Setup keyboard number key bindings (1-6)
   */
  private setupKeyBindings(): void {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      // Number keys 1-6
      const keyNum = parseInt(e.key);
      if (keyNum >= 1 && keyNum <= HotbarUI.SLOT_COUNT) {
        this.selectSlot(keyNum - 1);
      }
    });
  }

  /**
   * Setup mouse wheel scrolling to change selected slot
   */
  private setupMouseWheelBindings(): void {
    window.addEventListener('wheel', (e: WheelEvent) => {
      // Don't scroll if hovering over UI elements
      const target = e.target as HTMLElement;
      if (target.closest('#inventory, #crafting, #trading')) {
        return;
      }

      // Scroll up = previous slot, scroll down = next slot
      if (e.deltaY < 0) {
        // Scroll up
        this.selectSlot((this.selectedSlot - 1 + HotbarUI.SLOT_COUNT) % HotbarUI.SLOT_COUNT);
      } else if (e.deltaY > 0) {
        // Scroll down
        this.selectSlot((this.selectedSlot + 1) % HotbarUI.SLOT_COUNT);
      }
    }, { passive: true });
  }

  /**
   * Select a hotbar slot
   */
  public selectSlot(index: number): void {
    if (index < 0 || index >= HotbarUI.SLOT_COUNT) return;

    // Update previous slot appearance
    this.slots[this.selectedSlot].style.borderColor = 'rgba(255, 255, 255, 0.2)';
    this.slots[this.selectedSlot].style.boxShadow = 'none';
    this.slots[this.selectedSlot].style.background = 'rgba(0, 0, 0, 0.4)';

    // Update selection
    this.selectedSlot = index;

    // Update new slot appearance
    this.slots[this.selectedSlot].style.borderColor = 'rgba(255, 255, 150, 1)';
    this.slots[this.selectedSlot].style.boxShadow = '0 0 12px rgba(255, 255, 150, 0.6), inset 0 0 8px rgba(255, 255, 150, 0.2)';
    this.slots[this.selectedSlot].style.background = 'rgba(139, 105, 20, 0.3)';
  }

  /**
   * Get the currently selected slot index
   */
  public getSelectedSlot(): number {
    return this.selectedSlot;
  }

  /**
   * Get the item in the currently selected slot
   */
  public getSelectedItem(): ItemType | null {
    return this.hotbarItems[this.selectedSlot];
  }

  /**
   * Set an item in a specific hotbar slot
   */
  public setSlotItem(slotIndex: number, itemType: ItemType | null): void {
    if (slotIndex < 0 || slotIndex >= HotbarUI.SLOT_COUNT) return;
    this.hotbarItems[slotIndex] = itemType;
    this.refresh();
  }

  /**
   * Get the item in a specific slot
   */
  public getSlotItem(slotIndex: number): ItemType | null {
    if (slotIndex < 0 || slotIndex >= HotbarUI.SLOT_COUNT) return null;
    return this.hotbarItems[slotIndex];
  }

  /**
   * Get all hotbar items
   */
  public getHotbarItems(): (ItemType | null)[] {
    return [...this.hotbarItems];
  }

  /**
   * Set all hotbar items at once
   */
  public setHotbarItems(items: (ItemType | null)[]): void {
    this.hotbarItems = [...items];
    while (this.hotbarItems.length < HotbarUI.SLOT_COUNT) {
      this.hotbarItems.push(null);
    }
    this.hotbarItems = this.hotbarItems.slice(0, HotbarUI.SLOT_COUNT);
    this.refresh();
  }

  /**
   * Auto-populate hotbar from inventory
   * Takes the first N items from inventory
   */
  public autoPopulateFromInventory(): void {
    const allItems = this.inventory.getAllItems();
    const newHotbarItems: (ItemType | null)[] = [];

    for (let i = 0; i < HotbarUI.SLOT_COUNT; i++) {
      if (i < allItems.length) {
        newHotbarItems.push(allItems[i].type);
      } else {
        newHotbarItems.push(null);
      }
    }

    this.setHotbarItems(newHotbarItems);
  }

  /**
   * Refresh hotbar display based on current items and inventory
   */
  public refresh(): void {
    this.slots.forEach((slot, index) => {
      // Clear previous content (except the number label)
      const existingContent = slot.querySelector('.slot-content');
      if (existingContent) {
        existingContent.remove();
      }

      const itemType = this.hotbarItems[index];

      if (itemType) {
        // Check if item exists in inventory
        const item = this.inventory.getItem(itemType);

        if (item && item.quantity > 0) {
          // Create item icon with quantity
          const content = IconManager.createIconWithQuantity(
            itemType,
            item.quantity,
            HotbarUI.SLOT_SIZE - 12 // Leave some padding
          );
          content.className = 'slot-content';
          content.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            pointer-events: none;
          `;
          slot.appendChild(content);
        } else {
          // Item not in inventory anymore, clear the slot
          this.hotbarItems[index] = null;
        }
      }
    });
  }

  /**
   * Show the hotbar
   */
  public show(): void {
    this.container.style.display = 'flex';
  }

  /**
   * Hide the hotbar
   */
  public hide(): void {
    this.container.style.display = 'none';
  }

  /**
   * Remove the hotbar from DOM
   */
  public dispose(): void {
    this.container.remove();
  }

  /**
   * Serialize hotbar state to JSON
   */
  public toJSON(): any {
    return {
      selectedSlot: this.selectedSlot,
      hotbarItems: this.hotbarItems,
    };
  }

  /**
   * Load hotbar state from JSON
   */
  public fromJSON(data: any): void {
    if (data.selectedSlot !== undefined) {
      this.selectSlot(data.selectedSlot);
    }
    if (data.hotbarItems) {
      this.setHotbarItems(data.hotbarItems);
    }
  }
}
