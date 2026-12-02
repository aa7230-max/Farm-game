// 짧게 터지는 파티클(물방울, 레벨업 축하, 나무 성장 알림).
// 미리 만든 InstancedMesh 슬롯을 돌려 쓰는 풀입니다. 매 프레임 new 하지 않습니다.

import * as THREE from 'three';

export interface BurstOptions {
  count?: number;
  colors: number[];
  speed?: number;
  up?: number;
  gravity?: number;
  size?: number;
  life?: number;
}

export class ParticleBurst {
  private readonly mesh: THREE.InstancedMesh;
  private readonly capacity: number;
  private readonly px: Float32Array;
  private readonly py: Float32Array;
  private readonly pz: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly vz: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly size: Float32Array;
  private cursor = 0;
  private active = 0;

  private readonly matrix = new THREE.Matrix4();
  private readonly pos = new THREE.Vector3();
  private readonly quat = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();

  constructor(scene: THREE.Scene, capacity = 96) {
    this.capacity = capacity;
    this.px = new Float32Array(capacity);
    this.py = new Float32Array(capacity);
    this.pz = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.vz = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.size = new Float32Array(capacity);

    this.mesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }),
      capacity,
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = capacity;

    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < capacity; i++) {
      this.mesh.setMatrixAt(i, zero);
      this.mesh.setColorAt(i, this.color.setHex(0xffffff));
      this.maxLife[i] = 0;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  burst(x: number, y: number, z: number, opts: BurstOptions): void {
    const count = Math.min(opts.count ?? 12, this.capacity);
    const speed = opts.speed ?? 1.6;
    const up = opts.up ?? 1.8;
    const life = opts.life ?? 0.9;
    const size = opts.size ?? 0.07;

    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.capacity;

      const angle = (n / count) * Math.PI * 2 + Math.random() * 0.4;
      const radial = speed * (0.45 + Math.random() * 0.75);
      this.px[i] = x;
      this.py[i] = y;
      this.pz[i] = z;
      this.vx[i] = Math.cos(angle) * radial;
      this.vz[i] = Math.sin(angle) * radial;
      this.vy[i] = up * (0.6 + Math.random() * 0.8);
      this.life[i] = life * (0.75 + Math.random() * 0.5);
      this.maxLife[i] = this.life[i];
      this.size[i] = size * (0.7 + Math.random() * 0.7);

      this.mesh.setColorAt(i, this.color.setHex(opts.colors[n % opts.colors.length]));
    }
    this.active = Math.min(this.capacity, this.active + count);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number, gravity: number): void {
    if (this.active <= 0) return;
    let alive = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.maxLife[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.maxLife[i] = 0;
        this.matrix.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, this.matrix);
        continue;
      }
      alive++;
      this.vy[i] -= gravity * dt;
      this.px[i] += this.vx[i] * dt;
      this.py[i] += this.vy[i] * dt;
      this.pz[i] += this.vz[i] * dt;

      const k = this.life[i] / this.maxLife[i];
      const s = this.size[i] * (0.35 + k * 0.9);
      this.pos.set(this.px[i], this.py[i], this.pz[i]);
      this.scale.set(s, s, s);
      this.matrix.compose(this.pos, this.quat, this.scale);
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.active = alive;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
