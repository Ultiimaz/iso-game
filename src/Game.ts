import {
  Scene,
  WebGLRenderer,
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  Vector3,
  GridHelper,
  Clock,
  PlaneGeometry,
  MeshBasicMaterial,
  Mesh,
  FrontSide,
  PCFSoftShadowMap,
} from 'three';
import { IsometricCamera } from './rendering/IsometricCamera';
import { Colors } from './config/colors';
import { Character } from './entities/Character';
import { MousePicker } from './input/MousePicker';
import { TileMap } from './world/TileMap';
import { TileType } from './types';
import { AStar } from './pathfinding/AStar';
import { Inventory } from './systems/Inventory';
import { SaveSystem } from './systems/SaveSystem';
import { CraftingSystem } from './systems/CraftingSystem';
import { CraftingUI } from './ui/CraftingUI';
import { TradingSystem } from './systems/TradingSystem';
import { TradingUI } from './ui/TradingUI';
import { FishingSystem, FishingState } from './systems/FishingSystem';
import { DayNightCycle } from './systems/DayNightCycle';
import { TimeDisplay } from './ui/TimeDisplay';
import { ChatUI } from './ui/ChatUI';
import { Village } from './world/Village';
import { VillageGenerator } from './world/VillageGenerator';
import { InteriorManager } from './world/InteriorManager';
import { Villager } from './entities/Villager';
import { NetworkManager } from './network/NetworkManager';
import { RemotePlayer } from './network/RemotePlayer';
import { ConnectedMessage, PlayerJoinMessage, PlayerLeaveMessage, PlayerUpdateMessage } from './network/NetworkProtocol';
import { HUDManager } from './ui/HUDManager';
import { CropSystem, PlantedCrop } from './systems/CropSystem';
import { CropObject } from './entities/CropObject';
import { ItemType } from './systems/Inventory';

/**
 * Main game orchestrator
 * Handles scene, rendering, and game loop
 */
export class Game {
  private canvas: HTMLCanvasElement;
  private renderer: WebGLRenderer;
  private scene: Scene;
  private camera: IsometricCamera;
  private clock: Clock;
  private animationId: number | null = null;

  // Game entities
  private character: Character | null = null;
  private tileMap: TileMap | null = null;
  private mousePicker: MousePicker | null = null;
  private pathfinder: AStar | null = null;
  private inventory: Inventory;
  private craftingSystem: CraftingSystem;
  private craftingUI: CraftingUI;
  private tradingSystem: TradingSystem;
  private tradingUI: TradingUI;
  private interiorManager: InteriorManager;
  private fishingSystem: FishingSystem | null = null;
  private dayNightCycle: DayNightCycle | null = null;
  private timeDisplay: TimeDisplay | null = null;
  private villages: Village[] = [];
  private villagers: Villager[] = [];

  // Farming system
  private cropSystem: CropSystem;
  private cropObjects: Map<string, CropObject> = new Map();

  // HUD
  private hudManager: HUDManager | null = null;

  // Multiplayer
  private networkManager: NetworkManager | null = null;
  private chatUI: ChatUI | null = null;
  private remotePlayers: Map<string, RemotePlayer> = new Map();
  private lastPositionUpdate: number = 0;
  private positionUpdateInterval: number = 50; // Send position every 50ms (20Hz)

  // Lighting references for day/night cycle
  private sunLight: DirectionalLight | null = null;
  private hemisphereLight: HemisphereLight | null = null;
  private ambientLight: AmbientLight | null = null;
  private fillLight: DirectionalLight | null = null;
  private rimLight: DirectionalLight | null = null;

  // Currently hovered tile
  private hoveredTile: { x: number; z: number } | null = null;

  // Pending tree to chop (when character reaches destination)
  private pendingTreeChop: { x: number; z: number } | null = null;

  // Auto-save
  private autoSaveTimer: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.clock = new Clock();
    this.inventory = new Inventory();
    this.cropSystem = new CropSystem();
    this.craftingSystem = new CraftingSystem();
    this.craftingUI = new CraftingUI(this.craftingSystem, this.inventory);
    this.tradingSystem = new TradingSystem();
    this.tradingUI = new TradingUI(this.tradingSystem, this.inventory);
    this.hudManager = new HUDManager(this.inventory);
    this.interiorManager = new InteriorManager();

    // Initialize renderer
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap; // Soft shadows for better aesthetics

    // Initialize scene
    this.scene = new Scene();
    this.scene.background = null; // Transparent for gradient background

    // Initialize fishing system
    this.fishingSystem = new FishingSystem(this.scene);

    // Initialize camera
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new IsometricCamera(aspect);

    // Setup lighting
    this.setupLighting();

    // Setup helpers (for development)
    this.setupHelpers();

    // Setup event listeners
    this.setupEventListeners();

    // Initialize multiplayer (chat UI)
    this.initializeMultiplayer();

    // Hide loading screen
    this.hideLoading();
  }

  /**
   * Setup ambient and directional lighting for cel-shaded, softer look
   */
  private setupLighting(): void {
    // Hemisphere light for realistic sky/ground ambient lighting
    this.hemisphereLight = new HemisphereLight(
      0xffffeb, // Sky color - warm white
      0x7dd3fc, // Ground color - light blue (matches water)
      0.6
    );
    this.scene.add(this.hemisphereLight);

    // Subtle ambient light for base illumination
    this.ambientLight = new AmbientLight(0xfff4e6, 0.3); // Warm white, reduced intensity
    this.scene.add(this.ambientLight);

    // Main directional light (sun) with enhanced shadows
    this.sunLight = new DirectionalLight(0xfffaed, 0.8); // Bright warm sunlight
    this.sunLight.position.set(50, 100, 50);
    this.sunLight.castShadow = true;

    // Enhanced shadow properties for better quality
    this.sunLight.shadow.mapSize.width = 2048; // Higher resolution
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 500;
    this.sunLight.shadow.camera.left = -60;
    this.sunLight.shadow.camera.right = 60;
    this.sunLight.shadow.camera.top = 60;
    this.sunLight.shadow.camera.bottom = -60;
    this.sunLight.shadow.bias = -0.00005; // Reduced bias for sharper shadows
    this.sunLight.shadow.normalBias = 0.02;

    this.scene.add(this.sunLight);

    // Secondary fill light with cooler blue tone for contrast and depth
    this.fillLight = new DirectionalLight(0x9ec8ff, 0.4); // Cool sky blue, slightly stronger
    this.fillLight.position.set(-40, 60, -40);
    this.scene.add(this.fillLight);

    // Rim light for character definition and highlights
    this.rimLight = new DirectionalLight(0xffd9a8, 0.3); // Warm golden rim
    this.rimLight.position.set(0, 40, -60);
    this.scene.add(this.rimLight);

    // Create day/night cycle system (starts at morning, 10 minute cycle)
    this.dayNightCycle = new DayNightCycle(
      this.scene,
      this.sunLight,
      this.hemisphereLight,
      this.ambientLight,
      this.fillLight,
      this.rimLight,
      0.25 // Start at morning (6:00 AM)
    );

    // Create time display UI
    this.timeDisplay = new TimeDisplay(this.dayNightCycle);

    console.log('🌅 Day/night cycle initialized (10 minute cycle)');
  }

  /**
   * Setup development helpers (grid, axes)
   */
  private setupHelpers(): void {
    // Add a solid ground plane to prevent seeing through gaps under elevated tiles
    const groundGeometry = new PlaneGeometry(200, 200);
    const groundMaterial = new MeshBasicMaterial({
      color: 0x4a5f3a, // Dark earthy green
      side: FrontSide
    });
    const groundPlane = new Mesh(groundGeometry, groundMaterial);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.5; // Below all tiles
    groundPlane.receiveShadow = true;
    this.scene.add(groundPlane);

    // Grid helper to visualize the ground plane
    const gridHelper = new GridHelper(100, 100, 0x666666, 0x444444);
    gridHelper.position.y = 0;
    this.scene.add(gridHelper);
  }

  /**
   * Setup window resize and other event listeners
   */
  private setupEventListeners(): void {
    window.addEventListener('resize', this.onWindowResize.bind(this));
    window.addEventListener('keydown', this.onKeyDown.bind(this));
  }

  /**
   * Initialize multiplayer system (NetworkManager and ChatUI)
   */
  private initializeMultiplayer(): void {
    // Create network manager
    this.networkManager = new NetworkManager('Player'); // TODO: Get player name from settings

    // Create chat UI
    this.chatUI = new ChatUI(this.networkManager);

    // Setup network event callbacks
    this.setupNetworkCallbacks();

    console.log('💬 Chat system initialized. Press T to open chat.');
  }

  /**
   * Setup network event callbacks for multiplayer
   */
  private setupNetworkCallbacks(): void {
    if (!this.networkManager) return;

    // Handle successful connection
    this.networkManager.onConnected((data: ConnectedMessage) => {
      console.log(`🌍 Connected to server! Received world state with ${data.players.length} other players`);
      console.log(`🌍 World seed: ${data.worldState.seed}, Objects: ${data.worldState.objects.length}, Items: ${data.worldState.droppedItems.length}`);

      // Apply server's world state
      this.loadServerWorld(data.worldState);

      // Spawn existing players
      for (const playerData of data.players) {
        this.addRemotePlayer(playerData.playerId, playerData.playerName, playerData.x, playerData.z);
      }
    });

    // Handle new player joining
    this.networkManager.onPlayerJoin((data: PlayerJoinMessage) => {
      console.log(`👤 Player joined: ${data.player.playerName}`);
      this.addRemotePlayer(
        data.player.playerId,
        data.player.playerName,
        data.player.x,
        data.player.z
      );
    });

    // Handle player leaving
    this.networkManager.onPlayerLeave((data: PlayerLeaveMessage) => {
      console.log(`👋 Player left: ${data.playerId}`);
      this.removeRemotePlayer(data.playerId);
    });

    // Handle player position updates
    this.networkManager.onPlayerUpdate((data: PlayerUpdateMessage) => {
      const player = this.remotePlayers.get(data.playerId);
      if (player) {
        player.setTargetPosition(data.x, data.z);
        player.setAnimation(data.animation);
      }
    });

    // Handle object destroyed
    this.networkManager.onObjectDestroyed((data) => {
      if (!this.tileMap) return;

      console.log(`🪓 Object destroyed at (${data.x}, ${data.z}) - ${data.objectType}`);

      // Remove object from local world
      this.tileMap.removeObject(data.x, data.z);

      // Stop character animation if this was our object
      if (this.character && this.pendingTreeChop &&
          this.pendingTreeChop.x === data.x && this.pendingTreeChop.z === data.z) {
        this.character.stopChopping();
        this.pendingTreeChop = null;
      }
    });

    // Handle item dropped
    this.networkManager.onItemDropped((data) => {
      if (!this.tileMap) return;

      console.log(`📦 Item dropped at (${data.x}, ${data.z}) - ${data.itemType}`);

      // Add dropped item to local world
      this.tileMap.dropItem(data.itemType as any, data.x, data.z);
    });

    // Handle item picked up
    this.networkManager.onItemPickedUp((data) => {
      if (!this.tileMap) return;

      console.log(`✅ Item picked up at (${data.x}, ${data.z}) by ${data.playerId}`);

      // Remove item from local world (for all players)
      const existingItem = this.tileMap.hasDroppedItem(data.x, data.z);
      if (existingItem) {
        this.tileMap.pickupItem(data.x, data.z);
      }

      // If this is our player, add to inventory
      if (this.networkManager && data.playerId === this.networkManager.getPlayerId()) {
        this.inventory.addItem(data.itemType as any, 1);
        console.log(`🎒 Added ${data.itemType} to your inventory`);
      }
    });
  }

  /**
   * Add a remote player to the game
   */
  private addRemotePlayer(playerId: string, playerName: string, x: number, z: number): void {
    console.log(`➕ Adding remote player: ${playerName} (${playerId}) at (${x}, ${z})`);

    // Don't add if already exists
    if (this.remotePlayers.has(playerId)) {
      console.log(`⚠️ Player ${playerId} already exists, skipping`);
      return;
    }

    // Create remote player
    const remotePlayer = new RemotePlayer(playerId, playerName, x, z);

    // Get tile height at spawn position
    if (this.tileMap) {
      const tileData = this.tileMap.getTileData(x, z);
      if (tileData) {
        remotePlayer.setTileHeight(tileData.height);
      }
    }

    // Add to scene
    this.scene.add(remotePlayer.getGroup());

    // Store reference
    this.remotePlayers.set(playerId, remotePlayer);

    console.log(`✅ Remote player added successfully. Total remote players: ${this.remotePlayers.size}`);

    console.log(`✅ Added remote player: ${playerName} at (${x}, ${z})`);
  }

  /**
   * Remove a remote player from the game
   */
  private removeRemotePlayer(playerId: string): void {
    const player = this.remotePlayers.get(playerId);
    if (!player) return;

    // Remove from scene
    this.scene.remove(player.getGroup());

    // Cleanup
    player.dispose();

    // Remove from map
    this.remotePlayers.delete(playerId);

    console.log(`🗑️ Removed remote player: ${playerId}`);
  }

  /**
   * Handle keyboard input
   */
  private onKeyDown(event: KeyboardEvent): void {
    // T - Toggle chat (only if not already typing in chat)
    if ((event.key === 't' || event.key === 'T') && this.chatUI) {
      // Don't toggle if already typing in chat input
      if (this.chatUI.isOpen()) {
        return; // Let chat handle its own input
      }
      this.chatUI.show();
      event.preventDefault();
      return;
    }

    // ESC - Close any open UI or exit interior
    if (event.key === 'Escape') {
      if (this.chatUI && this.chatUI.isOpen()) {
        this.chatUI.hide();
      } else if (this.craftingUI.getIsVisible()) {
        this.craftingUI.hide();
      } else if (this.tradingUI.getIsVisible()) {
        this.tradingUI.hide();
      } else if (this.interiorManager.isInInterior()) {
        this.exitInterior();
      }
    }

    // C - Toggle crafting UI (without workbench)
    if (event.key === 'c' || event.key === 'C') {
      if (!this.interiorManager.isInInterior()) {
        this.craftingUI.toggle(false);
      }
    }
  }

  /**
   * Handle window resize
   */
  private onWindowResize(): void {
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.updateAspect(aspect);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /**
   * Hide loading screen
   */
  private hideLoading(): void {
    const loading = document.getElementById('loading');
    if (loading) {
      loading.style.display = 'none';
    }
  }

  /**
   * Start the game loop
   */
  public start(): void {
    this.animate();
  }

  /**
   * Main animation loop
   */
  private animate = (): void => {
    this.animationId = requestAnimationFrame(this.animate);

    // Update game logic here
    this.update();

    // Render the scene
    this.renderer.render(this.scene, this.camera.camera);
  };

  /**
   * Update game logic (called every frame)
   */
  private update(): void {
    const deltaTime = this.clock.getDelta();

    // Update character
    if (this.character && this.tileMap) {
      this.character.update(deltaTime);

      // Update character height based on current tile
      const charPos = this.character.getGridPosition();
      const tileData = this.tileMap.getTileData(charPos.x, charPos.z);
      if (tileData) {
        this.character.setTileHeight(tileData.height);
      }

      // Check for item pickup
      if (this.tileMap.hasDroppedItem(charPos.x, charPos.z)) {
        // In multiplayer, send pickup request to server
        if (this.networkManager && this.networkManager.isConnected()) {
          this.networkManager.sendItemPickup(charPos.x, charPos.z);
          // Server will handle the pickup and broadcast to all clients
        } else {
          // Single-player: pickup immediately
          const itemType = this.tileMap.pickupItem(charPos.x, charPos.z);
          if (itemType) {
            this.inventory.addItem(itemType, 1);
            console.log(`🎒 Added ${itemType} to inventory`);
          }
        }
      }

      // Check if character reached object and should start working
      if (this.pendingTreeChop && !this.character.isMoving()) {
        const obj = this.tileMap.getObject(this.pendingTreeChop.x, this.pendingTreeChop.z);
        if (obj && obj.canInteract() && !obj.isChopping()) {
          // Make character face the object
          this.character.facePosition(this.pendingTreeChop.x, this.pendingTreeChop.z);

          // Start appropriate animation based on object type
          const objType = obj.getType();
          if (objType === 'tree') {
            console.log('🪓 Starting to chop tree');
            this.character.startChopping();
          } else if (objType === 'rock' || objType === 'boulder') {
            console.log('⛏️ Starting to mine rock');
            this.character.startMining();
          }

          // In multiplayer, send interaction request to server
          if (this.networkManager && this.networkManager.isConnected()) {
            const action = objType === 'tree' ? 'chop' : 'mine';
            this.networkManager.sendInteractObject(this.pendingTreeChop.x, this.pendingTreeChop.z, action);
          } else {
            // Single-player: start immediately
            obj.startChopping();
          }
        }
        // Don't clear pendingTreeChop here - we need it to track which object is being worked on
      }

      // Update camera to follow character
      const worldPos = this.character.getPosition();
      this.camera.setFollowTarget(worldPos.x, 0, worldPos.z);
    }

    // Update objects (chopping animations)
    if (this.tileMap) {
      const objectsToRemove = this.tileMap.updateObjects(deltaTime);

      // Remove finished objects and drop items
      for (const obj of objectsToRemove) {
        const pos = obj.getGridPosition();
        const objType = obj.getType();
        this.tileMap.removeObject(pos.x, pos.z);

        // Drop appropriate item based on object type
        if (objType === 'tree') {
          this.tileMap.dropItem('wood' as any, pos.x, pos.z);
        } else if (objType === 'rock' || objType === 'boulder') {
          this.tileMap.dropItem('stone' as any, pos.x, pos.z);
        }

        // Stop character animation if this was the object being worked on
        if (this.character &&
            this.pendingTreeChop &&
            this.pendingTreeChop.x === pos.x &&
            this.pendingTreeChop.z === pos.z) {
          this.character.stopChopping();
          this.pendingTreeChop = null;

          if (objType === 'tree') {
            console.log('✅ Tree chopped down!');
          } else if (objType === 'rock' || objType === 'boulder') {
            console.log('✅ Rock mined!');
          }
        }
      }

      // Update dropped items (bobbing animation)
      this.tileMap.updateDroppedItems(deltaTime);
    }

    // Update villagers (idle animation)
    for (const villager of this.villagers) {
      villager.update(deltaTime);
    }

    // Update fishing system (bobber animation and fish catching)
    if (this.fishingSystem) {
      this.fishingSystem.update(deltaTime);

      // Auto reel-in when fish is caught
      if (this.fishingSystem.getState() === FishingState.CAUGHT) {
        const fish = this.fishingSystem.reelIn();
        if (fish) {
          this.inventory.addItem(fish.fishType, 1);
          console.log(`🐟 Added ${fish.displayName} to inventory!`);
        }
      }
    }

    // Update day/night cycle
    if (this.dayNightCycle) {
      this.dayNightCycle.update(deltaTime);

      // Update time display every frame
      if (this.timeDisplay) {
        this.timeDisplay.update();
      }
    }

    // Update crop growth
    this.cropSystem.update(deltaTime);

    // Update multiplayer
    this.updateMultiplayer(deltaTime);

    // Update camera
    this.camera.update(deltaTime);
  }

  /**
   * Update multiplayer systems (remote players, position sync)
   */
  private updateMultiplayer(deltaTime: number): void {
    if (!this.networkManager || !this.networkManager.isConnected()) return;

    // Update remote players
    for (const remotePlayer of this.remotePlayers.values()) {
      remotePlayer.update(deltaTime);

      // Update name tags
      remotePlayer.updateNameTag(this.camera.getCamera(), this.canvas);
    }

    // Send local player position updates (throttled to 20Hz)
    const now = performance.now();
    if (this.character && now - this.lastPositionUpdate >= this.positionUpdateInterval) {
      const pos = this.character.getGridPosition();
      const isWalking = this.character.isMoving();
      const animation = isWalking ? 'walking' : 'idle';

      this.networkManager.sendPlayerMove(pos.x, pos.z, animation);
      this.lastPositionUpdate = now;
    }
  }

  /**
   * Stop the game loop
   */
  public stop(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * Add an object to the scene
   */
  public addToScene(object: any): void {
    this.scene.add(object);
  }

  /**
   * Setup character in the world
   */
  public setupCharacter(x: number = 0, z: number = 0): Character {
    this.character = new Character(x, z);
    this.scene.add(this.character.getGroup());

    // Center camera on character spawn position
    this.camera.setFollowTarget(x, 0, z);
    this.camera.lookAtPosition(x, 0, z);

    return this.character;
  }

  /**
   * Setup tile map
   */
  public setupTileMap(tileMap: TileMap): void {
    this.tileMap = tileMap;
    this.pathfinder = new AStar(tileMap);

    // Setup crop system callbacks
    this.cropSystem.setOnCropGrowCallback((crop: PlantedCrop) => {
      this.updateCropVisual(crop);
    });

    this.cropSystem.setOnCropMatureCallback((crop: PlantedCrop) => {
      if (this.hudManager) {
        this.hudManager.notifySuccess(`Your ${crop.cropType} is ready to harvest!`);
      }
    });

    // Update interactable objects and tile meshes for mouse picker
    if (this.mousePicker) {
      this.updateInteractableObjects();
      this.updateTileMeshes();
    }
  }

  /**
   * Load world state from server
   */
  private loadServerWorld(worldState: any): void {
    console.log('🌍 Loading server world...');
    console.log(`🌍 Seed: ${worldState.seed}, Size: ${worldState.width}x${worldState.height}`);

    // Clear existing world
    if (this.tileMap) {
      console.log('🗑️ Removing old world...');
      this.scene.remove(this.tileMap.getGroup());
      this.tileMap = null;
    }

    // Create new tile map with server's seed
    console.log('🎲 Creating new TileMap with server seed...');
    const tileMap = new TileMap(worldState.width, worldState.height, worldState.seed);
    console.log('🌱 Generating procedural map...');
    tileMap.generateProceduralMap();
    console.log('➕ Adding to scene...');
    this.scene.add(tileMap.getGroup());
    this.setupTileMap(tileMap);

    // Apply objects from server
    console.log(`🌲 Applying ${worldState.objects.length} objects from server...`);
    for (const obj of worldState.objects) {
      tileMap.addObject(obj.x, obj.z, obj.type);
    }

    // Apply dropped items from server
    console.log(`📦 Applying ${worldState.droppedItems.length} items from server...`);
    for (const item of worldState.droppedItems) {
      tileMap.dropItem(item.x, item.z, item.itemType);
    }

    // Reposition character if exists
    if (this.character) {
      const pos = this.character.getGridPosition();
      const tileData = tileMap.getTileData(pos.x, pos.z);
      if (tileData) {
        this.character.setTileHeight(tileData.height);
      }
    }

    console.log('✅ Server world loaded successfully!');
  }

  /**
   * Setup mouse picker for click-to-move
   */
  public setupMousePicker(): void {
    this.mousePicker = new MousePicker(this.camera.camera, this.canvas);
    this.scene.add(this.mousePicker.getGroundPlane());

    // Handle tile clicks
    this.mousePicker.onTileClick((gridPos) => {
      this.onTileClick(gridPos);
    });

    // Handle tile hover
    this.mousePicker.onTileHover((gridPos) => {
      this.onTileHover(gridPos);
    });

    // Handle object clicks
    this.mousePicker.onObjectClick((gridPos) => {
      this.onObjectClick(gridPos);
    });

    // Handle villager clicks
    this.mousePicker.onVillagerClick((gridPos) => {
      this.handleVillagerClick(gridPos);
    });

    // Handle fishing
    this.mousePicker.onFish((gridPos) => {
      this.handleFishing(gridPos);
    });

    // Set tile type getter
    this.mousePicker.setTileTypeGetter((gridPos) => {
      if (!this.tileMap) return null;
      const tile = this.tileMap.getTileData(gridPos.x, gridPos.z);
      return tile ? tile.baseType : null;
    });

    // Update interactable objects and tile meshes if tile map exists
    this.updateInteractableObjects();
    this.updateTileMeshes();
  }

  /**
   * Update interactable objects list for mouse picker
   */
  private updateInteractableObjects(): void {
    if (!this.mousePicker || !this.tileMap) return;

    const objects = this.tileMap.getAllObjectGroups();
    this.mousePicker.setInteractableObjects(objects);
    console.log(`🎮 Updated ${objects.length} interactable objects for mouse picker`);
  }

  /**
   * Update tile meshes for mouse picker (for accurate height-based raycasting)
   */
  private updateTileMeshes(): void {
    if (!this.mousePicker || !this.tileMap) return;

    const tileMeshes = this.tileMap.getAllTileMeshes();
    this.mousePicker.setTileMeshes(tileMeshes);
    console.log(`🎯 Set ${tileMeshes.length} tile meshes for raycasting`);
  }

  /**
   * Handle object click event
   */
  private onObjectClick(gridPos: { x: number; z: number }): void {
    if (!this.character || !this.pathfinder || !this.tileMap) return;

    const obj = this.tileMap.getObject(gridPos.x, gridPos.z);

    if (obj && obj.canInteract() && !obj.isChopping()) {
      const objType = obj.getType();

      // Handle workbench - open crafting UI
      if (objType === 'workbench') {
        // Check if character is adjacent to workbench
        const charPos = this.character.getGridPosition();
        const dx = Math.abs(charPos.x - gridPos.x);
        const dz = Math.abs(charPos.z - gridPos.z);
        const isAdjacent = (dx === 1 && dz === 0) || (dx === 0 && dz === 1);

        if (isAdjacent) {
          // Character is adjacent, open crafting UI with workbench access
          this.craftingUI.show(true);
          console.log('⚒️ Opening crafting UI at workbench');
        } else {
          // Path to workbench
          const adjacentTile = this.findAdjacentWalkableTile(gridPos.x, gridPos.z);
          if (adjacentTile) {
            const path = this.pathfinder.findPathWorldCoords(
              { x: charPos.x, z: charPos.z },
              { x: adjacentTile.x, z: adjacentTile.z }
            );

            if (path) {
              const vectorPath = path.map((p) => new Vector3(p.x, p.y, p.z));
              this.character.setPath(vectorPath);
              console.log('🚶 Walking to workbench...');
            }
          }
        }
      } else if (objType === 'door') {
        // Handle door - enter interior
        this.handleDoorClick(gridPos.x, gridPos.z);
      } else {
        // Handle other interactable objects (trees, rocks)
        const adjacentTile = this.findAdjacentWalkableTile(gridPos.x, gridPos.z);

        if (adjacentTile) {
          // Path to adjacent tile
          const charPos = this.character.getGridPosition();
          const path = this.pathfinder.findPathWorldCoords(
            { x: charPos.x, z: charPos.z },
            { x: adjacentTile.x, z: adjacentTile.z }
          );

          if (path) {
            const vectorPath = path.map((p) => new Vector3(p.x, p.y, p.z));
            this.character.setPath(vectorPath);

            // Store object position to interact when we arrive
            this.pendingTreeChop = { x: gridPos.x, z: gridPos.z };
          }
        }
      }
    }
  }

  /**
   * Find an adjacent walkable tile next to a target position
   */
  private findAdjacentWalkableTile(x: number, z: number): { x: number; z: number } | null {
    if (!this.tileMap) return null;

    // Check 4 cardinal directions
    const directions = [
      { x: 0, z: 1 },  // North
      { x: 1, z: 0 },  // East
      { x: 0, z: -1 }, // South
      { x: -1, z: 0 }, // West
    ];

    for (const dir of directions) {
      const adjX = x + dir.x;
      const adjZ = z + dir.z;

      if (this.tileMap.isWalkable(adjX, adjZ)) {
        return { x: adjX, z: adjZ };
      }
    }

    return null;
  }

  /**
   * Handle tile click event
   */
  private onTileClick(gridPos: { x: number; z: number }, isRightClick: boolean = false): void {
    if (!this.character || !this.pathfinder || !this.tileMap) {
      return;
    }

    // Check if clicked on water tile - start fishing instead
    const tileData = this.tileMap.getTileData(gridPos.x, gridPos.z);
    if (tileData && tileData.baseType === TileType.WATER) {
      this.handleFishing(gridPos);
      return;
    }

    // Check for crop interaction
    const crop = this.cropSystem.getCrop(gridPos);
    if (crop) {
      // Click on crop - harvest if mature
      if (this.cropSystem.isMature(crop)) {
        this.harvestCrop(gridPos.x, gridPos.z);
      } else if (this.hudManager) {
        this.hudManager.notifyInfo(`Crop is growing... Stage ${crop.currentStage + 1}`);
      }
      return;
    }

    // Farming interactions based on equipped item
    if (this.hudManager) {
      const equippedItem = this.hudManager.getHotbarUI().getSelectedItem();

      if (equippedItem) {
        const tile = this.tileMap.getTile(gridPos.x, gridPos.z);
        if (!tile) return;

        const tileType = tile.getType();

        // Tilling with hoe - click grass/dirt with hoe equipped
        const isHoe = [ItemType.WOODEN_HOE, ItemType.STONE_HOE, ItemType.IRON_HOE, ItemType.DIAMOND_HOE].includes(equippedItem);
        if (isHoe && (tileType === TileType.GRASS || tileType === TileType.DIRT)) {
          this.tillFarmland(gridPos.x, gridPos.z);
          return;
        }

        // Planting seeds - click farmland with seeds equipped
        if (CropSystem.isSeedItem(equippedItem) && (tileType === TileType.FARMLAND || tileType === TileType.FARMLAND_MOIST)) {
          this.plantCrop(gridPos.x, gridPos.z, equippedItem);
          return;
        }
      }
    }

    // Check if target tile is walkable
    if (!this.tileMap.isWalkable(gridPos.x, gridPos.z)) {
      return;
    }

    // Cancel any active tree chopping
    if (this.pendingTreeChop) {
      const tree = this.tileMap.getObject(this.pendingTreeChop.x, this.pendingTreeChop.z);
      if (tree && tree.isChopping()) {
        tree.cancelChopping();
      }
      if (this.character) {
        this.character.stopChopping();
      }
      this.pendingTreeChop = null;
    }

    // Get character's current position
    const charPos = this.character.getGridPosition();

    // Find path using A*
    const path = this.pathfinder.findPathWorldCoords(
      { x: charPos.x, z: charPos.z },
      { x: gridPos.x, z: gridPos.z }
    );

    if (path) {
      // Convert to Vector3 array
      const vectorPath = path.map((p) => new Vector3(p.x, p.y, p.z));
      this.character.setPath(vectorPath);
    }
  }

  /**
   * Handle tile hover event
   */
  private onTileHover(gridPos: { x: number; z: number } | null): void {
    if (!this.tileMap) {
      return;
    }

    // Remove highlight from previously hovered tile
    if (this.hoveredTile) {
      const prevTile = this.tileMap.getTile(this.hoveredTile.x, this.hoveredTile.z);
      if (prevTile) {
        prevTile.highlight(false);
      }
    }

    // Highlight newly hovered tile
    if (gridPos) {
      const tile = this.tileMap.getTile(gridPos.x, gridPos.z);
      if (tile) {
        tile.highlight(true);
      }
      this.hoveredTile = gridPos;
    } else {
      this.hoveredTile = null;
    }
  }

  /**
   * Handle door click - enter interior
   */
  private handleDoorClick(x: number, z: number): void {
    if (!this.tileMap) return;

    // Find which village this door belongs to
    for (const village of this.villages) {
      const building = village.isDoorAt(x, z);
      if (building) {
        const buildingId = `${village.id}_${building.type}_${building.x}_${building.z}`;
        this.enterInterior(buildingId, building);
        return;
      }
    }

    console.log('🚪 Door not associated with any building');
  }

  /**
   * Enter an interior
   */
  private enterInterior(buildingId: string, building: any): void {
    if (!this.tileMap || !this.character) return;

    const interior = this.interiorManager.enterInterior(this.scene, buildingId, building, this.tileMap);
    if (interior) {
      // Move character to entrance (center of interior)
      this.character.stop();
      this.character.getGroup().position.set(4, 0, 6);

      // Update tilemap reference and pathfinder
      this.tileMap = interior;
      this.pathfinder = new AStar(interior);

      // Update mouse picker
      this.updateInteractableObjects();
      this.updateTileMeshes();

      console.log('🏠 Entered building interior');
    }
  }

  /**
   * Exit interior back to overworld
   */
  private exitInterior(): void {
    if (!this.character) return;

    const overworld = this.interiorManager.exitInterior(this.scene);
    if (overworld) {
      // Restore overworld
      this.tileMap = overworld;
      this.pathfinder = new AStar(overworld);

      // Move character back outside
      const charPos = this.character.getGridPosition();
      const tileData = this.tileMap.getTileData(charPos.x, charPos.z);
      if (tileData) {
        this.character.setTileHeight(tileData.height);
      }

      // Update mouse picker
      this.updateInteractableObjects();
      this.updateTileMeshes();

      console.log('🌍 Returned to overworld');
    }
  }

  /**
   * Generate villages in the world
   */
  public generateVillages(worldWidth: number, worldHeight: number, seed: number): Village[] {
    if (!this.tileMap) return [];

    this.villages = VillageGenerator.generateVillages(this.tileMap, worldWidth, worldHeight, seed);

    // Spawn villagers in villages
    for (const village of this.villages) {
      this.spawnVillager(village.centerX, village.centerZ, 'Trader');
    }

    console.log(`🏘️ Generated ${this.villages.length} villages with ${this.villagers.length} villagers`);
    return this.villages;
  }

  /**
   * Spawn a villager
   */
  private spawnVillager(x: number, z: number, name: string): void {
    if (!this.tileMap) return;

    const tileData = this.tileMap.getTileData(x, z);
    if (!tileData) return;

    const villager = new Villager(x, z, tileData.height, name);
    this.villagers.push(villager);
    this.scene.add(villager.getGroup());

    // Make villagers interactable via mouse picker
    if (this.mousePicker) {
      const objects = this.tileMap.getAllObjectGroups();
      objects.push(villager.getGroup());
      this.mousePicker.setInteractableObjects(objects);
    }

    console.log(`👤 Spawned villager "${name}" at (${x}, ${z})`);
  }

  /**
   * Handle villager click
   */
  public handleVillagerClick(gridPos: { x: number; z: number }): void {
    if (!this.character) return;

    // Find villager at position
    const villager = this.villagers.find((v) => {
      const pos = v.getGridPosition();
      return pos.x === gridPos.x && pos.z === gridPos.z;
    });

    if (villager) {
      // Check if character is adjacent
      const charPos = this.character.getGridPosition();
      const dx = Math.abs(charPos.x - gridPos.x);
      const dz = Math.abs(charPos.z - gridPos.z);
      const isAdjacent = (dx === 1 && dz === 0) || (dx === 0 && dz === 1) || (dx === 0 && dz === 0);

      if (isAdjacent) {
        // Open trading UI
        this.tradingUI.show('general', villager.getName());
        console.log(`💰 Talking to ${villager.getName()}`);
      } else {
        // Path to villager
        const adjacentTile = this.findAdjacentWalkableTile(gridPos.x, gridPos.z);
        if (adjacentTile && this.pathfinder) {
          const path = this.pathfinder.findPathWorldCoords(
            { x: charPos.x, z: charPos.z },
            { x: adjacentTile.x, z: adjacentTile.z }
          );

          if (path) {
            const vectorPath = path.map((p) => new Vector3(p.x, p.y, p.z));
            this.character.setPath(vectorPath);
            console.log(`🚶 Walking to ${villager.getName()}...`);
          }
        }
      }
    }
  }

  /**
   * Handle fishing action
   */
  public handleFishing(gridPos: { x: number; z: number }): void {
    if (!this.character || !this.tileMap || !this.fishingSystem) return;

    // Check if the tile is water
    const tile = this.tileMap.getTileData(gridPos.x, gridPos.z);
    if (!tile || tile.baseType !== TileType.WATER) {
      console.log('⚠️ Can only fish in water!');
      return;
    }

    // Check if already fishing
    if (this.fishingSystem.isFishing()) {
      console.log('🎣 Already fishing!');
      return;
    }

    // Check if character is adjacent to water
    const charPos = this.character.getGridPosition();
    const dx = Math.abs(charPos.x - gridPos.x);
    const dz = Math.abs(charPos.z - gridPos.z);
    const isAdjacent = (dx === 1 && dz === 0) || (dx === 0 && dz === 1);

    if (isAdjacent) {
      // Start fishing with animated bobber
      const worldPos = new Vector3(gridPos.x, tile.height, gridPos.z);
      this.fishingSystem.startFishing(worldPos);
    } else {
      // Walk to water edge first
      const adjacentTile = this.findAdjacentWalkableTile(gridPos.x, gridPos.z);
      if (adjacentTile && this.pathfinder) {
        const path = this.pathfinder.findPathWorldCoords(
          { x: charPos.x, z: charPos.z },
          { x: adjacentTile.x, z: adjacentTile.z }
        );

        if (path && path.length > 0) {
          const vectorPath = path.map((p) => new Vector3(p.x, 0, p.z));
          this.character.setPath(vectorPath);
          console.log(`🚶 Walking to fishing spot...`);
          // TODO: Start fishing when character reaches the spot
        }
      }
    }
  }

  /**
   * Get the scene (for external access)
   */
  public getScene(): Scene {
    return this.scene;
  }

  /**
   * Get the camera (for external access)
   */
  public getCamera(): IsometricCamera {
    return this.camera;
  }

  /**
   * Get the character (for external access)
   */
  public getCharacter(): Character | null {
    return this.character;
  }

  /**
   * Get the tile map (for external access)
   */
  public getTileMap(): TileMap | null {
    return this.tileMap;
  }

  /**
   * Get inventory
   */
  public getInventory(): Inventory {
    return this.inventory;
  }

  /**
   * Get HUD manager (for UI access)
   */
  public getHUDManager(): HUDManager | null {
    return this.hudManager;
  }

  /**
   * Save game state
   */
  public saveGame(): void {
    if (!this.character || !this.tileMap) {
      console.error('Cannot save: game not fully initialized');
      return;
    }

    const playerPos = this.character.getGridPosition();
    const worldSeed = this.tileMap.getWorldSeed();
    const worldSize = this.tileMap.getDimensions();

    SaveSystem.saveGame(playerPos, this.inventory, worldSeed, worldSize);
  }

  /**
   * Load game state
   */
  public loadGame(): boolean {
    const saveData = SaveSystem.loadGame();
    if (!saveData) {
      return false;
    }

    // Load inventory
    this.inventory.fromJSON(saveData.player.inventory);

    // Character position will be set by caller after creating character

    console.log('Game state loaded!');
    return true;
  }

  /**
   * Enable auto-save
   */
  public enableAutoSave(intervalMs: number = 60000): void {
    if (this.autoSaveTimer !== null) {
      this.disableAutoSave();
    }

    this.autoSaveTimer = SaveSystem.setupAutoSave(() => {
      this.saveGame();
    }, intervalMs);

    console.log(`Auto-save enabled (interval: ${intervalMs}ms)`);
  }

  /**
   * Disable auto-save
   */
  public disableAutoSave(): void {
    if (this.autoSaveTimer !== null) {
      SaveSystem.clearAutoSave(this.autoSaveTimer);
      this.autoSaveTimer = null;
      console.log('Auto-save disabled');
    }
  }

  /**
   * Update crop visual when it grows
   */
  private updateCropVisual(crop: PlantedCrop): void {
    const key = `${crop.position.x},${crop.position.z}`;
    const cropObj = this.cropObjects.get(key);

    if (cropObj) {
      cropObj.updateStage(crop.currentStage);
    }
  }

  /**
   * Plant a crop at a tile position
   */
  public plantCrop(x: number, z: number, seedItem: ItemType): boolean {
    if (!this.tileMap) return false;

    // Check if tile is farmland
    const tile = this.tileMap.getTile(x, z);
    if (!tile || (tile.getType() !== TileType.FARMLAND && tile.getType() !== TileType.FARMLAND_MOIST)) {
      if (this.hudManager) {
        this.hudManager.notifyError('You can only plant crops on farmland!');
      }
      return false;
    }

    // Check if crop already exists
    if (this.cropSystem.getCrop({ x, z })) {
      if (this.hudManager) {
        this.hudManager.notifyWarning('A crop is already planted here!');
      }
      return false;
    }

    // Plant the crop
    const crop = this.cropSystem.plantCrop({ x, z }, seedItem);
    if (!crop) return false;

    // Create visual representation
    const cropObj = new CropObject(crop);
    const key = `${x},${z}`;
    this.cropObjects.set(key, cropObj);
    this.scene.add(cropObj.getMesh());

    // Remove seed from inventory
    this.inventory.removeItem(seedItem, 1);
    // Update UI and notify player
    if (this.hudManager) {
      this.hudManager.refreshAll();
      this.hudManager.notifySuccess(`Planted ${seedItem}!`);
    }

    console.log(`🌱 Planted ${crop.cropType} at (${x}, ${z})`);
    return true;
  }

  /**
   * Harvest a mature crop
   */
  public harvestCrop(x: number, z: number): boolean {
    const crop = this.cropSystem.getCrop({ x, z });
    if (!crop) return false;

    if (!this.cropSystem.isMature(crop)) {
      if (this.hudManager) {
        this.hudManager.notifyWarning('This crop is not ready to harvest yet!');
      }
      return false;
    }

    // Get harvest result
    const result = this.cropSystem.getHarvestResult(crop);

    // Add items to inventory
    for (const item of result.items) {
      this.inventory.addItem(item, 1);
    }
    for (const seed of result.seeds) {
      this.inventory.addItem(seed, 1);
    }

    // Remove crop
    this.cropSystem.removeCrop({ x, z });

    // Remove visual
    const key = `${x},${z}`;
    const cropObj = this.cropObjects.get(key);
    if (cropObj) {
      this.scene.remove(cropObj.getMesh());
      cropObj.dispose();
      this.cropObjects.delete(key);
    }

    if (this.hudManager) {
      this.hudManager.refreshAll();
      this.hudManager.notifySuccess(`Harvested ${crop.cropType}! Got ${result.items.length} items and ${result.seeds.length} seeds.`);
    }

    console.log(`🌾 Harvested ${crop.cropType} at (${x}, ${z})`);
    return true;
  }

  /**
   * Till grass into farmland
   */
  public tillFarmland(x: number, z: number): boolean {
    if (!this.tileMap) return false;

    const tile = this.tileMap.getTile(x, z);
    if (!tile) return false;

    const tileType = tile.getType();

    // Can only till grass or dirt
    if (tileType !== TileType.GRASS && tileType !== TileType.DIRT) {
      if (this.hudManager) {
        this.hudManager.notifyError('You can only till grass or dirt!');
      }
      return false;
    }

    // Check if near water for moist farmland
    const nearWater = this.isNearWater(x, z);
    const newType = nearWater ? TileType.FARMLAND_MOIST : TileType.FARMLAND;

    // Change tile type
    this.tileMap.changeTileType(x, z, newType);

    if (this.hudManager) {
      this.hudManager.notifySuccess(`Tilled farmland${nearWater ? ' (moist)' : ''}!`);
    }

    console.log(`🚜 Tilled farmland at (${x}, ${z})${nearWater ? ' - near water!' : ''}`);
    return true;
  }

  /**
   * Check if a position is near water
   */
  private isNearWater(x: number, z: number): boolean {
    if (!this.tileMap) return false;

    // Check adjacent tiles
    const offsets = [
      [-1, 0], [1, 0], [0, -1], [0, 1],
      [-1, -1], [-1, 1], [1, -1], [1, 1]
    ];

    for (const [dx, dz] of offsets) {
      const tile = this.tileMap.getTile(x + dx, z + dz);
      if (tile && tile.getType() === TileType.WATER) {
        return true;
      }
    }

    return false;
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.stop();
    this.disableAutoSave();
    this.renderer.dispose();
    window.removeEventListener('resize', this.onWindowResize.bind(this));

    if (this.character) {
      this.character.dispose();
    }

    if (this.tileMap) {
      this.tileMap.dispose();
    }

    if (this.mousePicker) {
      this.mousePicker.dispose();
    }

    // Dispose crops
    this.cropObjects.forEach(crop => crop.dispose());
    this.cropObjects.clear();
  }
}
