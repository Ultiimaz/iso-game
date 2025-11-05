import { OrthographicCamera, Vector3 } from 'three';

/**
 * Isometric camera setup for the game
 * Uses orthographic projection with classic isometric angle
 */
export class IsometricCamera {
  public camera: OrthographicCamera;
  private aspect: number;
  private zoom: number = 15;
  private targetPosition: Vector3 = new Vector3(0, 0, 0);
  private currentLookAt: Vector3 = new Vector3(0, 0, 0);
  private followSpeed: number = 3.0; // How fast camera follows

  constructor(aspect: number) {
    this.aspect = aspect;

    // Create orthographic camera with proper frustum
    const frustumSize = this.zoom;
    const left = (-frustumSize * aspect) / 2;
    const right = (frustumSize * aspect) / 2;
    const top = frustumSize / 2;
    const bottom = -frustumSize / 2;

    this.camera = new OrthographicCamera(left, right, top, bottom, 1, 1000);

    // Position camera for isometric view
    // 45° rotation around Y-axis, elevated for proper angle
    const distance = 50;
    this.camera.position.set(distance, distance, distance);
    this.camera.lookAt(new Vector3(0, 0, 0));
  }

  /**
   * Update camera aspect ratio (call on window resize)
   */
  public updateAspect(aspect: number): void {
    this.aspect = aspect;
    const frustumSize = this.zoom;

    this.camera.left = (-frustumSize * aspect) / 2;
    this.camera.right = (frustumSize * aspect) / 2;
    this.camera.top = frustumSize / 2;
    this.camera.bottom = -frustumSize / 2;

    this.camera.updateProjectionMatrix();
  }

  /**
   * Adjust zoom level
   */
  public setZoom(zoomLevel: number): void {
    this.zoom = Math.max(10, Math.min(100, zoomLevel));
    this.updateAspect(this.aspect);
  }

  /**
   * Pan camera to look at a specific world position
   */
  public lookAtPosition(x: number, y: number, z: number): void {
    const currentPos = this.camera.position.clone();
    const offset = currentPos.clone().sub(new Vector3(0, 0, 0));

    this.camera.position.set(x + offset.x, y + offset.y, z + offset.z);
    this.camera.lookAt(new Vector3(x, y, z));
  }

  /**
   * Set target position for camera to follow
   */
  public setFollowTarget(x: number, y: number, z: number): void {
    this.targetPosition.set(x, y, z);
  }

  /**
   * Update camera to smoothly follow target
   * Call this in the game loop with deltaTime
   */
  public update(deltaTime: number): void {
    // Smoothly interpolate to target position
    this.currentLookAt.lerp(this.targetPosition, deltaTime * this.followSpeed);

    // Calculate camera offset from isometric angle
    const distance = 50;
    this.camera.position.set(
      this.currentLookAt.x + distance,
      this.currentLookAt.y + distance,
      this.currentLookAt.z + distance
    );

    this.camera.lookAt(this.currentLookAt);
  }

  /**
   * Set camera follow speed
   */
  public setFollowSpeed(speed: number): void {
    this.followSpeed = speed;
  }
}
