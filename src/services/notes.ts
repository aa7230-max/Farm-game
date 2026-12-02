// 광장 우체통 한 줄 쪽지.
// NoteService는 나중에 Supabase 테이블(note: id, text, author, created_at)로 바꿔 끼울 수 있게
// Promise 기반 인터페이스로 분리했습니다. 지금은 localStorage 구현만 있습니다.

import { LocalKeyValueStore, type KeyValueStore } from './store';

export interface VillageNote {
  id: string;
  text: string;
  author: string;
  createdAt: number;
}

export const NOTE_MAX_LENGTH = 40;
const MAX_NOTES = 30;

export interface NoteService {
  list(): Promise<VillageNote[]>;
  add(text: string, author?: string): Promise<VillageNote>;
}

export class LocalNoteService implements NoteService {
  constructor(private readonly store: KeyValueStore = new LocalKeyValueStore()) {}

  async list(): Promise<VillageNote[]> {
    return this.store.get<VillageNote[]>('notes', []);
  }

  async add(text: string, author = '나'): Promise<VillageNote> {
    const trimmed = text.trim().slice(0, NOTE_MAX_LENGTH);
    const note: VillageNote = {
      id: Date.now().toString(36),
      text: trimmed,
      author,
      createdAt: Date.now(),
    };
    if (!trimmed) return note;
    const notes = [note, ...(await this.list())].slice(0, MAX_NOTES);
    this.store.set('notes', notes);
    return note;
  }
}
