// 레벨/경험치 계산. UI와 저장소가 같은 규칙을 쓰도록 한 곳에 모았습니다.

import type { Progress } from '../services/save';

/** 다음 레벨까지 필요한 경험치. */
export function expForNextLevel(level: number): number {
  return 30 + (level - 1) * 15;
}

/** 경험치를 더하고, 오른 레벨 수를 돌려줍니다. */
export function addExp(progress: Progress, amount: number): number {
  progress.exp += amount;
  progress.totalExp += amount;
  let gained = 0;
  while (progress.exp >= expForNextLevel(progress.level)) {
    progress.exp -= expForNextLevel(progress.level);
    progress.level += 1;
    gained += 1;
  }
  return gained;
}

/** 캐릭터 머리 장식 단계: Lv1 없음, Lv2 새싹, Lv3 꽃봉오리, Lv4+ 황금 왕관. */
export function decorationTierForLevel(level: number): number {
  return Math.max(1, Math.min(4, level));
}
