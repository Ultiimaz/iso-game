import { DayNightCycle } from '../systems/DayNightCycle';

/**
 * Displays current in-game time
 */
export class TimeDisplay {
  private element: HTMLDivElement;
  private dayNightCycle: DayNightCycle;

  constructor(dayNightCycle: DayNightCycle) {
    this.dayNightCycle = dayNightCycle;

    // Create UI element
    this.element = document.createElement('div');
    this.element.style.position = 'fixed';
    this.element.style.bottom = '20px';
    this.element.style.right = '20px';
    this.element.style.padding = '12px 16px';
    this.element.style.background = 'rgba(0, 0, 0, 0.7)';
    this.element.style.backdropFilter = 'blur(10px)';
    this.element.style.color = 'white';
    this.element.style.fontFamily = 'monospace';
    this.element.style.fontSize = '14px';
    this.element.style.borderRadius = '8px';
    this.element.style.border = '1px solid rgba(255, 255, 255, 0.2)';
    this.element.style.zIndex = '100';
    this.element.style.display = 'flex';
    this.element.style.flexDirection = 'column';
    this.element.style.gap = '4px';
    this.element.style.minWidth = '120px';

    document.body.appendChild(this.element);

    // Initial update
    this.update();
  }

  /**
   * Update time display
   */
  public update(): void {
    const timeString = this.dayNightCycle.getTimeString();
    const timeOfDay = this.dayNightCycle.getTimeOfDay();
    const isDaytime = this.dayNightCycle.isDaytime();

    // Choose emoji based on time of day
    let emoji = '🌞';
    if (timeOfDay === 'Night') emoji = '🌙';
    else if (timeOfDay === 'Dawn') emoji = '🌅';
    else if (timeOfDay === 'Dusk') emoji = '🌇';
    else if (timeOfDay === 'Afternoon') emoji = '☀️';

    this.element.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 18px;">${emoji}</span>
        <div>
          <div style="font-weight: bold; font-size: 16px;">${timeString}</div>
          <div style="font-size: 12px; opacity: 0.8;">${timeOfDay}</div>
        </div>
      </div>
    `;
  }

  /**
   * Show the time display
   */
  public show(): void {
    this.element.style.display = 'flex';
  }

  /**
   * Hide the time display
   */
  public hide(): void {
    this.element.style.display = 'none';
  }

  /**
   * Remove the time display
   */
  public dispose(): void {
    document.body.removeChild(this.element);
  }
}
