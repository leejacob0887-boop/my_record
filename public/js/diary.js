/**
 * 일기(Diary) 관련 UI 및 로직
 */

/** @type {number|null} 현재 수정 중인 일기 ID (null이면 신규 작성) */
let editingDiaryId = null;

/** @type {number|null} 현재 상세 보기 중인 일기 ID */
let viewingDiaryId = null;

/** @type {boolean} 이미지 제거 플래그 (수정 시 기존 이미지 제거 여부) */
let removeExistingImage = false;

/** @type {number} 검색 디바운스 타이머 */
let searchTimer = null;

/**
 * 일기 목록을 서버에서 조회하여 렌더링한다.
 * @param {string} [search] - 검색어
 */
async function loadDiaryList(search) {
  const listEl = document.getElementById('diary-list');
  const emptyEl = document.getElementById('diary-empty');

  let url = '/api/diaries';
  if (search) {
    url += `?search=${encodeURIComponent(search)}`;
  }

  const res = await fetch(url);
  const data = await res.json();
  const { diaries } = data;

  listEl.innerHTML = '';

  if (diaries.length === 0) {
    emptyEl.style.display = 'block';
    if (search) {
      emptyEl.querySelector('p').textContent = '검색 결과가 없습니다.';
    } else {
      emptyEl.querySelector('p').textContent = '아직 작성된 일기가 없습니다.';
    }
    return;
  }

  emptyEl.style.display = 'none';
  diaries.forEach((diary) => {
    listEl.appendChild(renderDiaryCard(diary));
  });
}

/**
 * 일기 카드 DOM 요소를 생성한다.
 * @param {object} diary - 일기 데이터
 * @returns {HTMLElement} 카드 요소
 */
function renderDiaryCard(diary) {
  const card = document.createElement('div');
  card.className = 'card';
  card.addEventListener('click', () => {
    openDiaryDetail(diary.id);
  });

  const dateEl = document.createElement('p');
  dateEl.className = 'card__date';
  dateEl.textContent = formatDate(diary.date);
  card.appendChild(dateEl);

  const titleEl = document.createElement('h3');
  titleEl.className = 'card__title';
  titleEl.textContent = diary.title;
  card.appendChild(titleEl);

  const textEl = document.createElement('p');
  textEl.className = 'card__text card__text--clamp';
  textEl.textContent = diary.content;
  card.appendChild(textEl);

  if (diary.image_path) {
    const imgEl = document.createElement('img');
    imgEl.className = 'card__image card__image--thumb';
    imgEl.src = `/uploads/${diary.image_path}`;
    imgEl.alt = diary.title;
    card.appendChild(imgEl);
  }

  return card;
}

/**
 * 날짜 문자열을 보기 좋게 포맷한다.
 * @param {string} dateStr - "YYYY-MM-DD" 형식
 * @returns {string} "YYYY년 M월 D일"
 */
function formatDate(dateStr) {
  const parts = dateStr.split('-');
  return `${parts[0]}년 ${parseInt(parts[1], 10)}월 ${parseInt(parts[2], 10)}일`;
}

/**
 * 일기 상세 보기를 연다.
 * @param {number} id - 일기 ID
 */
async function openDiaryDetail(id) {
  const res = await fetch(`/api/diaries/${id}`);
  if (!res.ok) return;

  const data = await res.json();
  const { diary } = data;
  viewingDiaryId = diary.id;

  document.getElementById('diary-detail-date').textContent = formatDate(diary.date);
  document.getElementById('diary-detail-title').textContent = diary.title;
  document.getElementById('diary-detail-content').textContent = diary.content;

  const imgEl = document.getElementById('diary-detail-image');
  if (diary.image_path) {
    imgEl.src = `/uploads/${diary.image_path}`;
    imgEl.style.display = 'block';
  } else {
    imgEl.style.display = 'none';
  }

  // 목록 숨기고 상세 표시
  document.querySelector('.diary-list-view').style.display = 'none';
  document.getElementById('diary-detail').style.display = 'block';
}

/**
 * 상세 보기를 닫고 목록으로 돌아간다.
 */
function closeDiaryDetail() {
  document.getElementById('diary-detail').style.display = 'none';
  document.querySelector('.diary-list-view').style.display = 'block';
  viewingDiaryId = null;
}

/**
 * 일기 작성/수정 모달을 연다 (빈 폼).
 */
function openDiaryForm() {
  editingDiaryId = null;
  removeExistingImage = false;

  document.getElementById('diary-modal-title').textContent = '일기 쓰기';
  document.getElementById('diary-form-date').value = getTodayString();
  document.getElementById('diary-form-title').value = '';
  document.getElementById('diary-form-content').value = '';
  document.getElementById('diary-form-image').value = '';
  document.getElementById('diary-form-error').textContent = '';
  document.getElementById('diary-image-preview').style.display = 'none';

  document.getElementById('diary-modal-overlay').style.display = 'flex';
}

/**
 * 일기 수정 모달을 연다 (기존 데이터로 채움).
 * @param {number} id - 일기 ID
 */
async function openDiaryEditForm(id) {
  const res = await fetch(`/api/diaries/${id}`);
  if (!res.ok) return;

  const data = await res.json();
  const { diary } = data;

  editingDiaryId = diary.id;
  removeExistingImage = false;

  document.getElementById('diary-modal-title').textContent = '일기 수정';
  document.getElementById('diary-form-date').value = diary.date;
  document.getElementById('diary-form-title').value = diary.title;
  document.getElementById('diary-form-content').value = diary.content;
  document.getElementById('diary-form-image').value = '';
  document.getElementById('diary-form-error').textContent = '';

  const previewEl = document.getElementById('diary-image-preview');
  if (diary.image_path) {
    document.getElementById('diary-preview-img').src = `/uploads/${diary.image_path}`;
    previewEl.style.display = 'inline-block';
  } else {
    previewEl.style.display = 'none';
  }

  document.getElementById('diary-modal-overlay').style.display = 'flex';
}

/**
 * 모달을 닫는다.
 */
function closeDiaryModal() {
  document.getElementById('diary-modal-overlay').style.display = 'none';
}

/**
 * 일기를 저장한다 (신규 생성 또는 수정).
 */
async function submitDiary() {
  const date = document.getElementById('diary-form-date').value;
  const title = document.getElementById('diary-form-title').value;
  const content = document.getElementById('diary-form-content').value;
  const imageInput = document.getElementById('diary-form-image');
  const errorEl = document.getElementById('diary-form-error');

  // 클라이언트 유효성 검사
  if (!title.trim()) {
    errorEl.textContent = '제목을 입력해주세요.';
    return;
  }
  if (!content.trim()) {
    errorEl.textContent = '내용을 입력해주세요.';
    return;
  }
  if (!date) {
    errorEl.textContent = '날짜를 선택해주세요.';
    return;
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('content', content);
  formData.append('date', date);

  if (imageInput.files.length > 0) {
    formData.append('image', imageInput.files[0]);
  }

  if (editingDiaryId && removeExistingImage) {
    formData.append('removeImage', 'true');
  }

  let url = '/api/diaries';
  let method = 'POST';

  if (editingDiaryId) {
    url = `/api/diaries/${editingDiaryId}`;
    method = 'PUT';
  }

  try {
    const res = await fetch(url, { method, body: formData });
    const data = await res.json();

    if (!res.ok) {
      errorEl.textContent = data.error;
      return;
    }

    closeDiaryModal();
    showToast('저장되었습니다');

    if (editingDiaryId) {
      openDiaryDetail(editingDiaryId);
    } else {
      closeDiaryDetail();
    }
    loadDiaryList();
  } catch (err) {
    errorEl.textContent = '저장 중 오류가 발생했습니다. 다시 시도해주세요.';
  }
}

/**
 * 일기를 삭제한다.
 * @param {number} id - 삭제할 일기 ID
 */
async function deleteDiary(id) {
  const res = await fetch(`/api/diaries/${id}`, { method: 'DELETE' });
  if (!res.ok) return;

  closeConfirmDialog();
  closeDiaryDetail();
  loadDiaryList();
}

/**
 * 삭제 확인 다이얼로그를 연다.
 */
function openConfirmDialog() {
  document.getElementById('confirm-overlay').style.display = 'flex';
}

/**
 * 삭제 확인 다이얼로그를 닫는다.
 */
function closeConfirmDialog() {
  document.getElementById('confirm-overlay').style.display = 'none';
}

/**
 * 오늘 날짜를 "YYYY-MM-DD" 형식으로 반환한다.
 * @returns {string}
 */
function getTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 일기 관련 이벤트 리스너를 초기화한다.
 */
function initDiaryEvents() {
  // 모달 닫기
  document.getElementById('diary-modal-close').addEventListener('click', closeDiaryModal);

  // 모달 오버레이 클릭으로 닫기
  document.getElementById('diary-modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      closeDiaryModal();
    }
  });

  // 저장 버튼
  document.getElementById('diary-form-submit').addEventListener('click', submitDiary);

  // 이미지 미리보기
  document.getElementById('diary-form-image').addEventListener('change', (e) => {
    const file = e.target.files[0];
    const previewEl = document.getElementById('diary-image-preview');

    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        document.getElementById('diary-preview-img').src = ev.target.result;
        previewEl.style.display = 'inline-block';
      };
      reader.readAsDataURL(file);
      removeExistingImage = false;
    }
  });

  // 미리보기 제거
  document.getElementById('diary-preview-remove').addEventListener('click', () => {
    document.getElementById('diary-image-preview').style.display = 'none';
    document.getElementById('diary-form-image').value = '';
    document.getElementById('diary-preview-img').src = '';
    removeExistingImage = true;
  });

  // 뒤로가기
  document.getElementById('diary-back-btn').addEventListener('click', closeDiaryDetail);

  // 수정 버튼
  document.getElementById('diary-edit-btn').addEventListener('click', () => {
    if (viewingDiaryId) {
      openDiaryEditForm(viewingDiaryId);
    }
  });

  // 삭제 버튼 — 공용 삭제 다이얼로그 사용
  document.getElementById('diary-delete-btn').addEventListener('click', () => {
    openConfirmDialog();
    const confirmBtn = document.getElementById('confirm-delete');
    const handler = () => {
      if (viewingDiaryId) {
        deleteDiary(viewingDiaryId);
      }
      confirmBtn.removeEventListener('click', handler);
    };
    confirmBtn.replaceWith(confirmBtn.cloneNode(true));
    const newConfirmBtn = document.getElementById('confirm-delete');
    newConfirmBtn.addEventListener('click', handler);
  });

  // 삭제 취소
  document.getElementById('confirm-cancel').addEventListener('click', closeConfirmDialog);
  document.getElementById('confirm-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      closeConfirmDialog();
    }
  });

  // 검색 (디바운스)
  document.getElementById('diary-search-input').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      loadDiaryList(e.target.value.trim());
    }, 300);
  });
}

// DOM 로드 완료 시 이벤트 초기화
document.addEventListener('DOMContentLoaded', initDiaryEvents);
