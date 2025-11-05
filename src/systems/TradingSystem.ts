import { ItemType, Inventory } from './Inventory';

/**
 * Trade offer from a villager
 */
export interface TradeOffer {
  id: string;
  input: ItemType;
  inputQuantity: number;
  output: ItemType;
  outputQuantity: number;
  category: 'buy' | 'sell' | 'special';
}

/**
 * Trading system for NPC interactions
 */
export class TradingSystem {
  private tradeOffers: Map<string, TradeOffer[]> = new Map();

  constructor() {
    this.initializeTradeOffers();
  }

  /**
   * Initialize default trade offers
   */
  private initializeTradeOffers(): void {
    // General trader offers
    const generalOffers: TradeOffer[] = [
      // Buy resources from player
      {
        id: 'buy_wood',
        input: ItemType.WOOD,
        inputQuantity: 5,
        output: ItemType.GOLD,
        outputQuantity: 1,
        category: 'buy',
      },
      {
        id: 'buy_stone',
        input: ItemType.STONE,
        inputQuantity: 5,
        output: ItemType.GOLD,
        outputQuantity: 1,
        category: 'buy',
      },
      // Sell resources to player
      {
        id: 'sell_food',
        input: ItemType.GOLD,
        inputQuantity: 1,
        output: ItemType.FOOD,
        outputQuantity: 3,
        category: 'sell',
      },
      {
        id: 'sell_grass',
        input: ItemType.GOLD,
        inputQuantity: 1,
        output: ItemType.GRASS,
        outputQuantity: 10,
        category: 'sell',
      },
      // Special offers
      {
        id: 'special_plank',
        input: ItemType.GOLD,
        inputQuantity: 2,
        output: ItemType.PLANK,
        outputQuantity: 8,
        category: 'special',
      },
    ];

    this.tradeOffers.set('general', generalOffers);
  }

  /**
   * Get trade offers for a villager
   */
  public getTradeOffers(villagerId: string = 'general'): TradeOffer[] {
    return this.tradeOffers.get(villagerId) || this.tradeOffers.get('general') || [];
  }

  /**
   * Check if player can afford a trade
   */
  public canTrade(offer: TradeOffer, inventory: Inventory): boolean {
    return inventory.hasItem(offer.input, offer.inputQuantity);
  }

  /**
   * Execute a trade
   */
  public executeTrade(offer: TradeOffer, inventory: Inventory): boolean {
    if (!this.canTrade(offer, inventory)) {
      console.log(`❌ Cannot trade: not enough ${offer.input}`);
      return false;
    }

    // Remove input items
    const removed = inventory.removeItem(offer.input, offer.inputQuantity);
    if (!removed) {
      console.log('❌ Failed to remove input items');
      return false;
    }

    // Add output items
    const added = inventory.addItem(offer.output, offer.outputQuantity);
    if (!added) {
      // Refund if output couldn't be added
      inventory.addItem(offer.input, offer.inputQuantity);
      console.log('❌ Inventory full, trade cancelled');
      return false;
    }

    console.log(`✅ Traded ${offer.inputQuantity}x ${offer.input} for ${offer.outputQuantity}x ${offer.output}`);
    return true;
  }

  /**
   * Get trades by category
   */
  public getTradesByCategory(villagerId: string, category: string): TradeOffer[] {
    const offers = this.getTradeOffers(villagerId);
    return offers.filter((o) => o.category === category);
  }
}
