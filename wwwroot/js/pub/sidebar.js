/**
 * 사이드바 관리 모듈 (DevExtreme 위젯 기반)
 * - DevExtreme dxDrawer와 dxMenu 사용
 * - 상태 관리는 DevExtreme의 stateStoring 및 selectedItemKeys 사용
 * - Router와 상태 동기화 (단일 진실 공급원 패턴)
 * - 헤더의 사이드바 토글 버튼을 통해 항상 "접힘" <-> "펼침" 모드가 서로 토글된다.
 *
 * 접힘 모드에서 dxMenu 서브는 기본 클릭(onClick)으로 열림 — setCollapsedSubmenuInteractionMode 로 호버 전환 가능
 * 대메뉴(자식 있는 항목) 클릭: document 의 'sidebarMenuGroupItemClick' 및 addMenuGroupItemClickListener
 */

const SidebarManager = (function () {
    'use strict';

    let drawerInstance = null;
    let menuInstance = null; // DevExtreme dxMenu 인스턴스
    let menuDataCache = null; // dxMenu dataSource 캐시 (lazy 렌더링 보완용)
    let isInitialized = false;
    let activePopover = null; // 현재 활성화된 팝오버
    let popoverTimeout = null; // 팝오버 자동 숨김 타이머
    let isCreatingMenuInstance = false; // dxMenu 인스턴스 생성 중 플래그 (충돌 방지)
    let menuInstanceDisposePromise = null; // dispose 진행 중 Promise (충돌 방지)
    let menuSearchQuery = ''; // 사이드바 메뉴 검색어
    let menuSearchDebounceTimer = null;

    // [정리] 개발자 가이드(setTimeout·재귀 지양) 공용 유틸 ──────────────────────────────────
    // 조건이 참이 될 때까지 "비재귀"로 대기 후 1회 실행 (재귀 setTimeout 폴링 대체).
    // 이미 참이면 즉시 실행, 아니면 MutationObserver로 감지(폴링/재귀 없음) + 단일 타임아웃 안전장치.
    const waitFor = (check, onReady, { timeoutMs = 3000 } = {}) => {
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
        timer = setTimeout(() => { if (!done) finish(); }, timeoutMs); // 단일 안전장치(재귀 아님)
    };
    // ────────────────────────────────────────────────────────────────────────────────────
    // 사용자가 수동으로 "접은" 아코디언은 강제 펼침 로직에서 예외 처리
    // (route 변경 시에는 초기화되어 새 화면에서는 다시 자동 펼침이 동작)
    const userCollapsedMenuToggles = new Set();

    // ---------------------------------------------------------------------------
    // 접힘(collapsed)일 때 dxMenu 서브는 기본 클릭(onClick). 펼침은 인라인 아코디언이라 onHover 유지.
    // 대메뉴(그룹) 클릭: 커스텀 리스너 + document CustomEvent 로 외부 연동
    // ---------------------------------------------------------------------------
    /** @type {'onClick'|'onHover'} */
    let collapsedSubmenuInteractionMode = 'onClick';
    const menuGroupItemClickListeners = new Set();

    /**
     * 대메뉴(자식 items 보유) 클릭 시 알림 — 등록 리스너와 sidebarMenuGroupItemClick 에 동일 payload 전달
     * @param {object} payload { source, itemData?, sidebarMode, originalEvent?, toggleId? }
     */
    function emitMenuGroupItemClick(payload) {
        if (!payload || typeof payload !== 'object') return;
        try {
            document.dispatchEvent(new CustomEvent('sidebarMenuGroupItemClick', { detail: payload, bubbles: true }));
        } catch (err) {
            /* ignore */
        }
        menuGroupItemClickListeners.forEach(function (listener) {
            try {
                listener(payload);
            } catch (e) {
                console.error('[SidebarManager] menuGroupItemClick listener error:', e);
            }
        });
    }

    /**
     * 현재 사이드바 모드에 맞는 dxMenu 서브 표시 방식 (생성 시와 option 갱신 시 공통)
     */
    function getDxMenuSubmenuModesForCurrentSidebar() {
        const mode = getSidebarDisplayMode();
        if (mode === 'collapsed' && collapsedSubmenuInteractionMode === 'onClick') {
            return { showFirstSubmenuMode: 'onClick', showSubmenuMode: 'onClick' };
        }
        return { showFirstSubmenuMode: 'onHover', showSubmenuMode: 'onHover' };
    }

    /**
     * 생성된 dxMenu 인스턴스에 서브 오픈 방식만 반영 (setCollapsedSubmenuInteractionMode 호출 시)
     */
    function applyDxMenuSubmenuModesToInstance() {
        if (!menuInstance || typeof menuInstance.option !== 'function') return;
        try {
            const modes = getDxMenuSubmenuModesForCurrentSidebar();
            menuInstance.option(modes);
        } catch (e) {
            console.warn('[SidebarManager] dxMenu 서브메뉴 모드 적용 실패:', e);
        }
    }

    // 접힘(dxMenu)/펼침(커스텀) 모드 전환 시에도 active가 유지되도록 현재 라우트 key를 저장
    const ACTIVE_ROUTE_STORAGE_KEY = 'sidebarActiveRouteKey';
    let lastActiveRouteKey = null;

    function setLastActiveRouteKey(key) {
        if (!key) return;
        lastActiveRouteKey = key;
        try {
            localStorage.setItem(ACTIVE_ROUTE_STORAGE_KEY, String(key));
        } catch (e) { }
    }

    function getLastActiveRouteKey() {
        if (lastActiveRouteKey) return lastActiveRouteKey;
        try {
            const v = localStorage.getItem(ACTIVE_ROUTE_STORAGE_KEY);
            if (v) lastActiveRouteKey = v;
        } catch (e) { }
        return lastActiveRouteKey;
    }

    // -----------------------------
    // Shared helpers (logic-only)
    // -----------------------------
    function findItemByKey(items, key) {
        if (!items || !items.length) return null;
        for (const it of items) {
            if (!it) continue;
            if (it.key === key) return it;
            if (it.items && it.items.length) {
                const child = findItemByKey(it.items, key);
                if (child) return child;
            }
        }
        return null;
    }

    function findPathByHref(items, targetNormalized) {
        if (!items || !items.length) return null;
        for (const it of items) {
            const hrefNorm = it && it.href ? normalizeUrlForMatch(it.href) : '';
            if (hrefNorm && hrefNorm === targetNormalized) {
                return [it];
            }
            if (it.items && it.items.length) {
                const childPath = findPathByHref(it.items, targetNormalized);
                if (childPath) return [it, ...childPath];
            }
        }
        return null;
    }

    function getMenuToggleFromMenuItem($menuItem) {
        if (!$menuItem || !$menuItem.length) return null;
        // 대메뉴/중메뉴 버튼은 data-menu-toggle="dx-<key>" 형태
        const btn =
            $menuItem.find('> .dx-menu-item-wrapper button.sidebar-menu-link[data-menu-toggle]').first()[0] ||
            $menuItem.find('button.sidebar-menu-link[data-menu-toggle]').first()[0] ||
            null;
        return btn ? btn.getAttribute('data-menu-toggle') : null;
    }

    /**
     * Lucide 아이콘 AST를 SVG 문자열로 변환하는 헬퍼 함수
     */
    function iconASTToSVG(iconAST, size = 20, color = 'currentColor', className = '') {
        if (!iconAST || !Array.isArray(iconAST)) return '';

        let svg = `<svg width="${size}" height="${size}" fill="none" viewBox="0 0 24 24" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
        if (className) {
            svg += ` class="${className}"`;
        }
        svg += '>';

        iconAST.forEach(element => {
            if (Array.isArray(element) && element.length >= 2) {
                const [tag, attrs] = element;
                let elementStr = `<${tag}`;

                if (attrs && typeof attrs === 'object') {
                    Object.keys(attrs).forEach(key => {
                        const value = attrs[key];
                        elementStr += ` ${key}="${value}"`;
                    });
                }

                elementStr += ' />';
                svg += elementStr;
            }
        });

        svg += '</svg>';
        return svg;
    }

    /**
     * Lucide 아이콘을 SVG 문자열로 변환하는 헬퍼 함수
     */
    function createLucideIcon(iconName, size = 20, color = 'currentColor', className = '') {
        if (typeof lucide === 'undefined' || !lucide.icons || !lucide.icons[iconName]) {
            console.warn(`Lucide 아이콘 "${iconName}"을 찾을 수 없습니다.`);
            return '';
        }

        const iconAST = lucide.icons[iconName];
        if (!iconAST) return '';

        return iconASTToSVG(iconAST, size, color, className);
    }

    /**
     * 네비게이션 메뉴 데이터 가져오기 (bootstrap-layout 호환 형식)
     */
    function getNavItems() {
        /*return [
          {
            label: '대시보드',
            href: 'main.html',
            icon: () => createLucideIcon('Home', 20, 'currentColor', 'sidebar-menu-icon')
          },
          {
            label: '퍼블리싱',
            href: '#',
            icon: () => createLucideIcon('FileText', 20, 'currentColor', 'sidebar-menu-icon'),
            children: [
              { label: '퍼블리싱 샘플', href: 'published.html' },
              { label: 'DevExtreme 폼', href: 'devextreme-forms.html' }
            ]
          },
          {
            label: '환경설정',
            href: '#',
            icon: () => createLucideIcon('Settings', 20, 'currentColor', 'sidebar-menu-icon'),
            children: [
              { label: '시스템 관리', href: 'system-management.html' },
              { label: '시스템별 메뉴 관리', href: 'system-menu-management.html' },
              { label: '시스템별 화면 관리', href: 'system-screen-management.html' },
              { label: '시스템 공통코드', href: 'system-common-code.html' },
              { label: '고객사 관리', href: 'customer-management.html' },
              { label: '고객사별 시스템 관리', href: 'customer-system-management.html' }
            ]
          },
          {
            label: '클라우드 운영',
            href: '#',
            icon: () => createLucideIcon('Cloud', 20, 'currentColor', 'sidebar-menu-icon'),
            children: [
              { label: '사용자 관리', href: 'user-management.html' },
              { label: '공통코드 관리', href: 'common-code-management.html' },
              { label: '권한관리', href: 'permission-management.html' },
              { label: '추가필드 관리', href: 'additional-field-management.html' }
            ]
          }
        ];*/
        window['wjw_menus'] = [];

        $.extend({

            xResponse: function (strURL) {

                var retValue = null;

                jQuery.ajaxSettings.traditional = true;

                //jQuery ajax
                $.ajax({

                    url: encodeURI(strURL),
                    type: 'POST',
                    contentType: "application/json; charset=utf-8",
                    async: false,
                    success: function (result) {
                        retValue = result;
                    },
                    error: function (msg) {
                        retValue.ResponseCode = "-1";
                        retValue.ResponseMessage = msg;
                    }

                });

                return retValue;
            }
        });

        var rData = $.xResponse("/Home/Menu");

        if (isEmpty(rData.ResponseCode)) {
            window['wjw_menus'].push({
                label: '대시보드',
                href: '/Home/Dashboard',
                icon: () => createLucideIcon('Home', 20, 'currentColor', 'sidebar-menu-icon')
            });

            rData.forEach(function (x) {
                var menuobj = {
                    label: x.text,
                    href: !x.url ? '#' : x.url,
                    icon: () => createLucideIcon(x.icon.replace(/ |nav\-icon/gi, ''), 20, 'currentColor', 'sidebar-menu-icon') //x.icon
                };
                if (x.children.length) {
                    menuobj['children'] = [];
                    x.children.forEach(function (m) {
                        if (m.url) {
                            if (m.children.length) {
                                var d_obj = {
                                    label: m.text,
                                    href: m.url,
                                    children: []
                                };
                                m.children.forEach(function (m1) {
                                    d_obj.children.push({
                                        label: m1.text,
                                        href: m1.url
                                    });
                                });
                                menuobj['children'].push(d_obj);
                            }
                            else {
                                menuobj['children'].push({
                                    label: m.text,
                                    href: m.url
                                });
                            }
                        }
                        else if (m.children.length) {
                            var d_objs = {
                                label: m.text,
                                href: m.url,
                                children: []
                            };
                            m.children.forEach(function (m1) {
                                d_objs.children.push({
                                    label: m1.text,
                                    href: m1.url
                                });
                            });
                            menuobj['children'].push(d_objs);
                        }
                    });
                }
                window['wjw_menus'].push(menuobj);
            });
        }

        return window['wjw_menus'];
    }

    function normalizeMenuSearchTerm(query) {
        return String(query || '').trim().toLowerCase();
    }

    /**
     * 검색어에 맞는 메뉴만 남기기 (부모는 자식 매칭 시 유지)
     */
    function filterNavItems(items, query) {
        const term = normalizeMenuSearchTerm(query);
        if (!term || !Array.isArray(items)) {
            return items || [];
        }

        function filterList(list) {
            const result = [];
            list.forEach(function (item) {
                const label = String(item.label || '').toLowerCase();
                const selfMatch = label.includes(term);
                const hasChildren = item.children && item.children.length > 0;

                if (hasChildren) {
                    const filteredChildren = filterList(item.children);
                    if (selfMatch) {
                        result.push(Object.assign({}, item));
                    } else if (filteredChildren.length > 0) {
                        result.push(Object.assign({}, item, { children: filteredChildren }));
                    }
                } else if (selfMatch) {
                    result.push(Object.assign({}, item));
                }
            });
            return result;
        }

        return filterList(items);
    }

    function getFilteredNavItems() {
        return filterNavItems(getNavItems(), menuSearchQuery);
    }

    /**
     * autocomplete용 메뉴 라벨 수집
     */
    function collectMenuSearchSuggestions(items, pathLabels) {
        const paths = pathLabels || [];
        const suggestions = [];

        (items || []).forEach(function (item) {
            const label = String(item.label || '').trim();
            if (!label) return;

            const currentPath = paths.concat(label);
            suggestions.push({
                label: label,
                path: currentPath.join(' > ')
            });

            if (item.children && item.children.length > 0) {
                suggestions.push.apply(
                    suggestions,
                    collectMenuSearchSuggestions(item.children, currentPath)
                );
            }
        });

        return suggestions;
    }

    function escapeMenuSearchHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/"/g, '&quot;');
    }

    function updateMenuSearchSuggestions(partial) {
        const datalist = document.getElementById('sidebarMenuSearchSuggestions');
        if (!datalist) return;

        const term = normalizeMenuSearchTerm(partial);
        const all = collectMenuSearchSuggestions(getNavItems());
        const seen = new Set();
        const matched = [];

        all.forEach(function (entry) {
            if (!entry.label || seen.has(entry.label)) return;
            if (!term || entry.label.toLowerCase().includes(term)) {
                seen.add(entry.label);
                matched.push(entry);
            }
        });

        datalist.innerHTML = matched
            .map(function (entry) {
                return '<option value="' + escapeMenuSearchHtml(entry.label) + '">' +
                    escapeMenuSearchHtml(entry.path) + '</option>';
            })
            .join('');
    }

    function expandAllVisibleMenuGroups() {
        if (!menuSearchQuery || typeof window.$ === 'undefined') return;

        const menuContainer = getMenuContainer();
        if (!menuContainer) return;

        window.$(menuContainer)
            .find('.sidebar-menu-custom .dx-menu-item-has-submenu, .sidebar-menu-dx .dx-menu-item-has-submenu')
            .each(function () {
                expandMenuItem(window.$(this), false);
            });
    }

    function applyMenuSearchFilter(query) {
        menuSearchQuery = String(query || '').trim();
        updateMenuSearchSuggestions(menuSearchQuery);

        const clearBtn = document.getElementById('sidebarMenuSearchClear');
        if (clearBtn) {
            clearBtn.hidden = !menuSearchQuery;
        }

        const currentPage = getCurrentPageFromRouter() || getCurrentPage();
        safeDisposeMenuInstance().then(function () {
            renderMenu(currentPage, true);
            if (menuSearchQuery) {
                setTimeout(expandAllVisibleMenuGroups, 200);
            }
        });
    }

    function renderSidebarMenuSearch() {
        return `
      <div class="sidebar-menu-search" id="sidebarMenuSearchContainer">
        <label for="sidebarMenuSearchInput" class="visually-hidden">메뉴 검색</label>
        <div class="sidebar-menu-search-field">
          <span class="sidebar-menu-search-icon" aria-hidden="true">
            ${createLucideIcon('Search', 16, '#9ca3af')}
          </span>
          <input type="text"
                 id="sidebarMenuSearchInput"
                 class="sidebar-menu-search-input"
                 role="searchbox"
                 list="sidebarMenuSearchSuggestions"
                 placeholder="메뉴 검색"
                 autocomplete="off"
                 aria-label="메뉴 검색"
                 aria-controls="menu" />
          <button type="button"
                  id="sidebarMenuSearchClear"
                  class="sidebar-menu-search-clear"
                  aria-label="검색어 지우기"
                  title="검색어 지우기"
                  hidden>
            ${createLucideIcon('X', 14, '#9ca3af')}
          </button>
        </div>
        <datalist id="sidebarMenuSearchSuggestions"></datalist>
      </div>
    `;
    }

    function initSidebarMenuSearch() {
        const input = document.getElementById('sidebarMenuSearchInput');
        if (!input) {
            setTimeout(initSidebarMenuSearch, 100);
            return;
        }
        if (input._sidebarMenuSearchBound) {
            updateMenuSearchSuggestions(input.value);
            return;
        }
        input._sidebarMenuSearchBound = true;

        if (menuSearchQuery && input.value !== menuSearchQuery) {
            input.value = menuSearchQuery;
        }
        updateMenuSearchSuggestions(input.value);

        const clearBtn = document.getElementById('sidebarMenuSearchClear');
        if (clearBtn) {
            clearBtn.hidden = !input.value.trim();
            clearBtn.addEventListener('click', function () {
                input.value = '';
                applyMenuSearchFilter('');
                input.focus();
            });
        }

        input.addEventListener('input', function () {
            const value = input.value;
            updateMenuSearchSuggestions(value);
            if (clearBtn) clearBtn.hidden = !value.trim();

            if (menuSearchDebounceTimer) clearTimeout(menuSearchDebounceTimer);
            menuSearchDebounceTimer = setTimeout(function () {
                if (normalizeMenuSearchTerm(value) !== normalizeMenuSearchTerm(menuSearchQuery)) {
                    applyMenuSearchFilter(value);
                }
            }, 200);
        });

        input.addEventListener('change', function () {
            if (menuSearchDebounceTimer) clearTimeout(menuSearchDebounceTimer);
            applyMenuSearchFilter(input.value);
        });

        input.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                input.value = '';
                applyMenuSearchFilter('');
                if (clearBtn) clearBtn.hidden = true;
            }
        });
    }

    /**
    회사 선택 (관계사업장) 콤보
     */
    function renderCompanySelect() {
        if (isMobile()) {
            return '';
        }
        
        return `
          <div class="sidebar-company-select" id="companyeSelectBoxContainer">
            <label for="sidebarCompanySelect" class="visually-hidden">회사 선택</label>
            <select id="sidebarCompanySelect" class="form-select form-select-sm sidebar-service-select-control"
                    title="회사 선택" aria-label="회사 선택">
            </select>
          </div>
        `;
    }

    /**
     * 현재 페이지 경로 가져오기
     */
    function getCurrentPage() {
        const path = window.location.pathname;
        const page = path.split('/').pop() || 'main.html';
        return page;
    }

    /**
     * URL 매칭 (개선된 버전 - 파일명 비교 및 정규화)
     */
    function matchUrl(href, targetUrl) {
        if (!href || !targetUrl) return false;

        // 정확히 일치하는 경우
        if (href === targetUrl) return true;

        // 정규화 함수
        function normalize(urlStr) {
            if (!urlStr) return 'main.html';
            let normalized = urlStr.trim();
            // 앞뒤 슬래시 제거
            normalized = normalized.replace(/^\/+|\/+$/g, '');
            // 전체 경로에서 파일명만 추출
            if (normalized.includes('/')) {
                normalized = normalized.split('/').pop() || normalized;
            }
            // main.html 정규화
            if (normalized === 'main.html' || normalized === '/' || normalized === '' || !normalized) {
                normalized = 'main.html';
            }
            return normalized;
        }

        const hrefNormalized = normalize(href);
        const targetNormalized = normalize(targetUrl);

        // 정규화된 파일명 비교
        return hrefNormalized === targetNormalized;
    }

    /**
     * 활성 링크에 포커스 설정 (통합된 함수)
     */
    function focusActiveLink(activeLink, delay = 0) {
        if (!activeLink) return;

        setTimeout(function () {
            try {
                activeLink.setAttribute('tabindex', '0');
                activeLink.focus();
            } catch (e) {
                console.warn('활성 링크 포커스 설정 실패:', e);
            }
        }, delay);
    }

    /**
     * 활성 메뉴 항목 업데이트
     * 전달된 URL 또는 브라우저 경로를 기준으로 메뉴 활성화
     */
    /**
     * 메뉴 active 상태 업데이트 (DevExtreme dxMenu의 selectedItemKeys 사용)
     */
    // [다중active/RC3] updateMenuActiveState는 네비게이션 1회당 라우터·탭클릭·내부 재시도 등으로 여러 번,
    // 서로 다른 target으로 호출되며 매번 전체 active를 지웠다 다시 칠한다. 이 동시다발 갱신과 잔존 active가
    // "좌측 메뉴 여러 개가 파랗게(active)" 되는 원인이다. 두 단계로 결정적으로 차단한다.
    //   (1) 같은 프레임에 몰린 호출을 requestAnimationFrame으로 1회로 합친다(setTimeout/재귀 미사용).
    //   (2) Core 실행 직후 enforceSingleActive로 현재 라우트와 그 상위 경로 링크만 active로 남긴다.
    let _menuActiveRaf = null;
    let _menuActivePendingUrl;
    let _menuActiveHasPending = false;
    let _lastMenuTarget = null;

    function updateMenuActiveState(url) {
        _menuActivePendingUrl = url;
        _menuActiveHasPending = true;
        if (_menuActiveRaf !== null) return;
        const run = () => {
            _menuActiveRaf = null;
            if (!_menuActiveHasPending) return;
            _menuActiveHasPending = false;
            updateMenuActiveStateCore(_menuActivePendingUrl);
            enforceSingleActive(_lastMenuTarget);
        };
        if (typeof requestAnimationFrame !== 'undefined') {
            _menuActiveRaf = requestAnimationFrame(run);
        } else {
            run(); // rAF 미지원 환경: 즉시 실행 (setTimeout 미사용)
        }
    }

    // [다중active] 현재 라우트(targetPage)에 해당하는 링크와 그 상위(부모) 링크만 active로 남기고
    // 나머지 모든 사이드바 링크의 active를 제거한다. 비동기 경쟁/잔존 active로 여러 개가 파래지는 문제를 결정적으로 차단.
    function enforceSingleActive(targetPage) {
        if (!targetPage) return;
        const norm = (u) => (window.Router && window.Router.normalizeUrl)
            ? window.Router.normalizeUrl(u) : normalizeUrlForMatch(u);
        const target = norm(targetPage);
        const allLinks = Array.from(document.querySelectorAll('.sidebar-menu-link'));
        const keep = new Set();
        allLinks.forEach(link => {
            if (link.tagName !== 'A') return;
            const href = link.getAttribute('href');
            if (!href || href === '#') return;
            if (norm(href) === target) {
                keep.add(link);
                // 상위 부모 체인 링크도 유지(has-active-child 표시) — while 반복(재귀 미사용)
                let parentItem = link.closest('.dx-menu-item-has-submenu');
                while (parentItem) {
                    const parentLink = parentItem.querySelector('.sidebar-menu-link');
                    if (parentLink) keep.add(parentLink);
                    parentItem.classList.add('has-active-child');
                    const up = parentItem.parentElement;
                    parentItem = up ? up.closest('.dx-menu-item-has-submenu') : null;
                }
            }
        });
        // 메뉴에 없는 라우트(일치 0건)면 기존 상태를 건드리지 않는다(안전장치).
        if (keep.size === 0) return;
        allLinks.forEach(link => {
            if (keep.has(link)) return;
            if (link.classList.contains('active')) {
                link.classList.remove('active');
                link.removeAttribute('aria-selected');
            }
            const mi = link.closest('.dx-menu-item');
            if (mi) mi.classList.remove('dx-state-selected');
        });
    }

    function updateMenuActiveStateCore(url) {
        // Router의 normalizeUrl 함수 사용 (동일한 정규화 로직 보장)
        function normalizeUrl(urlStr) {
            if (window.Router && window.Router.normalizeUrl) {
                return window.Router.normalizeUrl(urlStr);
            }
            // Router가 없으면 fallback
            return normalizeUrlForMatch(urlStr);
        }

        // 탭이 활성화되어 있으면 활성화된 탭의 페이지를 우선 사용 (현재 보고 있는 1개만 active)
        let targetPage;
        if (url) {
            // 전달된 URL이 있으면 사용 (Router에서 정규화된 URL 전달)
            targetPage = normalizeUrl(url);
        } else {
            // 탭이 활성화되어 있으면 활성화된 탭의 페이지를 가져오기
            if (window.TabManager && window.TabManager.isTabsEnabled && window.TabManager.isTabsEnabled()) {
                const debugState = window.TabManager.getDebugState ? window.TabManager.getDebugState() : null;
                if (debugState && debugState.activeTabId && debugState.tabs) {
                    const activeTab = debugState.tabs.find(t => t.id === debugState.activeTabId);
                    if (activeTab && activeTab.href) {
                        // 활성화된 탭의 href에서 페이지 추출
                        const filename = activeTab.href;
                        targetPage = normalizeUrl(filename === '/Main/Index' || filename === '/Home/Index' ? '/Home/Dashboard' : filename);
                    } else {
                        // 활성화된 탭이 없으면 Router에서 현재 페이지 가져오기
                        const currentPageFromRouter = getCurrentPageFromRouter();
                        targetPage = normalizeUrl(currentPageFromRouter);
                    }
                } else {
                    // 탭 정보를 가져올 수 없으면 Router에서 현재 페이지 가져오기
                    const currentPageFromRouter = getCurrentPageFromRouter();
                    targetPage = normalizeUrl(currentPageFromRouter);
                }
            } else {
                // 탭이 비활성화되어 있으면 Router에서 현재 페이지 가져오기
                const currentPageFromRouter = getCurrentPageFromRouter();
                targetPage = normalizeUrl(currentPageFromRouter);
            }
        }

        // 모드(접힘/펼침) 전환에도 active 유지: 현재 라우트 key 저장
        setLastActiveRouteKey(targetPage);
        // [다중active] 디바운스 래퍼가 Core 직후 enforceSingleActive에 사용할 현재 타깃 저장
        _lastMenuTarget = targetPage;

        // 펼침 모드(expanded)에서는 dxMenu의 selectedItemKeys를 업데이트하고 커스텀 메뉴에 동기화
        const mode = getSidebarDisplayMode();
        if (mode === 'expanded') {
            // dxMenu의 selectedItemKeys 먼저 업데이트 (상태 관리의 소스)
            if (menuInstance) {
                try {
                    menuInstance.option('selectedItemKeys', [targetPage]);
                } catch (e) {
                    // dxMenu selectedItemKeys 업데이트 오류 (무시)
                }
            }

            // 커스텀 메뉴에 동기화
            const menuContainer = getMenuContainer();
            if (!menuContainer) return;

            // dxMenu 상태를 커스텀 메뉴에 동기화
            if (menuInstance) {
                syncCustomMenuFromDxMenu(targetPage);
            } else {
                // dxMenu가 없으면 직접 처리 (fallback)
                const allLinks = Array.from(menuContainer.querySelectorAll('.sidebar-menu-link'));
                allLinks.forEach(link => {
                    link.classList.remove('active');
                    link.removeAttribute('tabindex');
                    link.removeAttribute('aria-selected');
                });

                const allParentItems = Array.from(menuContainer.querySelectorAll('.dx-menu-item-has-submenu'));
                allParentItems.forEach(item => {
                    item.classList.remove('has-active-child');
                });

                let activeLink = null;
                allLinks.forEach(link => {
                    if (activeLink) return;
                    if (link.tagName !== 'A') return;
                    const href = link.getAttribute('href');
                    if (!href || href === '#') return;
                    const hrefNormalized = normalizeUrl(href);
                    if (hrefNormalized === targetPage || href === targetPage) {
                        link.classList.add('active');
                        link.setAttribute('aria-selected', 'true');
                        activeLink = link;
                    }
                });

                if (activeLink) {
                    try {
                        forceParentActiveAndExpanded(activeLink, { markParentLinkActive: false });
                    } catch (e) { }
                }
            }
            return;
        }

        // 접힘 모드(collapsed)에서는 dxMenu 기반으로 active 처리
        // dxMenu 인스턴스가 없으면 초기화 시도
        if (!menuInstance) {
            renderMenu(targetPage);
            setTimeout(() => {
                updateMenuActiveState(url || targetPage);
            }, 100);
            return;
        }

        // (helper로 분리됨) ensureActivePathSubmenusRendered(targetPage)


        // 활성 링크 찾기
        const menuContainer = getMenuContainer();
        if (!menuContainer) {
            // 재시도
            setTimeout(() => {
                updateMenuActiveState(url);
            }, 100);
            return;
        }

        // 중요: 탭 이동 등으로 서브메뉴 DOM이 아직 렌더링되지 않은 상태면
        // activeLink 자체를 찾을 수 없어서(=링크가 DOM에 없음) 상위 아코디언 자동 펼침이 실패할 수 있다.
        // 따라서 active 탐색 전에 현재 라우트 기준 경로의 서브메뉴 DOM을 먼저 확보한다.
        try {
            ensureActivePathSubmenusRendered(targetPage);
        } catch (e) { }

        let activeLink = null;
        // 접힘 모드에서는 오버레이 내부의 서브메뉴 링크도 포함해야 함
        // document.querySelectorAll을 사용하여 오버레이 내부의 링크도 찾음
        const allLinks = Array.from(document.querySelectorAll('.sidebar-menu-link'));

        // 모든 링크 활성화 해제 (강제로 제거)
        allLinks.forEach(link => {
            link.classList.remove('active');
            link.removeAttribute('tabindex');
            link.removeAttribute('aria-selected');
        });

        // 모든 버튼 메뉴 항목도 active 제거
        const allMenuButtons = Array.from(menuContainer.querySelectorAll('button.sidebar-menu-link[data-menu-toggle]'));
        allMenuButtons.forEach(button => {
            button.classList.remove('active');
            button.removeAttribute('aria-selected');
        });

        // 모든 상위 메뉴의 has-active-child 클래스 제거 (이전 상태 정리)
        const allParentItems = Array.from(menuContainer.querySelectorAll('.dx-menu-item-has-submenu'));
        allParentItems.forEach(item => {
            item.classList.remove('has-active-child');
        });

        // DevExtreme dxMenu의 selectedItemKeys 먼저 초기화 (형제 메뉴 active 방지)
        if (menuInstance) {
            try {
                menuInstance.option('selectedItemKeys', []);
            } catch (e) {
            }
        }

        // 전달된 URL 또는 브라우저 경로로 활성 링크 찾기

        // 정확히 매칭되는 링크만 찾기 (형제 메뉴 active 방지)
        allLinks.forEach((link, index) => {
            const href = link.getAttribute('href');
            if (!href || href === '#') return;

            const hrefNormalized = normalizeUrl(href);

            // 정확히 일치하는 경우만 매칭 (형제 메뉴 active 방지)
            const exactMatch = hrefNormalized === targetPage;
            const hrefExactMatch = href === targetPage;
            const normalizedMatch = normalizeUrl(hrefNormalized) === normalizeUrl(targetPage);
            const matchUrlResult = matchUrl(hrefNormalized, targetPage);

            // 정확히 일치하는 경우만 active 처리 (형제 메뉴 active 방지)
            const isMatch = exactMatch || (hrefExactMatch && hrefNormalized === targetPage) || (normalizedMatch && hrefNormalized === targetPage) || (matchUrlResult && hrefNormalized === targetPage);

            if (isMatch && !activeLink) {
                // 활성 링크 매칭 성공

                // active 클래스 강제 추가
                link.classList.add('active');
                link.setAttribute('aria-selected', 'true');
                activeLink = link;

                // 서브메뉴 내부의 링크인지 확인하고 dx-menu-item에도 dx-state-selected 추가
                const $link = window.$(link);
                const $menuItem = $link.closest('.dx-menu-item');
                if ($menuItem && $menuItem.length) {
                    // 서브메뉴 내부의 링크인지 확인 (인라인 서브메뉴 또는 오버레이 서브메뉴)
                    const isInSubmenu = $menuItem.closest('.dx-menu-item-has-submenu .dx-menu').length > 0 ||
                        $menuItem.closest('.dx-submenu .dx-menu').length > 0 ||
                        $menuItem.closest('.dx-overlay-wrapper .dx-menu').length > 0;
                    if (isInSubmenu) {
                        // dx-menu-item에도 dx-state-selected 클래스 추가 (CSS 선택자 보완)
                        $menuItem.addClass('dx-state-selected');
                    }
                }

                // DOM에 실제로 반영되었는지 확인
                setTimeout(() => {
                    if (!link.classList.contains('active')) {
                        link.classList.add('active');
                        link.setAttribute('aria-selected', 'true');
                        // dx-menu-item에도 dx-state-selected 추가
                        const $linkRetry = window.$(link);
                        const $menuItemRetry = $linkRetry.closest('.dx-menu-item');
                        if ($menuItemRetry && $menuItemRetry.length) {
                            $menuItemRetry.addClass('dx-state-selected');
                        }
                    }
                }, 10);
            }
        });

        // (helpers로 분리됨) forceParentActiveAndExpanded / enforceAllParentMenusActive / enforceTopLevelMenuActive

        // 활성 링크를 찾은 후에만 DevExtreme dxMenu의 selectedItemKeys 설정
        // 정확한 페이지 URL만 포함 (형제 메뉴 active 방지)
        if (activeLink && menuInstance) {
            try {
                menuInstance.option('selectedItemKeys', [targetPage]);

                // 접힘 모드에서 오버레이 내부 서브메뉴 active 적용을 위한 MutationObserver 설정
                const currentMode = getSidebarDisplayMode();
                if (currentMode === 'collapsed') {
                    // 기존 observer가 있으면 제거
                    if (window._sidebarOverlayObserver) {
                        window._sidebarOverlayObserver.disconnect();
                    }

                    // 오버레이가 DOM에 추가될 때 감지하여 active 적용
                    window._sidebarOverlayObserver = new MutationObserver(function (mutations) {
                        mutations.forEach(function (mutation) {
                            mutation.addedNodes.forEach(function (node) {
                                if (node.nodeType === 1) { // Element node
                                    // 오버레이 또는 서브메뉴가 추가되었는지 확인
                                    const overlay = node.classList && (
                                        node.classList.contains('dx-submenu') ||
                                        node.classList.contains('dx-overlay-wrapper') ||
                                        node.querySelector && node.querySelector('.dx-submenu, .dx-overlay-wrapper.dx-submenu')
                                    ) ? node : null;

                                    if (overlay || (node.querySelector && node.querySelector('.dx-submenu, .dx-overlay-wrapper.dx-submenu'))) {
                                        const overlayElement = overlay || node.querySelector('.dx-submenu, .dx-overlay-wrapper.dx-submenu');
                                        if (overlayElement) {
                                            // 오버레이 내부의 모든 링크 확인
                                            setTimeout(() => {
                                                const overlayLinks = overlayElement.querySelectorAll('.sidebar-menu-link');
                                                // 먼저 모든 링크의 active 제거 (현재 보고 있는 1개만 active 되도록)
                                                overlayLinks.forEach(link => {
                                                    link.classList.remove('active');
                                                    link.removeAttribute('aria-selected');
                                                    const menuItem = link.closest('.dx-menu-item');
                                                    if (menuItem) {
                                                        menuItem.classList.remove('dx-state-selected');
                                                    }
                                                });
                                                // targetPage와 일치하는 링크만 active 설정
                                                overlayLinks.forEach(link => {
                                                    const href = link.getAttribute('href');
                                                    if (href && href !== '#') {
                                                        const hrefNormalized = normalizeUrl(href);
                                                        if (hrefNormalized === targetPage || href === targetPage) {
                                                            link.classList.add('active');
                                                            link.setAttribute('aria-selected', 'true');
                                                            const menuItem = link.closest('.dx-menu-item');
                                                            if (menuItem) {
                                                                menuItem.classList.add('dx-state-selected');
                                                            }
                                                        }
                                                    }
                                                });
                                            }, 50);
                                        }
                                    }
                                }
                            });
                        });
                    });

                    // body에 추가되는 오버레이 감지
                    window._sidebarOverlayObserver.observe(document.body, {
                        childList: true,
                        subtree: true
                    });
                }

                // 탭 이동에서도 상위 메뉴가 "반드시" 펼쳐지도록: 필요한 서브메뉴 DOM을 먼저 확보
                ensureActivePathSubmenusRendered(targetPage);

                // 요구사항 강제 보장: 부모 메뉴 active + expanded 무조건
                setTimeout(() => {
                    forceParentActiveAndExpanded(activeLink);

                    // 접힘 상태에서도 서브메뉴의 active를 확실히 보장
                    // activeLink가 서브메뉴에 있는 경우를 대비하여 다시 한 번 확인
                    const $activeLink = window.$(activeLink);
                    const $activeMenuItem = $activeLink.closest('.dx-menu-item');
                    if ($activeMenuItem && $activeMenuItem.length) {
                        // 서브메뉴 내부의 링크인지 확인 (인라인 서브메뉴 또는 오버레이 서브메뉴)
                        const isInSubmenu = $activeMenuItem.closest('.dx-menu-item-has-submenu .dx-menu').length > 0 ||
                            $activeMenuItem.closest('.dx-submenu .dx-menu').length > 0 ||
                            $activeMenuItem.closest('.dx-overlay-wrapper .dx-menu').length > 0;
                        if (isInSubmenu) {
                            // 서브메뉴 링크에 active 클래스 확실히 추가
                            $activeLink.addClass('active');
                            $activeLink.attr('aria-selected', 'true');
                            // dx-menu-item에도 dx-state-selected 클래스 추가 (CSS 선택자 보완)
                            $activeMenuItem.addClass('dx-state-selected');
                        }
                    }
                }, 0);

                // 선택된 항목의 active 클래스 확인 및 정리 (형제 메뉴 active 방지)
                // 접힘 상태에서도 서브메뉴의 active를 확실히 보장하기 위해 지연 시간 증가 및 재확인
                setTimeout(() => {
                    // 접힘 상태에서도 서브메뉴 DOM이 확보되었는지 재확인
                    const currentMode = getSidebarDisplayMode();
                    if (currentMode === 'collapsed') {
                        try {
                            ensureActivePathSubmenusRendered(targetPage);
                        } catch (e) {
                        }
                    }

                    // 모든 서브메뉴 내부의 링크도 확인 (인라인 서브메뉴 및 오버레이 서브메뉴 포함)
                    // 접힘 모드에서는 오버레이 내부의 서브메뉴도 찾아야 함
                    const allSubmenuLinks = document.querySelectorAll(`
            .dx-menu-item-has-submenu .dx-menu .dx-menu-item .sidebar-menu-link,
            .dx-submenu .dx-menu .dx-menu-item .sidebar-menu-link,
            .dx-overlay-wrapper .dx-menu .dx-menu-item .sidebar-menu-link
          `.replace(/\s+/g, ' ').trim());
                    // 먼저 모든 링크의 active 제거 (현재 보고 있는 1개만 active 되도록)
                    allSubmenuLinks.forEach(link => {
                        link.classList.remove('active');
                        link.removeAttribute('aria-selected');
                        const menuItem = link.closest('.dx-menu-item');
                        if (menuItem) {
                            menuItem.classList.remove('dx-state-selected');
                        }
                    });
                    // targetPage와 일치하는 링크만 active 설정
                    allSubmenuLinks.forEach(link => {
                        const href = link.getAttribute('href');
                        if (href && href !== '#') {
                            const hrefNormalized = normalizeUrl(href);
                            // 정확히 targetPage와 일치하는 경우만 active 처리
                            if (hrefNormalized === targetPage || href === targetPage) {
                                link.classList.add('active');
                                link.setAttribute('aria-selected', 'true');
                                // 부모 dx-menu-item에도 dx-state-selected 클래스 추가
                                const menuItem = link.closest('.dx-menu-item');
                                if (menuItem) {
                                    menuItem.classList.add('dx-state-selected');
                                }
                            }
                        }
                    });

                    // activeLink가 서브메뉴에 있는 경우 재확인
                    if (activeLink) {
                        const $activeLink = window.$(activeLink);
                        const $activeMenuItem = $activeLink.closest('.dx-menu-item');
                        if ($activeMenuItem && $activeMenuItem.length) {
                            // 서브메뉴 내부의 링크인지 확인 (인라인 서브메뉴 또는 오버레이 서브메뉴)
                            const isInSubmenu = $activeMenuItem.closest('.dx-menu-item-has-submenu .dx-menu').length > 0 ||
                                $activeMenuItem.closest('.dx-submenu .dx-menu').length > 0 ||
                                $activeMenuItem.closest('.dx-overlay-wrapper .dx-menu').length > 0;
                            if (isInSubmenu) {
                                $activeLink.addClass('active');
                                $activeLink.attr('aria-selected', 'true');
                                $activeMenuItem.addClass('dx-state-selected');
                            }
                        }
                    }

                    // dx-state-selected를 가진 항목의 링크도 확인 (오버레이 내부 포함)
                    const selectedItems = document.querySelectorAll('.dx-menu-item.dx-state-selected .sidebar-menu-link');
                    selectedItems.forEach(link => {
                        const href = link.getAttribute('href');
                        if (href && href !== '#') {
                            const hrefNormalized = normalizeUrl(href);
                            // 정확히 targetPage와 일치하는 경우만 active 처리 (형제 메뉴 active 방지)
                            if (hrefNormalized === targetPage || href === targetPage) {
                                link.classList.add('active');
                                link.setAttribute('aria-selected', 'true');
                            } else {
                                // 일치하지 않으면 active 제거 (형제 메뉴 active 방지)
                                link.classList.remove('active');
                                link.removeAttribute('aria-selected');
                            }
                        }
                    });

                    // DevExtreme의 selectedItemKeys가 적용된 후에도 오버레이 내부의 서브메뉴 링크를 다시 한 번 확인
                    // 접힘 모드에서 오버레이가 나중에 렌더링될 수 있으므로 추가 확인
                    if (currentMode === 'collapsed') {
                        // 오버레이 내부 서브메뉴 링크의 active 동기화
                        const overlaySelector = `
                .dx-submenu .sidebar-menu-link,
                .dx-overlay-wrapper.dx-submenu .sidebar-menu-link,
                .dx-overlay-content.dx-submenu .sidebar-menu-link
              `.replace(/\s+/g, ' ').trim();
                        const applyOverlayActive = () => {
                            const overlayLinks = document.querySelectorAll(overlaySelector);
                            // 먼저 모든 링크의 active 제거 (현재 보고 있는 1개만 active 되도록)
                            overlayLinks.forEach(link => {
                                link.classList.remove('active');
                                link.removeAttribute('aria-selected');
                                const menuItem = link.closest('.dx-menu-item');
                                if (menuItem) menuItem.classList.remove('dx-state-selected');
                            });
                            // targetPage와 일치하는 링크만 active 설정
                            overlayLinks.forEach(link => {
                                const href = link.getAttribute('href');
                                if (href && href !== '#') {
                                    const hrefNormalized = normalizeUrl(href);
                                    if (hrefNormalized === targetPage || href === targetPage) {
                                        link.classList.add('active');
                                        link.setAttribute('aria-selected', 'true');
                                        const menuItem = link.closest('.dx-menu-item');
                                        if (menuItem) menuItem.classList.add('dx-state-selected');
                                    }
                                }
                            });
                        };
                        // [정리] 재귀 setTimeout(최대5회) + 3단 staged setTimeout → 비재귀 waitFor 1회.
                        //        (오버레이 active 정합성은 enforceSingleActive가 추가로 보장)
                        waitFor(() => document.querySelectorAll(overlaySelector).length > 0, applyOverlayActive, { timeoutMs: 1000 });
                    }
                }, 100);
            } catch (err) {
                console.error('[SidebarManager] dxMenu selectedItemKeys 업데이트 오류:', err);
            }
        } else if (!activeLink) {
            // 활성 링크를 찾지 못한 경우에도 selectedItemKeys는 설정 (탭 이동 시)
            if (menuInstance) {
                try {
                    menuInstance.option('selectedItemKeys', [targetPage]);

                    // 접힘 모드에서는 오버레이 내부의 서브메뉴 링크도 확인
                    const currentMode = getSidebarDisplayMode();
                    if (currentMode === 'collapsed') {
                        // MutationObserver 설정 (activeLink가 없는 경우에도)
                        if (window._sidebarOverlayObserver) {
                            window._sidebarOverlayObserver.disconnect();
                        }

                        window._sidebarOverlayObserver = new MutationObserver(function (mutations) {
                            mutations.forEach(function (mutation) {
                                mutation.addedNodes.forEach(function (node) {
                                    if (node.nodeType === 1) {
                                        const overlay = node.classList && (
                                            node.classList.contains('dx-submenu') ||
                                            node.classList.contains('dx-overlay-wrapper') ||
                                            (node.querySelector && node.querySelector('.dx-submenu, .dx-overlay-wrapper.dx-submenu'))
                                        ) ? node : null;

                                        if (overlay || (node.querySelector && node.querySelector('.dx-submenu, .dx-overlay-wrapper.dx-submenu'))) {
                                            const overlayElement = overlay || node.querySelector('.dx-submenu, .dx-overlay-wrapper.dx-submenu');
                                            if (overlayElement) {
                                                setTimeout(() => {
                                                    const overlayLinks = overlayElement.querySelectorAll('.sidebar-menu-link');
                                                    // 먼저 모든 링크의 active 제거 (현재 보고 있는 1개만 active 되도록)
                                                    overlayLinks.forEach(link => {
                                                        link.classList.remove('active');
                                                        link.removeAttribute('aria-selected');
                                                        const menuItem = link.closest('.dx-menu-item');
                                                        if (menuItem) {
                                                            menuItem.classList.remove('dx-state-selected');
                                                        }
                                                    });
                                                    // targetPage와 일치하는 링크만 active 설정
                                                    overlayLinks.forEach(link => {
                                                        const href = link.getAttribute('href');
                                                        if (href && href !== '#') {
                                                            const hrefNormalized = normalizeUrl(href);
                                                            if (hrefNormalized === targetPage || href === targetPage) {
                                                                link.classList.add('active');
                                                                link.setAttribute('aria-selected', 'true');
                                                                const menuItem = link.closest('.dx-menu-item');
                                                                if (menuItem) {
                                                                    menuItem.classList.add('dx-state-selected');
                                                                }
                                                            }
                                                        }
                                                    });
                                                }, 50);
                                            }
                                        }
                                    }
                                });
                            });
                        });

                        window._sidebarOverlayObserver.observe(document.body, {
                            childList: true,
                            subtree: true
                        });

                        // 서브메뉴 DOM 확보 후 오버레이 내부 링크 확인
                        setTimeout(() => {
                            try {
                                ensureActivePathSubmenusRendered(targetPage);
                            } catch (e) { }

                            // 오버레이 내부 서브메뉴 링크의 active 동기화
                            const overlaySelector = `
                  .dx-submenu .sidebar-menu-link,
                  .dx-overlay-wrapper.dx-submenu .sidebar-menu-link,
                  .dx-overlay-content.dx-submenu .sidebar-menu-link,
                  .dx-menu-item-has-submenu .dx-menu .sidebar-menu-link
                `.replace(/\s+/g, ' ').trim();
                            const applyOverlayActive = () => {
                                const overlayLinks = document.querySelectorAll(overlaySelector);
                                overlayLinks.forEach(link => {
                                    link.classList.remove('active');
                                    link.removeAttribute('aria-selected');
                                    const menuItem = link.closest('.dx-menu-item');
                                    if (menuItem) menuItem.classList.remove('dx-state-selected');
                                });
                                overlayLinks.forEach(link => {
                                    const href = link.getAttribute('href');
                                    if (href && href !== '#') {
                                        const hrefNormalized = normalizeUrl(href);
                                        if (hrefNormalized === targetPage || href === targetPage) {
                                            link.classList.add('active');
                                            link.setAttribute('aria-selected', 'true');
                                            const menuItem = link.closest('.dx-menu-item');
                                            if (menuItem) menuItem.classList.add('dx-state-selected');
                                        }
                                    }
                                });
                            };
                            // [정리] 재귀 setTimeout(최대5회) → 비재귀 waitFor 1회 (정합성은 enforceSingleActive가 보장)
                            waitFor(() => document.querySelectorAll(overlaySelector).length > 0, applyOverlayActive, { timeoutMs: 1000 });
                        }, 50);
                    }
                } catch (err) {
                    console.error('[SidebarManager] dxMenu selectedItemKeys 설정 오류:', err);
                }
            }
        }

        // selectedItemKeys 기반으로라도 activeLink를 확보할 수 있으면 부모 강제 보장
        // (특정 타이밍에 DOM activeLink 탐색이 실패하는 경우 대비)
        if (!activeLink && menuContainer) {
            setTimeout(() => {
                // 오버레이 내부의 링크도 포함하여 찾기
                const selected = document.querySelector('.dx-menu-item.dx-state-selected .sidebar-menu-link');
                if (selected) {
                    // selected 기반이어도 서브메뉴 DOM을 확보한 뒤 부모 확장/active 강제
                    ensureActivePathSubmenusRendered(targetPage);
                    forceParentActiveAndExpanded(selected);
                } else {
                    // selectedItemKeys로 선택된 항목을 오버레이 내부에서도 찾기
                    const currentMode = getSidebarDisplayMode();
                    if (currentMode === 'collapsed' && menuInstance) {
                        try {
                            const selectedKeys = menuInstance.option('selectedItemKeys') || [];
                            if (selectedKeys.length > 0) {
                                const selectedKey = selectedKeys[0];
                                const overlayLinks = document.querySelectorAll(`
                  .dx-submenu .sidebar-menu-link,
                  .dx-overlay-wrapper .dx-menu .sidebar-menu-link,
                  .dx-menu-item-has-submenu .dx-menu .sidebar-menu-link
                `.replace(/\s+/g, ' ').trim());

                                overlayLinks.forEach(link => {
                                    const href = link.getAttribute('href');
                                    if (href && href !== '#') {
                                        const hrefNormalized = normalizeUrl(href);
                                        const keyNormalized = normalizeUrl(selectedKey);
                                        if (hrefNormalized === keyNormalized || href === selectedKey) {
                                            link.classList.add('active');
                                            link.setAttribute('aria-selected', 'true');
                                            const menuItem = link.closest('.dx-menu-item');
                                            if (menuItem) {
                                                menuItem.classList.add('dx-state-selected');
                                                ensureActivePathSubmenusRendered(targetPage);
                                                forceParentActiveAndExpanded(link);
                                            }
                                        }
                                    }
                                });
                            }
                        } catch (e) { }
                    }
                }
                // 마지막으로 전역 보장
                enforceAllParentMenusActive();
                enforceTopLevelMenuActive(targetPage);
            }, 0);
        }

        // activeLink가 있는 정상 케이스에서도 마지막으로 전역 보장
        setTimeout(() => {
            enforceAllParentMenusActive();
            enforceTopLevelMenuActive(targetPage);
        }, 0);

        if (!activeLink) {
            // 재시도: 메뉴가 아직 완전히 렌더링되지 않았을 수 있음
            if (allLinks.length === 0) {
                const currentPage = url || getCurrentPageFromRouter() || targetPage;
                setTimeout(() => {
                    renderMenu(currentPage);
                    setTimeout(() => {
                        updateMenuActiveState(url);
                    }, 100);
                }, 100);
            }
        }

        // 활성 링크가 서브 메뉴에 있으면 상위 대메뉴에도 active 클래스 추가 및 서브메뉴 열기
        if (activeLink) {
            const $activeLink = window.$(activeLink);
            const $activeMenuItem = $activeLink.closest('.dx-menu-item');

            // 활성 링크가 있는 모든 상위 메뉴에 active 클래스 추가 및 펼치기
            // 선택된 메뉴가 있는 대메뉴는 항상 펼침 상태여야 함
            // 페이지 이동 시 접혀져 있는 상위 메뉴를 펼치기 (사이드바 상태와 관계없이)
            // 서브메뉴와 대메뉴 모두 active 컬러 적용
            if ($activeMenuItem && $activeMenuItem.length) {
                // 상위 메뉴 항목들을 찾아서 active 클래스 추가 및 펼치기 수행
                // 모든 상위 메뉴를 순회하여 확실히 펼치기 (중첩된 서브메뉴도 처리)
                $activeMenuItem.parents('.dx-menu-item-has-submenu').each(function () {
                    const $parentItem = window.$(this);
                    // DevExtreme dxMenu 구조에 맞게 상위 메뉴 링크 찾기
                    const $parentLink = $parentItem.find('.dx-menu-item-wrapper .sidebar-menu-link').first() ||
                        $parentItem.find('.sidebar-menu-link').first();

                    // 상위 메뉴에도 active 클래스 추가 (서브메뉴와 대메뉴 모두 active 컬러)
                    if ($parentLink.length) {
                        $parentLink.addClass('active');
                        $parentLink.attr('aria-selected', 'true');
                        // 상위 메뉴의 dx-menu-item에도 active 관련 클래스 추가 (CSS 선택자 보완)
                        $parentItem.addClass('has-active-child');
                    }

                    // 하위 메뉴가 active이면 상위 메뉴는 항상 아코디언 펼침 (사이드바 상태와 관계없이)
                    // 페이지 이동 시 접혀져 있는 상위 메뉴를 펼치기
                    // 선택된 메뉴가 있는 대메뉴는 항상 펼침 상태 보장
                    const isExpanded = $parentItem.hasClass('dx-menu-item-expanded');
                    const $submenu = $parentItem.find('.dx-menu').first();

                    // 서브메뉴가 보이는지 확인 (여러 조건 체크)
                    let isSubmenuVisible = false;
                    if ($submenu.length) {
                        const maxHeight = $submenu.css('max-height');
                        const opacity = $submenu.css('opacity');
                        const display = $submenu.css('display');
                        const visibility = $submenu.css('visibility');

                        isSubmenuVisible = (
                            maxHeight !== '0px' &&
                            maxHeight !== '0' &&
                            opacity !== '0' &&
                            opacity !== '0px' &&
                            display !== 'none' &&
                            visibility !== 'hidden'
                        );
                    }

                    // dx-menu-item-expanded 클래스가 없거나 서브메뉴가 보이지 않으면 펼치기
                    // 페이지 이동 시 접혀져 있는 상위 메뉴를 펼치기 (기존에 펼쳐져 있는 메뉴는 유지)
                    // 단, 자동으로 펼칠 때는 화살표를 회전시키지 않음
                    if (!isExpanded || !isSubmenuVisible) {
                        expandMenuItem($parentItem, false); // updateArrow = false로 상위 화살표 회전 방지
                    } else {
                        // 이미 펼쳐져 있어도 dx-menu-item-expanded 클래스가 확실히 있는지 확인
                        // 기존에 펼쳐져 있는 메뉴는 유지 (닫지 않음)
                        if (!$parentItem.hasClass('dx-menu-item-expanded')) {
                            $parentItem.addClass('dx-menu-item-expanded');
                        }
                        // 서브메뉴가 보이도록 확실히 보장 (기존에 펼쳐져 있는 메뉴 유지)
                        if ($submenu.length) {
                            $submenu.css({
                                'height': 'auto',
                                'opacity': '1',
                                'display': 'block',
                                'visibility': 'visible'
                            });
                        }
                    }
                });
            }

            // 기존 로직 (하위 호환성) - dxMenu 구조에 맞게 처리
            // 상위 메뉴 버튼에도 active 클래스 추가 (서브메뉴와 대메뉴 모두 active 컬러)
            const parentSubmenu = activeLink.closest('.sidebar-submenu');
            if (parentSubmenu) {
                const parentMenuItem = parentSubmenu.closest('.sidebar-menu-item');
                if (parentMenuItem) {
                    const parentMenuButton = parentMenuItem.querySelector('button.sidebar-menu-link[data-menu-toggle]');
                    if (parentMenuButton) {
                        // 상위 메뉴 버튼에도 active 클래스 추가 (서브메뉴와 대메뉴 모두 active 컬러)
                        parentMenuButton.classList.add('active');
                        parentMenuButton.setAttribute('aria-selected', 'true');

                        const menuId = parentMenuButton.dataset.menuToggle;
                        const submenu = menuContainer.querySelector(`#submenu-${menuId}`);
                        if (submenu && !submenu.classList.contains('show')) {
                            submenu.classList.add('show');
                            parentMenuButton.setAttribute('aria-expanded', 'true');
                            const arrow = parentMenuButton.querySelector('.sidebar-menu-arrow');
                            if (arrow) arrow.classList.add('rotated');
                        }
                    }
                }
            }

        }
        // activeLink가 없을 때의 재시도 로직은 위의 if (!activeLink) 블록에서 이미 처리됨
    }

    let isNavigating = false; // 네비게이션 중복 방지 플래그

    /**
     * 페이지 네비게이션 처리
     */
    function handleNavigation(path) {
        if (!path || path === '#' || path.startsWith('http')) {
            return;
        }

        // 중복 네비게이션 방지
        if (isNavigating) {
            return;
        }

        isNavigating = true;

        // Router를 통해서만 네비게이션 (일관된 라우터 관리)
        if (window.Router && window.Router.navigate) {
            window.Router.navigate(path, {
                pushState: true,
                skipAnimation: false
            }).then(() => {
                // 네비게이션 완료 후 플래그 리셋
                setTimeout(() => {
                    isNavigating = false;
                }, 500);
            }).catch((error) => {
                console.error('[SidebarManager] 네비게이션 오류:', error);
                isNavigating = false;
            });
        } else {
            // Router가 없으면 에러 로그만 출력 (Router는 항상 있어야 함)
            console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
            isNavigating = false;
        }
    }

    /**
     * 헤더 설정과 동기화된 사이드바 유저 정보
     */
    function getSidebarUserConfig() {
        /*if (window.HeaderManager && typeof window.HeaderManager.getConfig === 'function') {
            const c = window.HeaderManager.getConfig();
            return {
                userName: c.userName || '홍길동',
                userDepartment: c.userDepartment || '사업부서명',
                loginUrl: c.loginUrl || '/login.html',
                show: c.showUserMenu !== false
            };
        }
        return {
            userName: '홍길동',
            userDepartment: '사업부서명',
            loginUrl: '/login.html',
            show: true
        };*/

        if (window.HeaderManager && typeof window.HeaderManager.getConfig === 'function') {
            const c = window.HeaderManager.getConfig();
            return {
                userName: c.userName || '',
                userDepartment: c.userDepartment || '',
                logoutUrl: c.logoutUrl || '',
                show: c.showUserMenu !== false
            };
        }
        else {
            return {
                userName: '',
                userDepartment: '',
                logoutUrl: '/Account/LogOut',
                show: true
            };
        }
    }

    function bindSidebarBrandMarkImg(img, src) {
        if (!img) {
            return;
        }

        const normalizedSrc = (src || '').trim();
        img.onerror = null;

        if (!normalizedSrc) {
            img.removeAttribute('src');
            return;
        }

        img.onerror = function () {
            img.removeAttribute('src');
        };
        img.src = normalizedSrc;
    }

    function initSidebarBrandMark() {
        const img = document.getElementById('sidebarBrandMark');
        if (!img) {
            setTimeout(initSidebarBrandMark, 100);
            return;
        }
        bindSidebarBrandMarkImg(img, img.getAttribute('src') || '');
    }

    /**
     * 사이드바 유저 프로필(이름·부서·로그아웃) 표시 동기화
     */
    function syncSidebarUserProfile() {
        const profile = document.getElementById('sidebarUserProfile');
        if (!profile) {
            return false;
        }
        const cfg = getSidebarUserConfig();
        profile.style.display = cfg.show ? '' : 'none';

        const nameEl = document.getElementById('sidebarUserName');
        const deptEl = document.getElementById('sidebarUserDepartment');
        const logoutBtn = document.getElementById('sidebarLogoutBtn');
        if (nameEl) nameEl.textContent = cfg.userName;
        if (deptEl) deptEl.textContent = cfg.userDepartment;
        if (logoutBtn) logoutBtn.setAttribute('href', cfg.logoutUrl);
        return true;
    }

    function initSidebarUserProfile() {
        if (!syncSidebarUserProfile()) {
            setTimeout(initSidebarUserProfile, 100);
        }
    }

    /**
     * 사이드바 유저 프로필 HTML
     */
    function renderSidebarUserProfile() {
        const cfg = getSidebarUserConfig();
        if (!cfg.show) {
            return '';
        }
        return `
      <div class="sidebar-user-profile" id="sidebarUserProfile">
        <div class="sidebar-user-profile-inner">
          <div class="sidebar-user-avatar" aria-hidden="true">
            ${createLucideIcon('User', 22, '#6b7280')}
          </div>
          <div class="sidebar-user-info">
            <span class="sidebar-user-name" id="sidebarUserName">${cfg.userName}</span>
            <span class="sidebar-user-department" id="sidebarUserDepartment">${cfg.userDepartment}</span>
          </div>
          <a href="${cfg.logoutUrl}" class="sidebar-user-logout-btn" id="sidebarLogoutBtn"
             aria-label="로그아웃" title="로그아웃" data-spa-exclude="true">
            ${createLucideIcon('LogOut', 20, '#9ca3af')}
          </a>
        </div>
      </div>
    `;
    }

    /**
     * 사이드바 하단 서비스 셀렉트 변경 이벤트
     */
    function initServiceSelectBox() {
        const sel = document.getElementById('sidebarServiceSelect');
        if (!sel) {
            setTimeout(initServiceSelectBox, 100);
            return;
        }
        if (sel._sidebarServiceSelectBound) {
            return;
        }
        sel._sidebarServiceSelectBound = true;
        sel.addEventListener('change', function () {
            if (this.value) {
                console.log('[Sidebar] 선택된 서비스:', this.value);
            }
        });
    }

    /**
     * 사이드바 패널 HTML 렌더링
     */
    function renderSidebarHTML() {
        return `
      <div class="dx-drawer-panel-header">
        <span class="dx-drawer-panel-brand">
          <span class="sidebar-brand-mark" id="sidebarBrandMarkWrap" aria-hidden="true">
            <img id="sidebarBrandMark" class="sidebar-brand-mark-img" src="/images/Login/logo_b.svg" alt="웅진 클라우드" />
          </span>
          <span class="sidebar-brand-wordmark" id="sidebarLogo">
            <!-- <span class="sidebar-brand-name">woongjin</span> -->
            <span class="sidebar-brand-suffix">EVS</span>
          </span>
        </span>
        <button id="sidebarToggle" class="dx-drawer-toggle" type="button" aria-label="사이드바 접기/펼치기">
          <span class="toggle-collapse">${createLucideIcon('ChevronLeft', 20, 'currentColor', 'toggle-icon')}</span>
          <span class="toggle-expand" style="display: none;">${createLucideIcon('Menu', 20, 'currentColor', 'toggle-icon')}</span>
        </button>
      </div>
      <div class="dx-drawer-panel-body">
        ${renderSidebarMenuSearch()}
        ${renderSidebarUserProfile()}
        <div class="sidebar-menu-area">
          <div id="menu"></div>
        </div>
      </div>
      <div class="dx-drawer-panel-footer">
          ${renderCompanySelect()}
          <p class="sidebar-service-copyright">© 2026 웅진</p>
        </div>
      </div>
    `;
    }

    /**
     * 주어진 메뉴 객체가 활성화된 자식 메뉴를 포함하는지 검사(재귀)
     */
    function hasActiveChild(item, currentPage) {
        if (!item.children) return false;
        const normalizedCurrentPage = normalizeUrlForMatch(currentPage);
        return item.children.some(child => {
            if (child.href) {
                const normalizedChildHref = normalizeUrlForMatch(child.href);
                if (normalizedChildHref === normalizedCurrentPage) return true;
            }
            return hasActiveChild(child, normalizedCurrentPage);
        });
    }

    /**
     * URL 정규화 함수 (공통 사용)
     */
    function normalizeUrlForMatch(urlStr) {
        if (window.Router && window.Router.normalizeUrl) {
            return window.Router.normalizeUrl(urlStr);
        }
        if (!urlStr) return '/Home/Dashboard';
        let normalized = urlStr.trim().split('?')[0].split('#')[0];
        if (normalized.includes('/') && !/\.html$/i.test(normalized.replace(/\/+$/, ''))) {
            if (!normalized.startsWith('/')) normalized = '/' + normalized;
            normalized = normalized.replace(/\/+$/, '') || '/';
            const lower = normalized.toLowerCase();
            if (lower === '/main/index' || lower === '/home/index') return '/Home/Dashboard';
            return normalized;
        }
        normalized = normalized.replace(/^\/+|\/+$/g, '');
        if (normalized.includes('/')) {
            normalized = normalized.split('/').pop() || normalized;
        }
        if (normalized === 'main.html' || normalized === '/' || normalized === '' || !normalized) {
            normalized = 'main.html';
        }
        return normalized;
    }

    function ensureActivePathSubmenusRendered(targetNormalized) {
        const menuContainer = getMenuContainer();
        if (!menuContainer || !window.$) return;
        const data = menuDataCache;
        if (!data || !data.length) return;

        const path = findPathByHref(data, targetNormalized);
        if (!path || path.length < 2) return; // leaf-only면 펼칠 상위 없음

        // 상위(그룹)부터 leaf 직전까지 서브메뉴가 없으면 강제 생성/렌더링
        for (let i = 0; i < path.length - 1; i++) {
            const itemData = path[i];
            if (!itemData || !itemData.items || !itemData.items.length) continue;

            // 사용자가 수동으로 접어둔 메뉴는 강제 펼침/렌더링 대상에서 제외
            const toggleId = `dx-${itemData.key}`;
            if (userCollapsedMenuToggles.has(toggleId)) continue;

            const toggleEl = menuContainer.querySelector(`[data-menu-toggle="dx-${itemData.key}"]`);
            if (!toggleEl) continue;

            const $menuItem = window.$(toggleEl).closest('.dx-menu-item');
            if (!$menuItem.length) continue;

            const $existingSubmenu = $menuItem.find('.dx-menu').not('.dx-overlay, .dx-overlay-wrapper, .dx-submenu');
            if (!$existingSubmenu.length) {
                try {
                    if (menuInstance && menuInstance._showSubmenu) {
                        menuInstance._showSubmenu($menuItem[0], itemData);
                    }
                } catch (e) { }
                createInlineSubmenu($menuItem, itemData);
            }

            expandMenuItem($menuItem);
        }
    }

    function forceParentActiveAndExpanded(activeLinkEl, opts = {}) {
        if (!activeLinkEl || !window.$) return;
        const { markParentLinkActive = true } = opts;
        const $activeLink = window.$(activeLinkEl);
        const $activeMenuItem = $activeLink.closest('.dx-menu-item');
        if (!$activeMenuItem.length) return;

        $activeMenuItem.parents('.dx-menu-item-has-submenu').each(function () {
            const $parentItem = window.$(this);

            const $parentLink =
                $parentItem.find('.dx-menu-item-wrapper button.sidebar-menu-link[data-menu-toggle]').first().length
                    ? $parentItem.find('.dx-menu-item-wrapper button.sidebar-menu-link[data-menu-toggle]').first()
                    : ($parentItem.find('button.sidebar-menu-link[data-menu-toggle]').first().length
                        ? $parentItem.find('button.sidebar-menu-link[data-menu-toggle]').first()
                        : ($parentItem.find('.dx-menu-item-wrapper .sidebar-menu-link').first().length
                            ? $parentItem.find('.dx-menu-item-wrapper .sidebar-menu-link').first()
                            : $parentItem.find('.sidebar-menu-link').first()));

            if ($parentLink.length) {
                if (markParentLinkActive) {
                    $parentLink.addClass('active');
                    $parentLink.attr('aria-selected', 'true');
                } else {
                    // 부모는 leaf active가 아니라 "has-active-child"로만 스타일을 주기 위해 active를 붙이지 않는다.
                    $parentLink.removeClass('active');
                    $parentLink.removeAttr('aria-selected');
                }
            }

            // 사용자가 수동으로 접어둔 상위 메뉴는 강제 펼침에서 제외 (active 컬러만 유지)
            const parentToggle = getMenuToggleFromMenuItem($parentItem);
            if (parentToggle && userCollapsedMenuToggles.has(parentToggle)) {
                $parentItem.addClass('has-active-child');
                $parentItem.removeClass('dx-menu-item-expanded');
                return;
            }

            $parentItem.addClass('has-active-child');
            $parentItem.addClass('dx-menu-item-expanded');

            const $submenuBefore = $parentItem.find('.dx-menu').first();
            if (!$submenuBefore.length) {
                try {
                    const btn = $parentLink && $parentLink.length ? $parentLink[0] : null;
                    const toggleVal = btn ? btn.getAttribute('data-menu-toggle') : null; // "dx-<key>"
                    const key = toggleVal && toggleVal.startsWith('dx-') ? toggleVal.substring(3) : null;
                    if (key && menuDataCache) {
                        const itemData = findItemByKey(menuDataCache, key);
                        if (itemData) {
                            createInlineSubmenu($parentItem, itemData);
                        }
                    }
                } catch (e) { }
            }

            expandMenuItem($parentItem, false); // updateArrow = false로 상위 화살표 회전 방지
            const $submenu = $parentItem.find('.dx-menu').first();
            if ($submenu.length) {
                $submenu.addClass('show').css({
                    'height': 'auto',
                    'opacity': '1',
                    'display': 'block',
                    'visibility': 'visible'
                });
            }
        });
    }

    function enforceAllParentMenusActive() {
        const menuContainer = getMenuContainer();
        if (!menuContainer || !window.$) return;
        const activeLinks = Array.from(menuContainer.querySelectorAll('.sidebar-menu-link.active'));
        activeLinks.forEach((linkEl) => forceParentActiveAndExpanded(linkEl));
    }

    function enforceTopLevelMenuActive(targetNormalized) {
        const menuContainer = getMenuContainer();
        if (!menuContainer) return;
        const data = menuDataCache;
        if (!data || !data.length) return;

        let topItem = null;
        for (const it of data) {
            if (!it) continue;
            const hrefNorm = it.href && it.href !== '#' ? normalizeUrlForMatch(it.href) : '';
            if (hrefNorm && hrefNorm === targetNormalized) {
                topItem = it;
                break;
            }
            if (it.items && it.items.length) {
                const hit = findPathByHref(it.items, targetNormalized);
                if (hit) {
                    topItem = it;
                    break;
                }
            }
        }
        if (!topItem) return;

        if (topItem.items && topItem.items.length) {
            const btn = menuContainer.querySelector(`[data-menu-toggle="dx-${topItem.key}"]`);
            if (btn) {
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                const $parentItem = window.$ ? window.$(btn).closest('.dx-menu-item-has-submenu') : null;
                if ($parentItem && $parentItem.length) {
                    $parentItem.addClass('has-active-child');
                    $parentItem.addClass('dx-menu-item-expanded');
                }
            }
        } else {
            const link = menuContainer.querySelector(`a.sidebar-menu-link[href="${topItem.href}"]`) ||
                menuContainer.querySelector(`a.sidebar-menu-link[href="${targetNormalized}"]`);
            if (link) {
                link.classList.add('active');
                link.setAttribute('aria-selected', 'true');
            }
        }
    }

    // NOTE: legacy HTML 메뉴 렌더링(renderMenuItems)은 제거됨.
    // 현재는 DevExtreme dxMenu + 커스텀 스타일/아코디언/팝오버 방식만 사용한다.
    /**
     * body에 붙은 dxMenu 서브메뉴·context-menu 오버레이 제거
     */
    function removeMenuOverlays() {
        const selectors = [
            '.dx-submenu',
            '.dx-overlay-wrapper.dx-submenu',
            '.dx-overlay.dx-submenu',
            '.dx-popup-wrapper.dx-submenu',
            '.dx-popup.dx-submenu'
        ];
        document.querySelectorAll(selectors.join(', ')).forEach((overlay) => {
            try {
                if (overlay.querySelector && overlay.querySelector('.sidebar-menu-link')) {
                    overlay.remove();
                }
            } catch (e) {}
        });

        // 본문에 남은 sidebar context-menu(콘텐츠는 사라지고 ::before 화살표만 보이는 잔상)
        document.querySelectorAll('.dx-overlay-wrapper').forEach((wrap) => {
            try {
                const ctx = wrap.querySelector('.dx-overlay-content.dx-context-menu');
                if (!ctx || !ctx.querySelector('.sidebar-menu-link')) return;
                wrap.remove();
            } catch (e) {}
        });
    }

    /** 접힘/펼침 전환 시 팝오버·dxMenu 플라이아웃 정리 */
    function dismissSidebarMenuOverlays() {
        hidePopover();
        removeMenuOverlays();
        if (menuInstance) {
            try {
                menuInstance.option('showFirstSubmenuMode', 'none');
                menuInstance.option('showSubmenuMode', 'none');
                applyDxMenuSubmenuModesToInstance();
            } catch (e) {}
        }
    }

    /**
     * 인라인 서브메뉴 직접 생성 (DevExtreme이 렌더링하지 않은 경우)
     */
    function createInlineSubmenu($menuItem, itemData) {
        if (!$menuItem || !$menuItem.length || !itemData || !itemData.items || itemData.items.length === 0) {
            return;
        }

        // 이미 서브메뉴가 있으면 생성하지 않음
        const existingSubmenu = $menuItem.find('.dx-menu').not('.dx-overlay, .dx-overlay-wrapper, .dx-submenu');
        if (existingSubmenu.length) {
            return;
        }

        // 서브메뉴 컨테이너 생성
        const $submenu = window.$('<ul>').addClass('dx-menu sidebar-submenu');

        // 서브메뉴 아이템 생성
        itemData.items.forEach(function (subItem) {
            const $subMenuItem = window.$('<li>').addClass('dx-menu-item sidebar-menu-item');

            // 아이콘 처리
            const iconHtml = subItem.icon ? (typeof subItem.icon === 'function' ? subItem.icon() : subItem.icon) : '';

            if (subItem.items && subItem.items.length > 0) {
                // 자식이 있으면 button
                const $button = window.$('<button>')
                    .addClass('sidebar-menu-link')
                    .attr('data-menu-toggle', `dx-${subItem.key}`)
                    .attr('data-href', subItem.href || '#')
                    .html(`
            ${iconHtml ? `<span class="sidebar-menu-icon">${iconHtml}</span>` : ''}
            <span class="sidebar-menu-text">${subItem.text || ''}</span>
            ${createLucideIcon('ChevronDown', 16, 'currentColor', 'sidebar-menu-arrow')}
          `);
                $subMenuItem.append($button);
            } else {
                // 자식이 없으면 링크
                const isExternal = (subItem.href || '').startsWith('http');
                const $link = window.$('<a>')
                    .addClass('sidebar-menu-link')
                    .attr('href', subItem.href || '#')
                    .html(`
            ${iconHtml ? `<span class="sidebar-menu-icon">${iconHtml}</span>` : ''}
            <span class="sidebar-menu-text">${subItem.text || ''}</span>
            ${isExternal ? createLucideIcon('ExternalLink', 12, 'currentColor') : ''}
          `);
                if (isExternal) {
                    $link.attr('target', '_blank').attr('rel', 'noopener noreferrer');
                }

                // 링크 클릭 이벤트: 활성화 및 네비게이션
                $link.on('click', function (e) {
                    if (isExternal) return; // 외부 링크는 기본 동작 사용

                    e.preventDefault();
                    e.stopPropagation();

                    // 모든 메뉴 링크의 active 클래스 제거
                    const menuContainer = getMenuContainer();
                    if (menuContainer) {
                        const allLinks = menuContainer.querySelectorAll('.sidebar-menu-link');
                        allLinks.forEach(link => {
                            link.classList.remove('active');
                            link.removeAttribute('aria-selected');
                        });
                    }

                    // 클릭한 링크 활성화
                    $link.addClass('active');
                    $link.attr('aria-selected', 'true');

                    // 모든 상위 메뉴 항목도 활성화 (서브메뉴와 대메뉴 모두 active 컬러 표시)
                    $subMenuItem.parents('.dx-menu-item-has-submenu').each(function () {
                        const $parentItem = window.$(this);
                        const $parentLink = $parentItem.find('.sidebar-menu-link').first();

                        if ($parentLink.length) {
                            $parentLink.addClass('active');
                            $parentLink.attr('aria-selected', 'true');
                        }

                        // 대메뉴는 무조건 펼침 상태 유지 (자동으로 펼칠 때는 화살표 회전하지 않음)
                        if (!$parentItem.hasClass('dx-menu-item-expanded')) {
                            expandMenuItem($parentItem, false); // updateArrow = false로 상위 화살표 회전 방지
                        }
                    });

                    // dxMenu의 selectedItemKeys 업데이트
                    // Router.normalizeUrl을 사용하여 펼침 모드와 일관성 보장
                    if (menuInstance) {
                        try {
                            function normalizeUrl(urlStr) {
                                if (window.Router && window.Router.normalizeUrl) {
                                    return window.Router.normalizeUrl(urlStr);
                                }
                                return normalizeUrlForMatch(urlStr);
                            }
                            const normalizedHref = normalizeUrl(subItem.href);
                            menuInstance.option('selectedItemKeys', [normalizedHref]);
                        } catch (err) {
                        }
                    }

                    // Router를 통해 네비게이션
                    // Router를 통해서만 네비게이션 (일관된 라우터 관리)
                    if (window.Router && window.Router.navigate) {
                        window.Router.navigate(subItem.href, {
                            pushState: true,
                            skipAnimation: false
                        });
                    } else {
                        console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
                    }

                    // 모바일에서 메뉴 클릭 시 사이드바 닫기
                    if (window.innerWidth < 768 && drawerInstance) {
                        setTimeout(() => {
                            drawerInstance.hide();
                        }, 100);
                    }
                });

                $subMenuItem.append($link);
            }

            $submenu.append($subMenuItem);
        });

        // 메뉴 아이템에 서브메뉴 추가
        $menuItem.append($submenu);

        // 아코디언 스타일 적용
        applyAccordionStyle($submenu);

        // 아코디언 토글
        const isExpanded = $menuItem.hasClass('dx-menu-item-expanded');
        if (!isExpanded) {
            toggleAccordionMenuItem($menuItem, $submenu);
        } else {
            expandMenuItem($menuItem);
        }
    }

    /**
     * 서브메뉴에 아코디언 스타일 적용
     */
    function applyAccordionStyle($submenu) {
        if (!$submenu || !$submenu.length) return;

        $submenu.addClass('sidebar-submenu');
        $submenu.css({
            'list-style': 'none',
            'padding': '0',
            'margin-top': '0.25rem',
            'padding-left': '0.75rem',
            'background': 'transparent',
            'border': 'none',
            'box-shadow': 'none',
            'position': 'static',
            'transform': 'none',
            'display': 'block',
            'overflow': 'hidden',
            'transition': 'max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        });
    }

    /**
     * active 메뉴의 부모 메뉴인지 확인
     */
    function isParentOfActiveMenu($menuItem) {
        if (!$menuItem || !$menuItem.length) return false;

        const menuContainer = getMenuContainer();
        if (!menuContainer) return false;

        // active 클래스를 가진 메뉴 링크 찾기
        const $activeLink = window.$(menuContainer).find('.sidebar-menu-link.active').first();
        if (!$activeLink || !$activeLink.length) return false;

        // active 메뉴의 부모 메뉴 항목들 찾기
        const $activeMenuItem = $activeLink.closest('.dx-menu-item');
        if (!$activeMenuItem || !$activeMenuItem.length) return false;

        // 현재 메뉴 항목이 active 메뉴의 부모인지 확인
        const $activeParents = $activeMenuItem.parents('.dx-menu-item-has-submenu');
        return $activeParents.filter(function () {
            return window.$(this)[0] === $menuItem[0];
        }).length > 0;
    }

    /**
     * 아코디언 메뉴 항목 토글
     */
    function toggleAccordionMenuItem($menuItem, $submenu) {
        if (!$menuItem || !$menuItem.length || !$submenu || !$submenu.length) return;

        const isExpanded = $menuItem.hasClass('dx-menu-item-expanded');

        if (isExpanded) {
            // 닫기: 현재 항목과 모든 하위 서브메뉴도 닫기
            const toggle = getMenuToggleFromMenuItem($menuItem);
            if (toggle) userCollapsedMenuToggles.add(toggle);
            collapseMenuItem($menuItem);
        } else {
            // 열기: 사이드바가 펼쳐진 상태에서는 각 메뉴를 독립적으로 열고 닫을 수 있도록 함
            // 같은 레벨의 다른 서브메뉴를 닫지 않음 (여러 서브메뉴 동시 열기 가능)

            // 현재 항목 열기
            const toggle = getMenuToggleFromMenuItem($menuItem);
            if (toggle) userCollapsedMenuToggles.delete(toggle);
            expandMenuItem($menuItem);

            // 오버레이 제거 (혹시 생성되었다면)
            setTimeout(removeMenuOverlays, 50);
        }
    }

    /**
     * 메뉴 항목 닫기 (재귀적으로 모든 하위 메뉴도 닫기, 단 화살표는 현재 depth만 변경)
     * @param {jQuery} $menuItem - 메뉴 항목 jQuery 객체
     * @param {boolean} preserveChildArrows - 하위 메뉴 화살표 유지 여부 (기본값: false)
     */
    function collapseMenuItem($menuItem, preserveChildArrows = false) {
        if (!$menuItem || !$menuItem.length) return;

        const $submenu = $menuItem.find('.dx-menu').first();
        if ($submenu.length) {
            // 하위 메뉴 항목들도 모두 닫기 (하위 메뉴의 화살표는 변경하지 않음)
            $submenu.find('.dx-menu-item-has-submenu').each(function () {
                const $subMenuItem = window.$(this);
                // 하위 메뉴를 닫을 때는 하위 메뉴의 화살표 상태를 변경하지 않음
                const $subSubmenu = $subMenuItem.find('.dx-menu').first();
                if ($subSubmenu.length) {
                    $subMenuItem.removeClass('dx-menu-item-expanded');
                    $subSubmenu.removeClass('show').css({
                        'height': '0',
                        'opacity': '0'
                    });
                    // 하위 메뉴의 화살표는 변경하지 않음 (그대로 유지)
                    $subMenuItem.find('button, a').attr('aria-expanded', 'false');
                }
            });

            // 현재 메뉴 닫기
            $menuItem.removeClass('dx-menu-item-expanded');
            $submenu.removeClass('show').css({
                'max-height': '0',
                'opacity': '0'
            });

            // 현재 depth의 화살표만 회전 제거 (하위 메뉴의 화살표는 제외)
            if (!preserveChildArrows) {
                const $menuWrapper = $menuItem.find('> .dx-menu-item-wrapper').first();
                if ($menuWrapper.length) {
                    $menuWrapper.find('.sidebar-menu-arrow').removeClass('rotated');
                } else {
                    // fallback: 직접 자식 요소에서만 화살표 찾기
                    $menuItem.children().find('.sidebar-menu-arrow').first().removeClass('rotated');
                }
            }
            $menuItem.find('> .dx-menu-item-wrapper button, > .dx-menu-item-wrapper a').attr('aria-expanded', 'false');
        }
    }


    /**
     * 메뉴 항목 열기
     * @param {jQuery} $menuItem - 메뉴 항목 jQuery 객체
     * @param {boolean} updateArrow - 화살표 회전 여부 (기본값: true)
     */
    function expandMenuItem($menuItem, updateArrow = true) {
        if (!$menuItem || !$menuItem.length) return;

        const $submenu = $menuItem.find('.dx-menu').first();
        if ($submenu.length) {
            $menuItem.addClass('dx-menu-item-expanded');
            // 실제 높이를 계산하여 설정 (transition을 위해)
            // 서브메뉴가 숨겨져 있을 수 있으므로 임시로 보이게 한 후 높이 계산
            const wasHidden = $submenu.css('display') === 'none' || $submenu.css('max-height') === '0px';
            if (wasHidden) {
                // 임시로 보이게 하여 높이 계산
                $submenu.css({
                    'position': 'absolute',
                    'visibility': 'hidden',
                    'display': 'block',
                    'max-height': 'none',
                    'height': 'auto'
                });
            }
            const actualHeight = $submenu[0].scrollHeight;
            if (wasHidden) {
                // 원래 상태로 복원
                $submenu.css({
                    'position': '',
                    'visibility': '',
                    'max-height': '0',
                    'height': ''
                });
            }

            $submenu.addClass('show').css({
                'height': 'auto',
                'max-height': actualHeight + 'px',
                'opacity': '1',
                'display': 'block',
                'position': '',
                'visibility': ''
            });
            // transition 완료 후 height를 auto로 설정
            setTimeout(() => {
                $submenu.css({
                    'max-height': 'none',
                    'height': 'auto'
                });
            }, 300);

            // 화살표 회전 (updateArrow가 true일 때만)
            // 현재 메뉴 항목의 직접적인 화살표만 선택 (하위 메뉴의 화살표는 제외)
            if (updateArrow) {
                const $menuWrapper = $menuItem.find('> .dx-menu-item-wrapper').first();
                if ($menuWrapper.length) {
                    $menuWrapper.find('.sidebar-menu-arrow').addClass('rotated');
                } else {
                    // fallback: 직접 자식 요소에서만 화살표 찾기
                    $menuItem.children().find('.sidebar-menu-arrow').first().addClass('rotated');
                }
            }
            $menuItem.find('> .dx-menu-item-wrapper button, > .dx-menu-item-wrapper a').attr('aria-expanded', 'true');
        }
    }

    /**
     * 현재 active 상태인 메뉴의 모든 상위 대메뉴를 펼치기
     * 사이드바가 펼쳐질 때 호출됨
     */
    function expandActiveMenuParents() {
        const menuContainer = getMenuContainer();
        if (!menuContainer) return;

        // 현재 active 상태인 메뉴 링크 찾기
        const activeLinks = menuContainer.querySelectorAll('.sidebar-menu-link.active');
        if (activeLinks.length === 0) return;

        activeLinks.forEach(activeLink => {
            const $activeLink = window.$(activeLink);
            const $activeMenuItem = $activeLink.closest('.dx-menu-item');

            if ($activeMenuItem && $activeMenuItem.length) {
                // 활성 링크가 있는 모든 상위 메뉴에 active 클래스 추가 및 펼치기
                // 모든 상위 메뉴를 순회하여 확실히 펼치기 (중첩된 서브메뉴도 처리)
                // 서브메뉴와 대메뉴 모두 active 컬러 적용
                $activeMenuItem.parents('.dx-menu-item-has-submenu').each(function () {
                    const $parentItem = window.$(this);
                    // DevExtreme dxMenu 구조에 맞게 상위 메뉴 링크 찾기
                    const $parentLink = $parentItem.find('.dx-menu-item-wrapper .sidebar-menu-link').first() ||
                        $parentItem.find('.sidebar-menu-link').first();

                    // 상위 메뉴에도 active 클래스 추가 (서브메뉴와 대메뉴 모두 active 컬러)
                    if ($parentLink.length && !$parentLink.hasClass('active')) {
                        $parentLink.addClass('active');
                        $parentLink.attr('aria-selected', 'true');
                        // 상위 메뉴의 dx-menu-item에도 active 관련 클래스 추가 (CSS 선택자 보완)
                        $parentItem.addClass('has-active-child');
                    }

                    // 하위 메뉴가 active이면 상위 메뉴는 항상 아코디언 펼침
                    const isExpanded = $parentItem.hasClass('dx-menu-item-expanded');
                    const $submenu = $parentItem.find('.dx-menu').first();
                    const isSubmenuVisible = $submenu.length &&
                        ($submenu.css('max-height') !== '0px' && $submenu.css('opacity') !== '0' &&
                            $submenu.css('display') !== 'none');

                    // dx-menu-item-expanded 클래스가 없거나 서브메뉴가 보이지 않으면 펼치기
                    // 단, active 메뉴의 상위 메뉴를 자동으로 펼칠 때는 화살표를 회전시키지 않음
                    if (!isExpanded || !isSubmenuVisible) {
                        expandMenuItem($parentItem, false); // updateArrow = false로 상위 화살표 회전 방지
                    } else {
                        // 이미 펼쳐져 있어도 dx-menu-item-expanded 클래스가 확실히 있는지 확인
                        if (!$parentItem.hasClass('dx-menu-item-expanded')) {
                            $parentItem.addClass('dx-menu-item-expanded');
                        }
                        // 서브메뉴가 보이도록 확실히 보장
                        if ($submenu.length) {
                            $submenu.css({
                                'height': 'auto',
                                'max-height': 'none',
                                'opacity': '1',
                                'display': 'block'
                            });
                        }
                    }
                });
            }
        });
    }

    // NOTE: legacy submenu toggle + expandedMenus persistence는 제거됨.
    // 현재는 dxMenu + active 기반 강제 펼침(forceParentActiveAndExpanded/expandActiveMenuParents)만 사용한다.

    /**
     * 메뉴 컨테이너 찾기 (통합된 함수)
     */
    function getMenuContainer() {
        return document.getElementById('menu') ||
            document.querySelector('.dx-drawer-panel-content #menu') ||
            document.querySelector('.dx-drawer-panel-body #menu');
    }

    /**
     * 사이드바 표시 모드 판별
     * - collapsed: 사이드바 접힘(축소) 상태 → dxMenu만 사용
     * - expanded: 사이드바 펼침 상태 → 커스텀 메뉴만 사용
     */
    function getSidebarDisplayMode() {
        const drawerWrapper = document.querySelector('.dx-drawer-wrapper');
        const isOpenedClass = drawerWrapper && drawerWrapper.classList.contains('dx-drawer-opened');
        // dxDrawer option이 있으면 우선
        if (drawerInstance && typeof drawerInstance.option === 'function') {
            try {
                const opened = !!drawerInstance.option('opened');
                return opened ? 'expanded' : 'collapsed';
            } catch (e) { }
        }
        return isOpenedClass ? 'expanded' : 'collapsed';
    }

    /**
     * 메뉴가 렌더링되어 있는지 확인 (모드별)
     */
    function hasRenderedMenu() {
        const menuContainer = getMenuContainer();
        if (!menuContainer) return false;

        const mode = getSidebarDisplayMode();
        if (mode === 'collapsed') {
            return menuInstance !== null;
        }
        // expanded: 커스텀 메뉴 DOM이 있으면 렌더링된 것으로 간주
        return !!menuContainer.querySelector('.sidebar-menu-custom');
    }

    /**
     * 메뉴 데이터를 dxMenu 형식으로 변환
     */
    function convertToDxMenuItems(items, parentKey = 'root') {
        // Router의 normalizeUrl 함수 사용 (일관성 보장)
        function normalizeKey(urlStr) {
            if (window.Router && window.Router.normalizeUrl) {
                return window.Router.normalizeUrl(urlStr);
            }
            return normalizeUrlForMatch(urlStr);
        }

        // href가 '#'인 대메뉴들이 key 충돌을 일으키지 않도록 안전한(셀렉터-friendly) 유니크 key 생성
        function hashString(str) {
            const s = String(str || '');
            let hash = 0;
            for (let i = 0; i < s.length; i++) {
                hash = ((hash << 5) - hash) + s.charCodeAt(i);
                hash |= 0; // 32-bit
            }
            // base36로 짧고 안전하게
            return Math.abs(hash).toString(36);
        }

        function makeGroupKey(label, idx) {
            const base = String(label || 'group');
            const h = hashString(base);
            // CSS selector / data-attribute / id에 안전한 문자만 사용
            return `grp_${parentKey}_${idx}_${h}`;
        }

        return items.map((item, idx) => {
            const rawHref = item.href || '#';
            const isRealRoute = rawHref && rawHref !== '#';
            const dxItem = {
                text: item.label,
                href: rawHref,
                // leaf(실제 라우트)면 href 기반 key, group(대메뉴)면 유니크 key
                key: isRealRoute ? normalizeKey(rawHref) : makeGroupKey(item.label, idx),
                icon: typeof item.icon === 'function' ? item.icon() : (item.icon || '')
            };

            // 자식 메뉴가 있으면 재귀적으로 변환
            if (item.children && item.children.length > 0) {
                dxItem.items = convertToDxMenuItems(item.children, dxItem.key);
            }

            return dxItem;
        });
    }

    /**
     * dxMenu 인스턴스를 안전하게 dispose
     * @returns {Promise} dispose 완료 Promise
     */
    function safeDisposeMenuInstance() {
        return new Promise((resolve) => {
            if (!menuInstance) {
                resolve();
                return;
            }

            // 이미 dispose 중이면 기다림
            if (menuInstanceDisposePromise) {
                menuInstanceDisposePromise.then(() => resolve());
                return;
            }

            menuInstanceDisposePromise = new Promise((disposeResolve) => {
                try {
                    const instance = menuInstance;
                    menuInstance = null; // 먼저 null로 설정하여 다른 곳에서 참조하지 않도록

                    // 이벤트 리스너 제거 (가능한 경우)
                    if (instance && typeof instance.off === 'function') {
                        try {
                            instance.off('selectionChanged');
                        } catch (e) {
                        }
                    }

                    // dispose 실행
                    if (instance && typeof instance.dispose === 'function') {
                        try {
                            instance.dispose();
                        } catch (e) {
                        }
                    }

                    // DOM 정리
                    try {
                        const menuContainer = getMenuContainer();
                        if (menuContainer) {
                            const dxMenuElements = menuContainer.querySelectorAll('.dx-menu, .dx-menu-item, .dx-menu-list');
                            dxMenuElements.forEach(el => {
                                try {
                                    if (el.parentNode) {
                                        el.parentNode.removeChild(el);
                                    }
                                } catch (e) {
                                    // 무시
                                }
                            });
                        }
                    } catch (e) {
                    }

                    disposeResolve();
                } catch (e) {
                    console.error('[SidebarManager] safeDisposeMenuInstance 오류:', e);
                    disposeResolve();
                } finally {
                    menuInstanceDisposePromise = null;
                }
            });

            menuInstanceDisposePromise.then(() => resolve());
        });
    }

    /**
     * dxMenu 인스턴스 생성 (상태 관리용)
     * @param {string} currentPage - 현재 페이지
     * @param {boolean} forceUpdate - 강제 업데이트 여부
     * @param {boolean} hidden - 숨김 처리 여부 (펼침 모드일 때 true)
     */
    async function ensureDxMenuInstance(currentPage, forceUpdate = false, hidden = false) {
        // 동시 호출 방지
        if (isCreatingMenuInstance) {
            return;
        }

        const menuContainer = getMenuContainer();
        if (!menuContainer) {
            console.error('[Menu] 메뉴 컨테이너를 찾을 수 없습니다.');
            return;
        }

        // DevExtreme이 로드되지 않았으면 대기
        if (typeof window.$ === 'undefined' || !window.$.fn.dxMenu) {
            // [정리] 재귀 setTimeout → 비재귀 waitFor (DevExtreme은 index.html에서 먼저 로드되어 보통 즉시 충족)
            waitFor(() => typeof window.$ !== 'undefined' && !!(window.$.fn && window.$.fn.dxMenu),
                () => ensureDxMenuInstance(currentPage, forceUpdate, hidden), { timeoutMs: 5000 });
            return;
        }

        // 기존 인스턴스가 있고 forceUpdate가 false이면 스킵
        if (menuInstance && !forceUpdate) {
            return;
        }

        isCreatingMenuInstance = true;

        try {
            // 기존 인스턴스 안전하게 제거
            await safeDisposeMenuInstance();

            // 숨김 모드일 때는 별도 컨테이너 사용 (DOM 충돌 방지)
            let dxMenuContainer = menuContainer;
            if (hidden) {
                // 숨김용 dxMenu 컨테이너 생성
                let hiddenContainer = document.getElementById('dx-menu-hidden-container');
                if (!hiddenContainer) {
                    hiddenContainer = document.createElement('div');
                    hiddenContainer.id = 'dx-menu-hidden-container';
                    hiddenContainer.style.display = 'none';
                    hiddenContainer.style.position = 'absolute';
                    hiddenContainer.style.left = '-9999px';
                    hiddenContainer.style.top = '-9999px';
                    hiddenContainer.style.width = '1px';
                    hiddenContainer.style.height = '1px';
                    hiddenContainer.style.overflow = 'hidden';
                    document.body.appendChild(hiddenContainer);
                }
                dxMenuContainer = hiddenContainer;
                dxMenuContainer.innerHTML = '';
            } else {
                // 일반 모드일 때는 메뉴 컨테이너 초기화
                menuContainer.innerHTML = '';
            }

            // 메뉴 데이터 가져오기 및 변환
            const menuData = getFilteredNavItems();
            const dxMenuItems = convertToDxMenuItems(menuData);
            menuDataCache = dxMenuItems;

            // Router에서 현재 페이지 가져오기
            const actualCurrentPage = currentPage || getCurrentPageFromRouter() || getCurrentPage();
            function normalizeCurrentPage(urlStr) {
                if (window.Router && window.Router.normalizeUrl) {
                    return window.Router.normalizeUrl(urlStr);
                }
                return normalizeUrlForMatch(urlStr);
            }
            const normalizedCurrentPage = normalizeCurrentPage(actualCurrentPage || 'main.html');


            // DevExtreme dxMenu 초기화
            menuInstance = window.$(dxMenuContainer).dxMenu({
                dataSource: dxMenuItems,
                displayExpr: 'text',
                itemsExpr: 'items',
                orientation: 'vertical',
                // active는 모드 전환에도 유지되어야 하므로 저장된 key가 있으면 우선 사용
                selectedItemKeys: [getLastActiveRouteKey() || normalizedCurrentPage],
                itemTemplate: function (itemData, index, element) {
                    const icon = itemData.icon || '';
                    const text = itemData.text || '';
                    const hasChildren = itemData.items && itemData.items.length > 0;
                    const href = itemData.href || '#';

                    if (hasChildren) {
                        var child_count = itemData.items.filter(x => x.items).length > 0 ? 2 : 1;
                        element.html(`
                          <button class="sidebar-menu-link" data-menu-toggle="dx-${itemData.key}" data-href="${href}" data-depth="${child_count}">
                            ${icon ? `<span class="sidebar-menu-icon">${icon}</span>` : ''}
                            <span class="sidebar-menu-text">${text}</span>
                            ${createLucideIcon('ChevronDown', 16, 'currentColor', 'sidebar-menu-arrow')}
                          </button>
                        `);
                    } else {
                        const isExternal = href.startsWith('http');
                        element.html(`
                          <a href="${href}" class="sidebar-menu-link" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                            ${icon ? `<span class="sidebar-menu-icon">${icon}</span>` : ''}
                            <span class="sidebar-menu-text">${text}</span>
                            ${isExternal ? createLucideIcon('ExternalLink', 12, 'currentColor') : ''}
                          </a>
                        `);
                    }
                },
                onItemClick: function (e) {
                    debugger;
                    const itemData = e.itemData;
                    if (!itemData) return;

                    // 접힘(collapsed) 모드 전용: 그룹(자식 있는 항목)은 dxMenu 기본 팝업 동작에 맡긴다.
                    if (itemData.items && itemData.items.length > 0) {
                        return;
                    }

                    // leaf 링크가 있는 경우에만 네비게이션
                    if (itemData.href && itemData.href !== '#') {
                        e.event.preventDefault();
                        e.event.stopPropagation();

                        // 접힘 모드와 펼침 모드 모두 Router.navigate를 직접 호출하여 탭 기능이 정상 작동하도록 보장
                        // Router.navigate는 routeChangeStart 이벤트를 발행하고, TabManager가 탭을 추가/활성화함
                        const mode = getSidebarDisplayMode();
                        if (mode === 'collapsed') {
                            // 접힘 모드: Router.navigate 직접 호출 (탭 추가 보장)
                            if (window.Router && window.Router.navigate) {
                                window.Router.navigate(itemData.href, {
                                    pushState: true,
                                    skipAnimation: false
                                });
                            } else {
                                console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
                            }
                        } else {
                            // 펼침 모드: 커스텀 메뉴 링크 클릭 트리거 (일관성 유지)
                            const menuContainer = getMenuContainer();
                            if (menuContainer) {
                                const customMenuLink = menuContainer.querySelector(`a.sidebar-menu-link[href="${itemData.href}"]`);
                                if (customMenuLink) {
                                    // 커스텀 메뉴 링크 클릭 이벤트 트리거
                                    customMenuLink.click();
                                } else {
                                    // 커스텀 메뉴 링크를 찾을 수 없으면 직접 Router로 네비게이션 (fallback)
                                    if (window.Router && window.Router.navigate) {
                                        window.Router.navigate(itemData.href, {
                                            pushState: true,
                                            skipAnimation: false
                                        });
                                    } else {
                                        console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
                                    }
                                }
                            }
                        }

                        // 모바일에서 메뉴 클릭 시 사이드바 닫기
                        if (window.innerWidth < 768 && drawerInstance) {
                            setTimeout(() => {
                                drawerInstance.hide();
                            }, 100);
                        }
                    }
                },
                onSelectionChanged: function (e) {
                    debugger;
                    const selectedKeys = e.selectedItemKeys || [];
                    if (selectedKeys.length > 0) {
                        const selectedKey = selectedKeys[0];
                        // 펼침 모드일 때 커스텀 메뉴 동기화
                        if (hidden) {
                            syncCustomMenuFromDxMenu(selectedKey);
                        }
                    }
                },
                cssClass: 'sidebar-menu-dx',
                stylingMode: 'custom',
                adaptivityEnabled: false,
                showFirstSubmenuMode: 'onHover',
                showSubmenuMode: 'onHover',
                animationEnabled: false,
                selectionMode: 'single',
                selectByClick: true,
                hoverStateEnabled: false,
            }).dxMenu('instance');

        } catch (e) {
            console.error('[SidebarManager] dxMenu 인스턴스 생성 오류:', e);
            menuInstance = null;
        } finally {
            isCreatingMenuInstance = false;
        }
    }

    /**
     * dxMenu의 상태를 커스텀 메뉴에 동기화
     * @param {string} selectedKey - 선택된 페이지 키
     */
    function syncCustomMenuFromDxMenu(selectedKey) {
        const menuContainer = getMenuContainer();
        if (!menuContainer) return;

        const customMenu = menuContainer.querySelector('.sidebar-menu-custom');
        if (!customMenu) return;

        // 모든 링크 active 해제
        const allLinks = customMenu.querySelectorAll('.sidebar-menu-link');
        allLinks.forEach(link => {
            link.classList.remove('active');
            link.removeAttribute('aria-selected');
        });

        // 모든 부모 항목의 has-active-child 제거
        const allParentItems = customMenu.querySelectorAll('.dx-menu-item-has-submenu');
        allParentItems.forEach(item => {
            item.classList.remove('has-active-child');
        });

        // 선택된 키와 일치하는 링크 찾기
        function normalizeUrl(urlStr) {
            if (window.Router && window.Router.normalizeUrl) {
                return window.Router.normalizeUrl(urlStr);
            }
            return normalizeUrlForMatch(urlStr);
        }

        const normalizedSelectedKey = normalizeUrl(selectedKey);
        let activeLink = null;

        allLinks.forEach(link => {
            if (activeLink) return;
            if (link.tagName !== 'A') return;
            const href = link.getAttribute('href');
            if (!href || href === '#') return;
            const hrefNormalized = normalizeUrl(href);
            if (hrefNormalized === normalizedSelectedKey || href === selectedKey) {
                link.classList.add('active');
                link.setAttribute('aria-selected', 'true');
                activeLink = link;
            }
        });

        // active 링크가 있으면 부모 항목에도 has-active-child 추가
        if (activeLink) {
            let parent = activeLink.closest('.dx-menu-item-has-submenu');
            while (parent) {
                parent.classList.add('has-active-child');
                const parentLink = parent.querySelector('.sidebar-menu-link');
                if (parentLink) {
                    parentLink.classList.add('active');
                }
                parent = parent.parentElement?.closest('.dx-menu-item-has-submenu');
            }
        }
    }

    /**
     * DevExtreme dxMenu 초기화 (메뉴 렌더링)
     */
    function renderMenu(currentPage, forceUpdate = false) {
        // dxMenu를 항상 상태 관리의 소스로 사용
        // 펼침 모드일 때는 dxMenu를 생성하되 숨김 처리하고, 커스텀 메뉴를 표시
        const mode = getSidebarDisplayMode();
        const menuContainer = getMenuContainer();

        if (!menuContainer) {
            console.error('[Menu] 메뉴 컨테이너를 찾을 수 없습니다.');
            return;
        }

        // 펼침 모드일 때는 커스텀 메뉴를 렌더링하되, dxMenu도 함께 관리
        if (mode === 'expanded') {
            // dxMenu가 없으면 먼저 생성 (상태 관리용, 숨김 처리)
            if (!menuInstance) {
                ensureDxMenuInstance(currentPage, forceUpdate, true); // true = 숨김 처리
            }
            // 커스텀 메뉴 렌더링 (dxMenu 상태 동기화)
            return renderCustomMenu(currentPage, forceUpdate);
        }

        // 접힘 모드일 때는 dxMenu를 표시 모드로 생성하고, 커스텀 메뉴도 렌더링하되 숨김 처리
        // 이렇게 하면 접힘 모드에서도 dxMenu 클릭 시 커스텀 메뉴 링크를 찾을 수 있어 동일한 동작 보장
        // dxMenu가 없으면 먼저 생성
        if (!menuInstance) {
            ensureDxMenuInstance(currentPage, forceUpdate, false); // false = 표시 모드
        } else if (!forceUpdate) {
            // 기존 인스턴스가 있고 forceUpdate가 false이면 active 상태만 업데이트
            if (window.SidebarManager._isUpdatingMenu) {
                return;
            }
            window.SidebarManager._isUpdatingMenu = true;
            updateMenuActiveState(currentPage);
            setTimeout(() => {
                window.SidebarManager._isUpdatingMenu = false;
            }, 100);
            // 접힘 모드에서도 커스텀 메뉴가 없으면 렌더링 (숨김 처리)
            const existingCustomMenu = menuContainer.querySelector('.sidebar-menu-custom');
            if (!existingCustomMenu) {
                renderCustomMenu(currentPage, false);
            }
            return;
        } else {
            // forceUpdate가 true이면 재생성
            // 안전하게 dispose 후 재생성
            safeDisposeMenuInstance().then(() => {
                ensureDxMenuInstance(currentPage, forceUpdate, false);
                renderCustomMenu(currentPage, true);
            }).catch((e) => {
                ensureDxMenuInstance(currentPage, forceUpdate, false);
                renderCustomMenu(currentPage, true);
            });
            return; // 비동기 처리 중이므로 여기서 반환
        }

        // 메뉴 데이터 가져오기 및 변환
        const menuData = getFilteredNavItems();
        const dxMenuItems = convertToDxMenuItems(menuData);
        menuDataCache = dxMenuItems;

        // Router에서 현재 페이지 가져오기 (단일 진실 공급원)
        // currentPage가 전달되지 않았으면 Router에서 가져오기
        const actualCurrentPage = currentPage || getCurrentPageFromRouter() || getCurrentPage();
        // Router의 normalizeUrl 사용 (메뉴 key와 일치하도록)
        function normalizeCurrentPage(urlStr) {
            if (window.Router && window.Router.normalizeUrl) {
                return window.Router.normalizeUrl(urlStr);
            }
            return normalizeUrlForMatch(urlStr);
        }
        const normalizedCurrentPage = normalizeCurrentPage(actualCurrentPage || 'main.html');

        // 메뉴 컨테이너 초기화
        menuContainer.innerHTML = '';

        try {
            // DevExtreme dxMenu 초기화 (기존 디자인과 동일하게)
            menuInstance = window.$(menuContainer).dxMenu({
                dataSource: dxMenuItems,
                displayExpr: 'text',
                itemsExpr: 'items',
                orientation: 'vertical',
                // 현재 페이지를 선택된 상태로 설정 (Router와 동기화)
                // active는 모드 전환에도 유지되어야 하므로 저장된 key가 있으면 우선 사용
                selectedItemKeys: [getLastActiveRouteKey() || normalizedCurrentPage],
                // 커스텀 아이템 템플릿 (기존 스타일과 완전히 동일)
                itemTemplate: function (itemData, index, element) {
                    const icon = itemData.icon || '';
                    const text = itemData.text || '';
                    const hasChildren = itemData.items && itemData.items.length > 0;
                    const href = itemData.href || '#';

                    // 기존 메뉴와 완전히 동일한 구조: ul > li > button/a
                    if (hasChildren) {
                        var child_count = itemData.items.filter(x => x.items).length > 0 ? 2 : 1;
                        // 자식이 있으면 button 태그
                        element.html(`
                          <button class="sidebar-menu-link" data-menu-toggle="dx-${itemData.key}" data-href="${href}" data-depth="${child_count}">
                            ${icon ? `<span class="sidebar-menu-icon">${icon}</span>` : ''}
                            <span class="sidebar-menu-text">${text}</span>
                            ${createLucideIcon('ChevronDown', 16, 'currentColor', 'sidebar-menu-arrow')}
                          </button>
                        `);
                    } else {
                        // 자식이 없으면 a 태그
                        const isExternal = href.startsWith('http');
                        element.html(`
                          <a href="${href}" class="sidebar-menu-link" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                            ${icon ? `<span class="sidebar-menu-icon">${icon}</span>` : ''}
                            <span class="sidebar-menu-text">${text}</span>
                            ${isExternal ? createLucideIcon('ExternalLink', 12, 'currentColor') : ''}
                          </a>
                        `);
                    }
                },
                onItemClick: function (e) {
                    debugger;
                    const itemData = e.itemData;
                    if (!itemData) return;
                    
                    // 접힘(collapsed) 모드 전용: 그룹(자식 있는 항목)은 dxMenu 기본 팝업 동작에 맡긴다.
                    if (itemData.items && itemData.items.length > 0) {
                        emitMenuGroupItemClick({
                            source: 'dx-menu',
                            itemData: itemData,
                            sidebarMode: getSidebarDisplayMode(),
                            originalEvent: e.event
                        });
                        return;
                    }

                    // leaf 링크가 있는 경우에만 네비게이션
                    if (itemData.href && itemData.href !== '#') {
                        e.event.preventDefault();
                        e.event.stopPropagation();

                        // 접힘 모드와 펼침 모드 모두 Router.navigate를 직접 호출하여 탭 기능이 정상 작동하도록 보장
                        // Router.navigate는 routeChangeStart 이벤트를 발행하고, TabManager가 탭을 추가/활성화함
                        const mode = getSidebarDisplayMode();
                        if (mode === 'collapsed') {
                            // 접힘 모드: Router.navigate 직접 호출 (탭 추가 보장)
                            if (window.Router && window.Router.navigate) {
                                window.Router.navigate(itemData.href, {
                                    pushState: true,
                                    skipAnimation: false
                                });
                            } else {
                                console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
                            }
                        } else {
                            // 펼침 모드: 커스텀 메뉴 링크 클릭 트리거 (일관성 유지)
                            const menuContainer = getMenuContainer();
                            if (menuContainer) {
                                const customMenuLink = menuContainer.querySelector(`a.sidebar-menu-link[href="${itemData.href}"]`);
                                if (customMenuLink) {
                                    // 커스텀 메뉴 링크 클릭 이벤트 트리거
                                    customMenuLink.click();
                                } else {
                                    // 커스텀 메뉴 링크를 찾을 수 없으면 직접 Router로 네비게이션 (fallback)
                                    if (window.Router && window.Router.navigate) {
                                        window.Router.navigate(itemData.href, {
                                            pushState: true,
                                            skipAnimation: false
                                        });
                                    } else {
                                        console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
                                    }
                                }
                            }
                        }

                        // 모바일에서 메뉴 클릭 시 사이드바 닫기
                        if (window.innerWidth < 768 && drawerInstance) {
                            setTimeout(() => {
                                drawerInstance.hide();
                            }, 100);
                        }
                    }
                },
                // DevExtreme 기본 스타일 제거하고 커스텀 스타일만 사용
                cssClass: 'sidebar-menu-dx',
                // DevExtreme 기본 스타일 오버라이드
                stylingMode: 'custom',
                // 모바일 대응 비활성화 (기존 방식 유지)
                adaptivityEnabled: false,
                // 접힘 시 서브는 onClick(기본). 호버로 바꾸려면 setCollapsedSubmenuInteractionMode('onHover')
                ...getDxMenuSubmenuModesForCurrentSidebar(),
                // 애니메이션 비활성화 (기존 CSS transition 사용)
                animationEnabled: false,
                // 선택 모드
                selectionMode: 'single',
                // 선택된 항목 표시
                // 대메뉴(자식 있는 항목)는 클릭 시 "선택"이 아니라 "아코디언 토글"로만 동작해야 함
                // (탭 이동으로 강제 펼침된 경우에도 한번에 접히도록 보장)
                // 접힘 상태에서는 dxMenu 기본 선택 동작 사용
                selectByClick: true,
                // DevExtreme 기본 hover 효과 제거
                hoverStateEnabled: false,
                // collapsed에서는 dxMenu 기본 서브메뉴 팝업/오버레이 허용
            }).dxMenu('instance');

            // dxMenu의 기본 스타일을 제거하고 기존 커스텀 스타일만 사용
            // dxMenu가 생성한 요소에 기존 클래스 구조 적용
            setTimeout(() => {
                const menuElement = window.$(menuContainer);

                // dxMenu 루트 요소 스타일 설정
                menuElement.css({
                    'height': 'auto',
                    'width': '100%'
                });

                // dxMenu vertical 컨테이너 스타일 설정
                const dxMenuVertical = menuElement.find('.dx-menu-vertical');
                if (dxMenuVertical.length) {
                    dxMenuVertical.css({
                        'height': 'auto',
                        'width': '100%'
                    });
                }

                // dxMenu가 생성한 ul에 기존 클래스 추가
                const dxMenuList = menuElement.find('.dx-menu-list');
                if (dxMenuList.length) {
                    dxMenuList.addClass('sidebar-menu');
                    // dxMenu의 기본 스타일 제거
                    dxMenuList.css({
                        'list-style': 'none',
                        'padding': '0',
                        'margin': '0',
                        'background': 'transparent',
                        'border': 'none',
                        'height': 'auto',
                        'width': '100%'
                    });
                }

                // dxMenu 아이템에 기존 클래스 구조 적용
                const dxMenuItems = menuElement.find('.dx-menu-item');
                dxMenuItems.each(function () {
                    const $item = window.$(this);
                    // 기존 sidebar-menu-item 클래스 추가
                    $item.addClass('sidebar-menu-item');
                    // dxMenu 기본 스타일 제거
                    $item.css({
                        'margin-bottom': '0.25rem',
                        'background': 'transparent',
                        'border': 'none',
                        'padding': '0',
                        'height': 'auto',
                        'width': '100%'
                    });

                    // dxMenu 아이템 wrapper 스타일 제거
                    const $wrapper = $item.closest('.dx-menu-item-wrapper');
                    if ($wrapper.length) {
                        $wrapper.css({
                            'height': 'auto',
                            'width': '100%'
                        });
                    }

                    // dxMenu 아이템 컨텐츠 스타일 제거
                    const $content = $item.find('.dx-menu-item-content');
                    $content.css({
                        'padding': '0',
                        'background': 'transparent',
                        'border': 'none',
                        'height': 'auto',
                        'width': '100%',
                        'min-height': '0',
                        'display': 'block'
                    });

                    // sidebar-menu-link 폭 100% 보장
                    const $link = $content.find('.sidebar-menu-link');
                    if ($link.length) {
                        $link.css({
                            'width': '100%',
                            'max-width': '100%',
                            'box-sizing': 'border-box'
                        });
                    }
                });

                // 선택된 항목에 active 클래스 추가 (초기 로드 시)
                setTimeout(() => {
                    const currentPageFromRouter = getCurrentPageFromRouter();
                    function normalizePage(urlStr) {
                        if (window.Router && window.Router.normalizeUrl) {
                            return window.Router.normalizeUrl(urlStr);
                        }
                        return normalizeUrlForMatch(urlStr);
                    }
                    const normalizedPage = normalizePage(currentPageFromRouter || normalizedCurrentPage);

                    // selectedItemKeys 업데이트
                    if (menuInstance) {
                        try {
                            menuInstance.option('selectedItemKeys', [normalizedPage]);
                        } catch (e) {
                        }
                    }

                    // 선택된 항목에 active 클래스 추가
                    const selectedItems = menuElement.find('.dx-menu-item.dx-state-selected');
                    selectedItems.find('.sidebar-menu-link').addClass('active').attr('aria-selected', 'true');

                    // dx-state-selected 항목이 서브 메뉴에 있으면 상위 메뉴도 active 클래스 추가 및 dx-menu-item-expanded 처리
                    selectedItems.each(function () {
                        const $selectedItem = window.$(this);
                        const $selectedLink = $selectedItem.find('.sidebar-menu-link');

                        // active 클래스가 있는 항목이면 상위 메뉴에도 active 클래스 추가 및 펼치기
                        if ($selectedLink.hasClass('active')) {
                            $selectedItem.parents('.dx-menu-item-has-submenu').each(function () {
                                const $parentItem = window.$(this);
                                const $parentLink = $parentItem.find('.sidebar-menu-link').first();

                                // 상위 메뉴에도 active 클래스 추가 (서브메뉴와 대메뉴 모두 active 컬러)
                                if ($parentLink.length && !$parentLink.hasClass('active')) {
                                    $parentLink.addClass('active');
                                    $parentLink.attr('aria-selected', 'true');
                                }

                                // 상위 메뉴 펼치기 (접혀져 있으면 펼치기, 이미 펼쳐져 있으면 유지)
                                const isExpanded = $parentItem.hasClass('dx-menu-item-expanded');
                                const $submenu = $parentItem.find('.dx-menu').first();
                                let isSubmenuVisible = false;
                                if ($submenu.length) {
                                    const maxHeight = $submenu.css('max-height');
                                    const opacity = $submenu.css('opacity');
                                    const display = $submenu.css('display');
                                    const visibility = $submenu.css('visibility');

                                    isSubmenuVisible = (
                                        maxHeight !== '0px' &&
                                        maxHeight !== '0' &&
                                        opacity !== '0' &&
                                        opacity !== '0px' &&
                                        display !== 'none' &&
                                        visibility !== 'hidden'
                                    );
                                }

                                if (!isExpanded || !isSubmenuVisible) {
                                    expandMenuItem($parentItem, false); // updateArrow = false로 상위 화살표 회전 방지
                                } else {
                                    // 이미 펼쳐져 있으면 유지 (닫지 않음)
                                }
                            });
                        }
                    });

                    // 선택되지 않은 항목의 active 클래스 제거
                    const allLinks = menuElement.find('.sidebar-menu-link');
                    allLinks.each(function () {
                        const $link = window.$(this);
                        const $menuItem = $link.closest('.dx-menu-item');
                        if ($menuItem.length && !$menuItem.hasClass('dx-state-selected')) {
                            $link.removeClass('active').removeAttr('aria-selected');
                        }
                    });
                }, 100);

                // 서브메뉴 구조를 기존 방식과 동일하게
                const drawerWrapper = document.querySelector('.dx-drawer-wrapper');
                const isDrawerOpened = drawerWrapper && drawerWrapper.classList.contains('dx-drawer-opened');

                // 모든 서브메뉴 항목에 대해 서브메뉴를 DOM에 렌더링
                // 메뉴 데이터를 직접 사용하여 서브메뉴 생성
                const menuData = getFilteredNavItems();
                const dxSubmenus = menuElement.find('.dx-menu-item.dx-menu-item-has-submenu');
                dxSubmenus.each(function () {
                    const $submenuItem = window.$(this);

                    // 서브메뉴 찾기 (인라인 서브메뉴만, 오버레이는 제외)
                    let $submenu = $submenuItem.find('.dx-menu').not('.dx-overlay, .dx-overlay-wrapper, .dx-submenu');

                    // 서브메뉴가 없으면 메뉴 데이터에서 찾아서 생성
                    if (!$submenu.length) {
                        // 메뉴 버튼에서 key 찾기
                        const $button = $submenuItem.find('[data-menu-toggle]');
                        if ($button.length) {
                            const menuToggle = $button.attr('data-menu-toggle');
                            if (menuToggle) {
                                // key 추출 (dx- 제거)
                                const key = menuToggle.replace('dx-', '');

                                // 메뉴 데이터에서 해당 항목 찾기
                                function findMenuItem(items, targetKey) {
                                    if (!items) return null;
                                    for (let i = 0; i < items.length; i++) {
                                        const item = items[i];
                                        const itemKey = normalizeUrlForMatch(item.href || item.label);
                                        if (itemKey === targetKey || item.label === targetKey) {
                                            return item;
                                        }
                                        if (item.children) {
                                            const found = findMenuItem(item.children, targetKey);
                                            if (found) return found;
                                        }
                                    }
                                    return null;
                                }

                                const itemData = findMenuItem(menuData, key);
                                if (itemData && itemData.children && itemData.children.length > 0) {
                                    // dxMenu 형식으로 변환
                                    const dxItemData = {
                                        key: key,
                                        text: itemData.label,
                                        href: itemData.href,
                                        icon: typeof itemData.icon === 'function' ? itemData.icon() : (itemData.icon || ''),
                                        items: itemData.children.map(child => ({
                                            key: normalizeUrlForMatch(child.href || child.label),
                                            text: child.label,
                                            href: child.href,
                                            icon: typeof child.icon === 'function' ? child.icon() : (child.icon || ''),
                                            items: child.children ? child.children.map(grandChild => ({
                                                key: normalizeUrlForMatch(grandChild.href || grandChild.label),
                                                text: grandChild.label,
                                                href: grandChild.href,
                                                icon: typeof grandChild.icon === 'function' ? grandChild.icon() : (grandChild.icon || '')
                                            })) : undefined
                                        }))
                                    };

                                    // 서브메뉴 직접 생성
                                    createInlineSubmenu($submenuItem, dxItemData);
                                    $submenu = $submenuItem.find('.dx-menu').not('.dx-overlay, .dx-overlay-wrapper, .dx-submenu');
                                }
                            }
                        }
                    }

                    if ($submenu.length) {
                        // 아코디언 스타일 적용
                        applyAccordionStyle($submenu);

                        // 초기 상태 설정 (닫힌 상태)
                        $submenu.css({
                            'max-height': '0',
                            'opacity': '0'
                        });

                        // 사이드바가 열린 상태에서 서브메뉴가 활성화되어 있으면 펼치기
                        if (isDrawerOpened && $submenuItem.hasClass('dx-menu-item-expanded')) {
                            expandMenuItem($submenuItem);
                        } else {
                            // 닫힌 상태로 초기화
                            $submenuItem.find('button, a').attr('aria-expanded', 'false');
                        }
                    }
                });

                // 활성화된 메뉴의 상위 메뉴들도 자동으로 active 클래스 추가 및 펼치기
                // 선택된 메뉴가 있는 대메뉴는 항상 펼침 상태여야 함 (사이드바 상태와 관계없이)
                // 서브메뉴와 대메뉴 모두 active 컬러 적용
                const activeLinks = menuElement.find('.sidebar-menu-link.active');
                activeLinks.each(function () {
                    const $activeLink = window.$(this);
                    const $activeMenuItem = $activeLink.closest('.dx-menu-item');

                    // 활성 링크가 있는 모든 상위 메뉴에 active 클래스 추가 및 펼치기
                    // 이미 펼쳐져 있어도 확실히 펼쳐져 있는지 확인하고 필요시 다시 펼치기
                    $activeMenuItem.parents('.dx-menu-item-has-submenu').each(function () {
                        const $parentItem = window.$(this);
                        // DevExtreme dxMenu 구조에 맞게 상위 메뉴 링크 찾기
                        const $parentLink = $parentItem.find('.dx-menu-item-wrapper .sidebar-menu-link').first() ||
                            $parentItem.find('.sidebar-menu-link').first();

                        // 상위 메뉴에도 active 클래스 추가 (서브메뉴와 대메뉴 모두 active 컬러)
                        if ($parentLink.length && !$parentLink.hasClass('active')) {
                            $parentLink.addClass('active');
                            $parentLink.attr('aria-selected', 'true');
                            // 상위 메뉴의 dx-menu-item에도 active 관련 클래스 추가 (CSS 선택자 보완)
                            $parentItem.addClass('has-active-child');
                        }

                        // 하위 메뉴가 active이면 상위 메뉴는 항상 아코디언 펼침
                        // 페이지 이동 시 접혀져 있는 상위 메뉴를 펼치기 (기존에 펼쳐져 있는 메뉴는 유지)
                        const isExpanded = $parentItem.hasClass('dx-menu-item-expanded');
                        const $submenu = $parentItem.find('.dx-menu').first();

                        // 서브메뉴가 보이는지 확인 (여러 조건 체크)
                        let isSubmenuVisible = false;
                        if ($submenu.length) {
                            const maxHeight = $submenu.css('max-height');
                            const opacity = $submenu.css('opacity');
                            const display = $submenu.css('display');
                            const visibility = $submenu.css('visibility');

                            isSubmenuVisible = (
                                maxHeight !== '0px' &&
                                maxHeight !== '0' &&
                                opacity !== '0' &&
                                opacity !== '0px' &&
                                display !== 'none' &&
                                visibility !== 'hidden'
                            );
                        }

                        // 선택된 메뉴가 있는 대메뉴는 항상 펼침 상태 보장
                        // 접혀져 있으면 펼치기, 이미 펼쳐져 있으면 유지 (닫지 않음)
                        // 단, 자동으로 펼칠 때는 화살표를 회전시키지 않음
                        if (!isExpanded || !isSubmenuVisible) {
                            expandMenuItem($parentItem, false); // updateArrow = false로 상위 화살표 회전 방지
                        } else {
                            // 이미 펼쳐져 있어도 dx-menu-item-expanded 클래스가 확실히 있는지 확인
                            // 기존에 펼쳐져 있는 메뉴는 유지 (닫지 않음)
                            if (!$parentItem.hasClass('dx-menu-item-expanded')) {
                                $parentItem.addClass('dx-menu-item-expanded');
                            }
                            // 서브메뉴가 보이도록 확실히 보장 (기존에 펼쳐져 있는 메뉴 유지)
                            if ($submenu.length) {
                                $submenu.css({
                                    'height': 'auto',
                                    'max-height': 'none',
                                    'opacity': '1',
                                    'display': 'block',
                                    'visibility': 'visible'
                                });
                            }
                        }
                    });
                });

                // 오버레이 제거 (즉시 및 주기적으로, 중복 호출 방지)
                if (isDrawerOpened) {
                    // debounce를 위한 타이머 관리
                    if (!window.SidebarManager._overlayRemoveTimer) {
                        window.SidebarManager._overlayRemoveTimer = null;
                    }

                    const debouncedRemoveOverlays = () => {
                        if (window.SidebarManager._overlayRemoveTimer) {
                            clearTimeout(window.SidebarManager._overlayRemoveTimer);
                        }
                        window.SidebarManager._overlayRemoveTimer = setTimeout(() => {
                            removeMenuOverlays();
                            window.SidebarManager._overlayRemoveTimer = null;
                        }, 50);
                    };

                    // 즉시 한 번 실행
                    removeMenuOverlays();

                    // 주기적으로 실행 (debounce 적용)
                    debouncedRemoveOverlays();
                    setTimeout(debouncedRemoveOverlays, 200);
                    setTimeout(debouncedRemoveOverlays, 400);

                    // MutationObserver로 오버레이 생성 감지 및 제거
                    if (typeof MutationObserver !== 'undefined') {
                        const overlayObserver = new MutationObserver(function (mutations) {
                            debouncedRemoveOverlays();
                        });

                        // body를 관찰하여 오버레이 생성 감지
                        overlayObserver.observe(document.body, {
                            childList: true,
                            subtree: true
                        });

                        // 일정 시간 후 observer 해제 (메모리 누수 방지)
                        setTimeout(() => {
                            overlayObserver.disconnect();
                        }, 10000);
                    }
                }

                // 접힘 모드에서 dxMenu 내부 링크를 직접 클릭한 경우를 처리 (dxMenu의 onItemClick이 커스텀 메뉴 링크를 클릭하지만, 직접 클릭도 처리)
            }, 100);
            (function setupLeafLinkNavigationBridge() {
                if (!menuContainer || menuContainer.hasAttribute('data-leaf-link-bridge')) return;
                menuContainer.setAttribute('data-leaf-link-bridge', 'true');

                menuContainer.addEventListener('click', function (ev) {
                    const a = ev.target && ev.target.closest ? ev.target.closest('a.sidebar-menu-link[href]') : null;
                    if (!a) return;
                    const href = a.getAttribute('href');
                    if (!href || href === '#' || href.startsWith('http')) return;


                    // Sidebar 내부 링크는 항상 Router로 처리 (SPA 유지)
                    ev.preventDefault();
                    ev.stopPropagation();
                    ev.stopImmediatePropagation();

                    // dxMenu의 selectedItemKeys 업데이트 (상태 관리)
                    // 접힘 모드와 펼침 모드 모두 동일한 방식으로 처리
                    if (menuInstance) {
                        try {
                            function normalizeUrl(urlStr) {
                                if (window.Router && window.Router.normalizeUrl) {
                                    return window.Router.normalizeUrl(urlStr);
                                }
                                return normalizeUrlForMatch(urlStr);
                            }
                            const normalizedHref = normalizeUrl(href);
                            menuInstance.option('selectedItemKeys', [normalizedHref]);
                        } catch (err) {
                        }
                    }

                    // Router를 통해 네비게이션
                    // routeChangeStart 이벤트에서 탭 기능 상태를 확인하여:
                    // - 탭 기능이 켜져있으면: 탭 추가 (펼침 모드와 동일)
                    // - 탭 기능이 꺼져있으면: 탭 없이 직접 이동 (펼침 모드와 동일)
                    // 접힘 모드와 펼침 모드 모두 동일한 방식으로 동작하도록 보장
                    if (window.Router && window.Router.navigate) {
                        window.Router.navigate(href, { pushState: true, skipAnimation: false });
                    } else {
                        console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
                    }
                }, true);
            })();

            // collapsed 모드에서는 커스텀 팝오버를 사용하지 않음
        } catch (e) {
            console.error('[SidebarManager] dxMenu 초기화 오류:', e);
            menuInstance = null;
        }
    }

    /**
     * 펼침(expanded) 모드 전용: 커스텀 메뉴 렌더링
     * - dxMenu 인스턴스를 완전히 제거하고 DOM 기반 아코디언만 사용
     */
    function renderCustomMenu(currentPage, forceUpdate = false) {
        const menuContainer = getMenuContainer();
        if (!menuContainer) return;

        // dxMenu 인스턴스는 유지 (상태 관리용)
        // dxMenu가 없으면 먼저 생성 (숨김 모드)
        if (!menuInstance) {
            ensureDxMenuInstance(currentPage, forceUpdate, true);
            // dxMenu 인스턴스 생성 대기 (비동기 처리)
            let retries = 0;
            const maxRetries = 20;
            function waitForMenuInstance() {
                if (menuInstance || retries >= maxRetries) {
                    if (!menuInstance) {
                        console.warn('[Sidebar] dxMenu 인스턴스 생성 대기 중 타임아웃');
                    }
                    continueRenderCustomMenu();
                } else {
                    retries++;
                    setTimeout(waitForMenuInstance, 50);
                }
            }
            waitForMenuInstance();
            return;
        }

        continueRenderCustomMenu();

        function continueRenderCustomMenu() {
            // 모드 확인: 접힘 모드에서는 dxMenu를 제거하지 않음
            const currentDisplayMode = getSidebarDisplayMode();
            const isCollapsed = currentDisplayMode === 'collapsed';

            // 이미 커스텀 메뉴가 있고 forceUpdate가 아니면 내용 확인 후 결정
            const existingCustomMenu = menuContainer.querySelector('.sidebar-menu-custom');
            if (!forceUpdate && existingCustomMenu) {
                // 커스텀 메뉴가 실제로 내용이 있는지 확인
                const hasContent = existingCustomMenu.children && existingCustomMenu.children.length > 0;
                if (hasContent) {
                    // dxMenu의 상태를 읽어서 커스텀 메뉴에 동기화
                    if (menuInstance) {
                        try {
                            const selectedKeys = menuInstance.option('selectedItemKeys') || [];
                            if (selectedKeys.length > 0) {
                                syncCustomMenuFromDxMenu(selectedKeys[0]);
                            } else {
                                // selectedItemKeys가 없으면 updateMenuActiveState로 dxMenu 상태 업데이트 후 동기화
                                updateMenuActiveState(currentPage);
                                setTimeout(() => {
                                    const updatedKeys = menuInstance.option('selectedItemKeys') || [];
                                    if (updatedKeys.length > 0) {
                                        syncCustomMenuFromDxMenu(updatedKeys[0]);
                                    }
                                }, 50);
                            }
                        } catch (e) {
                            updateMenuActiveState(currentPage);
                        }
                    } else {
                        updateMenuActiveState(currentPage);
                    }
                    return;
                } else {
                    // 커스텀 메뉴가 있지만 내용이 없으면 재렌더링
                    console.log('[Sidebar] 커스텀 메뉴가 비어있어서 재렌더링합니다.');
                }
            }

            // 커스텀 메뉴 DOM 생성
            // 접힘 모드에서는 기존 커스텀 메뉴만 제거하고 dxMenu는 유지
            if (isCollapsed) {
                // 접힘 모드: 기존 커스텀 메뉴만 제거하고 dxMenu는 유지
                const oldCustomMenu = menuContainer.querySelector('.sidebar-menu-custom');
                if (oldCustomMenu) {
                    oldCustomMenu.remove();
                }
            } else {
                // 펼침 모드: 전체 컨테이너 초기화
                menuContainer.innerHTML = '';
            }
            const rootUl = document.createElement('ul');
            rootUl.className = 'sidebar-menu sidebar-menu-custom';
            menuContainer.appendChild(rootUl);

            const items = getFilteredNavItems();

            // 메뉴 아이템이 없으면 경고 또는 검색 결과 없음 표시
            if (!items || items.length === 0) {
                if (menuSearchQuery) {
                    const emptyLi = document.createElement('li');
                    emptyLi.className = 'sidebar-menu-empty';
                    emptyLi.textContent = '검색 결과가 없습니다.';
                    rootUl.appendChild(emptyLi);
                    return;
                }
                console.warn('[Sidebar] 메뉴 아이템이 없습니다.');
                return;
            }

            function hashString(str) {
                const s = String(str || '');
                let hash = 0;
                for (let i = 0; i < s.length; i++) {
                    hash = ((hash << 5) - hash) + s.charCodeAt(i);
                    hash |= 0;
                }
                return Math.abs(hash).toString(36);
            }

            function normalizeKey(urlStr) {
                if (window.Router && window.Router.normalizeUrl) return window.Router.normalizeUrl(urlStr);
                return normalizeUrlForMatch(urlStr);
            }

            function build(list, parentUl, parentKey = 'root') {
                list.forEach((item, idx) => {
                    const li = document.createElement('li');
                    const hasChildren = item.children && item.children.length > 0;
                    li.className = `dx-menu-item sidebar-menu-item${hasChildren ? ' dx-menu-item-has-submenu' : ''}`;

                    const wrap = document.createElement('div');
                    wrap.className = 'dx-menu-item-wrapper';

                    const icon = typeof item.icon === 'function' ? item.icon() : (item.icon || '');
                    const text = item.label || '';
                    const href = item.href || '#';
                    const key = hasChildren ? `grp_${parentKey}_${idx}_${hashString(text)}` : normalizeKey(href);

                    if (hasChildren) {
                        var child_count = item.children.filter(x => x.children).length > 0 ? 2 : 1;
                        wrap.innerHTML = `
                        <button class="sidebar-menu-link" data-menu-toggle="custom-${key}" data-href="${href}" data-depth="${child_count}">
                          ${icon ? `<span class="sidebar-menu-icon">${icon}</span>` : ''}
                          <span class="sidebar-menu-text">${text}</span>
                          ${createLucideIcon('ChevronDown', 16, 'currentColor', 'sidebar-menu-arrow')}
                        </button>
                      `;
                    } else {
                        const isExternal = href.startsWith('http');
                        wrap.innerHTML = `
                        <a href="${href}" class="sidebar-menu-link" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                          ${icon ? `<span class="sidebar-menu-icon">${icon}</span>` : ''}
                          <span class="sidebar-menu-text">${text}</span>
                          ${isExternal ? createLucideIcon('ExternalLink', 12, 'currentColor') : ''}
                        </a>
                      `;
                    }

                    li.appendChild(wrap);

                    if (hasChildren) {
                        const sub = document.createElement('ul');
                        sub.className = 'dx-menu sidebar-submenu';
                        // 기본 아코디언 스타일 (기존 applyAccordionStyle과 동일 계열)
                        sub.style.listStyle = 'none';
                        sub.style.padding = '0';
                        sub.style.marginTop = '0.25rem';
                        sub.style.paddingLeft = '0.75rem';
                        sub.style.background = 'transparent';
                        sub.style.border = 'none';
                        sub.style.boxShadow = 'none';
                        sub.style.position = 'static';
                        sub.style.transform = 'none';
                        sub.style.display = 'block';
                        sub.style.overflow = 'hidden';
                        sub.style.transition = 'max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
                        sub.style.maxHeight = '0';
                        sub.style.opacity = '0';

                        li.appendChild(sub);
                        build(item.children, sub, key);
                    }

                    parentUl.appendChild(li);
                });
            }

            build(items, rootUl);

            if (menuSearchQuery) {
                setTimeout(expandAllVisibleMenuGroups, 50);
            }

            // 커스텀 메뉴가 제대로 생성되었는지 확인
            const finalCustomMenu = menuContainer.querySelector('.sidebar-menu-custom');
            if (!finalCustomMenu || !finalCustomMenu.children || finalCustomMenu.children.length === 0) {
                console.error('[Sidebar] 커스텀 메뉴 생성 실패. 재시도합니다.');
                // 재시도
                setTimeout(() => {
                    renderCustomMenu(currentPage, true);
                }, 100);
                return;
            }

            // 커스텀 메뉴 생성 후 dxMenu 상태 동기화
            if (menuInstance) {
                setTimeout(() => {
                    try {
                        const selectedKeys = menuInstance.option('selectedItemKeys') || [];
                        if (selectedKeys.length > 0) {
                            syncCustomMenuFromDxMenu(selectedKeys[0]);
                        } else {
                            // dxMenu 상태 업데이트 후 동기화
                            updateMenuActiveState(currentPage);
                            setTimeout(() => {
                                const updatedKeys = menuInstance.option('selectedItemKeys') || [];
                                if (updatedKeys.length > 0) {
                                    syncCustomMenuFromDxMenu(updatedKeys[0]);
                                }
                            }, 50);
                        }
                    } catch (e) {
                        console.warn('[Sidebar] dxMenu 상태 동기화 중 오류:', e);
                    }
                }, 100);
            }

            // 펼침 모드 전용: 아코디언 토글 핸들러 (중복 방지)
            if (!menuContainer.hasAttribute('data-custom-accordion-bridge')) {
                menuContainer.setAttribute('data-custom-accordion-bridge', 'true');
                menuContainer.addEventListener('click', function (ev) {
                    if (getSidebarDisplayMode() !== 'expanded') return;
                    const btn = ev.target && ev.target.closest ? ev.target.closest('button.sidebar-menu-link[data-menu-toggle]') : null;
                    if (!btn) return;
                    const li = btn.closest('.dx-menu-item-has-submenu');
                    if (!li) return;
                    const submenu = li.querySelector(':scope > .dx-menu');
                    if (!submenu) return;

                    // 펼침 모드 아코디언 대메뉴 클릭: dxMenu 그룹 클릭과 동일한 CustomEvent·리스너 payload
                    const toggleId = btn.getAttribute('data-menu-toggle') || '';
                    const textEl = btn.querySelector('.sidebar-menu-text');
                    emitMenuGroupItemClick({
                        source: 'custom-menu',
                        itemData: {
                            key: toggleId.replace(/^custom-/, ''),
                            text: textEl ? textEl.textContent.trim() : '',
                            href: btn.getAttribute('data-href') || '#'
                        },
                        sidebarMode: 'expanded',
                        originalEvent: ev,
                        toggleId: toggleId
                    });

                    ev.preventDefault();
                    ev.stopPropagation();

                    toggleAccordionMenuItem(window.$(li), window.$(submenu));
                }, true);
            }

            // leaf 링크 네비게이션 브리지 (dxMenu 여부와 무관하게 한 번만)
            (function setupLeafLinkNavigationBridge() {
                if (!menuContainer || menuContainer.hasAttribute('data-leaf-link-bridge')) return;
                menuContainer.setAttribute('data-leaf-link-bridge', 'true');
                menuContainer.addEventListener('click', function (ev) {
                    const a = ev.target && ev.target.closest ? ev.target.closest('a.sidebar-menu-link[href]') : null;
                    if (!a) return;
                    const href = a.getAttribute('href');

                    window['select_menu_current'] = $(a).parent();
                    window['select_menu_root'] = null;
                    var pos_item_root = $('ul.sidebar-menu > li').has(a);
                    if (pos_item_root.length) {
                        window['select_menu_root'] = $(pos_item_root).find('button.sidebar-menu-link[data-depth]');
                    }

                    if (!href || href === '#' || href.startsWith('http')) return;
                    ev.preventDefault();
                    ev.stopPropagation();
                    ev.stopImmediatePropagation();

                    // dxMenu의 selectedItemKeys 업데이트 (상태 관리)
                    if (menuInstance) {
                        try {
                            function normalizeUrl(urlStr) {
                                if (window.Router && window.Router.normalizeUrl) {
                                    return window.Router.normalizeUrl(urlStr);
                                }
                                return normalizeUrlForMatch(urlStr);
                            }
                            const normalizedHref = normalizeUrl(href);
                            menuInstance.option('selectedItemKeys', [normalizedHref]);
                        } catch (err) {
                        }
                    }

                    if (window.Router && window.Router.navigate) {
                        window.Router.navigate(href, { pushState: true, skipAnimation: false });
                    } else {
                        console.error('[SidebarManager] Router가 없습니다. Router를 먼저 초기화해야 합니다.');
                    }
                }, true);
            })();

            // active 상태 적용
            updateMenuActiveState(currentPage);

            // 모드에 따라 커스텀 메뉴 표시/숨김 처리
            const mode = getSidebarDisplayMode();
            const customMenu = menuContainer.querySelector('.sidebar-menu-custom');
            if (customMenu) {
                if (mode === 'expanded') {
                    customMenu.style.display = 'block';
                } else {
                    customMenu.style.display = 'none';
                }
            }
        }
    }

    /**
     * Router에서 현재 페이지 가져오기 (단일 진실 공급원)
     */
    function getCurrentPageFromRouter() {
        if (window.Router && window.Router.getCurrentPage) {
            return window.Router.getCurrentPage();
        }
        // Router가 없으면 기존 방식 사용
        return getCurrentPage();
    }


    /**
     * 팝오버 표시 (접힘 상태에서 서브메뉴 표시)
     */
    function showPopover(menuItem, index) {
        clearTimeout(popoverTimeout);
        const existingPopover = document.querySelector('.sidebar-popover');
        if (existingPopover) existingPopover.remove();
        activePopover = null;

        const navItem = getNavItems()[index];
        if (!navItem) {
            return;
        }
        const currentPage = getCurrentPageFromRouter() || getCurrentPage();

        const popover = document.createElement('div');
        popover.className = 'sidebar-popover show';
        popover.innerHTML = `
      <div class="sidebar-popover-header">${navItem.label}</div>
      <div class="sidebar-popover-body">
        ${navItem.children && navItem.children.length > 0
                ? `<ul class="sidebar-popover-menu">${renderPopoverMenuItems(navItem.children, `pop-${index}`, currentPage)}</ul>`
                : `<a href="${navItem.href || '#'}" class="sidebar-popover-menu-link">${navItem.label} 페이지로 이동</a>`
            }
      </div>
    `;
        document.body.appendChild(popover);
        activePopover = popover;

        const rect = menuItem.getBoundingClientRect();
        const popoverHeight = popover.offsetHeight;
        const windowHeight = window.innerHeight;

        let top = rect.top;
        if (top + popoverHeight > windowHeight - 20) {
            top = windowHeight - popoverHeight - 20;
        }
        if (top < 20) top = 20;
        popover.style.top = top + 'px';
        popover.style.left = '64px';

        setupPopoverEvents(popover);
    }

    /**
     * 팝오버 메뉴 항목 렌더링
     */
    function renderPopoverMenuItems(items, prefix, currentPage) {
        return items.map((item, index) => {
            const hasChildren = item.children && item.children.length > 0;
            const isActive = item.href === currentPage || (hasChildren && hasActiveChild(item, currentPage));
            const menuId = `${prefix}-${index}`;
            let html = `<li class="sidebar-popover-menu-item">`;
            if (hasChildren) {
                html += `
          <button class="sidebar-popover-menu-link ${isActive ? 'active' : ''}" 
                  data-popover-toggle="${menuId}"
                  aria-expanded="false"
                  aria-controls="popover-submenu-${menuId}">
            <span>${item.label}</span>
            ${createLucideIcon('ChevronDown', 14, 'currentColor', 'sidebar-popover-arrow')}
          </button>
          <ul class="sidebar-popover-submenu" id="popover-submenu-${menuId}">
            ${renderPopoverMenuItems(item.children, menuId, currentPage)}
          </ul>
        `;
            } else {
                const isExternal = item.external || (item.href && item.href.startsWith('http'));
                html += `
          <a href="${item.href}" 
             class="sidebar-popover-menu-link ${isActive ? 'active' : ''}"
             ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
            <span>${item.label}</span>
            ${isExternal ? createLucideIcon('ExternalLink', 12, 'currentColor', 'sidebar-popover-external-icon') : ''}
          </a>
        `;
            }
            html += `</li>`;
            return html;
        }).join('');
    }

    /**
     * 팝오버 이벤트 설정
     */
    function setupPopoverEvents(popover) {
        popover.querySelectorAll('.sidebar-popover-menu-link').forEach(function (link) {
            link.addEventListener('click', function (e) {
                const href = link.getAttribute('href');
                if (href && href !== '#' && !href.startsWith('http')) {
                    // 항상 기본 동작 방지 (SPA 모드 유지)
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    handleNavigation(href);
                    hidePopover();
                }
            });
        });

        popover.querySelectorAll('[data-popover-toggle]').forEach(function (button) {
            button.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                const menuId = button.getAttribute('data-popover-toggle');
                const submenu = popover.querySelector(`#popover-submenu-${menuId}`);
                const arrow = button.querySelector('.sidebar-popover-arrow');

                if (submenu) {
                    const isOpen = submenu.classList.contains('show');
                    if (isOpen) {
                        submenu.classList.remove('show');
                        button.setAttribute('aria-expanded', 'false');
                        if (arrow) arrow.classList.remove('rotated');
                    } else {
                        popover.querySelectorAll('.sidebar-popover-submenu').forEach(function (sm) {
                            if (sm.id !== `popover-submenu-${menuId}`) {
                                sm.classList.remove('show');
                                const btn = popover.querySelector(`[data-popover-toggle="${sm.id.replace('popover-submenu-', '')}"]`);
                                if (btn) {
                                    btn.setAttribute('aria-expanded', 'false');
                                    const arr = btn.querySelector('.sidebar-popover-arrow');
                                    if (arr) arr.classList.remove('rotated');
                                }
                            }
                        });
                        submenu.classList.add('show');
                        button.setAttribute('aria-expanded', 'true');
                        if (arrow) arrow.classList.add('rotated');
                    }
                }
            });
        });

        popover.addEventListener('mouseenter', function () {
            clearTimeout(popoverTimeout);
        });

        popover.addEventListener('mouseleave', function () {
            popoverTimeout = setTimeout(function () {
                hidePopover();
            }, 100);
        });
    }

    /**
     * 팝오버 숨기기
     */
    function hidePopover() {
        clearTimeout(popoverTimeout);
        if (activePopover && activePopover.parentNode) {
            activePopover.parentNode.removeChild(activePopover);
        }
        activePopover = null;
    }

    /**
     * 모바일 해상도인지 확인
     */
    function isMobile() {
        return window.innerWidth < 768;
    }

    /**
     * DevExtreme Drawer 초기화
     */
    function initDrawer() {
        const drawerElement = document.getElementById('drawer');
        if (!drawerElement) {
            console.error('[Sidebar] Drawer 요소를 찾을 수 없습니다.');
            return;
        }

        // localStorage에서 사이드바 상태 복원
        const htmlElement = document.documentElement;
        let savedCollapsed = null;
        try {
            const dataCollapsed = htmlElement.getAttribute('data-sidebar-collapsed');
            if (dataCollapsed) {
                savedCollapsed = dataCollapsed === 'true';
            } else {
                const stored = localStorage.getItem('sidebarCollapsed');
                if (stored !== null) {
                    savedCollapsed = stored === 'true';
                    htmlElement.setAttribute('data-sidebar-collapsed', stored);
                }
            }
        } catch (e) {
            console.warn('[Sidebar] localStorage 접근 실패:', e);
        }

        // 모바일 해상도에서는 항상 닫힌 상태로 시작 (하지만 펼침 상태 유지)
        const isMobileView = isMobile();
        const initialOpened = isMobileView ? false : (savedCollapsed === null ? true : !savedCollapsed);

        if (typeof window.$ !== 'undefined' && window.$.fn.dxDrawer) {
            $(drawerElement).dxDrawer({
                opened: initialOpened,
                openedStateMode: 'shrink',
                position: 'before',
                revealMode: 'slide',
                closeOnOutsideClick: isMobileView,
                shading: isMobileView,
                maxSize: 256,
                minSize: 64,
                animationEnabled: true,
                stateStoring: {
                    enabled: true,
                    type: 'localStorage',
                    storageKey: 'dxDrawer-state'
                },
                onOptionChanged: function (e) {
                    if (e.name !== 'opened') return;

                    let instance = drawerInstance;
                    if (!instance) {
                        instance = $(drawerElement).dxDrawer('instance');
                        if (instance) {
                            drawerInstance = instance;
                        }
                    }

                    if (!instance) return;

                    const isOpened = instance.option('opened');
                    const newIsCollapsed = !isOpened;
                    const isMobileView = isMobile();

                    const drawerWrapper = drawerElement.querySelector('.dx-drawer-wrapper');
                    if (drawerWrapper) {
                        const wasOpened = drawerWrapper.classList.contains('dx-drawer-opened');

                        if (isOpened) {
                            drawerWrapper.classList.add('dx-drawer-opened');
                            // 데스크탑 펼침 모드에서는 shrink 클래스가 남아있으면 안됨(접힘 판단/스타일/팝오버 오작동 원인)
                            drawerWrapper.classList.remove('dx-drawer-shrink');

                            // 사이드바가 펼쳐질 때 현재 보고 있는 화면의 대메뉴 아코디언 펼치기
                            if (!wasOpened) {
                                // 애니메이션 완료를 위해 약간의 지연 후 실행
                                setTimeout(() => {
                                    // 토글/DOM 변경으로 active가 유실될 수 있으므로 Router 기준으로 active를 먼저 재적용
                                    const pageToUse = getCurrentPageFromRouter() || getCurrentPage();
                                    updateMenuActiveState(pageToUse);
                                    expandActiveMenuParents();
                                }, 100);
                            }
                        } else {
                            drawerWrapper.classList.remove('dx-drawer-opened');
                            // 데스크탑 접힘 모드에서는 shrink를 명시적으로 부여(접힘 판단/스타일 일관화)
                            if (!isMobileView) {
                                drawerWrapper.classList.add('dx-drawer-shrink');
                            }
                        }
                        // 모바일에서는 shrink를 절대 사용하지 않음
                        if (isMobileView) drawerWrapper.classList.remove('dx-drawer-shrink');
                    }

                    try {
                        localStorage.setItem('sidebarCollapsed', newIsCollapsed ? 'true' : 'false');
                        htmlElement.setAttribute('data-sidebar-collapsed', newIsCollapsed ? 'true' : 'false');
                    } catch (err) {
                        console.warn('[Sidebar] localStorage 저장 실패:', err);
                    }

                    document.dispatchEvent(new CustomEvent('sidebarStateChanged', {
                        detail: { collapsed: newIsCollapsed }
                    }));

                    // 접힘 시 남은 dxMenu 플라이아웃·팝오버 제거(화살표 잔상 방지)
                    if (!isOpened) {
                        dismissSidebarMenuOverlays();
                    } else {
                        hidePopover();
                        setTimeout(() => {
                            removeMenuOverlays();
                        }, 50);
                    }

                    // 메뉴 재렌더링 (필요한 경우만)
                    // 정석: Router 기준 현재 라우트를 사용 (index.html?page=... 환경에서 필수)
                    const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                    const normalizedCurrentPage = (window.Router && window.Router.normalizeUrl)
                        ? window.Router.normalizeUrl(currentPage)
                        : normalizeUrlForMatch(currentPage);
                    setTimeout(function () {
                        // 모드 전환 시에는 항상 재렌더링하여 dxMenu/커스텀 메뉴 혼합 상태를 방지
                        renderMenu(currentPage, true);

                        // 중요: 펼침(커스텀)에서 선택한 active가 접힘(dxMenu)으로 전환될 때
                        // dxMenu는 popup 서브메뉴 DOM이 없어서 부모(active 대메뉴) 스타일이 빠질 수 있다.
                        // 따라서 render 직후 저장된 active key 기준으로 한 번 더 active 동기화한다.
                        setTimeout(() => {
                            // 토글 직후에는 Router 기준 "현재 화면"을 최우선으로 사용해야 한다.
                            // 저장된 lastActiveRouteKey가 stale(main.html 등)인 경우, 이를 우선하면 Dashboard로 active가 튀는 문제가 발생한다.
                            const keyToUse = normalizedCurrentPage || currentPage || getLastActiveRouteKey();
                            if (normalizedCurrentPage) setLastActiveRouteKey(normalizedCurrentPage);
                            updateMenuActiveState(keyToUse);

                            // 모드에 따라 커스텀 메뉴 표시/숨김 처리
                            const menuContainer = getMenuContainer();
                            if (menuContainer) {
                                const customMenu = menuContainer.querySelector('.sidebar-menu-custom');
                                if (customMenu) {
                                    const currentMode = getSidebarDisplayMode();
                                    if (currentMode === 'expanded') {
                                        customMenu.style.display = 'block';
                                    } else {
                                        customMenu.style.display = 'none';
                                    }
                                }
                            }

                            // 펼침 모드에서 커스텀 메뉴가 제대로 표시되었는지 확인
                            if (isOpened && getSidebarDisplayMode() === 'expanded') {
                                const menuContainer = getMenuContainer();
                                if (menuContainer) {
                                    const customMenu = menuContainer.querySelector('.sidebar-menu-custom');
                                    if (!customMenu || !customMenu.children || customMenu.children.length === 0) {
                                        console.warn('[Sidebar] 펼침 모드에서 커스텀 메뉴가 없습니다. 재렌더링합니다.');
                                        setTimeout(() => {
                                            renderMenu(currentPage, true);
                                        }, 100);
                                    }
                                }
                            }
                        }, 80);
                    }, 50);

                    // 토글 버튼 아이콘 업데이트
                    updateToggleIcon();
                    updateMobileShellToggleButton();
                },
                template: function () {
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = renderSidebarHTML().trim();
                    return tempDiv;
                },
                onInitialized: function () {
                    initServiceSelectBox();
                    initSidebarBrandMark();
                    initSidebarUserProfile();
                    initSidebarMenuSearch();

                    const drawerEl = document.getElementById('drawer');
                    if (drawerEl && window.$) {
                        drawerInstance = $(drawerEl).dxDrawer('instance');

                        if (drawerInstance) {
                            const isOpened = drawerInstance.option('opened');
                            const isMobileView = isMobile();
                            const drawerWrapper = drawerEl.querySelector('.dx-drawer-wrapper');
                            if (drawerWrapper) {
                                if (isOpened) {
                                    drawerWrapper.classList.add('dx-drawer-opened');
                                } else {
                                    drawerWrapper.classList.remove('dx-drawer-opened');
                                }
                                // 모바일에서는 항상 shrink 클래스 제거하여 펼침 상태 유지
                                if (isMobileView) {
                                    drawerWrapper.classList.remove('dx-drawer-shrink');
                                }
                            }
                        }
                    }

                    // 메뉴 렌더링 (강화된 재시도 로직)
                    function ensureMenuRendered() {
                        const menuContainer = getMenuContainer();
                        if (!menuContainer) {
                            return false;
                        }

                        // Router에서 현재 페이지 가져오기 (초기 로드 시 정확한 페이지 정보)
                        const currentPage = getCurrentPageFromRouter() || getCurrentPage();

                        if (!hasRenderedMenu()) {
                            renderMenu(currentPage);

                            // 렌더링 후 확인
                            if (hasRenderedMenu()) {
                                // 렌더링 완료 후 active 상태 업데이트
                                setTimeout(() => {
                                    if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                        window.SidebarManager.updateMenuActiveState(currentPage);
                                    }
                                }, 100);
                                return true;
                            } else {
                                return false;
                            }
                        } else {
                            // 메뉴가 이미 렌더링되어 있으면 active 상태만 업데이트
                            setTimeout(() => {
                                if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                    window.SidebarManager.updateMenuActiveState(currentPage);
                                }
                            }, 50);
                            return true;
                        }
                    }

                    // 즉시 시도
                    ensureMenuRendered();

                    // requestAnimationFrame을 사용하여 DOM 업데이트 보장
                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            if (!ensureMenuRendered()) {
                                // 여전히 실패하면 추가 재시도
                                setTimeout(() => {
                                    ensureMenuRendered();
                                }, 50);
                            }
                        });
                    });

                    // 재시도 (필요한 경우만)
                    setTimeout(() => {
                        if (!hasRenderedMenu()) {
                            ensureMenuRendered();
                        } else {
                            // 메뉴가 이미 있으면 active 상태만 업데이트
                            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                window.SidebarManager.updateMenuActiveState(currentPage);
                            }
                        }
                    }, 100);

                    setTimeout(() => {
                        if (!hasRenderedMenu()) {
                            ensureMenuRendered();
                        } else {
                            // 메뉴가 이미 있으면 active 상태만 업데이트
                            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                window.SidebarManager.updateMenuActiveState(currentPage);
                            }
                        }
                    }, 200);

                    // 패널 래퍼 스타일 적용 및 메뉴 재확인
                    setTimeout(function () {
                        const panelContent = drawerElement.querySelector('.dx-drawer-panel-content');
                        if (panelContent) {
                            const wrapperDiv = panelContent.firstElementChild;
                            if (wrapperDiv && wrapperDiv.tagName === 'DIV') {
                                wrapperDiv.style.setProperty('display', 'flex', 'important');
                                wrapperDiv.style.setProperty('flex-direction', 'column', 'important');
                                wrapperDiv.style.setProperty('height', '100vh', 'important');
                                wrapperDiv.style.setProperty('min-height', '100vh', 'important');
                                wrapperDiv.style.setProperty('max-height', '100vh', 'important');
                                wrapperDiv.style.setProperty('width', '100%', 'important');
                                wrapperDiv.style.setProperty('margin', '0', 'important');
                                wrapperDiv.style.setProperty('padding', '0', 'important');
                                wrapperDiv.style.setProperty('overflow', 'hidden', 'important');
                            }
                        }
                        if (!hasRenderedMenu()) {
                            ensureMenuRendered();
                        } else {
                            // 메뉴가 이미 있으면 active 상태만 업데이트
                            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                window.SidebarManager.updateMenuActiveState(currentPage);
                            }
                        }
                    }, 50);

                    // 추가 재시도
                    setTimeout(() => {
                        if (!hasRenderedMenu()) {
                            ensureMenuRendered();
                        } else {
                            // 메뉴가 이미 있으면 active 상태만 업데이트
                            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                window.SidebarManager.updateMenuActiveState(currentPage);
                            }
                        }
                    }, 300);

                    // 최종 재시도
                    setTimeout(() => {
                        if (!hasRenderedMenu()) {
                            ensureMenuRendered();
                        } else {
                            // 메뉴가 이미 있으면 active 상태만 업데이트
                            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                window.SidebarManager.updateMenuActiveState(currentPage);
                            }
                        }
                    }, 500);

                    // 토글 버튼 설정
                    setupToggleButton();
                    setupMobileShellToggle();

                    // 최종 확인: 메뉴가 렌더링되었는지 확인 및 active 상태 업데이트
                    setTimeout(() => {
                        if (!hasRenderedMenu()) {
                            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                            renderMenu(currentPage);
                        } else {
                            // 메뉴가 이미 있으면 active 상태만 업데이트
                            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
                            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                                window.SidebarManager.updateMenuActiveState(currentPage);
                            }
                        }
                    }, 600);
                    
                }
            });

            setTimeout(function () {
                drawerInstance = $(drawerElement).dxDrawer('instance');

                if (drawerInstance) {
                    const isOpened = drawerInstance.option('opened');
                    const isMobileView = isMobile();
                    const drawerWrapper = drawerElement.querySelector('.dx-drawer-wrapper');
                    if (drawerWrapper) {
                        if (isOpened) {
                            drawerWrapper.classList.add('dx-drawer-opened');
                            drawerWrapper.classList.remove('dx-drawer-shrink');
                        } else {
                            drawerWrapper.classList.remove('dx-drawer-opened');
                            if (!isMobileView) drawerWrapper.classList.add('dx-drawer-shrink');
                        }
                        if (isMobileView) drawerWrapper.classList.remove('dx-drawer-shrink');
                    }
                }
            }, 50);

            // 리사이즈 이벤트 리스너 추가 (모바일/데스크탑 전환 시)
            let resizeTimeout = null;
            window.addEventListener('resize', function () {
                clearTimeout(resizeTimeout);
                resizeTimeout = setTimeout(function () {
                    if (drawerInstance) {
                        const isMobileView = isMobile();
                        try {
                            drawerInstance.option('shading', isMobileView);
                            drawerInstance.option('closeOnOutsideClick', isMobileView);
                        } catch (e) {}
                        const drawerWrapper = drawerElement.querySelector('.dx-drawer-wrapper');
                        if (drawerWrapper) {
                            // 모바일로 전환되면 사이드바 닫기 (하지만 펼침 상태 유지)
                            if (isMobileView) {
                                if (drawerInstance.option('opened')) {
                                    drawerInstance.option('opened', false);
                                }
                                drawerWrapper.classList.remove('dx-drawer-shrink');
                            }
                            // 데스크탑으로 전환되면 이전 상태 복원
                            if (!isMobileView) {
                                const htmlElement = document.documentElement;
                                const savedCollapsed = htmlElement.getAttribute('data-sidebar-collapsed') === 'true';
                                drawerInstance.option('opened', !savedCollapsed);
                                // 클래스도 즉시 동기화 (openedStateMode: shrink에서 잔류 shrink 방지)
                                const isOpened = !savedCollapsed;
                                if (drawerWrapper) {
                                    if (isOpened) {
                                        drawerWrapper.classList.add('dx-drawer-opened');
                                        drawerWrapper.classList.remove('dx-drawer-shrink');
                                    } else {
                                        drawerWrapper.classList.remove('dx-drawer-opened');
                                        drawerWrapper.classList.add('dx-drawer-shrink');
                                    }
                                }
                            }
                        }
                    }
                }, 150);
            });
        } else {
            console.warn('DevExtreme Drawer를 사용할 수 없습니다.');
        }
    }

    /**
     * Drawer 열림/접힘에 맞춰 wrapper 클래스 동기화
     */
    function syncDrawerWrapperClasses(isOpened) {
        const drawerElement = document.getElementById('drawer');
        if (!drawerElement) return;
        const drawerWrapper = drawerElement.querySelector('.dx-drawer-wrapper');
        if (!drawerWrapper) return;
        const isMobileView = isMobile();
        if (isOpened) {
            drawerWrapper.classList.add('dx-drawer-opened');
            drawerWrapper.classList.remove('dx-drawer-shrink');
        } else {
            drawerWrapper.classList.remove('dx-drawer-opened');
            if (!isMobileView) drawerWrapper.classList.add('dx-drawer-shrink');
        }
        if (isMobileView) drawerWrapper.classList.remove('dx-drawer-shrink');
    }

    /**
     * 사이드바 Drawer 열기/닫기 (모바일·데스크탑 공통)
     */
    function performDrawerToggle() {
        const drawerEl = document.getElementById('drawer');
        if (!drawerEl || !window.$) return;
        if (!drawerInstance) {
            drawerInstance = $(drawerEl).dxDrawer('instance');
        }
        if (!drawerInstance) return;
        drawerInstance.toggle();
        setTimeout(() => {
            if (!drawerInstance) return;
            syncDrawerWrapperClasses(drawerInstance.option('opened'));
            updateToggleIcon();
            updateMobileShellToggleButton();
        }, 20);
    }

    let mobileShellToggleBound = false;

    /**
     * 모바일 — 메인 영역 상단 메뉴 버튼 (닫힌 Drawer 안의 토글은 보이지 않음)
     */
    function setupMobileShellToggle() {
        const shell = document.querySelector('.main-wrapper') || document.querySelector('.dx-drawer-content');
        if (!shell) {
            setTimeout(setupMobileShellToggle, 100);
            return;
        }

        let bar = document.getElementById('mobile-shell-toggle-bar');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'mobile-shell-toggle-bar';
            bar.className = 'mobile-shell-toggle-bar';
            const menuIcon = createLucideIcon('Menu', 22, 'currentColor', 'mobile-shell-toggle-icon');
            bar.innerHTML =
                `<button type="button" id="mobileSidebarToggle" class="header-btn mobile-menu-btn mobile-shell-toggle-btn" aria-label="사이드바 메뉴 열기" aria-expanded="false" aria-controls="drawer">${menuIcon}</button>`;
            const tabs = document.getElementById('tabs-container');
            if (tabs && tabs.parentNode === shell) {
                shell.insertBefore(bar, tabs);
            } else {
                shell.insertBefore(bar, shell.firstChild);
            }
        }

        const btn = document.getElementById('mobileSidebarToggle');
        if (!btn) return;

        if (!mobileShellToggleBound) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                performDrawerToggle();
            });
            mobileShellToggleBound = true;

            if (!setupMobileShellToggle.resizeBound) {
                setupMobileShellToggle.resizeBound = true;
                window.addEventListener('resize', function () {
                    updateMobileShellToggleButton();
                });
            }
        }

        updateMobileShellToggleButton();
    }

    function updateMobileShellToggleButton() {
        const btn = document.getElementById('mobileSidebarToggle');
        const bar = document.getElementById('mobile-shell-toggle-bar');
        if (!btn || !bar) return;

        const opened = drawerInstance ? drawerInstance.option('opened') : false;
        btn.setAttribute('aria-expanded', opened ? 'true' : 'false');
        btn.setAttribute('aria-label', opened ? '사이드바 메뉴 닫기' : '사이드바 메뉴 열기');

        const iconWrap = btn.querySelector('.mobile-shell-toggle-icon') || btn;
        const nextIcon = opened
            ? createLucideIcon('X', 22, 'currentColor', 'mobile-shell-toggle-icon')
            : createLucideIcon('Menu', 22, 'currentColor', 'mobile-shell-toggle-icon');
        const existing = btn.querySelector('.mobile-shell-toggle-icon');
        if (existing) {
            existing.outerHTML = nextIcon;
        } else {
            btn.innerHTML = nextIcon;
        }
    }

    /**
     * 토글 버튼 아이콘 업데이트
     */
    function updateToggleIcon() {
        const toggleBtn = document.querySelector('.dx-drawer-panel-content #sidebarToggle') ||
            document.querySelector('#sidebarToggle');
        if (!toggleBtn) return;

        const collapseIcon = toggleBtn.querySelector('.toggle-collapse');
        const expandIcon = toggleBtn.querySelector('.toggle-expand');

        if (collapseIcon && expandIcon) {
            const drawerEl = document.getElementById('drawer');
            const drawerWrapper = drawerEl ? drawerEl.querySelector('.dx-drawer-wrapper') : null;
            const hasOpenedClass = drawerWrapper && drawerWrapper.classList.contains('dx-drawer-opened');
            const isOpened = drawerInstance ? drawerInstance.option('opened') : hasOpenedClass;
            const isCollapsed = !isOpened;

            if (isCollapsed) {
                collapseIcon.style.display = 'none';
                expandIcon.style.display = 'block';
            } else {
                collapseIcon.style.display = 'block';
                expandIcon.style.display = 'none';
            }
        }
    }

    /**
     * 토글 버튼 이벤트 설정
     */
    function setupToggleButton() {
        const toggleBtn = document.querySelector('#sidebarToggle') ||
            document.querySelector('.dx-drawer-panel-content #sidebarToggle');

        if (!toggleBtn) {
            setTimeout(setupToggleButton, 200);
            return;
        }

        // 기존 이벤트 리스너 제거 (중복 방지)
        const newToggleBtn = toggleBtn.cloneNode(true);
        toggleBtn.parentNode.replaceChild(newToggleBtn, toggleBtn);

        if (!drawerInstance) {
            const drawerEl = document.getElementById('drawer');
            if (drawerEl && window.$) {
                drawerInstance = $(drawerEl).dxDrawer('instance');
            }
        }

        if (!drawerInstance) {
            setTimeout(setupToggleButton, 200);
            return;
        }

        newToggleBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            performDrawerToggle();
        });

        updateToggleIcon();

        if (drawerInstance) {
            drawerInstance.on('optionChanged', function (e) {
                if (e.name === 'opened') {
                    setTimeout(updateToggleIcon, 50);

                    // dxMenu 서브메뉴 표시 방식 정리(중복 제거) - 위 onOptionChanged와 동일 정책
                    if (e.value === false) {
                        setTimeout(dismissSidebarMenuOverlays, 0);
                    } else if (menuInstance) {
                        try {
                            applyDxMenuSubmenuModesToInstance();
                        } catch (err) {}
                    }
                }
            });
        }
    }

    /**
     * 팝오버 이벤트 리스너 설정
     */
    function setupPopoverEventListeners() {
        // 요구사항: 접힘 상태는 dxMenu 팝업 사용, 펼침 상태는 커스텀 아코디언 사용
        // 커스텀 hover 팝오버는 더 이상 사용하지 않음 (섞임/이중동작 방지)
        return;

        const drawerElement = document.getElementById('drawer');
        if (!drawerElement) return;

        const panelContent = drawerElement.querySelector('.dx-drawer-panel-content');
        if (!panelContent) return;

        // 중복 등록 방지
        if (panelContent.hasAttribute('data-popover-listeners-setup')) {
            return;
        }
        panelContent.setAttribute('data-popover-listeners-setup', 'true');

        // 접힘 상태 확인 헬퍼 함수
        function isDrawerCollapsed() {
            const drawerWrapper = drawerElement.querySelector('.dx-drawer-wrapper');
            if (!drawerWrapper) return true;

            // shrink 모드에서는 dx-drawer-shrink 클래스로 접힘 상태 확인
            if (drawerWrapper.classList.contains('dx-drawer-shrink')) {
                return true;
            }

            // opened 클래스가 없으면 접힘 상태
            if (!drawerWrapper.classList.contains('dx-drawer-opened')) {
                return true;
            }

            // drawerInstance가 있으면 option으로도 확인
            if (drawerInstance) {
                const isOpened = drawerInstance.option('opened');
                if (!isOpened) return true;

                // openedStateMode가 'shrink'일 때는 패널 너비로도 확인
                const panelWidth = panelContent ? panelContent.offsetWidth : 0;
                if (panelWidth > 0 && panelWidth <= 64) {
                    return true;
                }
            }

            return false;
        }

        panelContent.addEventListener('mouseover', function (e) {
            if (!isInitialized) return;
            if (window.innerWidth < 768) return;

            const isCollapsed = isDrawerCollapsed();
            if (!isCollapsed) return;

            // DevExtreme dxMenu 구조와 기존 구조 모두 지원
            let menuItem = e.target.closest('.sidebar-menu-item');
            if (!menuItem) {
                // dxMenu 구조에서 찾기
                menuItem = e.target.closest('.dx-menu-item');
            }
            if (!menuItem) return;

            // 최상위 레벨 메뉴인지 확인 (dxMenu 구조와 기존 구조 모두)
            const isTopLevel = (menuItem.parentElement && menuItem.parentElement.classList.contains('sidebar-menu')) ||
                (menuItem.parentElement && (menuItem.parentElement.classList.contains('dx-menu-list') ||
                    menuItem.parentElement.classList.contains('dx-menu')));
            if (!isTopLevel) return;

            clearTimeout(popoverTimeout);

            // 인덱스 찾기
            let index = -1;

            // 먼저 기존 방식으로 인덱스 찾기 (sidebar-menu 구조)
            const menuItems = Array.from(menuItem.parentElement.children);
            index = menuItems.indexOf(menuItem);

            // DOM 인덱스는 DevExtreme 구조/구분선 등으로 쉽게 어긋날 수 있으므로 검증한다.
            // - getNavItems 범위를 벗어나거나
            // - 라벨이 일치하지 않으면
            // fallback(라벨/링크 매칭) 로직을 타도록 index를 무효화한다.
            try {
                if (index >= 0) {
                    const nav = getNavItems();
                    const navItem = nav[index];
                    const menuItemTextEl = menuItem.querySelector('.sidebar-menu-text');
                    const menuLabel = menuItemTextEl ? menuItemTextEl.textContent.trim() : '';
                    if (!navItem) {
                        index = -1;
                    } else if (menuLabel && navItem.label && navItem.label !== menuLabel) {
                        index = -1;
                    }
                }
            } catch (err) {
                index = -1;
            }

            // dxMenu 구조에서는 href로 인덱스 찾기
            if (index < 0) {
                try {
                    const menuData = getNavItems();
                    const menuItemLink = menuItem.querySelector('.sidebar-menu-link');
                    if (menuItemLink) {
                        const href = menuItemLink.getAttribute('href');
                        if (href) {
                            menuData.forEach((item, idx) => {
                                // 정확히 일치하는 경우
                                if (item.href && (item.href === href || normalizeUrlForMatch(item.href) === normalizeUrlForMatch(href))) {
                                    index = idx;
                                    return;
                                }
                                // 자식 메뉴에서 찾기 (부모 메뉴의 인덱스 사용)
                                if (item.children && item.children.length > 0) {
                                    item.children.forEach((child) => {
                                        if (child.href && (child.href === href || normalizeUrlForMatch(child.href) === normalizeUrlForMatch(href))) {
                                            index = idx; // 부모 메뉴의 인덱스 사용
                                            return;
                                        }
                                    });
                                }
                            });
                        }
                    }

                    // href로 찾지 못한 경우, 메뉴 텍스트로 찾기
                    if (index < 0) {
                        const menuItemText = menuItem.querySelector('.sidebar-menu-text');
                        if (menuItemText) {
                            const text = menuItemText.textContent.trim();
                            menuData.forEach((item, idx) => {
                                if (item.label === text || item.text === text) {
                                    index = idx;
                                    return;
                                }
                            });
                        }
                    }
                } catch (err) {
                }
            }

            if (index >= 0) {
                showPopover(menuItem, index);
            } else {
            }
        });

        panelContent.addEventListener('mouseleave', function (e) {
            if (!isInitialized) return;
            if (window.innerWidth < 768) return;

            const isCollapsed = isDrawerCollapsed();
            if (!isCollapsed) return;

            clearTimeout(popoverTimeout);
            popoverTimeout = setTimeout(function () {
                const popover = document.querySelector('.sidebar-popover');
                if (popover && !popover.matches(':hover')) {
                    hidePopover();
                }
            }, 100);
        });
    }

    /**
     * 초기화
     */
    // Router 이벤트 구독 (이벤트 기반 아키텍처)
    // 중복 등록 방지를 위한 플래그
    let routerEventListenersSetup = false;

    /**
     * Router 이벤트 리스너 설정 (dxMenu 상태 동기화)
     */
    function setupRouterEventListeners() {
        // 이미 설정되었으면 중복 등록 방지
        if (routerEventListenersSetup) {
            return;
        }


        // 라우트 변경 시작 이벤트 구독
        const routeChangeStartHandler = function (e) {
            const { to } = e.detail;
            if (!to) return;

            // 새 화면으로 이동하면 수동 접힘 오버라이드는 초기화
            userCollapsedMenuToggles.clear();


            // Router에서 현재 페이지 가져오기 (단일 진실 공급원)
            const currentPage = getCurrentPageFromRouter();
            // Router의 normalizeUrl 사용 (메뉴 key와 일치하도록)
            function normalizePage(urlStr) {
                if (window.Router && window.Router.normalizeUrl) {
                    return window.Router.normalizeUrl(urlStr);
                }
                return normalizeUrlForMatch(urlStr);
            }
            const normalizedPage = normalizePage(currentPage || to);

            // 모드 전환에도 active 유지
            setLastActiveRouteKey(normalizedPage);

            // routeChangeStart에서는 selectedItemKeys만 미리 설정 (형제 메뉴 active 방지)
            // 실제 active 클래스 처리는 routeChangeComplete에서 updateMenuActiveState가 처리
            if (menuInstance) {
                try {
                    // 정확한 페이지 URL만 포함 (형제 메뉴 active 방지)
                    menuInstance.option('selectedItemKeys', [normalizedPage]);
                } catch (e) {
                }
            }
        };

        document.addEventListener('routeChangeStart', routeChangeStartHandler);

        // 라우트 변경 완료 이벤트 구독
        const routeChangeCompleteHandler = function (e) {
            const { route } = e.detail;
            if (!route) return;

            function normalizePage(urlStr) {
                if (window.Router && window.Router.normalizeUrl) {
                    return window.Router.normalizeUrl(urlStr);
                }
                return normalizeUrlForMatch(urlStr);
            }

            const pageToUse = normalizePage(route);
            setLastActiveRouteKey(pageToUse);

            if (!menuInstance) {
                renderMenu(pageToUse);
                setTimeout(() => {
                    updateMenuActiveState(pageToUse);
                }, 150);
            } else {
                setTimeout(() => {
                    updateMenuActiveState(pageToUse);
                }, 100);
            }
        };

        document.addEventListener('routeChangeComplete', routeChangeCompleteHandler);

        routerEventListenersSetup = true;
    }

    /** 
    회사 선택 (관계사업장) 
     */
    function setupCompanySelect() {
        const sel = document.getElementById('sidebarCompanySelect');
        if (!sel) {
            return;
        }

        sel.innerHTML = "";
        // get 관계사업장
        $.get('/Base/GetSelectCompanyList', {}, function (data) {
            if (data) {
                data['companyList'].forEach(x => {
                    var item = document.createElement('option');
                    item.value = x.CMPID;
                    item.innerHTML = x.CMPNM;
                    if (data['cmpCD'] == x.CMPID) {
                        item.setAttribute('selected', '');
                    }
                    sel.appendChild(item);
                });
                window['Current_COMCD'] = data['cmpCD'];
            }
        });

        sel.addEventListener('change', function () {
            YesNoMsg('회사 변경하시겠습니까?', function () {
                var sel_comp = $(sel).find('option').eq(sel.selectedIndex).prop('value');
                var objData = { CMPID: sel_comp };

                jQuery.ajaxSettings.traditional = true;

                $.ajax({
                    url: '/Account/SetCompanyChange',
                    type: 'POST',
                    //dataType: 'json',
                    data: JSON.stringify(objData),
                    contentType: "application/json; charset=utf-8",
                    beforeSend: function () {
                        gLoadPanelInstance().show();
                    },
                    error: function (msg) {
                        //에러메세지
                        ErrorMsg("-1", msg.responseText);

                        $(sel).find('option').removeAttr('selected');
                        $(sel).find("option[value='" + window['Current_COMCD'] + "'").attr('selected', '');
                    },
                    success: function (result) {

                        if (isEmpty(result.ResponseCode)) {
                            window.location = "/Main/Index";
                        }
                        else {
                            gLoadPanelInstance().hide();
                            //에러메세지
                            ErrorMsg(result.ResponseCode, result.ResponseMessage);

                            $(sel).find('option').removeAttr('selected');
                            $(sel).find("option[value='" + window['Current_COMCD'] + "'").attr('selected', '');
                        }
                    }
                });

            }, function () {
                $(sel).find('option').removeAttr('selected');
                $(sel).find("option[value='" + window['Current_COMCD'] + "'").attr('selected', '');
            });
        });
    }

    function init() {
        const drawerEl = document.getElementById('drawer');
        if (!drawerEl) {
            console.warn('[Sidebar] Drawer 요소를 찾을 수 없습니다.');
            return;
        }

        const hasMenuItems = hasRenderedMenu();

        if (isInitialized && drawerInstance && menuInstance) {
            // Router 이벤트 리스너는 한 번만 설정
            if (!routerEventListenersSetup) {
                setupRouterEventListeners();
            }
            // 메뉴 active 상태 업데이트
            const currentPage = getCurrentPageFromRouter();
            // 최초 진입 시 main.html로 확실히 설정
            const pageToUse = currentPage || 'main.html';
            // 초기 로드 시 메뉴가 완전히 렌더링된 후 업데이트
            setTimeout(() => {
                updateMenuActiveState(pageToUse);
            }, 100);
            setupMobileShellToggle();
            return;
        }

        if (isInitialized && drawerInstance && !menuInstance) {
            // Drawer는 초기화되었지만 메뉴가 없는 경우
            const currentPage = getCurrentPageFromRouter();
            renderMenu(currentPage);
            return;
        }

        try {
            initDrawer();
            isInitialized = true;

            // Router 이벤트 리스너 설정
            setupRouterEventListeners();

            // 메뉴가 렌더링되었는지 확인 및 재시도 (중복 호출 방지)
            let renderMenuTimeout = null;
            const checkAndRenderMenu = () => {
                if (renderMenuTimeout) {
                    clearTimeout(renderMenuTimeout);
                }
                renderMenuTimeout = setTimeout(() => {
                    if (!hasRenderedMenu()) {
                        const currentPage = getCurrentPageFromRouter();
                        renderMenu(currentPage);
                    }
                    renderMenuTimeout = null;
                }, 100);
            };

            // 한 번만 체크 (중복 방지)
            checkAndRenderMenu();

            // 팝오버 이벤트 리스너 설정 (재시도 로직 포함, 중복 등록 방지)
            let popoverSetupTimeout = null;
            function setupPopoverListenersWithRetry() {
                // 이미 설정 중이면 스킵
                if (popoverSetupTimeout !== null) {
                    return;
                }

                const drawerElement = document.getElementById('drawer');
                const panelContent = drawerElement?.querySelector('.dx-drawer-panel-content');

                if (!drawerElement || !panelContent) {
                    popoverSetupTimeout = setTimeout(() => {
                        popoverSetupTimeout = null;
                        setupPopoverListenersWithRetry();
                    }, 100);
                    return;
                }

                // 중복 등록 방지 (setupPopoverEventListeners 내부에서도 체크하지만 추가 보호)
                if (panelContent.hasAttribute('data-popover-listeners-setup')) {
                    popoverSetupTimeout = null;
                    return;
                }

                setupPopoverEventListeners();
                popoverSetupTimeout = null;
            }

            // 즉시 시도 (한 번만)
            setupPopoverListenersWithRetry();

            setupCompanySelect();
        } catch (error) {
            console.error('SidebarManager 초기화 중 오류:', error);
        }
    }

    // Public API
    /**
     * dxMenu 인스턴스 정리 (외부에서 호출 가능)
     */
    function cleanupMenuInstance() {
        return safeDisposeMenuInstance();
    }

    return {
        init,
        drawerInstance: function () { return drawerInstance; },
        hidePopover: hidePopover,
        updateMenuActiveState: updateMenuActiveState,
        renderMenu: renderMenu,
        cleanupMenuInstance: cleanupMenuInstance, // dxMenu 인스턴스 정리 함수
        isInitialized: function () { return isInitialized; },
        getPopoverTimeout: function () { return popoverTimeout; },
        setPopoverTimeout: function (timeout) { popoverTimeout = timeout; },
        clearPopoverTimeout: function () { clearTimeout(popoverTimeout); },
        hasRenderedMenu: hasRenderedMenu,
        menuInstance: function () { return menuInstance; }, // dxMenu 인스턴스 접근용
        syncUserProfile: syncSidebarUserProfile,
        clearMenuSearch: function () {
            menuSearchQuery = '';
            const input = document.getElementById('sidebarMenuSearchInput');
            if (input) input.value = '';
            const clearBtn = document.getElementById('sidebarMenuSearchClear');
            if (clearBtn) clearBtn.hidden = true;
            updateMenuSearchSuggestions('');
            const currentPage = getCurrentPageFromRouter() || getCurrentPage();
            return safeDisposeMenuInstance().then(function () {
                renderMenu(currentPage, true);
            });
        },
        // 접힘 모드 dxMenu 서브: 클릭(onClick) 또는 호버(onHover)로 열기 전환
        setCollapsedSubmenuInteractionMode: function (mode) {
            if (mode !== 'onClick' && mode !== 'onHover') {
                console.warn('[SidebarManager] setCollapsedSubmenuInteractionMode: "onClick" 또는 "onHover" 만 허용');
                return;
            }
            collapsedSubmenuInteractionMode = mode;
            applyDxMenuSubmenuModesToInstance();
        },
        getCollapsedSubmenuInteractionMode: function () {
            return collapsedSubmenuInteractionMode;
        },
        // 대메뉴(그룹) 클릭 리스너: sidebarMenuGroupItemClick 과 같은 시점에 호출
        addMenuGroupItemClickListener: function (listener) {
            if (typeof listener !== 'function') return;
            menuGroupItemClickListeners.add(listener);
        },
        removeMenuGroupItemClickListener: function (listener) {
            menuGroupItemClickListeners.delete(listener);
        }
    };
})();

// AppInitializer·다른 모듈이 window.SidebarManager 를 기대함 (const만 있으면 전역이 비어 init이 영구 대기)
window.SidebarManager = SidebarManager;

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

// DOM 로드 시 자동 초기화
function initSidebar() {
    try {
        // iframe 컨텐츠 페이지에서는 사이드바(쉘) 초기화 금지
        if (isInIframe()) return;

        const drawerElement = document.getElementById('drawer');
        if (!drawerElement) {
            setTimeout(initSidebar, 100);
            return;
        }
        SidebarManager.init();
    } catch (error) {
        console.error('사이드바 초기화 중 오류:', error);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSidebar);
} else {
    initSidebar();
}

// window.load 이벤트에서도 확인 (초기 로드 시 사이드바 active 상태 보장)
window.addEventListener('load', function () {
    if (isInIframe()) return;
    setTimeout(function () {
        // Router에서 현재 페이지 가져오기 (단일 진실 공급원)
        let currentPage = 'main.html';
        if (window.Router && window.Router.getCurrentPage) {
            currentPage = window.Router.getCurrentPage();
        } else {
            currentPage = window.location.pathname.split('/').pop() || 'main.html';
        }

        if (window.SidebarManager && window.SidebarManager.hasRenderedMenu && !window.SidebarManager.hasRenderedMenu()) {
            // 메뉴가 없으면 렌더링
            window.SidebarManager.renderMenu(currentPage);
        } else if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
            // 메뉴가 이미 렌더링되어 있으면 active 상태만 업데이트
            window.SidebarManager.updateMenuActiveState(currentPage);
        }

        // 추가 보장: 여러 시점에서 재시도
        setTimeout(() => {
            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                let currentPage = 'main.html';
                if (window.Router && window.Router.getCurrentPage) {
                    currentPage = window.Router.getCurrentPage();
                } else {
                    currentPage = window.location.pathname.split('/').pop() || 'main.html';
                }
                window.SidebarManager.updateMenuActiveState(currentPage);
            }
        }, 500);

        setTimeout(() => {
            if (window.SidebarManager && window.SidebarManager.updateMenuActiveState) {
                let currentPage = 'main.html';
                if (window.Router && window.Router.getCurrentPage) {
                    currentPage = window.Router.getCurrentPage();
                } else {
                    currentPage = window.location.pathname.split('/').pop() || 'main.html';
                }
                window.SidebarManager.updateMenuActiveState(currentPage);
            }
        }, 1000);
    }, 300);
});

// 테마 변경 시 메뉴 상태 유지 (재렌더링하지 않고 active 상태만 업데이트)
document.addEventListener('themeChanged', function (e) {
    if (isInIframe()) return;
    if (window.SidebarManager) {
        // Router 기준 현재 페이지(정석: index.html?page=... 환경에서 필수)
        let currentPage = 'main.html';
        if (window.Router && window.Router.getCurrentPage) {
            currentPage = window.Router.getCurrentPage();
        } else {
            const path = window.location.pathname;
            const fileName = path.split('/').pop() || 'main.html';
            currentPage = fileName === '' ? 'main.html' : fileName;
        }

        // 메뉴 컨테이너 찾기
        const menuContainer = document.getElementById('menu') ||
            document.querySelector('.dx-drawer-panel-content #menu') ||
            document.querySelector('.dx-drawer-panel-body #menu');

        if (!menuContainer) {
            // 메뉴 컨테이너가 없으면 재렌더링 시도
            if (window.SidebarManager.renderMenu) {
                window.SidebarManager.renderMenu(currentPage);
            }
            return;
        }

        // 메뉴가 있는지 확인
        const existingMenu = menuContainer.querySelector('.sidebar-menu');

        if (existingMenu) {
            // 메뉴가 있으면 active 상태만 업데이트 (재렌더링하지 않음)
            if (window.SidebarManager.updateMenuActiveState) {
                window.SidebarManager.updateMenuActiveState(currentPage);
            }
        } else {
            // 메뉴가 없으면 재렌더링 (초기 로드 시나 다른 이유로 메뉴가 없는 경우)
            if (window.SidebarManager.renderMenu) {
                window.SidebarManager.renderMenu(currentPage);
            }
        }
    }
});

// 팝오버 전역 이벤트 리스너
(function setupGlobalPopoverListeners() {
    if (isInIframe()) return;
    let isSetup = false;

    function setup() {
        if (isSetup) return;
        isSetup = true;

        document.addEventListener('mouseover', function (e) {
            if (window.SidebarManager && window.SidebarManager.isInitialized && window.SidebarManager.isInitialized()) {
                if (e.target.closest('.sidebar-popover')) {
                    window.SidebarManager.clearPopoverTimeout();
                }
            }
        });

        document.addEventListener('mouseout', function (e) {
            if (window.SidebarManager && window.SidebarManager.isInitialized && window.SidebarManager.isInitialized()) {
                if (e.target.closest('.sidebar-popover')) {
                    const relatedTarget = e.relatedTarget;
                    if (!relatedTarget || !relatedTarget.closest('.sidebar-popover')) {
                        const timeout = setTimeout(function () {
                            if (window.SidebarManager && window.SidebarManager.hidePopover) {
                                window.SidebarManager.hidePopover();
                            }
                        }, 100);
                        if (window.SidebarManager && window.SidebarManager.setPopoverTimeout) {
                            window.SidebarManager.setPopoverTimeout(timeout);
                        }
                    }
                }
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth >= 768 && window.SidebarManager && window.SidebarManager.hidePopover) {
                window.SidebarManager.hidePopover();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setup);
    } else {
        setup();
    }
})();

// MutationObserver로 메뉴 컨테이너가 비워지는 것을 감지
(function setupMenuProtection() {
    if (isInIframe()) return;
    let menuObserver = null;
    let isRendering = false;

    function startObserving() {
        if (menuObserver) {
            menuObserver.disconnect();
        }

        const menuContainer = document.getElementById('menu') ||
            document.querySelector('.dx-drawer-panel-content #menu') ||
            document.querySelector('.dx-drawer-panel-body #menu');

        if (!menuContainer) {
            setTimeout(startObserving, 200);
            return;
        }

        if (menuContainer.dataset.menuObserverSetup === 'true') {
            return;
        }

        menuContainer.dataset.menuObserverSetup = 'true';

        menuObserver = new MutationObserver(function (mutations) {
            if (isRendering) return;

            mutations.forEach(function (mutation) {
                if (mutation.type === 'childList' && mutation.removedNodes.length > 0) {
                    const removedNodes = Array.from(mutation.removedNodes);
                    const hasMenuRemoved = removedNodes.some(function (node) {
                        return node.nodeType === 1 && (
                            node.classList.contains('sidebar-menu') ||
                            node.querySelector('.sidebar-menu')
                        );
                    });

                    if (hasMenuRemoved) {
                        const existingMenu = menuContainer.querySelector('.sidebar-menu');
                        const menuItems = existingMenu ? existingMenu.querySelectorAll('.sidebar-menu-item') : [];

                        if (!existingMenu || menuItems.length === 0) {
                            isRendering = true;

                            setTimeout(function () {
                                if (window.SidebarManager && window.SidebarManager.renderMenu) {
                                    const currentPage = window.location.pathname.split('/').pop() || 'main.html';
                                    window.SidebarManager.renderMenu(currentPage);
                                }
                                isRendering = false;
                            }, 100);
                        }
                    }
                }

                if (mutation.type === 'childList' && menuContainer.children.length === 0) {
                    const existingMenu = menuContainer.querySelector('.sidebar-menu');
                    if (!existingMenu) {
                        isRendering = true;

                        setTimeout(function () {
                            if (window.SidebarManager && window.SidebarManager.renderMenu) {
                                const currentPage = window.location.pathname.split('/').pop() || 'main.html';
                                window.SidebarManager.renderMenu(currentPage);
                            }
                            isRendering = false;
                        }, 100);
                    }
                }
            });
        });

        menuObserver.observe(menuContainer, {
            childList: true,
            subtree: true
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            setTimeout(startObserving, 500);
        });
    } else {
        setTimeout(startObserving, 500);
    }

    window.addEventListener('load', function () {
        setTimeout(startObserving, 300);
    });
})();