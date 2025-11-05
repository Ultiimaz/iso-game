import { GameObjectType } from '../entities/GameObject';
import { GridPosition } from '../types';

export interface ContextMenuAction {
  label: string;
  callback: () => void;
  disabled?: boolean;
}

/**
 * Manages the right-click context menu
 */
export class ContextMenu {
  private menuElement: HTMLElement;
  private visible: boolean = false;

  constructor() {
    this.menuElement = document.getElementById('context-menu')!;

    // Hide menu when clicking elsewhere
    document.addEventListener('click', () => this.hide());
    document.addEventListener('contextmenu', (e) => {
      // Only prevent default on canvas
      if ((e.target as HTMLElement).tagName === 'CANVAS') {
        e.preventDefault();
      }
    });
  }

  /**
   * Show context menu with given actions
   */
  public show(x: number, y: number, actions: ContextMenuAction[]): void {
    // Clear previous menu items
    this.menuElement.innerHTML = '';

    // Add actions
    actions.forEach((action, index) => {
      const item = document.createElement('div');
      item.className = 'context-menu-item';
      if (action.disabled) {
        item.classList.add('disabled');
      }
      item.textContent = action.label;

      if (!action.disabled) {
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          action.callback();
          this.hide();
        });
      }

      this.menuElement.appendChild(item);

      // Add divider after first item (Walk Here)
      if (index === 0 && actions.length > 1) {
        const divider = document.createElement('div');
        divider.className = 'context-menu-divider';
        this.menuElement.appendChild(divider);
      }
    });

    // Position and show menu
    this.menuElement.style.left = `${x}px`;
    this.menuElement.style.top = `${y}px`;
    this.menuElement.style.display = 'block';
    this.visible = true;
  }

  /**
   * Hide context menu
   */
  public hide(): void {
    if (this.visible) {
      this.menuElement.style.display = 'none';
      this.visible = false;
    }
  }

  /**
   * Check if menu is currently visible
   */
  public isVisible(): boolean {
    return this.visible;
  }

  /**
   * Create actions for a specific object type
   */
  public static getActionsForObject(
    objectType: GameObjectType,
    gridPos: GridPosition,
    callbacks: {
      onWalk: (pos: GridPosition) => void;
      onChop: (pos: GridPosition) => void;
      onMine: (pos: GridPosition) => void;
      onGather: (pos: GridPosition) => void;
    }
  ): ContextMenuAction[] {
    const actions: ContextMenuAction[] = [
      {
        label: '🚶 Walk Here',
        callback: () => callbacks.onWalk(gridPos),
      },
    ];

    switch (objectType) {
      case GameObjectType.TREE:
        actions.push({
          label: '🪓 Chop Tree',
          callback: () => callbacks.onChop(gridPos),
        });
        break;

      case GameObjectType.ROCK:
      case GameObjectType.BOULDER:
        actions.push({
          label: '⛏️ Mine Rock',
          callback: () => callbacks.onMine(gridPos),
        });
        break;

      case GameObjectType.BUSH:
      case GameObjectType.GRASS_TUFT:
        actions.push({
          label: '✂️ Gather',
          callback: () => callbacks.onGather(gridPos),
        });
        break;

      case GameObjectType.WORKBENCH:
        actions.push({
          label: '⚒️ Craft',
          callback: () => callbacks.onGather(gridPos), // Reuse for now
        });
        break;
    }

    return actions;
  }

  /**
   * Create actions for empty tile
   */
  public static getActionsForTile(
    gridPos: GridPosition,
    callbacks: {
      onWalk: (pos: GridPosition) => void;
      onFish?: (pos: GridPosition) => void;
    },
    isWater: boolean = false
  ): ContextMenuAction[] {
    const actions: ContextMenuAction[] = [];

    if (!isWater) {
      actions.push({
        label: '🚶 Walk Here',
        callback: () => callbacks.onWalk(gridPos),
      });
    } else {
      // Water tile - show fishing option
      actions.push({
        label: '🎣 Fish Here',
        callback: () => callbacks.onFish?.(gridPos),
      });
      actions.push({
        label: '🚶 Walk to Shore',
        callback: () => callbacks.onWalk(gridPos),
      });
    }

    return actions;
  }
}
