import { Server as SocketIOServer, Socket } from 'socket.io';
import {
  MessageType,
  ConnectMessage,
  ConnectedMessage,
  ChatMessage,
  PlayerJoinMessage,
  PlayerLeaveMessage,
  PlayerMoveMessage,
  PlayerUpdateMessage,
  PlayerData,
  InteractObjectMessage,
  ObjectDestroyedMessage,
  ItemDroppedMessage,
  ItemPickupMessage,
  ItemPickedUpMessage,
  ErrorMessage,
} from './NetworkProtocol';
import { GameState } from './GameState';

interface ConnectedPlayer {
  socket: Socket;
  playerId: string;
  playerName: string;
  x: number;
  z: number;
  animation: string;
}

/**
 * GameServer handles game logic and player management
 */
export class GameServer {
  private io: SocketIOServer;
  private gameState: GameState;
  private players: Map<string, ConnectedPlayer> = new Map();
  private maxPlayers: number = 20;

  constructor(io: SocketIOServer) {
    this.io = io;
    this.gameState = new GameState(100, 100);

    console.log('🌍 Generating world...');
    this.gameState.generateWorld();
    console.log(`✅ World generated (seed: ${this.gameState.getSeed()})`);

    this.setupSocketHandlers();
    this.startGameLoop();
  }

  /**
   * Setup Socket.IO event handlers
   */
  private setupSocketHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`🔌 New connection: ${socket.id}`);

      // Handle connect message
      socket.on(MessageType.CONNECT, (data: ConnectMessage) => {
        console.log(`📥 Received connect message from ${socket.id}:`, data);
        this.handlePlayerConnect(socket, data);
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        this.handlePlayerDisconnect(socket);
      });

      // Handle chat messages
      socket.on(MessageType.CHAT_MESSAGE, (data: { message: string }) => {
        this.handleChatMessage(socket, data.message);
      });

      // Handle player movement
      socket.on(MessageType.PLAYER_MOVE, (data: PlayerMoveMessage) => {
        this.handlePlayerMove(socket, data);
      });

      // Handle object interaction
      socket.on(MessageType.INTERACT_OBJECT, (data: InteractObjectMessage) => {
        this.handleObjectInteraction(socket, data);
      });

      // Handle item pickup
      socket.on(MessageType.ITEM_PICKUP, (data: ItemPickupMessage) => {
        this.handleItemPickup(socket, data);
      });
    });
  }

  /**
   * Handle player connection
   */
  private handlePlayerConnect(socket: Socket, data: ConnectMessage): void {
    // Check if server is full
    if (this.players.size >= this.maxPlayers) {
      const error: ErrorMessage = {
        code: 'SERVER_FULL',
        message: 'Server is full',
      };
      socket.emit(MessageType.ERROR, error);
      socket.disconnect();
      return;
    }

    const playerId = socket.id;
    const playerName = data.playerName || 'Player';

    // Find spawn position
    let spawnX: number;
    let spawnZ: number;

    if (this.players.size > 0) {
      // Spawn near a random existing player
      const existingPlayers = Array.from(this.players.values());
      const randomPlayer = existingPlayers[Math.floor(Math.random() * existingPlayers.length)];

      // Spawn within 3-8 tiles of the random player
      const distance = 3 + Math.floor(Math.random() * 6); // 3 to 8
      const angle = Math.random() * Math.PI * 2; // Random direction
      spawnX = Math.round(randomPlayer.x + Math.cos(angle) * distance);
      spawnZ = Math.round(randomPlayer.z + Math.sin(angle) * distance);

      console.log(`📍 Spawning ${playerName} near ${randomPlayer.playerName} at (${spawnX}, ${spawnZ})`);
    } else {
      // First player: spawn near center of map
      spawnX = Math.floor(Math.random() * 10) - 5; // -5 to 5
      spawnZ = Math.floor(Math.random() * 10) - 5;

      console.log(`📍 Spawning first player ${playerName} at center (${spawnX}, ${spawnZ})`);
    }

    // Add player
    const player: ConnectedPlayer = {
      socket,
      playerId,
      playerName,
      x: spawnX,
      z: spawnZ,
      animation: 'idle',
    };
    this.players.set(playerId, player);

    console.log(`👤 ${playerName} connected (${this.players.size}/${this.maxPlayers} players)`);

    // Send connected message with world state
    const connectedMsg: ConnectedMessage = {
      playerId,
      playerName,
      worldState: this.gameState.serialize(),
      players: this.getOtherPlayers(playerId),
    };
    console.log(`📤 Sending CONNECTED message to ${playerId}`);
    socket.emit(MessageType.CONNECTED, connectedMsg);
    console.log(`✅ CONNECTED message sent`);

    // Broadcast to other players that new player joined
    const joinMsg: PlayerJoinMessage = {
      player: {
        playerId,
        playerName,
        x: spawnX,
        z: spawnZ,
        animation: 'idle',
      },
    };
    console.log(`📢 Broadcasting PLAYER_JOIN to other players`);
    socket.broadcast.emit(MessageType.PLAYER_JOIN, joinMsg);
    console.log(`✅ PLAYER_JOIN broadcast sent`);
  }

  /**
   * Handle player disconnection
   */
  private handlePlayerDisconnect(socket: Socket): void {
    const player = this.players.get(socket.id);
    if (!player) return;

    console.log(`👤 ${player.playerName} disconnected (${this.players.size - 1}/${this.maxPlayers} players)`);

    // Remove player
    this.players.delete(socket.id);

    // Broadcast to other players
    const leaveMsg: PlayerLeaveMessage = {
      playerId: socket.id,
    };
    socket.broadcast.emit(MessageType.PLAYER_LEAVE, leaveMsg);
  }

  /**
   * Handle chat message
   */
  private handleChatMessage(socket: Socket, message: string): void {
    const player = this.players.get(socket.id);
    if (!player) return;

    // Broadcast chat message to all players
    const chatMsg: ChatMessage = {
      playerId: player.playerId,
      playerName: player.playerName,
      message,
      timestamp: Date.now(),
    };

    this.io.emit(MessageType.CHAT_MESSAGE, chatMsg);
    console.log(`💬 ${player.playerName}: ${message}`);
  }

  /**
   * Handle player movement
   */
  private handlePlayerMove(socket: Socket, data: PlayerMoveMessage): void {
    const player = this.players.get(socket.id);
    if (!player) return;

    // Update player position
    player.x = data.x;
    player.z = data.z;
    player.animation = data.animation;

    // Broadcast to other players
    const updateMsg: PlayerUpdateMessage = {
      playerId: player.playerId,
      x: data.x,
      z: data.z,
      animation: data.animation,
    };

    socket.broadcast.emit(MessageType.PLAYER_UPDATE, updateMsg);
  }

  /**
   * Handle object interaction (chopping, mining)
   */
  private handleObjectInteraction(socket: Socket, data: InteractObjectMessage): void {
    const player = this.players.get(socket.id);
    if (!player) return;

    // Check if player is adjacent to object
    const distance = Math.abs(player.x - data.x) + Math.abs(player.z - data.z);
    if (distance > 2) {
      console.log(`❌ ${player.playerName} too far from object at (${data.x}, ${data.z})`);
      return;
    }

    // Check if object exists
    const object = this.gameState.getObject(data.x, data.z);
    if (!object) {
      console.log(`❌ No object at (${data.x}, ${data.z})`);
      return;
    }

    console.log(`🪓 ${player.playerName} ${data.action} ${object.type} at (${data.x}, ${data.z})`);

    // Simulate chopping/mining time (2 seconds)
    setTimeout(() => {
      // Remove object
      this.gameState.removeObject(data.x, data.z);

      // Broadcast object destroyed
      const destroyMsg: ObjectDestroyedMessage = {
        x: data.x,
        z: data.z,
        objectType: object.type,
      };
      this.io.emit(MessageType.OBJECT_DESTROYED, destroyMsg);

      // Drop item based on object type
      let itemType = '';
      if (object.type === 'tree') itemType = 'wood';
      else if (object.type === 'rock') itemType = 'stone';
      else if (object.type === 'boulder') itemType = 'stone';

      if (itemType) {
        this.gameState.addDroppedItem(data.x, data.z, itemType);

        const itemMsg: ItemDroppedMessage = {
          x: data.x,
          z: data.z,
          itemType,
        };
        this.io.emit(MessageType.ITEM_DROPPED, itemMsg);
      }
    }, 2000);
  }

  /**
   * Handle item pickup
   */
  private handleItemPickup(socket: Socket, data: ItemPickupMessage): void {
    const player = this.players.get(socket.id);
    if (!player) return;

    // Check if player is on the tile
    const distance = Math.abs(player.x - data.x) + Math.abs(player.z - data.z);
    if (distance > 1) {
      console.log(`❌ ${player.playerName} too far from item at (${data.x}, ${data.z})`);
      return;
    }

    // Check if item exists
    const item = this.gameState.getDroppedItem(data.x, data.z);
    if (!item) {
      console.log(`❌ No item at (${data.x}, ${data.z})`);
      return;
    }

    console.log(`✅ ${player.playerName} picked up ${item.itemType} at (${data.x}, ${data.z})`);

    // Remove item
    this.gameState.removeDroppedItem(data.x, data.z);

    // Broadcast item picked up
    const pickupMsg: ItemPickedUpMessage = {
      x: data.x,
      z: data.z,
      itemType: item.itemType,
      playerId: player.playerId,
    };
    this.io.emit(MessageType.ITEM_PICKED_UP, pickupMsg);
  }

  /**
   * Get other players (excluding specified player)
   */
  private getOtherPlayers(excludePlayerId: string): PlayerData[] {
    const players: PlayerData[] = [];

    for (const [playerId, player] of this.players.entries()) {
      if (playerId !== excludePlayerId) {
        players.push({
          playerId: player.playerId,
          playerName: player.playerName,
          x: player.x,
          z: player.z,
          animation: player.animation as any,
        });
      }
    }

    return players;
  }

  /**
   * Start game loop for periodic updates
   */
  private startGameLoop(): void {
    setInterval(() => {
      // Periodic updates can go here
      // For now, we're using event-driven updates only
    }, 50); // 20Hz
  }

  /**
   * Get player count
   */
  public getPlayerCount(): number {
    return this.players.size;
  }
}
