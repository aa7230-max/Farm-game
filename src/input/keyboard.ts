// WASD / 방향키 이동 입력. 키를 누른 상태를 Set에 보관하고,
// 매 프레임 정규화된 벡터로 돌려줍니다. (객체 생성 없음)

import type { MoveVector } from './joystick';

const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);
const UP = new Set(['KeyW', 'ArrowUp']);
const DOWN = new Set(['KeyS', 'ArrowDown']);

export class KeyboardMove {
  private readonly pressed = new Set<string>();
  private readonly vector: MoveVector = { x: 0, z: 0 };

  /** E 키 등 상호작용 키 콜백 */
  onAction: (() => void) | null = null;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  /** 현재 눌린 키를 -1..1 벡터로 돌려줍니다. 반환 객체는 매번 같은 인스턴스입니다. */
  read(): MoveVector {
    let x = 0;
    let z = 0;
    for (const code of this.pressed) {
      if (LEFT.has(code)) x -= 1;
      else if (RIGHT.has(code)) x += 1;
      else if (UP.has(code)) z -= 1;
      else if (DOWN.has(code)) z += 1;
    }
    this.vector.x = x;
    this.vector.z = z;
    return this.vector;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'KeyE' && !e.repeat) {
      this.onAction?.();
      return;
    }
    if (LEFT.has(e.code) || RIGHT.has(e.code) || UP.has(e.code) || DOWN.has(e.code)) {
      e.preventDefault();
      this.pressed.add(e.code);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.pressed.delete(e.code);
  };

  private onBlur = (): void => {
    this.pressed.clear();
  };
}
