# 🌾 팜게임 (Farm Game)

파스텔 감성의 온라인 커플 마을 게임. 웹으로 설치해서 최대 4명이 함께 마을을 만들고, 키우고, 여행하며, 밤에 찾아오는 몬스터(또는 좀비)로부터 마을을 지킵니다.

## 특징 (계획)
- 웹 설치형 (아이폰 Safari 홈 화면 추가 / 안드로이드 Chrome 설치)
- 최대 4인 실시간 동기화
- 테마 선택: 몬스터 / 좀비 (콘텐츠 폴더만 교체)
- 마을 건설·성장, 파견 여행, 스탬프북
- 파스텔 감성 UI

## 문서
- [설계 v0.1](docs/couple-village-game-design.md)
- [설계 v0.2 (변경 사항)](docs/couple-village-design-v0.2.md)

## 폴더 구조
```
src/
  main.ts             게임 부트스트랩과 프레임 루프
  player/avatar.ts    파스텔 로우폴리 캐릭터, 이동·회전·바운스, 레벨 외형
  input/              가상 조이스틱(터치/마우스), WASD·방향키
  world/              바닥 타일(InstancedMesh), 집·우체통, 낮/밤, 반딧불이, 마을 나무, 파티클
  features/           텃밭(물주기·수확), 레벨/경험치 계산
  ui/                 HUD, 우체통 쪽지 패널, 스타일
  services/           저장소·쪽지 인터페이스 (localStorage 구현, 추후 Supabase)
  dialogue/ voice/    프로토타입에서 가져온 대사 큐, AI 음성 클라이언트
public/               정적 파일, manifest, 아이콘
content/themes/       테마 팩 (monster, zombie)
supabase/migrations/  DB 스키마 SQL
docs/                 설계서
```

## 실행 방법
```bash
npm install
npm run dev      # 개발 서버
npm run build    # 배포용 빌드 (dist/)
```

## 배포
`main`에 push하면 GitHub Actions가 빌드해서 GitHub Pages에 올립니다.
처음 한 번만: 저장소 Settings → Pages → Source를 **GitHub Actions**로 선택.

## 개발 상태
M0+ 진행: 빈 3D 마을 위에 이동(가상 조이스틱·키보드), 현실 시간 낮/밤과 반딧불이, 광장 우체통 쪽지, 이모지·텃밭 물주기, 레벨/경험치와 마을 나무 성장까지 붙어 있습니다. 로드맵은 설계서 8장(v0.2) 참고.

### 지금 플레이할 수 있는 것
- 화면을 드래그(모바일 터치·PC 마우스)하거나 WASD/방향키로 이동합니다.
- 남쪽 텃밭에서 💧 버튼이나 `E`로 물을 주고, 다 자라면 수확해 골드와 경험치를 얻습니다.
- 집 옆 우체통에서 `E`로 한 줄 쪽지를 남기고 읽습니다.
- ❤️ ✨ 🌾 👋 버튼으로 감정을 표현하고, HUD 오른쪽 버튼으로 낮/밤을 바꿔 봅니다.
- 레벨이 오르면 물뿌리개 색과 머리 장식이 바뀌고, 광장 중앙의 마을 나무도 함께 자랍니다.

### 저장소 연결 지점 (Supabase 준비)
지금은 `localStorage`만 씁니다. 서버를 붙일 때는 아래 인터페이스 구현만 바꾸면 게임 코드는 그대로입니다.
- `src/services/notes.ts` — `NoteService` (쪽지 목록/작성)
- `src/services/save.ts` — `SaveService` (레벨·경험치·골드·텃밭 상태)
- `src/services/store.ts` — `KeyValueStore` (저장소 어댑터)

## 라이선스
미정. 사용하는 무료 에셋의 라이선스는 `public/assets/LICENSES.md`에 기록할 예정입니다.
