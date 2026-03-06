# Diary(일기) 기능 구현 계획

## 1. 수정/생성할 파일 목록

| 파일 | 작업 | 설명 |
|------|------|------|
| `routes/diary.js` | **수정** | 5개 CRUD 스텁을 실제 DB 연동 로직으로 교체, multer 연결 |
| `public/js/diary.js` | **수정** | 목록 조회, 작성 폼, 상세 보기, 수정, 삭제 UI 전체 구현 |
| `public/js/app.js` | **수정** | FAB 클릭 시 `openDiaryForm()` 호출 연결, 탭 전환 시 데이터 로드 트리거 |
| `public/index.html` | **수정** | `#panel-diary` 내부에 목록 컨테이너 추가, 작성/수정 모달 HTML 추가 |
| `public/css/style.css` | **수정** | 모달, 폼, 상세 보기, 이미지 미리보기, 검색바 스타일 추가 |

> 신규 파일 생성 없음. 기존 스캐폴딩 구조를 그대로 활용한다.

---

## 2. 구현 단계 (Todo List)

### Phase 1: 백엔드 API 구현 (`routes/diary.js`)

- [ ] **1-1.** multer 설정
  - `require('multer')` 및 storage 설정 (destination: `uploads/`, 파일명: `Date.now()-originalname`)
  - 파일 크기 제한 10MB, 이미지 파일만 허용 (mimetype 필터)
- [ ] **1-2.** `GET /api/diaries` — 목록 조회
  - `SELECT * FROM diaries ORDER BY date DESC`
  - 쿼리 파라미터 `?search=` 지원 → `WHERE title LIKE ? OR content LIKE ?`
  - 응답: `{ diaries: [...] }`
- [ ] **1-3.** `POST /api/diaries` — 생성
  - multer single('image') 미들웨어 적용
  - 필수 필드 검증: `title`, `content`, `date`
  - 날짜 중복 체크: `SELECT id FROM diaries WHERE date = ?`
    - 중복 시 409 응답 + 기존 일기 id 반환 → 프론트에서 수정 안내
  - `INSERT INTO diaries (title, content, image_path, date) VALUES (?, ?, ?, ?)`
  - `saveDatabase()` 호출
  - 응답: 201 + 생성된 일기 객체
- [ ] **1-4.** `GET /api/diaries/:id` — 상세 조회
  - `SELECT * FROM diaries WHERE id = ?`
  - 없으면 404
- [ ] **1-5.** `PUT /api/diaries/:id` — 수정
  - multer single('image') 미들웨어 적용
  - 기존 레코드 조회 → 없으면 404
  - 새 이미지 업로드 시: 기존 이미지 파일 삭제 (`fs.unlink`)
  - `UPDATE diaries SET title=?, content=?, image_path=?, updated_at=datetime('now','localtime') WHERE id=?`
  - 날짜 변경 시: 변경할 날짜에 다른 일기 존재 여부 체크 (자기 자신 제외)
  - `saveDatabase()` 호출
- [ ] **1-6.** `DELETE /api/diaries/:id` — 삭제
  - 기존 레코드 조회 → `image_path`가 있으면 파일 삭제 (`fs.unlink`)
  - `DELETE FROM diaries WHERE id = ?`
  - `saveDatabase()` 호출
  - 응답: 200 + `{ message: '삭제되었습니다' }`

### Phase 2: 프론트엔드 목록 및 빈 상태 (`public/js/diary.js`, `index.html`, `style.css`)

- [ ] **2-1.** `index.html` — `#panel-diary` 내부 구조 변경
  - 검색바 추가 (`.diary-search`)
  - 일기 목록 컨테이너 추가 (`.diary-list`)
  - 빈 상태 메시지를 목록 컨테이너 내부로 이동
- [ ] **2-2.** `diary.js` — `loadDiaryList()` 함수
  - `fetch('GET /api/diaries')` → 응답 JSON 파싱
  - 일기가 0개면 빈 상태 메시지 표시
  - 일기가 있으면 카드 목록 렌더링 (`renderDiaryCard()`)
- [ ] **2-3.** `diary.js` — `renderDiaryCard(diary)` 함수
  - 기존 `.card` CSS 클래스 활용
  - 카드 구성: 날짜 + 제목 + 본문 미리보기(2줄) + 썸네일(있을 때만)
  - 카드 클릭 → 상세 보기 열기
- [ ] **2-4.** `style.css` — 검색바 스타일
  - `.diary-search` 인풋 스타일 (둥근 모서리, 연한 배경, 돋보기 아이콘)
- [ ] **2-5.** `app.js` — 탭 전환 시 데이터 로드
  - `switchTab()` 내부에서 `diary` 탭 전환 시 `loadDiaryList()` 호출
  - `DOMContentLoaded`에서 최초 `loadDiaryList()` 호출

### Phase 3: 작성 폼 (Create)

- [ ] **3-1.** `index.html` — 작성/수정 모달 HTML 추가
  - 모달 오버레이 (`.modal-overlay`)
  - 모달 컨텐츠 (`.modal`)
    - 헤더: 제목 + 닫기 버튼
    - 폼 필드: 날짜 (`input[type=date]`), 제목 (`input[type=text]`), 본문 (`textarea`), 사진 (`input[type=file]`)
    - 이미지 미리보기 영역
    - 저장 버튼
- [ ] **3-2.** `style.css` — 모달 스타일
  - 전체 화면 오버레이 (반투명 배경)
  - 모달 컨텐츠 (중앙 또는 하단 슬라이드업)
  - 폼 요소 스타일 (인풋, 텍스트영역, 버튼)
  - 이미지 미리보기 스타일
- [ ] **3-3.** `diary.js` — `openDiaryForm()` 함수
  - 모달 열기 (빈 폼으로 초기화)
  - 날짜 기본값: 오늘 (`YYYY-MM-DD`)
- [ ] **3-4.** `diary.js` — 이미지 미리보기
  - `input[type=file]` change 이벤트 → `FileReader`로 미리보기 표시
  - 미리보기 제거 버튼
- [ ] **3-5.** `diary.js` — `submitDiary()` 함수
  - `FormData` 객체 생성 (title, content, date, image)
  - `fetch('POST /api/diaries', { method: 'POST', body: formData })`
  - 성공 → 모달 닫기 + 목록 새로고침
  - 409 (날짜 중복) → 에러 메시지 표시 ("이 날짜에 이미 일기가 있습니다. 수정하시겠습니까?")
  - 유효성 검사 실패 → 인라인 에러 메시지
- [ ] **3-6.** `app.js` — FAB 연결
  - `currentTab === 'diary'`일 때 FAB 클릭 → `openDiaryForm()` 호출

### Phase 4: 상세 보기 (Read Detail)

- [ ] **4-1.** `index.html` — 상세 보기 화면 HTML
  - 별도 패널 또는 모달로 구현 (`.diary-detail`)
  - 구성: 뒤로가기 버튼, 날짜, 제목, 본문 전체, 이미지(있을 때), 수정/삭제 버튼
- [ ] **4-2.** `style.css` — 상세 보기 스타일
- [ ] **4-3.** `diary.js` — `openDiaryDetail(id)` 함수
  - `fetch('GET /api/diaries/:id')` → 상세 데이터 렌더링
  - 목록 패널 숨기고 상세 패널 표시
- [ ] **4-4.** `diary.js` — 뒤로가기
  - 상세 패널 숨기고 목록 패널 복원

### Phase 5: 수정 (Update)

- [ ] **5-1.** `diary.js` — `openDiaryEditForm(id)` 함수
  - `fetch('GET /api/diaries/:id')` → 기존 데이터로 폼 채우기
  - 기존 이미지가 있으면 미리보기에 표시
  - 모달 헤더: "일기 수정"
- [ ] **5-2.** `diary.js` — `updateDiary(id)` 함수
  - `FormData` 생성 → `fetch('PUT /api/diaries/:id')`
  - 성공 → 모달 닫기 + 상세 보기 새로고침 (또는 목록으로 돌아가기)

### Phase 6: 삭제 (Delete)

- [ ] **6-1.** `index.html` — 확인 다이얼로그 HTML
  - 간단한 확인 모달 (`.confirm-dialog`): "정말 삭제하시겠습니까?" + 취소/삭제 버튼
- [ ] **6-2.** `style.css` — 확인 다이얼로그 스타일
- [ ] **6-3.** `diary.js` — `deleteDiary(id)` 함수
  - 확인 다이얼로그 표시
  - 확인 시 `fetch('DELETE /api/diaries/:id')`
  - 성공 → 목록으로 돌아가기 + 목록 새로고침

### Phase 7: 검색

- [ ] **7-1.** `diary.js` — 검색 이벤트 바인딩
  - 검색 인풋 `input` 이벤트에 디바운스 적용 (300ms)
  - `loadDiaryList(searchQuery)` 호출 → `fetch('GET /api/diaries?search=...')`
- [ ] **7-2.** 검색 결과 없을 때 "검색 결과가 없습니다" 메시지 표시

---

## 3. 데이터 구조

### 3.1 DB 스키마 (기존 — 변경 없음)

```sql
CREATE TABLE diaries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  content     TEXT NOT NULL,
  image_path  TEXT,
  date        TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
```

### 3.2 API 요청/응답 형식

**POST /api/diaries** (생성)
```
요청: multipart/form-data
  - title:   string (필수)
  - content: string (필수)
  - date:    string (필수, "YYYY-MM-DD")
  - image:   file   (선택, 최대 10MB, 이미지만)

응답 201:
{
  "diary": {
    "id": 1,
    "title": "오늘의 일기",
    "content": "좋은 하루였다.",
    "image_path": "1709712000000-photo.jpg",
    "date": "2026-03-06",
    "created_at": "2026-03-06 23:00:00",
    "updated_at": "2026-03-06 23:00:00"
  }
}

응답 409 (날짜 중복):
{
  "error": "이 날짜에 이미 일기가 존재합니다.",
  "existingId": 5
}

응답 400 (유효성 실패):
{
  "error": "제목은 필수 항목입니다."
}
```

**GET /api/diaries** (목록)
```
요청: GET /api/diaries?search=여행

응답 200:
{
  "diaries": [
    {
      "id": 2,
      "title": "여행 일기",
      "content": "부산에 다녀왔다...",
      "image_path": "1709712000000-busan.jpg",
      "date": "2026-03-05",
      "created_at": "2026-03-05 21:00:00",
      "updated_at": "2026-03-05 21:30:00"
    },
    ...
  ]
}
```

**GET /api/diaries/:id** (상세)
```
응답 200:
{
  "diary": { ...전체 필드... }
}

응답 404:
{
  "error": "일기를 찾을 수 없습니다."
}
```

**PUT /api/diaries/:id** (수정)
```
요청: multipart/form-data (POST와 동일 구조)

응답 200:
{
  "diary": { ...수정된 전체 필드... }
}
```

**DELETE /api/diaries/:id** (삭제)
```
응답 200:
{
  "message": "삭제되었습니다."
}
```

### 3.3 프론트엔드 데이터 흐름

```
loadDiaryList(search?)
  │
  ├─ fetch GET /api/diaries(?search=...)
  │     └─ 응답 → diaries 배열
  │
  ├─ diaries.length === 0 ?
  │     ├─ YES → 빈 상태 메시지 표시
  │     └─ NO  → diaries.forEach(renderDiaryCard)
  │
  └─ 카드 클릭 → openDiaryDetail(id)
                    │
                    ├─ fetch GET /api/diaries/:id
                    │
                    ├─ [수정] → openDiaryEditForm(id) → updateDiary(id) → PUT
                    └─ [삭제] → deleteDiary(id) → DELETE
```

---

## 4. UI 변경사항

### 4.1 `#panel-diary` 내부 구조 (변경 후)

```
#panel-diary
├── .diary-search                    ← 신규: 검색바
│   └── input[type="text"]           (placeholder: "일기 검색...")
├── .diary-list                      ← 신규: 목록 컨테이너
│   ├── .card (반복)                 ← 기존 .card 클래스 재사용
│   │   ├── .card__date              ("2026-03-06")
│   │   ├── .card__title             ("오늘의 일기")
│   │   ├── .card__text              (본문 미리보기, 2줄 말줄임)
│   │   └── .card__image             (썸네일, 있을 때만)
│   └── .tab-panel__empty            (목록 0개일 때만 표시)
└── .diary-detail                    ← 신규: 상세 보기 (기본 숨김)
    ├── .diary-detail__header
    │   ├── button.back-btn          ("< 뒤로")
    │   └── .diary-detail__actions
    │       ├── button.edit-btn      ("수정")
    │       └── button.delete-btn    ("삭제")
    ├── .diary-detail__date          ("2026년 3월 6일")
    ├── .diary-detail__title         ("오늘의 일기")
    ├── .diary-detail__image         (있을 때만)
    └── .diary-detail__content       (본문 전체)
```

### 4.2 모달 (신규 HTML — `<body>` 하단 또는 `.app` 내부)

```
.modal-overlay                       ← 반투명 배경, 기본 숨김
└── .modal
    ├── .modal__header
    │   ├── h2                       ("일기 쓰기" 또는 "일기 수정")
    │   └── button.modal__close      ("X")
    ├── .modal__body
    │   ├── .form-group
    │   │   ├── label                ("날짜")
    │   │   └── input[type="date"]
    │   ├── .form-group
    │   │   ├── label                ("제목")
    │   │   └── input[type="text"]
    │   ├── .form-group
    │   │   ├── label                ("내용")
    │   │   └── textarea
    │   ├── .form-group
    │   │   ├── label                ("사진 (선택)")
    │   │   ├── input[type="file"]   (accept="image/*")
    │   │   └── .image-preview       (미리보기 + 제거 버튼)
    │   └── .form-error              (에러 메시지 영역)
    └── .modal__footer
        └── button.btn-save          ("저장")

.confirm-dialog                      ← 삭제 확인용 간단 모달
├── p                                ("정말 삭제하시겠습니까?")
├── button.btn-cancel                ("취소")
└── button.btn-confirm-delete        ("삭제")
```

### 4.3 신규 CSS 클래스 목록

| 클래스 | 용도 |
|--------|------|
| `.diary-search` | 검색바 컨테이너 |
| `.diary-search__input` | 검색 인풋 필드 |
| `.diary-list` | 일기 카드 목록 래퍼 |
| `.diary-detail` | 상세 보기 컨테이너 |
| `.diary-detail__header` | 상세 헤더 (뒤로 + 액션 버튼) |
| `.diary-detail__actions` | 수정/삭제 버튼 그룹 |
| `.diary-detail__date` | 상세 날짜 표시 |
| `.diary-detail__title` | 상세 제목 |
| `.diary-detail__image` | 상세 이미지 |
| `.diary-detail__content` | 상세 본문 |
| `.modal-overlay` | 모달 배경 오버레이 |
| `.modal` | 모달 컨테이너 |
| `.modal__header` | 모달 헤더 |
| `.modal__close` | 모달 닫기 버튼 |
| `.modal__body` | 모달 본문 |
| `.modal__footer` | 모달 하단 (저장 버튼) |
| `.form-group` | 폼 필드 그룹 (label + input) |
| `.form-error` | 인라인 에러 메시지 |
| `.image-preview` | 이미지 미리보기 영역 |
| `.image-preview__img` | 미리보기 이미지 |
| `.image-preview__remove` | 미리보기 제거 버튼 |
| `.confirm-dialog` | 삭제 확인 다이얼로그 |
| `.btn-save` | 저장 버튼 |
| `.btn-cancel` | 취소 버튼 |
| `.btn-confirm-delete` | 삭제 확인 버튼 (위험 색상) |
| `.back-btn` | 뒤로가기 버튼 |
| `.edit-btn` | 수정 버튼 |
| `.delete-btn` | 삭제 버튼 |
| `.card__text--clamp` | 본문 2줄 말줄임 |

### 4.4 화면 전환 흐름

```
[일기 탭 진입]
    │
    ▼
┌─────────────┐     카드 클릭     ┌─────────────────┐
│  목록 화면   │ ──────────────→ │   상세 보기 화면   │
│  (검색바 +   │                 │  (날짜/제목/본문/  │
│   카드 목록)  │ ←────────────── │   이미지/수정/삭제) │
└──────┬──────┘    뒤로 버튼      └────────┬─────────┘
       │                                   │
   FAB 클릭                            수정 버튼 클릭
       │                                   │
       ▼                                   ▼
┌──────────────┐                 ┌──────────────┐
│  작성 모달    │                 │  수정 모달    │
│  (빈 폼)     │                 │ (기존 데이터)  │
└──────────────┘                 └──────────────┘
```

---

## 5. 구현 순서 요약

```
Phase 1  백엔드 API          routes/diary.js
Phase 2  목록 + 빈 상태       diary.js, index.html, style.css, app.js
Phase 3  작성 폼 (Create)    diary.js, index.html, style.css, app.js
Phase 4  상세 보기 (Read)     diary.js, index.html, style.css
Phase 5  수정 (Update)       diary.js
Phase 6  삭제 (Delete)       diary.js, index.html, style.css
Phase 7  검색                diary.js
```

각 Phase 완료 후 서버 실행(`npm run dev`)하여 동작 확인 후 다음 Phase로 진행한다.
