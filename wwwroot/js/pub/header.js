/**
 * 헤더 관리 모듈 (DevExtreme Toolbar 기반, 기존 스타일 유지)
 */

const HeaderManager = (function() {
  'use strict';
  
  // 기본 설정
  /*const defaultConfig = {
    showThemeToggle: true,
    showFullscreen: true,
    showLanguage: false,
    showSearch: true,
    showUserMenu: true,
    userName: '',
    userDepartment: '',
    loginUrl: '/Account/Login'
  };
  
  let config = { ...defaultConfig };*/

    window['defaultConfig'].showThemeToggle = true;
    window['defaultConfig'].showFullscreen = true;
    window['defaultConfig'].showLanguage = false;
    window['defaultConfig'].showSearch = true;
    window['defaultConfig'].showUserMenu = true;
    window['defaultConfig'].logoutUrl = '/Account/LogOut';
    window['defaultConfig'].userDepartment = '';
  
    let config = { ...window['defaultConfig'] };

  let toolbarInstance = null;
  
  /**
   * Lucide 아이콘 AST를 SVG 문자열로 변환하는 헬퍼 함수
   */
  function iconASTToSVG(iconAST, size = 20, color = 'currentColor') {
    if (!iconAST || !Array.isArray(iconAST)) return '';
    
    let svg = `<svg width="${size}" height="${size}" fill="none" viewBox="0 0 24 24" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">`;
    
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
  function createLucideIcon(iconName, size = 20, color = 'currentColor') {
    if (typeof lucide === 'undefined' || !lucide.icons || !lucide.icons[iconName]) {
      console.warn(`Lucide 아이콘 "${iconName}"을 찾을 수 없습니다.`);
      return '';
    }
    
    const iconAST = lucide.icons[iconName];
    if (!iconAST) return '';
    
    return iconASTToSVG(iconAST, size, color);
  }
  
  // 아이콘 생성 함수 (Lucide Icons 사용)
  const icons = {
    menu: () => createLucideIcon('Menu', 20),
    palette: () => createLucideIcon('Palette', 20),
    tabs: () => createLucideIcon('LayoutGrid', 20),
    sun: () => createLucideIcon('Sun', 20),
    moon: () => createLucideIcon('Moon', 20),
    monitor: () => createLucideIcon('Monitor', 20),
    fullscreen: () => createLucideIcon('Maximize', 20),
    fullscreenExit: () => createLucideIcon('Minimize2', 20),
    search: () => createLucideIcon('Search', 20),
    user: () => createLucideIcon('User', 20),
    edit: () => createLucideIcon('Edit', 16),
    profile: () => createLucideIcon('User', 16),
    logout: () => createLucideIcon('LogOut', 16),
    searchSmall: () => createLucideIcon('Search', 16)
  };
  
  function getIcon(name) {
    if (typeof icons[name] === 'function') {
      return icons[name]();
    }
    return '';
  }
  
  /**
   * 초기화
   */
  function init(userConfig = {}) {
    // 이미 초기화되어 있고 헤더가 정상적으로 표시되고 있으면 재초기화하지 않음 (SPA 방식)
    if (toolbarInstance) {
      const toolbarEl = document.getElementById('header');
      if (toolbarEl) {
        // 헤더 내용이 실제로 존재하고 보이는지 더 엄격하게 확인
        const itemsContainer = toolbarEl.querySelector('.dx-toolbar-items-container');
        const headerContent = itemsContainer 
          ? itemsContainer.querySelector('.header-content')
          : toolbarEl.querySelector('.header-content');
        
        const computedStyle = window.getComputedStyle(toolbarEl);
        const isVisible = computedStyle.display !== 'none' && 
                         computedStyle.visibility !== 'hidden' && 
                         computedStyle.opacity !== '0' &&
                         toolbarEl.offsetParent !== null;
        
        const headerRightEl = headerContent && headerContent.querySelector('.header-right');
        const hasContent = headerContent &&
                          headerContent.children.length > 0 &&
                          headerContent.querySelector('.header-left') &&
                          headerRightEl &&
                          headerRightEl.children.length > 0;
        
        if (isVisible && hasContent) {
          console.log('[Header] 헤더가 이미 초기화되어 있습니다. 재초기화를 건너뜁니다.');
          // 내용은 있지만 보이지 않으면 강제로 보이게 함
          if (!isVisible) {
            ensureHeaderVisible();
          }
          return;
        } else {
          console.log('[Header] 헤더가 초기화되어 있지만 내용이 없거나 보이지 않습니다. 재초기화합니다.');
        }
      }
    }
    
    try {
      /*config = { ...defaultConfig, ...userConfig };*/

        config = { ...window['defaultConfig'], ...userConfig };

      const toolbarEl = document.getElementById('header');
      if (!toolbarEl) {
        console.error('헤더 요소를 찾을 수 없습니다.');
        return;
      }
      
      // 기존 인스턴스 정리
      if (toolbarInstance) {
        try {
          toolbarInstance.dispose();
        } catch (e) {
          console.warn('기존 Toolbar 인스턴스 제거 중 오류:', e);
        }
        toolbarInstance = null;
      }
      
      // DevExtreme Toolbar 초기화
      if (typeof window.$ !== 'undefined' && window.$.fn.dxToolbar) {
        initDevExtremeToolbar(toolbarEl);
      } else {
        console.warn('DevExtreme Toolbar를 사용할 수 없습니다. 일반 HTML로 폴백합니다.');
        initFallbackHTML(toolbarEl);
      }

      if (window.SidebarManager && typeof window.SidebarManager.syncUserProfile === 'function') {
        window.SidebarManager.syncUserProfile();
      }
    } catch (error) {
      console.error('HeaderManager 초기화 중 오류:', error);
    }
  }
  
  /**
   * DevExtreme Toolbar로 초기화
   */
  function initDevExtremeToolbar(toolbarEl) {
    console.log('[Header] initDevExtremeToolbar 호출됨');
    
    // header-content를 먼저 생성
    const headerContentHTML = `
      <div class="header-left">
        ${renderMobileMenuButton()}
      </div>
      
      <div class="header-right">
        ${renderColorThemeSelect()}
        ${config.showThemeToggle && !isMobile() ? renderThemeDropdown() : ''}
        ${config.showFullscreen && !isMobile() ? renderFullscreenButton() : ''}
        ${config.showLanguage ? renderLanguageDropdown() : ''}
        ${config.showSearch ? renderSearchDropdown() : ''}
      </div>
    `;
    
    // DevExtreme이 완전히 로드되었는지 확인하는 함수
    function waitForDevExtreme(callback, retryCount = 0) {
      if (typeof window.$ !== 'undefined' && 
          window.$.fn && 
          window.$.fn.dxToolbar &&
          typeof window.DevExpress !== 'undefined') {
        callback();
      } else if (retryCount < 40) { // 최대 2초 대기 (40 * 50ms)
        setTimeout(() => waitForDevExtreme(callback, retryCount + 1), 50);
      } else {
        console.warn('[Header] DevExtreme 로드를 기다리는 중 타임아웃. 폴백 모드로 전환');
        initFallbackHTML(toolbarEl);
      }
    }
    
    // dxToolbar 초기화 (DOM이 준비된 후)
    waitForDevExtreme(function() {
      if (typeof window.$ !== 'undefined' && window.$.fn.dxToolbar) {
        console.log('[Header] dxToolbar 초기화 시작...');
        
        // 헤더 요소가 보이도록 보장
        ensureHeaderVisible();
        
        // dxToolbar를 빈 items로 먼저 초기화
        try {
          toolbarInstance = $(toolbarEl).dxToolbar({
            items: [],
            height: 64,
            onInitialized: function() {
              console.log('[Header] dxToolbar 초기화 완료');
              
              // 헤더가 보이도록 다시 확인
              ensureHeaderVisible();
              
              // 여러 번 시도하여 dx-toolbar-items-container 찾기
              function insertHeaderContent(retryCount = 0) {
                const itemsContainer = toolbarEl.querySelector('.dx-toolbar-items-container');
                
                if (itemsContainer) {
                  console.log('[Header] dx-toolbar-items-container 찾음:', itemsContainer);
                  
                  // 기존 header-content 확인
                  const existingContent = itemsContainer.querySelector('.header-content');
                  const existingRight = existingContent && existingContent.querySelector('.header-right');
                  if (existingContent &&
                      existingContent.children.length > 0 &&
                      existingContent.querySelector('.header-left') &&
                      existingRight &&
                      existingRight.children.length > 0) {
                    // 이미 내용이 있으면 이벤트 리스너만 설정
                    setupEventListeners();
                    initBootstrapDropdowns();
                    ensureHeaderVisible();
                    return true;
                  }
                  
                  // header-content 생성
                  const headerContent = document.createElement('div');
                  headerContent.className = 'header-content';
                  headerContent.innerHTML = headerContentHTML;
                  
                  // 기존 내용 제거 후 삽입
                  itemsContainer.innerHTML = '';
                  itemsContainer.appendChild(headerContent);
                  console.log('[Header] header-content 삽입 완료, 자식 요소:', itemsContainer.children.length);
                  
                  // 이벤트 리스너 설정
                  setupEventListeners();
                  initBootstrapDropdowns();
                  ensureHeaderVisible();
                  
                  return true;
                } else {
                  if (retryCount < 10) {
                    console.warn(`[Header] dx-toolbar-items-container를 찾을 수 없습니다. 재시도 ${retryCount + 1}/10...`);
                    return false;
                  } else {
                    console.error('[Header] dx-toolbar-items-container를 찾을 수 없습니다. 폴백 모드로 전환');
                    return null; // null 반환으로 폴백 모드 표시
                  }
                }
              }
              
              // 즉시 시도
              let result = insertHeaderContent(0);
              if (result === false) {
                // 실패 시 약간의 지연 후 재시도
                setTimeout(function() {
                  result = insertHeaderContent(1);
                  if (result === false) {
                    // 여전히 실패하면 더 긴 지연 후 재시도
                    setTimeout(function() {
                      result = insertHeaderContent(2);
                      if (result === null || result === false) {
                        // 폴백: toolbarEl에 직접 삽입
                        const headerContent = document.createElement('div');
                        headerContent.className = 'header-content';
                        headerContent.innerHTML = headerContentHTML;
                        toolbarEl.appendChild(headerContent);
                        setupEventListeners();
                        initBootstrapDropdowns();
                        ensureHeaderVisible();
                      }
                    }, 200);
                  }
                }, 100);
              }
              
              // 추가 재시도 (테마 변경 등으로 인한 DOM 업데이트 대비)
              setTimeout(function() {
                const itemsContainer = toolbarEl.querySelector('.dx-toolbar-items-container');
                if (itemsContainer) {
                  const headerContent = itemsContainer.querySelector('.header-content');
                  const hr = headerContent && headerContent.querySelector('.header-right');
                  if (!headerContent ||
                      headerContent.children.length === 0 ||
                      !headerContent.querySelector('.header-left') ||
                      !hr ||
                      hr.children.length === 0) {
                    insertHeaderContent(3);
                  }
                }
              }, 300);
              
              // 최종 확인 (1초 후)
              setTimeout(function() {
                ensureHeaderVisible();
                ensureHeaderContent();
              }, 1000);
            }
          }).dxToolbar('instance');
          console.log('[Header] dxToolbar 인스턴스 생성 완료:', toolbarInstance);
        } catch (error) {
          console.error('[Header] dxToolbar 초기화 중 오류:', error);
          initFallbackHTML(toolbarEl);
        }
      } else {
        console.warn('[Header] dxToolbar를 사용할 수 없습니다. 폴백 모드로 전환');
        initFallbackHTML(toolbarEl);
      }
    });
  }
  
  /**
   * 폴백: 일반 HTML로 초기화
   */
  function initFallbackHTML(toolbarEl) {
    const headerHTML = `
      <div class="header-content">
        <div class="header-left">
          ${renderMobileMenuButton()}
        </div>
        
        <div class="header-right">
          ${renderColorThemeSelect()}
          ${config.showThemeToggle && !isMobile() ? renderThemeDropdown() : ''}
          ${config.showFullscreen && !isMobile() ? renderFullscreenButton() : ''}
          ${config.showLanguage ? renderLanguageDropdown() : ''}
          ${config.showSearch ? renderSearchDropdown() : ''}
        </div>
      </div>
    `;
    
    toolbarEl.innerHTML = headerHTML;
    setupEventListeners();
    initBootstrapDropdowns();
  }
  
  /**
   * 모바일 메뉴 버튼 렌더링
   */
  function renderMobileMenuButton() {
    return `
      <button class="header-btn mobile-menu-btn" id="mobileMenuBtn" aria-label="메뉴 열기">
        ${getIcon('menu')}
      </button>
    `;
  }

  /**
   * iframe 본문 컬러 테마(기본 / theme01~03) — 우측 아이콘 열 왼쪽
   */
  function renderColorThemeSelect() {
    if (isMobile()) {
      return '';
    }
    let selected = 'default';
    try {
      if (window.ThemeManager && typeof window.ThemeManager.getColorTheme === 'function') {
        selected = window.ThemeManager.getColorTheme() || 'default';
      } else {
        const s = localStorage.getItem('colorThemeVariant');
        if (s && ['default', 'theme01', 'theme02', 'theme03'].indexOf(s) !== -1) {
          selected = s;
        }
      }
    } catch (e) {
      selected = 'default';
    }
    return `
      <div class="header-color-theme-select-wrap desktop-only d-flex align-items-center" style="margin-right:0.5rem;">
        <label for="headerColorThemeSelect" class="visually-hidden">UI 테마</label>
        <select id="headerColorThemeSelect" class="form-select form-select-sm header-color-theme-select"
                style="min-width:7.5rem;max-width:10rem;" title="UI 테마" aria-label="UI 테마">
          <option value="default" ${selected === 'default' ? 'selected' : ''}>기본테마</option>
          <option value="theme01" ${selected === 'theme01' ? 'selected' : ''}>테마01</option>
          <option value="theme02" ${selected === 'theme02' ? 'selected' : ''}>테마02</option>
          <option value="theme03" ${selected === 'theme03' ? 'selected' : ''}>테마03</option>
        </select>
      </div>
    `;
  }

  /**
   * 모바일 해상도인지 확인 (공통 유틸리티 사용)
   */
  function isMobile() {
    return window.innerWidth < 768;
  }

  /**
   * 테마 드롭다운 렌더링
   */
  function renderThemeDropdown() {
    // 모바일에서는 테마 토글 버튼 숨김
    if (isMobile()) {
      return '';
    }
    
    const currentTheme = typeof window.ThemeManager !== 'undefined' ? window.ThemeManager.getTheme() : 'light';
    
    let currentIcon = getIcon('sun');
    if (currentTheme === 'dark') {
      currentIcon = getIcon('moon');
    } else if (currentTheme === 'system') {
      currentIcon = getIcon('monitor');
    }
    
    return `
      <div class="dropdown">
        <button class="header-btn dropdown-toggle" type="button" id="themeDropdown"
                data-bs-toggle="dropdown" aria-haspopup="true" aria-expanded="false"
                title="테마 선택" data-theme="${currentTheme}">
          ${currentIcon}
        </button>
        <div class="dropdown-menu dropdown-menu-end" aria-labelledby="themeDropdown">
          <a class="dropdown-item theme-option ${currentTheme === 'light' ? 'active' : ''}" 
             href="#" data-theme="light" style="display: flex; align-items: center; gap: 0.5rem;">
            ${getIcon('sun')}
            <span>라이트모드</span>
          </a>
          <a class="dropdown-item theme-option ${currentTheme === 'dark' ? 'active' : ''}" 
             href="#" data-theme="dark" style="display: flex; align-items: center; gap: 0.5rem;">
            ${getIcon('moon')}
            <span>다크모드</span>
          </a>
          <a class="dropdown-item theme-option ${currentTheme === 'system' ? 'active' : ''}" 
             href="#" data-theme="system" style="display: flex; align-items: center; gap: 0.5rem;">
            ${getIcon('monitor')}
            <span>시스템설정</span>
          </a>
        </div>
      </div>
    `;
  }
  
  /**
   * 전체화면 버튼 렌더링
   */
  function renderFullscreenButton() {
    // 모바일에서는 전체화면 버튼 숨김
    if (isMobile()) {
      return '';
    }
    
    return `
      <button class="header-btn desktop-only" id="fullscreenToggle" title="전체화면" aria-label="전체화면">
        ${getIcon('fullscreen')}
      </button>
    `;
  }
  
  /**
   * 언어 드롭다운 렌더링
   */
  function renderLanguageDropdown() {
    const languages = [
      { code: 'ko', flag: '🇰🇷', name: '한국어' },
      { code: 'en', flag: '🇺🇸', name: 'English' },
      { code: 'zh', flag: '🇨🇳', name: '中文' },
      { code: 'es', flag: '🇪🇸', name: 'Español' }
    ];
    const currentLang = languages[0];
    
    return `
      <div class="dropdown desktop-only">
        <button class="header-btn dropdown-toggle" type="button" id="languageDropdown"
                data-bs-toggle="dropdown" aria-haspopup="true" aria-expanded="false"
                title="언어 선택">
          <span style="font-size: 20px;">${currentLang.flag}</span>
        </button>
        <div class="dropdown-menu dropdown-menu-end" aria-labelledby="languageDropdown">
          ${languages.map(lang => `
            <a class="dropdown-item" href="#" data-lang="${lang.code}" style="display: flex; align-items: center; gap: 0.5rem;">
              <span>${lang.flag}</span> ${lang.name}
            </a>
          `).join('')}
        </div>
      </div>
    `;
  }
  
  /**
   * 검색 드롭다운 렌더링
   */
  function renderSearchDropdown() {
    return `
      <div class="dropdown">
        <button class="header-btn dropdown-toggle" type="button" id="searchDropdown"
                data-bs-toggle="dropdown" aria-haspopup="true" aria-expanded="false"
                title="검색">
          ${getIcon('search')}
        </button>
        <div class="dropdown-menu dropdown-menu-end p-3" aria-labelledby="searchDropdown" style="min-width: 320px;">
          <form id="searchForm">
            <div class="mb-3">
              <label for="searchInput" class="visually-hidden">검색어 입력</label>
              <input type="text" class="form-control" id="searchInput" placeholder="검색어를 입력하세요">
            </div>
            <div class="d-flex justify-content-end" style="gap: 0.5rem;">
              <button type="button" class="btn btn-secondary btn-sm" id="searchCancelBtn">취소</button>
              <button type="submit" class="btn btn-primary btn-sm">
                ${getIcon('searchSmall')}
                검색
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }
  
  /**
   * Bootstrap 5 드롭다운 초기화
   */
  function initBootstrapDropdowns(retryCount = 0) {
    if (typeof bootstrap === 'undefined' || typeof window.bootstrap === 'undefined') {
      if (retryCount < 20) {
        setTimeout(() => initBootstrapDropdowns(retryCount + 1), 100);
      } else {
        console.warn('[Header] Bootstrap을 찾을 수 없습니다.');
      }
      return;
    }
    
    const bootstrapLib = window.bootstrap || bootstrap;
    const dropdownToggles = document.querySelectorAll('[data-bs-toggle="dropdown"]');
    
    if (dropdownToggles.length === 0 && retryCount < 10) {
      // 드롭다운 요소가 아직 생성되지 않았을 수 있으므로 재시도
      setTimeout(() => initBootstrapDropdowns(retryCount + 1), 100);
      return;
    }
    
    dropdownToggles.forEach(toggle => {
      try {
        const existingInstance = bootstrapLib.Dropdown.getInstance(toggle);
        if (existingInstance) {
          existingInstance.dispose();
        }
        new bootstrapLib.Dropdown(toggle, {
          boundary: 'viewport',
          popperConfig: {
            modifiers: [
              {
                name: 'preventOverflow',
                options: {
                  boundary: document.body
                }
              }
            ]
          }
        });
      } catch (e) {
        console.warn('[Header] 드롭다운 초기화 실패:', e, toggle);
      }
    });
    
    // 드롭다운이 제대로 초기화되었는지 확인
    if (dropdownToggles.length > 0 && retryCount < 5) {
      setTimeout(() => {
        const uninitialized = Array.from(dropdownToggles).filter(toggle => {
          return !bootstrapLib.Dropdown.getInstance(toggle);
        });
        if (uninitialized.length > 0) {
          initBootstrapDropdowns(retryCount + 1);
        }
      }, 200);
    }
  }
  
  /**
   * 이벤트 리스너 설정
   */
  // 중복 이벤트 리스너 방지를 위한 핸들러 저장
  let mobileMenuHandler = null;
  let searchFormHandler = null;
  let searchCancelHandler = null;
  
  function setupEventListeners() {
    // 모바일 메뉴 버튼
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileMenuBtn) {
      // 기존 핸들러 제거
      if (mobileMenuHandler) {
        mobileMenuBtn.removeEventListener('click', mobileMenuHandler);
      }
      
      mobileMenuHandler = function() {
        // DevExtreme Drawer 인스턴스 찾기
        const drawerElement = document.getElementById('drawer');
        if (drawerElement && window.$) {
          const drawerInstance = $(drawerElement).dxDrawer('instance');
          if (drawerInstance) {
            const isMobile = window.innerWidth < 768;
            drawerInstance.toggle();
            // 모바일에서는 항상 shrink 클래스 제거하여 펼침 상태 유지
            if (isMobile) {
              setTimeout(() => {
                const drawerWrapper = drawerElement.querySelector('.dx-drawer-wrapper');
                if (drawerWrapper) {
                  drawerWrapper.classList.remove('dx-drawer-shrink');
                }
              }, 10);
            }
          }
        }
      };
      
      mobileMenuBtn.addEventListener('click', mobileMenuHandler);
    }

    // 검색 폼 이벤트
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
      // 기존 핸들러 제거
      if (searchFormHandler) {
        searchForm.removeEventListener('submit', searchFormHandler);
      }
      
      searchFormHandler = function(e) {
        e.preventDefault();
        const query = document.getElementById('searchInput').value;
        if (typeof App !== 'undefined' && App.handleSearch) {
          App.handleSearch(query);
        } else {
          console.log('검색:', query);
        }
      };
      
      searchForm.addEventListener('submit', searchFormHandler);
    }
    
    // 검색 취소 버튼 이벤트
    const searchCancelBtn = document.getElementById('searchCancelBtn');
    if (searchCancelBtn) {
      // 기존 핸들러 제거
      if (searchCancelHandler) {
        searchCancelBtn.removeEventListener('click', searchCancelHandler);
      }
      
      searchCancelHandler = function() {
        const searchDropdown = document.getElementById('searchDropdown');
        const bootstrapLib = window.bootstrap || (typeof bootstrap !== 'undefined' ? bootstrap : null);
        if (searchDropdown && bootstrapLib) {
          const dropdownInstance = bootstrapLib.Dropdown.getInstance(searchDropdown);
          if (dropdownInstance) {
            dropdownInstance.hide();
          }
        }
      };
      
      searchCancelBtn.addEventListener('click', searchCancelHandler);
    }
    
    // 전체화면 토글 이벤트
    initFullscreen();
    
    // 테마 토글 버튼 이벤트 연결
    setupThemeToggle();
    
    setupColorThemeSelect();
    
    // 언어 드롭다운 이벤트 설정
    setupLanguageDropdown();
    
  }
  
  /**
   * 언어 드롭다운 이벤트 설정
   */
  function setupLanguageDropdown() {
    const languageDropdown = document.getElementById('languageDropdown');
    if (!languageDropdown) return;
    
    document.addEventListener('click', function(e) {
      const langOption = e.target.closest('[data-lang]');
      if (!langOption || !languageDropdown.contains(langOption)) return;
      
      e.preventDefault();
      const selectedLang = langOption.dataset.lang;
      console.log('선택된 언어:', selectedLang);
      
      const bootstrapLib = window.bootstrap || (typeof bootstrap !== 'undefined' ? bootstrap : null);
      if (bootstrapLib) {
        const dropdownInstance = bootstrapLib.Dropdown.getInstance(languageDropdown);
        if (dropdownInstance) {
          dropdownInstance.hide();
        }
      }
    });
  }
  
  let themeOptionClickHandler = null;
  
  /**
   * 테마 드롭다운 이벤트 설정
   */
  function setupThemeToggle() {
    const themeDropdown = document.getElementById('themeDropdown');
    if (!themeDropdown) {
      return;
    }
    
    function initDropdown(retryCount = 0) {
      const bootstrapLib = window.bootstrap || (typeof bootstrap !== 'undefined' ? bootstrap : null);
      if (!bootstrapLib) {
        if (retryCount < 20) {
          setTimeout(() => initDropdown(retryCount + 1), 100);
        } else {
          console.warn('[Header] Bootstrap을 찾을 수 없습니다.');
        }
        return;
      }
      
      try {
        const existingInstance = bootstrapLib.Dropdown.getInstance(themeDropdown);
        if (existingInstance) {
          existingInstance.dispose();
        }
        new bootstrapLib.Dropdown(themeDropdown, {
          boundary: 'viewport',
          popperConfig: {
            modifiers: [
              {
                name: 'preventOverflow',
                options: {
                  boundary: document.body
                }
              }
            ]
          }
        });
      } catch (e) {
        console.warn('[Header] 테마 드롭다운 초기화 실패:', e);
        if (retryCount < 10) {
          setTimeout(() => initDropdown(retryCount + 1), 100);
        }
      }
    }
    
    setTimeout(() => initDropdown(0), 0);
    
    if (themeOptionClickHandler) {
      document.removeEventListener('click', themeOptionClickHandler);
    }
    
    themeOptionClickHandler = function(e) {
      const themeOption = e.target.closest('.theme-option');
      if (!themeOption) {
        return;
      }
      
      // 모바일에서는 테마 변경 불가
      if (isMobile()) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      
      e.preventDefault();
      e.stopPropagation();
      
      const selectedTheme = themeOption.dataset.theme;
      
      if (typeof window.ThemeManager !== 'undefined' && window.ThemeManager.setTheme) {
        window.ThemeManager.setTheme(selectedTheme);
      } else {
        console.error('[Header] ThemeManager.setTheme을 찾을 수 없습니다.');
      }
      
      const bootstrapLib = window.bootstrap || (typeof bootstrap !== 'undefined' ? bootstrap : null);
      if (bootstrapLib) {
        const dropdownInstance = bootstrapLib.Dropdown.getInstance(themeDropdown);
        if (dropdownInstance) {
          dropdownInstance.hide();
        }
      }
    };
    
    document.addEventListener('click', themeOptionClickHandler);
    
    if (!setupThemeToggle.themeChangedHandler) {
      setupThemeToggle.themeChangedHandler = function() {
        updateThemeIcon();
        updateDevExtremeTheme();
        // 테마 변경 시 헤더 재렌더링 (dx-toolbar-items-container가 비워질 수 있음)
        ensureHeaderVisible();
        ensureHeaderContent();
      };
      document.addEventListener('themeChanged', setupThemeToggle.themeChangedHandler);
    }
    
    updateThemeIcon();
  }
  
  /**
   * 테마 아이콘 업데이트
   */
  function updateThemeIcon() {
    const themeDropdown = document.getElementById('themeDropdown');
    if (!themeDropdown) return;
    
    const currentTheme = typeof window.ThemeManager !== 'undefined' ? window.ThemeManager.getTheme() : 'light';
    
    let currentIcon = getIcon('sun');
    if (currentTheme === 'dark') {
      currentIcon = getIcon('moon');
    } else if (currentTheme === 'system') {
      currentIcon = getIcon('monitor');
    }
    
    themeDropdown.innerHTML = currentIcon;
    themeDropdown.dataset.theme = currentTheme;
    
    document.querySelectorAll('.theme-option').forEach(function(option) {
      if (option.dataset.theme === currentTheme) {
        option.classList.add('active');
      } else {
        option.classList.remove('active');
      }
    });
  }
  
  /**
   * 헤더가 항상 보이도록 보장
   */
  function ensureHeaderVisible() {
    const toolbarEl = document.getElementById('header');
    if (!toolbarEl) {
      console.warn('[Header] 헤더 요소를 찾을 수 없습니다.');
      return;
    }
    
    // 현재 스타일 확인
    const computedStyle = window.getComputedStyle(toolbarEl);
    const isHidden = computedStyle.display === 'none' || 
                     computedStyle.visibility === 'hidden' || 
                     computedStyle.opacity === '0' ||
                     toolbarEl.offsetParent === null;
    
    if (isHidden) {
      console.warn('[Header] 헤더가 숨겨진 상태 감지, 복구 중...');
    }
    
    // 헤더가 항상 보이도록 스타일 강제 적용
    toolbarEl.style.visibility = 'visible';
    toolbarEl.style.opacity = '1';
    toolbarEl.style.display = 'flex';
    // sticky가 부모의 overflow로 인해 작동하지 않을 수 있으므로 fixed 사용
    // CSS의 !important를 오버라이드하기 위해 setProperty 사용
    toolbarEl.style.setProperty('position', 'sticky', 'important');
    toolbarEl.style.setProperty('top', '0', 'important');
    toolbarEl.style.setProperty('left', '0', 'important');
    toolbarEl.style.setProperty('right', '0', 'important');
    toolbarEl.style.setProperty('z-index', '1030', 'important');
    toolbarEl.style.setProperty('height', '64px', 'important');
    toolbarEl.style.setProperty('min-height', '64px', 'important');
    toolbarEl.style.setProperty('width', '100%', 'important');
    
    // 클래스도 확인하여 숨김 클래스가 있으면 제거
    if (toolbarEl.classList.contains('d-none') || 
        toolbarEl.classList.contains('hidden') ||
        toolbarEl.classList.contains('invisible')) {
      toolbarEl.classList.remove('d-none', 'hidden', 'invisible');
    }
    
    // offsetParent가 null이면 숨겨진 상태이므로 복구
    if (toolbarEl.offsetParent === null) {
      console.warn('[Header] offsetParent가 null입니다. 부모 요소 확인 중...');
      // 부모 요소도 확인
      const parent = toolbarEl.parentElement;
      if (parent) {
        const parentStyle = window.getComputedStyle(parent);
        if (parentStyle.display === 'none') {
          parent.style.display = 'block';
        }
        // 부모 요소의 overflow가 sticky를 막을 수 있으므로 확인
        if (parentStyle.overflow === 'hidden' || parentStyle.overflow === 'auto' || parentStyle.overflow === 'scroll') {
          // sticky가 작동하려면 부모의 overflow를 조정해야 하지만, 레이아웃에 영향을 줄 수 있으므로
          // fixed로 변경하는 것이 더 안전합니다
          toolbarEl.style.setProperty('position', 'fixed', 'important');
          toolbarEl.style.setProperty('left', '0', 'important');
          toolbarEl.style.setProperty('right', '0', 'important');
        }
      }
      toolbarEl.style.display = 'flex';
      toolbarEl.style.visibility = 'visible';
      toolbarEl.style.opacity = '1';
    }
    
    // fixed로 설정된 경우 메인 콘텐츠에 padding-top 추가
    const computedPosition = window.getComputedStyle(toolbarEl).position;
    if (computedPosition === 'fixed') {
      const mainContent = document.getElementById('main-content');
      if (mainContent) {
        const headerHeight = toolbarEl.offsetHeight || 64;
        // padding-top이 이미 설정되어 있지 않으면 추가
        const currentPaddingTop = window.getComputedStyle(mainContent).paddingTop;
        if (!currentPaddingTop || currentPaddingTop === '0px') {
          mainContent.style.paddingTop = headerHeight + 'px';
        }
      }
    }
  }
  
  /**
   * 헤더 내용이 있는지 확인하고 없으면 재삽입
   */
  function ensureHeaderContent() {
    const toolbarEl = document.getElementById('header');
    if (!toolbarEl) {
      console.warn('[Header] 헤더 요소를 찾을 수 없습니다.');
      return;
    }
    
    // 헤더가 보이도록 보장
    ensureHeaderVisible();
    
    // dxToolbar 인스턴스가 있는 경우
    if (toolbarInstance) {
      const itemsContainer = toolbarEl.querySelector('.dx-toolbar-items-container');
      if (!itemsContainer) {
        console.warn('[Header] dx-toolbar-items-container를 찾을 수 없습니다.');
        // dxToolbar가 초기화되지 않았을 수 있으므로 재초기화 시도
        setTimeout(() => {
          if (!toolbarEl.querySelector('.dx-toolbar-items-container')) {
            console.log('[Header] dxToolbar 재초기화 시도');
            initDevExtremeToolbar(toolbarEl);
          }
        }, 100);
        return;
      }
      
      const headerContent = itemsContainer.querySelector('.header-content');
      const ensureRight = headerContent && headerContent.querySelector('.header-right');
      if (!headerContent || headerContent.children.length === 0 || !ensureRight || ensureRight.children.length === 0) {
        console.log('[Header] 헤더 내용이 없거나 우측 컨트롤이 비어 있어 재삽입');
        // 헤더 내용이 없으면 재삽입
        const headerContentHTML = `
          <div class="header-left">
            ${renderMobileMenuButton()}
          </div>
          
          <div class="header-right">
            ${renderColorThemeSelect()}
            ${config.showThemeToggle && !isMobile() ? renderThemeDropdown() : ''}
            ${config.showFullscreen && !isMobile() ? renderFullscreenButton() : ''}
            ${config.showLanguage ? renderLanguageDropdown() : ''}
            ${config.showSearch ? renderSearchDropdown() : ''}
          </div>
        `;
        
        const newHeaderContent = document.createElement('div');
        newHeaderContent.className = 'header-content';
        newHeaderContent.innerHTML = headerContentHTML;
        
        itemsContainer.innerHTML = '';
        itemsContainer.appendChild(newHeaderContent);
        
        setupEventListeners();
        initBootstrapDropdowns();
        updateThemeIcon();
      }
    } else {
      // dxToolbar 인스턴스가 없는 경우 폴백 HTML 확인
      const headerContent = toolbarEl.querySelector('.header-content');
      if (!headerContent || headerContent.children.length === 0) {
        console.log('[Header] 폴백 모드: 헤더 내용이 없어서 재삽입');
        initFallbackHTML(toolbarEl);
      }
    }
  }
  
  /**
   * DevExtreme 테마 업데이트
   */
  function updateDevExtremeTheme() {
    try {
      // 헤더가 보이도록 보장
      ensureHeaderVisible();
      
      // dxToolbar 재렌더링
      if (toolbarInstance) {
        try {
          toolbarInstance.repaint();
        } catch (e) {
          console.warn('Toolbar 재렌더링 중 오류:', e);
        }
      }
      
      // 테마 변경 후 헤더 내용 확인 및 재삽입
      setTimeout(function() {
        ensureHeaderVisible();
        ensureHeaderContent();
      }, 100);
      
      // 추가 확인 (테마 변경 후 DOM 업데이트 대비)
      setTimeout(function() {
        ensureHeaderVisible();
        ensureHeaderContent();
      }, 300);
      
      if (window.customGridInstance) {
        try {
          window.customGridInstance.repaint();
        } catch (e) {
          console.warn('DataGrid 재렌더링 중 오류:', e);
        }
      }
      
      if (window.$ && window.$.fn.dxDataGrid) {
        window.$('.dx-datagrid').each(function() {
          try {
            const instance = window.$(this).dxDataGrid('instance');
            if (instance) {
              instance.repaint();
            }
          } catch (e) {
            console.warn('DataGrid 인스턴스 재렌더링 실패:', e);
          }
        });
      }
    } catch (e) {
      console.warn('위젯 재렌더링 중 오류:', e);
    }
  }
  
  /**
   * 전체화면 기능 초기화
   */
  function initFullscreen() {
    const fullscreenBtn = document.getElementById('fullscreenToggle');
    if (!fullscreenBtn) return;
    
    fullscreenBtn.addEventListener('click', function() {
      if (!document.fullscreenElement && 
          !document.webkitFullscreenElement && 
          !document.mozFullScreenElement && 
          !document.msFullscreenElement) {
        const docEl = document.documentElement;
        if (docEl.requestFullscreen) {
          docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
        } else if (docEl.mozRequestFullScreen) {
          docEl.mozRequestFullScreen();
        } else if (docEl.msRequestFullscreen) {
          docEl.msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          document.msExitFullscreen();
        }
      }
    });
    
    document.addEventListener('fullscreenchange', updateFullscreenIcon);
    document.addEventListener('webkitfullscreenchange', updateFullscreenIcon);
    document.addEventListener('mozfullscreenchange', updateFullscreenIcon);
    document.addEventListener('MSFullscreenChange', updateFullscreenIcon);
  }
  
  /**
   * 전체화면 아이콘 업데이트
   */
  function updateFullscreenIcon() {
    const fullscreenBtn = document.getElementById('fullscreenToggle');
    if (!fullscreenBtn) return;
    
    const isFullscreen = !!(document.fullscreenElement || 
                           document.webkitFullscreenElement || 
                           document.mozFullScreenElement || 
                           document.msFullscreenElement);
    
    if (isFullscreen) {
      fullscreenBtn.innerHTML = getIcon('fullscreenExit');
      fullscreenBtn.title = '전체화면 종료';
    } else {
      fullscreenBtn.innerHTML = getIcon('fullscreen');
      fullscreenBtn.title = '전체화면';
    }
  }
  
  /**
   * iframe UI 컬러 테마 셀렉트 (기본 / 테마01~03)
   */
  function setupColorThemeSelect() {
    const sel = document.getElementById('headerColorThemeSelect');
    if (!sel) {
      return;
    }
    if (sel.dataset.themeSelectBound === '1') {
      return;
    }
    sel.dataset.themeSelectBound = '1';
    sel.addEventListener('change', function() {
      if (window.ThemeManager && typeof window.ThemeManager.setColorTheme === 'function') {
        window.ThemeManager.setColorTheme(sel.value);
      }
    });
    try {
      if (window.ThemeManager && typeof window.ThemeManager.getColorTheme === 'function') {
        const v = window.ThemeManager.getColorTheme();
        if (v) {
          sel.value = v;
        }
      }
    } catch (e) {}
    }

    /**
     * 탭 토글 버튼 상태 업데이트
     */
    function updateTabsToggleButton() {
        const tabsToggleBtn = document.getElementById('tabsToggleBtn');
        if (!tabsToggleBtn) {
            return;
        }

        // localStorage에서 직접 확인하여 정확한 상태 반영
        let isTabsEnabled = false;
        try {
            const te = localStorage.getItem('tabsEnabled');
            if (te !== null) {
                isTabsEnabled = te === 'true';
            } else {
                // localStorage에 값이 없으면 TabManager에서 확인
                isTabsEnabled = typeof window.TabManager !== 'undefined' && window.TabManager.isTabsEnabled ? window.TabManager.isTabsEnabled() : false;
            }
        } catch {
            // localStorage 접근 실패 시 TabManager에서 확인
            isTabsEnabled = typeof window.TabManager !== 'undefined' && window.TabManager.isTabsEnabled ? window.TabManager.isTabsEnabled() : false;
        }

        if (isTabsEnabled) {
            tabsToggleBtn.classList.add('active');
            tabsToggleBtn.title = '탭 기능 끄기';
            tabsToggleBtn.setAttribute('aria-pressed', 'true');
        } else {
            tabsToggleBtn.classList.remove('active');
            tabsToggleBtn.title = '탭 기능 켜기';
            tabsToggleBtn.setAttribute('aria-pressed', 'false');
        }
    }

  /**
   * 사용자 정보 업데이트
   */
  function updateUserInfo(userName, userDepartment) {
    config.userName = userName || config.userName;
    config.userDepartment = userDepartment !== undefined ? userDepartment : config.userDepartment;

    const sidebarNameEl = document.getElementById('sidebarUserName');
    const sidebarDeptEl = document.getElementById('sidebarUserDepartment');
    if (sidebarNameEl) sidebarNameEl.textContent = config.userName;
    if (sidebarDeptEl) sidebarDeptEl.textContent = config.userDepartment;

    if (window.SidebarManager && typeof window.SidebarManager.syncUserProfile === 'function') {
      window.SidebarManager.syncUserProfile();
    }
  }
  
  /**
   * 설정 가져오기
   */
  function getConfig() {
    return { ...config };
  }
  
  // Public API
  return {
    init,
    updateUserInfo,
    getConfig,
    ensureHeaderVisible,
      ensureHeaderContent,
      updateTabsToggleButton
  };
})();

// AppInitializer·이벤트 훅이 window.HeaderManager 를 기대함 (const만 있으면 전역이 비어 init이 영구 대기)
window.HeaderManager = HeaderManager;

// DOM 로드 시 자동 초기화
function initHeader() {
  try {
    const headerEl = document.getElementById('header');
    if (!headerEl) {
      return;
    }
    
    const configStr = headerEl.dataset.headerConfig;
    let userConfig = {};
    
    if (configStr) {
      try {
        userConfig = JSON.parse(configStr);
      } catch (e) {
        console.error('Header config parse error:', e);
      }
    }
    
    HeaderManager.init(userConfig);
    
    // 헤더가 사라지지 않도록 보장하는 이벤트 리스너 등록
    setupHeaderProtection();
  } catch (error) {
    console.error('헤더 초기화 중 오류 발생:', error);
  }
}

/**
 * 헤더가 사라지지 않도록 보장하는 이벤트 리스너 설정
 */
function setupHeaderProtection() {
  // 페이지 이동 시 헤더 유지
  document.addEventListener('routeChangeComplete', function() {
    setTimeout(() => {
      if (window.HeaderManager && window.HeaderManager.ensureHeaderVisible) {
        window.HeaderManager.ensureHeaderVisible();
        window.HeaderManager.ensureHeaderContent();
      } else {
        const headerEl = document.getElementById('header');
        if (headerEl) {
          headerEl.style.visibility = 'visible';
          headerEl.style.opacity = '1';
          headerEl.style.display = 'flex';
        }
      }
    }, 100);
    
    setTimeout(() => {
      if (window.HeaderManager && window.HeaderManager.ensureHeaderVisible) {
        window.HeaderManager.ensureHeaderVisible();
        window.HeaderManager.ensureHeaderContent();
      }
    }, 300);
  });
  
  // 해상도 변경 시 헤더 유지
  let resizeTimeout;
  window.addEventListener('resize', function() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      if (window.HeaderManager && window.HeaderManager.ensureHeaderVisible) {
        window.HeaderManager.ensureHeaderVisible();
        window.HeaderManager.ensureHeaderContent();
      } else {
        const headerEl = document.getElementById('header');
        if (headerEl) {
          headerEl.style.visibility = 'visible';
          headerEl.style.opacity = '1';
          headerEl.style.display = 'flex';
        }
      }
    }, 150);
  });
  
  // 테마 변경 시 헤더 유지 (이미 themeChanged 이벤트에서 처리되지만 추가 보호)
  document.addEventListener('themeChanged', function() {
    setTimeout(() => {
      if (window.HeaderManager && window.HeaderManager.ensureHeaderVisible) {
        window.HeaderManager.ensureHeaderVisible();
        window.HeaderManager.ensureHeaderContent();
      }
    }, 100);
    
    setTimeout(() => {
      if (window.HeaderManager && window.HeaderManager.ensureHeaderVisible) {
        window.HeaderManager.ensureHeaderVisible();
        window.HeaderManager.ensureHeaderContent();
      }
    }, 500);
  });
  
  // MutationObserver로 헤더가 사라지는 것을 감지하고 복구
  const headerEl = document.getElementById('header');
  if (headerEl && typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(function(mutations) {
      let shouldCheck = false;
      
      mutations.forEach(function(mutation) {
        if (mutation.type === 'attributes') {
          const attrName = mutation.attributeName;
          if (attrName === 'style' || attrName === 'class') {
            shouldCheck = true;
          }
        } else if (mutation.type === 'childList') {
          shouldCheck = true;
        }
      });
      
      if (shouldCheck) {
        const currentHeader = document.getElementById('header');
        if (currentHeader) {
          // 헤더가 숨겨졌는지 확인
          const computedStyle = window.getComputedStyle(currentHeader);
          if (computedStyle.display === 'none' || 
              computedStyle.visibility === 'hidden' || 
              computedStyle.opacity === '0' ||
              currentHeader.offsetParent === null) {
            console.warn('[Header] 헤더가 숨겨진 상태 감지, 복구 중...');
            currentHeader.style.visibility = 'visible';
            currentHeader.style.opacity = '1';
            currentHeader.style.display = 'flex';
            // position도 다시 설정
            currentHeader.style.setProperty('position', 'fixed', 'important');
            currentHeader.style.setProperty('top', '0', 'important');
            currentHeader.style.setProperty('left', '0', 'important');
            currentHeader.style.setProperty('right', '0', 'important');
            currentHeader.style.setProperty('z-index', '1030', 'important');
            
            if (window.HeaderManager && window.HeaderManager.ensureHeaderContent) {
              window.HeaderManager.ensureHeaderContent();
            }
          }
        }
      }
    });
    
    observer.observe(headerEl, {
      attributes: true,
      attributeFilter: ['style', 'class'],
      childList: true,
      subtree: true
    });
    
    // 주기적으로 헤더 상태 확인 (추가 보호)
    setInterval(function() {
      const currentHeader = document.getElementById('header');
      if (currentHeader) {
        const computedStyle = window.getComputedStyle(currentHeader);
        const isHidden = computedStyle.display === 'none' || 
                         computedStyle.visibility === 'hidden' || 
                         computedStyle.opacity === '0' ||
                         currentHeader.offsetParent === null;
        
        // 헤더 내용 확인
        const itemsContainer = currentHeader.querySelector('.dx-toolbar-items-container');
        const headerContent = itemsContainer 
          ? itemsContainer.querySelector('.header-content')
          : currentHeader.querySelector('.header-content');
        const headerRightPoll = headerContent && headerContent.querySelector('.header-right');
        const hasContent = headerContent &&
                          headerContent.children.length > 0 &&
                          headerContent.querySelector('.header-left') &&
                          headerRightPoll &&
                          headerRightPoll.children.length > 0;
        
        if (isHidden || !hasContent) {
          if (isHidden) {
            console.warn('[Header] 주기적 확인: 헤더가 숨겨진 상태 감지, 복구 중...');
          }
          if (!hasContent) {
            console.warn('[Header] 주기적 확인: 헤더 내용이 없음, 복구 중...');
          }
          
          if (window.HeaderManager) {
            if (window.HeaderManager.ensureHeaderVisible) {
              window.HeaderManager.ensureHeaderVisible();
            }
            if (window.HeaderManager.ensureHeaderContent) {
              window.HeaderManager.ensureHeaderContent();
            }
          } else {
            // HeaderManager가 없으면 직접 복구
            currentHeader.style.visibility = 'visible';
            currentHeader.style.opacity = '1';
            currentHeader.style.display = 'flex';
            // position도 다시 설정
            currentHeader.style.setProperty('position', 'fixed', 'important');
            currentHeader.style.setProperty('top', '0', 'important');
            currentHeader.style.setProperty('left', '0', 'important');
            currentHeader.style.setProperty('right', '0', 'important');
            currentHeader.style.setProperty('z-index', '1030', 'important');
          }
        }
      }
    }, 2000); // 2초마다 확인
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeader);
} else {
  initHeader();
}
