import { ItemType } from '../systems/Inventory';

/**
 * TooltipUI displays item information when hovering over items
 */
export class TooltipUI {
  private container: HTMLDivElement;
  private isVisible: boolean = false;

  constructor() {
    this.container = this.createContainer();
    this.setupMouseTracking();
  }

  /**
   * Create the tooltip container
   */
  private createContainer(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'tooltip';
    container.style.cssText = `
      position: fixed;
      background: rgba(20, 15, 10, 0.95);
      border: 2px solid #8b6914;
      border-radius: 6px;
      padding: 10px 14px;
      color: #f4e4c1;
      font-size: 14px;
      pointer-events: none;
      z-index: 10000;
      display: none;
      max-width: 300px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(8px);
    `;
    document.body.appendChild(container);
    return container;
  }

  /**
   * Setup mouse tracking to position tooltip
   */
  private setupMouseTracking(): void {
    document.addEventListener('mousemove', (e: MouseEvent) => {
      if (this.isVisible) {
        // Position tooltip near cursor, avoiding screen edges
        const x = e.clientX + 15;
        const y = e.clientY + 15;

        // Check if tooltip would go off-screen
        const rect = this.container.getBoundingClientRect();
        const maxX = window.innerWidth - rect.width - 10;
        const maxY = window.innerHeight - rect.height - 10;

        this.container.style.left = `${Math.min(x, maxX)}px`;
        this.container.style.top = `${Math.min(y, maxY)}px`;
      }
    });
  }

  /**
   * Show tooltip for an item
   */
  public showItemTooltip(
    itemType: ItemType,
    itemName: string,
    description: string,
    quantity?: number,
    durability?: number
  ): void {
    this.container.innerHTML = '';

    // Item name (with quantity if provided)
    const nameEl = document.createElement('div');
    nameEl.textContent = quantity ? `${itemName} (x${quantity})` : itemName;
    nameEl.style.cssText = `
      color: #f4e4c1;
      font-weight: bold;
      font-size: 15px;
      margin-bottom: 6px;
    `;
    this.container.appendChild(nameEl);

    // Description
    const descEl = document.createElement('div');
    descEl.textContent = description;
    descEl.style.cssText = `
      color: #ccc;
      font-size: 13px;
      line-height: 1.4;
      margin-bottom: 4px;
    `;
    this.container.appendChild(descEl);

    // Durability bar if provided
    if (durability !== undefined) {
      const durabilityContainer = document.createElement('div');
      durabilityContainer.style.cssText = `
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid rgba(139, 105, 20, 0.5);
      `;

      const durabilityLabel = document.createElement('div');
      durabilityLabel.textContent = `Durability: ${Math.floor(durability * 100)}%`;
      durabilityLabel.style.cssText = `
        font-size: 12px;
        color: #aaa;
        margin-bottom: 4px;
      `;
      durabilityContainer.appendChild(durabilityLabel);

      const durabilityBar = document.createElement('div');
      durabilityBar.style.cssText = `
        width: 100%;
        height: 4px;
        background: rgba(0, 0, 0, 0.5);
        border-radius: 2px;
        overflow: hidden;
      `;

      const durabilityFill = document.createElement('div');
      durabilityFill.style.cssText = `
        width: ${durability * 100}%;
        height: 100%;
        background: ${durability > 0.5 ? '#4caf50' : durability > 0.25 ? '#ff9800' : '#f44336'};
        transition: width 0.3s ease;
      `;
      durabilityBar.appendChild(durabilityFill);
      durabilityContainer.appendChild(durabilityBar);

      this.container.appendChild(durabilityContainer);
    }

    this.show();
  }

  /**
   * Show custom tooltip with HTML content
   */
  public showCustom(content: string | HTMLElement): void {
    this.container.innerHTML = '';
    if (typeof content === 'string') {
      this.container.innerHTML = content;
    } else {
      this.container.appendChild(content);
    }
    this.show();
  }

  /**
   * Show the tooltip
   */
  private show(): void {
    this.isVisible = true;
    this.container.style.display = 'block';
  }

  /**
   * Hide the tooltip
   */
  public hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
  }

  /**
   * Check if tooltip is visible
   */
  public isShown(): boolean {
    return this.isVisible;
  }

  /**
   * Remove tooltip from DOM
   */
  public dispose(): void {
    this.hide();
    this.container.remove();
  }
}
