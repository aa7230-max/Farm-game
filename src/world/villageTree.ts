// 광장 중앙의 마을 나무. 모두의 공동 성장 목표입니다.
// 쌓인 총 경험치에 따라 1단계(어린 묘목) → 2단계(푸른 나무) → 3단계(풍성한 수관 + 열매)로 자라고,
// 단계가 오르면 새 모습이 작은 크기에서 통통 튀듯 커집니다.

import * as THREE from 'three';

export interface TreeStageInfo {
  stage: number;
  name: string;
  minExp: number;
}

export const TREE_STAGES: TreeStageInfo[] = [
  { stage: 1, name: '어린 묘목', minExp: 0 },
  { stage: 2, name: '푸른 나무', minExp: 20 },
  { stage: 3, name: '풍성한 나무', minExp: 60 },
];

export function treeStageForExp(totalExp: number): number {
  let stage = 1;
  for (const info of TREE_STAGES) {
    if (totalExp >= info.minExp) stage = info.stage;
  }
  return stage;
}

interface StageParts {
  root: THREE.Group;
  sway: THREE.Group;
  glow: THREE.Mesh[];
}

export class VillageTree {
  readonly group = new THREE.Group();
  stage = 1;

  private readonly stages: StageParts[] = [];
  private readonly scaleTargets = [0, 0, 0];
  private time = 0;

  constructor(scene: THREE.Scene, x = 0, z = -1.6) {
    this.group.position.set(x, 0, z);
    this.stages.push(this.buildSeedling());
    this.stages.push(this.buildYoungTree());
    this.stages.push(this.buildFullTree());
    this.stages.forEach((parts, i) => {
      parts.root.visible = i === 0;
      parts.root.scale.setScalar(i === 0 ? 1 : 0.001);
      this.group.add(parts.root);
    });
    scene.add(this.group);
  }

  /** 총 경험치를 반영합니다. 새 단계로 올라갔으면 그 단계 숫자를, 아니면 0을 돌려줍니다. */
  setTotalExp(totalExp: number): number {
    const next = treeStageForExp(totalExp);
    if (next === this.stage) return 0;
    this.stage = next;
    return next;
  }

  /** 저장된 값을 불러올 때 애니메이션 없이 맞춥니다. */
  snapToStage(stage: number): void {
    this.stage = stage;
    this.stages.forEach((parts, i) => {
      const active = i === stage - 1;
      parts.root.visible = active;
      parts.root.scale.setScalar(active ? 1 : 0.001);
      this.scaleTargets[i] = active ? 1 : 0.001;
    });
  }

  update(dt: number, elapsed: number): void {
    this.time = elapsed;
    const activeIndex = this.stage - 1;
    for (let i = 0; i < this.stages.length; i++) {
      const parts = this.stages[i];
      const target = i === activeIndex ? 1 : 0.001;
      this.scaleTargets[i] += (target - this.scaleTargets[i]) * Math.min(1, dt * 4);
      const s = this.scaleTargets[i];
      if (s < 0.01 && i !== activeIndex) {
        parts.root.visible = false;
        continue;
      }
      parts.root.visible = true;
      parts.root.scale.setScalar(s);
    }

    const active = this.stages[activeIndex];
    if (!active || !active.root.visible) return;
    // 바람에 살랑이는 느낌
    active.sway.rotation.z = Math.sin(this.time * 0.9) * 0.035;
    active.sway.rotation.x = Math.cos(this.time * 0.7) * 0.02;
    // 열매 반짝임
    for (let i = 0; i < active.glow.length; i++) {
      const g = active.glow[i];
      const pulse = 0.75 + 0.35 * Math.sin(this.time * 2.4 + i * 1.7);
      g.scale.setScalar(pulse);
    }
  }

  // ── 단계별 모습 ─────────────────────────────────────────
  private buildSeedling(): StageParts {
    const root = new THREE.Group();
    const sway = new THREE.Group();
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.55, 0.12, 12),
      new THREE.MeshLambertMaterial({ color: 0xd7b899 }),
    );
    soil.position.y = 0.06;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.07, 0.5, 6),
      new THREE.MeshLambertMaterial({ color: 0xa1887f }),
    );
    trunk.position.y = 0.36;
    const leaves = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.24, 0),
      new THREE.MeshLambertMaterial({ color: 0xa5d6a7 }),
    );
    leaves.position.y = 0.68;
    const leaf2 = leaves.clone();
    leaf2.scale.setScalar(0.7);
    leaf2.position.set(0.16, 0.6, 0.06);
    sway.add(trunk, leaves, leaf2);
    root.add(soil, sway);
    return { root, sway, glow: [] };
  }

  private buildYoungTree(): StageParts {
    const root = new THREE.Group();
    const sway = new THREE.Group();
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.6, 0.14, 12),
      new THREE.MeshLambertMaterial({ color: 0xd7b899 }),
    );
    soil.position.y = 0.07;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.15, 1.0, 7),
      new THREE.MeshLambertMaterial({ color: 0x9c7b68 }),
    );
    trunk.position.y = 0.62;

    const canopyMat = new THREE.MeshLambertMaterial({ color: 0x81c784 });
    const canopyMatLight = new THREE.MeshLambertMaterial({ color: 0xa5d6a7 });
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 0), canopyMat);
    c1.position.y = 1.24;
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), canopyMatLight);
    c2.position.set(0.34, 1.05, 0.1);
    const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), canopyMatLight);
    c3.position.set(-0.32, 1.08, -0.12);

    sway.add(trunk, c1, c2, c3);
    root.add(soil, sway);
    return { root, sway, glow: [] };
  }

  private buildFullTree(): StageParts {
    const root = new THREE.Group();
    const sway = new THREE.Group();
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.7, 0.16, 14),
      new THREE.MeshLambertMaterial({ color: 0xd7b899 }),
    );
    soil.position.y = 0.08;

    // 뿌리 근처 꽃 테두리
    const ringMat = new THREE.MeshLambertMaterial({ color: 0xf8bbd0 });
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), ringMat);
      petal.position.set(Math.cos(angle) * 0.72, 0.1, Math.sin(angle) * 0.72);
      root.add(petal);
    }

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.24, 1.45, 8),
      new THREE.MeshLambertMaterial({ color: 0x8d6e63 }),
    );
    trunk.position.y = 0.82;

    const mats = [
      new THREE.MeshLambertMaterial({ color: 0x66bb6a }),
      new THREE.MeshLambertMaterial({ color: 0x81c784 }),
      new THREE.MeshLambertMaterial({ color: 0xa5d6a7 }),
    ];
    const blobs: Array<[number, number, number, number, number]> = [
      [0, 1.72, 0, 0.72, 0],
      [0.52, 1.5, 0.2, 0.48, 1],
      [-0.5, 1.52, -0.14, 0.5, 1],
      [0.14, 1.42, 0.5, 0.44, 2],
      [-0.18, 1.9, -0.3, 0.42, 2],
    ];
    for (const [bx, by, bz, radius, matIndex] of blobs) {
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 0), mats[matIndex]);
      blob.position.set(bx, by, bz);
      sway.add(blob);
    }
    sway.add(trunk);

    // 반짝이는 열매
    const glowMat = new THREE.MeshLambertMaterial({ color: 0xffd54f, emissive: 0xffb300 });
    const glow: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + 0.4;
      const fruit = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), glowMat);
      fruit.position.set(Math.cos(angle) * 0.66, 1.5 + Math.sin(i * 1.3) * 0.28, Math.sin(angle) * 0.66);
      sway.add(fruit);
      glow.push(fruit);
    }

    root.add(soil, sway);
    return { root, sway, glow };
  }
}
