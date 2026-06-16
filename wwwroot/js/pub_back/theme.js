// 테마 즉시 적용 (CSS 로드 전 깜빡임 방지)
(function applyThemeImmediately() {
  'use strict';
  try {
    // 모바일 감지 함수 (공통 유틸리티 사용)
    const isMobile = () => {
      if (window.Utils && window.Utils.isMobile) {
        return window.Utils.isMobile();
      }
      return window.innerWidth < 768;
    };
    
    // 부모 창에서 테마 가져오기 시도 (iframe 내부인 경우)
    // iframe 내부 페이지는 무조건 부모 창의 테마를 따름
    let savedTheme = 'light';
    try {
      if (window.parent && window.parent !== window) {
        // 부모 창에 ThemeManager가 있으면 그것을 우선 사용
        if (window.parent.ThemeManager) {
        savedTheme = window.parent.ThemeManager.getTheme() || 'light';
        } else {
          // 부모 창의 localStorage에서 테마 가져오기 시도
          try {
            savedTheme = window.parent.localStorage.getItem('theme') || 'light';
          } catch (e) {
            // 부모 창 접근 실패 시 현재 창의 localStorage 사용
            savedTheme = localStorage.getItem('theme') || 'light';
          }
        }
      } else {
        // 부모 창이 없으면 (최상위 창) localStorage에서 읽기
        savedTheme = localStorage.getItem('theme') || 'light';
      }
    } catch(e) {
      // Cross-origin 제한 등으로 부모 접근 실패 시 localStorage 사용
      // 하지만 iframe 내부인 경우 부모 창의 테마를 강제로 따르도록 시도
      try {
        if (window.parent && window.parent !== window) {
          // 부모 창의 document에서 테마 클래스 확인
          const parentHtml = window.parent.document.documentElement;
          if (parentHtml && parentHtml.classList.contains('dark')) {
            savedTheme = 'dark';
          } else {
            savedTheme = 'light';
          }
        } else {
          savedTheme = localStorage.getItem('theme') || 'light';
        }
      } catch (e2) {
        // 모든 시도 실패 시 기본값 사용
      savedTheme = localStorage.getItem('theme') || 'light';
      }
    }
    
    // 모바일에서는 항상 라이트 모드로 고정
    if (isMobile()) {
      savedTheme = 'light';
    }
    
    const html = document.documentElement;
    const isDark = savedTheme === 'dark';
    
    // HTML에 즉시 테마 클래스 적용 (CSS 로드 전)
    if (isDark) {
      html.classList.add('dark');
      html.classList.remove('light');
      html.style.colorScheme = 'dark';
      html.setAttribute('data-theme', 'dark');
    } else {
      html.classList.remove('dark');
      html.classList.add('light');
      html.style.colorScheme = 'light';
      html.setAttribute('data-theme', 'light');
    }
    
    // DevExtreme CSS 링크 즉시 설정 (CSS 로드 전)
    const dxThemeLink = document.getElementById('dx-theme-css');
    if (dxThemeLink) {
      dxThemeLink.href = isDark 
          ? '/css/devextreme/dx.dark.css' 
          : '/css/devextreme/dx.light.css';
    } else {
      // dx-theme-css 링크가 아직 없으면 나중에 생성될 때를 대비하여 MutationObserver 사용
      if (typeof MutationObserver !== 'undefined') {
        const observer = new MutationObserver(function(mutations) {
          const link = document.getElementById('dx-theme-css');
          if (link) {
            link.href = isDark 
                ? '/css/devextreme/dx.dark.compact.css'
                : '/css/devextreme/dx.light.compact.css';
            observer.disconnect();
          }
        });
        
        // head 요소 관찰
        if (document.head) {
          observer.observe(document.head, {
            childList: true,
            subtree: true
          });
        }
        
        // 타임아웃으로 observer 해제 (안전장치)
        setTimeout(function() {
          observer.disconnect();
        }, 1000);
      }
    }
    
    // body 요소에도 즉시 클래스 적용 (body가 이미 존재하는 경우)
    if (document.body) {
      if (isDark) {
        document.body.classList.remove('dx-theme-generic-light', 'dx-swatch-light');
        document.body.classList.add('dx-theme-generic-dark', 'dx-swatch-dark');
      } else {
        document.body.classList.remove('dx-theme-generic-dark', 'dx-swatch-dark');
        document.body.classList.add('dx-theme-generic-light', 'dx-swatch-light');
      }
    } else {
      // body가 아직 없으면 DOMContentLoaded에서 적용
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
          if (document.body) {
            if (isDark) {
              document.body.classList.remove('dx-theme-generic-light', 'dx-swatch-light');
              document.body.classList.add('dx-theme-generic-dark', 'dx-swatch-dark');
            } else {
              document.body.classList.remove('dx-theme-generic-dark', 'dx-swatch-dark');
              document.body.classList.add('dx-theme-generic-light', 'dx-swatch-light');
            }
          }
        }, { once: true });
      }
    }
  } catch(e) {
    // 오류 발생 시 무시 (안전장치)
  }
})();

// <dx-license> 표시 강제 숨김 스크립트
(function hideDxLicense() {
  'use strict';
  
  function doHide() {
    try {
      // 1. <dx-license> 태그 직접 선택하여 숨김
      var dxLicenseTags = document.querySelectorAll('dx-license');
      Array.prototype.forEach.call(dxLicenseTags, function(el) {
        el.style.display = 'none';
        el.style.visibility = 'hidden';
        el.style.opacity = '0';
        el.style.height = '0';
        el.style.width = '0';
        el.style.overflow = 'hidden';
        el.style.position = 'absolute';
        el.style.left = '-9999px';
      });
      
      // 2. dx-license를 포함한 모든 요소 숨김 (태그명, id, class)
      // HTML, HEAD, BODY, IFRAME 요소는 제외 (iframe 단위로 감추고 보이게 처리하므로)
      var allElements = document.querySelectorAll('*:not(html):not(head):not(body):not(iframe)');
      Array.prototype.forEach.call(allElements, function(el) {
        // HTML, HEAD, BODY, IFRAME 요소는 건너뛰기 (추가 보호)
        var tagName = el.tagName ? el.tagName.toLowerCase() : '';
        if (tagName === 'html' || tagName === 'head' || tagName === 'body' || tagName === 'iframe') {
          return;
        }
        
        var id = el.id ? el.id.toLowerCase() : '';
        var className = el.className ? (typeof el.className === 'string' ? el.className.toLowerCase() : '') : '';
        var innerText = el.innerText ? el.innerText.toLowerCase() : '';
        
        // dx-license 태그명, id, class 체크
        if (
          tagName === 'dx-license' ||
          tagName.includes('dx-license') ||
          id.includes('dx-license') ||
          id.includes('dx-lic') ||
          className.includes('dx-license') ||
          className.includes('dx-lic') ||
          (innerText.includes('devextreme') && innerText.includes('license'))
        ) {
          el.style.display = 'none';
          el.style.visibility = 'hidden';
          el.style.opacity = '0';
          el.style.height = '0';
          el.style.width = '0';
          el.style.overflow = 'hidden';
          el.style.position = 'absolute';
          el.style.left = '-9999px';
        }
      });
      
      // 3. 속성 선택자로 추가 검색
      // HTML, HEAD, BODY, IFRAME 요소는 제외 (iframe 단위로 감추고 보이게 처리하므로)
      var attributeSelectors = [
        '[class*="dx-lic"]:not(html):not(head):not(body):not(iframe)',
        '[id*="dx-lic"]:not(html):not(head):not(body):not(iframe)',
        '[class*="devextreme"]:not(html):not(head):not(body):not(iframe)',
        '[id*="devextreme"]:not(html):not(head):not(body):not(iframe)',
        '[data-dx-license]:not(html):not(head):not(body):not(iframe)',
        '[data-dx-lic]:not(html):not(head):not(body):not(iframe)'
      ];
      
      attributeSelectors.forEach(function(selector) {
        try {
          var elements = document.querySelectorAll(selector);
          Array.prototype.forEach.call(elements, function(el) {
            // HTML, HEAD, BODY, IFRAME 요소는 건너뛰기 (추가 보호)
            var tagName = el.tagName ? el.tagName.toLowerCase() : '';
            if (tagName === 'html' || tagName === 'head' || tagName === 'body' || tagName === 'iframe') {
              return;
            }
            
            el.style.display = 'none';
            el.style.visibility = 'hidden';
            el.style.opacity = '0';
            el.style.height = '0';
            el.style.width = '0';
            el.style.overflow = 'hidden';
            el.style.position = 'absolute';
            el.style.left = '-9999px';
          });
        } catch(e) {
          // 선택자 오류 무시
        }
      });
      
      // 4. footer 등에 들어간 license 문구도 제거
      var footers = document.querySelectorAll('footer, .footer, [role="contentinfo"]');
      Array.prototype.forEach.call(footers, function(f) {
        var text = f.innerText ? f.innerText.toLowerCase() : '';
        if (text.includes('devextreme') && text.includes('license')) {
          f.style.display = 'none';
          f.style.visibility = 'hidden';
        }
      });
      
    } catch(e) {
      // 오류 무시
    }
  }
  
  // CSS로도 강제 숨김 (가장 강력한 방법)
  function injectCSS() {
    try {
      var style = document.createElement('style');
      style.id = 'dx-license-hide-style';
      style.textContent = [
        'dx-license,',
        '[class*="dx-lic"],',
        '[id*="dx-lic"],',
        '[class*="devextreme"][class*="license"],',
        '[id*="devextreme"][id*="license"] {',
        '  display: none !important;',
        '  visibility: hidden !important;',
        '  opacity: 0 !important;',
        '  height: 0 !important;',
        '  width: 0 !important;',
        '  overflow: hidden !important;',
        '  position: absolute !important;',
        '  left: -9999px !important;',
        '  pointer-events: none !important;',
        '}'
      ].join('\n');
      
      if (!document.getElementById('dx-license-hide-style')) {
        (document.head || document.documentElement).appendChild(style);
      }
    } catch(e) {
      // 오류 무시
    }
  }
  
  // 즉시 실행
  injectCSS();
  doHide();
  
  // DOM 변경 감지 (MutationObserver)
  if (typeof MutationObserver !== 'undefined') {
    var observer = new MutationObserver(function(mutations) {
      doHide();
    });
    
    var targetNode = document.documentElement || document.body;
    if (targetNode) {
      observer.observe(targetNode, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'id', 'style']
      });
    }
  }
  
  // DOM 로드 이벤트
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      injectCSS();
      doHide();
    });
  } else {
    setTimeout(function() {
      injectCSS();
      doHide();
    }, 10);
  }
  
  // 지연 로드되는 요소에 대비하여 반복 실행
  for (var i = 1; i <= 20; i++) {
    setTimeout(function() {
      doHide();
    }, 50 * i);
  }
  
  // 페이지 로드 완료 후에도 실행
  window.addEventListener('load', function() {
    setTimeout(doHide, 100);
    setTimeout(doHide, 500);
    setTimeout(doHide, 1000);
  });
})();



// DevExtreme 테마 적용 및 변경 관리
const ThemeManager = (function() {
  'use strict';

  const DEFAULT_THEME = 'light';
  const DX_LIGHT_CSS = '/css/devextreme/dx.light.css';
  const DX_DARK_CSS = '/css/devextreme/dx.dark.css';

  let currentTheme = DEFAULT_THEME;

  /** 헤더 UI 테마(기본/테마01~03) — 쉘 + iframe에 동일하게 css/themeXX.css 주입 */
  const COLOR_THEME_STORAGE_KEY = 'colorThemeVariant';
  const VALID_COLOR_THEMES = ['default', 'theme01', 'theme02', 'theme03'];
  const IFRAME_COLOR_THEME_LINK_ID = 'iframe-color-theme-override';
  const SHELL_COLOR_THEME_LINK_ID = 'shell-color-theme-override';
  const DATA_COLOR_THEME_ATTR = 'data-color-theme';
  const COLOR_THEME_CSS = {
      theme01: '/css/pub/theme01.css',
      theme02: '/css/pub/theme02.css',
      theme03: '/css/pub/theme03.css'
  };
  let currentColorTheme = 'default';

  /**
   * color theme(01/02/03) 링크는 custom.css 이후, 가능하면 head 안에서 가장 뒤에 둬서
   * 베이스(특히 custom.css 및 그 이후 링크)를 확실히 덮어쓴다.
   * (이미 head에 있어도 appendChild는 노드를 맨 끝으로 옮긴다.)
   */
  function placeColorThemeStylesheetAtEndOfHead(doc, link) {
    if (!doc || !doc.head || !link) {
      return;
    }
    doc.head.appendChild(link);
  }

  function loadSavedColorTheme() {
    try {
      const ct = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
      if (ct && VALID_COLOR_THEMES.indexOf(ct) !== -1) {
        currentColorTheme = ct;
      }
    } catch (e) {}
  }

  function getColorTheme() {
    return currentColorTheme;
  }

  function setColorTheme(variant) {
    if (VALID_COLOR_THEMES.indexOf(variant) === -1) return;
    currentColorTheme = variant;
    try {
      localStorage.setItem(COLOR_THEME_STORAGE_KEY, variant);
    } catch (e) {}
    applyColorThemeToAllIframes();
    applyShellColorTheme();
    try {
      document.dispatchEvent(new CustomEvent('colorThemeChanged', { detail: { variant: variant } }));
    } catch (e) {}
  }

  /**
   * 쉘(index) — 테마 01/02/03: iframe과 동일한 override 링크 + html[data-color-theme]로 구분
   * (드로어·메인 콘텐츠 모두 쉘/iframe이 각각 document를 가짐)
   */
  function applyShellColorTheme() {
    if (window.parent !== window) {
      return;
    }
    const html = document.documentElement;
    let link = document.getElementById(SHELL_COLOR_THEME_LINK_ID);
    if (currentColorTheme === 'default') {
      if (link && link.parentNode) {
        link.parentNode.removeChild(link);
      }
      html.removeAttribute(DATA_COLOR_THEME_ATTR);
      return;
    }
    const href = COLOR_THEME_CSS[currentColorTheme];
    if (!href) {
      if (link && link.parentNode) {
        link.parentNode.removeChild(link);
      }
      html.removeAttribute(DATA_COLOR_THEME_ATTR);
      return;
    }
    html.setAttribute(DATA_COLOR_THEME_ATTR, currentColorTheme);
    if (!link) {
      link = document.createElement('link');
      link.id = SHELL_COLOR_THEME_LINK_ID;
      link.rel = 'stylesheet';
    }
    link.href = href + '?v=' + Date.now();
    placeColorThemeStylesheetAtEndOfHead(document, link);
  }

  function applyColorThemeDataAttrToRoot(doc) {
    if (!doc || !doc.documentElement) return;
    const html = doc.documentElement;
    if (currentColorTheme === 'default' || !COLOR_THEME_CSS[currentColorTheme]) {
      html.removeAttribute(DATA_COLOR_THEME_ATTR);
    } else {
      html.setAttribute(DATA_COLOR_THEME_ATTR, currentColorTheme);
    }
  }

  function applyIframeColorThemeToDocument(iframeDoc) {
    if (!iframeDoc || !iframeDoc.head) return;
    let link = iframeDoc.getElementById(IFRAME_COLOR_THEME_LINK_ID);
    const variant = currentColorTheme;
    if (variant === 'default') {
      if (link && link.parentNode) {
        link.parentNode.removeChild(link);
      }
      applyColorThemeDataAttrToRoot(iframeDoc);
      return;
    }
    const href = COLOR_THEME_CSS[variant];
    if (!href) {
      if (link && link.parentNode) link.parentNode.removeChild(link);
      applyColorThemeDataAttrToRoot(iframeDoc);
      return;
    }
    applyColorThemeDataAttrToRoot(iframeDoc);
    if (!link) {
      link = iframeDoc.createElement('link');
      link.id = IFRAME_COLOR_THEME_LINK_ID;
      link.rel = 'stylesheet';
    }
    link.href = href + '?v=' + Date.now();
    placeColorThemeStylesheetAtEndOfHead(iframeDoc, link);
  }

  function applyColorThemeToIframe(iframe) {
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !doc.head) {
        iframe.addEventListener('load', function onColorThemeLoad() {
          try {
            const d = iframe.contentDocument || iframe.contentWindow?.document;
            if (d) applyIframeColorThemeToDocument(d);
          } catch (err) {}
          iframe.removeEventListener('load', onColorThemeLoad);
        }, { once: true });
        return;
      }
      applyIframeColorThemeToDocument(doc);
    } catch (e) {}
  }

  function applyColorThemeToAllIframes() {
    try {
      const mainIframe = document.getElementById('main-content-iframe');
      if (mainIframe) applyColorThemeToIframe(mainIframe);
      if (window.TabManager && window.TabManager.isTabsEnabled && window.TabManager.isTabsEnabled()) {
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
          mainContent.querySelectorAll('iframe[id^="tab-"]').forEach(function(tabIframe) {
            if (tabIframe && tabIframe.id !== 'main-content-iframe') {
              try {
                applyColorThemeToIframe(tabIframe);
              } catch (e) {}
            }
          });
        }
      }
    } catch (e) {}
  }

  // 모바일 해상도인지 확인 (공통 유틸리티 사용)
  function isMobile() {
    if (window.Utils && window.Utils.isMobile) {
      return window.Utils.isMobile();
    }
    return window.innerWidth < 768;
  }

  function loadDevExtremeCSS(theme) {
    let existingLink = document.getElementById('dx-theme-css');
    if (!existingLink) {
      existingLink = document.querySelector('link[href*="dx.light.css"], link[href*="dx.dark.css"]');
    }

    let cssUrl = theme === 'dark' ? DX_DARK_CSS : DX_LIGHT_CSS;
    
    if (existingLink) {
      // 기존 링크가 있고 같은 테마면 재로드 불필요
      const currentHref = existingLink.href;
      if (currentHref.includes(cssUrl)) {
        // 이미 같은 테마가 로드된 경우 즉시 업데이트
        setTimeout(function() {
          updateDevExtremeTheme();
        }, 50);
        return;
      }
      
      // 기존 이벤트 리스너 제거
      existingLink.onload = null;
      existingLink.onerror = null;
      
      // CSS 로드 완료 핸들러
      const handleLoad = function() {
        setTimeout(function() {
          updateDevExtremeTheme();
        }, 100);
      };
      
      existingLink.onload = handleLoad;
      existingLink.onerror = handleLoad; // 에러 발생 시에도 계속 진행
      
      // href 변경 (캐시 방지를 위해 타임스탬프 추가)
      existingLink.href = cssUrl + '?v=' + Date.now();
      
      // 이미 로드된 경우 (sheet 속성이 있으면 이미 로드됨)
      if (existingLink.sheet || existingLink.styleSheet) {
        handleLoad();
      }
    } else {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = cssUrl;
      link.id = 'dx-theme-css';
      
      const handleLoad = function() {
        setTimeout(function() {
          updateDevExtremeTheme();
        }, 100);
      };
      
      link.onload = handleLoad;
      link.onerror = handleLoad; // 에러 발생 시에도 계속 진행
      
      document.head.appendChild(link);
    }
  }

  function setTheme(theme) {
    if (!theme) return;
    
    // 모바일에서는 항상 라이트 모드로 고정
    if (isMobile()) {
      theme = 'light';
    }
    
    currentTheme = theme;

    const htmlElement = document.documentElement;
    const bodyElement = document.body;

    try {
      localStorage.setItem('theme', theme);
    } catch (e) {}

    if (theme === 'system') {
      applySystemTheme();
      return;
    }

    if (theme === 'dark') {
      htmlElement.classList.add('dark');
      htmlElement.classList.remove('light');
      htmlElement.style.colorScheme = 'dark';
      htmlElement.setAttribute('data-theme', 'dark');
      if (bodyElement) {
        bodyElement.classList.remove('dx-theme-generic-light', 'dx-swatch-light');
        bodyElement.classList.add('dx-theme-generic-dark', 'dx-swatch-dark');
      }
      loadDevExtremeCSS('dark');
    } else {
      htmlElement.classList.remove('dark');
      htmlElement.classList.add('light');
      htmlElement.style.colorScheme = 'light';
      htmlElement.setAttribute('data-theme', 'light');
      if (bodyElement) {
        bodyElement.classList.remove('dx-theme-generic-dark', 'dx-swatch-dark');
        bodyElement.classList.add('dx-theme-generic-light', 'dx-swatch-light');
      }
      loadDevExtremeCSS('light');
    }

    void htmlElement.offsetHeight;

    setTimeout(function() {
      document.dispatchEvent(new CustomEvent('themeChanged', {
        detail: { theme: currentTheme }
      }));
      updateDevExtremeTheme();
      
      // iframe 내부에도 테마 적용
      applyThemeToIframes(theme);
      
      // 사이드바 메뉴는 themeChanged 이벤트 리스너에서 처리하므로 여기서는 호출하지 않음
      // (중복 호출 방지 및 초기화 문제 해결)
    }, 150);
  }
  
  // iframe 내부에 테마 적용
  function applyThemeToIframes(theme) {
    try {
      // 1. 기본 iframe (main-content-iframe)에 테마 적용
      const iframe = document.getElementById('main-content-iframe');
      if (iframe) {
      // iframe이 로드되었는지 확인
      if (!iframe.contentWindow || !iframe.contentDocument) {
        // iframe이 아직 로드되지 않았으면 로드 이벤트에서 처리
        iframe.addEventListener('load', function onIframeLoad() {
          applyThemeToIframeContent(iframe, theme);
          iframe.removeEventListener('load', onIframeLoad);
        }, { once: true });
        } else {
          // 즉시 적용
          applyThemeToIframeContent(iframe, theme);
        }
      }
      
      // 2. 탭 기능이 활성화되어 있으면 모든 탭별 iframe에도 테마 적용
      if (window.TabManager && window.TabManager.isTabsEnabled && window.TabManager.isTabsEnabled()) {
        // TabManager의 tabIframes Map을 통해 모든 탭 iframe에 테마 적용
        if (window.TabManager.getTabIframe) {
          // TabManager가 tabIframes를 직접 노출하지 않으므로, DOM에서 모든 탭 iframe 찾기
          const mainContent = document.getElementById('main-content');
          if (mainContent) {
            const tabIframes = mainContent.querySelectorAll('iframe[id^="tab-"]');
            tabIframes.forEach(function(tabIframe) {
              if (tabIframe && tabIframe.id !== 'main-content-iframe') {
                try {
                  // iframe이 로드되었는지 확인
                  if (!tabIframe.contentWindow || !tabIframe.contentDocument) {
                    // iframe이 아직 로드되지 않았으면 로드 이벤트에서 처리
                    tabIframe.addEventListener('load', function onTabIframeLoad() {
                      applyThemeToIframeContent(tabIframe, theme);
                      tabIframe.removeEventListener('load', onTabIframeLoad);
                    }, { once: true });
                  } else {
      // 즉시 적용
                    applyThemeToIframeContent(tabIframe, theme);
                  }
                } catch (e) {
                  // Cross-origin 제한 등으로 접근 불가능한 경우 무시
                }
              }
            });
          }
        }
      }
    } catch (e) {
      // 오류 무시
    }
  }
  
  // iframe 내부 콘텐츠에 테마 적용
  function applyThemeToIframeContent(iframe, theme) {
    try {
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc) return;
      
      const iframeHtml = iframeDoc.documentElement;
      const iframeBody = iframeDoc.body;
      
      if (!iframeHtml) return;
      
      // 테마 클래스 적용
      if (theme === 'dark') {
        iframeHtml.classList.add('dark');
        iframeHtml.classList.remove('light');
        iframeHtml.style.colorScheme = 'dark';
        iframeHtml.setAttribute('data-theme', 'dark');
        if (iframeBody) {
          iframeBody.classList.remove('dx-theme-generic-light', 'dx-swatch-light');
          iframeBody.classList.add('dx-theme-generic-dark', 'dx-swatch-dark');
        }
      } else {
        iframeHtml.classList.remove('dark');
        iframeHtml.classList.add('light');
        iframeHtml.style.colorScheme = 'light';
        iframeHtml.setAttribute('data-theme', 'light');
        if (iframeBody) {
          iframeBody.classList.remove('dx-theme-generic-dark', 'dx-swatch-dark');
          iframeBody.classList.add('dx-theme-generic-light', 'dx-swatch-light');
        }
      }
      
      // DevExtreme CSS 링크 업데이트
      const dxThemeLink = iframeDoc.getElementById('dx-theme-css');
      if (dxThemeLink) {
        const cssUrl = theme === 'dark' 
          ? '/css/devextreme/dx.dark.css' 
          : '/css/devextreme/dx.light.css';
        dxThemeLink.href = cssUrl + '?v=' + Date.now();
      }
      
      // iframe 내부의 localStorage에도 테마 저장 (iframe 내부 페이지가 localStorage를 읽을 경우 대비)
      try {
        if (iframe.contentWindow && iframe.contentWindow.localStorage) {
          iframe.contentWindow.localStorage.setItem('theme', theme);
        }
      } catch (e) {
        // Cross-origin 제한으로 접근 불가능한 경우 무시
      }
      
      // iframe 내부에서도 themeChanged 이벤트 발행
      if (iframeDoc.dispatchEvent) {
        iframeDoc.dispatchEvent(new CustomEvent('themeChanged', {
          detail: { theme: theme }
        }));
      }
      
      // iframe 내부의 ThemeManager가 있으면 그것도 강제로 업데이트
      if (iframe.contentWindow && iframe.contentWindow.ThemeManager) {
        try {
          iframe.contentWindow.ThemeManager.setTheme(theme);
        } catch (e) {
          // 무시
        }
      }

      applyIframeColorThemeToDocument(iframeDoc);
    } catch (e) {
      // Cross-origin 제한으로 접근 불가능한 경우 무시
    }
  }

  function applySystemTheme() {
    // 모바일에서는 항상 라이트 모드로 고정
    if (isMobile()) {
      setTheme('light');
      return;
    }
    
    const htmlElement = document.documentElement;
    const bodyElement = document.body;
    const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (isDark) {
      htmlElement.classList.add('dark');
      htmlElement.classList.remove('light');
      htmlElement.style.colorScheme = 'dark';
      htmlElement.setAttribute('data-theme', 'system');
      if (bodyElement) {
        bodyElement.classList.remove('dx-theme-generic-light', 'dx-swatch-light');
        bodyElement.classList.add('dx-theme-generic-dark', 'dx-swatch-dark');
      }
      loadDevExtremeCSS('dark');
    } else {
      htmlElement.classList.remove('dark');
      htmlElement.classList.add('light');
      htmlElement.style.colorScheme = 'light';
      htmlElement.setAttribute('data-theme', 'system');
      if (bodyElement) {
        bodyElement.classList.remove('dx-theme-generic-dark', 'dx-swatch-dark');
        bodyElement.classList.add('dx-theme-generic-light', 'dx-swatch-light');
      }
      loadDevExtremeCSS('light');
    }

    setTimeout(function() {
      document.dispatchEvent(new CustomEvent('themeChanged', {
        detail: { theme: currentTheme }
      }));
      updateDevExtremeTheme();
      
      // iframe 내부에도 테마 적용
      const appliedTheme = isDark ? 'dark' : 'light';
      applyThemeToIframes(appliedTheme);
      
      // 사이드바 메뉴는 themeChanged 이벤트 리스너에서 처리하므로 여기서는 호출하지 않음
      // (중복 호출 방지 및 초기화 문제 해결)
    }, 100);
  }

  function updateHeaderTheme() {
    try {
      const header = document.getElementById('header');
      if (!header) return;

      const isDark = document.documentElement.classList.contains('dark');
      
      if (isDark) {
        // 다크 모드
        header.style.setProperty('background-color', '#111827', 'important');
        header.style.setProperty('border-bottom-color', '#374151', 'important');
        header.style.setProperty('color', '#f9fafb', 'important');
      } else {
        // 라이트 모드
        header.style.setProperty('background-color', '#fff', 'important');
        header.style.setProperty('border-bottom-color', '#e5e7eb', 'important');
        header.style.setProperty('color', '#111827', 'important');
      }

      // 헤더 내부 요소도 업데이트
      const headerContent = header.querySelector('.header-content');
      if (headerContent) {
        if (isDark) {
          headerContent.style.setProperty('color', '#f9fafb', 'important');
        } else {
          headerContent.style.setProperty('color', '#111827', 'important');
        }
      }
    } catch (e) {
    }
  }

  function updateDevExtremeTheme() {
    try {
      if (window.customGridInstance) {
        try {
          window.customGridInstance.repaint();
        } catch (e) {}
      }
      if (window.$ && window.$.fn.dxDataGrid) {
        window.$('.dx-datagrid').each(function() {
          try {
            const $element = $(this);
            if ($element.hasClass('dx-datagrid')) {
              const instance = $element.dxDataGrid('instance');
              if (instance) {
                instance.repaint();
              }
            }
          } catch (e) {}
        });
      }
      // DevExtreme Drawer는 CSS 변경만으로도 자동으로 테마를 업데이트하므로
      // repaint() 호출을 제거하여 메뉴가 사라지는 문제를 방지
      // if (window.$ && window.$.fn.dxDrawer) {
      //   window.$('.dx-drawer').each(function() {
      //     try {
      //       const instance = window.$(this).dxDrawer('instance');
      //       if (instance) {
      //         instance.repaint();
      //       }
      //     } catch (e) {}
      //   });
      // }
      if (window.$ && window.$.fn.dxToolbar) {
        window.$('.dx-toolbar').each(function() {
          try {
            const instance = window.$(this).dxToolbar('instance');
            if (instance) {
              instance.repaint();
            }
          } catch (e) {}
        });
      }
      if (window.$ && window.$.fn.dxMenu) {
        window.$('.dx-menu').each(function() {
          try {
            const instance = window.$(this).dxMenu('instance');
            if (instance) {
              instance.repaint();
            }
          } catch (e) {}
        });
      }

      // Hide dx-license elements by setting display:none !important
      const dxLicenses = document.querySelectorAll('[class*="dx-license"]');
      dxLicenses.forEach(function(lic) {
        lic.style.setProperty('display', 'none', 'important');
      });

      // 헤더 테마 업데이트
      updateHeaderTheme();

    } catch (e) {}
  }

  function init() {
    loadSavedColorTheme();

    // iframe 내부 페이지인지 확인 (부모 창이 있고 iframe 내부인 경우)
    const isInIframe = window.parent && window.parent !== window;

    if (isInIframe) {
      // iframe 내부 페이지: 부모 창의 테마를 무조건 따름
      let parentTheme = null;
      
      try {
        // 1. 부모 창의 ThemeManager에서 테마 가져오기 (가장 확실한 방법)
        if (window.parent.ThemeManager) {
          parentTheme = window.parent.ThemeManager.getTheme();
        }
        
        // 2. 부모 창의 localStorage에서 테마 가져오기 시도
        if (!parentTheme) {
          try {
            parentTheme = window.parent.localStorage.getItem('theme');
          } catch (e) {
            // Cross-origin 제한으로 접근 불가능
          }
        }
        
        // 3. 부모 창의 document에서 테마 클래스 확인
        if (!parentTheme) {
          try {
            const parentHtml = window.parent.document.documentElement;
            if (parentHtml) {
              if (parentHtml.classList.contains('dark')) {
                parentTheme = 'dark';
              } else if (parentHtml.classList.contains('light')) {
                parentTheme = 'light';
              } else if (parentHtml.getAttribute('data-theme')) {
                parentTheme = parentHtml.getAttribute('data-theme');
              }
            }
          } catch (e) {
            // Cross-origin 제한으로 접근 불가능
          }
        }
        
        // 부모 창의 테마를 찾았으면 적용
        if (parentTheme) {
          setTheme(parentTheme);
          
          // 부모 창의 themeChanged 이벤트도 감지하여 실시간 동기화
          try {
          window.parent.addEventListener('themeChanged', function(e) {
            const newTheme = e.detail ? e.detail.theme : null;
            if (newTheme) {
              setTheme(newTheme);
            }
          });
          } catch (e) {
            // Cross-origin 제한으로 이벤트 리스너 등록 실패 시 무시
          }
          
          // 주기적으로 부모 창의 테마를 확인하여 동기화 (이벤트 리스너가 실패한 경우 대비)
          setInterval(function() {
            try {
              if (window.parent.ThemeManager) {
                const latestTheme = window.parent.ThemeManager.getTheme();
                if (latestTheme && latestTheme !== currentTheme) {
                  setTheme(latestTheme);
                }
              }
            } catch (e) {
              // 무시
            }
          }, 1000);
        } else {
          // 부모 창의 테마를 찾지 못한 경우 localStorage에서 읽기
          const savedTheme = localStorage.getItem('theme') || DEFAULT_THEME;
          setTheme(savedTheme);
        }
      } catch (e) {
        // CORS 제한으로 접근 불가능한 경우 localStorage에서 읽기
        const savedTheme = localStorage.getItem('theme') || DEFAULT_THEME;
        setTheme(savedTheme);
      }
    } else {
      // 부모 창: localStorage에서 테마 읽기
      // 모바일에서는 항상 라이트 모드로 고정
      let savedTheme = localStorage.getItem('theme') || DEFAULT_THEME;
      if (isMobile()) {
        savedTheme = 'light';
      }
      setTheme(savedTheme);
    }
    
    // 모바일에서 리사이즈 시 라이트 모드 유지
    window.addEventListener('resize', function() {
      if (isMobile()) {
        setTheme('light');
      }
    });

    // 시스템 테마 변경 감지 (모바일에서는 무시)
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        // 모바일에서는 시스템 테마 변경 무시 (항상 라이트 모드)
        if (isMobile()) {
          setTheme('light');
          return;
        }
        if (currentTheme === 'system') {
          applySystemTheme();
        }
      });
    }
    
    // 부모 창인 경우: iframe 로드 이벤트 리스너 등록
    if (!isInIframe) {
      applyShellColorTheme();
      const iframe = document.getElementById('main-content-iframe');
      if (iframe) {
        iframe.addEventListener('load', function() {
          const currentTheme = getTheme();
          if (currentTheme) {
            setTimeout(() => {
              applyThemeToIframes(currentTheme);
            }, 100);
          }
        });
      }
      setTimeout(function() {
        applyColorThemeToAllIframes();
      }, 300);
    }
  }

  function getTheme() {
    return currentTheme;
  }

  function isDarkMode() {
    return document.documentElement.classList.contains('dark');
  }

  function toggleTheme() {
    // 모바일에서는 테마 변경 불가 (항상 라이트 모드)
    if (isMobile()) {
      return;
    }
    
    if (currentTheme === 'dark') {
      setTheme('light');
    } else if (currentTheme === 'light') {
      setTheme('dark');
    } else {
      if (isDarkMode()) {
        setTheme('light');
      } else {
        setTheme('dark');
      }
    }
  }

  return {
    init,
    setTheme,
    getTheme,
    getColorTheme,
    setColorTheme,
    isDarkMode,
    toggleTheme,
    applyThemeToIframeContent,
    applyThemeToIframes,
    applyColorThemeToAllIframes
  };
})();

// 전역으로 노출
window.ThemeManager = ThemeManager;

document.addEventListener('DOMContentLoaded', function() {
  ThemeManager.init();
});

