import { TradingSystem, TradeOffer } from '../systems/TradingSystem';
import { Inventory, ItemType } from '../systems/Inventory';

/**
 * UI overlay for trading with villagers
 */
export class TradingUI {
  private container: HTMLDivElement;
  private tradingSystem: TradingSystem;
  private inventory: Inventory;
  private isVisible: boolean = false;
  private currentVillagerId: string = 'general';
  private onTradeCallback?: () => void;

  constructor(tradingSystem: TradingSystem, inventory: Inventory) {
    this.tradingSystem = tradingSystem;
    this.inventory = inventory;
    this.container = this.createUI();
    document.body.appendChild(this.container);
  }

  /**
   * Create the UI overlay
   */
  private createUI(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'trading-ui';
    container.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 600px;
      max-height: 80vh;
      background: rgba(30, 20, 10, 0.95);
      border: 4px solid #d4af37;
      border-radius: 8px;
      padding: 20px;
      display: none;
      flex-direction: column;
      z-index: 1000;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
    `;

    // Title
    const title = document.createElement('h2');
    title.textContent = 'Trading';
    title.style.cssText = `
      color: #ffd700;
      margin: 0 0 15px 0;
      text-align: center;
      font-size: 28px;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    `;
    container.appendChild(title);

    // Villager name
    const villagerName = document.createElement('div');
    villagerName.id = 'villager-name';
    villagerName.style.cssText = `
      color: #ccc;
      text-align: center;
      margin-bottom: 15px;
      font-size: 16px;
    `;
    container.appendChild(villagerName);

    // Category tabs
    const tabs = document.createElement('div');
    tabs.style.cssText = `
      display: flex;
      gap: 5px;
      margin-bottom: 15px;
      border-bottom: 2px solid #d4af37;
      padding-bottom: 10px;
    `;

    const categories = [
      { id: 'buy', label: 'Buy from Player' },
      { id: 'sell', label: 'Sell to Player' },
      { id: 'special', label: 'Special Offers' },
    ];

    categories.forEach((category) => {
      const tab = document.createElement('button');
      tab.textContent = category.label;
      tab.dataset.category = category.id;
      tab.style.cssText = `
        flex: 1;
        padding: 8px;
        background: rgba(212, 175, 55, 0.3);
        border: 2px solid #d4af37;
        color: #ffd700;
        cursor: pointer;
        font-size: 14px;
        border-radius: 4px;
        transition: all 0.2s;
      `;
      tab.onmouseenter = () => {
        tab.style.background = 'rgba(212, 175, 55, 0.5)';
      };
      tab.onmouseleave = () => {
        tab.style.background = tab.classList.contains('active')
          ? 'rgba(212, 175, 55, 0.7)'
          : 'rgba(212, 175, 55, 0.3)';
      };
      tab.onclick = () => {
        tabs.querySelectorAll('button').forEach((b) => {
          b.classList.remove('active');
          (b as HTMLElement).style.background = 'rgba(212, 175, 55, 0.3)';
        });
        tab.classList.add('active');
        tab.style.background = 'rgba(212, 175, 55, 0.7)';
        this.showCategory(category.id);
      };
      tabs.appendChild(tab);
    });
    container.appendChild(tabs);

    // Trade list container
    const tradeList = document.createElement('div');
    tradeList.id = 'trade-list';
    tradeList.style.cssText = `
      flex: 1;
      overflow-y: auto;
      max-height: 400px;
      margin-bottom: 15px;
    `;
    container.appendChild(tradeList);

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

    // Default to buy tab
    (tabs.querySelector('[data-category="buy"]') as HTMLElement)?.click();

    return container;
  }

  /**
   * Show trades for a specific category
   */
  private showCategory(category: string): void {
    const tradeList = this.container.querySelector('#trade-list') as HTMLDivElement;
    if (!tradeList) return;

    tradeList.innerHTML = '';

    const offers = this.tradingSystem.getTradesByCategory(this.currentVillagerId, category);

    if (offers.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'No trades available';
      empty.style.cssText = 'color: #999; text-align: center; padding: 20px;';
      tradeList.appendChild(empty);
      return;
    }

    offers.forEach((offer) => {
      const tradeCard = this.createTradeCard(offer);
      tradeList.appendChild(tradeCard);
    });
  }

  /**
   * Create a trade card element
   */
  private createTradeCard(offer: TradeOffer): HTMLDivElement {
    const card = document.createElement('div');
    const canTrade = this.tradingSystem.canTrade(offer, this.inventory);

    card.style.cssText = `
      background: rgba(60, 50, 40, 0.8);
      border: 2px solid ${canTrade ? '#d4af37' : '#555'};
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: all 0.2s;
      opacity: ${canTrade ? '1' : '0.6'};
    `;

    if (canTrade) {
      card.style.cursor = 'pointer';
      card.onmouseenter = () => {
        card.style.background = 'rgba(70, 60, 50, 0.9)';
        card.style.borderColor = '#ffd700';
      };
      card.onmouseleave = () => {
        card.style.background = 'rgba(60, 50, 40, 0.8)';
        card.style.borderColor = '#d4af37';
      };
      card.onclick = () => {
        this.executeTrade(offer);
      };
    }

    // Trade info
    const info = document.createElement('div');
    info.style.cssText = 'flex: 1;';

    const inputName = this.getItemName(offer.input);
    const outputName = this.getItemName(offer.output);
    const hasInput = this.inventory.hasItem(offer.input, offer.inputQuantity);
    const currentInput = this.inventory.getQuantity(offer.input);

    info.innerHTML = `
      <div style="color: #ffd700; font-weight: bold; font-size: 16px; margin-bottom: 8px;">
        ${offer.inputQuantity}x ${inputName} → ${offer.outputQuantity}x ${outputName}
      </div>
      <div style="color: ${hasInput ? '#7cfc00' : '#ff6b6b'}; font-size: 12px;">
        You have: ${currentInput} ${inputName}
      </div>
    `;

    card.appendChild(info);

    // Trade button
    const rightSide = document.createElement('div');
    rightSide.style.cssText = 'margin-left: 10px;';

    if (canTrade) {
      const tradeBtn = document.createElement('button');
      tradeBtn.textContent = 'Trade';
      tradeBtn.style.cssText = `
        padding: 8px 16px;
        background: #d4af37;
        border: 2px solid #b8941f;
        color: #1a1a1a;
        cursor: pointer;
        border-radius: 4px;
        font-size: 14px;
        font-weight: bold;
      `;
      tradeBtn.onmouseenter = () => {
        tradeBtn.style.background = '#ffd700';
      };
      tradeBtn.onmouseleave = () => {
        tradeBtn.style.background = '#d4af37';
      };
      rightSide.appendChild(tradeBtn);
    } else {
      const cantTrade = document.createElement('div');
      cantTrade.textContent = 'Insufficient Items';
      cantTrade.style.cssText = `
        color: #999;
        font-size: 12px;
        text-align: center;
      `;
      rightSide.appendChild(cantTrade);
    }

    card.appendChild(rightSide);

    return card;
  }

  /**
   * Get item name from ItemType
   */
  private getItemName(type: ItemType): string {
    const tempInv = new Inventory();
    tempInv.addItem(type, 1);
    const item = tempInv.getItem(type);
    return item?.name || 'Unknown';
  }

  /**
   * Execute a trade
   */
  private executeTrade(offer: TradeOffer): void {
    const success = this.tradingSystem.executeTrade(offer, this.inventory);

    if (success) {
      // Refresh the current category to update available trades
      const activeTab = this.container.querySelector('.active') as HTMLElement;
      if (activeTab && activeTab.dataset.category) {
        this.showCategory(activeTab.dataset.category);
      }

      // Notify game that inventory changed
      if (this.onTradeCallback) {
        this.onTradeCallback();
      }
    }
  }

  /**
   * Show the trading UI
   */
  public show(villagerId: string = 'general', villagerName: string = 'Trader'): void {
    this.currentVillagerId = villagerId;
    this.isVisible = true;
    this.container.style.display = 'flex';

    // Update villager name
    const nameEl = this.container.querySelector('#villager-name') as HTMLElement;
    if (nameEl) {
      nameEl.textContent = `Trading with ${villagerName}`;
    }

    // Refresh the current category
    const activeTab = this.container.querySelector('.active') as HTMLElement;
    if (activeTab && activeTab.dataset.category) {
      this.showCategory(activeTab.dataset.category);
    }

    console.log(`💰 Trading UI opened with ${villagerName}`);
  }

  /**
   * Hide the trading UI
   */
  public hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    console.log('💰 Trading UI closed');
  }

  /**
   * Check if UI is visible
   */
  public getIsVisible(): boolean {
    return this.isVisible;
  }

  /**
   * Set callback for when trade is executed
   */
  public setOnTradeCallback(callback: () => void): void {
    this.onTradeCallback = callback;
  }

  /**
   * Cleanup
   */
  public dispose(): void {
    this.container.remove();
  }
}
