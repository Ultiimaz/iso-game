# Resource Packs Directory

Place your Minecraft resource packs here!

## Quick Start

1. Create a subdirectory (e.g., `default/`)
2. Inside, create the following structure:
   ```
   default/
   └── assets/
       └── minecraft/
           └── textures/
               └── block/
                   ├── grass_block_top.png
                   ├── stone.png
                   ├── dirt.png
                   ├── water_still.png
                   ├── sand.png
                   └── ... (other textures)
   ```

3. Copy Minecraft block texture PNG files into the `block/` directory

## Example Structure

```
resourcepacks/
├── README.md (this file)
└── default/
    ├── pack.mcmeta (optional)
    └── assets/
        └── minecraft/
            └── textures/
                └── block/
                    ├── grass_block_top.png
                    ├── stone.png
                    ├── dirt.png
                    ├── water_still.png
                    └── sand.png
```

## Getting Minecraft Textures

### Option 1: From Minecraft Installation
If you have Minecraft installed, extract textures from the JAR file:
1. Find your Minecraft installation (usually in `.minecraft/versions/`)
2. Extract the version JAR file (it's a ZIP)
3. Navigate to `assets/minecraft/textures/block/`
4. Copy the texture files you need

### Option 2: Download a Resource Pack
Download a Minecraft resource pack from:
- [Planet Minecraft](https://www.planetminecraft.com/resources/texture-packs/)
- [CurseForge](https://www.curseforge.com/minecraft/texture-packs)
- Other Minecraft resource pack sites

Extract the downloaded pack and copy the files here.

## Configuration

The game looks for resource packs at `/resourcepacks/default` by default.

To use a different pack, edit `src/main.ts` and change:
```typescript
resourceLoader.setResourcePack('/resourcepacks/your-pack-name');
```

## Need More Help?

See the full documentation in `RESOURCE_PACKS.md` at the project root.
