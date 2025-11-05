import { Inventory } from './Inventory';

/**
 * Game save data structure
 */
export interface GameSaveData {
  version: string;
  timestamp: number;
  player: {
    position: { x: number; z: number };
    inventory: any;
  };
  world: {
    seed: number;
    size: { width: number; height: number };
  };
}

/**
 * Save system for persisting game state
 */
export class SaveSystem {
  private static readonly SAVE_KEY = 'isometric_game_save';
  private static readonly VERSION = '1.0.0';

  /**
   * Save game state to localStorage
   */
  public static saveGame(
    playerPosition: { x: number; z: number },
    inventory: Inventory,
    worldSeed: number,
    worldSize: { width: number; height: number }
  ): boolean {
    try {
      const saveData: GameSaveData = {
        version: this.VERSION,
        timestamp: Date.now(),
        player: {
          position: playerPosition,
          inventory: inventory.toJSON(),
        },
        world: {
          seed: worldSeed,
          size: worldSize,
        },
      };

      const jsonString = JSON.stringify(saveData);
      localStorage.setItem(this.SAVE_KEY, jsonString);

      console.log('Game saved successfully!', saveData);
      return true;
    } catch (error) {
      console.error('Failed to save game:', error);
      return false;
    }
  }

  /**
   * Load game state from localStorage
   */
  public static loadGame(): GameSaveData | null {
    try {
      const jsonString = localStorage.getItem(this.SAVE_KEY);
      if (!jsonString) {
        console.log('No save data found');
        return null;
      }

      const saveData: GameSaveData = JSON.parse(jsonString);

      // Validate version
      if (saveData.version !== this.VERSION) {
        console.warn('Save version mismatch. Migration may be needed.');
      }

      console.log('Game loaded successfully!', saveData);
      return saveData;
    } catch (error) {
      console.error('Failed to load game:', error);
      return null;
    }
  }

  /**
   * Check if save exists
   */
  public static hasSaveData(): boolean {
    return localStorage.getItem(this.SAVE_KEY) !== null;
  }

  /**
   * Delete save data
   */
  public static deleteSave(): boolean {
    try {
      localStorage.removeItem(this.SAVE_KEY);
      console.log('Save data deleted');
      return true;
    } catch (error) {
      console.error('Failed to delete save:', error);
      return false;
    }
  }

  /**
   * Auto-save at regular intervals
   */
  public static setupAutoSave(
    saveCallback: () => void,
    intervalMs: number = 60000 // 1 minute default
  ): number {
    return window.setInterval(() => {
      console.log('Auto-saving...');
      saveCallback();
    }, intervalMs);
  }

  /**
   * Clear auto-save timer
   */
  public static clearAutoSave(timerId: number): void {
    clearInterval(timerId);
  }
}
