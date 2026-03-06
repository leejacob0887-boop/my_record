# My Record - 프로젝트 가이드

## 프로젝트 개요

- **앱 이름**: My Record
- **유형**: 개인용 웹 앱 (사용자: 1명, 인증 없음)
- **목적**: 일상의 기록을 한 곳에서 간편하게 관리
- **핵심 기능**:
  - **일기(Diary)**: 하루 1개 제한, 날짜+제목+본문+사진(선택)
  - **지금 이 순간(Moment)**: 하루 여러 개, 짧은 글+사진(선택), 카드형 레이아웃
  - **아이디어(Idea)**: 개수 무제한, 제목+내용+사진(선택)
- **공통**: 모든 기록은 CRUD 가능, 최신순 정렬, 텍스트 검색 지원

## 기술 스택

| 구분 | 기술 |
|------|------|
| 프론트엔드 | HTML / CSS / JavaScript (바닐라) |
| 백엔드 | Node.js + Express |
| 데이터베이스 | sql.js — SQLite의 순수 JS 구현 (네이티브 빌드 불필요) |
| 사진 저장 | 서버 로컬 파일 시스템 (`uploads/` 디렉토리) |
| 패키지 관리 | npm |

## 코드 규칙

### 언어 & 네이밍

- 주석은 **한국어**로 작성
- 변수명, 함수명은 **camelCase 영어** (예: `getDiaryList`, `momentCard`)
- CSS 클래스명은 **BEM 네이밍** (예: `diary-card__title--active`)
- DB 테이블/컬럼명은 **snake_case** (예: `created_at`, `image_path`)

### JavaScript

- `var` 사용 금지 → `const` / `let`만 사용
- `console.log` 디버깅 코드 커밋 금지
- 모든 함수에 **JSDoc 주석** 작성
- 비동기 처리는 `async/await` 사용 (콜백 지양)
- `===` 사용 (`==` 금지)

### CSS

- 모바일 우선 반응형 (min-width 미디어쿼리)
- 미니멀 디자인: 화이트 베이스 + 포인트 컬러 1~2개
- 부드러운 그림자, 둥근 모서리(border-radius), 충분한 여백

## 파일 구조

```
mymemo/
├── CLAUDE.md
├── PRD-MyRecord.md
├── package.json
├── server.js                # Express 서버 진입점
├── public/                  # 프론트엔드 정적 파일
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js           # 앱 초기화, 라우팅, 탭 전환
│   │   ├── diary.js         # 일기 관련 UI/로직
│   │   ├── moment.js        # 순간 기록 관련 UI/로직
│   │   └── idea.js          # 아이디어 관련 UI/로직
│   └── images/              # 아이콘 등 정적 이미지
├── routes/                  # Express 라우터
│   ├── diary.js
│   ├── moment.js
│   └── idea.js
├── db/
│   ├── database.js          # SQLite 연결 및 초기화
│   └── myrecord.db          # SQLite DB 파일 (자동 생성)
└── uploads/                 # 업로드된 사진 저장 디렉토리
```

## 빌드 / 실행 명령어

```bash
# 의존성 설치
npm install

# 개발 서버 실행 (기본 포트: 3000)
npm run dev

# 일반 실행
npm start
```

## API 엔드포인트 규칙

- RESTful 구조: `/api/{리소스}`
- 예시:
  - `GET /api/diaries` — 일기 목록
  - `POST /api/diaries` — 일기 생성
  - `GET /api/diaries/:id` — 일기 상세
  - `PUT /api/diaries/:id` — 일기 수정
  - `DELETE /api/diaries/:id` — 일기 삭제
- Moment, Idea도 동일한 패턴 (`/api/moments`, `/api/ideas`)

## 주의 사항 (Gotchas)

1. **일기는 하루 1개 제한**: 같은 날짜에 일기가 이미 존재하면 POST를 거부하고 기존 일기의 수정(PUT)을 안내해야 함
2. **Moment 사진은 선택**: 사진 없이도 Moment를 저장할 수 있으며, 수정 시 기존 사진 제거도 가능 (`removeImage` 플래그 지원)
3. **파일 업로드 크기 제한**: 사진 업로드 시 적절한 크기 제한 설정 필요 (예: 10MB)
4. **uploads/ 디렉토리**: 서버 시작 시 디렉토리가 없으면 자동 생성하도록 처리
5. **sql.js DB 저장**: sql.js는 인메모리 DB이므로, 데이터 변경 후 반드시 `saveDatabase()`를 호출하여 파일로 저장해야 함
   - **중요**: `last_insert_rowid()`는 반드시 `saveDatabase()` **이전에** 호출해야 함. `saveDatabase()` 내부의 `db.export()`가 내부 상태를 리셋하여 `last_insert_rowid()`가 0을 반환하게 됨
   - INSERT 후 생성된 레코드 조회 시 `db.exec('SELECT last_insert_rowid() as id')` 로 ID를 먼저 가져온 뒤 별도 SELECT를 해야 함 (`WHERE id = last_insert_rowid()` 직접 사용 불가)
6. **날짜 처리**: 모든 날짜는 서버 기준 로컬 타임존 사용, ISO 8601 형식 저장
7. **CORS**: 프론트엔드가 같은 서버에서 제공되므로 별도 CORS 설정 불필요
8. **사진 삭제**: 기록 삭제 시 연결된 사진 파일도 함께 삭제해야 함 (고아 파일 방지)
