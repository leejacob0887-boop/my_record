# My Record 프로젝트 코드베이스 분석

## 1. 파일 구조

```
mymemo/
├── CLAUDE.md              # 프로젝트 가이드 (코드 규칙, 기술 스택, 주의사항 등)
├── research.md            # 본 문서
├── package.json           # npm 패키지 설정
├── server.js              # Express 서버 진입점
├── db/
│   └── database.js        # sql.js 기반 DB 초기화 및 유틸리티
├── routes/
│   ├── diary.js           # 일기 API 라우터 (스텁)
│   ├── moment.js          # 순간 기록 API 라우터 (스텁)
│   └── idea.js            # 아이디어 API 라우터 (스텁)
├── public/
│   ├── index.html         # SPA 메인 HTML
│   ├── css/
│   │   └── style.css      # 전역 스타일시트
│   ├── js/
│   │   ├── app.js         # 탭 전환, 이벤트 초기화
│   │   ├── diary.js       # 일기 UI/로직 (스텁)
│   │   ├── moment.js      # 순간 기록 UI/로직 (스텁)
│   │   └── idea.js        # 아이디어 UI/로직 (스텁)
│   └── images/
│       └── .gitkeep
├── uploads/
│   └── .gitkeep
└── node_modules/          # 의존성
```

### 파일별 역할 요약

| 파일 | 줄 수 | 상태 | 역할 |
|------|-------|------|------|
| `server.js` | 37 | **완성** | Express 앱 생성, 미들웨어·라우터 등록, 서버 시작 |
| `db/database.js` | 83 | **완성** | DB 초기화, 테이블 생성, getDatabase/saveDatabase 유틸 |
| `routes/diary.js` | 29 | **스텁** | 5개 CRUD 엔드포인트 선언만 존재 |
| `routes/moment.js` | 29 | **스텁** | 5개 CRUD 엔드포인트 선언만 존재 |
| `routes/idea.js` | 29 | **스텁** | 5개 CRUD 엔드포인트 선언만 존재 |
| `public/index.html` | 65 | **완성** | 3탭 SPA 셸, FAB 버튼, 빈 상태 메시지 |
| `public/css/style.css` | 211 | **완성** | CSS 변수, 레이아웃, 카드, 탭바, FAB 스타일 |
| `public/js/app.js` | 68 | **부분 완성** | 탭 전환 완성, FAB 클릭 핸들러는 TODO |
| `public/js/diary.js` | 9 | **스텁** | TODO 주석만 존재 |
| `public/js/moment.js` | 9 | **스텁** | TODO 주석만 존재 |
| `public/js/idea.js` | 9 | **스텁** | TODO 주석만 존재 |

---

## 2. 아키텍처 개요

```
┌─────────────────────────────────────────────────────┐
│                    브라우저 (SPA)                      │
│  index.html + app.js + diary.js + moment.js + idea.js │
│                                                       │
│  [탭 전환] ──→ DOM 조작 (class toggle)                 │
│  [CRUD]   ──→ fetch('/api/...') ──→ (미구현)           │
└───────────────────────┬─────────────────────────────┘
                        │ HTTP (localhost:3000)
┌───────────────────────▼─────────────────────────────┐
│                   Express 서버                        │
│                                                       │
│  정적 파일: public/ ──→ express.static                 │
│  업로드:    uploads/ ──→ express.static('/uploads')    │
│  API:                                                 │
│    /api/diaries  ──→ routes/diary.js   (스텁)         │
│    /api/moments  ──→ routes/moment.js  (스텁)         │
│    /api/ideas    ──→ routes/idea.js    (스텁)         │
└───────────────────────┬─────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────┐
│                  sql.js (SQLite)                      │
│                                                       │
│  테이블: diaries, moments, ideas                      │
│  파일:   db/myrecord.db (인메모리 → 수동 flush)       │
└─────────────────────────────────────────────────────┘
```

### 핵심 설계 패턴
- **모놀리식 SPA**: 프론트엔드와 백엔드가 하나의 Express 서버에서 동작
- **정적 파일 서빙**: `public/` 디렉토리가 루트(`/`)로 매핑
- **RESTful API**: `/api/{리소스}` 패턴으로 CRUD 제공 (현재는 스텁)
- **파일 업로드**: multer 의존성 설치됨, 아직 미연결

---

## 3. 백엔드 상세 분석

### 3.1 server.js — 서버 진입점

**실행 흐름:**
```
1. uploads/ 디렉토리 존재 확인 → 없으면 생성 (fs.mkdirSync)
2. 미들웨어 등록:
   - express.json()          → JSON 바디 파싱
   - express.urlencoded()    → URL-encoded 바디 파싱
   - express.static(public)  → 정적 파일 서빙
   - express.static(uploads) → 업로드 파일 서빙 (/uploads 경로)
3. initDatabase() 호출 (비동기)
4. DB 초기화 완료 후:
   - 3개 라우터 require 및 등록
   - app.listen(3000)
```

**주목할 점:**
- 라우터 `require`가 `initDatabase().then()` 콜백 **내부**에서 수행됨 → DB가 준비된 후에야 라우터 모듈이 로드됨. 이는 라우터 모듈이 로드 시점에 `getDatabase()`를 호출할 경우를 대비한 설계.
- `multer`가 `package.json`에 의존성으로 포함되어 있으나, 아직 어디에서도 `require`되지 않음 → 파일 업로드 미들웨어 연결이 필요함.
- 포트 번호가 하드코딩(`3000`) → 환경변수 미사용.

### 3.2 db/database.js — 데이터베이스 계층

**내보내는 함수 3개:**

| 함수 | 용도 |
|------|------|
| `initDatabase()` | sql.js 초기화, 기존 DB 파일 로드 또는 신규 생성, 테이블 CREATE |
| `getDatabase()` | 현재 DB 인스턴스 반환 (모듈 스코프 `db` 변수) |
| `saveDatabase()` | 인메모리 DB를 `db/myrecord.db` 파일로 flush |

**테이블 스키마:**

```sql
-- diaries: 일기
id          INTEGER PRIMARY KEY AUTOINCREMENT
title       TEXT NOT NULL
content     TEXT NOT NULL
image_path  TEXT                              -- 선택적
date        TEXT NOT NULL UNIQUE              -- 하루 1개 제한의 핵심
created_at  TEXT DEFAULT datetime('now','localtime')
updated_at  TEXT DEFAULT datetime('now','localtime')

-- moments: 순간 기록
id          INTEGER PRIMARY KEY AUTOINCREMENT
content     TEXT NOT NULL
image_path  TEXT NOT NULL                     -- 사진 필수 (NOT NULL)
created_at  TEXT DEFAULT datetime('now','localtime')
updated_at  TEXT DEFAULT datetime('now','localtime')

-- ideas: 아이디어
id          INTEGER PRIMARY KEY AUTOINCREMENT
title       TEXT NOT NULL
content     TEXT NOT NULL
image_path  TEXT                              -- 선택적
created_at  TEXT DEFAULT datetime('now','localtime')
updated_at  TEXT DEFAULT datetime('now','localtime')
```

**스키마 특징 분석:**
- `diaries.date`에 `UNIQUE` 제약 → DB 레벨에서 하루 1개 일기 강제
- `moments.image_path`가 `NOT NULL` → 사진 없는 순간 기록 DB 레벨 차단
- `moments`에는 `title` 컬럼 없음 → 짧은 글 + 사진 구조
- `ideas`는 `date` 컬럼 없음 → 날짜 무관하게 자유롭게 작성
- 모든 테이블에 `created_at`, `updated_at` → 정렬 및 이력 관리 용도
- 날짜 기본값이 `datetime('now', 'localtime')` → 서버 로컬 타임존 사용

**sql.js 동작 메커니즘:**
- sql.js는 SQLite를 WebAssembly로 컴파일한 것 → 네이티브 바인딩 불필요
- DB가 **완전히 인메모리**에서 동작 → 변경 후 반드시 `saveDatabase()` 호출 필요
- `saveDatabase()`는 `db.export()`로 전체 DB를 바이너리로 추출 → `fs.writeFileSync`로 디스크에 저장
- 서버 비정상 종료 시 `saveDatabase()` 미호출된 변경사항은 **유실됨**

### 3.3 routes/ — API 라우터 (모두 스텁)

세 파일 모두 동일한 패턴:
```
GET    /           → 목록 조회
POST   /           → 생성
GET    /:id        → 상세 조회
PUT    /:id        → 수정
DELETE /:id        → 삭제
```

**현재 상태:** 모든 핸들러가 `res.json({ message: 'TODO: ...' })` 반환. 실제 DB 연동, 유효성 검사, 파일 업로드 처리, 에러 핸들링 전부 미구현.

**구현 시 필요한 작업 (라우터별):**

| 라우터 | 필요 작업 |
|--------|----------|
| `diary.js` | multer 연결, 날짜 중복 체크(UNIQUE 위반 처리), getDatabase/saveDatabase 호출, 삭제 시 이미지 파일 제거 |
| `moment.js` | multer 연결 (이미지 필수 검증), getDatabase/saveDatabase 호출, 삭제 시 이미지 파일 제거 |
| `idea.js` | multer 연결 (선택적), getDatabase/saveDatabase 호출, 삭제 시 이미지 파일 제거 |

---

## 4. 프론트엔드 상세 분석

### 4.1 index.html — SPA 셸

**구조:**
```
.app
├── .header                        ← 고정 헤더 ("My Record")
├── .content                       ← 메인 영역
│   ├── #panel-diary  (.tab-panel) ← 일기 패널 (기본 활성)
│   ├── #panel-moment (.tab-panel) ← 순간 패널
│   └── #panel-idea   (.tab-panel) ← 아이디어 패널
├── #btn-create (.fab)             ← 플로팅 작성 버튼
└── .tab-bar                       ← 하단 탭 네비게이션
    ├── [data-tab="diary"]
    ├── [data-tab="moment"]
    └── [data-tab="idea"]
```

**특징:**
- 전통적인 SPA 패턴: 하나의 HTML에 여러 패널을 두고 CSS `display: none/block`으로 전환
- 프레임워크 미사용 (바닐라 JS) → 라우터 라이브러리 없이 직접 탭 전환 구현
- 스크립트 4개를 순서대로 로드 (app → diary → moment → idea) → 전역 스코프 공유
- 탭 아이콘은 유니코드 이모지 사용 (📖, 📷, 💡)
- 각 패널에 빈 상태 메시지만 존재 → 목록 렌더링 로직 미구현

### 4.2 public/js/app.js — 앱 초기화

**구현 완료:**
- `currentTab` 전역 변수로 현재 활성 탭 추적 (기본값: `'diary'`)
- `switchTab(tabName)`: 모든 패널/탭 버튼의 `--active` 클래스 제거 후, 대상에 추가
- `initEventListeners()`: 탭 바 클릭 이벤트 바인딩, FAB 버튼 클릭 이벤트 바인딩
- `DOMContentLoaded` 이벤트에서 `initEventListeners()` 호출

**미구현 (TODO):**
- FAB 버튼 클릭 시 현재 탭에 맞는 작성 화면 열기 (`app.js:61`)
- 각 탭 전환 시 데이터 로드 트리거 없음 (탭 전환은 순수 UI 전환만)

**전역 스코프 의존성:**
- `currentTab` 변수가 전역 → diary.js, moment.js, idea.js에서 참조 가능
- 모듈 시스템 미사용 → 스크립트 로드 순서에 의존

### 4.3 public/js/diary.js, moment.js, idea.js

세 파일 모두 JSDoc 모듈 주석 + TODO 주석만 존재. 구현 내용 없음.

### 4.4 public/css/style.css — 스타일 시스템

**CSS 변수 (디자인 토큰):**
```
--color-primary:       #4A90D9     (메인 블루)
--color-primary-light: #EBF2FC     (연한 블루 배경)
--color-bg:            #F8F9FA     (전체 배경 — 아주 연한 회색)
--color-white:         #FFFFFF
--color-text:          #1A1A1A     (본문 텍스트)
--color-text-secondary:#6B7280     (부제/날짜 등 보조 텍스트)
--color-border:        #E5E7EB     (구분선)
--color-shadow:        rgba(0,0,0,0.06)
--radius:              12px        (카드 등 큰 모서리)
--radius-sm:           8px         (이미지 등 작은 모서리)
--tab-bar-height:      64px
```

**레이아웃 전략:**
- `.app` max-width 480px, 중앙 정렬 → 모바일 우선 설계
- `.header` sticky top → 스크롤 시 헤더 고정
- `.tab-bar` fixed bottom, `left:50% + translateX(-50%)` → 뷰포트 하단 고정, 중앙 정렬
- `.content` padding-bottom에 탭바 높이 + 여유분 반영 → 컨텐츠가 탭바에 가려지지 않음
- `.fab` fixed, bottom 기준으로 탭바 위 20px → 탭바와 겹치지 않는 위치

**FAB 위치 계산:**
```css
right: calc(50% - 240px + 20px);  /* 모바일: 앱 컨테이너 우측에서 20px 안쪽 */
```
- 앱 max-width 480px → 절반 240px → 뷰포트 중앙에서 240px 빼면 앱 좌측 끝 → +20px으로 우측 여백
- 481px 이상 화면에서 `calc(50% - 220px)`으로 재조정

**카드 스타일 (`.card` 계열):**
- 미리 정의되어 있으나 아직 사용되지 않음
- `.card`, `.card__title`, `.card__date`, `.card__text`, `.card__image` — BEM 구조
- 흰 배경, 12px 모서리, 부드러운 그림자 → 미니멀 카드 디자인

---

## 5. 데이터 흐름 분석

### 5.1 현재 구현된 데이터 흐름

```
[사용자] → 탭 클릭 → app.js switchTab()
                       ├─ .tab-panel--active 토글 (CSS display 전환)
                       └─ .tab-bar__item--active 토글 (탭 하이라이트)
```

이것이 현재 동작하는 유일한 데이터 흐름이다. API 호출, DB 읽기/쓰기는 전부 미구현.

### 5.2 설계된 데이터 흐름 (구현 예정)

**생성 (Create):**
```
[사용자] → FAB(+) 클릭
  → app.js: currentTab 확인
  → {tab}.js: 작성 폼 모달/화면 표시
  → 사용자 입력 + 사진 선택
  → fetch('POST /api/{리소스}', FormData)
  → routes/{리소스}.js: multer로 파일 저장 → DB INSERT → saveDatabase()
  → 응답 반환
  → {tab}.js: 목록 새로고침
```

**조회 (Read):**
```
[사용자] → 탭 전환 또는 페이지 로드
  → {tab}.js: fetch('GET /api/{리소스}')
  → routes/{리소스}.js: DB SELECT → JSON 응답
  → {tab}.js: 카드 목록 DOM 렌더링
```

**수정 (Update):**
```
[사용자] → 카드 클릭 → 상세 보기
  → 수정 버튼 클릭 → 수정 폼 표시
  → fetch('PUT /api/{리소스}/:id', FormData)
  → routes/{리소스}.js: multer → DB UPDATE → saveDatabase()
  → 목록 새로고침
```

**삭제 (Delete):**
```
[사용자] → 삭제 버튼 클릭 → 확인 다이얼로그
  → fetch('DELETE /api/{리소스}/:id')
  → routes/{리소스}.js: DB SELECT(이미지 경로) → fs.unlink(이미지) → DB DELETE → saveDatabase()
  → 목록 새로고침
```

### 5.3 파일 업로드 데이터 흐름 (구현 예정)

```
브라우저 FormData (multipart/form-data)
  → Express → multer 미들웨어
  → uploads/ 디렉토리에 파일 저장
  → req.file.filename → DB image_path 컬럼에 저장
  → 프론트엔드에서 /uploads/{filename}으로 이미지 접근
```

---

## 6. 라우팅 구조 상세

### 6.1 서버 사이드 라우팅

**미들웨어 체인:**
```
요청 수신
  → express.json()              (Content-Type: application/json 파싱)
  → express.urlencoded()        (Content-Type: application/x-www-form-urlencoded 파싱)
  → express.static('public')    (정적 파일 매칭 시 바로 응답)
  → express.static('uploads')   (/uploads/* 매칭 시 바로 응답)
  → 라우터 매칭:
      /api/diaries/*  → routes/diary.js
      /api/moments/*  → routes/moment.js
      /api/ideas/*    → routes/idea.js
```

**엔드포인트 전체 맵:**

| 메서드 | 경로 | 설명 | 상태 |
|--------|------|------|------|
| GET | `/` | index.html (정적) | 동작 |
| GET | `/css/style.css` | 스타일시트 (정적) | 동작 |
| GET | `/js/*.js` | 스크립트 (정적) | 동작 |
| GET | `/uploads/*` | 업로드 이미지 (정적) | 동작 |
| GET | `/api/diaries` | 일기 목록 | 스텁 |
| POST | `/api/diaries` | 일기 생성 | 스텁 |
| GET | `/api/diaries/:id` | 일기 상세 | 스텁 |
| PUT | `/api/diaries/:id` | 일기 수정 | 스텁 |
| DELETE | `/api/diaries/:id` | 일기 삭제 | 스텁 |
| GET | `/api/moments` | 순간 목록 | 스텁 |
| POST | `/api/moments` | 순간 생성 | 스텁 |
| GET | `/api/moments/:id` | 순간 상세 | 스텁 |
| PUT | `/api/moments/:id` | 순간 수정 | 스텁 |
| DELETE | `/api/moments/:id` | 순간 삭제 | 스텁 |
| GET | `/api/ideas` | 아이디어 목록 | 스텁 |
| POST | `/api/ideas` | 아이디어 생성 | 스텁 |
| GET | `/api/ideas/:id` | 아이디어 상세 | 스텁 |
| PUT | `/api/ideas/:id` | 아이디어 수정 | 스텁 |
| DELETE | `/api/ideas/:id` | 아이디어 삭제 | 스텁 |

**누락된 라우팅 요소:**
- 404 핸들러 없음 → 존재하지 않는 API 경로 접근 시 Express 기본 404 응답
- 글로벌 에러 핸들러 없음 → 라우터 내 에러 발생 시 스택트레이스 노출 가능
- 검색 엔드포인트 없음 → CLAUDE.md에 "텍스트 검색 지원" 명시되어 있으나 미설계

### 6.2 클라이언트 사이드 라우팅

URL 기반 라우팅 없음. 순수 탭 전환 방식:

```
탭 바 클릭 → data-tab 속성 읽기 → switchTab() 호출
  → .tab-panel--active 토글
  → currentTab 변수 업데이트
```

- 브라우저 URL은 항상 `localhost:3000/` 고정 (히스토리 API 미사용)
- 탭 상태가 URL에 반영되지 않음 → 새로고침 시 항상 일기 탭으로 초기화
- 딥링크 불가능 (특정 탭이나 기록으로 직접 접근 불가)

---

## 7. 의존성 분석

### 7.1 npm 패키지

| 패키지 | 버전 | 용도 | 사용 여부 |
|--------|------|------|-----------|
| `express` | ^4.21.0 | HTTP 서버 프레임워크 | 사용 중 |
| `sql.js` | ^1.11.0 | SQLite Wasm 구현 | 사용 중 |
| `multer` | ^1.4.5-lts.1 | multipart/form-data 파일 업로드 | **미사용** (설치만 됨) |
| `nodemon` | ^3.1.0 (dev) | 개발 시 자동 재시작 | npm run dev에서 사용 |

### 7.2 프론트엔드 의존성

외부 라이브러리 **제로**. 순수 바닐라 JS + CSS.
- 프레임워크 없음 (React, Vue 등)
- CSS 프레임워크 없음 (Tailwind, Bootstrap 등)
- 빌드 도구 없음 (Webpack, Vite 등)
- 아이콘 라이브러리 없음 (유니코드 이모지 사용)

---

## 8. 구현 현황 및 미완성 항목

### 8.1 완성된 부분

- [x] Express 서버 기본 설정 및 실행
- [x] sql.js DB 초기화, 테이블 생성, 파일 저장 유틸리티
- [x] uploads 디렉토리 자동 생성
- [x] SPA HTML 셸 (탭 3개, 헤더, FAB, 탭바)
- [x] 탭 전환 UI 로직
- [x] CSS 디자인 시스템 (변수, 카드, 탭바, FAB)
- [x] API 라우터 구조 (경로 선언)

### 8.2 미구현 항목

**백엔드:**
- [ ] 라우터 CRUD 실제 구현 (DB 쿼리, 응답 처리)
- [ ] multer 미들웨어 설정 및 라우터 연결
- [ ] 요청 유효성 검사 (필수 필드, 파일 크기, 날짜 형식)
- [ ] 일기 날짜 중복 체크 (UNIQUE 위반 에러 핸들링)
- [ ] 삭제 시 연결 이미지 파일 제거 (고아 파일 방지)
- [ ] 텍스트 검색 API (`?search=` 쿼리 파라미터)
- [ ] 글로벌 에러 핸들러
- [ ] 404 핸들러

**프론트엔드:**
- [ ] 기록 목록 렌더링 (카드 UI)
- [ ] 작성 폼 (모달 또는 별도 화면)
- [ ] 상세 보기 화면
- [ ] 수정 폼
- [ ] 삭제 확인 다이얼로그
- [ ] 이미지 업로드 UI (파일 선택, 미리보기)
- [ ] FAB 버튼 클릭 → 작성 폼 연결
- [ ] 탭 전환 시 데이터 로드
- [ ] 텍스트 검색 UI
- [ ] 빈 상태 ↔ 목록 상태 전환
- [ ] 로딩 상태 표시
- [ ] 에러 상태 표시

---

## 9. 설계상 주목할 점 및 잠재적 이슈

### 9.1 sql.js 인메모리 특성
- 모든 CRUD 작업 후 `saveDatabase()` 호출을 빠뜨리면 데이터 유실
- 동시 쓰기 걱정은 없음 (단일 사용자, 단일 프로세스)
- DB 파일이 커지면 `db.export()` → `writeFileSync`가 동기적으로 블로킹 가능

### 9.2 스크립트 로드 순서 의존성
- app.js가 먼저 로드되어 `currentTab`과 `switchTab`을 전역에 선언
- diary.js, moment.js, idea.js가 이후 로드되어 전역 변수/함수 참조
- 모듈 시스템(ES Modules) 미사용 → 스크립트 간 암묵적 의존 관계

### 9.3 FAB 위치 계산의 취약점
- `right: calc(50% - 240px + 20px)` — 앱 max-width 480px 기준 하드코딩
- 뷰포트가 480px보다 작으면 FAB이 화면 밖으로 밀릴 수 있음
- 미디어쿼리가 481px부터만 대응 → 480px 이하 소형 화면에서 FAB 위치 확인 필요

### 9.4 날짜 처리
- `datetime('now', 'localtime')` → 서버의 OS 타임존에 의존
- 프론트엔드에서 날짜를 어떤 형식으로 보내고 표시할지 미정
- `diaries.date`가 TEXT 타입 → 포맷 일관성을 애플리케이션 레벨에서 보장해야 함

### 9.5 보안 고려사항
- 인증/인가 없음 (단일 사용자 전제이므로 의도된 설계)
- multer 파일 크기 제한 미설정 → 설정 시 CLAUDE.md 권고 10MB 적용 필요
- 업로드 파일 타입 검증 미구현 → 이미지 외 파일 업로드 가능성
- SQL 인젝션: sql.js의 바인딩 파라미터 사용 여부에 따라 달라짐 (구현 시 주의)
