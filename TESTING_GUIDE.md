# Testing Guide - What You Should See

## After Refresh:

1. **Open Browser Console** (F12) to see detailed logs
2. **Refresh the page** (localStorage disabled - always fresh start!)
3. **You spawn directly in a village!**

---

## What You Should See in Console:

```
🌍 World seed: [number]
🏘️ Attempting to generate 2 villages... (or 3)
✅ Village 1 generated at (X, Z) with N buildings
✅ Village 2 generated at (X, Z) with N buildings
🏘️ Total villages generated: 2
⚒️ Test workbench spawned at (3, 0) - walk right to see it!
🎒 Starting inventory:
  - 20x Wood
  - 10x Stone
  - 5x Food
  - 15x Grass
👤 Spawned villager "Trader" at (X, Z)
👤 Spawned villager "Trader" at (X, Z)
🏘️ Generated 2 villages with 2 villagers

═══════════════════════════════════════════════
🎮 GAME INITIALIZED SUCCESSFULLY!
═══════════════════════════════════════════════
```

---

## What You Should See in Game:

### 1. **Ideal Starting Area** ✅
- **50-tile radius around spawn is guaranteed grass/dirt** (perfect for villages!)
- Small 2-tile stone platform at spawn point (0, 0)
- Scattered trees and bushes in starting area
- Beyond the starting area: varied biomes (forests, deserts, mountains, water)
- Villages will ALWAYS spawn successfully in this area

### 2. **Test Workbench** ✅
- Walk 3 tiles to the RIGHT from spawn (0, 0) → (3, 0)
- You should see a **brown wooden table** with:
  - 4 legs
  - Tools on top (hammer and plank)
- **Click it** to open crafting UI

### 3. **Villages** ✅
- Explore the world (use WASD or click far away)
- Look for clusters of **brown wooden buildings**
- Each building has:
  - Brown walls with **blue glass windows**
  - A **golden door** with handle
  - 3x3 size (3 tiles wide, 3 tiles deep)
- Villages have 3-7 buildings each
- Always includes one **trading post** (center of village)

### 4. **Villagers/NPCs** ✅
- At the **center** of each village
- Looks like the player but:
  - **Brown clothing** (player has blue/red)
  - Wears a **dark gray hat**
  - Gently bobs up and down (idle animation)
- **Click villager** when adjacent to open trading

### 5. **Crafting UI** ✅
- Press **C** key anywhere
- Should see dark fantasy-themed window with:
  - "Crafting" title in gold
  - Category tabs: Tools, Materials, Furniture, Food
  - Recipe cards showing ingredients
  - Green "Craft" buttons for available recipes
- Try crafting **Planks** (1 Wood → 4 Planks)

### 6. **Trading UI** ✅
- Find a villager, walk adjacent, click them
- Should see golden-themed trading window
- Three tabs:
  - **Buy from Player**: Sell your wood/stone for gold
  - **Sell to Player**: Buy food/grass with gold
  - **Special Offers**: Special deals
- Try selling 5 Wood for 1 Gold

### 7. **House Interiors** ✅
- Find a building, walk to the door (golden with handle)
- **Click door** to enter
- Should see:
  - 8x8 interior map
  - Checkerboard floor pattern (alternating colors)
  - Black void around the interior
  - Furniture inside
- Press **ESC** to exit back to overworld

---

## Quick Test Checklist:

- [ ] Console shows village generation logs
- [ ] World has larger, coherent biome regions (not random chaos)
- [ ] Workbench visible at (3, 0) when I walk right
- [ ] Press C opens crafting UI with categories
- [ ] Can craft planks from wood
- [ ] Villages visible in the world (brown buildings)
- [ ] Villagers at village centers (brown clothes, hat)
- [ ] Clicking villager opens trading UI
- [ ] Can trade wood for gold
- [ ] Clicking door enters interior
- [ ] Interior has checkerboard floor
- [ ] ESC exits interior

---

## Troubleshooting:

### "I don't see villages!"
1. **The starting area is now IDEAL** - 50 tiles of grass/dirt around spawn
2. Villages are **GUARANTEED** to spawn (3-5 villages total)
3. Check console - you should see "✅ Starter village generated at..." and "✅ Village X generated at..."
4. Villages spawn 10-25 tiles from spawn - **walk around to find them!**
5. Look for brown buildings with blue windows
6. If you still don't see villages after clearing localStorage and refreshing, check console for errors

### "World still looks chaotic!"
1. **The starting area (50 tiles) is now MOSTLY grass/dirt by design** - this is intentional!
2. Beyond the starting area, you'll see varied biomes (forests, deserts, mountains, water)
3. Clear localStorage and refresh to see the new world generation:
   ```javascript
   localStorage.clear()
   ```

### "Workbench not visible!"
1. You spawn at (0, 0)
2. Workbench is at (3, 0)
3. Walk/click 3 tiles to the RIGHT
4. Should see brown wooden table with tools

### "Crafting UI doesn't open!"
1. Press **C** key (not click)
2. Check console for errors
3. Try clicking workbench first

### "Can't find villagers!"
1. Villagers only spawn if villages generated
2. Check console for "👤 Spawned villager..."
3. Look at the CENTER of villages
4. They have a hat and brown clothes

---

## Expected Experience:

1. **Start game** → See improved biome generation
2. **Walk right** → Find workbench at (3, 0)
3. **Press C** → Open crafting, make planks
4. **Explore** → Find a village with brown buildings
5. **Click villager** → Trade wood for gold
6. **Click door** → Enter interior, see checkerboard floor
7. **Press ESC** → Exit interior
8. **Have fun!** → Explore, craft, trade

---

## Debug Commands:

Open console and try:

```javascript
// View inventory
game.getInventory().getAllItems()

// Check villages
game.villages

// Check villagers
game.villagers

// Get world seed
tileMap.getWorldSeed()
```

---

## If Nothing Works:

1. **Hard refresh**: Ctrl+Shift+R (or Cmd+Shift+R on Mac)
2. **Clear everything**:
   ```javascript
   localStorage.clear()
   location.reload(true)
   ```
3. **Check browser console for errors** (red text)
4. **Report the error** - I'll fix it!

---

**The game should work! The biomes are now 4x larger, villages generate, NPCs spawn, and all systems are integrated. Try it out!** 🎮
