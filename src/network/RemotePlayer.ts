import { Group, Mesh, Vector3, MeshToonMaterial, BoxGeometry, ConeGeometry } from 'three';
import { createMediumToonGradient } from '../rendering/ToonShading';

/**
 * RemotePlayer represents another player in the multiplayer game
 * Similar to Character but controlled by network updates
 */
export class RemotePlayer {
  private group: Group;
  private playerId: string;
  private playerName: string;
  private currentPosition: Vector3;
  private targetPosition: Vector3;
  private animation: string = 'idle';

  // Visual components
  private bodyMesh: Mesh;
  private headMesh: Mesh;
  private nameTag: HTMLDivElement | null = null;

  // Interpolation
  private interpolationSpeed: number = 5.0; // How fast to move toward target

  constructor(playerId: string, playerName: string, x: number, z: number) {
    this.playerId = playerId;
    this.playerName = playerName;
    this.group = new Group();
    this.currentPosition = new Vector3(x, 0, z);
    this.targetPosition = new Vector3(x, 0, z);

    // Create visual representation
    this.bodyMesh = this.createBody();
    this.headMesh = this.createHead();

    this.group.add(this.bodyMesh);
    this.group.add(this.headMesh);

    // Position the character
    this.group.position.copy(this.currentPosition);

    // Enable shadows
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Create name tag
    this.createNameTag();
  }

  /**
   * Create character body (simple box)
   */
  private createBody(): Mesh {
    const geometry = new BoxGeometry(0.4, 0.6, 0.3);
    const material = new MeshToonMaterial({
      color: 0x4a90e2, // Blue color for remote players
      gradientMap: createMediumToonGradient(),
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.y = 0.3; // Half height above ground
    return mesh;
  }

  /**
   * Create character head (simple sphere/cone)
   */
  private createHead(): Mesh {
    const geometry = new ConeGeometry(0.15, 0.3, 8);
    const material = new MeshToonMaterial({
      color: 0xffdbac, // Skin color
      gradientMap: createMediumToonGradient(),
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.y = 0.75; // Above body
    return mesh;
  }

  /**
   * Create HTML name tag that floats above player
   */
  private createNameTag(): void {
    this.nameTag = document.createElement('div');
    this.nameTag.textContent = this.playerName;
    this.nameTag.style.position = 'absolute';
    this.nameTag.style.pointerEvents = 'none';
    this.nameTag.style.color = 'white';
    this.nameTag.style.fontFamily = 'monospace';
    this.nameTag.style.fontSize = '12px';
    this.nameTag.style.fontWeight = 'bold';
    this.nameTag.style.textShadow = '1px 1px 2px black, -1px -1px 2px black';
    this.nameTag.style.whiteSpace = 'nowrap';
    this.nameTag.style.userSelect = 'none';
    this.nameTag.style.zIndex = '100';
    document.body.appendChild(this.nameTag);
  }

  /**
   * Update name tag position to follow character
   */
  public updateNameTag(camera: any, canvas: HTMLCanvasElement): void {
    if (!this.nameTag) return;

    // Project 3D position to 2D screen space
    const position = this.group.position.clone();
    position.y += 1.2; // Offset above character

    const vector = position.project(camera);

    // Convert to screen coordinates
    const x = (vector.x * 0.5 + 0.5) * canvas.clientWidth;
    const y = (vector.y * -0.5 + 0.5) * canvas.clientHeight;

    // Update name tag position
    this.nameTag.style.left = `${x}px`;
    this.nameTag.style.top = `${y}px`;
    this.nameTag.style.transform = 'translate(-50%, -100%)'; // Center horizontally, above position

    // Hide if behind camera
    this.nameTag.style.display = vector.z > 1 ? 'none' : 'block';
  }

  /**
   * Set target position (from network update)
   */
  public setTargetPosition(x: number, z: number): void {
    this.targetPosition.set(x, 0, z);
  }

  /**
   * Set animation state
   */
  public setAnimation(animation: string): void {
    this.animation = animation;

    // Simple animation: walking = slightly taller (bouncing effect)
    if (animation === 'walking') {
      this.bodyMesh.position.y = 0.32;
    } else {
      this.bodyMesh.position.y = 0.3;
    }
  }

  /**
   * Update remote player (interpolate position)
   */
  public update(deltaTime: number): void {
    // Interpolate toward target position
    this.currentPosition.lerp(this.targetPosition, deltaTime * this.interpolationSpeed);
    this.group.position.copy(this.currentPosition);

    // Face direction of movement
    if (this.targetPosition.distanceTo(this.currentPosition) > 0.01) {
      const direction = new Vector3()
        .subVectors(this.targetPosition, this.currentPosition)
        .normalize();

      if (direction.length() > 0) {
        const angle = Math.atan2(direction.x, direction.z);
        this.group.rotation.y = angle;
      }
    }

    // Simple walking animation (bob up and down)
    if (this.animation === 'walking') {
      const bobAmount = Math.sin(Date.now() * 0.01) * 0.05;
      this.group.position.y = bobAmount;
    } else {
      this.group.position.y = 0;
    }
  }

  /**
   * Get the player's group for adding to scene
   */
  public getGroup(): Group {
    return this.group;
  }

  /**
   * Get player ID
   */
  public getPlayerId(): string {
    return this.playerId;
  }

  /**
   * Get player name
   */
  public getPlayerName(): string {
    return this.playerName;
  }

  /**
   * Get current position
   */
  public getPosition(): Vector3 {
    return this.currentPosition.clone();
  }

  /**
   * Set tile height (for terrain following)
   */
  public setTileHeight(height: number): void {
    this.currentPosition.y = height;
    this.targetPosition.y = height;
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    // Remove name tag
    if (this.nameTag && this.nameTag.parentElement) {
      document.body.removeChild(this.nameTag);
      this.nameTag = null;
    }

    // Dispose geometries and materials
    this.group.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        if (child.material instanceof MeshToonMaterial) {
          child.material.dispose();
        }
      }
    });
  }
}
