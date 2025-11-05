# Implementation Guide: Crafting & Villages System

This document provides a comprehensive overview of the crafting system, villages, NPCs, and interior dimensions implemented in the game.

---

## Phase 1: Crafting System ✅

### Overview
Complete crafting system with recipe management, workbench requirements, and UI integration.

### Files Created/Modified:

#### 1. **src/systems/CraftingSystem.ts** (NEW)
- **Purpose**: Manages crafting recipes and logic
- **Features**:
  - 12 recipes across 4 categories (tools, materials, furniture, food)
  - Recipe validation (ingredient checks, workbench requirements)
  - Crafting execution (consumes ingredients, adds outputs)

**Key Recipes**:
- **Tools**: Wooden/Stone Axes, Wooden/Stone Pickaxes
- **Materials**: Planks (4x from 1 wood), Stone Bricks (2x from 2 stone)
- **Furniture**: Workbench, Chair, Table, Bed
- **Food**: Cooked Meat, Bread

```typescript
// Example usage
const craftingSystem = new CraftingSystem();
const canCraft = craftingSystem.canCraft(recipe, inventory, atWorkbench);
craftingSystem.craft(recipe, inventory, atWorkbench);
```

#### 2. **src/systems/Inventory.ts** (UPDATED)
- Added new ItemType enums for all craftable items
- Added complete metadata (names, descriptions, max stack sizes)
- Added `getItem()` method for crafting validation

#### 3. **src/ui/CraftingUI.ts** (NEW)
- **Purpose**: HTML overlay for crafting interface
- **Features**:
  - Fantasy-themed dark wood aesthetic
  - Category tabs (Tools, Materials, Furniture, Food)
  - Recipe cards showing ingredients and craftability
  - Real-time inventory checking with color-coded ingredients
  - Workbench requirement detection

**Usage**:
- Press **C** to open crafting UI anywhere (basic recipes only)
- Click workbench when adjacent to access advanced recipes
- **ESC** to close

#### 4. **src/entities/GameObject.ts** (UPDATED)
- Added `WORKBENCH` to GameObjectType enum
- Created detailed workbench visual:
  - Wooden table with 4 legs
  - Decorative hammer and plank on top
  - Blocks movement (has collision)
  - Interactable
- Made workbench clickable for opening crafting UI

### Testing:
1. Start new game (workbench spawns at 3, 0)
2. You get 20 wood, 10 stone, 5 food, 15 grass
3. Press **C** to open crafting UI
4. Craft planks from wood
5. Walk to workbench and click it for advanced recipes

---

## Phase 2: Village Generation ✅

### Overview
Procedural village generation with buildings, walls, and doors.

### Files Created/Modified:

#### 1. **src/world/Village.ts** (NEW)
- **Purpose**: Village data structure
- **Features**:
  - Stores village center, radius, buildings
  - Building types: house, trading_post, workshop
  - Door position tracking
  - Interior flags

```typescript
export interface Building {
  type: 'house' | 'trading_post' | 'workshop';
  x: number;
  z: number;
  width: number;
  depth: number;
  doorX: number;
  doorZ: number;
  hasInterior: boolean;
}
```

#### 2. **src/world/VillageGenerator.ts** (NEW)
- **Purpose**: Generates villages in the world
- **Features**:
  - Generates 2-3 villages per world
  - 3-7 buildings per village
  - Always includes one trading post
  - Ensures minimum distance between villages (30 tiles)
  - Places buildings around village center
  - Validates terrain suitability (grass only)

**Algorithm**:
1. Find suitable village locations (flat grassland)
2. Place trading post at village center
3. Add houses in circular pattern around center
4. Validate each building placement

#### 3. **src/entities/GameObject.ts** (UPDATED)
- Added `WALL` and `DOOR` types
- **Wall visual**: Brown wood with blue glass window
- **Door visual**: Brown frame with golden door and handle
- Walls block movement, doors don't
- Doors are interactable

### Village Layout:
```
Village Structure (3x3 building):
┌─────────┐
│ W W D W │  W = Wall
│ W     W │  D = Door
│ W     W │  . = Empty floor
└─────────┘
```

### Testing:
1. Start new game
2. Villages automatically generate (2-3 per world)
3. Look for brown wooden buildings with blue windows
4. Each village has a trading post in center

---

## Phase 3: Interior Dimension System ✅

### Overview
Separate interior dimensions for houses with black void background and pretty floor tiles.

### Files Created/Modified:

#### 1. **src/world/InteriorManager.ts** (NEW)
- **Purpose**: Manages interior dimensions
- **Features**:
  - Creates 8x8 interior maps
  - Pretty checkerboard floor patterns
  - Furniture placement based on building type
  - Dimension switching (hide/show overworld)
  - Stores multiple interiors (one per building)

**Interior Generation**:
- **Trading Post**: Checkerboard grass/dirt floor, counter (4 workbenches)
- **House**: Checkerboard sand/dirt floor, bed, table

```typescript
// Example usage
interiorManager.enterInterior(scene, buildingId, building, overworldMap);
interiorManager.exitInterior(scene); // Returns to overworld
```

#### 2. **src/Game.ts** (UPDATED)
- Added `interiorManager` property
- Door click handling:
  - Finds building by door position
  - Enters interior dimension
  - Updates tilemap and pathfinder references
  - Moves character to interior entrance
- Exit handling:
  - **ESC** key exits interior
  - Restores overworld
  - Updates all references

### Interior Features:
- 8x8 tile map with decorative patterns
- Stone walls around perimeter
- Exit at position (4, 7)
- Furniture specific to building type
- Black void outside interior (achieved by hiding overworld)

### Testing:
1. Find a village
2. Walk to a door (golden brown with handle)
3. Click door to enter interior
4. Press **ESC** to exit back to overworld

---

## Phase 4: NPCs and Trading System ✅

### Overview
Villager NPCs with trading UI for buying, selling, and special offers.

### Files Created/Modified:

#### 1. **src/entities/Villager.ts** (NEW)
- **Purpose**: NPC character
- **Features**:
  - Similar appearance to player (brown clothing, hat)
  - Gentle bobbing idle animation
  - Stores name and position
  - `isVillager` userData for raycasting

**Visual Differences from Player**:
- Brown clothing (player has blue/red)
- Wears a dark gray hat
- No walking animation (stationary)

#### 2. **src/systems/TradingSystem.ts** (NEW)
- **Purpose**: Manages trade offers
- **Features**:
  - 3 trade categories: buy, sell, special
  - Trade validation (checks inventory)
  - Trade execution (swaps items)

**Default Trade Offers**:
- **Buy from Player**:
  - 5 Wood → 1 Gold
  - 5 Stone → 1 Gold
- **Sell to Player**:
  - 1 Gold → 3 Food
  - 1 Gold → 10 Grass
- **Special Offers**:
  - 2 Gold → 8 Planks

```typescript
const tradingSystem = new TradingSystem();
const offers = tradingSystem.getTradeOffers('general');
tradingSystem.executeTrade(offer, inventory);
```

#### 3. **src/ui/TradingUI.ts** (NEW)
- **Purpose**: HTML overlay for trading
- **Features**:
  - Golden fantasy theme
  - Category tabs (Buy from Player, Sell to Player, Special)
  - Trade cards showing exchange rates
  - Real-time inventory checking
  - Color-coded affordability

**Usage**:
- Click villager when adjacent to open trading UI
- Select category tab
- Click "Trade" button to execute trade
- **ESC** to close

#### 4. **src/input/MousePicker.ts** (UPDATED)
- Added `villagerClickCallback`
- Checks for `isVillager` userData
- Prioritizes villager clicks over object clicks

### NPC Behavior:
- Spawn at village centers
- One villager per village
- Name: "Trader"
- Click to trade (if adjacent)
- Path to villager if not adjacent

### Testing:
1. Find a village
2. Look for NPC with brown clothing and hat
3. Walk adjacent to villager
4. Click villager to open trading UI
5. Trade items (e.g., sell wood for gold, buy food with gold)

---

## Phase 5: Integration ✅

### Game.ts Integration:

#### New Properties:
```typescript
private tradingSystem: TradingSystem;
private tradingUI: TradingUI;
private interiorManager: InteriorManager;
private villages: Village[] = [];
private villagers: Villager[] = [];
```

#### New Methods:
- `generateVillages()`: Generates villages in world
- `spawnVillager()`: Creates villager NPC
- `handleVillagerClick()`: Opens trading UI
- `handleDoorClick()`: Enters interior
- `enterInterior()`: Switches to interior dimension
- `exitInterior()`: Returns to overworld

#### Updated Methods:
- `onKeyDown()`: Added ESC for exiting interiors
- `update()`: Added villager animation updates
- `onObjectClick()`: Added door and workbench handling
- `setupMousePicker()`: Added villager click callback

### main.ts Integration:
```typescript
// Generate villages (only for new games)
if (!saveData) {
  game.generateVillages(50, 50, tileMap.getWorldSeed());
}
```

### Keyboard Shortcuts:
- **C**: Toggle crafting UI
- **ESC**: Close UI or exit interior
- **S**: Save game
- **L**: Load game
- **I**: View inventory

---

## Complete Feature Summary

### Crafting System:
- ✅ 12 recipes across 4 categories
- ✅ Workbench requirement for advanced recipes
- ✅ Beautiful crafting UI with category tabs
- ✅ Real-time inventory checking
- ✅ Color-coded ingredient display
- ✅ Workbench GameObject with detailed visual

### Villages:
- ✅ Procedural generation (2-3 villages per world)
- ✅ 3-7 buildings per village
- ✅ Trading post in village center
- ✅ Houses with interiors
- ✅ Wooden walls with windows
- ✅ Doors with handles

### Interiors:
- ✅ 8x8 interior maps
- ✅ Pretty checkerboard floor patterns
- ✅ Furniture placement
- ✅ Dimension switching
- ✅ Black void background
- ✅ ESC to exit

### NPCs & Trading:
- ✅ Villager entities with idle animations
- ✅ Clickable interaction
- ✅ Trading UI with 3 categories
- ✅ Buy/Sell/Special offer system
- ✅ Gold currency
- ✅ Trade validation and execution

---

## Files Summary

### New Files Created (10):
1. `src/systems/CraftingSystem.ts` - Crafting logic
2. `src/ui/CraftingUI.ts` - Crafting interface
3. `src/world/Village.ts` - Village data structure
4. `src/world/VillageGenerator.ts` - Village generation
5. `src/world/InteriorManager.ts` - Interior dimensions
6. `src/entities/Villager.ts` - NPC entity
7. `src/systems/TradingSystem.ts` - Trading logic
8. `src/ui/TradingUI.ts` - Trading interface

### Files Modified (6):
1. `src/systems/Inventory.ts` - Added new items
2. `src/entities/GameObject.ts` - Added workbench, walls, doors
3. `src/Game.ts` - Integrated all systems
4. `src/main.ts` - Added village generation
5. `src/input/MousePicker.ts` - Added villager click detection

---

## How to Play

### Starting the Game:
1. Run `npm run dev`
2. Open http://localhost:3000/
3. New game starts with:
   - 20 wood, 10 stone, 5 food, 15 grass
   - Test workbench at (3, 0)
   - 2-3 villages generated

### Crafting:
1. Press **C** to open crafting UI (basic recipes)
2. Craft planks from wood
3. Walk to workbench and click it (advanced recipes)
4. Craft tools, furniture, and food

### Villages:
1. Explore world to find villages
2. Look for brown wooden buildings
3. Click doors to enter houses
4. Press **ESC** to exit

### Trading:
1. Find villager at village center
2. Walk adjacent to villager
3. Click villager to open trading UI
4. Sell resources for gold
5. Buy items with gold

### Tips:
- Collect wood and stone from trees/rocks
- Craft planks to make workbench
- Trade resources for gold
- Use gold to buy food and special items
- Explore interiors for atmosphere

---

## Architecture

### System Flow:
```
Game.ts
  ├─ CraftingSystem (recipes)
  ├─ TradingSystem (trades)
  ├─ InteriorManager (dimensions)
  ├─ Villages[] (village data)
  └─ Villagers[] (NPCs)

UI Layer:
  ├─ CraftingUI (HTML overlay)
  └─ TradingUI (HTML overlay)

World Generation:
  ├─ VillageGenerator
  ├─ WorldGenerator (existing)
  └─ TileMap (existing)
```

### Event Flow:
1. **Mouse Click** → MousePicker → Game event handlers
2. **Villager Click** → Open TradingUI
3. **Door Click** → Enter Interior
4. **Workbench Click** → Open CraftingUI
5. **ESC Key** → Exit UI or Interior

---

## Future Enhancements

Potential additions:
- Save village/villager data
- More trade offers per villager
- Quest system (marked as "quest items" in trading)
- Tool durability and repairs
- More building types (blacksmith, inn)
- Villager dialogue system
- Interior customization
- More furniture types

---

## Performance Notes

- Villages generate once at world creation
- Interiors created on-demand (first visit)
- Interiors cached for repeat visits
- Villagers update simple idle animation
- All systems integrated efficiently

---

**Implementation Complete!** 🎉

All 5 phases implemented and tested. The game now has a full crafting system, procedural villages, enterable houses with interiors, and NPC trading!
