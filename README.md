# Isometric Fantasy Game

A bright and beautiful tile-based isometric game built with Three.js and TypeScript. Features click-to-move gameplay, procedural terrain generation, and a charming low-poly aesthetic.

## Features

- **Isometric 3D rendering** using Three.js with orthographic camera
- **Click-to-move gameplay** with intelligent pathfinding
- **Procedural terrain generation** creating varied landscapes
- **Low-poly character** with walk animation
- **Tile-based world system** supporting multiple layers and types
- **A* pathfinding** for optimal route calculation
- **Bright, vibrant color palette** for a fantasy/medieval aesthetic

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### Build

```bash
npm run build
```

## How to Play

1. **Move your character**: Click on any green grass tile or stone tile to make your character walk there
2. **Avoid obstacles**: Water tiles (blue) are non-walkable and will block your path
3. **Hover over tiles**: Tiles will highlight when you hover over them
4. **Watch the animation**: Your character will walk with animated limbs and body bob

## Color Palette Design

### World Colors

The game uses a carefully selected **bright and beautiful** color palette inspired by fantasy/medieval themes:

#### Nature & Terrain
- **Vibrant Emerald Green** (#2ecc71) - Primary grass color for lively fields
- **Lime Accents** (#a8e063) - Grass variations for depth
- **Warm Grey** (#95a5a6) - Stone paths and structures
- **Light Tan** (#d4c5b9) - Stone variations
- **Rich Brown** (#8b6f47) - Wood and dirt

#### Water & Sky
- **Bright Cyan** (#3498db) - Clear, inviting water
- **Aqua Highlights** (#56ccf2) - Water reflections
- **Sky Blue** (#87ceeb) - Ambient atmosphere

#### Character Colors
- **Peachy Skin** (#ffbe76) - Warm, friendly character tone
- **Bold Primary Colors** - Red (#e74c3c), Blue (#3498db), Green (#27ae60) for clothing
- **Flat shading** with simple gradients for low-poly aesthetic

#### Lighting Strategy
- **Deep Purple Shadows** (#2c3e50) instead of black for vibrant feel
- **Bright ambient lighting** (0.6 intensity) for overall illumination
- **Directional sun light** (0.8 intensity) from top-right
- **Cyan fill light** for softer, colorful shadows

### Why These Colors?

1. **High Saturation**: Creates energy and visual appeal
2. **Warm-Cool Balance**: Greens and blues complement each other
3. **Limited Palette**: Maintains cohesion while allowing variety
4. **Flat Colors**: Enhances low-poly aesthetic
5. **Fantasy Feel**: Evokes magical, whimsical worlds

## Architecture

### Project Structure

```
src/
├── main.ts                    # Entry point
├── Game.ts                    # Main game orchestrator
├── config/
│   └── colors.ts             # Color palette constants
├── types/
│   └── index.ts              # TypeScript interfaces
├── world/
│   ├── Tile.ts              # Single tile implementation
│   └── TileMap.ts           # Grid management & procedural generation
├── entities/
│   └── Character.ts         # Low-poly character with animation
├── input/
│   └── MousePicker.ts       # Raycasting for tile selection
├── pathfinding/
│   └── AStar.ts             # A* pathfinding algorithm
└── rendering/
    └── IsometricCamera.ts   # Orthographic camera setup
```

### Key Implementation Details

#### Isometric Camera
- Uses Three.js `OrthographicCamera` for true isometric projection
- Positioned at (50, 50, 50) looking at origin
- Creates classic 45° isometric angle
- Supports zoom adjustment (default: 25 units)

#### Tile System
- **Multi-layer approach**: Base, detail, object, and collision layers
- **Square tiles** (1x1 units) arranged in grid
- **Height variation** for terrain elevation
- **Walkability flags** for collision detection
- **Instanced rendering** ready for optimization (future)

#### Character Design
- **~500-1000 triangles** total
- **Geometric primitives**: Sphere (head), Capsule (body), Box (limbs)
- **Walk cycle animation**: Swinging arms/legs, body bob
- **Smooth rotation** to face movement direction
- **Delta-time based** movement (2 units/second)

#### Pathfinding
- **A* algorithm** with Manhattan distance heuristic
- **4-directional movement** (N, S, E, W)
- **Collision avoidance** respects tile walkability
- **Optimal path** calculation from character to clicked tile

#### Mouse Interaction
- **Raycaster** for precise tile picking
- **Invisible ground plane** for reliable intersection
- **Hover effects** with tile highlighting
- **Click events** trigger pathfinding and movement

## Technical Specifications

### Technologies
- **Three.js** r160+ for 3D rendering
- **TypeScript** 5.x with strict mode
- **Vite** for fast dev server and bundling
- **ES Modules** for modern JavaScript

### Performance Features
- Orthographic camera (simpler than perspective)
- MeshLambertMaterial (efficient shading)
- Shadow mapping with optimized resolution
- Procedural generation (no asset loading)

### Browser Support
- Modern browsers with WebGL support
- Tested on Chrome, Firefox, Safari, Edge

## Future Enhancements (Roadmap)

### Phase 4: Large World Optimization
- [ ] Chunk system (32x32 tiles per chunk)
- [ ] Frustum culling for off-screen chunks
- [ ] Dynamic chunk loading/unloading
- [ ] Instanced mesh rendering for tile types

### Phase 5: Polish & Features
- [ ] Object interactions (trees, rocks, buildings)
- [ ] Multiple tile detail layers (flowers, cracks)
- [ ] Camera controls (pan, zoom)
- [ ] Character customization (colors, clothing)
- [ ] Particle effects (walking dust, water splashes)
- [ ] Ambient sounds and music
- [ ] Save/load world state

### Additional Ideas
- [ ] Multiple characters with AI
- [ ] Inventory system
- [ ] Crafting mechanics
- [ ] Day/night cycle
- [ ] Weather effects
- [ ] Quest system

## Development Notes

### Color Decision Process

1. **Research Phase**: Analyzed popular isometric games (Monument Valley, Hyper Light Drifter, Subway Surfer)
2. **Palette Selection**: Chose bright, saturated colors with good contrast
3. **Testing**: Verified colors work well in isometric view
4. **Refinement**: Adjusted for harmony and readability

### Implementation Challenges Solved

1. **Isometric Projection**: Used orthographic camera instead of rotating perspective camera
2. **Tile Picking**: Created invisible ground plane for reliable raycasting
3. **Pathfinding**: Implemented A* with proper heuristic for grid-based movement
4. **Animation**: Delta-time based updates for smooth, frame-rate independent motion
5. **Shadow Rendering**: Configured directional light shadow camera frustum for proper coverage

## Credits

- **Three.js**: 3D rendering library
- **Vite**: Build tool and dev server
- **TypeScript**: Type-safe JavaScript

## License

This is a personal project created for learning and demonstration purposes.

---

**Built with ❤️ using Three.js, TypeScript, and vibrant colors!**
