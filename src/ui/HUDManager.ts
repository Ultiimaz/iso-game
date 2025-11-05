import { HotbarUI } from './HotbarUI';
import { InventoryUI } from './InventoryUI';
import { NotificationUI } from './NotificationUI';
import { TooltipUI } from './TooltipUI';
import { Inventory } from '../systems/Inventory';

/**
 * HUDManager coordinates all HUD/UI elements
 * Central point for managing all on-screen interfaces
 */
export class HUDManager {
  private hotbarUI: HotbarUI;
  private inventoryUI: InventoryUI;
  private notificationUI: NotificationUI;
  private tooltipUI: TooltipUI;
  private inventory: Inventory;

  constructor(inventory: Inventory) {
    this.inventory = inventory;

    // Initialize UI components
    this.notificationUI = new NotificationUI();
    this.tooltipUI = new TooltipUI();
    this.hotbarUI = new HotbarUI(inventory);
    this.inventoryUI = new InventoryUI(inventory);

    // Link hotbar and inventory
    this.inventoryUI.setHotbarUI(this.hotbarUI);

    // Auto-populate hotbar from inventory
    this.hotbarUI.autoPopulateFromInventory();

    console.log('🎮 HUD Manager initialized');
  }

  /**
   * Get the hotbar UI
   */
  public getHotbarUI(): HotbarUI {
    return this.hotbarUI;
  }

  /**
   * Get the inventory UI
   */
  public getInventoryUI(): InventoryUI {
    return this.inventoryUI;
  }

  /**
   * Get the notification UI
   */
  public getNotificationUI(): NotificationUI {
    return this.notificationUI;
  }

  /**
   * Get the tooltip UI
   */
  public getTooltipUI(): TooltipUI {
    return this.tooltipUI;
  }

  /**
   * Refresh all UI elements
   */
  public refreshAll(): void {
    this.hotbarUI.refresh();
    if (this.inventoryUI.isOpen()) {
      this.inventoryUI.refresh();
    }
  }

  /**
   * Show a notification
   */
  public notify(message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info'): void {
    this.notificationUI.show(message, type);
  }

  /**
   * Show success notification
   */
  public notifySuccess(message: string): void {
    this.notificationUI.success(message);
  }

  /**
   * Show error notification
   */
  public notifyError(message: string): void {
    this.notificationUI.error(message);
  }

  /**
   * Show warning notification
   */
  public notifyWarning(message: string): void {
    this.notificationUI.warning(message);
  }

  /**
   * Show info notification
   */
  public notifyInfo(message: string): void {
    this.notificationUI.info(message);
  }

  /**
   * Serialize HUD state to JSON
   */
  public toJSON(): any {
    return {
      hotbar: this.hotbarUI.toJSON(),
    };
  }

  /**
   * Load HUD state from JSON
   */
  public fromJSON(data: any): void {
    if (data.hotbar) {
      this.hotbarUI.fromJSON(data.hotbar);
    }
  }

  /**
   * Cleanup all UI elements
   */
  public dispose(): void {
    this.hotbarUI.dispose();
    this.inventoryUI.dispose();
    this.notificationUI.dispose();
    this.tooltipUI.dispose();
  }
}
