/**
 * 통합 초기화 관리 모듈
 * 모든 모듈의 초기화를 중앙에서 관리하고 순서를 보장합니다.
 */

const AppInitializer = (function() {
  'use strict';

  let isInitialized = false;

  // 공통 유틸리티 함수 사용
  function isInIframe() {
    if (window.Utils && window.Utils.isInIframe) {
      return window.Utils.isInIframe();
    }
    try {
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  }

  /**
   * 모든 모듈 초기화
   */
  function init() {
    if (isInIframe()) {
      return;
    }

    if (isInitialized) {
      return;
    }

    /** Router 첫 iframe용 — 중복 발행 방지 */
    function dispatchAppShellReadyOnce() {
      if (window.__appShellReadyDispatched) {
        return;
      }
      window.__appShellReadyDispatched = true;
      try {
        document.dispatchEvent(new CustomEvent('appShellReady', { bubbles: true }));
      } catch (e) {
        /* ignore */
      }
    }

    // 라이브러리 로드 대기 (PageUtils 사용)
    function waitForLibraries(callback) {
      if (window.PageUtils && window.PageUtils.waitForLibraries) {
        window.PageUtils.waitForLibraries(callback, {
          maxRetries: 100,
          retryDelay: 50,
          forShell: true,
          pageName: 'Shell'
        });
      } else {
        // 폴백: 직접 확인
        if (typeof window.$ !== 'undefined' && 
            typeof window.DevExpress !== 'undefined' && 
            typeof window.bootstrap !== 'undefined') {
          callback();
        } else {
          setTimeout(() => waitForLibraries(callback), 50);
        }
      }
    }

    waitForLibraries(() => {
      try {
        // 1. ThemeManager 초기화
        if (window.ThemeManager && window.ThemeManager.init) {
          window.ThemeManager.init();
        }

        // 2. 탭 바 골격·레이아웃
        if (window.TabManager) {
          if (typeof window.TabManager.createTabsUI === 'function') {
            window.TabManager.createTabsUI();
          }
          if (typeof window.TabManager.syncShellChromeLayout === 'function') {
            window.TabManager.syncShellChromeLayout();
          }
        }

        // 3. SidebarManager 초기화 (Drawer 요소 확인 후 실행)
        function initSidebarWithRetry(retryCount = 0) {
          const drawerElement = document.getElementById('drawer');
          if (!drawerElement && retryCount < 20) {
            setTimeout(() => initSidebarWithRetry(retryCount + 1), 50);
            return;
          }
          
          if (window.SidebarManager && window.SidebarManager.init) {
            window.SidebarManager.init();
          }
          if (window.TabManager && typeof window.TabManager.syncShellChromeLayout === 'function') {
            window.TabManager.syncShellChromeLayout();
            setTimeout(() => window.TabManager.syncShellChromeLayout(), 150);
          }
        }
        initSidebarWithRetry();

        // 3b. Router — TabManager보다 먼저 1회 초기화: appShellReady 를 queueMicrotask로 쏘기 전에 구독이 붙어야 함
        if (window.Router && typeof window.Router.init === 'function') {
          window.Router.init();
        }

        // 4. TabManager 초기화 (끝에서 markAppShellLayoutReady → appShellReady)
        if (window.TabManager && window.TabManager.init) {
          window.TabManager.init();
        }

        isInitialized = true;
      } catch (error) {
        console.error('[AppInitializer] 초기화 중 오류:', error);
      }
      // TabManager.init → initWithHeader 끝에서 markAppShellLayoutReady로 appShellReady 발행(탭/iframe 반영 후).
      // TabManager가 없거나 이상 시에만 상한으로 한 번 발행
      setTimeout(function() {
        dispatchAppShellReadyOnce();
      }, 2000);

      // 첫 index 진입에서 appShell/iframe 로드 레이스로 흰 본문만 남는 경우 보강(다른 메뉴 후엔 navigate로 복구되는 증상)
      /*setTimeout(nudgeShellMainIframe, 450);
      setTimeout(nudgeShellMainIframe, 1200);
      setTimeout(nudgeShellMainIframe, 2600);*/
    });
  }

  /**
   * Bootstrap 모달 자동 초기화
   */
  function initializeBootstrapModals() {
    if (typeof window.bootstrap === 'undefined') {
      return;
    }

    try {
      const modals = document.querySelectorAll('.modal');
      modals.forEach(modal => {
        if (!modal.id) return;

        let modalInstance = window.bootstrap.Modal.getInstance(modal);
        if (!modalInstance) {
          modalInstance = new window.bootstrap.Modal(modal);
        }

        // data-bs-toggle="modal" 버튼에 이벤트 리스너 자동 등록
        const buttons = document.querySelectorAll(`[data-bs-toggle="modal"][data-bs-target="#${modal.id}"], [data-bs-toggle="modal"][href="#${modal.id}"]`);
        buttons.forEach(button => {
          const newButton = button.cloneNode(true);
          button.parentNode.replaceChild(newButton, button);
          
          newButton.addEventListener('click', function(e) {
            e.preventDefault();
            modalInstance.show();
          });
        });
      });
    } catch (error) {
      console.warn('[AppInitializer] Bootstrap 모달 초기화 중 오류:', error);
    }
  }

  // Public API
  return {
    init,
    initializeBootstrapModals,
    isInitialized: function() { return isInitialized; }
  };
})();

// 전역으로 노출
window.AppInitializer = AppInitializer;

function isShellTopWindow() {
  if (window.Utils && window.Utils.isInIframe) {
    return window.Utils.isInIframe();
  }
  try {
    return window.self !== window.top;
  } catch (e) {
    return true;
  }
}

// 자동 초기화 (모든 스크립트 로드 후 실행)
function initializeApp() {
  if (isShellTopWindow()) {
    return;
  }

  // 쉘 필수: Theme + Router + Tab. Sidebar/Header는 const만 export된 과거에 window가 없어 init이 막힌 적 있음 — 여기선 강제하지 않음
  if (typeof window.ThemeManager === 'undefined' ||
      typeof window.Router === 'undefined' ||
      typeof window.TabManager === 'undefined') {
    if (typeof window.__appInitAttempts !== 'number') {
      window.__appInitAttempts = 0;
    }
    window.__appInitAttempts += 1;
    if (window.__appInitAttempts > 200) {
      console.error('[AppInitializer] ThemeManager·Router·TabManager 로딩 대기 상한(10초) — 쉘 초기화를 중단합니다.');
      return;
    }
    setTimeout(initializeApp, 50);
    return;
  }
  window.__appInitAttempts = 0;
  AppInitializer.init();
}

/** appShell/라우터 레이스로 본문 iframe이 비는 경우(첫 방문) 보강 */
function nudgeShellMainIframe() {
  if (isShellTopWindow()) {
    return;
  }
  try {
    const ifr = document.getElementById('main-content-iframe');
    if (!ifr || !window.Router || typeof window.Router.navigate !== 'function') {
      return;
    }
    let needNav = false;
    const srcAttr = ifr.getAttribute('src');
    if (srcAttr === null || String(srcAttr).trim() === '') {
      needNav = true;
    } else {
      try {
        const w = ifr.contentWindow;
        if (w && w.location) {
          const h = w.location.href;
          if (!h || h === 'about:blank') {
            needNav = true;
          }
        } else {
          needNav = true;
        }
      } catch (e) {
        needNav = true;
      }
    }
    if (needNav) {
      window.Router.navigate('main.html', { pushState: false, skipAnimation: true }).catch(function() {
        /* ignore */
      });
    }
    if (window.TabManager && typeof window.TabManager.showTabIframe === 'function') {
      const st = window.TabManager.getDebugState && window.TabManager.getDebugState();
      const tid = (st && st.activeTabId) || 'home';
      try {
        window.TabManager.showTabIframe(tid);
      } catch (e2) {
        /* ignore */
      }
    }
  } catch (e) {
    /* ignore */
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(initializeApp, 100);
  });
} else {
  setTimeout(initializeApp, 100);
}

