import { NetworkManager } from '../network/NetworkManager';
import { ChatMessage } from '../network/NetworkProtocol';

/**
 * ChatUI - In-game chat with command support
 * Opens with 'T' key, supports /connect <ip>:<port> command
 */
export class ChatUI {
  private container: HTMLDivElement;
  private messagesContainer: HTMLDivElement;
  private inputContainer: HTMLDivElement;
  private input: HTMLInputElement;
  private networkManager: NetworkManager;
  private isVisible: boolean = false;
  private messages: ChatMessage[] = [];
  private maxMessages: number = 50;

  constructor(networkManager: NetworkManager) {
    this.networkManager = networkManager;

    // Create main container
    this.container = document.createElement('div');
    this.container.style.position = 'fixed';
    this.container.style.bottom = '20px';
    this.container.style.left = '20px';
    this.container.style.width = '400px';
    this.container.style.height = '300px';
    this.container.style.display = 'none'; // Hidden by default
    this.container.style.flexDirection = 'column';
    this.container.style.background = 'rgba(0, 0, 0, 0.8)';
    this.container.style.border = '1px solid rgba(255, 255, 255, 0.2)';
    this.container.style.borderRadius = '8px';
    this.container.style.color = '#f4e4c1';
    this.container.style.fontFamily = 'monospace';
    this.container.style.fontSize = '13px';
    this.container.style.backdropFilter = 'blur(10px)';
    this.container.style.zIndex = '1000';
    this.container.style.overflow = 'hidden';

    // Create messages container (scrollable)
    this.messagesContainer = document.createElement('div');
    this.messagesContainer.style.flex = '1';
    this.messagesContainer.style.overflowY = 'auto';
    this.messagesContainer.style.padding = '10px';
    this.messagesContainer.style.display = 'flex';
    this.messagesContainer.style.flexDirection = 'column';
    this.messagesContainer.style.gap = '4px';

    // Scrollbar styling
    this.messagesContainer.style.scrollbarWidth = 'thin';
    this.messagesContainer.style.scrollbarColor = '#8b6914 rgba(0,0,0,0.3)';

    // Create input container
    this.inputContainer = document.createElement('div');
    this.inputContainer.style.padding = '10px';
    this.inputContainer.style.borderTop = '1px solid rgba(255, 255, 255, 0.1)';
    this.inputContainer.style.display = 'flex';
    this.inputContainer.style.gap = '8px';
    this.inputContainer.style.alignItems = 'center';

    // Create input field
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.placeholder = 'Type message or /connect <ip>:<port>';
    this.input.style.flex = '1';
    this.input.style.background = 'rgba(255, 255, 255, 0.1)';
    this.input.style.border = '1px solid rgba(255, 255, 255, 0.2)';
    this.input.style.borderRadius = '4px';
    this.input.style.padding = '6px 10px';
    this.input.style.color = '#f4e4c1';
    this.input.style.fontFamily = 'monospace';
    this.input.style.fontSize = '13px';
    this.input.style.outline = 'none';

    // Input focus styling
    this.input.addEventListener('focus', () => {
      this.input.style.background = 'rgba(255, 255, 255, 0.15)';
      this.input.style.borderColor = '#8b6914';
    });

    this.input.addEventListener('blur', () => {
      this.input.style.background = 'rgba(255, 255, 255, 0.1)';
      this.input.style.borderColor = 'rgba(255, 255, 255, 0.2)';
    });

    // Handle input submission
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleSubmit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.hide();
      }
    });

    // Stop propagation of key events when chat is focused
    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation();
    });

    // Assemble UI
    this.inputContainer.appendChild(this.input);
    this.container.appendChild(this.messagesContainer);
    this.container.appendChild(this.inputContainer);
    document.body.appendChild(this.container);

    // Setup network callbacks
    this.setupNetworkCallbacks();

    // Add welcome message
    this.addSystemMessage('Press T to open chat. Type /connect <ip>:<port> to join a server.');
  }

  /**
   * Setup network event callbacks
   */
  private setupNetworkCallbacks(): void {
    this.networkManager.onChatMessage((data: ChatMessage) => {
      this.addChatMessage(data);
    });

    this.networkManager.onConnected((data) => {
      this.addSystemMessage(`✅ Connected as ${data.playerName}`);
      this.addSystemMessage(`Server has ${data.players.length} other player(s) online`);
    });

    this.networkManager.onDisconnected(() => {
      this.addSystemMessage('🔌 Disconnected from server');
    });

    this.networkManager.onError((error) => {
      this.addSystemMessage(`❌ ${error.message}`);
    });

    this.networkManager.onPlayerJoin((data) => {
      this.addSystemMessage(`👤 ${data.player.playerName} joined the game`);
    });

    this.networkManager.onPlayerLeave((data) => {
      this.addSystemMessage(`👤 Player ${data.playerId} left the game`);
    });
  }

  /**
   * Handle message submission
   */
  private handleSubmit(): void {
    const message = this.input.value.trim();
    if (!message) return;

    // Check if it's a command
    if (message.startsWith('/')) {
      this.handleCommand(message);
    } else {
      // Regular chat message
      if (this.networkManager.isConnected()) {
        this.networkManager.sendChatMessage(message);
      } else {
        this.addSystemMessage('❌ Not connected to a server. Use /connect <ip>:<port>');
      }
    }

    // Clear input
    this.input.value = '';
  }

  /**
   * Handle slash commands
   */
  private handleCommand(command: string): void {
    const parts = command.split(' ');
    const cmd = parts[0].toLowerCase();

    switch (cmd) {
      case '/connect':
        if (parts.length < 2) {
          this.addSystemMessage('❌ Usage: /connect <ip>:<port>');
          this.addSystemMessage('   Example: /connect localhost:8080');
          return;
        }

        const address = parts[1];
        const [host, portStr] = address.split(':');
        const port = parseInt(portStr, 10);

        if (!host || !port || isNaN(port)) {
          this.addSystemMessage('❌ Invalid format. Use: /connect <ip>:<port>');
          return;
        }

        // Validate port range
        if (port < 1 || port > 65535) {
          this.addSystemMessage('❌ Invalid port number. Must be between 1 and 65535');
          return;
        }

        this.addSystemMessage(`🔌 Connecting to ${host}:${port}...`);
        this.networkManager.connect(host, port);
        break;

      case '/disconnect':
        if (!this.networkManager.isConnected()) {
          this.addSystemMessage('❌ Not connected to a server');
          return;
        }
        this.networkManager.disconnect();
        this.addSystemMessage('🔌 Disconnected from server');
        break;

      case '/help':
        this.addSystemMessage('📖 Available commands:');
        this.addSystemMessage('  /connect <ip>:<port> - Connect to a server');
        this.addSystemMessage('  /disconnect - Disconnect from server');
        this.addSystemMessage('  /help - Show this help message');
        break;

      default:
        this.addSystemMessage(`❌ Unknown command: ${cmd}. Type /help for available commands`);
        break;
    }
  }

  /**
   * Add a chat message
   */
  private addChatMessage(data: ChatMessage): void {
    const messageEl = document.createElement('div');
    messageEl.style.padding = '4px 8px';
    messageEl.style.borderRadius = '4px';
    messageEl.style.background = 'rgba(255, 255, 255, 0.05)';
    messageEl.style.wordWrap = 'break-word';

    // Format timestamp
    const time = new Date(data.timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Player name with color
    const nameColor = this.getPlayerColor(data.playerId);

    messageEl.innerHTML = `
      <span style="color: #888; font-size: 11px;">[${time}]</span>
      <span style="color: ${nameColor}; font-weight: bold;"> ${this.escapeHtml(data.playerName)}:</span>
      <span style="color: #f4e4c1;"> ${this.escapeHtml(data.message)}</span>
    `;

    this.messagesContainer.appendChild(messageEl);
    this.scrollToBottom();

    // Limit messages
    this.messages.push(data);
    if (this.messages.length > this.maxMessages) {
      this.messages.shift();
      this.messagesContainer.removeChild(this.messagesContainer.firstChild!);
    }
  }

  /**
   * Add a system message
   */
  public addSystemMessage(message: string): void {
    const messageEl = document.createElement('div');
    messageEl.style.padding = '4px 8px';
    messageEl.style.color = '#aaa';
    messageEl.style.fontStyle = 'italic';
    messageEl.style.fontSize = '12px';
    messageEl.style.wordWrap = 'break-word';
    messageEl.textContent = message;

    this.messagesContainer.appendChild(messageEl);
    this.scrollToBottom();

    // Remove old messages if too many
    while (this.messagesContainer.children.length > this.maxMessages) {
      this.messagesContainer.removeChild(this.messagesContainer.firstChild!);
    }
  }

  /**
   * Get color for player based on ID
   */
  private getPlayerColor(playerId: string): string {
    // Generate consistent color from player ID
    let hash = 0;
    for (let i = 0; i < playerId.length; i++) {
      hash = playerId.charCodeAt(i) + ((hash << 5) - hash);
    }

    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 60%)`;
  }

  /**
   * Escape HTML to prevent XSS
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Scroll to bottom of messages
   */
  private scrollToBottom(): void {
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  /**
   * Show chat
   */
  public show(): void {
    this.isVisible = true;
    this.container.style.display = 'flex';
    this.input.focus();
  }

  /**
   * Hide chat
   */
  public hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    this.input.blur();
  }

  /**
   * Toggle chat visibility
   */
  public toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * Check if chat is visible
   */
  public isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Focus input
   */
  public focusInput(): void {
    this.input.focus();
  }

  /**
   * Cleanup
   */
  public dispose(): void {
    document.body.removeChild(this.container);
  }
}
