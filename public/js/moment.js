/**
 * 순간 기록(Moment) 관련 UI 및 로직
 */

/** @type {number|null} 현재 수정 중인 순간 기록 ID */
let editingMomentId = null;

/** @type {number|null} 현재 상세 보기 중인 순간 기록 ID */
let viewingMomentId = null;

/** @type {boolean} 이미지 제거 플래그 (수정 시 기존 이미지 제거 여부) */
let removeExistingMomentImage = false;

/** @type {number} 검색 디바운스 타이머 */
let momentSearchTimer = null;

/**
 * 순간 기록 목록을 서버에서 조회하여 렌더링한다.
 * @param {string} [search] - 검색어
 */
async function loadMomentList(search) {
  const listEl = document.getElementById('moment-list');
  const emptyEl = document.getElementById('moment-empty');

  let url = '/api/moments';
  if (search) {
    url += `?search=${encodeURIComponent(search)}`;
  }

  const res = await fetch(url);
  const data = await res.json();
  const { moments } = data;

  listEl.innerHTML = '';

  if (moments.length === 0) {
    emptyEl.style.display = 'block';
    if (search) {
      emptyEl.querySelector('p').textContent = '검색 결과가 없습니다.';
    } else {
      emptyEl.querySelector('p').textContent = '아직 기록된 순간이 없습니다.';
    }
    return;
  }

  emptyEl.style.display = 'none';
  moments.forEach((moment) => {
    listEl.appendChild(renderMomentCard(moment));
  });
}

/**
 * 순간 기록 카드 DOM 요소를 생성한다. (카드형 레이아웃)
 * @param {object} moment - 순간 기록 데이터
 * @returns {HTMLElement} 카드 요소
 */
function renderMomentCard(moment) {
  const card = document.createElement('div');
  card.className = 'moment-card';
  card.addEventListener('click', () => {
    openMomentDetail(moment.id);
  });

  if (moment.image_path) {
    const imgEl = document.createElement('img');
    imgEl.className = 'moment-card__image';
    imgEl.src = `/uploads/${moment.image_path}`;
    imgEl.alt = '순간 사진';
    card.appendChild(imgEl);
  } else {
    card.classList.add('moment-card--no-image');
  }

  const overlay = document.createElement('div');
  overlay.className = 'moment-card__overlay';

  const textEl = document.createElement('p');
  textEl.className = 'moment-card__text';
  textEl.textContent = moment.content;
  overlay.appendChild(textEl);

  card.appendChild(overlay);

  return card;
}

/**
 * 날짜시간 문자열을 보기 좋게 포맷한다.
 * @param {string} dateStr - datetime 문자열
 * @returns {string} 포맷된 날짜
 */
function formatMomentDate(dateStr) {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}년 ${m}월 ${day}일 ${h}:${min}`;
}

/**
 * 순간 기록 상세 보기를 연다.
 * @param {number} id - 순간 기록 ID
 */
async function openMomentDetail(id) {
  const res = await fetch(`/api/moments/${id}`);
  if (!res.ok) return;

  const data = await res.json();
  const { moment } = data;
  viewingMomentId = moment.id;

  const imgEl = document.getElementById('moment-detail-image');
  if (moment.image_path) {
    imgEl.src = `/uploads/${moment.image_path}`;
    imgEl.style.display = 'block';
  } else {
    imgEl.style.display = 'none';
  }
  document.getElementById('moment-detail-date').textContent = formatMomentDate(moment.created_at);
  document.getElementById('moment-detail-content').textContent = moment.content;

  document.querySelector('.moment-list-view').style.display = 'none';
  document.getElementById('moment-detail').style.display = 'block';
}

/**
 * 상세 보기를 닫고 목록으로 돌아간다.
 */
function closeMomentDetail() {
  document.getElementById('moment-detail').style.display = 'none';
  document.querySelector('.moment-list-view').style.display = 'block';
  viewingMomentId = null;
}

/**
 * 순간 기록 작성 모달을 연다.
 */
function openMomentForm() {
  editingMomentId = null;
  removeExistingMomentImage = false;

  document.getElementById('moment-modal-title').textContent = '순간 기록하기';
  document.getElementById('moment-form-content').value = '';
  document.getElementById('moment-form-image').value = '';
  document.getElementById('moment-form-error').textContent = '';
  document.getElementById('moment-image-preview').style.display = 'none';

  document.getElementById('moment-modal-overlay').style.display = 'flex';
}

/**
 * 순간 기록 수정 모달을 연다.
 * @param {number} id - 순간 기록 ID
 */
async function openMomentEditForm(id) {
  const res = await fetch(`/api/moments/${id}`);
  if (!res.ok) return;

  const data = await res.json();
  const { moment } = data;

  editingMomentId = moment.id;
  removeExistingMomentImage = false;

  document.getElementById('moment-modal-title').textContent = '순간 수정';
  document.getElementById('moment-form-content').value = moment.content;
  document.getElementById('moment-form-image').value = '';
  document.getElementById('moment-form-error').textContent = '';

  const previewEl = document.getElementById('moment-image-preview');
  if (moment.image_path) {
    document.getElementById('moment-preview-img').src = `/uploads/${moment.image_path}`;
    previewEl.style.display = 'inline-block';
  } else {
    previewEl.style.display = 'none';
  }

  document.getElementById('moment-modal-overlay').style.display = 'flex';
}

/**
 * 모달을 닫는다.
 */
function closeMomentModal() {
  document.getElementById('moment-modal-overlay').style.display = 'none';
}

/**
 * 순간 기록을 저장한다.
 */
async function submitMoment() {
  const content = document.getElementById('moment-form-content').value;
  const imageInput = document.getElementById('moment-form-image');
  const errorEl = document.getElementById('moment-form-error');

  if (!content.trim()) {
    errorEl.textContent = '내용을 입력해주세요.';
    return;
  }

  const formData = new FormData();
  formData.append('content', content);

  if (imageInput.files.length > 0) {
    formData.append('image', imageInput.files[0]);
  }

  if (editingMomentId && removeExistingMomentImage) {
    formData.append('removeImage', 'true');
  }

  let url = '/api/moments';
  let method = 'POST';

  if (editingMomentId) {
    url = `/api/moments/${editingMomentId}`;
    method = 'PUT';
  }

  try {
    const res = await fetch(url, { method, body: formData });
    const data = await res.json();

    if (!res.ok) {
      errorEl.textContent = data.error;
      return;
    }

    closeMomentModal();
    showToast('저장되었습니다');

    if (editingMomentId) {
      openMomentDetail(editingMomentId);
    } else {
      closeMomentDetail();
    }
    loadMomentList();
  } catch (err) {
    errorEl.textContent = '저장 중 오류가 발생했습니다. 다시 시도해주세요.';
  }
}

/**
 * 순간 기록을 삭제한다.
 * @param {number} id - 삭제할 순간 기록 ID
 */
async function deleteMoment(id) {
  const res = await fetch(`/api/moments/${id}`, { method: 'DELETE' });
  if (!res.ok) return;

  closeConfirmDialog();
  closeMomentDetail();
  loadMomentList();
}

/**
 * 순간 기록 관련 이벤트 리스너를 초기화한다.
 */
function initMomentEvents() {
  // 모달 닫기
  document.getElementById('moment-modal-close').addEventListener('click', closeMomentModal);
  document.getElementById('moment-modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      closeMomentModal();
    }
  });

  // 저장 버튼
  document.getElementById('moment-form-submit').addEventListener('click', submitMoment);

  // 이미지 미리보기
  document.getElementById('moment-form-image').addEventListener('change', (e) => {
    const file = e.target.files[0];
    const previewEl = document.getElementById('moment-image-preview');

    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        document.getElementById('moment-preview-img').src = ev.target.result;
        previewEl.style.display = 'inline-block';
      };
      reader.readAsDataURL(file);
      removeExistingMomentImage = false;
    }
  });

  // 미리보기 제거
  document.getElementById('moment-preview-remove').addEventListener('click', () => {
    document.getElementById('moment-image-preview').style.display = 'none';
    document.getElementById('moment-form-image').value = '';
    document.getElementById('moment-preview-img').src = '';
    removeExistingMomentImage = true;
  });

  // 뒤로가기
  document.getElementById('moment-back-btn').addEventListener('click', closeMomentDetail);

  // 수정 버튼
  document.getElementById('moment-edit-btn').addEventListener('click', () => {
    if (viewingMomentId) {
      openMomentEditForm(viewingMomentId);
    }
  });

  // 삭제 버튼 — 공용 삭제 다이얼로그 사용
  document.getElementById('moment-delete-btn').addEventListener('click', () => {
    openConfirmDialog();
    // 삭제 확인 버튼에 임시 핸들러 설정
    const confirmBtn = document.getElementById('confirm-delete');
    const handler = () => {
      if (viewingMomentId) {
        deleteMoment(viewingMomentId);
      }
      confirmBtn.removeEventListener('click', handler);
    };
    // 기존 리스너 제거 후 새 리스너 등록
    confirmBtn.replaceWith(confirmBtn.cloneNode(true));
    const newConfirmBtn = document.getElementById('confirm-delete');
    newConfirmBtn.addEventListener('click', handler);
  });

  // 검색 (디바운스)
  document.getElementById('moment-search-input').addEventListener('input', (e) => {
    clearTimeout(momentSearchTimer);
    momentSearchTimer = setTimeout(() => {
      loadMomentList(e.target.value.trim());
    }, 300);
  });
}

// DOM 로드 완료 시 이벤트 초기화
document.addEventListener('DOMContentLoaded', initMomentEvents);
