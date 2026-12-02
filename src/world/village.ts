// 마을 정적 오브젝트: 바닥 타일(InstancedMesh), 집, 우체통, 장식 나무와 꽃.
// 바닥 225개를 개별 Mesh로 두지 않고 광장/잔디 2개의 InstancedMesh로 묶어
// Draw call을 225 -> 2로 줄였습니다. (docs/performance-notes.md 5항)

import * as THREE from 'three';

export interface Obstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Village {
  windowMaterial: THREE.MeshLambertMaterial;
  mailboxPosition: THREE.Vector3;
  obstacles: Obstacle[];
}

export function buildVillage(scene: THREE.Scene): Village {
  // ── 바닥: 광장(7x7) + 잔디(176칸) ──────────────────────────
  // 타일을 정확히 1.0 크기로 붙여 칸 사이로 배경이 비치지 않게 합니다.
  const tileGeo = new THREE.BoxGeometry(1, 0.4, 1);
  const plazaMesh = new THREE.InstancedMesh(
    tileGeo,
    new THREE.MeshLambertMaterial({ color: 0xfff3e0 }),
    49,
  );
  const grassMesh = new THREE.InstancedMesh(
    tileGeo,
    new THREE.MeshLambertMaterial({ color: 0x9ccc65 }),
    176,
  );
  const matrix = new THREE.Matrix4();
  let plazaIndex = 0;
  let grassIndex = 0;
  for (let z = -7; z <= 7; z++) {
    for (let x = -7; x <= 7; x++) {
      const isPlaza = Math.abs(x) <= 3 && Math.abs(z) <= 3;
      matrix.makeTranslation(x, -0.2, z);
      if (isPlaza) plazaMesh.setMatrixAt(plazaIndex++, matrix);
      else grassMesh.setMatrixAt(grassIndex++, matrix);
    }
  }
  plazaMesh.instanceMatrix.needsUpdate = true;
  grassMesh.instanceMatrix.needsUpdate = true;
  scene.add(plazaMesh, grassMesh);

  // ── 집 한 채 (임시 도형, 나중에 GLB로 교체) ─────────────────
  const house = new THREE.Group();
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.1, 1.4),
    new THREE.MeshLambertMaterial({ color: 0xfff8e1 }),
  );
  walls.position.y = 0.55;

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.35, 0.85, 4),
    new THREE.MeshLambertMaterial({ color: 0xff8a65 }),
  );
  roof.position.y = 1.55;
  roof.rotation.y = Math.PI / 4;

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.62, 0.06),
    new THREE.MeshLambertMaterial({ color: 0x8d6e63 }),
  );
  door.position.set(0, 0.31, 0.71);

  // 밤이 되면 불이 들어오는 창문
  const windowMaterial = new THREE.MeshLambertMaterial({
    color: 0x90a4ae,
    emissive: 0xffd54f,
    emissiveIntensity: 0,
  });
  const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.06), windowMaterial);
  windowMesh.position.set(0.48, 0.72, 0.71);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.45, 0.2),
    new THREE.MeshLambertMaterial({ color: 0xd7ccc8 }),
  );
  chimney.position.set(-0.45, 1.6, -0.3);

  house.add(walls, roof, door, windowMesh, chimney);
  house.position.set(-3.4, 0, -3.4);
  scene.add(house);

  // ── 우체통: 집 옆 광장 ────────────────────────────────────
  const mailbox = new THREE.Group();
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.62, 8),
    new THREE.MeshLambertMaterial({ color: 0xa1887f }),
  );
  post.position.y = 0.31;
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.3, 0.5),
    new THREE.MeshLambertMaterial({ color: 0xef9a9a }),
  );
  box.position.y = 0.75;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.5, 10, 1, false, 0, Math.PI),
    new THREE.MeshLambertMaterial({ color: 0xe57373 }),
  );
  lid.rotation.x = Math.PI / 2;
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.9;
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.04, 0.03),
    new THREE.MeshLambertMaterial({ color: 0x5d4037 }),
  );
  slot.position.set(0, 0.82, 0.25);
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.18, 0.1),
    new THREE.MeshLambertMaterial({ color: 0xfff176 }),
  );
  flag.position.set(0.2, 0.93, 0);
  mailbox.add(post, box, lid, slot, flag);
  mailbox.position.set(-1.7, 0, -2.5);
  mailbox.rotation.y = 0.35;
  scene.add(mailbox);

  // ── 장식 나무 (InstancedMesh 2개: 줄기 + 잎) ───────────────
  const treePositions: Array<[number, number]> = [
    [-5.6, 2.2],
    [-5.9, -1.4],
    [5.4, -2.6],
    [5.9, 1.8],
    [-2.2, 5.8],
    [3.1, 5.9],
    [-6.1, 5.2],
    [6.2, 5.0],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.16, 0.9, 6);
  const leafGeo = new THREE.IcosahedronGeometry(0.62, 0);
  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshLambertMaterial({ color: 0xa1887f }),
    treePositions.length,
  );
  const leaves = new THREE.InstancedMesh(
    leafGeo,
    new THREE.MeshLambertMaterial({ color: 0x81c784 }),
    treePositions.length,
  );
  const trunkMatrix = new THREE.Matrix4();
  treePositions.forEach(([x, z], i) => {
    trunkMatrix.makeTranslation(x, 0.45, z);
    trunks.setMatrixAt(i, trunkMatrix);
    trunkMatrix.makeTranslation(x, 1.25, z);
    leaves.setMatrixAt(i, trunkMatrix);
  });
  trunks.instanceMatrix.needsUpdate = true;
  leaves.instanceMatrix.needsUpdate = true;
  scene.add(trunks, leaves);

  // ── 장식 꽃 (InstancedMesh + 인스턴스 색) ──────────────────
  const flowerCount = 22;
  const flowers = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.09, 0),
    new THREE.MeshLambertMaterial({ color: 0xffffff }),
    flowerCount,
  );
  const flowerColors = [0xfff59d, 0xf8bbd0, 0xb39ddb, 0xb2ebf2];
  const flowerColor = new THREE.Color();
  const flowerMatrix = new THREE.Matrix4();
  let seed = 7;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed % 1000) / 1000;
  };
  for (let i = 0; i < flowerCount; i++) {
    const x = (rand() - 0.5) * 13;
    const z = (rand() - 0.5) * 13;
    flowerMatrix.makeTranslation(x, 0.06, z);
    flowers.setMatrixAt(i, flowerMatrix);
    flowers.setColorAt(i, flowerColor.setHex(flowerColors[i % flowerColors.length]));
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  scene.add(flowers);

  return {
    windowMaterial,
    mailboxPosition: mailbox.position.clone(),
    obstacles: [
      // 집 본체
      { minX: -4.2, maxX: -2.6, minZ: -4.1, maxZ: -2.7 },
    ],
  };
}
