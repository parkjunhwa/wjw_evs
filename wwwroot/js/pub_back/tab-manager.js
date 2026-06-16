/**
 * 탭 관리 모듈
 */

const TabManager = (() => {
    'use strict';

    // 공통 유틸리티 함수 사용
    const isInIframe = () => {
        if (window.Utils && window.Utils.isInIframe) {
            return window.Utils.isInIframe();
        }
        try {
            return window.self !== window.top;
        } catch (e) {
            return true;
        }
    };

    // 상태 변수
    let tabs = [];
    let activeTabId = null;
    let isTabsEnabled = true;
    let tabHistory = [];
    let tabIframes = new Map();
    // [RC5] 직전 renderTabs가 그린 상태(탭 구성·활성탭·기능on/off) 시그니처. 동일하면 전체 재구성을 생략.
    let lastRenderSig = null;

    // [정리] 개발자 가이드(setTimeout·재귀 지양)에 따른 공용 유틸 ───────────────────────────
    // 다음 프레임 1회 실행 (상태 반영 직후 갱신용 — 짧은 setTimeout 대체)
    const nextFrame = (fn) => {
        if (typeof requestAnimationFrame === 'undefined') { fn(); return; }
        requestAnimationFrame(fn);
    };
    // 레이아웃/페인트 안정 이후 1회 실행 (스크롤 위치·버튼 계산용 — 50~100ms setTimeout 대체)
    const afterLayout = (fn) => {
        if (typeof requestAnimationFrame === 'undefined') { fn(); return; }
        requestAnimationFrame(() => requestAnimationFrame(fn));
    };
    // 조건이 참이 될 때까지 "비재귀"로 대기 후 1회 실행 (재귀 setTimeout 폴링 대체).
    // 이미 참이면 즉시 실행, 아니면 MutationObserver로 감지(폴링/재귀 없음) + 단일 타임아웃 안전장치.
    const waitFor = (check, onReady, { timeoutMs = 5000 } = {}) => {
        try { if (check()) { onReady(); return; } } catch { onReady(); return; }
        let done = false;
        let timer = null;
        let obs = null;
        const finish = () => {
            if (done) return;
            done = true;
            if (obs) { try { obs.disconnect(); } catch { } }
            if (timer) { clearTimeout(timer); }
            onReady();
        };
        try {
            obs = new MutationObserver(() => { try { if (check()) finish(); } catch { finish(); } });
            obs.observe(document.documentElement, { childList: true, subtree: true });
        } catch { }
        // 최후 안전장치(단일 타이머, 재귀 아님): 조건이 끝내 충족 안 돼도 한 번은 진행
        timer = setTimeout(() => { if (!done) finish(); }, timeoutMs);
    };
    // ────────────────────────────────────────────────────────────────────────────────────

    // 모바일 해상도인지 확인
    const isMobile = () => window.innerWidth < 768;

    /** [추가] 탭 ID 정규화 유틸리티 - 무한루프와 중복 생성의 핵심 원인 해결 */
    const getTabId = (url) => {
        if (!url) return 'Dashboard';

        // 쿼리 스트링, 해시, .html 확장자 제거
        let path = url.split('?')[0].split('#')[0];
        path = path.replace('.html', '').replace(/\/$/, '');

        const lowerPath = path.toLowerCase();
        // 메인/대시보드와 관련된 모든 경로는 'Dashboard'로 강제 통일
        if (lowerPath === '/main/index' ||
            lowerPath === '/home/index' ||
            lowerPath === '/home/dashboard' ||
            lowerPath === '') {
            return 'Dashboard';
        }
        return path;
    };

    /** 쉘 레이아웃 반영 후 Router 신호 */
    const markAppShellLayoutReady = () => {
        if (window.__appShellReadyDispatched) return;
        window.__appShellReadyDispatched = true;
        try {
            document.dispatchEvent(new CustomEvent('appShellReady', { bubbles: true }));
        } catch (e) { }
    };

    // 이벤트 중복 방지 (전역 변수 활용으로 확실한 방지)
    let eventListenersSetup = false;
    let scrollButtonListenersSetup = false;

    // 유틸 함수
    const getCurrentPage = () => {
        if (window.Router && window.Router.getCurrentPage) {
            return window.Router.getCurrentPage();
        }
        return window.location.pathname;
    };

    const getPageLabel = (filename) => {
        const tabId = getTabId(filename);
        if (tabId === 'Dashboard') return 'Dashboard';

        let n_lable = '';
        let n_filenm = !filename.match(/\/Index/gi) ? filename : filename.match(/(\/[\w_-]*\/)/gi, '')[0].replace(/\//gi, '');
        let objData = { FORMID: n_filenm, FORMPATH: n_filenm, LANG: '' }; // EVS 필수

        // jQuery ajax
        $.ajax({
            url: encodeURI('/Base/GetPageTopInfo'),
            type: 'POST',
            async: false,
            data: JSON.stringify(objData),
            contentType: "application/json; charset=utf-8",
            success: function (result) {
                if (!isEmpty(result.ResponseCode)) {
                } else if (result.PageTopInfo) {
                    let objTitle = result.PageTopInfo.FORMNM.split("/");
                    n_lable = objTitle[objTitle.length - 1];
                }
            }
        });

        // 라벨을 가져오지 못했을 경우 파일명 추출
        if (!n_lable) {
            const parts = filename.split('/');
            n_lable = parts[parts.length - 1].replace('.html', '');
        }

        return n_lable;
    };

    const sortTabs = ts => {
        const home = ts.find(t => t.id === 'Dashboard');
        const rest = ts.filter(t => t.id !== 'Dashboard');
        return home ? [home, ...rest] : rest;
    };

    const ensureHomeTab = () => {
        const homeTab = tabs.find(t => t.id === 'Dashboard');
        if (!homeTab) {
            tabs.unshift({ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' });
        } else {
            homeTab.label = 'Dashboard';
            homeTab.href = '/Home/Dashboard';
        }
        tabs = sortTabs(tabs);
    };

    // 상태 저장/로드
    const loadTabsFromDOM = () => {
        const html = document.documentElement;
        if (!html) return null;
        const en = html.getAttribute('data-tabs-enabled');
        const st = html.getAttribute('data-tabs-state');
        // 속성이 없으면(초기 로딩) undefined를 반환해 호출부의 `?? true` 기본값(탭 ON)이 적용되도록 한다.
        // en === 'true'로만 처리하면 속성 부재 시 false가 되어 기본값이 무시되는 버그가 있었다.
        let tabState = { isTabsEnabled: en === null ? undefined : en === 'true', tabs: [], activeTabId: null };
        if (st) {
            try {
                const parsed = JSON.parse(st);
                tabState.tabs = parsed.tabs || [];
                tabState.activeTabId = parsed.activeTabId || null;
            } catch { }
        }
        return tabState;
    };

    const saveTabsToDOM = () => {
        const html = document.documentElement;
        if (!html) return;
        html.setAttribute('data-tabs-enabled', String(isTabsEnabled));
        if (isTabsEnabled && tabs.length) {
            html.setAttribute('data-tabs-state', JSON.stringify({ tabs, activeTabId, tabHistory }));
        } else {
            html.removeAttribute('data-tabs-state');
        }
        if (typeof window.ThemeManager !== 'undefined' && typeof window.ThemeManager.getColorTheme === 'function') {
            const v = window.ThemeManager.getColorTheme();
            if (v) window.ThemeManager.setColorTheme(v);
        }
    };

    const loadTabsFromStorage = () => {
        if (!isTabsEnabled) return null;
        try {
            const d = localStorage.getItem('tabsState');
            if (d) return JSON.parse(d);
        } catch { }
        return null;
    };

    const saveTabsToStorage = () => {
        if (!isTabsEnabled) return;
        try {
            localStorage.setItem('tabsState', JSON.stringify({ tabs, activeTabId, tabHistory }));
        } catch { }
    };

    const syncTabsState = () => {
        try {
            if (isMobile()) {
                try {
                    if (!localStorage.getItem('desktopTabsEnabled')) {
                        localStorage.setItem('desktopTabsEnabled', String(isTabsEnabled));
                    }
                } catch { }
                isTabsEnabled = false;
                try { localStorage.setItem('tabsEnabled', 'false'); } catch { }
                saveTabsToDOM();
                updateTabsContainerVisibility();
                document.dispatchEvent(new CustomEvent('tabsStateChanged', { detail: { isTabsEnabled: false } }));
                return;
            }

            const te = localStorage.getItem('tabsEnabled');
            if (te !== null) {
                const shouldBeEnabled = te === 'true';
                if (shouldBeEnabled !== isTabsEnabled) {
                    isTabsEnabled = shouldBeEnabled;
                    saveTabsToDOM();
                    document.dispatchEvent(new CustomEvent('tabsStateChanged', { detail: { isTabsEnabled } }));
                }
            } else {
                const desktopState = localStorage.getItem('desktopTabsEnabled');
                if (desktopState !== null) {
                    isTabsEnabled = desktopState === 'true';
                    localStorage.setItem('tabsEnabled', desktopState);
                } else {
                    isTabsEnabled = true;
                    localStorage.setItem('tabsEnabled', 'true');
                    localStorage.setItem('desktopTabsEnabled', 'true');
                }
                saveTabsToDOM();
            }
            updateTabsContainerVisibility();
        } catch (error) {
            console.error('[TabManager] 탭 상태 동기화 오류:', error);
        }
    };

    const TABS_BAR_HIDE_SELECTORS = '.tabs-scroll-btn, .tabs-scroll-wrapper, .tabs-actions';

    const setTabsBarControlsDisplay = (hideControls) => {
        const box = document.getElementById('tabs-container');
        if (!box) return;
        const showOffMessage = hideControls && !isMobile();
        box.classList.toggle('tabs-feature-off', showOffMessage);
        const status = box.querySelector('.tabs-disabled-status');
        if (status) {
            status.style.display = showOffMessage ? 'flex' : 'none';
            status.setAttribute('aria-hidden', showOffMessage ? 'false' : 'true');
        }
        box.querySelectorAll(TABS_BAR_HIDE_SELECTORS).forEach((el) => {
            if (hideControls) {
                el.style.display = 'none';
            } else {
                el.style.removeProperty('display');
            }
        });
    };

    const updateTabsContainerVisibility = () => {
        const box = document.getElementById('tabs-container');
        if (!box) return;

        if (isMobile()) {
            box.style.display = 'none';
            setTabsBarControlsDisplay(true);
            return;
        }

        box.style.display = 'flex';
        box.style.visibility = 'visible';
        box.style.opacity = '1';
        box.style.removeProperty('height');
        box.style.removeProperty('overflow');
        box.style.removeProperty('padding');
        box.style.removeProperty('margin');
        box.style.removeProperty('border');
        box.style.removeProperty('transition');

        setTabsBarControlsDisplay(isMobile() || !isTabsEnabled);
    };

    const updateDefaultIframePosition = () => {
        const defaultIframe = document.getElementById('main-content-iframe');
        if (!defaultIframe || !defaultIframe.style) return;

        if (isTabsEnabled) {
            defaultIframe.style.position = 'absolute';
            defaultIframe.style.top = '0';
            defaultIframe.style.left = '0';
        } else {
            defaultIframe.style.position = 'relative';
            defaultIframe.style.display = 'block';
            defaultIframe.style.zIndex = '1';
        }
    };

    const getMainWrapper = () =>
        document.querySelector('.main-wrapper') ||
        document.querySelector('.dx-drawer-content') ||
        document.getElementById('drawer');

    const placeTabsContainer = (box) => {
        if (!box) return;
        const shell = getMainWrapper();
        if (!shell) return;
        const mainContent = document.getElementById('main-content');
        if (mainContent && mainContent.parentNode === shell) {
            if (box.parentNode !== shell || box.nextElementSibling !== mainContent) {
                shell.insertBefore(box, mainContent);
            }
            return;
        }
        if (box.parentNode !== shell) {
            shell.insertBefore(box, shell.firstChild);
        }
    };

    const cleanupTabsContainers = () => {
        try {
            const candidates = Array.from(document.querySelectorAll('#tabs-container, .tabs-container, [role="tablist"][aria-label="탭 네비게이션"]'));
            if (candidates.length === 0) return;

            // [RC1] 이미 단일 컨테이너가 올바른 위치(main-wrapper 안, main-content 바로 앞)에 있으면
            //       추가 DOM 보정 없이 즉시 종료한다(불필요한 재배치/옵저버 재트리거 방지).
            if (candidates.length === 1) {
                const only = candidates[0];
                const shell = getMainWrapper();
                const mainContent = document.getElementById('main-content');
                if (
                    only.id === 'tabs-container' &&
                    only.classList.contains('tabs-container') &&
                    shell && only.parentNode === shell &&
                    (!mainContent || only.nextElementSibling === mainContent)
                ) {
                    return;
                }
            }

            const withScroll = candidates.find(el => el && el.querySelector && el.querySelector('.tabs-scroll-container'));
            let canonical = withScroll || document.getElementById('tabs-container') || candidates[0];
            if (!canonical) return;

            if (canonical.id !== 'tabs-container') canonical.id = 'tabs-container';
            if (!canonical.classList.contains('tabs-container')) canonical.classList.add('tabs-container');
            canonical.setAttribute('role', 'tablist');
            canonical.setAttribute('aria-label', '탭 네비게이션');

            candidates.forEach(el => {
                if (!el || el === canonical) return;
                try {
                    if (el.parentNode) el.parentNode.removeChild(el);
                    else if (el.remove) el.remove();
                } catch (e) { }
            });
            placeTabsContainer(canonical);
        } catch (e) { }
    };

    let tabsContainerObserverSetup = false;
    const setupTabsContainerObserver = () => {
        if (tabsContainerObserverSetup) return;
        try {
            const root = document.body || document.documentElement;
            if (!root) return;
            let scheduled = false;
            const obs = new MutationObserver((mutations) => {
                // [RC1] iframe 콘텐츠 로드나 탭 칩 재렌더처럼 컨테이너 중복과 무관한 변경은 무시한다.
                //       (이 변경들이 옵저버를 깨워 cleanupTabsContainers가 전체 스캔을 반복하던 것이 핵심 부하)
                let relevant = false;
                for (const m of mutations) {
                    const t = m.target;
                    const el = t && (t.nodeType === 1 ? t : t.parentElement);
                    if (!el || !el.closest) continue;
                    if (el.closest('#main-content') || el.closest('.tabs-scroll-container')) continue;
                    relevant = true;
                    break;
                }
                if (!relevant) return;
                if (scheduled) return;
                scheduled = true;
                requestAnimationFrame(() => {
                    scheduled = false;
                    cleanupTabsContainers();
                });
            });
            obs.observe(root, { childList: true, subtree: true });
            tabsContainerObserverSetup = true;
        } catch { }
    };

    function getTabsEnabledState() {
        try {
            const te = localStorage.getItem('tabsEnabled');
            if (te !== null) return te === 'true';
        } catch { }
        return isTabsEnabled;
    }

    function renderTabsToggleButtonHTML() {

        if (isMobile()) return '';
        const enabled = getTabsEnabledState();
        const activeClass = enabled ? 'active' : '';
        const tooltipText = enabled ? '탭 기능 끄기' : '탭 기능 켜기';
        return `
      <div class="tabs-toggle-wrap">
        <button class="tabs-toggle-btn ${activeClass}" id="tabsToggleBtn" type="button" title="${tooltipText}" aria-label="탭 기능 토글" aria-pressed="${enabled}">
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1"></rect>
            <rect x="14" y="3" width="7" height="7" rx="1"></rect>
            <rect x="3" y="14" width="7" height="7" rx="1"></rect>
            <rect x="14" y="14" width="7" height="7" rx="1"></rect>
          </svg>
        </button>
      </div>`;
    }

    function renderTabsDisabledStatusHTML() {
        return `
      <div class="tabs-disabled-status" id="tabsDisabledStatus" aria-hidden="true">
        <span class="tabs-disabled-status-text">탭 기능이 꺼졌습니다.</span>
      </div>`;
    }

    function ensureTabsDisabledStatus(box) {
        if (!box) box = document.getElementById('tabs-container');
        if (!box || box.querySelector('.tabs-disabled-status')) return;
        const anchor = box.querySelector('#tabs-scroll-left') || box.querySelector('.tabs-scroll-wrapper') || box.querySelector('.tabs-bar-end') || box.firstElementChild;
        if (anchor) anchor.insertAdjacentHTML('beforebegin', renderTabsDisabledStatusHTML());
        else box.insertAdjacentHTML('afterbegin', renderTabsDisabledStatusHTML());
    }

    function renderTabsScrollControlsHTML() {
        return `
      <button id="tabs-scroll-left" class="tabs-scroll-btn" aria-label="왼쪽으로 스크롤">
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
      </button>
      <div class="tabs-scroll-wrapper"><div class="tabs-scroll-container"></div></div>
      <button id="tabs-scroll-right" class="tabs-scroll-btn" aria-label="오른쪽으로 스크롤">
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
      </button>`;
    }

    function renderTabsActionsHTML() {
        return `
        <div class="tabs-actions">
          <button id="tabs-actions-btn" class="tabs-actions-btn" type="button" data-bs-toggle="dropdown" aria-haspopup="true" aria-expanded="false" aria-label="탭 작업">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"/></svg>
          </button>
          <div class="dropdown-menu dropdown-menu-end" aria-labelledby="tabs-actions-btn">
            <a class="dropdown-item" href="#" id="tabs-refresh">새로고침</a>
            <a class="dropdown-item" href="#" id="tabs-close-current">현재창 닫기</a>
            <a class="dropdown-item" href="#" id="tabs-close-others">다른 창 닫기</a>
            <a class="dropdown-item" href="#" id="tabs-close-all">모두 닫기</a>
          </div>
        </div>`;
    }

    function renderTabsBarInnerHTML() {
        return `${renderTabsDisabledStatusHTML()}${renderTabsScrollControlsHTML()}
      <div class="tabs-bar-end">${renderTabsActionsHTML()}${renderTabsToggleButtonHTML()}</div>`;
    }

    function ensureTabsBarStructure(box) {
        if (!box) box = document.getElementById('tabs-container');
        if (!box) return false;
        if (!box.style.display) box.style.display = 'flex';

        const needsScroll = !box.querySelector('.tabs-scroll-container');
        const needsActions = !box.querySelector('.tabs-actions');

        if (!needsScroll && !needsActions) {
            ensureTabsDisabledStatus(box);
            ensureTabsBarEnd();
            ensureTabsToggleButton();
            return true;
        }

        if (needsScroll && box.childElementCount === 0) {
            box.innerHTML = renderTabsBarInnerHTML();
            setupTabsToggle();
            updateTabsToggleButton();
            initTabsActionsDropdown();
            return true;
        }

        if (needsScroll) {
            const anchor = box.querySelector('.tabs-bar-end') || box.querySelector('.tabs-toggle-wrap') || box.querySelector('.tabs-actions') || box.firstElementChild;
            if (anchor) anchor.insertAdjacentHTML('beforebegin', renderTabsScrollControlsHTML());
            else box.insertAdjacentHTML('afterbegin', renderTabsScrollControlsHTML());
        }
        ensureTabsBarEnd();

        if (needsActions) {
            let barEnd = box.querySelector('.tabs-bar-end');
            if (!barEnd) {
                box.insertAdjacentHTML('beforeend', `<div class="tabs-bar-end">${renderTabsActionsHTML()}${renderTabsToggleButtonHTML()}</div>`);
            } else {
                const toggleWrap = barEnd.querySelector('.tabs-toggle-wrap');
                if (toggleWrap) toggleWrap.insertAdjacentHTML('beforebegin', renderTabsActionsHTML());
                else barEnd.insertAdjacentHTML('afterbegin', renderTabsActionsHTML());
            }
            initTabsActionsDropdown();
        }
        ensureTabsDisabledStatus(box);
        ensureTabsToggleButton();
        return true;
    }

    let tabsToggleHandler = null;

    function updateTabsToggleButton() {
        const tabsToggleBtn = document.getElementById('tabsToggleBtn');
        if (!tabsToggleBtn) return;
        const enabled = getTabsEnabledState();
        if (enabled) {
            tabsToggleBtn.classList.add('active');
            tabsToggleBtn.title = '탭 기능 끄기';
            tabsToggleBtn.setAttribute('aria-pressed', 'true');
        } else {
            tabsToggleBtn.classList.remove('active');
            tabsToggleBtn.title = '탭 기능 켜기';
            tabsToggleBtn.setAttribute('aria-pressed', 'false');
        }
    }

    function setupTabsToggle() {
        const tabsToggleBtn = document.getElementById('tabsToggleBtn');
        if (!tabsToggleBtn) {
            // [정리] 재귀 setTimeout 폴링 → 비재귀 waitFor(MutationObserver)
            waitFor(() => !!document.getElementById('tabsToggleBtn'), setupTabsToggle);
            return;
        }

        if (tabsToggleHandler) tabsToggleBtn.removeEventListener('click', tabsToggleHandler);

        tabsToggleHandler = function () {
            if (typeof window.TabManager !== 'undefined' && window.TabManager.toggleTabs) {
                window.TabManager.toggleTabs();
                nextFrame(updateTabsToggleButton); // [정리] setTimeout(50) → 다음 프레임
            }
        };
        tabsToggleBtn.addEventListener('click', tabsToggleHandler);

        if (!setupTabsToggle.stateChangedHandler) {
            setupTabsToggle.stateChangedHandler = () => updateTabsToggleButton();
            document.addEventListener('tabsStateChanged', setupTabsToggle.stateChangedHandler);
        }
        updateTabsToggleButton();
    }

    function ensureTabsBarEnd() {
        const box = document.getElementById('tabs-container');
        if (!box || box.querySelector('.tabs-bar-end')) return;
        const actions = box.querySelector('.tabs-actions');
        const toggle = box.querySelector('.tabs-toggle-wrap');
        if (!actions && !toggle) return;
        const barEnd = document.createElement('div');
        barEnd.className = 'tabs-bar-end';
        const anchor = actions || toggle;
        anchor.parentNode.insertBefore(barEnd, anchor);
        if (actions) barEnd.appendChild(actions);
        if (toggle) barEnd.appendChild(toggle);
    }

    function ensureTabsToggleButton() {
        if (isMobile()) return;
        const box = document.getElementById('tabs-container');
        if (!box) return;
        ensureTabsBarEnd();
        if (!document.getElementById('tabsToggleBtn')) {
            const barEnd = box.querySelector('.tabs-bar-end');
            const html = renderTabsToggleButtonHTML();
            if (barEnd) barEnd.insertAdjacentHTML('beforeend', html);
            else box.insertAdjacentHTML('beforeend', `<div class="tabs-bar-end">${html}</div>`);
        }
        setupTabsToggle();
        updateTabsToggleButton();
    }

    const createTabsUI = () => {
        cleanupTabsContainers();
        let box = document.getElementById('tabs-container');
        if (box) {
            ensureTabsBarStructure(box);
            ensureTabsDisabledStatus(box);
            placeTabsContainer(box);
            updateTabsContainerVisibility();
            return;
        }

        const shell = getMainWrapper();
        if (!shell) {
            // [정리] 재귀 setTimeout 폴링 → 비재귀 waitFor(MutationObserver)
            waitFor(() => !!getMainWrapper(), createTabsUI);
            return;
        }

        if (!box) {
            box = document.createElement('div');
            box.id = 'tabs-container';
            box.className = 'tabs-container';
            box.setAttribute('role', 'tablist');
            box.setAttribute('aria-label', '탭 네비게이션');
            box.style.display = 'flex';
            box.innerHTML = renderTabsBarInnerHTML();
            placeTabsContainer(box);
            updateTabsContainerVisibility();
            setupTabsToggle();
            updateTabsToggleButton();
            initTabsActionsDropdown();
        }
    };

    function renderTabs() {
        if (isMobile()) {
            // [RC4] 일시적 isMobile 판정은 런타임만 비활성화하고 localStorage에 영구 저장하지 않는다.
            isTabsEnabled = false;
            saveTabsToDOM();
            updateTabsContainerVisibility();
            updateDefaultIframePosition();
            return;
        }

        cleanupTabsContainers();
        let box = document.getElementById('tabs-container');
        if (!box) {
            createTabsUI();
            box = document.getElementById('tabs-container');
        } else {
            ensureTabsBarStructure(box);
        }
        updateTabsContainerVisibility();

        if (!isTabsEnabled) return;

        ensureHomeTab();
        const scroll = box.querySelector('.tabs-scroll-container');
        if (!scroll) return;

        // [RC5] 먼저 활성탭 정규화 + 탭 중복 제거로 최종 tabs를 확정한 뒤 시그니처를 계산한다.
        if (!activeTabId) {
            if (tabs.length > 0) {
                const homeTab = tabs.find(t => t.id === 'Dashboard');
                activeTabId = homeTab ? 'Dashboard' : tabs[0].id;
            }
        }

        // [수정] 악의적인 무한 루프를 발생시키던 기존 Filter 정규식 제거하고 ID 기준으로 중복 제거
        tabs.forEach(t => { t.id = getTabId(t.href || t.id); }); // ID 동기화 보장
        const uniqueTabs = new Map();
        tabs.forEach(t => {
            if (t.id === 'Dashboard' || !t.href.match(/\/Account\/Login/gi)) {
                uniqueTabs.set(t.id, t);
            }
        });
        tabs = Array.from(uniqueTabs.values());
        ensureHomeTab(); // 다시 정렬

        // [RC5] 탭 구성·활성탭·기능상태가 직전 렌더와 동일하고 DOM 칩 수도 일치하면
        //       비싼 전체 재구성(innerHTML 초기화 + 버튼/리스너 재생성)을 건너뛴다.
        const renderSig = JSON.stringify({
            e: isTabsEnabled,
            a: activeTabId,
            t: tabs.map(t => `${t.id}${t.label}`)
        });
        if (renderSig === lastRenderSig &&
            scroll.querySelectorAll('.tab-item').length === tabs.length) {
            updateScrollButtons();
            setupScrollButtonListeners();
            return;
        }

        hideTabsActionsDropdown();

        // 기존 칩 active 정리 후 전체 비우기
        const existingTabs = scroll.querySelectorAll('.tab-item');
        existingTabs.forEach(tab => {
            tab.classList.remove('active');
            tab.setAttribute('aria-selected', 'false');
        });
        scroll.innerHTML = '';

        tabs.forEach((tab, i) => {
            const isActive = activeTabId === tab.id;
            if (i > 0) scroll.appendChild(Object.assign(document.createElement('div'), { className: 'tab-divider' }));
            const btn = document.createElement('button');
            btn.className = `tab-item${isActive ? ' active' : ''}`;
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', String(isActive));
            btn.setAttribute('data-tab-id', tab.id);
            btn.innerHTML = `<span class="tab-label">${tab.label}</span>` +
                (tab.id !== 'Dashboard' ? `<button class="tab-close" aria-label="닫기" type="button">&times;</button>` : '');

            btn.addEventListener('click', e => {
                if (!e.target.closest('.tab-close')) {
                    e.preventDefault();
                    if (activeTabId === tab.id) return;

                    if (isTabIframeLoaded(tab.id)) {
                        setActiveTab(tab.id, { skipPageLoad: true });
                        showTabIframe(tab.id);
                        // [탭이동] syncSidebarActiveState만 사용. routeChangeComplete 수동 발행 시
                        // sidebar가 100ms 후 filename만 추출해 updateMenuActiveState를 재호출하며 active가 깜빡임.
                        syncSidebarActiveState(tab.id);
                        return;
                    }

                    setActiveTab(tab.id, { skipPageLoad: true });
                    if (!getTabIframe(tab.id)) createTabIframe(tab.id, tab.href);
                    showTabIframe(tab.id);

                    if (window.Router && window.Router.navigate) {
                        window.Router.navigate(tab.href, { pushState: true, skipAnimation: true, tabId: tab.id });
                    }
                }
            });

            const closeBtn = btn.querySelector('.tab-close');
            if (closeBtn) {
                closeBtn.addEventListener('click', e => {
                    e.stopPropagation();
                    e.preventDefault();
                    removeTab(tab.id);
                });
            }
            scroll.appendChild(btn);
        });

        // [RC5] 전체 재구성 완료 후 시그니처 저장 (다음 렌더에서 동일 상태면 생략)
        lastRenderSig = renderSig;

        updateScrollButtons();
        setupScrollButtonListeners();
        afterLayout(() => scrollToActiveTab()); // [정리] setTimeout(50) → 레이아웃 후 rAF
        initTabsActionsDropdown();
        setupTabsActionMenuListeners();
    }

    function createTabIframe(tabId, href) {
        // [수정] 탭 ID 강제 동기화
        tabId = getTabId(tabId);

        if (tabId === 'Dashboard') {
            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe) {
                tabIframes.set('Dashboard', defaultIframe);
                return defaultIframe;
            }
        }

        if (tabIframes.has(tabId)) {
            const existingIframe = tabIframes.get(tabId);
            if (existingIframe && existingIframe.parentNode) return existingIframe;
            tabIframes.delete(tabId);
        }

        const iframeId = `tab-${tabId}-iframe`;
        const existingIframeInDOM = document.getElementById(iframeId);
        if (existingIframeInDOM && existingIframeInDOM.id !== 'main-content-iframe') {
            tabIframes.set(tabId, existingIframeInDOM);
            return existingIframeInDOM;
        }

        const mainContent = document.getElementById('main-content');
        if (!mainContent) return null;

        const iframe = document.createElement('iframe');
        iframe.id = iframeId;
        iframe.name = iframeId;
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute('scrolling', 'auto');
        iframe.setAttribute('title', `탭 콘텐츠: ${tabId}`);
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        iframe.style.display = 'none';
        iframe.style.position = 'absolute';
        iframe.style.top = '0';
        iframe.style.left = '0';
        iframe.style.zIndex = '1';

        if (href) {
            let fullUrl = href;
            if (!href.startsWith('http') && !href.startsWith('//')) {
                if (href.startsWith('/')) fullUrl = href;
                else {
                    const currentDir = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
                    fullUrl = currentDir + href;
                }
            }
            iframe.src = fullUrl;
        }

        mainContent.appendChild(iframe);
        tabIframes.set(tabId, iframe);
        return iframe;
    }

    function removeTabIframe(tabId) {
        if (tabId === 'Dashboard') return;

        const iframe = tabIframes.get(tabId);
        if (iframe) {
            try {
                if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
                else iframe.remove();
            } catch (e) { }
            tabIframes.delete(tabId);
        }

        const iframeId = `tab-${tabId}-iframe`;
        const iframeInDOM = document.getElementById(iframeId);
        if (iframeInDOM && iframeInDOM.id !== 'main-content-iframe') {
            try {
                if (iframeInDOM.parentNode) iframeInDOM.parentNode.removeChild(iframeInDOM);
                else iframeInDOM.remove();
            } catch (e) { }
        }
    }

    function showTabIframe(tabId) {
        tabId = getTabId(tabId);

        if (!isTabsEnabled) {
            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe && defaultIframe.style) {
                defaultIframe.style.display = 'block';
                defaultIframe.style.position = 'relative';
                defaultIframe.style.zIndex = '1';
            }
            tabIframes.forEach((iframe, id) => {
                if (iframe && iframe.style && id !== 'Dashboard') iframe.style.display = 'none';
            });
            return;
        }

        tabIframes.forEach((iframe, id) => {
            if (iframe && iframe.style) {
                iframe.style.display = 'none';
                iframe.style.zIndex = '1';
            }
        });

        if (tabId !== 'Dashboard') {
            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe && defaultIframe.style) {
                defaultIframe.style.display = 'none';
                defaultIframe.style.zIndex = '1';
            }
        }

        let activeIframe = getTabIframe(tabId);
        if (!activeIframe) {
            const activeTab = tabs.find(t => t.id === tabId);
            if (activeTab) {
                activeIframe = createTabIframe(tabId, activeTab.href);
            }
        }

        if (activeIframe && activeIframe.style) {
            activeIframe.style.display = 'block';
            activeIframe.style.zIndex = '2';
            activeIframe.style.visibility = 'visible';
            activeIframe.style.opacity = '1';
            applyThemeToTabIframe(activeIframe);
        } else if (tabId === 'Dashboard') {
            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe && defaultIframe.style) {
                defaultIframe.style.display = 'block';
                defaultIframe.style.position = 'absolute';
                defaultIframe.style.zIndex = '2';
                applyThemeToTabIframe(defaultIframe);
            }
        }
    }

    function applyThemeToTabIframe(iframe) {
        if (!iframe || !window.ThemeManager) return;
        try {
            const currentTheme = window.ThemeManager.getTheme();
            if (!currentTheme) return;

            const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
            if (!iframeDoc || !iframeDoc.documentElement) {
                iframe.addEventListener('load', function applyThemeOnLoad() {
                    if (window.ThemeManager && window.ThemeManager.applyThemeToIframeContent) {
                        const theme = window.ThemeManager.getTheme();
                        if (theme) window.ThemeManager.applyThemeToIframeContent(iframe, theme);
                    }
                    iframe.removeEventListener('load', applyThemeOnLoad);
                }, { once: true });
                return;
            }

            if (window.ThemeManager.applyThemeToIframeContent) {
                window.ThemeManager.applyThemeToIframeContent(iframe, currentTheme);
            }
        } catch (e) { }
    }

    function getTabIframe(tabId) {
        tabId = getTabId(tabId);
        if (tabId === 'Dashboard') {
            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe) return defaultIframe;
        }
        return tabIframes.get(tabId) || null;
    }

    function isTabIframeLoaded(tabId) {
        const iframe = getTabIframe(tabId);
        if (!iframe) return false;

        try {
            if (iframe.src && iframe.src !== 'about:blank' && iframe.src !== '') {
                const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
                if (iframeDoc && iframeDoc.readyState === 'complete') return true;
            }
        } catch (e) {
            return iframe.src && iframe.src !== 'about:blank' && iframe.src !== '';
        }
        return false;
    }

    // [수정] options 매개변수를 받도록 수정하여 Router 무한호출 방지
    function addTab(tab, options = {}) {
        if (isMobile()) {
            // [RC4] 일시적 isMobile 판정은 런타임만 비활성화하고 localStorage에 영구 저장하지 않는다.
            isTabsEnabled = false;
            saveTabsToDOM();
            return;
        }

        if (!isTabsEnabled) return;
        if (['/Account/Login', 'login'].includes(tab.id) || (tab.href && tab.href.includes('/Account/Login'))) return;

        // [수정] 탭 ID 생성 규칙 무조건 통일
        tab.id = getTabId(tab.href || tab.id);

        ensureHomeTab();
        const exist = tabs.find(t => t.id === tab.id);
        if (exist) {
            setActiveTab(tab.id, options);
            tabs = sortTabs(tabs);
            renderTabs();
            saveTabsToDOM();
            saveTabsToStorage();
            showTabIframe(tab.id);
            return;
        }

        if (!getTabIframe(tab.id)) {
            createTabIframe(tab.id, tab.href);
        }

        if (activeTabId && activeTabId !== tab.id && activeTabId.indexOf('/') === -1) {
            tabHistory = tabHistory.filter(id => id !== activeTabId);
            tabHistory.push(activeTabId);
        }
        tabs.push(tab);
        tabs = sortTabs(tabs);
        setActiveTab(tab.id, options);
        showTabIframe(tab.id);

        if (typeof window.ThemeManager !== 'undefined' && typeof window.ThemeManager.getColorTheme === 'function') {
            const v = window.ThemeManager.getColorTheme();
            if (v) window.ThemeManager.setColorTheme(v);
        }
    }

    function setActiveTab(id, options = {}) {
        if (isMobile()) {
            // [RC4] 일시적 isMobile 판정은 런타임만 비활성화하고 localStorage에 영구 저장하지 않는다.
            isTabsEnabled = false;
            saveTabsToDOM();
            updateTabsContainerVisibility();
            updateDefaultIframePosition();
            return;
        }

        id = getTabId(id);
        const { skipPageLoad = false } = options;

        if (activeTabId && activeTabId !== id) {
            tabHistory = tabHistory.filter(x => x !== activeTabId);
            tabHistory.push(activeTabId);
        }
        activeTabId = id;

        if (isTabsEnabled) {
            showTabIframe(id);
            // [핵심] 외부(라우터 등)에서 호출 시 skipPageLoad: true를 통해 Router 역호출 차단
            if (!skipPageLoad) {
                const activeTab = tabs.find(t => t.id === id);
                if (activeTab && !isTabIframeLoaded(id)) {
                    const iframe = getTabIframe(id);
                    if (iframe && (!iframe.src || iframe.src === 'about:blank' || iframe.src === '')) {
                        if (window.Router && window.Router.navigate) {
                            window.Router.navigate(activeTab.href, { pushState: true, skipAnimation: true, tabId: id });
                        }
                    }
                }
            }
        }

        renderTabs();
        saveTabsToDOM();
        saveTabsToStorage();
        afterLayout(() => scrollToActiveTab()); // [정리] setTimeout(100) → 레이아웃 후 rAF
    }

    // 탭 닫기/전환으로 활성 탭이 바뀐 경우, 사이드 메뉴 active 표시를 현재 활성 탭에 맞춰 동기화.
    // (탭 클릭 시에는 동기화하지만 닫기 시에는 누락되어 사이드 메뉴가 닫힌 페이지에 남아있던 문제 수정)
    function syncSidebarActiveState(tabId, options = {}) {
        const { syncMenu = true } = options;
        try {
            const id = getTabId(tabId || activeTabId);
            const tab = tabs.find(t => t.id === id);
            if (!tab) return;
            const normalizedUrl = window.Router && window.Router.normalizeUrl
                ? window.Router.normalizeUrl(tab.href)
                : tab.href;
            if (window.Router && window.Router.setCurrentRoute) {
                window.Router.setCurrentRoute(normalizedUrl);
            }
            if (syncMenu && window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                window.SidebarManager.updateMenuActiveState(normalizedUrl);
            }
        } catch (e) { }
    }

    function removeTab(tabId) {
        tabId = getTabId(tabId);
        if (tabId === 'Dashboard') return;

        const wasActive = (activeTabId === tabId);
        let nextTabId = null;
        if (activeTabId === tabId) {
            for (let i = tabHistory.length - 1; i >= 0; i--) {
                const tid = tabHistory[i];
                if (tid !== tabId && tabs.find(t => t.id === tid && t.id !== tabId)) {
                    nextTabId = tid;
                    break;
                }
            }
            if (!nextTabId) {
                const idx = tabs.findIndex(t => t.id === tabId);
                if (idx > 0) nextTabId = tabs[idx - 1].id;
                else if (idx === 0 && tabs.length > 1) nextTabId = tabs[1].id;
            }
            if (!nextTabId) nextTabId = 'Dashboard';
        }
        tabHistory = tabHistory.filter(id => id !== tabId);
        tabs = tabs.filter(t => t.id !== tabId);
        removeTabIframe(tabId);

        ensureHomeTab();

        if (tabs.length === 1 && tabs[0].id === 'Dashboard') {
            const iframesToRemove = [];
            tabIframes.forEach((iframe, id) => {
                if (id !== 'Dashboard') iframesToRemove.push(id);
            });
            iframesToRemove.forEach(id => removeTabIframe(id));
            showTabIframe('Dashboard');
            setActiveTab('Dashboard');
            renderTabs();
        }

        if (activeTabId === tabId) {
            setActiveTab(nextTabId, { skipPageLoad: true });
        }

        tabs = sortTabs(tabs);
        renderTabs();
        saveTabsToDOM();
        saveTabsToStorage();

        // 활성 탭이 닫혀 이전 탭으로 이동한 경우 사이드 메뉴 active + iframe 동기화
        if (wasActive) {
            syncSidebarActiveState(undefined, { syncMenu: false });
            const activeTab = tabs.find(t => t.id === activeTabId);
            if (activeTab && window.Router && window.Router.navigate) {
                const norm = window.Router.normalizeUrl ? window.Router.normalizeUrl.bind(window.Router) : (u) => u;
                const targetRoute = norm(activeTab.href);
                const currentRoute = window.Router.getCurrentRoute ? window.Router.getCurrentRoute() : null;
                const defaultIframe = document.getElementById('main-content-iframe');
                let iframePathMatches = false;
                if (defaultIframe && defaultIframe.src && activeTabId === 'Dashboard') {
                    try {
                        iframePathMatches = norm(new URL(defaultIframe.src, window.location.origin).pathname) === targetRoute;
                    } catch (e) { }
                }
                if (!isTabsEnabled || activeTabId === 'Dashboard') {
                    if (norm(currentRoute) !== targetRoute || !iframePathMatches) {
                        window.Router.navigate(activeTab.href, {
                            pushState: true,
                            skipAnimation: true,
                            tabId: isTabsEnabled ? activeTabId : null
                        });
                    } else {
                        syncSidebarActiveState(undefined, { syncMenu: true });
                    }
                } else {
                    syncSidebarActiveState(undefined, { syncMenu: true });
                }
            } else {
                syncSidebarActiveState(undefined, { syncMenu: true });
            }
        }
    }

    function removeAllTabs(skipNavigation) {
        tabIframes.forEach((iframe, tabId) => {
            if (tabId !== 'Dashboard') removeTabIframe(tabId);
        });

        tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }];
        activeTabId = 'Dashboard';
        tabHistory = [];

        const defaultIframe = document.getElementById('main-content-iframe');
        if (defaultIframe) {
            const mainHtmlUrl = '/Home/Dashboard';
            try {
                const currentSrc = new URL(defaultIframe.src, window.location.origin);
                const targetSrc = new URL(mainHtmlUrl, window.location.origin);
                if (currentSrc.pathname !== targetSrc.pathname) {
                    defaultIframe.src = mainHtmlUrl;
                }
            } catch (e) {
                defaultIframe.src = mainHtmlUrl;
            }
        }

        showTabIframe('Dashboard');
        setActiveTab('Dashboard');
        renderTabs();
        saveTabsToDOM();
        saveTabsToStorage();

        if (!skipNavigation) {
            if (window.Router && window.Router.navigate) {
                window.Router.navigate('/Home/Dashboard', { pushState: true, skipAnimation: true });
            }
        }

        // 모든 탭이 닫혀 Dashboard로 이동 — 사이드 메뉴 active도 Dashboard 기준으로 동기화
        syncSidebarActiveState('Dashboard');
    }

    function removeOtherTabs(keepTabId) {
        keepTabId = getTabId(keepTabId);
        const keep = tabs.find(t => t.id === keepTabId);
        if (!keep) return;
        tabs = sortTabs([...(keepTabId !== 'Dashboard' ? [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }, keep] : [keep])]);
        tabHistory = [];
        setActiveTab(keepTabId);
        renderTabs();
        saveTabsToDOM();
        saveTabsToStorage();
        if (window.Router && window.Router.navigate) {
            window.Router.navigate(keep.href, { pushState: true, skipAnimation: true });
        }
    }

    function toggleTabs() {
        if (isMobile()) return;

        isTabsEnabled = !isTabsEnabled;
        saveTabsToDOM();
        try {
            localStorage.setItem('tabsEnabled', String(isTabsEnabled));
            localStorage.setItem('desktopTabsEnabled', String(isTabsEnabled));
        } catch { }

        syncTabsState();
        updateTabsContainerVisibility();
        updateDefaultIframePosition();

        if (!document.getElementById('tabs-container')) createTabsUI();

        if (isTabsEnabled) {
            ensureHomeTab();
            renderTabs();
        }

        if (!isTabsEnabled) {
            tabIframes.forEach((iframe, tabId) => {
                if (tabId !== 'Dashboard') removeTabIframe(tabId);
            });

            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe && defaultIframe.style) {
                defaultIframe.style.display = 'block';
                defaultIframe.style.position = 'relative';
                defaultIframe.style.zIndex = '1';
            }

            tabIframes.forEach((iframe, tabId) => {
                if (iframe && iframe.style && tabId !== 'Dashboard') iframe.style.display = 'none';
            });

            removeAllTabs(true);
        } else {
            try { localStorage.removeItem('tabsBeforeDisable'); } catch { }

            ensureHomeTab();
            let cur = null;
            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe && defaultIframe.src) {
                try {
                    const url = new URL(defaultIframe.src, window.location.origin);
                    cur = getTabId(url.pathname) === 'Dashboard' ? '/Home/Dashboard' : url.pathname;
                } catch (e) {
                    cur = getCurrentPage();
                }
            } else {
                cur = getCurrentPage();
            }

            cur = getTabId(cur) === 'Dashboard' ? '/Home/Dashboard' : cur;

            if (cur === '/Home/Dashboard') {
                if (!tabs.length) {
                    tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }];
                    activeTabId = 'Dashboard';
                } else {
                    setActiveTab('Dashboard');
                }
            } else {
                if (!tabs.length || !tabs.find(t => t.id === 'Dashboard')) {
                    tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }];
                }
                const tabId = getTabId(cur);
                const existingTab = tabs.find(t => t.id === tabId);
                if (!existingTab && tabId !== 'Dashboard') {
                    tabs.push({ id: tabId, label: getPageLabel(cur), href: cur });
                }
                tabs = sortTabs(tabs);
                setActiveTab(tabId);
            }

            tabs.forEach(tab => {
                if (!getTabIframe(tab.id)) createTabIframe(tab.id, tab.href);
            });

            if (defaultIframe && defaultIframe.style) {
                defaultIframe.style.position = 'absolute';
                defaultIframe.style.top = '0';
                defaultIframe.style.left = '0';
            }

            renderTabs();
            saveTabsToDOM();
            saveTabsToStorage();

            if (activeTabId && activeTabId !== 'Dashboard') {
                showTabIframe(activeTabId);
                const activeTab = tabs.find(t => t.id === activeTabId);
                if (activeTab) {
                    const iframe = getTabIframe(activeTabId);
                    if (iframe && (!iframe.src || iframe.src === 'about:blank' || iframe.src === '')) {
                        if (window.Router && window.Router.navigate) {
                            window.Router.navigate(activeTab.href, { pushState: true, skipAnimation: true, tabId: activeTabId });
                        }
                    }
                }
            }
        }
        document.dispatchEvent(new CustomEvent('tabsStateChanged', { detail: { isTabsEnabled } }));
    }

    function scrollToActiveTab() {
        const scroll = document.querySelector('.tabs-scroll-container');
        if (!scroll || !activeTabId) return;
        const activeTab = scroll.querySelector(`[data-tab-id="${activeTabId}"]`);
        if (!activeTab) return;

        const scrollLeft = scroll.scrollLeft;
        const scrollWidth = scroll.clientWidth;
        const tabLeft = activeTab.offsetLeft;
        const tabWidth = activeTab.offsetWidth;
        const tabRight = tabLeft + tabWidth;

        if (tabLeft < scrollLeft) {
            scroll.scrollTo({ left: tabLeft - 10, behavior: 'smooth' });
        } else if (tabRight > scrollLeft + scrollWidth) {
            scroll.scrollTo({ left: tabRight - scrollWidth + 10, behavior: 'smooth' });
        }
        afterLayout(() => updateScrollButtons()); // [정리] setTimeout(100) → 레이아웃 후 rAF
    }

    function hideTabsActionsDropdown() {
        const actBtn = document.getElementById('tabs-actions-btn');
        if (!actBtn) return;
        if (typeof bootstrap !== 'undefined') {
            const instance = bootstrap.Dropdown.getInstance(actBtn);
            if (instance) {
                try { instance.hide(); } catch (e) {}
                return;
            }
        }
        const menu = actBtn.nextElementSibling;
        if (menu && menu.classList.contains('dropdown-menu')) {
            menu.classList.remove('show');
        }
        actBtn.setAttribute('aria-expanded', 'false');
        actBtn.classList.remove('show');
    }

    function syncTabsActionsDropdown() {
        const actBtn = document.getElementById('tabs-actions-btn');
        if (!actBtn || typeof bootstrap === 'undefined') return;
        const menu = actBtn.nextElementSibling;
        if (!menu || !menu.classList.contains('show')) return;
        const instance = bootstrap.Dropdown.getInstance(actBtn);
        if (!instance) {
            hideTabsActionsDropdown();
            return;
        }
        if (typeof instance.update === 'function') {
            try {
                instance.update();
                return;
            } catch (e) {}
        }
        hideTabsActionsDropdown();
    }

    function updateScrollButtons() {
        const scroll = document.querySelector('.tabs-scroll-container');
        const left = document.getElementById('tabs-scroll-left');
        const right = document.getElementById('tabs-scroll-right');
        const tabsContainer = document.getElementById('tabs-container');
        if (!scroll) return;

        const scrollLeft = scroll.scrollLeft;
        const scrollWidth = scroll.scrollWidth;
        const clientWidth = scroll.clientWidth;
        const hasOverflow = scrollWidth > clientWidth + 1;
        const canScrollLeft = scrollLeft > 0;
        const canScrollRight = scrollLeft < scrollWidth - clientWidth - 1;
        const prevOverflow = tabsContainer ? tabsContainer.classList.contains('tabs-has-overflow') : false;

        if (tabsContainer) {
            tabsContainer.classList.toggle('tabs-has-overflow', hasOverflow);
        }
        if (left) {
            left.style.display = '';
            left.disabled = !hasOverflow || !canScrollLeft;
        }
        if (right) {
            right.style.display = '';
            right.disabled = !hasOverflow || !canScrollRight;
        }

        if (prevOverflow !== hasOverflow) {
            afterLayout(() => syncTabsActionsDropdown());
        } else {
            syncTabsActionsDropdown();
        }
    }

    function setupScrollButtonListeners() {
        const tabsContainer = document.getElementById('tabs-container');
        if (!tabsContainer) {
            // [정리] 재귀 setTimeout 폴링 → 비재귀 waitFor(MutationObserver)
            waitFor(() => !!document.getElementById('tabs-container'), setupScrollButtonListeners);
            return;
        }
        if (!scrollButtonListenersSetup) {
            tabsContainer.addEventListener('click', (e) => {
                const leftBtn = e.target.closest('#tabs-scroll-left');
                const rightBtn = e.target.closest('#tabs-scroll-right');
                if (!leftBtn && !rightBtn) return;

                e.preventDefault();
                e.stopPropagation();

                const scrollContainer = document.querySelector('.tabs-scroll-container');
                if (!scrollContainer) return;

                if (leftBtn) scrollContainer.scrollBy({ left: -200, behavior: 'smooth' });
                else if (rightBtn) scrollContainer.scrollBy({ left: 200, behavior: 'smooth' });
                afterLayout(() => updateScrollButtons()); // [정리] setTimeout(100) → 레이아웃 후 rAF
            });
            scrollButtonListenersSetup = true;
        }

        const scroll = document.querySelector('.tabs-scroll-container');
        if (scroll && !scroll.hasAttribute('data-scroll-listener')) {
            scroll.setAttribute('data-scroll-listener', 'true');
            scroll.addEventListener('scroll', () => updateScrollButtons());

            if (typeof ResizeObserver !== 'undefined') {
                const resizeObserver = new ResizeObserver(() => {
                    updateScrollButtons();
                    afterLayout(() => syncTabsActionsDropdown());
                });
                resizeObserver.observe(scroll);
                if (tabsContainer && !tabsContainer.hasAttribute('data-tabs-bar-resize-obs')) {
                    tabsContainer.setAttribute('data-tabs-bar-resize-obs', 'true');
                    resizeObserver.observe(tabsContainer);
                }
            }
        }
    }

    function initTabsActionsDropdown() {
        const actBtn = document.getElementById('tabs-actions-btn');
        if (!actBtn) return;
        if (typeof bootstrap === 'undefined') {
            // [정리] 재귀 setTimeout 폴링 → 비재귀 waitFor (bootstrap은 index.html에서 먼저 로드되어 보통 즉시 충족)
            waitFor(() => typeof bootstrap !== 'undefined', initTabsActionsDropdown);
            return;
        }
        hideTabsActionsDropdown();
        const existingInstance = bootstrap.Dropdown.getInstance(actBtn);
        if (existingInstance) existingInstance.dispose();
        try {
            new bootstrap.Dropdown(actBtn, {
                popperConfig(defaultBsPopperConfig) {
                    const base = typeof defaultBsPopperConfig === 'function'
                        ? defaultBsPopperConfig()
                        : (defaultBsPopperConfig || {});
                    return Object.assign({}, base, { strategy: 'fixed' });
                }
            });
        } catch (error) { }
    }

    function setupTabsActionMenuListeners() {
        const actBtn = document.getElementById('tabs-actions-btn');
        if (!actBtn) return;

        function menuEvt(id, handler) {
            const btn = document.getElementById(id);
            if (btn) {
                const newBtn = btn.cloneNode(true);
                btn.replaceWith(newBtn);
                newBtn.addEventListener('click', handler);
            }
        }

        menuEvt('tabs-refresh', e => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof bootstrap !== 'undefined' && actBtn) {
                const dropdownInstance = bootstrap.Dropdown.getInstance(actBtn);
                if (dropdownInstance) dropdownInstance.hide();
            }
            if (activeTabId) {
                const t = tabs.find(t => t.id === activeTabId);
                if (t) {
                    if (window.Router?.reload) window.Router.reload();
                    else if (window.Router?.navigate) window.Router.navigate(t.href, { pushState: false, skipAnimation: true, forceReload: true });
                } else {
                    if (window.Router?.reload) window.Router.reload();
                    else if (window.Router?.navigate) {
                        const currentPage = getCurrentPage();
                        window.Router.navigate(currentPage, { pushState: false, skipAnimation: true, forceReload: true });
                    }
                }
            }
        });

        menuEvt('tabs-close-current', e => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof bootstrap !== 'undefined' && actBtn) {
                const dropdownInstance = bootstrap.Dropdown.getInstance(actBtn);
                if (dropdownInstance) dropdownInstance.hide();
            }
            if (activeTabId && activeTabId !== 'Dashboard') removeTab(activeTabId);
        });

        menuEvt('tabs-close-others', e => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof bootstrap !== 'undefined' && actBtn) {
                const dropdownInstance = bootstrap.Dropdown.getInstance(actBtn);
                if (dropdownInstance) dropdownInstance.hide();
            }
            if (activeTabId) removeOtherTabs(activeTabId);
        });

        menuEvt('tabs-close-all', e => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof bootstrap !== 'undefined' && actBtn) {
                const dropdownInstance = bootstrap.Dropdown.getInstance(actBtn);
                if (dropdownInstance) dropdownInstance.hide();
            }
            removeAllTabs();
        });
    }

    // [수정] 전역 스코프에 이벤트리스너 등록 상태를 기록하여 
    // 파일이 두 번 로드되더라도 리스너가 중복되지 않도록 방어
    function setupRouterEventListeners() {
        if (window.__tabManagerRouterListenersSetup) return;

        document.addEventListener('routeChangeStart', function (e) {
            const { to } = e.detail;
            if (!to) return;

            if (isMobile()) {
                // [RC4] 일시적 isMobile 판정은 런타임만 비활성화하고 localStorage에 영구 저장하지 않는다.
                isTabsEnabled = false;
                saveTabsToDOM();
                updateTabsContainerVisibility();
                updateDefaultIframePosition();
                return;
            }

            let tabsEnabledFromStorage = null;
            try {
                const te = localStorage.getItem('tabsEnabled');
                if (te !== null) tabsEnabledFromStorage = te === 'true';
            } catch { }

            if (tabsEnabledFromStorage === false) {
                updateTabsContainerVisibility();
                updateDefaultIframePosition();
                return;
            }

            syncTabsState();
            if (isMobile() || !isTabsEnabled) {
                updateTabsContainerVisibility();
                updateDefaultIframePosition();
                return;
            }

            cleanupTabsContainers();
            if (!document.getElementById('tabs-container')) createTabsUI();
            updateTabsContainerVisibility();
            updateDefaultIframePosition();

            // [핵심] 여기서도 일관된 getTabId 사용!
            const tabId = getTabId(to);
            const existingTab = tabs.find(t => t.id === tabId);

            if (!existingTab) {
                const pageLabel = getPageLabel(to);
                // [핵심] skipPageLoad를 true로 보내서 라우터 핑퐁 끊기
                // [RC2] addTab()가 내부에서 setActiveTab→renderTabs·저장·iframe 표시를 모두 수행하므로
                //       기존의 setTimeout 재렌더 블록(중복 렌더 + setTimeout)을 제거하고 표시만 idempotent하게 보장.
                addTab({ id: tabId, label: pageLabel, href: to }, { skipPageLoad: true });
                if (!getTabIframe(tabId)) createTabIframe(tabId, to);
                showTabIframe(tabId);
            } else {
                // [RC2] setActiveTab()가 renderTabs·saveTabsToDOM·saveTabsToStorage를 이미 수행하므로 중복 호출 제거.
                setActiveTab(tabId, { skipPageLoad: true });
                if (!getTabIframe(tabId)) createTabIframe(tabId, to);
                showTabIframe(tabId);
            }
        });

        document.addEventListener('routeChangeComplete', function (e) {
            const { route } = e.detail;
            if (!route) return;

            if (isMobile()) {
                // [RC4] 일시적 isMobile 판정은 런타임만 비활성화하고 localStorage에 영구 저장하지 않는다.
                isTabsEnabled = false;
                saveTabsToDOM();
                updateTabsContainerVisibility();
                updateDefaultIframePosition();
                return;
            }

            syncTabsState();

            if (isMobile() || !isTabsEnabled) {
                updateTabsContainerVisibility();
                updateDefaultIframePosition();
                showTabIframe('Dashboard');
                return;
            }

            if (isTabsEnabled) {
                if (!document.getElementById('tabs-container')) createTabsUI();
                updateTabsContainerVisibility();
                renderTabs();

                if (activeTabId && activeTabId !== 'Dashboard') {
                    showTabIframe(activeTabId);
                    setTimeout(() => {
                        showTabIframe(activeTabId);
                        if (!getTabIframe(activeTabId)) {
                            const activeTab = tabs.find(t => t.id === activeTabId);
                            if (activeTab) {
                                createTabIframe(activeTabId, activeTab.href);
                                showTabIframe(activeTabId);
                            }
                        }
                    }, 100);
                }
                saveTabsToDOM();
                saveTabsToStorage();
            } else {
                updateTabsContainerVisibility();
                updateDefaultIframePosition();
                saveTabsToDOM();
            }
        });

        window.__tabManagerRouterListenersSetup = true;
    }

    function setupEventListeners() {
        if (eventListenersSetup) return;

        setupRouterEventListeners();
        setupScrollButtonListeners();
        setupTabsActionMenuListeners();

        let resizeTimeout = null;
        let previousMobileState = isMobile();

        window.addEventListener('resize', function () {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(function () {
                const currentMobileState = isMobile();
                if (previousMobileState !== currentMobileState) {
                    if (currentMobileState) {
                        try {
                            if (!localStorage.getItem('desktopTabsEnabled')) {
                                localStorage.setItem('desktopTabsEnabled', String(isTabsEnabled));
                            } else {
                                localStorage.setItem('desktopTabsEnabled', String(isTabsEnabled));
                            }
                        } catch { }

                        isTabsEnabled = false;
                        try { localStorage.setItem('tabsEnabled', 'false'); } catch { }

                        syncTabsState();

                        tabIframes.forEach((iframe, tabId) => {
                            if (iframe && iframe.style) {
                                iframe.style.display = 'none';
                                iframe.style.visibility = 'hidden';
                                iframe.style.opacity = '0';
                            }
                        });

                        const defaultIframe = document.getElementById('main-content-iframe');
                        if (defaultIframe && defaultIframe.style) {
                            defaultIframe.style.position = 'relative';
                            defaultIframe.style.display = 'block';
                            defaultIframe.style.zIndex = '1';
                        }

                        saveTabsToDOM();
                        updateTabsContainerVisibility();
                        updateDefaultIframePosition();

                        document.dispatchEvent(new CustomEvent('tabsStateChanged', { detail: { isTabsEnabled: false } }));
                    } else {
                        try {
                            const desktopTabsState = localStorage.getItem('desktopTabsEnabled');
                            if (desktopTabsState !== null) {
                                isTabsEnabled = desktopTabsState === 'true';
                                localStorage.setItem('tabsEnabled', desktopTabsState);
                            } else {
                                isTabsEnabled = true;
                                localStorage.setItem('tabsEnabled', 'true');
                                localStorage.setItem('desktopTabsEnabled', 'true');
                            }
                        } catch {
                            isTabsEnabled = true;
                            try {
                                localStorage.setItem('tabsEnabled', 'true');
                                localStorage.setItem('desktopTabsEnabled', 'true');
                            } catch { }
                        }

                        syncTabsState();
                        updateTabsContainerVisibility();
                        updateDefaultIframePosition();

                        if (isTabsEnabled) {
                            ensureHomeTab();
                            renderTabs();
                            if (activeTabId) showTabIframe(activeTabId);
                        } else {
                            renderTabs();
                        }

                        saveTabsToDOM();
                        document.dispatchEvent(new CustomEvent('tabsStateChanged', { detail: { isTabsEnabled } }));
                    }
                    previousMobileState = currentMobileState;
                }
            }, 150);
        });

        document.addEventListener('themeChanged', function (e) {
            const theme = e.detail?.theme;
            if (!theme || !window.ThemeManager) return;

            tabIframes.forEach((iframe, tabId) => {
                if (iframe && window.ThemeManager.applyThemeToIframeContent) {
                    try { window.ThemeManager.applyThemeToIframeContent(iframe, theme); } catch (e) { }
                }
            });

            const defaultIframe = document.getElementById('main-content-iframe');
            if (defaultIframe && window.ThemeManager.applyThemeToIframeContent) {
                try { window.ThemeManager.applyThemeToIframeContent(defaultIframe, theme); } catch (e) { }
            }
        });

        document.addEventListener('sidebarStateChanged', function (e) {
            if (isTabsEnabled && activeTabId !== null && activeTabId !== undefined) {
                const activeTabExists = tabs.find(t => t.id === activeTabId);
                if (activeTabExists) {
                    renderTabs();
                } else {
                    if (tabs.length > 0) {
                        const homeTab = tabs.find(t => t.id === 'Dashboard');
                        if (homeTab) setActiveTab('Dashboard');
                        else {
                            activeTabId = tabs[0].id;
                            renderTabs();
                        }
                    }
                }
            }
        });

        document.addEventListener('keydown', e => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'w' && !e.shiftKey) {
                e.preventDefault();
                if (activeTabId && activeTabId !== 'Dashboard') removeTab(activeTabId);
            }
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'W') {
                e.preventDefault();
                removeAllTabs();
            }
            if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
                const num = parseInt(e.key);
                if (num >= 1 && num <= 9) {
                    e.preventDefault();
                    const t = tabs[num - 1];
                    if (t && t.id !== activeTabId) {
                        setActiveTab(t.id);
                        if (window.Router && window.Router.navigate) {
                            window.Router.navigate(t.href, { pushState: true, skipAnimation: true });
                        }
                    }
                }
            }
        });
        eventListenersSetup = true;
    }

    // [수정] Router 역호출 차단 및 ID 일관화
    function handlePageNavigation(url) {
        if (!isTabsEnabled) return;
        ensureHomeTab();

        if (url.includes('/Account/Login')) return;

        const tabId = getTabId(url);

        if (tabId === 'Dashboard') {
            setActiveTab('Dashboard');
            renderTabs();
            saveTabsToDOM();
            saveTabsToStorage();
            return;
        }

        const existingTab = tabs.find(t => t.id === tabId);

        if (!existingTab) {
            const pageLabel = getPageLabel(url);
            addTab({ id: tabId, label: pageLabel, href: url }, { skipPageLoad: true });
            if (!getTabIframe(tabId)) createTabIframe(tabId, url);
            setActiveTab(tabId, { skipPageLoad: true });
            showTabIframe(tabId);
        } else {
            setActiveTab(tabId, { skipPageLoad: true });
            showTabIframe(tabId);
        }
    }

    return {
        init: function () {
            if (isInIframe()) return;

            setupTabsContainerObserver();
            setupRouterEventListeners();

            function initWithShell() {
                const shell = getMainWrapper();
                if (!shell) {
                    // [정리] 재귀 setTimeout 폴링(최대 50회) → 비재귀 waitFor(MutationObserver) 1회 재진입
                    waitFor(() => !!getMainWrapper(), initWithShell, { timeoutMs: 5000 });
                    return;
                }

                createTabsUI();
                const dom = loadTabsFromDOM();
                const mobileMode = isMobile();

                try {
                    const te = localStorage.getItem('tabsEnabled');
                    if (mobileMode) {
                        try {
                            if (!localStorage.getItem('desktopTabsEnabled')) {
                                const currentState = te !== null ? te === 'true' : (dom?.isTabsEnabled ?? true);
                                localStorage.setItem('desktopTabsEnabled', String(currentState));
                            }
                        } catch { }
                        isTabsEnabled = false;
                        try { localStorage.setItem('tabsEnabled', 'false'); } catch { }
                    } else {
                        isTabsEnabled = te !== null ? te === 'true' : (dom?.isTabsEnabled ?? true);
                        if (te === null) {
                            try {
                                localStorage.setItem('tabsEnabled', String(isTabsEnabled));
                                localStorage.setItem('desktopTabsEnabled', String(isTabsEnabled));
                            } catch { }
                        } else {
                            try { localStorage.setItem('desktopTabsEnabled', te); } catch { }
                        }
                    }
                } catch {
                    try {
                        const te = localStorage.getItem('tabsEnabled');
                        if (mobileMode) {
                            isTabsEnabled = false;
                            try { localStorage.setItem('tabsEnabled', 'false'); } catch { }
                        } else {
                            if (te !== null) isTabsEnabled = te === 'true';
                            else {
                                isTabsEnabled = dom?.isTabsEnabled ?? true;
                                try { localStorage.setItem('tabsEnabled', String(isTabsEnabled)); } catch { }
                            }
                        }
                    } catch {
                        isTabsEnabled = mobileMode ? false : true;
                    }
                }

                if (isTabsEnabled) {

                    try { localStorage.removeItem('tabsState'); } catch { }

                    tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }];
                    activeTabId = 'Dashboard';
                    tabHistory = [];

                    /*const loaded = loadTabsFromStorage();
                    if (loaded?.tabs?.length) {
                        tabs = loaded.tabs;
                        activeTabId = getTabId(loaded.activeTabId); // 안전 장치
                        tabHistory = loaded.tabHistory || [];
                    } else if (dom?.tabs?.length) {
                        tabs = dom.tabs;
                        activeTabId = getTabId(dom.activeTabId);
                    } else {
                        const cp = getCurrentPage();
                        const tabId = getTabId(cp);
                        if (tabId === 'Dashboard') {
                            tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }];
                            activeTabId = 'Dashboard';
                        } else {
                            tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }, { id: tabId, label: getPageLabel(cp), href: cp }];
                            activeTabId = tabId;
                            tabHistory = ['Dashboard'];
                        }
                    }*/

                    // [수정] 복원된 탭들의 ID도 안전하게 한번 더 포맷팅
                    tabs.forEach(tab => { tab.id = getTabId(tab.href || tab.id); });
                    ensureHomeTab();

                    if (tabs.length === 1 && tabs[0].id === 'Dashboard') {
                        const iframesToRemove = [];
                        tabIframes.forEach((iframe, id) => {
                            if (id !== 'Dashboard') iframesToRemove.push(id);
                        });
                        iframesToRemove.forEach(id => removeTabIframe(id));

                        const mainContent = document.getElementById('main-content');
                        if (mainContent) {
                            const tabIframesInDOM = mainContent.querySelectorAll('iframe[id^="tab-"]');
                            tabIframesInDOM.forEach(iframe => {
                                if (iframe.id !== 'main-content-iframe') {
                                    try {
                                        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
                                        else iframe.remove();
                                    } catch (e) { }
                                }
                            });
                        }
                    }

                    tabs.forEach(tab => {
                        if (!getTabIframe(tab.id)) createTabIframe(tab.id, tab.href);
                    });

                    updateDefaultIframePosition();
                } else {
                    tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }];
                    activeTabId = 'Dashboard';
                    updateDefaultIframePosition();
                    tabIframes.forEach((iframe, id) => {
                        if (iframe && iframe.style && id !== 'Dashboard') iframe.style.display = 'none';
                    });
                }
                saveTabsToDOM();
                saveTabsToStorage();
                renderTabs();
                setupEventListeners();

                if (isTabsEnabled) {
                    function ensureActiveTabIframe() {
                        if (!activeTabId) return;
                        const activeTab = tabs.find(t => t.id === activeTabId);
                        if (!activeTab) return;

                        const tabIframe = getTabIframe(activeTabId);
                        if (!tabIframe) createTabIframe(activeTabId, activeTab.href);
                        showTabIframe(activeTabId);

                        const iframe = getTabIframe(activeTabId);
                        if (iframe && (!iframe.src || iframe.src === 'about:blank' || iframe.src === '')) {
                            if (window.Router && window.Router.navigate) {
                                window.Router.navigate(activeTab.href, { pushState: false, skipAnimation: true, tabId: activeTabId });
                            }
                        }
                    }

                    function ensureTabsVisible() {
                        let box = document.getElementById('tabs-container');
                        if (!box) {
                            createTabsUI();
                            box = document.getElementById('tabs-container');
                        }

                        if (box) {
                            updateTabsContainerVisibility();
                            if (tabs.length === 0) {
                                tabs = [{ id: 'Dashboard', label: 'Dashboard', href: '/Home/Dashboard' }];
                                activeTabId = 'Dashboard';
                                ensureHomeTab();
                                saveTabsToDOM();
                                saveTabsToStorage();
                                renderTabs();
                            }
                            ensureActiveTabIframe();
                        } else {
                            // [정리] 재귀 setTimeout 폴링(최대 30회) → 비재귀 waitFor(MutationObserver) 1회 재진입
                            waitFor(() => !!document.getElementById('tabs-container'), ensureTabsVisible, { timeoutMs: 3000 });
                        }
                    }

                    ensureTabsVisible();
                    setTimeout(() => {
                        if (isTabsEnabled) {
                            updateTabsContainerVisibility();
                            renderTabs();
                            ensureActiveTabIframe();
                        }
                    }, 300);
                }

                setTimeout(() => {
                    document.dispatchEvent(new CustomEvent('tabsStateChanged', { detail: { isTabsEnabled } }));
                }, 100);

                if (isTabsEnabled) {
                    setTimeout(markAppShellLayoutReady, 380);
                } else {
                    queueMicrotask(markAppShellLayoutReady);
                }
            }
            initWithShell();
        },
        addTab,
        removeTab,
        setActiveTab,
        removeAllTabs,
        removeOtherTabs,
        toggleTabs,
        isTabsEnabled: () => isTabsEnabled,
        handlePageNavigation,
        saveTabsToDOM,
        saveTabsToStorage,
        getDebugState: () => ({ tabs, activeTabId, isTabsEnabled, tabCount: tabs.length }),
        resolveTabId: (url) => getTabId(url),
        ensureTabsBarVisible: () => updateTabsContainerVisibility(),
        createTabsUI,
        ensureTabsBarStructure,
        updateTabsContainerVisibility,
        getTabIframe,
        createTabIframe,
        showTabIframe
    };
})();

window.TabManager = TabManager;

// 탭 상태 즉시 적용
(() => {
    try {
        const html = document.documentElement;
        if (!html) return;
        let en = html.getAttribute('data-tabs-enabled');
        if (!en) {
            try {
                en = localStorage.getItem('tabsEnabled');
                html.setAttribute('data-tabs-enabled', en !== null ? en : 'true');
            } catch {
                html.setAttribute('data-tabs-enabled', 'true');
            }
        }

        let box = document.getElementById('tabs-container');
        if (!box && window.TabManager && window.TabManager.init) {
            setTimeout(() => {
                box = document.getElementById('tabs-container');
                if (box) {
                    if (window.TabManager.ensureTabsBarStructure) window.TabManager.ensureTabsBarStructure();
                    if (window.TabManager.updateTabsContainerVisibility) window.TabManager.updateTabsContainerVisibility();
                    return;
                }
                if (window.TabManager && window.TabManager.createTabsUI) window.TabManager.createTabsUI();
                box = document.getElementById('tabs-container');
                if (box && window.TabManager && window.TabManager.updateTabsContainerVisibility) {
                    window.TabManager.updateTabsContainerVisibility();
                }
            }, 100);
        }
        if (box && window.TabManager) {
            if (window.TabManager.ensureTabsBarStructure) window.TabManager.ensureTabsBarStructure();
            if (window.TabManager.updateTabsContainerVisibility) window.TabManager.updateTabsContainerVisibility();
        }
    } catch { }
})();