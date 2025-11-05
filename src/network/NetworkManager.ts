import { io, Socket } from 'socket.io-client';
import {
  MessageType,
  ConnectMessage,
  ConnectedMessage,
  ChatMessage,
  PlayerJoinMessage,
  PlayerLeaveMessage,
  PlayerUpdateMessage,
  PlayerMoveMessage,
  ObjectDestroyedMessage,
  ItemDroppedMessage,
  ItemPickedUpMessage,
  WorldStateData,
  PlayerData,
  ErrorMessage,
} from './NetworkProtocol';

/**
 * NetworkManager handles client-side Socket.IO communication
 */
export class NetworkManager {
  private socket: Socket | null = null;
  private connected: boolean = false;
  private playerId: string | null = null;
  private playerName: string = 'Player';

  // Callbacks
  private onConnectedCallback: ((data: ConnectedMessage) => void) | null = null;
  private onDisconnectedCallback: (() => void) | null = null;
  private onChatMessageCallback: ((data: ChatMessage) => void) | null = null;
  private onPlayerJoinCallback: ((data: PlayerJoinMessage) => void) | null = null;
  private onPlayerLeaveCallback: ((data: PlayerLeaveMessage) => void) | null = null;
  private onPlayerUpdateCallback: ((data: PlayerUpdateMessage) => void) | null = null;
  private onObjectDestroyedCallback: ((data: ObjectDestroyedMessage) => void) | null = null;
  private onItemDroppedCallback: ((data: ItemDroppedMessage) => void) | null = null;
  private onItemPickedUpCallback: ((data: ItemPickedUpMessage) => void) | null = null;
  private onErrorCallback: ((data: ErrorMessage) => void) | null = null;

  constructor(playerName: string = 'Player') {
    this.playerName = playerName;
  }

  /**
   * Connect to game server
   */
  public connect(host: string, port: number): void {
    if (this.connected) {
      console.warn('Already connected to server');
      return;
    }

    const url = `http://${host}:${port}`;
    console.log(`🔌 Connecting to ${url}...`);

    this.socket = io(url, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.setupEventListeners();
  }

  /**
   * Disconnect from server
   */
  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
      this.playerId = null;
      console.log('🔌 Disconnected from server');
    }
  }

  /**
   * Setup Socket.IO event listeners
   */
  private setupEventListeners(): void {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('✅ Socket connected');

      // Send connect message now that socket is connected
      const connectMsg: ConnectMessage = {
        playerName: this.playerName,
        version: '1.0.0',
      };
      this.socket!.emit(MessageType.CONNECT, connectMsg);
      console.log('📤 Sent connect message');
    });

    console.log(`👂 Listening for event: ${MessageType.CONNECTED}`);
    this.socket.on(MessageType.CONNECTED, (data: ConnectedMessage) => {
      console.log(`📥 Received CONNECTED message:`, data);
      console.log(`✅ Connected to server as ${data.playerName} (ID: ${data.playerId})`);
      this.connected = true;
      this.playerId = data.playerId;
      if (this.onConnectedCallback) {
        this.onConnectedCallback(data);
      }
    });

    this.socket.on('disconnect', (reason: string) => {
      console.log(`🔌 Disconnected: ${reason}`);
      this.connected = false;
      this.playerId = null;
      if (this.onDisconnectedCallback) {
        this.onDisconnectedCallback();
      }
    });

    this.socket.on('connect_error', (error: Error) => {
      console.error('❌ Connection error:', error.message);
      if (this.onErrorCallback) {
        this.onErrorCallback({
          code: 'CONNECTION_ERROR',
          message: `Failed to connect: ${error.message}`,
        });
      }
    });

    // Debug: log all incoming events
    this.socket.onAny((eventName, ...args) => {
      console.log(`🔔 Received event: ${eventName}`, args);
    });

    // Chat messages
    this.socket.on(MessageType.CHAT_MESSAGE, (data: ChatMessage) => {
      if (this.onChatMessageCallback) {
        this.onChatMessageCallback(data);
      }
    });

    // Player events
    this.socket.on(MessageType.PLAYER_JOIN, (data: PlayerJoinMessage) => {
      console.log(`👤 Player joined: ${data.player.playerName}`);
      if (this.onPlayerJoinCallback) {
        this.onPlayerJoinCallback(data);
      }
    });

    this.socket.on(MessageType.PLAYER_LEAVE, (data: PlayerLeaveMessage) => {
      console.log(`👤 Player left: ${data.playerId}`);
      if (this.onPlayerLeaveCallback) {
        this.onPlayerLeaveCallback(data);
      }
    });

    this.socket.on(MessageType.PLAYER_UPDATE, (data: PlayerUpdateMessage) => {
      if (this.onPlayerUpdateCallback) {
        this.onPlayerUpdateCallback(data);
      }
    });

    // Object events
    this.socket.on(MessageType.OBJECT_DESTROYED, (data: ObjectDestroyedMessage) => {
      console.log(`🪓 Object destroyed at (${data.x}, ${data.z})`);
      if (this.onObjectDestroyedCallback) {
        this.onObjectDestroyedCallback(data);
      }
    });

    // Item events
    this.socket.on(MessageType.ITEM_DROPPED, (data: ItemDroppedMessage) => {
      console.log(`📦 Item dropped at (${data.x}, ${data.z}): ${data.itemType}`);
      if (this.onItemDroppedCallback) {
        this.onItemDroppedCallback(data);
      }
    });

    this.socket.on(MessageType.ITEM_PICKED_UP, (data: ItemPickedUpMessage) => {
      console.log(`✅ Item picked up at (${data.x}, ${data.z})`);
      if (this.onItemPickedUpCallback) {
        this.onItemPickedUpCallback(data);
      }
    });

    // Error events
    this.socket.on(MessageType.ERROR, (data: ErrorMessage) => {
      console.error(`❌ Server error: ${data.message}`);
      if (this.onErrorCallback) {
        this.onErrorCallback(data);
      }
    });
  }

  // ============================================================================
  // SEND MESSAGES
  // ============================================================================

  /**
   * Send chat message
   */
  public sendChatMessage(message: string): void {
    if (!this.connected || !this.socket) return;
    this.socket.emit(MessageType.CHAT_MESSAGE, { message });
  }

  /**
   * Send player position update
   */
  public sendPlayerMove(x: number, z: number, animation: string): void {
    if (!this.connected || !this.socket) return;
    const msg: PlayerMoveMessage = { x, z, animation: animation as any };
    this.socket.emit(MessageType.PLAYER_MOVE, msg);
  }

  /**
   * Send object interaction
   */
  public sendInteractObject(x: number, z: number, action: 'chop' | 'mine' | 'interact'): void {
    if (!this.connected || !this.socket) return;
    this.socket.emit(MessageType.INTERACT_OBJECT, { x, z, action });
  }

  /**
   * Send item pickup request
   */
  public sendItemPickup(x: number, z: number): void {
    if (!this.connected || !this.socket) return;
    this.socket.emit(MessageType.ITEM_PICKUP, { x, z });
  }

  // ============================================================================
  // CALLBACKS
  // ============================================================================

  public onConnected(callback: (data: ConnectedMessage) => void): void {
    this.onConnectedCallback = callback;
  }

  public onDisconnected(callback: () => void): void {
    this.onDisconnectedCallback = callback;
  }

  public onChatMessage(callback: (data: ChatMessage) => void): void {
    this.onChatMessageCallback = callback;
  }

  public onPlayerJoin(callback: (data: PlayerJoinMessage) => void): void {
    this.onPlayerJoinCallback = callback;
  }

  public onPlayerLeave(callback: (data: PlayerLeaveMessage) => void): void {
    this.onPlayerLeaveCallback = callback;
  }

  public onPlayerUpdate(callback: (data: PlayerUpdateMessage) => void): void {
    this.onPlayerUpdateCallback = callback;
  }

  public onObjectDestroyed(callback: (data: ObjectDestroyedMessage) => void): void {
    this.onObjectDestroyedCallback = callback;
  }

  public onItemDropped(callback: (data: ItemDroppedMessage) => void): void {
    this.onItemDroppedCallback = callback;
  }

  public onItemPickedUp(callback: (data: ItemPickedUpMessage) => void): void {
    this.onItemPickedUpCallback = callback;
  }

  public onError(callback: (data: ErrorMessage) => void): void {
    this.onErrorCallback = callback;
  }

  // ============================================================================
  // GETTERS
  // ============================================================================

  public isConnected(): boolean {
    return this.connected;
  }

  public getPlayerId(): string | null {
    return this.playerId;
  }

  public getPlayerName(): string {
    return this.playerName;
  }
}
