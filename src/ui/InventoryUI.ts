import { Inventory, ItemType, InventoryItem } from '../systems/Inventory';
import { IconManager } from './IconManager';
import { HotbarUI } from './HotbarUI';

/**
 * InventoryUI provides a visual grid-based inventory interface
 * Supports drag-and-drop, shift-clicking, and hotbar integration
 */
export class InventoryUI {
  private container: HTMLDivElement;
  private gridContainer: HTMLDivElement;
  private slots: HTMLDivElement[] = [];
  private inventory: Inventory;
  private hotbarUI: HotbarUI | null = null;
  private isVisible: boolean = false;

  // Drag state
  private draggedItem: ItemType | null = null;
  private draggedFromSlot: number | null = null;

  private static readonly ROWS = 5;
  private static readonly COLS = 4;
  private static readonly TOTAL_SLOTS = 20;
  private static readonly SLOT_SIZE = 48;
  private static readonly SLOT_GAP = 4;

  constructor(inventory: Inventory) {
    this.inventory = inventory;
    this.container = this.createUI();
    this.setupKeyBindings();
  }

  /**
   * Set the hotbar UI for integration (shift-click transfers, etc.)
   */
  public setHotbarUI(hotbarUI: HotbarUI): void {
    this.hotbarUI = hotbarUI;
  }

  /**
   * Create the inventory UI
   */
  private createUI(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'inventory';
    container.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(20, 15, 10, 0.95);
      padding: 20px;
      border-radius: 12px;
      border: 3px solid #8b6914;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.8);
      z-index: 2000;
      display: none;
      backdrop-filter: blur(8px);
      font-family: Arial, sans-serif;
    `;

    // Title
    const title = document.createElement('div');
    title.textContent = 'Inventory';
    title.style.cssText = `
      color: #f4e4c1;
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 16px;
      text-align: center;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
    `;
    container.appendChild(title);

    // Grid container
    this.gridContainer = document.createElement('div');
    this.gridContainer.style.cssText = `
      display: grid;
      grid-template-columns: repeat(${InventoryUI.COLS}, ${InventoryUI.SLOT_SIZE}px);
      grid-template-rows: repeat(${InventoryUI.ROWS}, ${InventoryUI.SLOT_SIZE}px);
      gap: ${InventoryUI.SLOT_GAP}px;
      padding: 12px;
      background: rgba(0, 0, 0, 0.3);
      border-radius: 8px;
      border: 2px solid rgba(139, 105, 20, 0.5);
    `;

    // Create slots
    for (let i = 0; i < InventoryUI.TOTAL_SLOTS; i++) {
      const slot = this.createSlot(i);
      this.slots.push(slot);
      this.gridContainer.appendChild(slot);
    }

    container.appendChild(this.gridContainer);

    // Instructions
    const instructions = document.createElement('div');
    instructions.innerHTML = `
      <div style="color: #aaa; font-size: 12px; margin-top: 12px; text-align: center;">
        <div>Click to pick up/place items</div>
        <div style="margin-top: 4px;">Press <strong>I</strong> to close</div>
      </div>
    `;
    container.appendChild(instructions);

    document.body.appendChild(container);
    return container;
  }

  /**
   * Create a single inventory slot
   */
  private createSlot(index: number): HTMLDivElement {
    const slot = document.createElement('div');
    slot.className = 'inventory-slot';
    slot.dataset.index = index.toString();
    slot.style.cssText = `
      width: ${InventoryUI.SLOT_SIZE}px;
      height: ${InventoryUI.SLOT_SIZE}px;
      background: rgba(0, 0, 0, 0.5);
      border: 2px solid rgba(255, 255, 255, 0.15);
      border-radius: 4px;
      position: relative;
      cursor: pointer;
      transition: all 0.1s ease;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    // Click handler
    slot.addEventListener('click', (e: MouseEvent) => {
      this.handleSlotClick(index, e.shiftKey);
    });

    // Hover effects
    slot.addEventListener('mouseenter', () => {
      slot.style.borderColor = 'rgba(255, 255, 255, 0.4)';
      slot.style.background = 'rgba(255, 255, 255, 0.05)';
    });

    slot.addEventListener('mouseleave', () => {
      slot.style.borderColor = 'rgba(255, 255, 255, 0.15)';
      slot.style.background = 'rgba(0, 0, 0, 0.5)';
    });

    return slot;
  }

  /**
   * Handle click on a slot (simple drag-drop: click to pick up, click to place)
   */
  private handleSlotClick(slotIndex: number, shiftKey: boolean): void {
    const allItems = this.inventory.getAllItems();
    const item = allItems[slotIndex] || null;

    // Shift-click: move to hotbar
    if (shiftKey && item && this.hotbarUI) {
      this.moveItemToHotbar(item.type);
      this.refresh();
      this.hotbarUI.refresh();
      return;
    }

    // Regular click: pick up or place
    if (this.draggedItem === null) {
      // Pick up item from this slot
      if (item) {
        this.draggedItem = item.type;
        this.draggedFromSlot = slotIndex;
        this.updateDragVisual();
      }
    } else {
      // Place item in this slot
      if (item && item.type === this.draggedItem) {
        // Same item type, try to merge stacks
        // For now, just cancel the drag
        this.draggedItem = null;
        this.draggedFromSlot = null;
        this.updateDragVisual();
      } else {
        // Different item or empty slot, swap them
        this.swapItems(this.draggedFromSlot!, slotIndex);
        this.draggedItem = null;
        this.draggedFromSlot = null;
        this.updateDragVisual();
      }
      this.refresh();
    }
  }

  /**
   * Swap items between two slots
   */
  private swapItems(fromSlot: number, toSlot: number): void {
    const allItems = this.inventory.getAllItems();

    if (fromSlot === toSlot) return;

    const fromItem = allItems[fromSlot] || null;
    const toItem = allItems[toSlot] || null;

    if (!fromItem) return;

    // This is a simplified swap that works with our current inventory system
    // Remove item from source
    const quantity = fromItem.quantity;
    this.inventory.removeItem(fromItem.type, quantity);

    // If destination has an item, temporarily store it
    let tempType: ItemType | null = null;
    let tempQuantity = 0;
    if (toItem) {
      tempType = toItem.type;
      tempQuantity = toItem.quantity;
      this.inventory.removeItem(toItem.type, tempQuantity);
    }

    // Add back in swapped positions
    // Note: This is a limitation of the current Map-based inventory
    // A proper implementation would use an array-based inventory
    // For now, items will re-sort by type
    this.inventory.addItem(fromItem.type, quantity);
    if (tempType) {
      this.inventory.addItem(tempType, tempQuantity);
    }
  }

  /**
   * Move item to hotbar (find first empty slot or replace last slot)
   */
  private moveItemToHotbar(itemType: ItemType): void {
    if (!this.hotbarUI) return;

    const hotbarItems = this.hotbarUI.getHotbarItems();

    // Find first empty slot
    const emptyIndex = hotbarItems.findIndex(item => item === null);

    if (emptyIndex !== -1) {
      this.hotbarUI.setSlotItem(emptyIndex, itemType);
    } else {
      // No empty slots, replace the currently selected slot
      const selectedSlot = this.hotbarUI.getSelectedSlot();
      this.hotbarUI.setSlotItem(selectedSlot, itemType);
    }
  }

  /**
   * Update visual indication of dragged item
   */
  private updateDragVisual(): void {
    // Update cursor to show dragged item
    if (this.draggedItem) {
      document.body.style.cursor = 'grabbing';
      this.slots.forEach(slot => {
        slot.style.cursor = 'grabbing';
      });
    } else {
      document.body.style.cursor = 'default';
      this.slots.forEach(slot => {
        slot.style.cursor = 'pointer';
      });
    }
  }

  /**
   * Setup keyboard bindings
   */
  private setupKeyBindings(): void {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      // Toggle inventory with 'I' key
      if (e.key.toLowerCase() === 'i') {
        this.toggle();
        e.preventDefault();
      }

      // Cancel drag with Escape
      if (e.key === 'Escape' && this.draggedItem) {
        this.draggedItem = null;
        this.draggedFromSlot = null;
        this.updateDragVisual();
        e.preventDefault();
      }
    });
  }

  /**
   * Refresh inventory display
   */
  public refresh(): void {
    const allItems = this.inventory.getAllItems();

    this.slots.forEach((slot, index) => {
      // Clear previous content
      const existingContent = slot.querySelector('.slot-content');
      if (existingContent) {
        existingContent.remove();
      }

      // Add item if exists
      if (index < allItems.length) {
        const item = allItems[index];

        const content = IconManager.createIconWithQuantity(
          item.type,
          item.quantity,
          InventoryUI.SLOT_SIZE - 12
        );
        content.className = 'slot-content';
        content.style.cssText = `
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          pointer-events: none;
        `;

        // Dim if being dragged
        if (this.draggedFromSlot === index) {
          content.style.opacity = '0.3';
        }

        slot.appendChild(content);
      }
    });
  }

  /**
   * Show the inventory
   */
  public show(): void {
    this.isVisible = true;
    this.container.style.display = 'block';
    this.refresh();

    // Cancel any ongoing drag when opening
    this.draggedItem = null;
    this.draggedFromSlot = null;
    this.updateDragVisual();
  }

  /**
   * Hide the inventory
   */
  public hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';

    // Cancel any ongoing drag when closing
    this.draggedItem = null;
    this.draggedFromSlot = null;
    this.updateDragVisual();
  }

  /**
   * Toggle inventory visibility
   */
  public toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * Check if inventory is visible
   */
  public isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Remove the inventory from DOM
   */
  public dispose(): void {
    this.container.remove();
  }
}
