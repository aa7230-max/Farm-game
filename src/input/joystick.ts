// 화면을 누른 지점에 그때그때 생기는 가상 조이스틱.
// 모바일 터치와 PC 마우스 드래그가 같은 코드로 동작합니다.
// 값은 {-1..1, -1..1} 평면 벡터이며, 매 프레임 새 객체를 만들지 않고 재사용합니다.

export interface MoveVector {
  x: number;
  z: number;
}

const DEAD_ZONE = 0.12;

export class DynamicJoystick {
  readonly vector: MoveVector = { x: 0, z: 0 };
  enabled = true;

  private readonly base: HTMLDivElement;
  private readonly knob: HTMLDivElement;
  private pointerId = -1;
  private originX = 0;
  private originY = 0;
  private readonly radius = 46;

  constructor(surface: HTMLElement) {
    this.base = document.createElement('div');
    this.base.className = 'stick-base';
    this.knob = document.createElement('div');
    this.knob.className = 'stick-knob';
    this.base.appendChild(this.knob);
    document.body.appendChild(this.base);

    surface.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove, { passive: false });
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
  }

  private onDown = (e: PointerEvent): void => {
    if (!this.enabled || this.pointerId !== -1) return;
    // HUD 버튼 위에서 시작한 입력은 조이스틱으로 쓰지 않습니다.
    const target = e.target as HTMLElement | null;
    if (target && target.closest('[data-ui]')) return;

    this.pointerId = e.pointerId;
    this.originX = e.clientX;
    this.originY = e.clientY;
    this.base.style.left = `${e.clientX}px`;
    this.base.style.top = `${e.clientY}px`;
    this.base.classList.add('on');
    this.knob.style.transform = 'translate(-50%, -50%)';
    this.vector.x = 0;
    this.vector.z = 0;
  };

  private onMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    const dx = e.clientX - this.originX;
    const dy = e.clientY - this.originY;
    const len = Math.hypot(dx, dy);
    const scaled = len > this.radius ? this.radius / len : 1;
    const kx = dx * scaled;
    const ky = dy * scaled;
    this.knob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;

    const nx = kx / this.radius;
    const ny = ky / this.radius;
    this.vector.x = Math.abs(nx) < DEAD_ZONE ? 0 : nx;
    // 화면 아래(+y)가 +z(카메라 쪽)입니다.
    this.vector.z = Math.abs(ny) < DEAD_ZONE ? 0 : ny;
  };

  private onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = -1;
    this.vector.x = 0;
    this.vector.z = 0;
    this.base.classList.remove('on');
  };
}
