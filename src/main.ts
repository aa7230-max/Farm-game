import * as THREE from 'three';
import './ui/style.css';

import { Avatar } from './player/avatar';
import { KeyboardMove } from './input/keyboard';
import { DynamicJoystick } from './input/joystick';
import { buildVillage } from './world/village';
import { DayNight } from './world/dayNight';
import { Fireflies } from './world/fireflies';
import { ParticleBurst } from './world/particles';
import { TREE_STAGES, VillageTree, treeStageForExp } from './world/villageTree';
import { Farm, PLOT_STAGE_MAX, type Plot } from './features/farm';
import { addExp, expForNextLevel } from './features/growth';
import { Hud } from './ui/hud';
import { NotePanel } from './ui/notePanel';
import { LocalNoteService } from './services/notes';
import { LocalSaveService, defaultSave } from './services/save';

// M0+ : 파스텔 마을, 이동, 낮/밤, 우체통 쪽지, 이모지·텃밭, 레벨 성장 루프.
const app = document.getElementById('app')!;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x89f7fe);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 6.4, 8);

const ambient = new THREE.AmbientLight(0xffffff, 0.8);
const sun = new THREE.DirectionalLight(0xfffde7, 0.78);
sun.position.set(12, 20, 14);
scene.add(ambient, sun);

const village = buildVillage(scene);
const fireflies = new Fireflies(scene, 60);
const dayNight = new DayNight({
  scene,
  ambient,
  sun,
  windowMaterial: village.windowMaterial,
  fireflies,
});

const avatar = new Avatar(scene);
const tree = new VillageTree(scene, 0, -1.4);
village.obstacles.push({ minX: -0.45, maxX: 0.45, minZ: -1.85, maxZ: -0.95 });

const farm = new Farm(scene);
const burst = new ParticleBurst(scene, 128);

// ── 저장/불러오기 ───────────────────────────────────────────
const save = defaultSave();
const saveService = new LocalSaveService();
const noteService = new LocalNoteService();

const hud = new Hud({
  onEmote: (emoji) => doEmote(emoji),
  onWater: () => doWater(),
  onPrompt: () => triggerPrompt(),
  onDayToggle: () => {
    dayNight.cycle();
    hud.setDayPhase(dayNight.phase, dayNight.manual);
  },
});

const notePanel = new NotePanel(noteService);

const keyboard = new KeyboardMove();
keyboard.onAction = () => triggerPrompt();
const joystick = new DynamicJoystick(app);

// ── 육성 루프 ───────────────────────────────────────────────
function refreshProgress(levelsGained = 0): void {
  const p = save.progress;
  avatar.setLevel(p.level);
  hud.setProgress({
    level: p.level,
    exp: p.exp,
    need: expForNextLevel(p.level),
    gold: p.gold,
    harvests: p.harvests,
  });

  const treeStage = tree.setTotalExp(p.totalExp);
  hud.setTreeStage(TREE_STAGES[tree.stage - 1].name);
  if (treeStage > 0) celebrateTree(treeStage);
  if (levelsGained > 0) celebrateLevel(levelsGained);
}

function celebrateLevel(levels: number): void {
  const pos = avatar.group.position;
  hud.flashLevel();
  hud.showBubble(`🎉 Lv.${save.progress.level}`, 2200);
  hud.showToast(`🎉 레벨 ${save.progress.level} 달성!${levels > 1 ? ' 연속 레벨업!' : ''}`);
  burst.burst(pos.x, 1.2, pos.z, {
    count: 26,
    colors: [0xffd54f, 0xf48fb1, 0x81d4fa, 0xa5d6a7],
    speed: 2.2,
    up: 3.2,
    gravity: 4,
    size: 0.07,
    life: 1.1,
  });
}

function celebrateTree(stage: number): void {
  hud.showToast(`🌳 마을 나무가 '${TREE_STAGES[stage - 1].name}'이 되었어요!`);
  burst.burst(0, 1.9, -1.4, {
    count: 30,
    colors: [0xfff176, 0xa5d6a7, 0xf8bbd0, 0xb3e5fc],
    speed: 2.4,
    up: 3.4,
    gravity: 3.2,
    size: 0.08,
    life: 1.3,
  });
}

function persist(): void {
  void saveService.save(save);
}

// ── 상호작용 ────────────────────────────────────────────────
function doEmote(emoji: string): void {
  const pos = avatar.group.position;
  hud.showBubble(emoji);
  avatar.playAction();
  const colors: Record<string, number[]> = {
    '❤️': [0xff8a80, 0xffcdd2],
    '✨': [0xfff59d, 0xfff176],
    '🌾': [0xffd54f, 0xc5e1a5],
    '👋': [0xb3e5fc, 0x81d4fa],
  };
  burst.burst(pos.x, 1.25, pos.z, {
    count: 10,
    colors: colors[emoji] ?? [0xffffff],
    speed: 1.2,
    up: 2,
    gravity: 2.4,
    size: 0.06,
    life: 0.9,
  });
}

function doWater(target?: Plot): void {
  const pos = avatar.group.position;
  const plot = target ?? farm.nearest(pos.x, pos.z, 1.9);
  if (!plot) {
    hud.showBubble('💧');
    hud.showToast('텃밭 가까이에서 물을 줄 수 있어요');
    return;
  }

  avatar.playAction();
  const stage = farm.water(plot);
  burst.burst(plot.x, 0.4, plot.z, {
    count: 10,
    colors: [0x81d4fa, 0xb3e5fc],
    speed: 0.8,
    up: 1.8,
    gravity: 5,
    size: 0.05,
    life: 0.7,
  });

  if (stage < 0) {
    hud.showBubble('🌾');
    hud.showToast('이미 다 자랐어요. 수확해 보세요!');
    return;
  }

  save.plots = farm.stages();
  const levels = addExp(save.progress, 2);
  hud.showBubble(stage >= PLOT_STAGE_MAX ? '🌱 다 자랐어!' : '💧');
  refreshProgress(levels);
  persist();
}

function doHarvest(plot: Plot): void {
  if (!farm.harvest(plot)) return;
  avatar.playAction();
  save.plots = farm.stages();
  save.progress.gold += 8;
  save.progress.harvests += 1;
  const levels = addExp(save.progress, 12);

  burst.burst(plot.x, 0.55, plot.z, {
    count: 14,
    colors: [0xffd54f, 0xfff176, 0xfff59d],
    speed: 1.5,
    up: 2.4,
    gravity: 3.4,
    size: 0.06,
    life: 1,
  });
  hud.showBubble('+8🪙');
  hud.showToast('🌾 수확! 골드 +8, EXP +12');
  refreshProgress(levels);
  persist();
}

function triggerPrompt(): void {
  if (notePanel.isOpen) return;
  const pos = avatar.group.position;
  const plot = farm.nearest(pos.x, pos.z, 1.7);
  if (plot) {
    if (plot.stage >= PLOT_STAGE_MAX) doHarvest(plot);
    else doWater(plot);
    return;
  }
  const mailbox = village.mailboxPosition;
  if (Math.hypot(mailbox.x - pos.x, mailbox.z - pos.z) < 1.5) notePanel.open();
}

// ── 매 프레임 상태 ──────────────────────────────────────────
const camGoal = new THREE.Vector3();
const camOffset = new THREE.Vector3(0, 6.4, 6.4);
const bubblePoint = new THREE.Vector3();

function resolvePrompt(): void {
  if (notePanel.isOpen) {
    hud.setPrompt(null);
    return;
  }
  const pos = avatar.group.position;
  const plot = farm.nearest(pos.x, pos.z, 1.7);
  if (plot) {
    hud.setPrompt(plot.stage >= PLOT_STAGE_MAX ? 'harvest' : 'water');
    return;
  }
  const mailbox = village.mailboxPosition;
  hud.setPrompt(Math.hypot(mailbox.x - pos.x, mailbox.z - pos.z) < 1.5 ? 'note' : null);
}

function onResize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

const clock = new THREE.Clock();
let elapsed = 0;

function animate(): void {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  const keyVec = keyboard.read();
  const joyVec = joystick.vector;
  let ix = keyVec.x + joyVec.x;
  let iz = keyVec.z + joyVec.z;
  const len = Math.hypot(ix, iz);
  if (len > 1) {
    ix /= len;
    iz /= len;
  }

  avatar.update(dt, ix, iz, village.obstacles);
  farm.update(dt, elapsed);
  tree.update(dt, elapsed);
  fireflies.update(elapsed);
  burst.update(dt, 3.2);
  dayNight.update(dt);
  resolvePrompt();

  const pos = avatar.group.position;
  camGoal.copy(pos).add(camOffset);
  camera.position.lerp(camGoal, 1 - Math.exp(-6 * dt));
  camera.lookAt(pos.x, 0.55, pos.z);

  // 말풍선을 캐릭터 머리 위 화면 좌표에 붙입니다.
  bubblePoint.copy(avatar.headPosition).project(camera);
  hud.placeBubble(
    (bubblePoint.x * 0.5 + 0.5) * window.innerWidth,
    (-bubblePoint.y * 0.5 + 0.5) * window.innerHeight,
  );

  renderer.render(scene, camera);
}

async function boot(): Promise<void> {
  const loaded = await saveService.load();
  save.progress = loaded.progress;
  save.plots = loaded.plots;
  farm.setStages(save.plots);
  tree.snapToStage(treeStageForExp(save.progress.totalExp));
  refreshProgress();

  hud.setDayPhase(dayNight.phase, dayNight.manual);
  hud.showToast('화면을 드래그하거나 WASD로 이동해 보세요');
  document.getElementById('boot')?.remove();
  // 검증·디버깅용 최소 핸들 (헤드리스 테스트에서 렌더 상태를 확인)
  (window as unknown as { __farm?: unknown }).__farm = { renderer, scene, avatar, farm, tree, save, dayNight };
  animate();
}

void boot();
