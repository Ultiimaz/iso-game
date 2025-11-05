import {
  Scene,
  DirectionalLight,
  HemisphereLight,
  AmbientLight,
  Color,
} from 'three';

/**
 * Day/Night cycle system that updates lighting over time
 * Full cycle: 10 minutes (600 seconds)
 */
export class DayNightCycle {
  private scene: Scene;
  private sunLight: DirectionalLight;
  private hemisphereLight: HemisphereLight;
  private ambientLight: AmbientLight;
  private fillLight: DirectionalLight;
  private rimLight: DirectionalLight;

  private cycleTime: number = 0; // Current time in cycle (0-1)
  private cycleDuration: number = 600; // 10 minutes in seconds
  private timeSpeed: number = 1; // Speed multiplier

  // Time of day periods
  private readonly DAWN = 0.2;
  private readonly MORNING = 0.25;
  private readonly NOON = 0.5;
  private readonly EVENING = 0.75;
  private readonly DUSK = 0.8;
  private readonly MIDNIGHT = 0.0; // or 1.0

  constructor(
    scene: Scene,
    sunLight: DirectionalLight,
    hemisphereLight: HemisphereLight,
    ambientLight: AmbientLight,
    fillLight: DirectionalLight,
    rimLight: DirectionalLight,
    startTime: number = 0.25 // Start at morning
  ) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.hemisphereLight = hemisphereLight;
    this.ambientLight = ambientLight;
    this.fillLight = fillLight;
    this.rimLight = rimLight;
    this.cycleTime = startTime;

    // Initial update
    this.updateLighting();
  }

  /**
   * Update the day/night cycle
   */
  public update(deltaTime: number): void {
    // Advance time
    this.cycleTime += (deltaTime / this.cycleDuration) * this.timeSpeed;

    // Wrap around at 1.0
    if (this.cycleTime >= 1.0) {
      this.cycleTime -= 1.0;
    }

    // Update lighting
    this.updateLighting();
  }

  /**
   * Update all lights based on current time of day
   */
  private updateLighting(): void {
    const time = this.cycleTime;

    // Calculate sun position
    this.updateSunPosition(time);

    // Calculate light colors and intensities
    this.updateSunLight(time);
    this.updateHemisphereLight(time);
    this.updateAmbientLight(time);
    this.updateFillLight(time);
    this.updateRimLight(time);
  }

  /**
   * Update sun position in the sky
   */
  private updateSunPosition(time: number): void {
    // Sun moves in an arc across the sky
    // time 0.0 (midnight) -> behind and below
    // time 0.25 (morning) -> rising in east
    // time 0.5 (noon) -> directly overhead
    // time 0.75 (evening) -> setting in west
    // time 1.0 (midnight) -> behind and below

    const angle = time * Math.PI * 2; // Full circle

    const height = Math.sin(angle) * 100; // -100 to 100
    const x = Math.cos(angle) * 50;
    const z = 50;

    this.sunLight.position.set(x, Math.max(height, 10), z);
  }

  /**
   * Update sun/directional light
   */
  private updateSunLight(time: number): void {
    let color: Color;
    let intensity: number;

    if (time < this.DAWN) {
      // Night (midnight to dawn)
      color = new Color(0x1a1a3e); // Dark blue
      intensity = 0.1;
    } else if (time < this.MORNING) {
      // Dawn (sunrise)
      const t = (time - this.DAWN) / (this.MORNING - this.DAWN);
      color = new Color().lerpColors(
        new Color(0xffa500), // Orange
        new Color(0xfffaed), // Warm white
        t
      );
      intensity = 0.3 + t * 0.5; // 0.3 to 0.8
    } else if (time < this.EVENING) {
      // Day (morning to evening)
      const t = (time - this.MORNING) / (this.EVENING - this.MORNING);
      color = new Color(0xfffaed); // Bright warm sunlight
      intensity = 0.8;
    } else if (time < this.DUSK) {
      // Dusk (sunset)
      const t = (time - this.EVENING) / (this.DUSK - this.EVENING);
      color = new Color().lerpColors(
        new Color(0xfffaed), // Warm white
        new Color(0xff7f50), // Coral/orange
        t
      );
      intensity = 0.8 - t * 0.4; // 0.8 to 0.4
    } else {
      // Night (dusk to midnight)
      const t = (time - this.DUSK) / (1.0 - this.DUSK);
      color = new Color().lerpColors(
        new Color(0xff7f50), // Coral
        new Color(0x1a1a3e), // Dark blue
        t
      );
      intensity = 0.4 - t * 0.3; // 0.4 to 0.1
    }

    this.sunLight.color = color;
    this.sunLight.intensity = intensity;
  }

  /**
   * Update hemisphere light (sky/ground ambient)
   */
  private updateHemisphereLight(time: number): void {
    let skyColor: Color;
    let groundColor: Color;
    let intensity: number;

    if (time < this.DAWN) {
      // Night
      skyColor = new Color(0x0a0a1a); // Very dark blue
      groundColor = new Color(0x1a1a2e); // Dark ground
      intensity = 0.2;
    } else if (time < this.MORNING) {
      // Dawn
      const t = (time - this.DAWN) / (this.MORNING - this.DAWN);
      skyColor = new Color().lerpColors(
        new Color(0x0a0a1a),
        new Color(0xffffeb),
        t
      );
      groundColor = new Color().lerpColors(
        new Color(0x1a1a2e),
        new Color(0x7dd3fc),
        t
      );
      intensity = 0.2 + t * 0.4; // 0.2 to 0.6
    } else if (time < this.EVENING) {
      // Day
      skyColor = new Color(0xffffeb); // Bright sky
      groundColor = new Color(0x7dd3fc); // Light blue
      intensity = 0.6;
    } else if (time < this.DUSK) {
      // Dusk
      const t = (time - this.EVENING) / (this.DUSK - this.EVENING);
      skyColor = new Color().lerpColors(
        new Color(0xffffeb),
        new Color(0xff6b35),
        t
      );
      groundColor = new Color().lerpColors(
        new Color(0x7dd3fc),
        new Color(0x4a1942),
        t
      );
      intensity = 0.6 - t * 0.2; // 0.6 to 0.4
    } else {
      // Night
      const t = (time - this.DUSK) / (1.0 - this.DUSK);
      skyColor = new Color().lerpColors(
        new Color(0xff6b35),
        new Color(0x0a0a1a),
        t
      );
      groundColor = new Color().lerpColors(
        new Color(0x4a1942),
        new Color(0x1a1a2e),
        t
      );
      intensity = 0.4 - t * 0.2; // 0.4 to 0.2
    }

    this.hemisphereLight.color = skyColor;
    this.hemisphereLight.groundColor = groundColor;
    this.hemisphereLight.intensity = intensity;
  }

  /**
   * Update ambient light
   */
  private updateAmbientLight(time: number): void {
    let color: Color;
    let intensity: number;

    if (time < this.DAWN || time > this.DUSK) {
      // Night
      color = new Color(0x4a5f8f); // Cool blue
      intensity = 0.15;
    } else if (time < this.MORNING) {
      // Dawn
      const t = (time - this.DAWN) / (this.MORNING - this.DAWN);
      color = new Color().lerpColors(
        new Color(0x4a5f8f),
        new Color(0xfff4e6),
        t
      );
      intensity = 0.15 + t * 0.15; // 0.15 to 0.3
    } else if (time < this.EVENING) {
      // Day
      color = new Color(0xfff4e6); // Warm white
      intensity = 0.3;
    } else {
      // Dusk
      const t = (time - this.EVENING) / (this.DUSK - this.EVENING);
      color = new Color().lerpColors(
        new Color(0xfff4e6),
        new Color(0x4a5f8f),
        t
      );
      intensity = 0.3 - t * 0.15; // 0.3 to 0.15
    }

    this.ambientLight.color = color;
    this.ambientLight.intensity = intensity;
  }

  /**
   * Update fill light
   */
  private updateFillLight(time: number): void {
    if (time < this.DAWN || time > this.DUSK) {
      // Night - cool moonlight
      this.fillLight.color = new Color(0x6b8cce);
      this.fillLight.intensity = 0.2;
    } else {
      // Day - cool sky blue
      this.fillLight.color = new Color(0x9ec8ff);
      this.fillLight.intensity = 0.4;
    }
  }

  /**
   * Update rim light
   */
  private updateRimLight(time: number): void {
    if (time < this.DAWN || time > this.DUSK) {
      // Night - subtle blue
      this.rimLight.color = new Color(0x4a5f8f);
      this.rimLight.intensity = 0.1;
    } else if (time > this.EVENING && time < this.DUSK) {
      // Sunset - golden
      this.rimLight.color = new Color(0xffb347);
      this.rimLight.intensity = 0.4;
    } else {
      // Day - warm golden
      this.rimLight.color = new Color(0xffd9a8);
      this.rimLight.intensity = 0.3;
    }
  }

  /**
   * Get current time of day (0-1)
   */
  public getTime(): number {
    return this.cycleTime;
  }

  /**
   * Set time of day (0-1)
   */
  public setTime(time: number): void {
    this.cycleTime = time % 1.0;
    this.updateLighting();
  }

  /**
   * Set time speed multiplier
   */
  public setTimeSpeed(speed: number): void {
    this.timeSpeed = speed;
  }

  /**
   * Get time speed multiplier
   */
  public getTimeSpeed(): number {
    return this.timeSpeed;
  }

  /**
   * Get readable time string
   */
  public getTimeString(): string {
    const hours = Math.floor(this.cycleTime * 24);
    const minutes = Math.floor((this.cycleTime * 24 * 60) % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  /**
   * Get time of day description
   */
  public getTimeOfDay(): string {
    if (this.cycleTime < this.DAWN) return 'Night';
    if (this.cycleTime < this.MORNING) return 'Dawn';
    if (this.cycleTime < this.NOON) return 'Morning';
    if (this.cycleTime < this.EVENING) return 'Afternoon';
    if (this.cycleTime < this.DUSK) return 'Dusk';
    return 'Night';
  }

  /**
   * Check if it's currently daytime
   */
  public isDaytime(): boolean {
    return this.cycleTime >= this.MORNING && this.cycleTime < this.DUSK;
  }

  /**
   * Check if it's currently nighttime
   */
  public isNighttime(): boolean {
    return !this.isDaytime();
  }
}
