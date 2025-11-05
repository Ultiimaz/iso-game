/**
 * NotificationUI displays toast-style messages to the user
 * Shows temporary notifications that auto-fade after a few seconds
 */
export class NotificationUI {
  private container: HTMLDivElement;
  private notifications: Map<string, HTMLDivElement> = new Map();
  private notificationCounter: number = 0;

  private static readonly DEFAULT_DURATION = 3000; // 3 seconds
  private static readonly MAX_NOTIFICATIONS = 5;

  constructor() {
    this.container = this.createContainer();
  }

  /**
   * Create the notification container
   */
  private createContainer(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'notifications';
    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 9999;
      pointer-events: none;
    `;
    document.body.appendChild(container);
    return container;
  }

  /**
   * Show a notification
   * @param message The message to display
   * @param type Type of notification (success, error, info, warning)
   * @param duration Duration in milliseconds (0 = permanent until dismissed)
   */
  public show(
    message: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'info',
    duration: number = NotificationUI.DEFAULT_DURATION
  ): string {
    // Remove oldest notification if at max
    if (this.notifications.size >= NotificationUI.MAX_NOTIFICATIONS) {
      const oldestId = this.notifications.keys().next().value;
      this.remove(oldestId);
    }

    const id = `notif-${this.notificationCounter++}`;
    const notification = this.createNotification(message, type);
    this.notifications.set(id, notification);
    this.container.appendChild(notification);

    // Trigger enter animation
    setTimeout(() => {
      notification.style.transform = 'translateX(0)';
      notification.style.opacity = '1';
    }, 10);

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        this.remove(id);
      }, duration);
    }

    return id;
  }

  /**
   * Create a notification element
   */
  private createNotification(message: string, type: string): HTMLDivElement {
    const colors = {
      success: { bg: 'rgba(40, 167, 69, 0.95)', border: '#28a745', icon: '✓' },
      error: { bg: 'rgba(220, 53, 69, 0.95)', border: '#dc3545', icon: '✗' },
      warning: { bg: 'rgba(255, 193, 7, 0.95)', border: '#ffc107', icon: '⚠' },
      info: { bg: 'rgba(23, 162, 184, 0.95)', border: '#17a2b8', icon: 'ℹ' },
    };

    const style = colors[type as keyof typeof colors] || colors.info;

    const notification = document.createElement('div');
    notification.style.cssText = `
      background: ${style.bg};
      border-left: 4px solid ${style.border};
      padding: 12px 16px;
      border-radius: 4px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      min-width: 250px;
      max-width: 400px;
      color: white;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 10px;
      transform: translateX(400px);
      opacity: 0;
      transition: all 0.3s ease;
      pointer-events: auto;
      cursor: pointer;
      backdrop-filter: blur(8px);
    `;

    // Icon
    const icon = document.createElement('div');
    icon.textContent = style.icon;
    icon.style.cssText = `
      font-size: 18px;
      font-weight: bold;
      flex-shrink: 0;
    `;
    notification.appendChild(icon);

    // Message
    const messageEl = document.createElement('div');
    messageEl.textContent = message;
    messageEl.style.cssText = `
      flex: 1;
      line-height: 1.4;
    `;
    notification.appendChild(messageEl);

    // Click to dismiss
    notification.addEventListener('click', () => {
      const id = Array.from(this.notifications.entries()).find(
        ([_, el]) => el === notification
      )?.[0];
      if (id) this.remove(id);
    });

    return notification;
  }

  /**
   * Remove a notification by ID
   */
  public remove(id: string): void {
    const notification = this.notifications.get(id);
    if (!notification) return;

    // Trigger exit animation
    notification.style.transform = 'translateX(400px)';
    notification.style.opacity = '0';

    // Remove from DOM after animation
    setTimeout(() => {
      notification.remove();
      this.notifications.delete(id);
    }, 300);
  }

  /**
   * Show success notification
   */
  public success(message: string, duration?: number): string {
    return this.show(message, 'success', duration);
  }

  /**
   * Show error notification
   */
  public error(message: string, duration?: number): string {
    return this.show(message, 'error', duration);
  }

  /**
   * Show warning notification
   */
  public warning(message: string, duration?: number): string {
    return this.show(message, 'warning', duration);
  }

  /**
   * Show info notification
   */
  public info(message: string, duration?: number): string {
    return this.show(message, 'info', duration);
  }

  /**
   * Clear all notifications
   */
  public clearAll(): void {
    this.notifications.forEach((_, id) => this.remove(id));
  }

  /**
   * Remove the notification system from DOM
   */
  public dispose(): void {
    this.clearAll();
    this.container.remove();
  }
}
