// 우체통 한 줄 쪽지 패널. NoteService만 알면 되므로
// 나중에 Supabase 구현으로 바꿔도 화면 코드는 그대로입니다.

import { NOTE_MAX_LENGTH, type NoteService } from '../services/notes';

export class NotePanel {
  private readonly overlay: HTMLDivElement;
  private readonly input: HTMLInputElement;
  private readonly list: HTMLUListElement;
  private openState = false;

  constructor(private readonly notes: NoteService) {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay';
    this.overlay.hidden = true;
    this.overlay.dataset.ui = '';

    const sheet = document.createElement('div');
    sheet.className = 'sheet';

    const title = document.createElement('h2');
    title.textContent = '📮 광장 우체통';
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = `한 줄 쪽지를 남겨 보세요. (최대 ${NOTE_MAX_LENGTH}자)`;

    const form = document.createElement('form');
    form.className = 'note-form';
    this.input = document.createElement('input');
    this.input.maxLength = NOTE_MAX_LENGTH;
    this.input.placeholder = '오늘의 한 줄...';
    this.input.autocomplete = 'off';
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = '남기기';
    form.append(this.input, submit);

    this.list = document.createElement('ul');
    this.list.className = 'notes';

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'close';
    close.textContent = '닫기';
    close.addEventListener('click', () => this.close());

    sheet.append(title, hint, form, this.list, close);
    this.overlay.appendChild(sheet);
    document.body.appendChild(this.overlay);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.addNote();
    });
    this.overlay.addEventListener('pointerdown', (event) => {
      if (event.target === this.overlay) this.close();
    });
  }

  get isOpen(): boolean {
    return this.openState;
  }

  open(): void {
    this.openState = true;
    this.overlay.hidden = false;
    this.input.value = '';
    void this.refresh();
  }

  close(): void {
    this.openState = false;
    this.overlay.hidden = true;
  }

  private async addNote(): Promise<void> {
    const text = this.input.value.trim();
    if (!text) return;
    await this.notes.add(text);
    this.input.value = '';
    await this.refresh();
  }

  private async refresh(): Promise<void> {
    const notes = await this.notes.list();
    this.list.textContent = '';
    if (notes.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty';
      empty.textContent = '아직 쪽지가 없어요. 첫 번째 쪽지를 남겨 보세요!';
      this.list.appendChild(empty);
      return;
    }
    for (const note of notes) {
      const li = document.createElement('li');
      li.textContent = note.text;
      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.textContent = `${note.author} · ${new Date(note.createdAt).toLocaleString('ko-KR', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })}`;
      li.appendChild(meta);
      this.list.appendChild(li);
    }
  }
}
