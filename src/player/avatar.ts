// 파스텔 로우폴리 캐릭터.
// 이동 방향으로 부드럽게 돌고, 걸을 때 통통 튀는 바운스를 넣었습니다.
// 레벨이 오르면 손의 물뿌리개 색이 화려해지고 머리 장식(새싹 → 꽃봉오리 → 황금 왕관)이 커집니다.

import * as THREE from 'three';
import type { Obstacle } from '../world/village';
import { decorationTierForLevel } from '../features/growth';

export const MAP_BOUND = 6.8;
const SPEED = 3.2;
const RADIUS = 0.28;

interface CanTier {
  color: number;
  emissive: number;
  scale: number;
}

const CAN_TIERS: CanTier[] = [
  { color: 0xb0bec5, emissive: 0x000000, scale: 1 },
  { color: 0x80cbc4, emissive: 0x1b5e20, scale: 1.06 },
  { color: 0xffab91, emissive: 0xbf360c, scale: 1.14 },
  { color: 0xffd54f, emissive: 0xff8f00, scale: 1.24 },
];

const SKIN = 0xffe0bd;

function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export class Avatar {
  readonly group = new THREE.Group();

  private readonly rig = new THREE.Group();
  private readonly deco = new THREE.Group();
  private readonly decoGroups: THREE.Group[] = [];
  private readonly can = new THREE.Group();
  private readonly canMaterial: THREE.MeshLambertMaterial;
  private readonly canLiquidMaterial: THREE.MeshLambertMaterial;
  private readonly armRight = new THREE.Group();

  private facing = 0;
  private walkPhase = 0;
  private elapsed = 0;
  private actionTimer = 0;
  private level = 1;

  constructor(scene: THREE.Scene) {
    this.group.add(this.rig);
    this.group.position.set(0, 0, 1.6);

    // ── 몸통 ────────────────────────────────────────────────
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.2, 0.22, 4, 10),
      new THREE.MeshLambertMaterial({ color: 0x9fd8f5 }),
    );
    body.position.y = 0.52;

    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.24, 0.05),
      new THREE.MeshLambertMaterial({ color: 0xfff3e0 }),
    );
    apron.position.set(0, 0.47, 0.19);
    apron.rotation.x = -0.08;

    const bootMat = new THREE.MeshLambertMaterial({ color: 0x8d6e63 });
    const bootGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.16, 8);
    const bootL = new THREE.Mesh(bootGeo, bootMat);
    bootL.position.set(-0.1, 0.09, 0.01);
    const bootR = new THREE.Mesh(bootGeo, bootMat);
    bootR.position.set(0.1, 0.09, 0.01);

    // ── 팔 ──────────────────────────────────────────────────
    const armGeo = new THREE.CapsuleGeometry(0.055, 0.16, 4, 8);
    const armMat = new THREE.MeshLambertMaterial({ color: 0x9fd8f5 });
    const armLeft = new THREE.Mesh(armGeo, armMat);
    armLeft.position.set(-0.25, 0.55, 0);
    armLeft.rotation.z = 0.28;

    this.armRight.position.set(0.25, 0.6, 0.02);
    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.rotation.z = -0.28;
    this.armRight.add(rightArm);

    // ── 물뿌리개 (오른손) ────────────────────────────────────
    this.canMaterial = new THREE.MeshLambertMaterial({ color: 0xb0bec5 });
    this.canLiquidMaterial = new THREE.MeshLambertMaterial({
      color: 0x81d4fa,
      emissive: 0x0277bd,
      emissiveIntensity: 0.4,
    });
    this.can.position.set(0.12, -0.14, 0.12);
    this.can.rotation.z = -0.2;
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.14, 8), this.canMaterial);
    const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.22, 6), this.canMaterial);
    canSpout.position.set(0.13, 0.05, 0);
    canSpout.rotation.z = -1.0;
    const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 10), this.canMaterial);
    canHandle.position.set(-0.1, 0.04, 0);
    canHandle.rotation.y = Math.PI / 2;
    const canLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.02, 8),
      this.canLiquidMaterial,
    );
    canLiquid.position.y = 0.07;
    this.can.add(canBody, canSpout, canHandle, canLiquid);
    this.armRight.add(this.can);

    // ── 머리 ────────────────────────────────────────────────
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.94;
    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.22, 1),
      new THREE.MeshLambertMaterial({ color: SKIN }),
    );
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x3e2723 });
    const eyeGeo = new THREE.SphereGeometry(0.026, 6, 6);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.075, 0.02, 0.2);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.075, 0.02, 0.2);
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xffab91 });
    const blushGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const blushL = new THREE.Mesh(blushGeo, blushMat);
    blushL.position.set(-0.135, -0.05, 0.16);
    blushL.scale.z = 0.5;
    const blushR = new THREE.Mesh(blushGeo, blushMat);
    blushR.position.set(0.135, -0.05, 0.16);
    blushR.scale.z = 0.5;

    // 밀짚모자 (얼굴이 가려지지 않게 챙을 조금 작게)
    const hatMat = new THREE.MeshLambertMaterial({ color: 0xfff59d });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.03, 12), hatMat);
    brim.position.y = 0.19;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.13, 10), hatMat);
    crown.position.y = 0.27;
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.185, 0.04, 12),
      new THREE.MeshLambertMaterial({ color: 0xf48fb1 }),
    );
    ribbon.position.y = 0.22;

    headGroup.add(head, eyeL, eyeR, blushL, blushR, brim, crown, ribbon);
    // 모자 꼭대기 바로 위에 레벨 장식을 얹습니다.
    this.deco.position.y = 0.35;
    headGroup.add(this.deco);

    this.buildDecorations();

    // ── 가방 ────────────────────────────────────────────────
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.2, 0.12),
      new THREE.MeshLambertMaterial({ color: 0xf5cba7 }),
    );
    bag.position.set(-0.24, 0.46, -0.1);
    bag.rotation.y = 0.3;
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.34, 0.05),
      new THREE.MeshLambertMaterial({ color: 0xe0b48c }),
    );
    strap.position.set(-0.15, 0.65, -0.04);
    strap.rotation.z = 0.4;

    // ── 발밑 그림자 ─────────────────────────────────────────
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 16),
      new THREE.MeshBasicMaterial({ color: 0x5d4037, transparent: true, opacity: 0.16, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.01;

    this.rig.add(body, apron, bootL, bootR, armLeft, this.armRight, headGroup, bag, strap);
    this.group.add(shadow);
    scene.add(this.group);

    this.setLevel(1);
  }

  private buildDecorations(): void {
    // Lv2: 새싹
    const sprout = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.14, 5),
      new THREE.MeshLambertMaterial({ color: 0x7cb342 }),
    );
    stem.position.y = 0.07;
    const leafGeo = new THREE.SphereGeometry(0.075, 6, 4);
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x9ccc65 });
    const leafL = new THREE.Mesh(leafGeo, leafMat);
    leafL.scale.set(1, 0.4, 0.7);
    leafL.position.set(-0.08, 0.14, 0);
    leafL.rotation.z = 0.5;
    const leafR = new THREE.Mesh(leafGeo, leafMat);
    leafR.scale.set(1, 0.4, 0.7);
    leafR.position.set(0.08, 0.15, 0);
    leafR.rotation.z = -0.5;
    sprout.add(stem, leafL, leafR);

    // Lv3: 꽃봉오리
    const bud = new THREE.Group();
    const budStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.18, 5),
      new THREE.MeshLambertMaterial({ color: 0x7cb342 }),
    );
    budStem.position.y = 0.09;
    const budLeaf = new THREE.Mesh(leafGeo, leafMat);
    budLeaf.scale.set(1, 0.45, 0.7);
    budLeaf.position.set(0.09, 0.1, 0);
    budLeaf.rotation.z = -0.6;
    const budHead = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.1, 0),
      new THREE.MeshLambertMaterial({ color: 0xf48fb1 }),
    );
    budHead.position.y = 0.25;
    const budTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.1, 6),
      new THREE.MeshLambertMaterial({ color: 0xf8bbd0 }),
    );
    budTip.position.y = 0.35;
    bud.add(budStem, budLeaf, budHead, budTip);

    // Lv4+: 황금 왕관 + 별
    const crown = new THREE.Group();
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xffd54f, emissive: 0xffa000 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.09, 10, 1, true), goldMat);
    band.position.y = 0.05;
    band.material.side = THREE.DoubleSide;
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), goldMat);
      spike.position.set(Math.cos(angle) * 0.16, 0.14, Math.sin(angle) * 0.16);
      crown.add(spike);
    }
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff176 }),
    );
    star.position.y = 0.26;
    crown.add(star);

    this.decoGroups.push(sprout, bud, crown);
    this.deco.add(sprout, bud, crown);
    // 멀리서도 바로 보이도록 장식 자체를 크게 만듭니다.
    sprout.scale.setScalar(1.9);
    bud.scale.setScalar(1.6);
    crown.scale.setScalar(1.15);
  }

  setLevel(level: number): void {
    this.level = level;
    const tier = decorationTierForLevel(level);
    const can = CAN_TIERS[tier - 1];
    this.canMaterial.color.setHex(can.color);
    this.canMaterial.emissive.setHex(can.emissive);
    this.canMaterial.emissiveIntensity = tier === 1 ? 0 : 0.45;
    this.can.scale.setScalar(can.scale);

    // 장식 교체: tier 2 → 새싹, 3 → 꽃봉오리, 4 → 왕관
    this.decoGroups.forEach((group, i) => {
      group.visible = tier === i + 2;
    });
    // Lv4 이후에는 레벨마다 조금씩 더 커집니다 (최대 1.6배).
    const extra = tier >= 4 ? Math.min(1.6, 1 + (level - 4) * 0.12) : 1;
    this.deco.scale.setScalar(extra);
  }

  /** 물주기/수확할 때 팔을 한 번 들어 올리는 동작 */
  playAction(): void {
    this.actionTimer = 0.55;
  }

  get headPosition(): THREE.Vector3 {
    return this.headPoint;
  }

  private readonly headPoint = new THREE.Vector3(0, 1.75, 0);

  update(dt: number, inputX: number, inputZ: number, obstacles: Obstacle[]): void {
    this.elapsed += dt;
    const pos = this.group.position;

    let length = Math.hypot(inputX, inputZ);
    if (length > 1) length = 1;
    const moving = length > 0.05;

    if (moving) {
      const dirX = inputX / Math.max(0.0001, Math.hypot(inputX, inputZ));
      const dirZ = inputZ / Math.max(0.0001, Math.hypot(inputX, inputZ));
      const step = SPEED * length * dt;
      pos.x += dirX * step;
      pos.z += dirZ * step;

      const target = Math.atan2(dirX, dirZ);
      this.facing = lerpAngle(this.facing, target, Math.min(1, dt * 12));
    }

    pos.x = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, pos.x));
    pos.z = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, pos.z));
    for (const obstacle of obstacles) this.pushOut(obstacle);

    this.group.rotation.y = this.facing;

    // 걷기 바운스
    this.walkPhase += moving ? dt * 10 : 0;
    const bounce = moving
      ? Math.abs(Math.sin(this.walkPhase)) * 0.075
      : Math.sin(this.elapsed * 2.2) * 0.012;
    this.rig.position.y = bounce;
    this.rig.rotation.z = moving ? Math.sin(this.walkPhase * 2) * 0.03 : 0;

    // 오른팔 동작
    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      const t = 1 - this.actionTimer / 0.55;
      this.armRight.rotation.x = -Math.sin(t * Math.PI) * 1.1;
    } else if (moving) {
      this.armRight.rotation.x = Math.sin(this.walkPhase) * 0.25;
    } else {
      this.armRight.rotation.x += (0 - this.armRight.rotation.x) * Math.min(1, dt * 6);
    }

    const s = this.group.scale.x;
    this.headPoint.set(pos.x, 1.75 * s + bounce, pos.z);
  }

  private pushOut(obstacle: Obstacle): void {
    const pos = this.group.position;
    const left = obstacle.minX - RADIUS;
    const right = obstacle.maxX + RADIUS;
    const back = obstacle.minZ - RADIUS;
    const front = obstacle.maxZ + RADIUS;
    if (pos.x <= left || pos.x >= right || pos.z <= back || pos.z >= front) return;

    const dLeft = pos.x - left;
    const dRight = right - pos.x;
    const dBack = pos.z - back;
    const dFront = front - pos.z;
    const min = Math.min(dLeft, dRight, dBack, dFront);
    if (min === dLeft) pos.x = left;
    else if (min === dRight) pos.x = right;
    else if (min === dBack) pos.z = back;
    else pos.z = front;
  }

  get currentLevel(): number {
    return this.level;
  }
}
