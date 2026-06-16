/**
 * 페이지 공통 유틸리티
 * 
 * SPA 환경에서 모든 페이지에서 공통으로 사용하는 유틸리티 함수들
 * - Grid 초기화 래퍼
 * - 모달 초기화 공통 함수
 * - 라이브러리 로드 확인
 */

const PageUtils = (function () {
    'use strict';

    /**
     * 라이브러리 로드 확인 및 재시도
     * @param {Function} callback - 라이브러리가 준비되면 호출할 함수
     * @param {Object} options - 옵션
     * @param {number} options.maxRetries - 최대 재시도 횟수
     * @param {number} options.retryDelay - 재시도 지연 시간 (ms)
     * @param {string} options.containerId - 에러 메시지를 표시할 컨테이너 ID
     * @param {string} options.pageName - 페이지 이름 (로그용)
     */
    function waitForLibraries(callback, options = {}) {
        const {
            maxRetries = 100,
            retryDelay = 100,
            containerId = null,
            pageName = 'Page'
        } = options;

        let retryCount = 0;

        function check() {
            // DevExpress 확인
            if (typeof window.DevExpress === 'undefined') {
                retryCount++;
                if (retryCount < maxRetries) {
                    setTimeout(check, retryDelay);
                    return;
                } else {
                    console.error(`[${pageName}] DevExtreme이 로드되지 않았습니다.`);
                    if (containerId) {
                        const container = document.getElementById(containerId);
                        if (container) {
                            container.innerHTML = '<div class="alert alert-danger">DevExtreme 라이브러리를 불러올 수 없습니다. 페이지를 새로고침해주세요.</div>';
                        }
                    }
                    return;
                }
            }

            // jQuery 확인
            if (typeof window.$ === 'undefined' || !window.$) {
                retryCount++;
                if (retryCount < maxRetries) {
                    setTimeout(check, retryDelay);
                    return;
                } else {
                    console.error(`[${pageName}] jQuery가 로드되지 않았습니다.`);
                    if (containerId) {
                        const container = document.getElementById(containerId);
                        if (container) {
                            container.innerHTML = '<div class="alert alert-danger">jQuery 라이브러리를 불러올 수 없습니다. 페이지를 새로고침해주세요.</div>';
                        }
                    }
                    return;
                }
            }

            // DevExtreme UI 확인
            if (!window.DevExpress.ui || !window.DevExpress.ui.dxDataGrid) {
                retryCount++;
                if (retryCount < maxRetries) {
                    setTimeout(check, retryDelay);
                    return;
                } else {
                    console.error(`[${pageName}] DevExtreme UI 모듈이 로드되지 않았습니다.`);
                    if (containerId) {
                        const container = document.getElementById(containerId);
                        if (container) {
                            container.innerHTML = '<div class="alert alert-danger">DevExtreme UI 모듈을 불러올 수 없습니다. 페이지를 새로고침해주세요.</div>';
                        }
                    }
                    return;
                }
            }

            // 모든 라이브러리가 준비됨
            console.log(`[${pageName}] DevExtreme과 jQuery 로드 확인 완료`);
            callback();
        }

        check();
    }

    /**
     * Grid 초기화 함수 래퍼
     * 라이브러리 로드 확인 후 실제 초기화 함수 호출
     * 
     * @param {Function} initFunction - 실제 Grid 초기화 함수
     * @param {Object} options - 옵션
     * @param {string} options.containerId - Grid 컨테이너 ID
     * @param {string} options.pageName - 페이지 이름 (로그용)
     * @param {number} options.initDelay - 초기화 지연 시간 (ms)
     * 
     * @note 이 함수는 선택적입니다. .NET 스크립트로 직접 초기화하는 경우에는 사용하지 않아도 됩니다.
     */
    function createGridInitializer(initFunction, options = {}) {
        const {
            containerId,
            pageName = 'Page',
            initDelay = 100
        } = options;

        return function () {
            console.log(`[${pageName}] Grid 초기화 함수 호출됨`);

            waitForLibraries(() => {
                try {
                    const isDark = document.documentElement.classList.contains('dark');
                    const theme = isDark ? 'generic.dark' : 'generic.light';
                    console.log(`[${pageName}] DevExtreme 테마: ${theme} (CSS와 body 클래스로 자동 적용됨)`);

                    setTimeout(() => {
                        initFunction();
                    }, initDelay);
                } catch (error) {
                    console.error(`[${pageName}] 초기화 중 오류 발생:`, error);
                    initFunction();
                }
            }, {
                containerId,
                pageName
            });
        };
    }

    /**
     * 모달 초기화 공통 함수
     * 
     * @param {Object} config - 모달 설정
     * @param {string} config.modalId - 모달 ID
     * @param {string} config.buttonSelector - 모달을 여는 버튼 셀렉터
     * @param {string} config.titleId - 모달 제목 요소 ID
     * @param {string} config.titleText - 모달 제목 텍스트
     * @param {Function} config.onShow - 모달이 열릴 때 호출할 함수
     * @param {Function} config.onShown - 모달이 완전히 표시된 후 호출할 함수
     * @param {Function} config.onHidden - 모달이 닫힐 때 호출할 함수
     * @param {string} config.pageName - 페이지 이름 (로그용)
     */
    function initModal(config) {
        const {
            modalId,
            buttonSelector,
            titleId,
            titleText,
            onShow = null,
            onShown = null,
            onHidden = null,
            pageName = 'Page'
        } = config;

        const modal = document.getElementById(modalId);
        if (!modal) {
            console.warn(`[${pageName}] 모달을 찾을 수 없습니다: ${modalId}`);
            return;
        }

        // 기존 이벤트 리스너 제거 (중복 방지)
        //const newModal = modal.cloneNode(true);
        //modal.parentNode.replaceChild(newModal, modal);
        const freshModal = document.getElementById(modalId);

        if (!freshModal.getAttribute('data-bs-backdrop')) {
            freshModal.setAttribute('data-bs-backdrop', 'static');
            freshModal.setAttribute('data-bs-keyboard', 'false');
        }

        // bootstrap popup 초기 포커싱 제한.
        freshModal.setAttribute('data-bs-focus', 'false');

        // Bootstrap 모달 인스턴스 초기화
        let modalInstance = bootstrap.Modal.getInstance(freshModal);
        if (!modalInstance) {
            modalInstance = new bootstrap.Modal(freshModal);
        }

        // 신규 버튼 클릭 이벤트 처리
        if (buttonSelector) {
            const button = document.querySelector(buttonSelector);
            if (button) {
                // 기존 이벤트 리스너 제거
                const newBtn = button.cloneNode(true);
                button.parentNode.replaceChild(newBtn, button);
                const freshButton = document.querySelector(buttonSelector);

                if (freshButton) {
                    freshButton.addEventListener('click', function (e) {
                        e.preventDefault();
                        if (titleId && titleText) {
                            const modalTitle = document.getElementById(titleId);
                            if (modalTitle) {
                                modalTitle.textContent = titleText;
                            }
                        }
                        modalInstance.show();
                    });
                }
            }
        }

        // 모달이 열릴 때
        freshModal.addEventListener('show.bs.modal', function () {
            console.log(`[${pageName}] 모달이 열림`);
            if (titleId && titleText) {
                const modalTitle = document.getElementById(titleId);
                if (modalTitle) {
                    modalTitle.textContent = titleText;
                }
            }
            if (onShow) {
                onShow(freshModal);
                //modalInnerScriptAutoPlay(modalId);
            }
        });

        // 모달이 완전히 표시된 후
        freshModal.addEventListener('shown.bs.modal', function () {
            console.log(`[${pageName}] 모달이 완전히 표시됨`);
            if (onShown) {
                onShown(freshModal);
                modalInnerScriptAutoPlay(modalId);
            }
        }, { once: true });

        // 모달이 닫힐 때
        freshModal.addEventListener('hidden.bs.modal', function (e) {
            console.log(`[${pageName}] 모달이 닫힘`);
            if (onHidden) {
                onHidden(freshModal);
            }
        });

        // 모달 하단 버튼 세팅
        if (getModalFooterBtn) {
            setTimeout(function () {
                getModalFooterBtn();
                $(freshModal).find('script').each(function (a, b) {
                    //if ($(b).html().indexOf('DevExpress.utils.readyCallbacks') != -1) {
                    //    eval($(b).html());
                    //}
                });
            }, 20);
        }

        // 모달이 위치한 페이지에서 리사이징이 발생 할 때.
        var modal_main = $(freshModal).find(".modal-dialog");
        $(modal_main).css('max-width', '88.4445%');

        if (titleId && titleText) {
            $(modal_main).find('#' + titleId).html(titleText);
        }

        console.log(`[${pageName}] 모달 초기화 완료`);
        return freshModal;
    }

    // 모달 로드 된 후 관련 함수 자동 실행.
    function modalInnerScriptAutoPlay(modal_id) {
        if (self.document.querySelectorAll("#" + modal_id).length) {
            var s_modal = modal_id.replace(/Modal/gi, '');
            for (var fn in self) {
                if (fn.match(/\_OnLoad|\_AdjustSize/gi) && fn.indexOf(s_modal) != -1) {
                    eval(self[fn])();
                }
            }
        }
    }

    /**
     * 모달 내부 테이블 초기화 함수 생성
     * 
     * @param {Object} config - 테이블 설정
     * @param {string} config.modalId - 모달 ID
     * @param {string} config.containerId - 테이블 컨테이너 ID
     * @param {Function} config.initFunction - 테이블 초기화 함수
     * @param {string} config.pageName - 페이지 이름 (로그용)
     * @param {number} config.maxRetries - 최대 재시도 횟수
     * @param {number} config.delay - 초기화 지연 시간 (ms)
     */
    function createModalTableInitializer(config) {
        const {
            modalId,
            containerId,
            initFunction,
            pageName = 'Page',
            maxRetries = 20,
            delay = 300
        } = config;

        return function (retryCount = 0) {
            console.log(`[${pageName}] 모달 테이블 초기화 함수 호출됨`, retryCount);

            // 라이브러리 확인
            if (typeof window.DevExpress === 'undefined' || typeof window.$ === 'undefined') {
                if (retryCount < maxRetries) {
                    console.warn(`[${pageName}] 라이브러리 미준비, 재시도 예정`);
                    setTimeout(() => createModalTableInitializer(config)(retryCount + 1), 100);
                }
                return;
            }

            if (!window.DevExpress.ui || !window.DevExpress.ui.dxDataGrid) {
                if (retryCount < maxRetries) {
                    console.warn(`[${pageName}] DevExtreme UI 미준비, 재시도 예정`);
                    setTimeout(() => createModalTableInitializer(config)(retryCount + 1), 100);
                }
                return;
            }

            // 컨테이너 확인
            const container = document.getElementById(containerId);
            if (!container) {
                if (retryCount < maxRetries) {
                    console.warn(`[${pageName}] ${containerId} 컨테이너를 찾을 수 없습니다. 재시도...`, retryCount);
                    setTimeout(() => createModalTableInitializer(config)(retryCount + 1), 100);
                } else {
                    console.error(`[${pageName}] ${containerId} 컨테이너를 찾을 수 없습니다. 최대 재시도 횟수 초과.`);
                }
                return;
            }

            // 모달이 표시되어 있는지 확인 (탭 내부 컨테이너는 모달만 확인)
            const modal = document.getElementById(modalId);
            if (!modal) {
                if (retryCount < maxRetries) {
                    console.warn(`[${pageName}] 모달을 찾을 수 없습니다. 재시도...`, retryCount);
                    setTimeout(() => createModalTableInitializer(config)(retryCount + 1), 100);
                }
                return;
            }

            // 모달이 표시되어 있지 않으면 재시도 (단, 탭 내부 컨테이너는 모달만 확인)
            if (!modal.classList.contains('show')) {
                if (retryCount < maxRetries) {
                    console.warn(`[${pageName}] 모달이 아직 표시되지 않았습니다. 재시도...`, retryCount);
                    setTimeout(() => createModalTableInitializer(config)(retryCount + 1), 100);
                }
                return;
            }

            // 탭 내부 컨테이너인 경우, 해당 탭이 활성화되어 있는지 확인
            const tabPane = container.closest('.tab-pane');
            if (tabPane && !tabPane.classList.contains('active') && !tabPane.classList.contains('show')) {
                // 탭이 비활성화되어 있어도 초기화는 진행 (탭 전환 시 재초기화됨)
                console.log(`[${pageName}] 탭이 비활성화되어 있지만 Grid 초기화 진행: ${containerId}`);
            }

            console.log(`[${pageName}] 컨테이너 찾음, Grid 초기화 시작`);
            initFunction();
        };
    }

    /**
     * 페이지 초기화 공통 패턴
     * 
     * @param {Object} config - 페이지 설정
     * @param {Function} config.gridInitFunction - Grid 초기화 함수
     * @param {Function} config.modalInitFunction - 모달 초기화 함수 (선택)
     * @param {string} config.pageName - 페이지 이름
     * @param {string} config.containerId - Grid 컨테이너 ID
     */
    function initPage(config) {
        const {
            gridInitFunction,
            modalInitFunction = null,
            pageName = 'Page',
            containerId = null
        } = config;

        // 함수 정의 후 즉시 실행 시도 (SPA 환경 대응)
        if (gridInitFunction && typeof gridInitFunction === 'function') {
            console.log(`[${pageName}] 함수 정의 확인됨, 즉시 실행 시도`);
            setTimeout(function () {
                if (typeof window.DevExpress !== 'undefined' && typeof window.$ !== 'undefined') {
                    console.log(`[${pageName}] 라이브러리 준비됨, 함수 호출`);
                    gridInitFunction();
                } else {
                    console.warn(`[${pageName}] 라이브러리 미준비, 재시도 예정`);
                }
            }, 100);
        } else {
            console.error(`[${pageName}] Grid 초기화 함수를 찾을 수 없습니다!`);
        }

        // 즉시 실행 (SPA 환경 대응)
        function executeInit() {
            console.log(`[${pageName}] Grid 초기화 함수 실행 시도`);

            // 라이브러리 준비 확인
            if (typeof window.$ === 'undefined' || typeof window.DevExpress === 'undefined') {
                console.log(`[${pageName}] 라이브러리 미준비, 재시도 예정`);
                setTimeout(executeInit, 100);
                return;
            }

            // Grid 초기화
            if (gridInitFunction && typeof gridInitFunction === 'function') {
                const container = containerId ? document.getElementById(containerId) : null;
                // Grid가 이미 초기화되지 않은 경우에만 실행
                if (!container || !container.querySelector('.dx-datagrid')) {
                    console.log(`[${pageName}] Grid 초기화 함수 호출`);
                    try {
                        gridInitFunction();
                    } catch (e) {
                        console.error(`[${pageName}] Grid 초기화 함수 실행 중 오류:`, e);
                    }
                } else {
                    console.log(`[${pageName}] Grid가 이미 초기화되어 있음`);
                }
            } else {
                console.error(`[${pageName}] Grid 초기화 함수를 찾을 수 없습니다!`);
            }

            // 모달 초기화
            if (modalInitFunction && typeof modalInitFunction === 'function') {
                try {
                    modalInitFunction();
                } catch (e) {
                    console.error(`[${pageName}] 모달 초기화 함수 실행 중 오류:`, e);
                }
            }
        }

        // 즉시 실행 시도 (SPA 환경에서도 작동)
        executeInit();

        // 추가 재시도 (타이밍 문제 대응)
        setTimeout(() => {
            if (gridInitFunction && typeof gridInitFunction === 'function') {
                const container = containerId ? document.getElementById(containerId) : null;
                if (container && !container.querySelector('.dx-datagrid')) {
                    console.log(`[${pageName}] 재시도: Grid가 초기화되지 않음, 다시 시도`);
                    try {
                        gridInitFunction();
                    } catch (e) {
                        console.error(`[${pageName}] Grid 초기화 함수 실행 중 오류:`, e);
                    }
                }
            }
        }, 500);

        // $(document).ready에서도 실행 (멀티페이지 환경 대응)
        if (typeof window.$ !== 'undefined') {
            $(document).ready(function () {
                console.log(`[${pageName}] $(document).ready 실행됨`);

                // Grid 초기화 (이미 초기화되지 않은 경우에만)
                if (gridInitFunction && typeof gridInitFunction === 'function') {
                    const container = containerId ? document.getElementById(containerId) : null;
                    if (container && !container.querySelector('.dx-datagrid')) {
                        console.log(`[${pageName}] $(document).ready에서 Grid 초기화 재시도`);
                        try {
                            gridInitFunction();
                        } catch (e) {
                            console.error(`[${pageName}] Grid 초기화 함수 실행 중 오류:`, e);
                        }
                    }
                }

                // 모달 초기화 (이미 초기화되지 않은 경우에만)
                if (modalInitFunction && typeof modalInitFunction === 'function') {
                    try {
                        modalInitFunction();
                    } catch (e) {
                        console.error(`[${pageName}] 모달 초기화 함수 실행 중 오류:`, e);
                    }
                }
            });
        }
    }

    /**
     * DevExtreme 폼 컴포넌트 초기화 유틸리티
     */
    const FormUtils = {
        /**
         * TextBox 초기화
         * @param {string|jQuery} selector - 요소 선택자
         * @param {Object} options - DevExtreme TextBox 옵션
         * @returns {Object} DevExtreme 인스턴스
         */
        initTextBox(selector, options = {}) {
            const defaultOptions = {
                showClearButton: true,
                stylingMode: 'outlined'
            };
            return $(selector).dxTextBox(Object.assign({}, defaultOptions, options));
        },

        /**
         * SelectBox 초기화
         * @param {string|jQuery} selector - 요소 선택자
         * @param {Object} options - DevExtreme SelectBox 옵션
         * @returns {Object} DevExtreme 인스턴스
         */
        initSelectBox(selector, options = {}) {
            const defaultOptions = {
                displayExpr: 'text',
                valueExpr: 'value',
                stylingMode: 'outlined'
            };
            return $(selector).dxSelectBox(Object.assign({}, defaultOptions, options));
        },

        /**
         * DateBox 초기화
         * @param {string|jQuery} selector - 요소 선택자
         * @param {Object} options - DevExtreme DateBox 옵션
         * @returns {Object} DevExtreme 인스턴스
         */
        initDateBox(selector, options = {}) {
            const defaultOptions = {
                type: 'date',
                displayFormat: 'yyyy-MM-dd',
                dateSerializationFormat: 'yyyy-MM-dd',
                stylingMode: 'outlined'
            };
            return $(selector).dxDateBox(Object.assign({}, defaultOptions, options));
        },

        /**
         * NumberBox 초기화
         * @param {string|jQuery} selector - 요소 선택자
         * @param {Object} options - DevExtreme NumberBox 옵션
         * @returns {Object} DevExtreme 인스턴스
         */
        initNumberBox(selector, options = {}) {
            const defaultOptions = {
                showSpinButtons: true,
                stylingMode: 'outlined'
            };
            return $(selector).dxNumberBox(Object.assign({}, defaultOptions, options));
        },

        /**
         * TextArea 초기화
         * @param {string|jQuery} selector - 요소 선택자
         * @param {Object} options - DevExtreme TextArea 옵션
         * @returns {Object} DevExtreme 인스턴스
         */
        initTextArea(selector, options = {}) {
            const defaultOptions = {
                height: 60,
                stylingMode: 'outlined'
            };
            return $(selector).dxTextArea(Object.assign({}, defaultOptions, options));
        },

        /**
         * FileUploader 초기화
         * @param {string|jQuery} selector - 요소 선택자
         * @param {Object} options - DevExtreme FileUploader 옵션
         * @returns {Object} DevExtreme 인스턴스
         */
        initFileUploader(selector, options = {}) {
            const defaultOptions = {
                selectButtonText: '파일 선택',
                uploadMode: 'useForm'
            };
            return $(selector).dxFileUploader(Object.assign({}, defaultOptions, options));
        },

        /**
         * 검색 필드 일괄 초기화
         * @param {Object} config - 검색 필드 설정
         * @param {Array} config.fields - 필드 설정 배열
         * @param {string} config.fields[].id - 필드 ID
         * @param {string} config.fields[].type - 필드 타입 ('textbox', 'selectbox', 'datebox', 'numberbox')
         * @param {Object} config.fields[].options - DevExtreme 옵션
         * @param {string} config.pageName - 페이지 이름 (로그용)
         */
        initSearchFields(config) {
            const { fields = [], pageName = 'Page' } = config;

            waitForLibraries(() => {
                fields.forEach(field => {
                    const { id, type, options = {} } = field;
                    const element = document.getElementById(id);

                    if (!element) {
                        console.warn(`[${pageName}] 검색 필드를 찾을 수 없습니다: ${id}`);
                        return;
                    }

                    try {
                        switch (type) {
                            case 'textbox':
                                this.initTextBox(`#${id}`, options);
                                break;
                            case 'selectbox':
                                this.initSelectBox(`#${id}`, options);
                                break;
                            case 'datebox':
                                this.initDateBox(`#${id}`, options);
                                break;
                            case 'numberbox':
                                this.initNumberBox(`#${id}`, options);
                                break;
                            default:
                                console.warn(`[${pageName}] 알 수 없는 필드 타입: ${type}`);
                        }
                        console.log(`[${pageName}] 검색 필드 초기화 완료: ${id}`);
                    } catch (error) {
                        console.error(`[${pageName}] 검색 필드 초기화 오류 (${id}):`, error);
                    }
                });
            }, { pageName });
        },

        /**
         * 모달 필드 일괄 초기화
         * @param {Object} config - 모달 필드 설정
         * @param {string} config.modalId - 모달 ID
         * @param {Array} config.fields - 필드 설정 배열
         * @param {string} config.fields[].id - 필드 ID
         * @param {string} config.fields[].type - 필드 타입
         * @param {Object} config.fields[].options - DevExtreme 옵션
         * @param {string} config.pageName - 페이지 이름 (로그용)
         * @param {number} config.delay - 초기화 지연 시간 (ms)
         */
        initModalFields(config) {
            const { modalId, fields = [], pageName = 'Page', delay = 100 } = config;

            const modal = document.getElementById(modalId);
            if (!modal) {
                console.warn(`[${pageName}] 모달을 찾을 수 없습니다: ${modalId}`);
                // 모달이 아직 로드되지 않았을 수 있으므로 재시도
                setTimeout(() => {
                    FormUtils.initModalFields(config);
                }, 200);
                return;
            }

            // 모달 필드 설정을 전역 저장소에 저장 (autoInitModalForms에서 사용)
            if (!window._modalFieldConfigs) {
                window._modalFieldConfigs = new Map();
            }
            window._modalFieldConfigs.set(modalId, { fields, pageName, delay });

            // 모달이 열릴 때 필드 초기화 (SPA 환경 대응 - 이벤트 리스너 중복 방지)
            const handler = function () {
                setTimeout(() => {
                    fields.forEach(field => {
                        const { id, type, options = {} } = field;
                        const element = document.getElementById(id);

                        if (!element) {
                            console.warn(`[${pageName}] 모달 필드를 찾을 수 없습니다: ${id}`);
                            return;
                        }

                        try {
                            // 기존 인스턴스가 있으면 제거
                            const instance = $(`#${id}`).dxComponent('instance');
                            if (instance) {
                                instance.dispose();
                            }

                            switch (type) {
                                case 'textbox':
                                    FormUtils.initTextBox(`#${id}`, options);
                                    break;
                                case 'selectbox':
                                    FormUtils.initSelectBox(`#${id}`, options);
                                    break;
                                case 'datebox':
                                    FormUtils.initDateBox(`#${id}`, options);
                                    break;
                                case 'numberbox':
                                    FormUtils.initNumberBox(`#${id}`, options);
                                    break;
                                case 'textarea':
                                    FormUtils.initTextArea(`#${id}`, options);
                                    break;
                                case 'fileuploader':
                                    FormUtils.initFileUploader(`#${id}`, options);
                                    break;
                                default:
                                    console.warn(`[${pageName}] 알 수 없는 필드 타입: ${type}`);
                            }
                            console.log(`[${pageName}] 모달 필드 초기화 완료: ${id}`);
                        } catch (error) {
                            console.error(`[${pageName}] 모달 필드 초기화 오류 (${id}):`, error);
                        }
                    });
                }, delay);
            };

            // 기존 이벤트 리스너 제거 후 새로 등록 (SPA 환경 대응)
            // 이벤트 리스너를 저장하여 나중에 제거할 수 있도록 함
            if (!modal._devExtremeFormHandler) {
                modal._devExtremeFormHandler = handler;
                modal.addEventListener('shown.bs.modal', handler);
            }
        },

        /**
         * 모달 내부 DevExtreme 폼 자동 초기화 (전역 이벤트 리스너)
         * 모든 모달이 열릴 때 자동으로 DevExtreme 폼 요소를 찾아서 초기화
         */
        autoInitModalForms() {
            // 전역 모달 이벤트 리스너 (한 번만 등록)
            if (window._devExtremeModalFormInitialized) {
                return;
            }
            window._devExtremeModalFormInitialized = true;

            // 라이브러리 확인
            if (typeof window.$ === 'undefined' || typeof window.DevExpress === 'undefined') {
                // 라이브러리가 없으면 대기 후 재시도
                setTimeout(() => {
                    FormUtils.autoInitModalForms();
                }, 100);
                return;
            }

            // 모든 모달에 대해 shown.bs.modal 이벤트 리스너 등록
            document.addEventListener('shown.bs.modal', function (event) {
                const modal = event.target;
                if (!modal || !modal.classList.contains('modal')) {
                    return;
                }

                const modalId = modal.id;

                // 모달 내부의 DevExtreme 폼 요소 찾기
                setTimeout(() => {
                    // 1. 먼저 저장된 설정이 있으면 그것을 사용 (initModalFields로 등록된 경우)
                    let initCount = 0;
                    if (window._modalFieldConfigs && window._modalFieldConfigs.has(modalId)) {
                        const config = window._modalFieldConfigs.get(modalId);
                        const { fields, pageName, delay } = config;

                        fields.forEach(field => {
                            const { id, type, options = {} } = field;
                            const element = document.getElementById(id);

                            if (!element) {
                                console.warn(`[${pageName}] 모달 필드를 찾을 수 없습니다: ${id}`);
                                return;
                            }

                            try {
                                // 기존 인스턴스가 있으면 제거
                                const instance = $(`#${id}`).dxComponent('instance');
                                if (instance) {
                                    instance.dispose();
                                }

                                switch (type) {
                                    case 'textbox':
                                        FormUtils.initTextBox(`#${id}`, options);
                                        break;
                                    case 'selectbox':
                                        FormUtils.initSelectBox(`#${id}`, options);
                                        break;
                                    case 'datebox':
                                        FormUtils.initDateBox(`#${id}`, options);
                                        break;
                                    case 'numberbox':
                                        FormUtils.initNumberBox(`#${id}`, options);
                                        break;
                                    case 'textarea':
                                        FormUtils.initTextArea(`#${id}`, options);
                                        break;
                                    case 'fileuploader':
                                        FormUtils.initFileUploader(`#${id}`, options);
                                        break;
                                    default:
                                        console.warn(`[${pageName}] 알 수 없는 필드 타입: ${type}`);
                                }
                                initCount++;
                                console.log(`[Modal] 설정 기반 초기화: ${type} - ${id}`);
                            } catch (error) {
                                console.error(`[Modal] 설정 기반 초기화 오류 (${id}):`, error);
                            }
                        });
                    }

                    // 2. 저장된 설정이 없거나 설정에 없는 필드는 자동 감지로 초기화
                    const modalFields = modal.querySelectorAll('[class*="dx-textbox-sm"]:not([data-initialized]), [class*="dx-selectbox-sm"]:not([data-initialized]), [class*="dx-datebox-sm"]:not([data-initialized]), [class*="dx-numberbox-sm"]:not([data-initialized]), [class*="dx-textarea-sm"]:not([data-initialized])');

                    modalFields.forEach(element => {
                        const id = element.id;
                        if (!id) return;

                        // 이미 초기화된 요소는 건너뛰기
                        try {
                            const instance = $(`#${id}`).dxComponent('instance');
                            if (instance) {
                                element.setAttribute('data-initialized', 'true');
                                return; // 이미 초기화됨
                            }
                        } catch (e) {
                            // 인스턴스가 없으면 계속 진행
                        }

                        try {
                            // 클래스로 타입 판단
                            if (element.classList.contains('dx-textbox-sm')) {
                                const placeholder = element.getAttribute('data-placeholder') || element.getAttribute('placeholder') || '';
                                const valueAttr = element.getAttribute('data-value');
                                const value = valueAttr !== null && valueAttr !== '' ? valueAttr : undefined;
                                const disabled = element.hasAttribute('data-disabled') || element.hasAttribute('disabled');
                                const mode = element.getAttribute('data-mode') || '';
                                const options = { placeholder };
                                if (value !== undefined) options.value = value;
                                if (disabled) options.disabled = true;
                                if (mode) options.mode = mode;
                                FormUtils.initTextBox(`#${id}`, options);
                                element.setAttribute('data-initialized', 'true');
                                initCount++;
                                console.log(`[Modal] 자동 초기화: TextBox - ${id}`);
                            } else if (element.classList.contains('dx-selectbox-sm')) {
                                const dataSourceAttr = element.getAttribute('data-source');
                                let dataSource = [];
                                if (dataSourceAttr) {
                                    try {
                                        dataSource = JSON.parse(dataSourceAttr);
                                    } catch (e) {
                                        console.warn(`[Modal] data-source 파싱 오류 (${id}):`, e);
                                    }
                                }
                                const valueAttr = element.getAttribute('data-value');
                                const value = valueAttr !== null && valueAttr !== '' ? valueAttr : null;
                                const placeholder = element.getAttribute('data-placeholder') || element.getAttribute('placeholder') || '';
                                const disabled = element.hasAttribute('data-disabled') || element.hasAttribute('disabled');
                                const options = { dataSource, placeholder };
                                if (value !== null) options.value = value;
                                if (disabled) options.disabled = true;
                                FormUtils.initSelectBox(`#${id}`, options);
                                element.setAttribute('data-initialized', 'true');
                                initCount++;
                                console.log(`[Modal] 자동 초기화: SelectBox - ${id}`);
                            } else if (element.classList.contains('dx-datebox-sm')) {
                                const valueAttr = element.getAttribute('data-value');
                                const dateValue = valueAttr ? new Date(valueAttr) : null;
                                FormUtils.initDateBox(`#${id}`, { value: dateValue });
                                element.setAttribute('data-initialized', 'true');
                                initCount++;
                                console.log(`[Modal] 자동 초기화: DateBox - ${id}`);
                            } else if (element.classList.contains('dx-numberbox-sm')) {
                                const valueAttr = element.getAttribute('data-value');
                                const numValue = valueAttr ? parseFloat(valueAttr) : null;
                                FormUtils.initNumberBox(`#${id}`, { value: numValue });
                                element.setAttribute('data-initialized', 'true');
                                initCount++;
                                console.log(`[Modal] 자동 초기화: NumberBox - ${id}`);
                            } else if (element.classList.contains('dx-textarea-sm')) {
                                const valueAttr = element.getAttribute('data-value');
                                const value = valueAttr !== null ? valueAttr : '';
                                const height = element.getAttribute('data-height') ? parseInt(element.getAttribute('data-height')) : 60;
                                FormUtils.initTextArea(`#${id}`, { value, height });
                                element.setAttribute('data-initialized', 'true');
                                initCount++;
                                console.log(`[Modal] 자동 초기화: TextArea - ${id}`);
                            }
                        } catch (error) {
                            console.error(`[Modal] 자동 초기화 오류 (${id}):`, error);
                        }
                    });

                    if (initCount > 0) {
                        console.log(`[Modal] DevExtreme 폼 초기화 완료: ${initCount}개 필드 (모달: ${modalId})`);
                    }
                }, 150);
            }, true); // 캡처 단계에서 실행하여 모든 모달에 적용
        },

        /**
         * SPA 환경에서 페이지 로드 시 자동으로 DevExtreme 폼 초기화
         * DOM에서 자동으로 DevExtreme 폼 요소를 찾아서 초기화
         * @param {string} pageName - 페이지 이름 (로그용)
         * @param {number} delay - 초기화 지연 시간 (ms)
         */
        autoInitForms(pageName = 'Page', delay = 150) {
            // 라이브러리 확인 없이 바로 실행 (이미 로드되어 있다고 가정)
            if (typeof window.$ === 'undefined' || typeof window.DevExpress === 'undefined') {
                // 라이브러리가 없으면 대기 후 재시도
                setTimeout(() => {
                    this.autoInitForms(pageName, delay);
                }, 100);
                return;
            }

            setTimeout(() => {
                // 검색 필드 자동 초기화 (dx-textbox-sm, dx-selectbox-sm 등의 클래스를 가진 요소)
                const searchFields = document.querySelectorAll('#main-content [class*="dx-textbox-sm"], #main-content [class*="dx-selectbox-sm"], #main-content [class*="dx-datebox-sm"], #main-content [class*="dx-numberbox-sm"], #main-content [class*="dx-textarea-sm"]');

                let initCount = 0;

                searchFields.forEach(element => {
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
                            this.initTextBox(`#${id}`, { placeholder });
                            initCount++;
                            console.log(`[${pageName}] 자동 초기화: TextBox - ${id}`);
                        } else if (element.classList.contains('dx-selectbox-sm')) {
                            // data-source 속성에서 데이터 소스 가져오기
                            const dataSourceAttr = element.getAttribute('data-source');
                            let dataSource = [];
                            if (dataSourceAttr) {
                                try {
                                    dataSource = JSON.parse(dataSourceAttr);
                                } catch (e) {
                                    console.warn(`[${pageName}] data-source 파싱 오류 (${id}):`, e);
                                }
                            }
                            const value = element.getAttribute('data-value') || null;
                            const placeholder = element.getAttribute('data-placeholder') || element.getAttribute('placeholder') || '';
                            this.initSelectBox(`#${id}`, { dataSource, value, placeholder });
                            initCount++;
                            console.log(`[${pageName}] 자동 초기화: SelectBox - ${id}`);
                        } else if (element.classList.contains('dx-datebox-sm')) {
                            const value = element.getAttribute('data-value');
                            const dateValue = value ? new Date(value) : null;
                            this.initDateBox(`#${id}`, { value: dateValue });
                            initCount++;
                            console.log(`[${pageName}] 자동 초기화: DateBox - ${id}`);
                        } else if (element.classList.contains('dx-numberbox-sm')) {
                            const value = element.getAttribute('data-value');
                            const numValue = value ? parseFloat(value) : null;
                            this.initNumberBox(`#${id}`, { value: numValue });
                            initCount++;
                            console.log(`[${pageName}] 자동 초기화: NumberBox - ${id}`);
                        } else if (element.classList.contains('dx-textarea-sm')) {
                            const value = element.getAttribute('data-value') || '';
                            const height = element.getAttribute('data-height') ? parseInt(element.getAttribute('data-height')) : 60;
                            this.initTextArea(`#${id}`, { value, height });
                            initCount++;
                            console.log(`[${pageName}] 자동 초기화: TextArea - ${id}`);
                        }
                    } catch (error) {
                        console.error(`[${pageName}] 자동 초기화 오류 (${id}):`, error);
                    }
                });

                if (initCount > 0) {
                    console.log(`[${pageName}] DevExtreme 폼 자동 초기화 완료: ${initCount}개 필드`);
                }
            }, delay);
        }
    };

    /**
   * 중첩 모달 레이어 관리 공통 함수
   * 모달 위에 모달을 띄울 때 올바른 레이어 순서를 유지
   * 레이어 순서: 부모 오버레이(1040) > 부모 모달(1055) > 자식 오버레이(1060) > 자식 모달(1065)
   * 
   * @param {string} childModalId - 자식 모달 ID
   * @param {string} parentModalId - 부모 모달 ID (선택사항, 자동 감지 가능)
   * @param {Object} options - 옵션
   * @param {boolean} options.preventParentClose - 부모 모달이 닫히는 것을 막을지 여부 (기본: true)
   */
    function setupNestedModal(childModalId, parentModalId = null, options = {}) {
        const {
            preventParentClose = true
        } = options;

        var chk_chid_style = 0;
        document.querySelectorAll('style').forEach(x => {
            if (x.innerHTML.indexOf('.modal-p1-child') != -1) {
                chk_chid_style++;
            }
        });
        if (chk_chid_style == 0) {
            var chid_style = document.createElement('style');
            chid_style.innerHTML = '.modal.modal-p1-child { z-index: 1065 !important; } .modal.modal-p2-child { z-index: 1075 !important; } .modal.modal-p3-child { z-index: 1085 !important; }';

            document.documentElement.appendChild(chid_style);
        }

        const childModal = document.getElementById(childModalId);
        if (!childModal) {
            console.warn(`[PageUtils] 자식 모달을 찾을 수 없습니다: ${childModalId}`);
            return;
        }

        // 부모 모달 자동 감지
        let parentModal = null;
        if (parentModalId) {
            if (parentModalId.indexOf(".dx-") != -1) {
                parentModal = document.querySelector(parentModalId);
            }
            else {
                parentModal = document.getElementById(parentModalId);
            }
        } else {
            // 현재 열려있는 모달 중 가장 최근 것을 부모로 간주
            const openModals = document.querySelectorAll('.modal.show');
            if (openModals.length > 0) {
                // 자식 모달이 아닌 모달을 부모로 선택
                openModals.forEach(modal => {
                    if (modal.id !== childModalId && modal.id) {
                        parentModal = modal;
                    }
                });
            }
        }

        if (!parentModal) {
            console.warn(`[PageUtils] 부모 모달을 찾을 수 없습니다.`);
            return;
        }

        // z-index 상수 정의
        // 자식 오버레이는 부모 모달 위에 와야 함
        const Z_INDEX = {
            PARENT_BACKDROP: 1040,
            PARENT_MODAL: 1055,
            CHILD_BACKDROP: 1060,  // 부모 모달(1055) 위에
            CHILD_MODAL: 1065       // 자식 오버레이(1060) 위에
        };

        // 레이어 순서 조정 함수
        function adjustLayers() {
            // 부모 모달이 열려있는지 확인
            if (!parentModal.classList.contains('show')) {
                return;
            }

            // 모든 backdrop 찾기
            const allBackdrops = document.querySelectorAll('.modal-backdrop');

            if (allBackdrops.length >= 2) {
                // 첫 번째 backdrop은 부모 모달용
                allBackdrops[0].style.zIndex = Z_INDEX.PARENT_BACKDROP;
                // 두 번째 backdrop은 자식 모달용
                allBackdrops[1].style.zIndex = Z_INDEX.CHILD_BACKDROP;
            } else if (allBackdrops.length === 1) {
                // backdrop이 하나만 있으면 자식 모달용으로 설정
                allBackdrops[0].style.zIndex = Z_INDEX.CHILD_BACKDROP;
            }

            // 부모 모달 z-index 설정
            parentModal.style.zIndex = Z_INDEX.PARENT_MODAL;

            // 자식 모달 z-index 설정
            childModal.style.zIndex = Z_INDEX.CHILD_MODAL;
        }

        // 자식 모달이 열리기 전
        childModal.addEventListener('show.bs.modal', function (e) {
            if (parentModal.classList.contains('show')) {
                // 부모 모달의 backdrop 유지
                //const existingBackdrops = document.querySelectorAll('.modal-backdrop');
                //existingBackdrops.forEach((backdrop) => {
                //    backdrop.style.zIndex = Z_INDEX.PARENT_BACKDROP;
                //});
            }
        });

        // 자식 모달이 표시된 후
        childModal.addEventListener('shown.bs.modal', function (e) {
            if (parentModal.classList.contains('show')) {
                adjustLayers();
            }
            var thisModal = bootstrap.Modal.getInstance(childModal);
            if (thisModal && window['showed_modals']) {
                $(thisModal._backdrop._element).addClass('modal-p' + window['showed_modals'].length + '-child');
            }
        });

        // 자식 모달이 닫힐 때
        childModal.addEventListener('hide.bs.modal', function (e) {
            if (parentModal.classList.contains('show')) {
                // 부모 모달의 backdrop 복원
                const remainingBackdrop = document.querySelector('.modal-backdrop');
                if (remainingBackdrop) {
                    remainingBackdrop.style.zIndex = Z_INDEX.PARENT_BACKDROP;
                }
            }
        });

        // 자식 모달이 완전히 닫힌 후
        childModal.addEventListener('hidden.bs.modal', function (e) {
            if (parentModal.classList.contains('show')) {
                const parentBackdrop = document.querySelector('.modal-backdrop');
                if (parentBackdrop) {
                    parentBackdrop.style.zIndex = Z_INDEX.PARENT_BACKDROP;
                }
                parentModal.style.zIndex = Z_INDEX.PARENT_MODAL;
            }
        });

        // 부모 모달이 닫히려고 할 때 자식 모달이 열려있으면 막기
        if (preventParentClose) {
            parentModal.addEventListener('hide.bs.modal', function (e) {
                if (childModal.classList.contains('show') && !childModal.getAttribute('class').match(/cfm\-modals|msg\-modals|toast\-modals/gi)) { // YesOrNo, MsgBox, Toast 메세지 모달 류는 모달 닫히게 해야함.
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                }
            });
        }

        if (parentModalId) {
            // 전체 오픈된 모달..
            window['showed_modals'] = document.querySelectorAll('.modal.show');
            $(childModal).addClass('modal-p' + window['showed_modals'].length + '-child');
            setTimeout(() => {
                
            }, 500);
        }

        console.log(`[PageUtils] 중첩 모달 설정 완료: ${childModalId} (부모: ${parentModal.id || '자동 감지'})`);
    }

    // Public API
    return {
        waitForLibraries,
        createGridInitializer,
        initModal,
        createModalTableInitializer,
        initPage,
        FormUtils,
        setupNestedModal
    };
})();

// 전역으로 노출
window.PageUtils = PageUtils;

// SPA 환경에서 모달 폼 자동 초기화 설정 (페이지 로드 시 자동 실행)
if (typeof window !== 'undefined') {
    // DOMContentLoaded 또는 즉시 실행
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            if (window.PageUtils && window.PageUtils.FormUtils) {
                //window.PageUtils.FormUtils.autoInitModalForms();
            }
        });
    } else {
        // 이미 로드된 경우 즉시 실행
        if (window.PageUtils && window.PageUtils.FormUtils) {
            //window.PageUtils.FormUtils.autoInitModalForms();
        }
    }

    // SPA 페이지 전환 시에도 실행되도록 main.js에서 호출
    // main.js의 loadPage 함수에서 호출됨
}

