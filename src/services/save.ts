// 육성 저장 데이터. 레벨·경험치·골드·텃밭 상태를 한 덩어리로 저장합니다.
// Supabase로 옮길 때는 SaveService를 구현한 원격 버전으로 교체하면 됩니다.

import { LocalKeyValueStore, type KeyValueStore } from './store';

export interface Progress {
  level: number;
  exp: number;
  gold: number;
  harvests: number;
  /** 지금까지 얻은 총 경험치. 마을 나무 성장 단계의 기준입니다. */
  totalExp: number;
}

export interface VillageSave {
  progress: Progress;
  /** 텃밭 3칸의 성장 단계 (0 씨앗 ~ 3 수확 가능) */
  plots: number[];
}

export interface SaveService {
  load(): Promise<VillageSave>;
  save(data: VillageSave): Promise<void>;
}

export const PLOT_COUNT = 3;

export function defaultSave(): VillageSave {
  return {
    progress: { level: 1, exp: 0, gold: 0, harvests: 0, totalExp: 0 },
    plots: new Array<number>(PLOT_COUNT).fill(0),
  };
}

export class LocalSaveService implements SaveService {
  constructor(private readonly store: KeyValueStore = new LocalKeyValueStore()) {}

  async load(): Promise<VillageSave> {
    const saved = this.store.get<Partial<VillageSave>>('save', {});
    const base = defaultSave();
    const progress = { ...base.progress, ...(saved.progress ?? {}) };
    const plots = base.plots.map((stage, i) => saved.plots?.[i] ?? stage);
    return { progress, plots };
  }

  async save(data: VillageSave): Promise<void> {
    this.store.set('save', data);
  }
}
