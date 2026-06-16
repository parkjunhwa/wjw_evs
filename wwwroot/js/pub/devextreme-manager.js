/**
 * DevExtreme 컴포넌트 전역 관리자
 * 
 * 멀티페이지와 싱글페이지 모드 모두에서 동일하게 작동하는
 * 전역 DevExtreme 컴포넌트 초기화 시스템
 * 
 * 사용법:
 * 1. HTML에 데이터 속성으로 컴포넌트 정의
 *    <div id="myTextBox" data-dx-component="textbox" data-dx-options='{"placeholder": "입력하세요"}'></div>
 * 
 * 2. 자동 초기화 (페이지 로드 시 자동 실행)
 *    DevExtremeManager.initialize();
 * 
 * 3. SPA 환경에서 페이지 전환 시
 *    DevExtremeManager.initialize(); // 자동 호출됨
 */

const DevExtremeManager = (function () {
    'use strict';

    // 초기화 완료된 컴포넌트 추적 (중복 초기화 방지)
    const initializedComponents = new WeakSet();

    // 초기화 플래그
    let isInitialized = false;
    let isInitializing = false;

    // 한국어 로케일 설정 여부
    let localeConfigured = false;

    /**
     * DevExtreme 한국어 로케일 설정
     */
    function configureKoreanLocale() {
        if (localeConfigured) return;

        if (typeof DevExpress !== 'undefined' && DevExpress.localization) {
            try {
                // 로케일 설정
                DevExpress.localization.locale('ko');

                // 메시지 커스터마이징 (getMessages가 존재하는 경우에만)
                if (typeof DevExpress.localization.getMessages === 'function') {
                    try {
                        const messages = DevExpress.localization.getMessages('ko');
                        if (messages) {
                            messages['dxCalendar-todayButtonText'] = '오늘';
                            messages['dxCalendar-clearButtonText'] = '지우기';
                            messages['dxCalendar-applyButtonText'] = '적용';
                            messages['dxCalendar-cancelButtonText'] = '취소';
                            messages['dxDateBox-simulatedDataPickerTitleDate'] = '날짜 선택';
                            messages['dxDateBox-simulatedDataPickerTitleDateTime'] = '날짜 및 시간 선택';
                            messages['dxDateBox-simulatedDataPickerTitleTime'] = '시간 선택';
                        }
                    } catch (msgError) {
                        // getMessages가 실패해도 로케일 설정은 완료된 것으로 간주
                        console.warn('[DevExtremeManager] 메시지 커스터마이징 실패 (무시됨):', msgError);
                    }
                }
                localeConfigured = true;
                console.log('[DevExtremeManager] 한국어 로케일 설정 완료');
            } catch (e) {
                console.warn('[DevExtremeManager] 한국어 로케일 설정 오류:', e);
            }
        }
    }

    /**
     * 라이브러리 로드 확인
     */
    function waitForLibraries(callback, maxRetries = 100) {
        let retries = 0;

        function check() {
            if (typeof DevExpress !== 'undefined' && typeof $ !== 'undefined') {
                configureKoreanLocale();
                callback();
            } else if (retries < maxRetries) {
                retries++;
                setTimeout(check, 100);
            } else {
                console.error('[DevExtremeManager] DevExtreme 또는 jQuery가 로드되지 않았습니다.');
                // 에러가 발생해도 callback을 호출하여 무한 대기 방지
                if (callback) {
                    try {
                        callback();
                    } catch (e) {
                        console.error('[DevExtremeManager] callback 실행 오류:', e);
                    }
                }
            }
        }
        check();
    }

    /**
     * 데이터 속성에서 옵션 파싱
     */
    function parseOptions(element) {
        const optionsAttr = element.getAttribute('data-dx-options');
        if (!optionsAttr) return {};

        try {
            return JSON.parse(optionsAttr);
        } catch (e) {
            console.warn(`[DevExtremeManager] 옵션 파싱 오류 (${element.id}):`, e);
            return {};
        }
    }

    /**
     * 개별 컴포넌트 초기화
     */
    function initComponent(element) {
        if (!element || !element.id) return null;

        // 이미 초기화된 컴포넌트는 건너뛰기
        if (initializedComponents.has(element)) {
            try {
                const instance = $(`#${element.id}`).dxComponent('instance');
                if (instance) {
                    return instance; // 이미 초기화됨
                }
            } catch (e) {
                // 인스턴스가 없으면 계속 진행
            }
        }

        const componentType = element.getAttribute('data-dx-component');
        if (!componentType) return null;

        const options = parseOptions(element);
        const id = `#${element.id}`;
        const $element = $(id);

        try {
            let instance = null;

            // FileUploader는 특별 처리: dispose 후 완전히 정리
            if (componentType.toLowerCase() === 'fileuploader') {
                // 기존 인스턴스가 있으면 완전히 제거
                try {
                    const existingInstance = $element.dxFileUploader('instance');
                    if (existingInstance) {
                        $element.dxFileUploader('dispose');
                    }
                } catch (e) {
                    // dispose 실패 시 무시
                }

                // 요소 내용 완전히 비우기 (FileUploader는 복잡한 DOM 구조를 생성)
                $element.empty();

                // 약간의 지연 후 초기화 (DOM 정리 완료 대기)
                setTimeout(() => {
                    try {
                        instance = $element.dxFileUploader(options);
                        if (instance) {
                            initializedComponents.add(element);
                            element.setAttribute('data-dx-initialized', 'true');
                            console.log(`[DevExtremeManager] 초기화 완료: ${componentType} - ${element.id}`);
                        }
                    } catch (error) {
                        console.error(`[DevExtremeManager] FileUploader 초기화 오류 (${element.id}):`, error);
                    }
                }, 50);

                return null; // 비동기 초기화이므로 null 반환
            }

            switch (componentType.toLowerCase()) {
                case 'textbox':
                    instance = $element.dxTextBox(options);
                    break;
                case 'numberbox':
                    instance = $element.dxNumberBox(options);
                    break;
                case 'datebox':
                    instance = $element.dxDateBox(options);
                    break;
                case 'daterangebox':
                    instance = $element.dxDateRangeBox(options);
                    break;
                case 'selectbox':
                    instance = $element.dxSelectBox(options);
                    break;
                case 'tagbox':
                    instance = $element.dxTagBox(options);
                    break;
                case 'checkbox':
                    instance = $element.dxCheckBox(options);
                    break;
                case 'switch':
                    instance = $element.dxSwitch(options);
                    break;
                case 'radiogroup':
                    instance = $element.dxRadioGroup(options);
                    break;
                case 'textarea':
                    instance = $element.dxTextArea(options);
                    break;
                case 'lookup':
                    instance = $element.dxLookup(options);
                    break;
                case 'autocomplete':
                    instance = $element.dxAutocomplete(options);
                    break;
                case 'colorbox':
                    instance = $element.dxColorBox(options);
                    break;
                case 'slider':
                    instance = $element.dxSlider(options);
                    break;
                case 'rangeslider':
                    instance = $element.dxRangeSlider(options);
                    break;
                case 'form':
                    instance = $element.dxForm(options);
                    break;
                default:
                    console.warn(`[DevExtremeManager] 알 수 없는 컴포넌트 타입: ${componentType}`);
                    return null;
            }

            if (instance) {
                initializedComponents.add(element);
                element.setAttribute('data-dx-initialized', 'true');
                console.log(`[DevExtremeManager] 초기화 완료: ${componentType} - ${element.id}`);
            }

            return instance;
        } catch (error) {
            console.error(`[DevExtremeManager] 초기화 오류 (${element.id}):`, error);
            return null;
        }
    }

    /**
     * 모든 DevExtreme 컴포넌트 초기화
     * @param {HTMLElement|string} scope - 초기화할 범위 (기본값: document.body)
     */
    function initialize(scope = document.body) {
        // 중복 초기화 방지
        if (isInitializing) {
            return Promise.resolve();
        }

        isInitializing = true;

        return new Promise((resolve) => {
            waitForLibraries(() => {
                try {
                    const targetScope = typeof scope === 'string' ? document.querySelector(scope) : scope;
                    if (!targetScope) {
                        console.warn('[DevExtremeManager] 초기화 범위를 찾을 수 없습니다:', scope);
                        isInitializing = false;
                        resolve();
                        return;
                    }

                    // data-dx-component 속성을 가진 모든 요소 찾기
                    const components = targetScope.querySelectorAll('[data-dx-component]');
                    let initCount = 0;
                    let fileUploaderCount = 0;
                    let fileUploaderTotal = 0;

                    // FileUploader 개수 미리 계산
                    components.forEach(element => {
                        if (element.closest('.modal:not(.show)')) {
                            return;
                        }
                        if (element.getAttribute('data-dx-component')?.toLowerCase() === 'fileuploader') {
                            fileUploaderTotal++;
                        }
                    });

                    if (components.length === 0) {
                        isInitialized = true;
                        isInitializing = false;
                        resolve();
                        return;
                    }

                    let processedCount = 0;
                    const totalCount = components.length;

                    components.forEach(element => {
                        // 모달 내부는 제외 (모달이 열릴 때 별도 초기화)
                        if (element.closest('.modal:not(.show)')) {
                            processedCount++;
                            if (processedCount === totalCount) {
                                if (initCount > 0) {
                                    console.log(`[DevExtremeManager] 초기화 완료: ${initCount}개 컴포넌트`);
                                }
                                isInitialized = true;
                                isInitializing = false;
                                resolve();
                            }
                            return;
                        }

                        const componentType = element.getAttribute('data-dx-component')?.toLowerCase();
                        const instance = initComponent(element);

                        if (componentType === 'fileuploader') {
                            // FileUploader는 비동기 초기화 (initComponent에서 setTimeout 사용)
                            fileUploaderCount++;
                            setTimeout(() => {
                                initCount++;
                                processedCount++;
                                if (processedCount === totalCount) {
                                    if (initCount > 0) {
                                        console.log(`[DevExtremeManager] 초기화 완료: ${initCount}개 컴포넌트`);
                                    }
                                    isInitialized = true;
                                    isInitializing = false;
                                    resolve();
                                }
                            }, 100);
                        } else if (instance) {
                            initCount++;
                            processedCount++;
                        } else {
                            processedCount++;
                        }

                        if (processedCount === totalCount && fileUploaderCount === 0) {
                            if (initCount > 0) {
                                console.log(`[DevExtremeManager] 초기화 완료: ${initCount}개 컴포넌트`);
                            }
                            isInitialized = true;
                            isInitializing = false;
                            resolve();
                        }
                    });
                } catch (error) {
                    console.error('[DevExtremeManager] 초기화 중 오류:', error);
                    isInitializing = false;
                    resolve();
                }
            });
        });
    }

    /**
     * 특정 요소의 컴포넌트 초기화
     * @param {string|HTMLElement} selector - 요소 선택자 또는 요소
     */
    function initializeElement(selector) {
        return new Promise((resolve) => {
            waitForLibraries(() => {
                const element = typeof selector === 'string'
                    ? document.querySelector(selector)
                    : selector;

                if (!element) {
                    console.warn('[DevExtremeManager] 요소를 찾을 수 없습니다:', selector);
                    resolve(null);
                    return;
                }

                const instance = initComponent(element);
                resolve(instance);
            });
        });
    }

    /**
     * 컴포넌트 dispose (SPA 환경에서 페이지 전환 시)
     * @param {HTMLElement|string} scope - dispose할 범위
     */
    function dispose(scope = document.body) {
        try {
            const targetScope = typeof scope === 'string' ? document.querySelector(scope) : scope;
            if (!targetScope) return;

            const components = targetScope.querySelectorAll('[data-dx-component]');
            components.forEach(element => {
                try {
                    const componentType = element.getAttribute('data-dx-component');
                    const $element = $(`#${element.id}`);

                    // FileUploader는 특별 처리: 완전히 정리
                    if (componentType && componentType.toLowerCase() === 'fileuploader') {
                        try {
                            const instance = $element.dxFileUploader('instance');
                            if (instance) {
                                $element.dxFileUploader('dispose');
                            }
                        } catch (e) {
                            // dispose 실패 시 무시
                        }
                        // 요소 내용 완전히 비우기 (FileUploader는 복잡한 DOM 구조를 생성)
                        $element.empty();
                    } else {
                        // 다른 컴포넌트는 일반 dispose
                        try {
                            const instance = $element.dxComponent('instance');
                            if (instance && typeof instance.dispose === 'function') {
                                instance.dispose();
                            }
                        } catch (e) {
                            // dispose 실패 시 무시
                        }
                    }

                    initializedComponents.delete(element);
                    element.removeAttribute('data-dx-initialized');
                } catch (e) {
                    // dispose 실패 시 무시
                }
            });
        } catch (error) {
            console.error('[DevExtremeManager] dispose 중 오류:', error);
        }
    }

    /**
     * 컴포넌트 업데이트 (SPA 환경에서 페이지 전환 후)
     * @param {HTMLElement|string} scope - 업데이트할 범위
     */
    function update(scope = document.body) {
        return new Promise((resolve) => {
            // 기존 컴포넌트 dispose
            dispose(scope);

            // FileUploader를 위한 추가 대기 시간 (DOM 정리 완료 대기)
            const hasFileUploader = (typeof scope === 'string'
                ? document.querySelector(scope)
                : scope)?.querySelector('[data-dx-component="fileuploader"]');

            const delay = hasFileUploader ? 100 : 50;

            // 새로 초기화
            setTimeout(() => {
                initialize(scope).then(() => {
                    // FileUploader가 있는 경우 추가 대기 후 resolve
                    if (hasFileUploader) {
                        setTimeout(resolve, 50);
                    } else {
                        resolve();
                    }
                });
            }, delay);
        });
    }

    /**
     * 모달 내부 컴포넌트 초기화
     * @param {string|HTMLElement} modal - 모달 ID 또는 요소
     */
    function initializeModal(modal) {
        return new Promise((resolve) => {
            waitForLibraries(() => {
                const modalElement = typeof modal === 'string'
                    ? document.getElementById(modal)
                    : modal;

                if (!modalElement) {
                    console.warn('[DevExtremeManager] 모달을 찾을 수 없습니다:', modal);
                    resolve();
                    return;
                }

                // 모달이 열릴 때 초기화
                const handler = function () {
                    setTimeout(() => {
                        let initCount = 0;

                        // 1. data-dx-component 속성을 가진 컴포넌트 초기화
                        const components = modalElement.querySelectorAll('[data-dx-component]');
                        components.forEach(element => {
                            const instance = initComponent(element);
                            if (instance) {
                                initCount++;
                            }
                        });

                        // 2. 클래스 기반 DevExtreme 폼 자동 초기화 (dx-textbox-sm, dx-selectbox-sm 등)
                        if (window.PageUtils && window.PageUtils.FormUtils && window.PageUtils.FormUtils.autoInitForms) {
                            const modalId = modalElement.id || 'Modal';
                            const formFields = modalElement.querySelectorAll('[class*="dx-textbox-sm"], [class*="dx-selectbox-sm"], [class*="dx-datebox-sm"], [class*="dx-numberbox-sm"], [class*="dx-textarea-sm"]');

                            formFields.forEach(element => {
                                const id = element.id;
                                if (!id) return;

                                // 이미 초기화된 요소는 건너뛰기
                                try {
                                    const instance = $(`#${id}`).dxComponent('instance');
                                    if (instance) {
                                        return; // 이미 초기화됨
                                    }
                                } catch (e) {
                                    // 인스턴스가 없으면 계속 진행
                                }

                                try {
                                    // 클래스로 타입 판단
                                    if (element.classList.contains('dx-textbox-sm')) {
                                        const placeholder = element.getAttribute('data-placeholder') || element.getAttribute('placeholder') || '';
                                        if (window.PageUtils && window.PageUtils.FormUtils) {
                                            window.PageUtils.FormUtils.initTextBox(`#${id}`, { placeholder });
                                            initCount++;
                                        }
                                    } else if (element.classList.contains('dx-selectbox-sm')) {
                                        const dataSourceAttr = element.getAttribute('data-source');
                                        let dataSource = [];
                                        if (dataSourceAttr) {
                                            try {
                                                dataSource = JSON.parse(dataSourceAttr);
                                            } catch (e) {
                                                console.warn(`[DevExtremeManager] data-source 파싱 오류 (${id}):`, e);
                                            }
                                        }
                                        const value = element.getAttribute('data-value') || null;
                                        const placeholder = element.getAttribute('data-placeholder') || element.getAttribute('placeholder') || '';
                                        if (window.PageUtils && window.PageUtils.FormUtils) {
                                            window.PageUtils.FormUtils.initSelectBox(`#${id}`, { dataSource, value, placeholder });
                                            initCount++;
                                        }
                                    } else if (element.classList.contains('dx-datebox-sm')) {
                                        const value = element.getAttribute('data-value');
                                        const dateValue = value ? new Date(value) : null;
                                        if (window.PageUtils && window.PageUtils.FormUtils) {
                                            window.PageUtils.FormUtils.initDateBox(`#${id}`, { value: dateValue });
                                            initCount++;
                                        }
                                    } else if (element.classList.contains('dx-numberbox-sm')) {
                                        const value = element.getAttribute('data-value');
                                        const numValue = value ? parseFloat(value) : null;
                                        if (window.PageUtils && window.PageUtils.FormUtils) {
                                            window.PageUtils.FormUtils.initNumberBox(`#${id}`, { value: numValue });
                                            initCount++;
                                        }
                                    } else if (element.classList.contains('dx-textarea-sm')) {
                                        const value = element.getAttribute('data-value') || '';
                                        const height = element.getAttribute('data-height') ? parseInt(element.getAttribute('data-height')) : 60;
                                        if (window.PageUtils && window.PageUtils.FormUtils) {
                                            window.PageUtils.FormUtils.initTextArea(`#${id}`, { value, height });
                                            initCount++;
                                        }
                                    }
                                } catch (error) {
                                    console.error(`[DevExtremeManager] 모달 클래스 기반 폼 초기화 오류 (${id}):`, error);
                                }
                            });
                        }

                        // 3. 모달 내부 Grid 초기화 함수 호출 (페이지별 정의된 함수)
                        // 예: initModalCommonCodeGrid, initModalPermissionGrids 등
                        const modalId = modalElement.id || '';
                        const possibleGridFunctions = [
                            `init${modalId.charAt(0).toUpperCase() + modalId.slice(1).replace(/-([a-z])/g, (g) => g[1].toUpperCase())}Grid`,
                            `initModal${modalId.charAt(0).toUpperCase() + modalId.slice(1).replace(/-([a-z])/g, (g) => g[1].toUpperCase())}Grid`,
                            'initModalGrid',
                            'initModalTable'
                        ];

                        // 모달 ID 기반 함수명 생성 (예: commonCodeManagementWriteModal -> initModalCommonCodeManagementWriteModalGrid)
                        const camelCaseModalId = modalId
                            .split(/(?=[A-Z])|-/)
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                            .join('');
                        possibleGridFunctions.unshift(`initModal${camelCaseModalId}Grid`);

                        for (const fnName of possibleGridFunctions) {
                            if (typeof window[fnName] === 'function') {
                                try {
                                    console.log(`[DevExtremeManager] 모달 Grid 초기화 함수 실행: ${fnName}`);
                                    window[fnName]();
                                    break;
                                } catch (e) {
                                    console.warn(`[DevExtremeManager] 모달 Grid 초기화 함수 실행 오류 (${fnName}):`, e);
                                }
                            }
                        }

                        if (initCount > 0) {
                            console.log(`[DevExtremeManager] 모달 컴포넌트 초기화 완료: ${initCount}개 (모달: ${modalElement.id || 'Unknown'})`);
                        }
                    }, 150);
                };

                // 이벤트 리스너 중복 방지
                if (!modalElement._devExtremeModalHandler) {
                    modalElement._devExtremeModalHandler = handler;
                    modalElement.addEventListener('shown.bs.modal', handler);
                }

                resolve();
            });
        });
    }

    /**
     * 전역 모달 자동 초기화 설정
     */
    function setupModalAutoInit() {
        if (window._devExtremeModalAutoInit) {
            return;
        }
        window._devExtremeModalAutoInit = true;

        waitForLibraries(() => {
            document.addEventListener('shown.bs.modal', function (event) {
                const modal = event.target;
                if (modal && modal.classList.contains('modal')) {
                    initializeModal(modal);
                }
            }, true);
        });
    }

    // Public API
    return {
        initialize,
        initializeElement,
        initializeModal,
        dispose,
        update,
        setupModalAutoInit,
        configureKoreanLocale
    };
})();

// 전역으로 노출
window.DevExtremeManager = DevExtremeManager;

// 자동 초기화 (DOMContentLoaded 또는 즉시 실행)
(function () {
    'use strict';

    let autoInitExecuted = false;

    function autoInit() {
        // 중복 실행 방지
        if (autoInitExecuted) {
            return;
        }
        autoInitExecuted = true;

        // 한국어 로케일 설정
        DevExtremeManager.configureKoreanLocale();

        // 전역 모달 자동 초기화 설정
        DevExtremeManager.setupModalAutoInit();

        // 페이지 컴포넌트 초기화
        // 라이브러리 로드를 기다린 후 초기화
        function doInitialize() {
            // main-content가 있으면 그것만 초기화, 없으면 전체 body 초기화
            const mainContent = document.querySelector('#main-content');
            const scope = mainContent || document.body;

            if (!scope) {
                console.warn('[DevExtremeManager] 초기화할 범위를 찾을 수 없습니다.');
                return;
            }

            DevExtremeManager.initialize(scope).then(() => {
                console.log('[DevExtremeManager] 자동 초기화 완료');
            }).catch(error => {
                console.error('[DevExtremeManager] 자동 초기화 오류:', error);
            });
        }

        // 라이브러리 로드 확인 후 초기화
        if (typeof DevExpress !== 'undefined' && typeof $ !== 'undefined') {
            // 이미 로드된 경우 약간의 지연 후 실행
            setTimeout(doInitialize, 200);
        } else {
            // 라이브러리 로드 대기
            let retries = 0;
            const maxRetries = 50;

            function waitForLibs() {
                if (typeof DevExpress !== 'undefined' && typeof $ !== 'undefined') {
                    setTimeout(doInitialize, 200);
                } else if (retries < maxRetries) {
                    retries++;
                    setTimeout(waitForLibs, 100);
                } else {
                    console.error('[DevExtremeManager] 라이브러리 로드 시간 초과');
                    // 타임아웃이 발생해도 초기화 시도
                    setTimeout(doInitialize, 200);
                }
            }
            waitForLibs();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            autoInit();
        });
    } else {
        // 이미 로드된 경우 약간의 지연 후 실행 (스크립트 로드 순서 보장)
        setTimeout(autoInit, 100);
    }
})();

