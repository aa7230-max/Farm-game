// 작은 텃밭 3칸. 물을 줄 때마다 씨앗 → 새싹 → 꽃봉오리 → 다 자람(수확 가능) 순서로 자랍니다.
// 다 자란 칸은 머리 위 별이 반짝이고, 수확하면 다시 씨앗부터 시작합니다.

import * as THREE from 'three';

export const PLOT_STAGE_MAX = 3;

export interface Plot {
  x: number;
  z: number;
  stage: number;
  grow: number;
  root: THREE.Group;
  stem: THREE.Mesh;
  leaves: THREE.Mesh[];
  bloom: THREE.Mesh;
  star: THREE.Group;
  sway: THREE.Group;
}

const BLOOM_COLORS = [0xf8bbd0, 0xfff176, 0xb39ddb];

export class Farm {
  readonly plots: Plot[] = [];
  private time = 0;

  constructor(scene: THREE.Scene) {
    const positions: Array<[number, number]> = [
      [-1.7, 4.4],
      [0, 4.4],
      [1.7, 4.4],
    ];
    positions.forEach(([x, z], i) => {
      const plot = this.buildPlot(x, z, BLOOM_COLORS[i % BLOOM_COLORS.length]);
      this.plots.push(plot);
      scene.add(plot.root);
    });
  }

  private buildPlot(x: number, z: number, bloomColor: number): Plot {
    const root = new THREE.Group();
    root.position.set(x, 0, z);

    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.16, 0.92),
      new THREE.MeshLambertMaterial({ color: 0x8d6e63 }),
    );
    soil.position.y = 0.08;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.06, 0.84),
      new THREE.MeshLambertMaterial({ color: 0xa1887f }),
    );
    top.position.y = 0.18;
    root.add(soil, top);

    const sway = new THREE.Group();
    sway.position.y = 0.2;

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 0.5, 6),
      new THREE.MeshLambertMaterial({ color: 0x7cb342 }),
    );
    stem.position.y = 0.25;

    const leafMat = new THREE.MeshLambertMaterial({ color: 0x9ccc65 });
    const leafGeo = new THREE.SphereGeometry(0.12, 6, 4);
    const leaves: THREE.Mesh[] = [];
    for (let i = 0; i < 2; i++) {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(1, 0.45, 0.8);
      leaf.position.set(i === 0 ? -0.14 : 0.14, 0.26 + i * 0.08, 0);
      leaf.rotation.z = i === 0 ? 0.5 : -0.5;
      sway.add(leaf);
      leaves.push(leaf);
    }

    const bloom = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.16, 0),
      new THREE.MeshLambertMaterial({ color: bloomColor }),
    );
    bloom.position.y = 0.6;

    const star = new THREE.Group();
    const starCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff176 }),
    );
    star.add(starCore);
    star.position.y = 0.95;

    sway.add(stem, bloom, star);
    root.add(sway);

    return { x, z, stage: 0, grow: 0, root, stem, leaves, bloom, star, sway };
  }

  /** (x, z)에서 가장 가까운 텃밭. maxDist 밖이면 null. */
  nearest(x: number, z: number, maxDist: number): Plot | null {
    let best: Plot | null = null;
    let bestDist = maxDist * maxDist;
    for (const plot of this.plots) {
      const dx = plot.x - x;
      const dz = plot.z - z;
      const d = dx * dx + dz * dz;
      if (d <= bestDist) {
        bestDist = d;
        best = plot;
      }
    }
    return best;
  }

  /** 물을 줍니다. 이미 다 자랐으면 -1을 돌려줍니다. */
  water(plot: Plot): number {
    if (plot.stage >= PLOT_STAGE_MAX) return -1;
    plot.stage += 1;
    return plot.stage;
  }

  /** 수확. 다 자라지 않았으면 false. */
  harvest(plot: Plot): boolean {
    if (plot.stage < PLOT_STAGE_MAX) return false;
    plot.stage = 0;
    return true;
  }

  setStages(stages: number[]): void {
    this.plots.forEach((plot, i) => {
      const stage = Math.max(0, Math.min(PLOT_STAGE_MAX, stages[i] ?? 0));
      plot.stage = stage;
      plot.grow = stage;
    });
  }

  stages(): number[] {
    return this.plots.map((plot) => plot.stage);
  }

  update(dt: number, elapsed: number): void {
    this.time = elapsed;
    for (const plot of this.plots) {
      plot.grow += (plot.stage - plot.grow) * Math.min(1, dt * 6);
      const g = plot.grow;

      // 씨앗 단계에서도 흙 위에 작은 싹이 보이도록 최소 크기를 둡니다.
      plot.sway.scale.setScalar(0.55 + g * 0.16);
      plot.stem.scale.y = 0.35 + g * 0.34;
      plot.stem.position.y = 0.25 * plot.stem.scale.y;

      const leafVisible = g >= 0.75;
      plot.leaves.forEach((leaf) => {
        leaf.visible = leafVisible;
      });

      const bloomScale = Math.max(0, g - 1.7);
      plot.bloom.visible = bloomScale > 0.05;
      plot.bloom.scale.setScalar(0.3 + bloomScale * 0.8);
      plot.bloom.position.y = 0.45 + g * 0.06;

      // 다 자라면 별이 떠서 반짝입니다.
      plot.star.visible = g > 2.75;
      if (plot.star.visible) {
        plot.star.position.y = 0.95 + Math.sin(elapsed * 2.6 + plot.x) * 0.06;
        plot.star.rotation.y = elapsed * 1.4;
        const pulse = 0.8 + 0.3 * Math.sin(elapsed * 4 + plot.z);
        plot.star.scale.setScalar(pulse);
      }

      plot.sway.rotation.z = Math.sin(elapsed * 1.3 + plot.x * 2) * 0.03;
    }
  }
}
