import { Game } from './Game';
import { TileMap } from './world/TileMap';
import { SaveSystem } from './systems/SaveSystem';
import { ItemType } from './systems/Inventory';
import { GameObjectType } from './entities/GameObject';
import { resourceLoader } from './resources/ResourceLoader';

/**
 * Main entry point for the game
 */
async function init() {
  // Get canvas element
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  if (!canvas) {
    throw new Error('Canvas element not found');
  }

  // Initialize resource pack
  console.log('📦 Loading resource pack...');
  try {
    // Set the path to your Minecraft resource pack
    // Place your resource pack in /public/resourcepacks/default/
    resourceLoader.setResourcePack('/resourcepacks/default');

    // Preload block textures
    await resourceLoader.preloadBlockTextures([
      'grass_block_top',
      'stone',
      'dirt',
      'water_still',
      'sand',
      'gravel',
      'cobblestone',
      'coarse_dirt',
      'mossy_cobblestone',
      'mud',
      'snow',
      'oak_planks',
      'podzol_top',
      'clay',
      // Farmland
      'farmland',
      'farmland_moist',
      // Crop growth stages
      'wheat_stage0', 'wheat_stage1', 'wheat_stage2', 'wheat_stage3',
      'wheat_stage4', 'wheat_stage5', 'wheat_stage6', 'wheat_stage7',
      'carrots_stage0', 'carrots_stage1', 'carrots_stage2', 'carrots_stage3',
      'potatoes_stage0', 'potatoes_stage1', 'potatoes_stage2', 'potatoes_stage3',
      'beetroots_stage0', 'beetroots_stage1', 'beetroots_stage2', 'beetroots_stage3'
    ]);

    console.log(`✅ Resource pack loaded! ${resourceLoader.cacheSize} textures cached`);
    const loadedTextures = ['grass_block_top', 'stone', 'dirt', 'water_still', 'sand', 'gravel', 'cobblestone', 'coarse_dirt', 'mossy_cobblestone', 'mud', 'snow', 'oak_planks', 'podzol_top', 'clay'].filter(name => resourceLoader.getBlockTexture(name) !== null);
    console.log('📦 Cached textures ready for:', loadedTextures.join(', '));

    // Specifically check water
    const waterTexture = resourceLoader.getBlockTexture('water_still');
    console.log(`💧 Water texture status: ${waterTexture ? 'LOADED ✅' : 'MISSING ❌'}`);
  } catch (error) {
    console.warn('⚠️ Could not load resource pack, using fallback colors:', error);
  }

  // Create game instance
  const game = new Game(canvas);

  // Always create new world (localStorage disabled)
  console.log('🎲 Creating new world...');
  let tileMap = new TileMap(100, 100);
  let spawnX = 0;
  let spawnZ = 0;

  // Generate procedural world
  tileMap.generateProceduralMap();
  game.addToScene(tileMap.getGroup());

  // Setup tile map in game for pathfinding
  game.setupTileMap(tileMap);

  // Generate villages FIRST - BEFORE spawning character!
  const villages = game.generateVillages(100, 100, tileMap.getWorldSeed());

  // Spawn player right next to first village (guaranteed at 10, 10)
  if (villages && villages.length > 0) {
    // Spawn player just outside the trading post (which is at center - 1)
    spawnX = villages[0].centerX + 4; // 10 + 4 = 14
    spawnZ = villages[0].centerZ + 4; // 10 + 4 = 14
    console.log(`🏘️ Player spawning at (${spawnX}, ${spawnZ}) next to village at (${villages[0].centerX}, ${villages[0].centerZ})`);
  } else {
    console.log('⚠️ No villages generated, spawning at origin');
  }

  // Create character at spawn position
  const character = game.setupCharacter(spawnX, spawnZ);

  // Set initial tile height for character
  const spawnTile = tileMap.getTileData(spawnX, spawnZ);
  if (spawnTile) {
    character.setTileHeight(spawnTile.height);
  }

  // Give starter items (localStorage disabled, always new game)
  const inventory = game.getInventory();
  inventory.addItem(ItemType.WOOD, 20);
  inventory.addItem(ItemType.STONE, 10);
  inventory.addItem(ItemType.FOOD, 5);
  inventory.addItem(ItemType.GRASS, 15);
  // Farming items
  inventory.addItem(ItemType.WOODEN_HOE, 1);
  inventory.addItem(ItemType.WHEAT_SEEDS, 10);
  inventory.addItem(ItemType.CARROT, 5);
  inventory.addItem(ItemType.POTATO, 5);
  inventory.addItem(ItemType.BEETROOT_SEEDS, 5);

  // Refresh HUD to show items in hotbar
  const hudManager = game.getHUDManager();
  if (hudManager) {
    hudManager.getHotbarUI().autoPopulateFromInventory();
    hudManager.refreshAll();
  }

  console.log('🎒 Starting inventory:');
  console.log('  - 20x Wood');
  console.log('  - 10x Stone');
  console.log('  - 5x Food');
  console.log('  - 15x Grass');
  console.log('  🌾 FARMING ITEMS:');
  console.log('  - 1x Wooden Hoe');
  console.log('  - 10x Wheat Seeds');
  console.log('  - 5x Carrot');
  console.log('  - 5x Potato');
  console.log('  - 5x Beetroot Seeds');

  // Setup mouse picker for click-to-move (AFTER villages so villagers are included)
  game.setupMousePicker();

  // Setup keyboard controls (save/load disabled)
  setupKeyboardControls(game);

  // Store references for debugging
  (window as any).game = game;
  (window as any).tileMap = tileMap;
  (window as any).character = character;

  // Start game loop
  game.start();

  console.log('');
  console.log('═══════════════════════════════════════════════');
  console.log('🎮 GAME INITIALIZED SUCCESSFULLY!');
  console.log('═══════════════════════════════════════════════');
  console.log(`🗺️  World seed: ${tileMap.getWorldSeed()}`);
  console.log(`🗺️  World size: 100x100 tiles`);
  console.log(`🌱 Starting area: 15-tile radius of grass/dirt (safe spawn zone)`);
  console.log(`🌍 Diverse biomes beyond starting area!`);
  console.log(`🧙 Character spawned at (${spawnX}, ${spawnZ})`);
  console.log('');
  console.log('📖 CONTROLS:');
  console.log('  🖱️  Click tiles to move (click far to travel faster)');
  console.log('  🖱️  Click trees/rocks to chop/mine');
  console.log('  ⚒️  Press C to open crafting menu');
  console.log('  🏘️  Click doors to enter buildings');
  console.log('  👤 Click villagers to trade');
  console.log('  🎒 Press I to open inventory (visual grid!)');
  console.log('  🔢 Press 1-6 to select hotbar slot');
  console.log('  🌾 FARMING:');
  console.log('    • Equip hoe in hotbar + click grass/dirt → Till farmland');
  console.log('    • Equip seeds in hotbar + click farmland → Plant crops');
  console.log('    • Click mature crops → Harvest!');
  console.log('  🔄 Press R to regenerate world (new seed)');
  console.log('  ❌ Press ESC to close menus or exit buildings');
  console.log('');
  console.log('🎯 QUICK START:');
  console.log('  1. You are at (14, 14)');
  console.log('  2. Village is at (10, 10) - walk LEFT and UP');
  console.log('  3. Trading post is at (9, 9) to (11, 11)');
  console.log('  4. Door is at (10, 11)');
  console.log('  5. Look for BROWN WALLS with BLUE WINDOWS');
  console.log('  6. Look for GOLDEN DOORS');
  console.log('  7. Use mouse wheel to zoom out if needed');
  console.log('═══════════════════════════════════════════════');
  console.log('');
}

/**
 * Setup keyboard controls (save/load disabled)
 */
function setupKeyboardControls(game: Game) {
  window.addEventListener('keydown', (event) => {
    switch (event.key.toLowerCase()) {
      case 'i':
        console.log('🎒 Inventory:');
        const items = game.getInventory().getAllItems();
        if (items.length === 0) {
          console.log('  Empty');
        } else {
          items.forEach(item => {
            console.log(`  ${item.name}: ${item.quantity}/${item.maxStack}`);
          });
        }
        break;

      case 't':
        // Test: add random item
        const itemTypes = [ItemType.WOOD, ItemType.STONE, ItemType.GOLD, ItemType.FOOD];
        const randomItem = itemTypes[Math.floor(Math.random() * itemTypes.length)];
        game.getInventory().addItem(randomItem, 1);
        console.log(`➕ Added ${randomItem}`);
        break;

      case 'r':
        // Regenerate world
        console.log('🔄 Regenerating world with new seed...');
        window.location.reload();
        break;
    }
  });
}

// Start the game when the page loads
window.addEventListener('DOMContentLoaded', init);
