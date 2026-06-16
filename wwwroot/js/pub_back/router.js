/**
 * 중앙화된 라우터 시스템
 * 
 * 모든 페이지 네비게이션을 중앙에서 관리하고,
 * 라우트 변경 이벤트를 통해 모듈 간 상태 동기화를 보장합니다.
 * index.html에서도 SPA 모드가 유지됩니다.
 */

const Router = (function() {
  'use strict';

  // 라우터 상태
  let currentRoute = null;
  let routeHistory = [];
  let isNavigating = false;
  let navigationController = null;
  let navigationQueue = []; // 네비게이션 큐 (연속 네비게이션 처리용)
  /** index 쉘 첫 iframe 로드 1회만 (appShellReady 전에 load 완료되면 본문 높이 0·탭 미동기화) */
  let shellInitialLoadExecuted = false;

  /** MVC 서버 경로(/Home/Dashboard 등) — .html 없는 슬래시 경로 */
  function isMvcRoutePath(path) {
    if (!path) return false;
    const stripped = path.split('?')[0].split('#')[0].trim();
    if (!stripped.includes('/')) return false;
    return !/\.html$/i.test(stripped.replace(/\/+$/, ''));
  }

  // URL 정규화 — 퍼블(.html)은 파일명만, 개발(MVC)은 전체 경로 유지
  function normalizeUrl(url) {
    if (!url) return 'main.html';
    let normalized = url.trim().split('?')[0].split('#')[0];

    if (isMvcRoutePath(normalized)) {
      if (!normalized.startsWith('/')) normalized = '/' + normalized;
      normalized = normalized.replace(/\/+$/, '') || '/';
      const lower = normalized.toLowerCase();
      if (lower === '/main/index' || lower === '/home/index') {
        return '/Home/Dashboard';
      }
      return normalized;
    }

    normalized = normalized.replace(/^\/+|\/+$/g, '');
    if (normalized.includes('/')) {
      normalized = normalized.split('/').pop() || normalized;
    }
    if (normalized === 'index.html' || normalized === 'index' || normalized === '/' || normalized === '' || !normalized) {
      normalized = 'main.html';
    }
    return normalized;
  }

  function resolveTabIdFromRoute(route) {
    if (window.TabManager && typeof window.TabManager.resolveTabId === 'function') {
      return window.TabManager.resolveTabId(route);
    }
    const filename = (route || '').split('/').pop() || route;
    return (filename === 'main.html' || filename === 'index.html') ? 'home' : filename.replace('.html', '');
  }

  /** TabManager 단일 진실 공급원 — localStorage 직접 읽기 대신 사용 */
  function isTabsFeatureEnabled() {
    try {
      if (window.TabManager && typeof window.TabManager.isTabsEnabled === 'function') {
        return window.TabManager.isTabsEnabled();
      }
      const te = localStorage.getItem('tabsEnabled');
      return te === null ? true : te === 'true';
    } catch (e) {
      return false;
    }
  }

  function isDefaultHomeTabId(tabId) {
    if (!tabId) return true;
    if (tabId === 'home' || tabId === 'Dashboard') return true;
    if (window.TabManager && typeof window.TabManager.resolveTabId === 'function') {
      const homeId = window.TabManager.resolveTabId('main.html');
      const mvcHomeId = window.TabManager.resolveTabId('/Home/Dashboard');
      return tabId === homeId || tabId === mvcHomeId;
    }
    return tabId === 'home';
  }

  function getShellUrlForRoute(route) {
    // 실제 파일명(index.html)을 쓰면 새로고침 시 정적 서버(Live Server 등)가 HTML을 다시 내려줄 수 있음.
    // '/index'만 쓰면 GET /index 에 해당하는 파일이 없어 404·빈 화면이 난다.
    try {
      const currentDir = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
      const url = new URL(currentDir + 'index.html', window.location.origin);
      return url.pathname;
    } catch (e) {
      return 'index.html';
    }
  }

  function getRequestedRouteFromLocation() {
    try {
      const u = new URL(window.location.href);
      const p = u.searchParams.get('page');
      if (p) return normalizeUrl(p);
    } catch (e) {}
    return null;
  }

  // 현재 페이지 가져오기 (iframe 기반에서는 iframe의 src에서 가져오기)
  function getCurrentPage() {
    // 탭이 활성화되어 있으면 활성 탭의 iframe에서 페이지 확인
    if (window.TabManager && window.TabManager.isTabsEnabled && window.TabManager.isTabsEnabled()) {
      const activeTabId = window.TabManager.getDebugState ? window.TabManager.getDebugState().activeTabId : null;
      if (activeTabId && window.TabManager.getTabIframe) {
        const tabIframe = window.TabManager.getTabIframe(activeTabId);
        if (tabIframe && tabIframe.src) {
          try {
            const url = new URL(tabIframe.src, window.location.origin);
            return normalizeUrl(url.pathname);
          } catch (e) {
            // URL 파싱 실패 시 기본 방식 사용
          }
        }
      }
    }
    
    // 먼저 기본 iframe의 src에서 페이지 확인
    const iframe = document.getElementById('main-content-iframe');
    if (iframe && iframe.src) {
      try {
        const url = new URL(iframe.src, window.location.origin);
        return normalizeUrl(url.pathname);
      } catch (e) {
        // URL 파싱 실패 시 기본 방식 사용
      }
    }
    
    // iframe이 없거나 src가 없으면 URL query(page) 우선 사용
    const requested = getRequestedRouteFromLocation();
    if (requested) return requested;

    // 마지막 fallback: 브라우저 경로 사용
    return normalizeUrl(window.location.pathname);
  }

  // 이벤트 발행
  function dispatchEvent(eventName, detail = {}) {
    const event = new CustomEvent(eventName, {
      detail: {
        ...detail,
        timestamp: Date.now()
      }
    });
    document.dispatchEvent(event);
  }

  // iframe 기반 페이지 로드 (iframe SPA 모드)
  function loadPageInIframe(url, options = {}) {
    return new Promise((resolve, reject) => {
      const { pushState = true, skipAnimation = false, tabId = null } = options;
      
      // 탭이 활성화되어 있고 tabId가 제공되면 해당 탭의 iframe 사용
      let iframe = null;
      if (window.TabManager && window.TabManager.isTabsEnabled && window.TabManager.isTabsEnabled() && tabId) {
        if (window.TabManager.getTabIframe) {
          iframe = window.TabManager.getTabIframe(tabId);
          // iframe이 없으면 생성
          if (!iframe && window.TabManager.createTabIframe) {
            iframe = window.TabManager.createTabIframe(tabId, url);
          }
        }
      }
      
      // 탭 iframe이 없으면 기본 iframe 사용
      if (!iframe) {
        iframe = document.getElementById('main-content-iframe');
      }
      
      if (!iframe) {
        reject(new Error('iframe 요소를 찾을 수 없습니다.'));
        return;
      }

      // 이미 로드된 탭 iframe이면 src를 변경하지 않고 즉시 resolve
      if (tabId && window.TabManager && window.TabManager.isTabIframeLoaded) {
        if (window.TabManager.isTabIframeLoaded(tabId)) {
          // 이미 로드된 탭이면 페이지를 다시 로드하지 않음
          document.body.style.cursor = '';
          resolve({ aborted: false });
          return;
        }
      }

      // URL 정규화 및 전체 경로 생성
      let fullUrl = url;
      if (!url.startsWith('http') && !url.startsWith('//')) {
        if (url.startsWith('/')) {
          fullUrl = url;
        } else {
          const currentDir = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
          fullUrl = currentDir + url;
        }
      }
      
      // 이미 로드된 iframe인지 확인 (기본 iframe의 경우 — home/Dashboard)
      if (isDefaultHomeTabId(tabId)) {
        const defaultIframe = document.getElementById('main-content-iframe');
        if (defaultIframe && defaultIframe.src) {
          try {
            const currentSrc = new URL(defaultIframe.src, window.location.origin);
            const targetSrc = new URL(fullUrl, window.location.origin);
            if (currentSrc.pathname === targetSrc.pathname) {
              // 같은 페이지면 다시 로드하지 않음
              document.body.style.cursor = '';
              resolve({ aborted: false });
              return;
            }
          } catch (e) {
            // URL 비교 실패 시 계속 진행
          }
        }
      }

      // iframe 로딩 시작
      if (document.readyState === 'complete') {
        document.body.style.cursor = 'wait';
      }

      // iframe 로드 이벤트 리스너
      const handleLoad = () => {
        document.body.style.cursor = '';
        
        // iframe 내부 문서의 title 가져오기
        try {
          const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
          const iframeTitle = iframeDoc.querySelector('title');
          if (iframeTitle) {
            document.title = iframeTitle.textContent;
          }
          
          // iframe 로드 시 부모 창의 테마를 iframe 내부에 즉시 적용 (깜빡임 방지)
          if (window.ThemeManager && window.ThemeManager.applyThemeToIframeContent) {
            const currentTheme = window.ThemeManager.getTheme();
            if (currentTheme) {
              // 즉시 적용
              window.ThemeManager.applyThemeToIframeContent(iframe, currentTheme);
              // 페이지 로드 완료 후 한 번 더 확인
              setTimeout(() => {
                window.ThemeManager.applyThemeToIframeContent(iframe, currentTheme);
              }, 200);
            }
          }

        } catch (e) {
          // Cross-origin 제한으로 접근 불가능한 경우 무시
        }

        // History API 업데이트
        if (pushState) {
          window.history.pushState({ url }, '', getShellUrlForRoute(url));
        }

        // 탭 관리 - 페이지 이동 시 탭 상태 복원 보장
        if (window.TabManager) {
          if (isTabsFeatureEnabled()) {
            if (window.TabManager.ensureTabsBarVisible) {
              window.TabManager.ensureTabsBarVisible();
            }
          }
          
          // 탭이 활성화되어 있으면 탭 추가 및 표시
          if (isTabsFeatureEnabled()) {
            if (window.TabManager.handlePageNavigation) {
              window.TabManager.handlePageNavigation(url);
            }
            if (window.TabManager?.ensureTabsBarVisible) {
              window.TabManager.ensureTabsBarVisible();
            }
            
            // 활성 탭의 iframe 표시 (페이지 로드 후 iframe이 보이도록 보장)
            // tabId가 있으면 해당 탭, 없으면 현재 활성 탭; TabManager.init 전에는 activeTabId가 null일 수 있어 home으로 폴백
            const resolvedTabId = tabId
              || (window.TabManager.getDebugState && window.TabManager.getDebugState().activeTabId)
              || 'home';
            if (window.TabManager.showTabIframe) {
              window.TabManager.showTabIframe(resolvedTabId);
            }
            setTimeout(() => {
              if (window.TabManager.showTabIframe) {
                window.TabManager.showTabIframe(resolvedTabId);
              }
            }, 50);
            setTimeout(() => {
              if (window.TabManager.showTabIframe) {
                window.TabManager.showTabIframe(resolvedTabId);
              } else if (window.TabManager.setActiveTab) {
                window.TabManager.setActiveTab(resolvedTabId, { skipPageLoad: true });
              }
            }, 100);
          }
          if (window.TabManager?.saveTabsToDOM) {
            window.TabManager.saveTabsToDOM();
          }
        }

        // 이벤트 리스너 제거
        iframe.removeEventListener('load', handleLoad);
        
        // Promise 해결
        resolve({ success: true, url });
      };

      // 에러 핸들러
      const handleError = () => {
        document.body.style.cursor = '';
        iframe.removeEventListener('load', handleLoad);
        iframe.removeEventListener('error', handleError);
        reject(new Error(`페이지를 불러올 수 없습니다: ${url}`));
      };

      // 이벤트 리스너 등록
      iframe.addEventListener('load', handleLoad, { once: true });
      iframe.addEventListener('error', handleError, { once: true });

      // iframe src 변경 전에 테마를 미리 적용할 수 있도록 준비
      // (iframe이 로드되기 전에 테마 정보를 전달)
      if (window.ThemeManager && window.ThemeManager.applyThemeToIframeContent) {
        const currentTheme = window.ThemeManager.getTheme();
        if (currentTheme) {
          // iframe 로드 이벤트에서 테마 적용 (더 확실한 방법)
          const applyThemeOnLoad = function() {
            try {
              // 여러 번 시도하여 확실히 적용
              const tryApplyTheme = (retryCount = 0) => {
                try {
                  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
                  if (iframeDoc && iframeDoc.documentElement) {
                    // ThemeManager의 applyThemeToIframeContent 사용
                    window.ThemeManager.applyThemeToIframeContent(iframe, currentTheme);
                    
                    // iframe 내부의 ThemeManager가 있으면 그것도 강제로 업데이트
                    if (iframe.contentWindow && iframe.contentWindow.ThemeManager) {
                      try {
                        iframe.contentWindow.ThemeManager.setTheme(currentTheme);
                      } catch (e) {
                        // 무시
                      }
                    }
                    
                    // 추가로 localStorage도 동기화 (iframe 내부 페이지가 localStorage를 읽을 경우 대비)
                    try {
                      if (iframe.contentWindow && iframe.contentWindow.localStorage) {
                        iframe.contentWindow.localStorage.setItem('theme', currentTheme);
                      }
                    } catch (e) {
                      // Cross-origin 제한으로 접근 불가능한 경우 무시
                    }
                  } else if (retryCount < 10) {
                    // 아직 로드되지 않았으면 재시도
                    setTimeout(() => tryApplyTheme(retryCount + 1), 50);
                  }
                } catch (e) {
                  // Cross-origin 제한으로 접근 불가능한 경우 재시도
                  if (retryCount < 10) {
                    setTimeout(() => tryApplyTheme(retryCount + 1), 50);
                  }
                }
              };
              
              // 즉시 시도
              tryApplyTheme();
              
              // 페이지 로드 완료 후 한 번 더 확인
              setTimeout(() => tryApplyTheme(), 200);
            } catch (e) {
              // 오류 무시
            }
          };
          
          // iframe 로드 이벤트에 테마 적용 함수 등록
          iframe.addEventListener('load', applyThemeOnLoad, { once: false });
          
          // MutationObserver도 함께 사용 (더 빠른 적용을 위해)
          try {
            const observer = new MutationObserver(function(mutations) {
              try {
                const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
                if (iframeDoc && iframeDoc.documentElement) {
                  window.ThemeManager.applyThemeToIframeContent(iframe, currentTheme);
                  observer.disconnect();
                }
              } catch (e) {
                // Cross-origin 제한으로 접근 불가능한 경우 observer 해제
                observer.disconnect();
              }
            });
            
            // iframe의 documentElement가 나타날 때까지 관찰
            observer.observe(document.body, {
              childList: true,
              subtree: true
            });
            
            // 타임아웃으로 observer 해제 (안전장치)
            setTimeout(() => {
              observer.disconnect();
            }, 2000);
          } catch (e) {
            // MutationObserver 실패 시 무시
          }
        }
      }
      
      // iframe src 변경 (페이지 로드 시작)
      iframe.src = fullUrl;
    });
  }

  // 스크롤 초기화 (iframe 기반에서는 iframe 내부 스크롤 초기화)
  function scrollToTop() {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const iframe = document.getElementById('main-content-iframe');
    if (iframe) {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        if (iframeDoc) {
          iframeDoc.documentElement.scrollTop = 0;
          iframeDoc.body.scrollTop = 0;
        }
      } catch (e) {
        // Cross-origin 제한으로 접근 불가능한 경우 무시
      }
    }
  }

  // 현재 페이지 재로드 (DevExtreme 재초기화)
  async function reloadCurrentPage() {
    const currentUrl = currentRoute || getCurrentPage();
    await navigate(currentUrl, { forceReload: true, skipAnimation: true });
  }

  // 페이지 로드 (통합) - iframe 기반 SPA 모드
  async function loadPage(url, options = {}) {
    const {
      pushState = true,
      skipAnimation = false,
      forceReload = false,
      tabId = null
    } = options;

    try {
      // 탭이 활성화되어 있으면 탭 ID 결정
      let targetTabId = tabId;
      if (!targetTabId && window.TabManager && window.TabManager.isTabsEnabled && window.TabManager.isTabsEnabled()) {
        // 현재 활성 탭 ID 가져오기
        const debugState = window.TabManager.getDebugState ? window.TabManager.getDebugState() : null;
        if (debugState && debugState.activeTabId) {
          targetTabId = debugState.activeTabId;
        }
      }
      
      // iframe 기반 페이지 로드
      const result = await loadPageInIframe(url, {
        pushState,
        skipAnimation,
        tabId: targetTabId
      });

      // Bootstrap 모달 초기화 (iframe 내부 페이지 로드 후)
      setTimeout(() => {
        if (window.AppInitializer && window.AppInitializer.initializeBootstrapModals) {
          window.AppInitializer.initializeBootstrapModals();
        }
      }, 500);

      return result;
    } catch (error) {
      console.error('[Router] 페이지 로드 오류:', error);
      throw error;
    }
  }

  // 네비게이션 큐 처리 함수
  async function processNavigationQueue() {
    // 이미 네비게이션 중이면 대기
    if (isNavigating) {
      return;
    }

    // 큐가 비어있으면 종료
    if (navigationQueue.length === 0) {
      return;
    }

    const nextNav = navigationQueue.shift();
    if (!nextNav) {
      // 다음 항목 처리
      if (navigationQueue.length > 0) {
        setTimeout(() => processNavigationQueue(), 10);
      }
      return;
    }

    isNavigating = true;
    try {
      await performNavigation(nextNav.url, nextNav.options);
      await new Promise(resolve => setTimeout(resolve, 50));
      if (typeof nextNav.resolve === 'function') {
        nextNav.resolve();
      }
    } catch (error) {
      console.error('[Router] 네비게이션 큐 처리 중 오류:', error);
      if (typeof nextNav.reject === 'function') {
        nextNav.reject(error);
      }
    } finally {
      isNavigating = false;
      // 큐에 남은 네비게이션이 있으면 다음 처리
      if (navigationQueue.length > 0) {
        // 약간의 지연을 두어 각 네비게이션이 완전히 처리되도록 보장
        // routeChangeStart 이벤트가 각 네비게이션마다 발행되도록 충분한 시간 확보
        // 탭 추가 로직이 완전히 처리될 때까지 기다림
        setTimeout(() => processNavigationQueue(), 150);
      }
    }
  }

  // 실제 네비게이션 수행 함수
  async function performNavigation(url, options = {}) {
    const {
      pushState = true,
      skipAnimation = false,
      forceReload = false,
      tabId: providedTabId = null
    } = options;

    const normalizedUrl = normalizeUrl(url);
    const previousRoute = currentRoute;

    // 같은 페이지로의 네비게이션은 navigate 함수에서 이미 체크하므로 여기서는 제거
    // (연속 네비게이션 시 각각의 routeChangeStart 이벤트가 발생하도록 보장)

    // 탭 ID 결정 (탭이 활성화되어 있으면)
    // 탭 기능 자동 활성화는 routeChangeStart 이벤트에서 처리하도록 변경
    // (탭 추가 로직과 함께 처리하여 일관성 보장)
    let tabId = providedTabId;
    const tabsEnabled = isTabsFeatureEnabled();
    
    if (!tabId && tabsEnabled) {
      tabId = resolveTabIdFromRoute(normalizedUrl);
    }

    let shouldSkipPageLoad = false;
    if (tabsEnabled && tabId && window.TabManager) {
      try {
        const debugState = window.TabManager.getDebugState ? window.TabManager.getDebugState() : null;
        const existingTab = debugState?.tabs?.find(t => t.id === tabId);
        if (existingTab && window.TabManager.isTabIframeLoaded && window.TabManager.isTabIframeLoaded(tabId)) {
          shouldSkipPageLoad = true;
        }
      } catch (e) {
        console.warn('[Router] 탭 상태 확인 중 오류:', e);
      }
    }

    document.body.style.cursor = 'wait';

    try {
      // 탭이 이미 로드되어 있으면 routeChangeStart 이벤트만 발행하고 페이지 로드 스킵
      if (shouldSkipPageLoad && tabId && window.TabManager) {
        // routeChangeStart 이벤트 발행 (탭 활성화를 위해 필요)
        dispatchEvent('routeChangeStart', {
          from: previousRoute,
          to: normalizedUrl
        });
        
        // 탭이 이미 로드되어 있으면 탭만 활성화하고 페이지 로드 스킵
        if (window.TabManager.setActiveTab) {
          window.TabManager.setActiveTab(tabId, { skipPageLoad: true });
        }
        if (window.TabManager.showTabIframe) {
          window.TabManager.showTabIframe(tabId);
        }
        
        // 라우트 변경 완료 이벤트만 발행 (페이지 로드 없이)
        currentRoute = normalizedUrl;
        routeHistory.push(normalizedUrl);
        if (routeHistory.length > 50) {
          routeHistory.shift();
        }
        
        dispatchEvent('routeChangeComplete', {
          route: normalizedUrl,
          previousRoute
        });
        
        document.body.style.cursor = '';
        navigationController = null;
        return;
      }

      // 1. 라우트 변경 시작 이벤트 (탭이 없거나 로드되지 않은 경우)
      dispatchEvent('routeChangeStart', {
        from: previousRoute,
        to: normalizedUrl
      });

      // routeChangeStart 이벤트에서 탭이 추가/활성화되므로, 약간의 지연 후 탭 ID 재확인
      if (tabsEnabled) {
        // routeChangeStart에서 탭이 추가/활성화되므로, 약간의 지연 후 활성 탭 ID 가져오기
        setTimeout(() => {
          const debugState = window.TabManager.getDebugState ? window.TabManager.getDebugState() : null;
          if (debugState && debugState.activeTabId) {
            tabId = debugState.activeTabId;
            // 탭이 추가되었으면 즉시 iframe 표시
            if (window.TabManager && window.TabManager.showTabIframe) {
              window.TabManager.showTabIframe(tabId);
            }
          }
        }, 10);
      }
      
      // 2. 페이지 로드 (탭이 없거나 로드되지 않은 경우에만)
      const result = await loadPage(normalizedUrl, {
        pushState,
        skipAnimation,
        tabId: tabId
      });

      if (result.aborted) {
        return;
      }

      // 3. 라우트 변경 완료
      currentRoute = normalizedUrl;
      routeHistory.push(normalizedUrl);
      if (routeHistory.length > 50) {
        routeHistory.shift();
      }

      dispatchEvent('routeChangeComplete', {
        route: normalizedUrl,
        previousRoute
      });

      setTimeout(() => {
        if (window.AppInitializer && window.AppInitializer.initializeBootstrapModals) {
          window.AppInitializer.initializeBootstrapModals();
        }
      }, 500);

    } catch (error) {
      console.error('[Router] 네비게이션 오류:', error);
      
      // 라우트 변경 실패 이벤트
      dispatchEvent('routeChangeError', {
        route: normalizedUrl,
        error: error.message
      });

      if (error.message.includes('Failed to fetch') || 
          error.message.includes('NetworkError')) {
        const iframe = document.getElementById('main-content-iframe');
        if (iframe) {
          let fullUrl = normalizedUrl;
          if (!normalizedUrl.startsWith('http') && !normalizedUrl.startsWith('//')) {
            if (normalizedUrl.startsWith('/')) {
              fullUrl = normalizedUrl;
            } else {
              const currentDir = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
              fullUrl = currentDir + normalizedUrl;
            }
          }
          iframe.src = fullUrl;
        }
      } else {
        throw error;
      }
    } finally {
      document.body.style.cursor = '';
      navigationController = null;
    }
  }

  // 네비게이션 함수 (큐 방식으로 변경)
  async function navigate(url, options = {}) {
    const normalizedUrl = normalizeUrl(url);

    if (!options.forceReload && currentRoute === normalizedUrl) {
      navigationQueue = navigationQueue.filter(nav => {
        const navUrl = normalizeUrl(nav.url);
        return navUrl !== normalizedUrl || nav.options.forceReload;
      });
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      navigationQueue.push({ url, options, resolve, reject });
      if (!isNavigating) {
        processNavigationQueue().catch(reject);
      }
    });
  }

  // 브라우저 뒤로가기/앞으로가기 처리
  function handlePopState(event) {
    // state에서 URL을 가져오되, 없으면 현재 라우트 유지 (URL 파라미터는 사용하지 않음)
    const urlFromState = event.state?.url;
    const target = urlFromState ? normalizeUrl(urlFromState) : (currentRoute || 'main.html');
    navigate(target, {
      pushState: false,
      skipAnimation: true
    });
  }

  // 전역 클릭 이벤트 핸들러 (모든 링크를 SPA 모드로 처리)
  let globalClickHandlerRegistered = false;
  
  function handleGlobalClick(e) {
    // 사이드바 메뉴 링크는 SidebarManager가 처리
    if (e.target.closest('.sidebar-menu-link') || e.target.closest('.sidebar-menu')) {
      return;
    }

    // 링크 찾기
    const link = e.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href) return;

    // SPA에서 제외할 링크 체크
    if (
      link.hasAttribute('data-spa-exclude') ||
      (link.hasAttribute('target') && link.getAttribute('target') !== '_self') ||
      link.hasAttribute('download') ||
      /^(https?:|mailto:|tel:|javascript:)/.test(href) ||
      (href.startsWith('#') && !href.startsWith('#!'))
    ) {
      return;
    }

    // 같은 페이지 앵커 링크는 기본 동작 유지
    if (href.startsWith('#')) {
      return;
    }

    // HTML 파일이 아니고 상대 경로도 아닌 경우 기본 동작 유지
    // index.html도 SPA로 처리해야 하므로 포함
    const isHtmlFile = href.endsWith('.html') || href === 'index.html' || href === 'index' || href.includes('/');
    const isRelativePath = !href.startsWith('http') && !href.startsWith('//') && !href.startsWith('mailto:') && !href.startsWith('tel:');
    
    // index.html이나 빈 경로도 SPA로 처리
    const isIndexPage = href === 'index.html' || href === 'index' || href === '/' || href === '';
    
    if (!isHtmlFile && !isRelativePath && !isIndexPage) {
      return;
    }

    // URL 정규화
    let targetUrl = href;
    if (href.startsWith('/')) {
      targetUrl = href.substring(1);
    }
    
    // index.html이나 빈 경로를 main.html로 정규화 (SPA 모드 유지)
    if (targetUrl === 'index.html' || targetUrl === 'index' || targetUrl === '' || !targetUrl) {
      targetUrl = 'main.html';
    }

    // 현재 URL과 비교
    const currentUrl = getCurrentPage();
    const normalizedTarget = normalizeUrl(targetUrl);

    // 같은 페이지인 경우에도 SPA 모드 유지 (페이지 새로고침 방지)
    if (normalizedTarget === currentUrl) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }

    // SPA 모드로 네비게이션
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    // Router를 통한 네비게이션
    navigate(normalizedTarget, {
      pushState: true,
      skipAnimation: false
    });
  }

  // 전역 form 제출 이벤트 핸들러
  let globalSubmitHandlerRegistered = false;
  
  function handleGlobalSubmit(e) {
    const form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    
    // data-spa-exclude 속성이 있으면 기본 동작 유지
    if (form.hasAttribute('data-spa-exclude')) {
      return;
    }
    
    const action = form.getAttribute('action');
    if (!action) return;
    
    // 외부 URL이면 기본 동작 유지
    if (/^(https?:|mailto:|tel:)/.test(action)) {
      return;
    }
    
    // HTML 파일로의 제출은 SPA 모드로 처리
    if (action.endsWith('.html') || action === 'index.html' || action.includes('/')) {
      e.preventDefault();
      e.stopPropagation();
      
      let targetUrl = action;
      if (action.startsWith('/')) {
        targetUrl = action.substring(1);
      }
      const normalizedTarget = normalizeUrl(targetUrl);
      navigate(normalizedTarget, {
        pushState: true,
        skipAnimation: false
      });
    }
  }

  // 초기화
  function init() {
    if (window.__routerCoreInitialized) {
      return;
    }
    window.__routerCoreInitialized = true;

    // 현재 라우트 설정
    currentRoute = getCurrentPage();

    // 브라우저 뒤로가기/앞으로가기 이벤트
    window.addEventListener('popstate', handlePopState);

    // 전역 클릭 이벤트 리스너 등록 (모든 링크를 SPA 모드로 처리)
    if (!globalClickHandlerRegistered) {
      document.addEventListener('click', handleGlobalClick, true);
      globalClickHandlerRegistered = true;
    }
    
    // 전역 form 제출 이벤트 리스너 등록 (SPA 모드 유지)
    if (!globalSubmitHandlerRegistered) {
      document.addEventListener('submit', handleGlobalSubmit, true);
      globalSubmitHandlerRegistered = true;
    }

    // 페이지 리프레시 시 SPA 모드 유지: 초기 페이지 로드
    const iframe = document.getElementById('main-content-iframe');
    let isInitialLoad = false;
    let normalizedBrowserPage = null;
    
    if (iframe) {
      // URL은 항상 index로 고정, 내부 상태는 iframe src에서 가져오거나 기본값 사용
      const requested = getRequestedRouteFromLocation();
      const browserPath = window.location.pathname;
      const browserPage = browserPath.split('/').pop() || '';
      normalizedBrowserPage = requested || normalizeUrl(browserPage || 'main.html');

      // URL을 항상 index로 고정 (파라미터 없음)
      window.history.replaceState({ url: normalizedBrowserPage }, '', getShellUrlForRoute(normalizedBrowserPage));

      const iframeSrc = iframe.src || '';
      isInitialLoad = !iframeSrc || iframeSrc === 'about:blank' || iframeSrc === '';
      
      const iframePage = iframeSrc ? (iframeSrc.split('/').pop() || '') : '';
      const normalizedIframePage = iframePage ? normalizeUrl(iframePage) : '';
      
      if (!iframeSrc || iframeSrc === 'about:blank' || iframeSrc === '' || 
          normalizedIframePage !== normalizedBrowserPage) {
        function runShellInitialContentLoad() {
          if (shellInitialLoadExecuted) {
            return;
          }
          shellInitialLoadExecuted = true;
          // 초기 페이지 로드 시 routeChangeStart 이벤트 발행 (탭 추가를 위해)
          dispatchEvent('routeChangeStart', {
            from: null,
            to: normalizedBrowserPage
          });
          
          loadPageInIframe(normalizedBrowserPage, {
            pushState: false,
            skipAnimation: true
          }).then(() => {
            currentRoute = normalizedBrowserPage;
            routeHistory.push(normalizedBrowserPage);
            
            dispatchEvent('routeChangeComplete', {
              route: normalizedBrowserPage,
              previousRoute: null
            });
            
            let retryCount = 0;
            const maxRetries = 20;
            function ensureMenuActiveState() {
              if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                if (window.SidebarManager.hasRenderedMenu && window.SidebarManager.hasRenderedMenu()) {
                  window.SidebarManager.updateMenuActiveState(normalizedBrowserPage);
                } else if (retryCount < maxRetries) {
                  retryCount++;
                  setTimeout(ensureMenuActiveState, 100);
                } else {
                  window.SidebarManager.updateMenuActiveState(normalizedBrowserPage);
                }
              } else if (retryCount < maxRetries) {
                retryCount++;
                setTimeout(ensureMenuActiveState, 100);
              }
            }
            setTimeout(ensureMenuActiveState, 200);
            // 드로어/탭 레이아웃이 한 프레임 뒤에야 잡히는 경우 본문 iframe 다시 표시
            try {
              if (window.TabManager && window.TabManager.showTabIframe) {
                const st = window.TabManager.getDebugState && window.TabManager.getDebugState();
                const tid = (st && st.activeTabId) || 'home';
                requestAnimationFrame(function() {
                  try {
                    window.TabManager.showTabIframe(tid);
                    setTimeout(function() {
                      try {
                        window.TabManager.showTabIframe(tid);
                      } catch (e) {
                        /* ignore */
                      }
                    }, 50);
                  } catch (e) {
                    /* ignore */
                  }
                });
              }
            } catch (e) {
              /* ignore */
            }
          }).catch(err => {
            console.error('[Router] 초기 페이지 로드 실패:', err);
          });
        }
        function registerShellReadyListener() {
          if (shellInitialLoadExecuted) {
            return;
          }
          // TabManager가 appShellReady를 보내기 전 AppInitializer.isInitialized()만 true일 수 있음(레이스) —
          // isInitialized로 즉시 로드하지 않는다. 이미 쉘 준비 끝난 뒤 Router.init이 늦게 돌면 플래그로 보정
          if (window.__appShellReadyDispatched) {
            queueMicrotask(function() {
              runShellInitialContentLoad();
            });
          } else {
            document.addEventListener('appShellReady', runShellInitialContentLoad, { once: true });
          }
          // TabManager appShell 380ms·헤더 재시도·waitForLibrary 지연을 흡수(600ms는 쉘보다 먼저 쏴져 빈 본문이 남기 쉬움)
          setTimeout(function shellInitialLoadFallback() {
            if (shellInitialLoadExecuted) {
              return;
            }
            console.warn('[Router] appShellReady 지연 — 폴백으로 초기 콘텐츠 로드');
            runShellInitialContentLoad();
          }, 1500);
        }
        registerShellReadyListener();
      } else {
        currentRoute = normalizedBrowserPage;
        
        if (isInitialLoad) {
          setTimeout(() => {
            // 초기 페이지 로드 시 routeChangeStart 이벤트 발행 (탭 추가를 위해)
            dispatchEvent('routeChangeStart', {
              from: null,
              to: normalizedBrowserPage
            });
            
            dispatchEvent('routeChangeComplete', {
              route: normalizedBrowserPage,
              previousRoute: null
            });
            
            let retryCount = 0;
            const maxRetries = 20;
            function ensureMenuActiveState() {
              if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                if (window.SidebarManager.hasRenderedMenu && window.SidebarManager.hasRenderedMenu()) {
                  window.SidebarManager.updateMenuActiveState(normalizedBrowserPage);
                } else if (retryCount < maxRetries) {
                  retryCount++;
                  setTimeout(ensureMenuActiveState, 100);
                } else {
                  window.SidebarManager.updateMenuActiveState(normalizedBrowserPage);
                }
              } else if (retryCount < maxRetries) {
                retryCount++;
                setTimeout(ensureMenuActiveState, 100);
              }
            }
            setTimeout(ensureMenuActiveState, 200);
          }, 100);
        }
      }
    }

    // 초기화 완료 이벤트
    dispatchEvent('routerInitialized', {
      currentRoute
    });
    
    // 초기 로드 시 탭이 표시되도록 보장
    if (isInitialLoad && normalizedBrowserPage) {
      setTimeout(() => {
        // TabManager가 아직 초기화되지 않았을 수 있으므로 재시도
        function ensureTabsOnInitialLoad(retryCount = 0) {
          if (window.TabManager) {
            // TabManager의 init 함수에서 상태를 복원하므로 여기서는 확인만 수행
            if (window.TabManager.isTabsEnabled && window.TabManager.isTabsEnabled()) {
              // 탭이 활성화되어 있으면 탭 컨테이너를 보이도록 보장
              if (window.TabManager.ensureTabsBarVisible) {
                window.TabManager.ensureTabsBarVisible();
              }
              // 초기 페이지에 대한 탭이 없으면 추가
              const currentPage = normalizedBrowserPage;
              if (currentPage && window.TabManager.handlePageNavigation) {
                window.TabManager.handlePageNavigation(currentPage);
              }
            } else {
              try {
                if (isTabsFeatureEnabled()) {
                  if (window.TabManager.toggleTabs && !window.TabManager.isTabsEnabled()) {
                    window.TabManager.toggleTabs();
                  }
                  if (window.TabManager.ensureTabsBarVisible) {
                    window.TabManager.ensureTabsBarVisible();
                  }
                  const currentPage = normalizedBrowserPage;
                  if (currentPage && window.TabManager.handlePageNavigation) {
                    window.TabManager.handlePageNavigation(currentPage);
                  }
                }
              } catch {}
            }
          } else if (retryCount < 20) {
            // TabManager가 아직 로드되지 않았으면 재시도
            setTimeout(() => ensureTabsOnInitialLoad(retryCount + 1), 100);
          }
        }
        ensureTabsOnInitialLoad();
      }, 200);
    }
    
    if (isInitialLoad && normalizedBrowserPage === 'main.html') {
      setTimeout(() => {
        if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
          let retryCount = 0;
          const maxRetries = 30;
          function ensureInitialMenuState() {
            if (window.SidebarManager.hasRenderedMenu && window.SidebarManager.hasRenderedMenu()) {
              window.SidebarManager.updateMenuActiveState('main.html');
            } else if (retryCount < maxRetries) {
              retryCount++;
              setTimeout(ensureInitialMenuState, 100);
            } else {
              if (window.SidebarManager.updateMenuActiveState) {
                window.SidebarManager.updateMenuActiveState('main.html');
              }
            }
          }
          ensureInitialMenuState();
        }
      }, 300);
    }
  }

  // Public API
  return {
    init,
    navigate,
    getCurrentRoute: () => currentRoute,
    setCurrentRoute: (route) => { currentRoute = route; }, // 탭 전환 시 currentRoute 업데이트용
    getRouteHistory: () => [...routeHistory],
    isNavigating: () => isNavigating,
    reload: reloadCurrentPage,
    normalizeUrl,
    getCurrentPage,
    getRequestedRouteFromLocation,
    getShellUrlForRoute
  };
})();

// 전역으로 노출
window.Router = Router;

// 즉시 전역 클릭 핸들러 등록 (Router 초기화 전에도 링크 클릭 방지)
// Router가 로드되는 즉시 모든 링크를 가로채서 SPA 모드 유지
(function setupEarlySPAProtection() {
  let earlyHandlerRegistered = false;
  
  function handleEarlyClick(e) {
    // Router가 이미 초기화되었으면 Router의 핸들러가 처리 (중복 방지)
    if (window.Router && typeof window.Router.navigate === 'function') {
      return;
    }

    const link = e.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href) return;

    // 사이드바 메뉴 링크는 SidebarManager가 처리
    if (e.target.closest('.sidebar-menu-link') || e.target.closest('.sidebar-menu')) {
      return;
    }

    // SPA에서 제외할 링크는 기본 동작 유지
    if (
      link.hasAttribute('data-spa-exclude') ||
      (link.hasAttribute('target') && link.getAttribute('target') !== '_self') ||
      link.hasAttribute('download') ||
      /^(https?:|mailto:|tel:|javascript:)/.test(href) ||
      href.startsWith('#')
    ) {
      return;
    }

    // HTML 파일이 아니고 상대 경로도 아닌 경우 기본 동작 유지
    // index.html도 SPA로 처리해야 하므로 포함
    const isHtmlFile = href.endsWith('.html') || href === 'index.html' || href === 'index' || href.includes('/');
    const isRelativePath = !href.startsWith('http') && !href.startsWith('//') && !href.startsWith('mailto:') && !href.startsWith('tel:');
    
    // index.html이나 빈 경로도 SPA로 처리
    const isIndexPage = href === 'index.html' || href === 'index' || href === '/' || href === '';
    
    if (!isHtmlFile && !isRelativePath && !isIndexPage) {
      return;
    }

    // Router가 아직 초기화되지 않았으면 잠시 대기 후 Router 사용
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    let retries = 0;
    const maxRetries = 40; // 최대 2초 대기 (40 * 50ms)
    function waitForRouter() {
      if (window.Router && typeof window.Router.navigate === 'function') {
        let targetUrl = href;
        if (href.startsWith('/')) {
          targetUrl = href.substring(1);
        }
        // index.html이나 빈 경로를 main.html로 정규화 (SPA 모드 유지)
        if (targetUrl === 'index.html' || targetUrl === 'index' || targetUrl === '' || !targetUrl) {
          targetUrl = 'main.html';
        }
        const normalizedTarget = window.Router.normalizeUrl ? window.Router.normalizeUrl(targetUrl) : targetUrl;
        window.Router.navigate(normalizedTarget, {
          pushState: true,
          skipAnimation: false
        });
      } else if (retries < maxRetries) {
        retries++;
        setTimeout(waitForRouter, 50);
      } else {
        // Router를 찾을 수 없으면 경고만 출력하고 기본 동작은 막음 (SPA 유지)
        console.warn('[Router] Router 초기화 대기 중 타임아웃. 링크 클릭이 무시되었습니다.');
      }
    }
    waitForRouter();
  }

  if (!earlyHandlerRegistered) {
    document.addEventListener('click', handleEarlyClick, true);
    earlyHandlerRegistered = true;
  }
})();

// iframe 내부 링크 클릭 가로채기 (SPA 모드 유지)
(function setupIframeSPAProtection() {
  function setupIframeClickHandler(iframe) {
    if (!iframe) return;
    
    function attachIframeHandlers() {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!iframeDoc) return;
        
        if (iframeDoc.dataset.spaHandlerAdded === 'true') return;
        
        // iframe 내부의 모든 링크 클릭 가로채기
        iframeDoc.addEventListener('click', function(e) {
          const link = e.target.closest('a[href]');
          if (!link) return;
          
          const href = link.getAttribute('href');
          if (!href) return;
          
          if (
            link.hasAttribute('data-spa-exclude') ||
            (link.hasAttribute('target') && link.getAttribute('target') !== '_self') ||
            link.hasAttribute('download') ||
            /^(https?:|mailto:|tel:|javascript:)/.test(href) ||
            (href.startsWith('#') && !href.startsWith('#!'))
          ) {
            return;
          }
          
          if (href.startsWith('#')) {
            return;
          }
          
          const isHtmlFile = href.endsWith('.html') || href === 'index.html' || href === 'index' || href.includes('/');
          const isRelativePath = !href.startsWith('http') && !href.startsWith('//') && !href.startsWith('mailto:') && !href.startsWith('tel:');
          
          // index.html이나 빈 경로도 SPA로 처리
          const isIndexPage = href === 'index.html' || href === 'index' || href === '/' || href === '';
          
          if (!isHtmlFile && !isRelativePath && !isIndexPage) {
            return;
          }
          
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          
          let targetUrl = href;
          if (href.startsWith('/')) {
            targetUrl = href.substring(1);
          }
          
          // index.html이나 빈 경로를 main.html로 정규화 (SPA 모드 유지)
          if (targetUrl === 'index.html' || targetUrl === 'index' || targetUrl === '' || !targetUrl) {
            targetUrl = 'main.html';
          }
          
          if (window.Router && window.Router.navigate) {
            const normalizedTarget = window.Router.normalizeUrl ? window.Router.normalizeUrl(targetUrl) : targetUrl;
            window.Router.navigate(normalizedTarget, {
              pushState: true,
              skipAnimation: false
            });
          }
        }, true);
        
        // iframe 내부의 form 제출 가로채기
        iframeDoc.addEventListener('submit', function(e) {
          const form = e.target;
          if (!form || form.tagName !== 'FORM') return;
          
          if (form.hasAttribute('data-spa-exclude')) {
            return;
          }
          
          const action = form.getAttribute('action');
          if (!action) return;
          
          if (/^(https?:|mailto:|tel:)/.test(action)) {
            return;
          }
          
          if (action.endsWith('.html') || action === 'index.html' || action.includes('/')) {
            e.preventDefault();
            e.stopPropagation();
            
            if (window.Router && window.Router.navigate) {
              let targetUrl = action;
              if (action.startsWith('/')) {
                targetUrl = action.substring(1);
              }
              const normalizedTarget = window.Router.normalizeUrl ? window.Router.normalizeUrl(targetUrl) : targetUrl;
              window.Router.navigate(normalizedTarget, {
                pushState: true,
                skipAnimation: false
              });
            } else {
              // Router가 없으면 재시도 (타이밍 문제 해결)
              let retries = 0;
              const maxRetries = 20;
              function waitForRouter() {
                if (window.Router && window.Router.navigate) {
                  let targetUrl = action;
                  if (action.startsWith('/')) {
                    targetUrl = action.substring(1);
                  }
                  const normalizedTarget = window.Router.normalizeUrl ? window.Router.normalizeUrl(targetUrl) : targetUrl;
                  window.Router.navigate(normalizedTarget, {
                    pushState: true,
                    skipAnimation: false
                  });
                } else if (retries < maxRetries) {
                  retries++;
                  setTimeout(waitForRouter, 50);
                } else {
                  console.warn('[Router] iframe 내부 form: Router를 찾을 수 없습니다.');
                }
              }
              waitForRouter();
            }
          }
        }, true);
        
        iframeDoc.dataset.spaHandlerAdded = 'true';
      } catch (e) {
        // Cross-origin 제한으로 접근 불가능한 경우 무시
      }
    }
    
    // iframe 로드 시 즉시 핸들러 추가 시도 (타이밍 문제 해결)
    function tryAttachHandlers() {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (iframeDoc && iframeDoc.readyState === 'complete') {
          attachIframeHandlers();
        } else {
          // DOM이 준비되지 않았으면 짧은 간격으로 재시도
          setTimeout(tryAttachHandlers, 10);
        }
      } catch (e) {
        // Cross-origin 제한으로 접근 불가능한 경우 무시
      }
    }
    
    iframe.addEventListener('load', function() {
      // 즉시 시도
      tryAttachHandlers();
      // 추가 보호: 50ms 후에도 재시도
      setTimeout(tryAttachHandlers, 50);
      // 최종 보호: 100ms 후에도 재시도
      setTimeout(tryAttachHandlers, 100);
    }, { once: false });
    
    // 이미 로드된 경우 즉시 시도
    if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
      tryAttachHandlers();
    } else {
      // DOMContentLoaded 이벤트도 감지
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (iframeDoc) {
          iframeDoc.addEventListener('DOMContentLoaded', tryAttachHandlers, { once: true });
        }
      } catch (e) {
        // Cross-origin 제한으로 접근 불가능한 경우 무시
      }
    }
  }
  
  function initIframeSPAProtection() {
    const iframe = document.getElementById('main-content-iframe');
    if (iframe) {
      setupIframeClickHandler(iframe);
    } else {
      setTimeout(initIframeSPAProtection, 100);
    }
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initIframeSPAProtection);
  } else {
    initIframeSPAProtection();
  }
})();

// Router.init()는 app-initializer(waitForLibraries 직후)에서 TabManager 앞에 동기 호출한다.
// (DOMContentLoaded+동기 Router.init vs queueMicrotask markAppShell 레이스 제거)

(function routerWindowLoadBlankFallback() {
  window.addEventListener('load', function() {
    const iframe = document.getElementById('main-content-iframe');
    if (iframe && (!iframe.src || iframe.src === 'about:blank' || iframe.src === '')) {
      const requested = window.Router && window.Router.getRequestedRouteFromLocation
        ? window.Router.getRequestedRouteFromLocation()
        : null;
      const browserPath = window.location.pathname;
      const browserPage = browserPath.split('/').pop() || '';
      const norm = window.Router && window.Router.normalizeUrl
        ? window.Router.normalizeUrl
        : function (u) { return u; };
      const shellUrl = window.Router && window.Router.getShellUrlForRoute
        ? window.Router.getShellUrlForRoute
        : function () { return 'index.html'; };
      const normalizedPage = requested || (browserPage === 'index.html' || browserPage === 'index' || browserPage === '' || !browserPage
        ? 'main.html'
        : norm(browserPage));

      try {
        window.history.replaceState({ url: normalizedPage }, '', shellUrl(normalizedPage));
      } catch (e) { /* ignore */ }

      if (window.Router && window.Router.getCurrentRoute && window.Router.navigate) {
        const currentRoute = window.Router.getCurrentRoute();
        if (!currentRoute || currentRoute !== normalizedPage) {
          window.Router.navigate(normalizedPage, {
            pushState: false,
            skipAnimation: true
          }).then(function() {
            setTimeout(function() {
              if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                window.SidebarManager.updateMenuActiveState(normalizedPage);
              }
            }, 100);
          }).catch(function(err) {
            console.error('[Router] window.load에서 초기 페이지 로드 실패:', err);
          });
        } else {
          setTimeout(function() {
            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
              window.SidebarManager.updateMenuActiveState(normalizedPage);
            }
          }, 100);
        }
      }
    }
  });
})();

