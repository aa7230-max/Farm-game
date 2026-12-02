// 현실 시간 기반 낮/밤 전환.
// 아침(6~11) / 낮(11~17) / 노을(17~20) / 밤(20~6) 네 구간에 맞춰
// 하늘색·조명·집 창문 불빛·반딧불이를 바꿉니다. 전환은 1.4초 동안 부드럽게 보간합니다.
// HUD 토글은 테스트용 수동 전환입니다.

import * as THREE from 'three';
import type { Fireflies } from './fireflies';

export type DayPhase = 'morning' | 'afternoon' | 'sunset' | 'night';

export const PHASES: DayPhase[] = ['morning', 'afternoon', 'sunset', 'night'];

export const PHASE_LABEL: Record<DayPhase, string> = {
  morning: '아침',
  afternoon: '낮',
  sunset: '노을',
  night: '밤',
};

export const PHASE_ICON: Record<DayPhase, string> = {
  morning: '🌅',
  afternoon: '☀️',
  sunset: '🌇',
  night: '🌙',
};

interface Look {
  sky: number;
  ambientColor: number;
  ambientIntensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  windowGlow: number;
  fireflies: number;
}

const LOOKS: Record<DayPhase, Look> = {
  morning: {
    sky: 0xc8ecff,
    ambientColor: 0xffffff,
    ambientIntensity: 0.78,
    sunColor: 0xfff1cf,
    sunIntensity: 0.8,
    sunPosition: [-10, 14, 12],
    windowGlow: 0.12,
    fireflies: 0,
  },
  afternoon: {
    sky: 0x89f7fe,
    ambientColor: 0xffffff,
    ambientIntensity: 0.8,
    sunColor: 0xfffde7,
    sunIntensity: 0.78,
    sunPosition: [12, 20, 14],
    windowGlow: 0,
    fireflies: 0,
  },
  sunset: {
    sky: 0xffc9b0,
    ambientColor: 0xffd9c9,
    ambientIntensity: 0.66,
    sunColor: 0xffab91,
    sunIntensity: 0.7,
    sunPosition: [-14, 9, 10],
    windowGlow: 0.55,
    fireflies: 0.15,
  },
  night: {
    sky: 0x27365e,
    ambientColor: 0x91a7ff,
    ambientIntensity: 0.36,
    sunColor: 0xb0c4ff,
    sunIntensity: 0.26,
    sunPosition: [-8, 16, -6],
    windowGlow: 1,
    fireflies: 1,
  },
};

export function phaseForHour(hour: number): DayPhase {
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}

export interface DayNightOptions {
  scene: THREE.Scene;
  ambient: THREE.AmbientLight;
  sun: THREE.DirectionalLight;
  windowMaterial: THREE.MeshLambertMaterial;
  fireflies: Fireflies;
}

export class DayNight {
  phase: DayPhase = 'afternoon';
  manual = false;

  private readonly targetColor = new THREE.Color();
  private readonly currentSky = new THREE.Color();
  private readonly currentAmbient = new THREE.Color();
  private readonly currentSun = new THREE.Color();
  private readonly currentWindow = new THREE.Color();
  private currentAmbientIntensity = 0.8;
  private currentSunIntensity = 0.8;
  private currentFireflies = 0;
  private readonly sunTarget = new THREE.Vector3();
  private clockTick = 0;

  constructor(private readonly opts: DayNightOptions) {
    this.setPhase(phaseForHour(new Date().getHours()), false);
    // 첫 프레임에 보간 없이 목표값으로 맞춥니다.
    this.currentSky.copy(this.targetColor);
    opts.scene.background = this.currentSky;
    this.currentAmbientIntensity = this.opts.ambient.intensity;
    this.currentSunIntensity = this.opts.sun.intensity;
    this.opts.fireflies.setIntensity(this.currentFireflies);
  }

  /** 테스트용 수동 전환: 자동 → 아침 → 낮 → 노을 → 밤 → 자동 */
  cycle(): void {
    if (!this.manual) {
      this.manual = true;
      this.setPhase('morning', true);
      return;
    }
    const index = PHASES.indexOf(this.phase);
    const next = index + 1;
    if (next >= PHASES.length) {
      this.manual = false;
      this.setPhase(phaseForHour(new Date().getHours()), true);
    } else {
      this.setPhase(PHASES[next], true);
    }
  }

  private setPhase(phase: DayPhase, animate: boolean): void {
    this.phase = phase;
    const look = LOOKS[phase];
    this.targetColor.setHex(look.sky);
    if (!animate) {
      this.opts.scene.background = this.currentSky.setHex(look.sky);
      this.opts.ambient.color.setHex(look.ambientColor);
      this.opts.ambient.intensity = look.ambientIntensity;
      this.opts.sun.color.setHex(look.sunColor);
      this.opts.sun.intensity = look.sunIntensity;
      this.opts.sun.position.set(...look.sunPosition);
      this.opts.windowMaterial.emissiveIntensity = look.windowGlow;
      this.currentWindow.setHex(look.windowGlow > 0 ? 0xffd54f : 0x000000);
      this.currentAmbientIntensity = look.ambientIntensity;
      this.currentSunIntensity = look.sunIntensity;
      this.currentFireflies = look.fireflies;
      this.opts.fireflies.setIntensity(look.fireflies);
      this.currentAmbient.copy(this.opts.ambient.color);
      this.currentSun.copy(this.opts.sun.color);
    }
  }

  update(dt: number): void {
    // 자동 모드에서는 5초에 한 번만 시계를 읽습니다. (프레임마다 Date 생성 방지)
    this.clockTick += dt;
    if (!this.manual && this.clockTick > 5) {
      this.clockTick = 0;
      const phase = phaseForHour(new Date().getHours());
      if (phase !== this.phase) this.setPhase(phase, true);
    }

    const look = LOOKS[this.phase];
    const k = Math.min(1, dt / 1.4);
    const scene = this.opts.scene;

    this.currentSky.lerp(this.targetColor, k);
    if (scene.background instanceof THREE.Color) scene.background.copy(this.currentSky);

    this.opts.ambient.color.lerp(this.currentAmbient.setHex(look.ambientColor), k);
    this.opts.ambient.intensity += (look.ambientIntensity - this.opts.ambient.intensity) * k;
    this.opts.sun.color.lerp(this.currentSun.setHex(look.sunColor), k);
    this.opts.sun.intensity += (look.sunIntensity - this.opts.sun.intensity) * k;
    this.sunTarget.set(look.sunPosition[0], look.sunPosition[1], look.sunPosition[2]);
    this.opts.sun.position.lerp(this.sunTarget, k);

    this.opts.windowMaterial.emissiveIntensity +=
      (look.windowGlow - this.opts.windowMaterial.emissiveIntensity) * k;

    const fireflies = look.fireflies;
    this.currentFireflies += (fireflies - this.currentFireflies) * k;
    this.opts.fireflies.setIntensity(this.currentFireflies);
  }
}
