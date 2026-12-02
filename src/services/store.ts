// 저장소 어댑터.
// 지금은 브라우저 localStorage만 사용합니다. 나중에 Supabase 같은 원격 저장소를 붙일 때는
// KeyValueStore 인터페이스를 구현한 클래스만 갈아 끼우면 게임 코드는 그대로 둘 수 있습니다.

export interface KeyValueStore {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T): void;
}

export class LocalKeyValueStore implements KeyValueStore {
  constructor(private readonly prefix = 'farmgame:') {}

  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch {
      // 저장 공간이 막혀 있어도 게임은 계속 돌아가야 합니다.
    }
  }
}
