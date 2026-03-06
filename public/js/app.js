/**
 * 앱 초기화 및 탭 전환을 담당하는 메인 스크립트
 */

/** @type {number|null} 토스트 타이머 ID */
let toastTimer = null;

/**
 * 토스트 알림 메시지를 표시한다.
 * @param {string} message - 표시할 메시지
 * @param {number} [duration=2000] - 표시 시간(ms)
 */
function showToast(message, duration = 2000) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('toast--visible');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('toast--visible');
  }, duration);
}

/**
 * 현재 활성화된 탭 이름
 * @type {string}
 */
let currentTab = 'diary';

/**
 * 탭을 전환한다.
 * @param {string} tabName - 전환할 탭 이름 (diary | moment | idea)
 */
function switchTab(tabName) {
  // 모든 패널 비활성화
  const panels = document.querySelectorAll('.tab-panel');
  panels.forEach((panel) => {
    panel.classList.remove('tab-panel--active');
  });

  // 모든 탭 버튼 비활성화
  const tabItems = document.querySelectorAll('.tab-bar__item');
  tabItems.forEach((item) => {
    item.classList.remove('tab-bar__item--active');
  });

  // 선택한 패널 활성화
  const targetPanel = document.getElementById(`panel-${tabName}`);
  if (targetPanel) {
    targetPanel.classList.add('tab-panel--active');
  }

  // 선택한 탭 버튼 활성화
  const targetTab = document.querySelector(`[data-tab="${tabName}"]`);
  if (targetTab) {
    targetTab.classList.add('tab-bar__item--active');
  }

  currentTab = tabName;

  // 탭 전환 시 데이터 로드
  if (tabName === 'diary') {
    loadDiaryList();
  } else if (tabName === 'moment') {
    loadMomentList();
  } else if (tabName === 'idea') {
    loadIdeaList();
  }
}

/**
 * 이벤트 리스너를 초기화한다.
 */
function initEventListeners() {
  // 탭 바 클릭 이벤트
  const tabItems = document.querySelectorAll('.tab-bar__item');
  tabItems.forEach((item) => {
    item.addEventListener('click', () => {
      const tabName = item.dataset.tab;
      switchTab(tabName);
    });
  });

  // FAB 버튼 클릭 이벤트
  const fabButton = document.getElementById('btn-create');
  if (fabButton) {
    fabButton.addEventListener('click', () => {
      if (currentTab === 'diary') {
        openDiaryForm();
      } else if (currentTab === 'moment') {
        openMomentForm();
      } else if (currentTab === 'idea') {
        openIdeaForm();
      }
    });
  }
}

// DOM 로드 완료 시 초기화
document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  loadDiaryList();
});
