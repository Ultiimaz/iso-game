# Multiplayer Setup Guide

This game now supports multiplayer! Multiple players can connect to a server, see each other, chat, and interact with the world together.

## Quick Start

### 1. Start the Server

```bash
# In one terminal, start the game server
npm run server
```

The server will start on port 8080 by default.

### 2. Start the Game Client

```bash
# In another terminal, start the game client
npm run dev
```

The client will be available at http://localhost:3001

### 3. Connect to Server

1. Press **T** to open the chat
2. Type: `/connect localhost:8080`
3. Press Enter

You should see "✅ Connected as Player" in the chat!

### 4. Test with Multiple Clients

Open multiple browser tabs/windows to http://localhost:3001 and connect each one. You'll be able to:
- **Chat** with other players
- **See** other players' characters moving
- **Share** the same world (trees, rocks, items)

## Chat Commands

- `/connect <ip>:<port>` - Connect to a game server
- `/disconnect` - Disconnect from the server
- `/help` - Show available commands

## Current Features

### ✅ Implemented
- **Chat system** - Real-time messaging between all connected players
- **Connection system** - Connect to any server via /connect command
- **Server infrastructure** - Node.js + Socket.io server with game state management
- **World state sync** - Server generates world and sends to clients
- **Player join/leave** - See when players connect and disconnect

### 🚧 In Progress
- **Remote player rendering** - See other players' characters in the world
- **Player movement sync** - Watch other players move in real-time
- **Object interaction sync** - Share tree chopping, mining, item pickups

### 📋 Planned
- **Inventory sync** - Keep inventories synchronized
- **Trading between players** - Exchange items with other players
- **Server browser** - List of available servers
- **Player authentication** - Login system with saved progress

## Server Configuration

The server is configured in `server/src/server.ts`:

- **Port**: 8080 (or set PORT environment variable)
- **Max Players**: 20 (configurable in GameServer.ts)
- **World Size**: 100x100 tiles
- **Update Rate**: 20Hz (50ms tick)

## Architecture

```
Client (Browser)          Server (Node.js)
┌─────────────┐          ┌──────────────┐
│   Game.ts   │          │ GameServer   │
│             │          │              │
│ NetworkMgr ◄──Socket──►│ ClientMgr    │
│             │          │              │
│  ChatUI    │          │  GameState   │
└─────────────┘          └──────────────┘
```

### Client Components

- **NetworkManager** (`src/network/NetworkManager.ts`) - Socket.io wrapper
- **ChatUI** (`src/ui/ChatUI.ts`) - In-game chat interface
- **NetworkProtocol** (`src/network/NetworkProtocol.ts`) - Shared message types

### Server Components

- **server.ts** (`server/src/server.ts`) - Express + Socket.io server entry point
- **GameServer** (`server/src/GameServer.ts`) - Game logic and player management
- **GameState** (`server/src/GameState.ts`) - World state (tiles, objects, items)

## Development

### Running in Development

```bash
# Terminal 1: Run the server with hot-reload
npm run server

# Terminal 2: Run the client with Vite
npm run dev
```

### Building for Production

```bash
# Build the server
npm run server:build

# Build the client
npm run build

# Run production server
npm run server:start
```

### Server Health Check

The server exposes a health endpoint:

```bash
curl http://localhost:8080/health
```

Returns:
```json
{
  "status": "ok",
  "players": 2,
  "uptime": 123.45
}
```

## Network Protocol

All messages use Socket.io events defined in `NetworkProtocol.ts`:

### Connection
- `connect` - Client sends player name and version
- `connected` - Server responds with player ID and world state
- `disconnect` - Player disconnects

### Chat
- `chat_message` - Send/receive chat messages

### Players
- `player_join` - New player connected
- `player_leave` - Player disconnected
- `player_move` - Player position update
- `player_update` - Broadcast player state

### World
- `world_state` - Initial world data
- `object_destroyed` - Object removed (tree chopped, etc.)
- `item_dropped` - Item spawned in world
- `item_picked_up` - Item collected

## Troubleshooting

### Cannot Connect to Server

1. Check server is running: `curl http://localhost:8080/health`
2. Check console for errors
3. Try refreshing the page

### Chat Not Opening

- Make sure you're pressing **T** (not while in another text field)
- Check console for errors
- Refresh the page

### Players Not Syncing

- This feature is still in development
- Check the todo list in source code for progress

## Next Steps

To complete the multiplayer implementation:

1. **RemotePlayer class** - Render other players' characters
2. **Position interpolation** - Smooth movement between updates
3. **Object sync** - Synchronize tree chopping, mining, etc.
4. **Inventory sync** - Keep inventories in sync
5. **Name tags** - Show player names above characters

See the todo list in source code for detailed progress tracking.

## Contributing

When adding new multiplayer features:

1. Update `NetworkProtocol.ts` with new message types
2. Handle messages in `GameServer.ts` (server)
3. Handle messages in `NetworkManager.ts` (client)
4. Update this README with new features

Happy coding! 🎮
