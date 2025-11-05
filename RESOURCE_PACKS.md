# Minecraft Resource Pack Integration

This game now supports loading textures from Minecraft resource packs! This allows you to use any Minecraft texture pack to customize the look of blocks in your game.

## Setup Instructions

### 1. Obtain a Minecraft Resource Pack

You can either:
- Extract textures from your Minecraft installation
- Download a resource pack from websites like [Planet Minecraft](https://www.planetminecraft.com/resources/texture-packs/)
- Use the default Minecraft textures (requires Minecraft to be installed)

### 2. Prepare the Resource Pack

The resource pack should follow the standard Minecraft structure:

```
resourcepack/
├── pack.mcmeta (optional)
└── assets/
    └── minecraft/
        └── textures/
            └── block/
                ├── grass_block_top.png
                ├── stone.png
                ├── dirt.png
                ├── water_still.png
                ├── sand.png
                └── ... (other block textures)
```

### 3. Place the Resource Pack

1. Create a `public/resourcepacks/` directory in your project if it doesn't exist
2. Create a subdirectory for your pack (e.g., `public/resourcepacks/default/`)
3. Copy your resource pack files into this directory

Example:
```
game/
├── public/
│   └── resourcepacks/
│       └── default/
│           ├── pack.mcmeta
│           └── assets/
│               └── minecraft/
│                   └── textures/
│                       └── block/
│                           ├── grass_block_top.png
│                           ├── stone.png
│                           └── ...
├── src/
└── ...
```

### 4. Configure the Resource Pack Path

The resource pack path is configured in `src/main.ts`:

```typescript
resourceLoader.setResourcePack('/resourcepacks/default');
```

You can change `'/resourcepacks/default'` to point to a different resource pack directory.

## How It Works

### ResourceLoader Class

The `ResourceLoader` class (`src/resources/ResourceLoader.ts`) handles:
- Loading textures from the resource pack
- Caching textures for performance
- Providing fallback colors if textures aren't found
- Managing texture memory

### Tile Integration

The `Tile` class (`src/world/Tile.ts`) has been updated to:
- Map game tile types to Minecraft texture names
- Check for available textures from the resource loader
- Fall back to solid colors if textures aren't available

### Texture Mapping

Current tile type to Minecraft texture mapping:

| Tile Type | Minecraft Texture |
|-----------|------------------|
| GRASS     | grass_block_top  |
| STONE     | stone            |
| DIRT      | dirt             |
| WATER     | water_still      |
| SAND      | sand             |

## Customization

### Adding New Block Types

To add support for new block textures:

1. Add the new tile type to `src/types/index.ts`
2. Update the texture mapping in `src/world/Tile.ts`:

```typescript
private getMinecraftTextureName(): string {
  switch (this.baseType) {
    // ... existing cases
    case TileType.YOUR_NEW_TYPE:
      return 'minecraft_texture_name';
    // ...
  }
}
```

3. Add the texture name to the preload list in `src/main.ts`:

```typescript
await resourceLoader.preloadBlockTextures([
  'grass_block_top',
  'stone',
  // ... existing textures
  'your_new_texture'
]);
```

### Changing Resource Packs

You can switch resource packs at runtime by calling:

```typescript
resourceLoader.setResourcePack('/resourcepacks/another-pack');
await resourceLoader.preloadBlockTextures([...]);
```

## Troubleshooting

### Textures Not Loading

1. **Check the console** for error messages about failed texture loads
2. **Verify the path** - Make sure the resource pack is in `public/resourcepacks/`
3. **Check file structure** - Ensure textures are in `assets/minecraft/textures/block/`
4. **Check file names** - Minecraft texture names use underscores (e.g., `grass_block_top.png`, not `grass-block-top.png`)

### Fallback Colors

If textures fail to load, the game will automatically fall back to using solid colors. This is by design - the game will always work even without a resource pack.

### CORS Issues

If loading textures from an external source, you may encounter CORS errors. Make sure:
- Textures are served from the same origin
- Or the server hosting the textures has proper CORS headers

## Performance Notes

- Textures are cached after first load
- Multiple tiles can share the same texture (memory efficient)
- Textures use `NearestFilter` for a pixelated, Minecraft-style look
- Mipmaps are generated for better performance at different distances

## License Note

If you're using Minecraft textures, be aware of Minecraft's asset usage guidelines. Ensure you have the right to use any resource pack you're loading.
