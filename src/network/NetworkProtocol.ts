/**
 * Network Protocol - Shared message types between client and server
 */

// ============================================================================
// MESSAGE TYPES
// ============================================================================

export enum MessageType {
  // Connection
  CONNECT = 'game:connect',
  CONNECTED = 'game:connected',
  DISCONNECT = 'game:disconnect',

  // Chat
  CHAT_MESSAGE = 'chat_message',

  // Player
  PLAYER_JOIN = 'player_join',
  PLAYER_LEAVE = 'player_leave',
  PLAYER_UPDATE = 'player_update',
  PLAYER_MOVE = 'player_move',

  // World
  WORLD_STATE = 'world_state',

  // Objects
  INTERACT_OBJECT = 'interact_object',
  OBJECT_UPDATE = 'object_update',
  OBJECT_DESTROYED = 'object_destroyed',

  // Items
  ITEM_DROPPED = 'item_dropped',
  ITEM_PICKUP = 'item_pickup',
  ITEM_PICKED_UP = 'item_picked_up',

  // Inventory
  INVENTORY_UPDATE = 'inventory_update',

  // Error
  ERROR = 'error',
}

// ============================================================================
// CONNECTION MESSAGES
// ============================================================================

export interface ConnectMessage {
  playerName: string;
  version: string;
}

export interface ConnectedMessage {
  playerId: string;
  playerName: string;
  worldState: WorldStateData;
  players: PlayerData[];
}

// ============================================================================
// CHAT MESSAGES
// ============================================================================

export interface ChatMessage {
  playerId: string;
  playerName: string;
  message: string;
  timestamp: number;
}

// ============================================================================
// PLAYER MESSAGES
// ============================================================================

export interface PlayerData {
  playerId: string;
  playerName: string;
  x: number;
  z: number;
  animation: PlayerAnimation;
}

export interface PlayerJoinMessage {
  player: PlayerData;
}

export interface PlayerLeaveMessage {
  playerId: string;
}

export interface PlayerMoveMessage {
  x: number;
  z: number;
  animation: PlayerAnimation;
}

export interface PlayerUpdateMessage {
  playerId: string;
  x: number;
  z: number;
  animation: PlayerAnimation;
}

export type PlayerAnimation = 'idle' | 'walking' | 'chopping' | 'mining';

// ============================================================================
// WORLD MESSAGES
// ============================================================================

export interface WorldStateData {
  seed: number;
  width: number;
  height: number;
  tiles: TileData[];
  objects: ObjectData[];
  droppedItems: DroppedItemData[];
}

export interface TileData {
  x: number;
  z: number;
  type: string;
  height: number;
}

export interface ObjectData {
  x: number;
  z: number;
  type: string;
  metadata?: any;
}

export interface DroppedItemData {
  x: number;
  z: number;
  itemType: string;
}

// ============================================================================
// OBJECT INTERACTION MESSAGES
// ============================================================================

export interface InteractObjectMessage {
  x: number;
  z: number;
  action: InteractionAction;
}

export interface ObjectUpdateMessage {
  x: number;
  z: number;
  state: any;
}

export interface ObjectDestroyedMessage {
  x: number;
  z: number;
  objectType: string;
}

export type InteractionAction = 'chop' | 'mine' | 'interact';

// ============================================================================
// ITEM MESSAGES
// ============================================================================

export interface ItemDroppedMessage {
  x: number;
  z: number;
  itemType: string;
}

export interface ItemPickupMessage {
  x: number;
  z: number;
}

export interface ItemPickedUpMessage {
  x: number;
  z: number;
  itemType: string;
  playerId: string;
}

// ============================================================================
// INVENTORY MESSAGES
// ============================================================================

export interface InventoryUpdateMessage {
  inventory: InventoryItem[];
}

export interface InventoryItem {
  type: string;
  count: number;
}

// ============================================================================
// ERROR MESSAGES
// ============================================================================

export interface ErrorMessage {
  code: string;
  message: string;
}

// ============================================================================
// HELPER TYPES
// ============================================================================

export interface Position {
  x: number;
  z: number;
}
