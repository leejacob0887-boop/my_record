/**
 * 아이디어(Idea) 관련 UI 및 로직
 */

/** @type {number|null} 현재 수정 중인 아이디어 ID */
let editingIdeaId = null;

/** @type {number|null} 현재 상세 보기 중인 아이디어 ID */
let viewingIdeaId = null;

/** @type {boolean} 이미지 제거 플래그 */
let removeExistingIdeaImage = false;

/** @type {number} 검색 디바운스 타이머 */
let ideaSearchTimer = null;

/**
 * 아이디어 목록을 서버에서 조회하여 렌더링한다.
 * @param {string} [search] - 검색어
 */
async function loadIdeaList(search) {
  const listEl = document.getElementById('idea-list');
  const emptyEl = document.getElementById('idea-empty');

  let url = '/api/ideas';
  if (search) {
    url += `?search=${encodeURIComponent(search)}`;
  }

  const res = await fetch(url);
  const data = await res.json();
  const { ideas } = data;

  listEl.innerHTML = '';

  if (ideas.length === 0) {
    emptyEl.style.display = 'block';
    if (search) {
      emptyEl.querySelector('p').textContent = '검색 결과가 없습니다.';
    } else {
      emptyEl.querySelector('p').textContent = '아직 작성된 아이디어가 없습니다.';
    }
    return;
  }

  emptyEl.style.display = 'none';
  ideas.forEach((idea) => {
    listEl.appendChild(renderIdeaCard(idea));
  });
}

/**
 * 아이디어 카드 DOM 요소를 생성한다.
 * @param {object} idea - 아이디어 데이터
 * @returns {HTMLElement} 카드 요소
 */
function renderIdeaCard(idea) {
  const card = document.createElement('div');
  card.className = 'card';
  card.addEventListener('click', () => {
    openIdeaDetail(idea.id);
  });

  const dateEl = document.createElement('p');
  dateEl.className = 'card__date';
  dateEl.textContent = formatIdeaDate(idea.created_at);
  card.appendChild(dateEl);

  const titleEl = document.createElement('h3');
  titleEl.className = 'card__title';
  titleEl.textContent = idea.title;
  card.appendChild(titleEl);

  const textEl = document.createElement('p');
  textEl.className = 'card__text card__text--clamp';
  textEl.textContent = idea.content;
  card.appendChild(textEl);

  if (idea.image_path) {
    const imgEl = document.createElement('img');
    imgEl.className = 'card__image card__image--thumb';
    imgEl.src = `/uploads/${idea.image_path}`;
    imgEl.alt = idea.title;
    card.appendChild(imgEl);
  }

  return card;
}

/**
 * 날짜시간 문자열을 보기 좋게 포맷한다.
 * @param {string} dateStr - datetime 문자열
 * @returns {string} 포맷된 날짜
 */
function formatIdeaDate(dateStr) {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}년 ${m}월 ${day}일 ${h}:${min}`;
}

/**
 * 아이디어 상세 보기를 연다.
 * @param {number} id - 아이디어 ID
 */
async function openIdeaDetail(id) {
  const res = await fetch(`/api/ideas/${id}`);
  if (!res.ok) return;

  const data = await res.json();
  const { idea } = data;
  viewingIdeaId = idea.id;

  document.getElementById('idea-detail-date').textContent = formatIdeaDate(idea.created_at);
  document.getElementById('idea-detail-title').textContent = idea.title;
  document.getElementById('idea-detail-content').textContent = idea.content;

  const imgEl = document.getElementById('idea-detail-image');
  if (idea.image_path) {
    imgEl.src = `/uploads/${idea.image_path}`;
    imgEl.style.display = 'block';
  } else {
    imgEl.style.display = 'none';
  }

  document.querySelector('.idea-list-view').style.display = 'none';
  document.getElementById('idea-detail').style.display = 'block';
}

/**
 * 상세 보기를 닫고 목록으로 돌아간다.
 */
function closeIdeaDetail() {
  document.getElementById('idea-detail').style.display = 'none';
  document.querySelector('.idea-list-view').style.display = 'block';
  viewingIdeaId = null;
}

/**
 * 아이디어 작성 모달을 연다.
 */
function openIdeaForm() {
  editingIdeaId = null;
  removeExistingIdeaImage = false;

  document.getElementById('idea-modal-title').textContent = '아이디어 작성';
  document.getElementById('idea-form-title').value = '';
  document.getElementById('idea-form-content').value = '';
  document.getElementById('idea-form-image').value = '';
  document.getElementById('idea-form-error').textContent = '';
  document.getElementById('idea-image-preview').style.display = 'none';

  document.getElementById('idea-modal-overlay').style.display = 'flex';
}

/**
 * 아이디어 수정 모달을 연다.
 * @param {number} id - 아이디어 ID
 */
async function openIdeaEditForm(id) {
  const res = await fetch(`/api/ideas/${id}`);
  if (!res.ok) return;

  const data = await res.json();
  const { idea } = data;

  editingIdeaId = idea.id;
  removeExistingIdeaImage = false;

  document.getElementById('idea-modal-title').textContent = '아이디어 수정';
  document.getElementById('idea-form-title').value = idea.title;
  document.getElementById('idea-form-content').value = idea.content;
  document.getElementById('idea-form-image').value = '';
  document.getElementById('idea-form-error').textContent = '';

  const previewEl = document.getElementById('idea-image-preview');
  if (idea.image_path) {
    document.getElementById('idea-preview-img').src = `/uploads/${idea.image_path}`;
    previewEl.style.display = 'inline-block';
  } else {
    previewEl.style.display = 'none';
  }

  document.getElementById('idea-modal-overlay').style.display = 'flex';
}

/**
 * 모달을 닫는다.
 */
function closeIdeaModal() {
  document.getElementById('idea-modal-overlay').style.display = 'none';
}

/**
 * 아이디어를 저장한다.
 */
async function submitIdea() {
  const title = document.getElementById('idea-form-title').value;
  const content = document.getElementById('idea-form-content').value;
  const imageInput = document.getElementById('idea-form-image');
  const errorEl = document.getElementById('idea-form-error');

  if (!title.trim()) {
    errorEl.textContent = '제목을 입력해주세요.';
    return;
  }
  if (!content.trim()) {
    errorEl.textContent = '내용을 입력해주세요.';
    return;
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('content', content);

  if (imageInput.files.length > 0) {
    formData.append('image', imageInput.files[0]);
  }

  if (editingIdeaId && removeExistingIdeaImage) {
    formData.append('removeImage', 'true');
  }

  let url = '/api/ideas';
  let method = 'POST';

  if (editingIdeaId) {
    url = `/api/ideas/${editingIdeaId}`;
    method = 'PUT';
  }

  try {
    const res = await fetch(url, { method, body: formData });
    const data = await res.json();

    if (!res.ok) {
      errorEl.textContent = data.error;
      return;
    }

    closeIdeaModal();
    showToast('저장되었습니다');

    if (editingIdeaId) {
      openIdeaDetail(editingIdeaId);
    } else {
      closeIdeaDetail();
    }
    loadIdeaList();
  } catch (err) {
    errorEl.textContent = '저장 중 오류가 발생했습니다. 다시 시도해주세요.';
  }
}

/**
 * 아이디어를 삭제한다.
 * @param {number} id - 삭제할 아이디어 ID
 */
async function deleteIdea(id) {
  const res = await fetch(`/api/ideas/${id}`, { method: 'DELETE' });
  if (!res.ok) return;

  closeConfirmDialog();
  closeIdeaDetail();
  loadIdeaList();
}

/**
 * 아이디어 관련 이벤트 리스너를 초기화한다.
 */
function initIdeaEvents() {
  // 모달 닫기
  document.getElementById('idea-modal-close').addEventListener('click', closeIdeaModal);
  document.getElementById('idea-modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      closeIdeaModal();
    }
  });

  // 저장 버튼
  document.getElementById('idea-form-submit').addEventListener('click', submitIdea);

  // 이미지 미리보기
  document.getElementById('idea-form-image').addEventListener('change', (e) => {
    const file = e.target.files[0];
    const previewEl = document.getElementById('idea-image-preview');

    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        document.getElementById('idea-preview-img').src = ev.target.result;
        previewEl.style.display = 'inline-block';
      };
      reader.readAsDataURL(file);
      removeExistingIdeaImage = false;
    }
  });

  // 미리보기 제거
  document.getElementById('idea-preview-remove').addEventListener('click', () => {
    document.getElementById('idea-image-preview').style.display = 'none';
    document.getElementById('idea-form-image').value = '';
    document.getElementById('idea-preview-img').src = '';
    removeExistingIdeaImage = true;
  });

  // 뒤로가기
  document.getElementById('idea-back-btn').addEventListener('click', closeIdeaDetail);

  // 수정 버튼
  document.getElementById('idea-edit-btn').addEventListener('click', () => {
    if (viewingIdeaId) {
      openIdeaEditForm(viewingIdeaId);
    }
  });

  // 삭제 버튼 — 공용 삭제 다이얼로그 사용
  document.getElementById('idea-delete-btn').addEventListener('click', () => {
    openConfirmDialog();
    const confirmBtn = document.getElementById('confirm-delete');
    const handler = () => {
      if (viewingIdeaId) {
        deleteIdea(viewingIdeaId);
      }
      confirmBtn.removeEventListener('click', handler);
    };
    confirmBtn.replaceWith(confirmBtn.cloneNode(true));
    const newConfirmBtn = document.getElementById('confirm-delete');
    newConfirmBtn.addEventListener('click', handler);
  });

  // 검색 (디바운스)
  document.getElementById('idea-search-input').addEventListener('input', (e) => {
    clearTimeout(ideaSearchTimer);
    ideaSearchTimer = setTimeout(() => {
      loadIdeaList(e.target.value.trim());
    }, 300);
  });
}

// DOM 로드 완료 시 이벤트 초기화
document.addEventListener('DOMContentLoaded', initIdeaEvents);
