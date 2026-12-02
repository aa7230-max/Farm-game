// HUD: 레벨/경험치 바/골드/수확 수/마을 나무 단계, 낮밤 토글, 상호작용 버튼,
// 이모지·물주기 퀵 버튼, 캐릭터 머리 위 말풍선, 토스트를 담당합니다.
// 3D 쪽에서는 DOM을 직접 만지지 않고 이 클래스의 메서드만 호출합니다.

import type { DayPhase } from '../world/dayNight';
import { PHASE_ICON, PHASE_LABEL } from '../world/dayNight';

export type PromptKind = 'note' | 'water' | 'harvest';

export interface HudCallbacks {
  onEmote(emoji: string): void;
  onWater(): void;
  onPrompt(): void;
  onDayToggle(): void;
}

export interface ProgressView {
  level: number;
  exp: number;
  need: number;
  gold: number;
  harvests: number;
}

const PROMPT_TEXT: Record<PromptKind, string> = {
  note: '💌 쪽지 남기고 읽기',
  water: '💧 물 주기',
  harvest: '🌾 수확하기',
};

export class Hud {
  private readonly panel: HTMLDivElement;
  private readonly levelEl: HTMLSpanElement;
  private readonly expFill: HTMLDivElement;
  private readonly goldEl: HTMLElement;
  private readonly harvestEl: HTMLElement;
  private readonly treeEl: HTMLElement;
  private readonly dayButton: HTMLButtonElement;
  private readonly promptButton: HTMLButtonElement;
  private readonly promptLabel: HTMLSpanElement;
  private readonly bubble: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private promptKind: PromptKind | null = null;
  private toastTimer = 0;
  private bubbleTimer = 0;

  constructor(callbacks: HudCallbacks) {
    const top = document.createElement('div');
    top.className = 'hud-top';

    this.panel = document.createElement('div');
    this.panel.className = 'panel';

    const head = document.createElement('div');
    head.className = 'panel-head';
    const title = document.createElement('span');
    title.textContent = '🌾 팜게임';
    this.levelEl = document.createElement('span');
    this.levelEl.className = 'lv';
    this.levelEl.textContent = 'Lv.1';
    head.append(title, this.levelEl);

    const exp = document.createElement('div');
    exp.className = 'exp';
    this.expFill = document.createElement('div');
    this.expFill.className = 'exp-fill';
    exp.appendChild(this.expFill);

    const stats = document.createElement('div');
    stats.className = 'stats';
    const gold = document.createElement('span');
    gold.append('🪙 ');
    this.goldEl = document.createElement('b');
    this.goldEl.textContent = '0';
    gold.append(this.goldEl);
    const harvest = document.createElement('span');
    harvest.append('🌾 ');
    this.harvestEl = document.createElement('b');
    this.harvestEl.textContent = '0';
    harvest.append(this.harvestEl);
    const tree = document.createElement('span');
    tree.append('🌳 ');
    this.treeEl = document.createElement('b');
    this.treeEl.textContent = '묘목';
    tree.append(this.treeEl);
    stats.append(gold, harvest, tree);

    this.panel.append(head, exp, stats);

    this.dayButton = document.createElement('button');
    this.dayButton.className = 'chip';
    this.dayButton.dataset.ui = '';
    this.dayButton.type = 'button';
    this.dayButton.textContent = '☀️ 낮';
    this.dayButton.title = '테스트용 낮/밤 전환';
    this.dayButton.addEventListener('click', () => callbacks.onDayToggle());

    top.append(this.panel, this.dayButton);

    // ── 하단: 상호작용 + 퀵 버튼 ─────────────────────────────
    const bottom = document.createElement('div');
    bottom.className = 'hud-bottom';

    this.promptButton = document.createElement('button');
    this.promptButton.className = 'prompt';
    this.promptButton.dataset.ui = '';
    this.promptButton.type = 'button';
    this.promptButton.hidden = true;
    this.promptLabel = document.createElement('span');
    const keyHint = document.createElement('span');
    keyHint.className = 'key';
    keyHint.textContent = 'E';
    this.promptButton.append(this.promptLabel, keyHint);
    this.promptButton.addEventListener('click', () => callbacks.onPrompt());

    const quick = document.createElement('div');
    quick.className = 'quick';
    quick.dataset.ui = '';
    const emojis: Array<[string, string]> = [
      ['❤️', '사랑'],
      ['✨', '반짝'],
      ['🌾', '농사'],
      ['👋', '인사'],
    ];
    for (const [emoji, label] of emojis) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = emoji;
      btn.title = label;
      btn.addEventListener('click', () => callbacks.onEmote(emoji));
      quick.appendChild(btn);
    }
    const waterBtn = document.createElement('button');
    waterBtn.type = 'button';
    waterBtn.className = 'water';
    waterBtn.textContent = '💧';
    waterBtn.title = '물 주기';
    waterBtn.addEventListener('click', () => callbacks.onWater());
    quick.appendChild(waterBtn);

    bottom.append(this.promptButton, quick);

    this.bubble = document.createElement('div');
    this.bubble.className = 'bubble';

    this.toast = document.createElement('div');
    this.toast.className = 'toast';

    document.body.append(top, bottom, this.bubble, this.toast);
  }

  setProgress(view: ProgressView): void {
    this.levelEl.textContent = `Lv.${view.level}`;
    const ratio = view.need > 0 ? Math.min(1, view.exp / view.need) : 0;
    this.expFill.style.width = `${Math.round(ratio * 100)}%`;
    this.goldEl.textContent = String(view.gold);
    this.harvestEl.textContent = String(view.harvests);
  }

  setTreeStage(name: string): void {
    this.treeEl.textContent = name;
  }

  setDayPhase(phase: DayPhase, manual: boolean): void {
    this.dayButton.textContent = `${PHASE_ICON[phase]} ${PHASE_LABEL[phase]}${manual ? ' · 수동' : ''}`;
  }

  setPrompt(kind: PromptKind | null): void {
    if (kind === this.promptKind) return;
    this.promptKind = kind;
    if (!kind) {
      this.promptButton.hidden = true;
      return;
    }
    this.promptLabel.textContent = PROMPT_TEXT[kind];
    this.promptButton.hidden = false;
  }

  /** 화면 좌표(px)에 말풍선을 붙입니다. 매 프레임 호출해도 됩니다. */
  placeBubble(screenX: number, screenY: number): void {
    this.bubble.style.transform = `translate(${screenX}px, ${screenY - 14}px) translate(-50%, -100%)`;
  }

  showBubble(text: string, duration = 1800): void {
    this.bubble.textContent = text;
    this.bubble.classList.add('show');
    window.clearTimeout(this.bubbleTimer);
    this.bubbleTimer = window.setTimeout(() => {
      this.bubble.classList.remove('show');
    }, duration);
  }

  showToast(text: string, duration = 2400): void {
    this.toast.textContent = text;
    this.toast.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toast.classList.remove('show');
    }, duration);
  }

  flashLevel(): void {
    this.panel.classList.remove('level');
    // reflow로 애니메이션을 다시 시작합니다.
    void this.panel.offsetWidth;
    this.panel.classList.add('level');
    window.setTimeout(() => this.panel.classList.remove('level'), 700);
  }
}
