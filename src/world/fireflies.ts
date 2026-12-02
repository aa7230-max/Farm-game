// 밤에만 보이는 반딧불이.
// 시작할 때 정해진 개수를 InstancedMesh 하나로 만들고, 매 프레임 위치/크기만 갱신합니다.
// (풀링: 생성·파괴 없음, Draw call 1회)

import * as THREE from 'three';

export class Fireflies {
  readonly mesh: THREE.InstancedMesh;
  private intensity = 0;
  private readonly baseX: Float32Array;
  private readonly baseZ: Float32Array;
  private readonly phase: Float32Array;
  private readonly speed: Float32Array;
  private readonly count: number;
  private readonly matrix = new THREE.Matrix4();
  private readonly pos = new THREE.Vector3();
  private readonly quat = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();

  constructor(scene: THREE.Scene, count = 40) {
    this.count = count;
    this.baseX = new Float32Array(count);
    this.baseZ = new Float32Array(count);
    this.phase = new Float32Array(count);
    this.speed = new Float32Array(count);

    let seed = 11;
    const rand = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed % 1000) / 1000;
    };

    for (let i = 0; i < count; i++) {
      // 광장 바깥 잔디 구간에 흩뿌립니다.
      this.baseX[i] = (rand() - 0.5) * 12;
      this.baseZ[i] = (rand() - 0.5) * 12;
      this.phase[i] = rand() * Math.PI * 2;
      this.speed[i] = 0.4 + rand() * 0.7;
    }

    const material = new THREE.MeshBasicMaterial({
      color: 0xfff59d,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 0), material, count);
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  setIntensity(value: number): void {
    this.intensity = Math.max(0, Math.min(1, value));
    const material = this.mesh.material as THREE.MeshBasicMaterial;
    material.opacity = this.intensity;
    this.mesh.visible = this.intensity > 0.01;
  }

  update(time: number): void {
    if (!this.mesh.visible) return;
    for (let i = 0; i < this.count; i++) {
      const t = time * this.speed[i] + this.phase[i];
      this.pos.set(
        this.baseX[i] + Math.sin(t * 0.7) * 0.7,
        0.7 + Math.sin(t * 1.1) * 0.35,
        this.baseZ[i] + Math.cos(t * 0.55) * 0.7,
      );
      const twinkle = 0.55 + 0.45 * Math.sin(t * 3.1);
      const s = 0.55 + twinkle * 0.75;
      this.scale.set(s, s, s);
      this.matrix.compose(this.pos, this.quat, this.scale);
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
