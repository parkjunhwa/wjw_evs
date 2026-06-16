/**
 * 페이지 초기화 통합 관리 시스템
 * 
 * 모든 페이지의 초기화를 일관되게 관리하는 통합 시스템입니다.
 * 
 * 주요 기능:
 * - 표준화된 네이밍 컨벤션 기반 자동 감지
 * - 모든 페이지에 동일한 타이밍 적용 (50ms, 150ms, 300ms)
 * - 중복 실행 방지
 * - 확장 가능한 구조
 * - 통합 관리로 유지보수 용이
 * 
 * 사용법:
 * - 각 페이지에서 표준 네이밍으로 함수만 정의하면 자동으로 작동
 * - 추가 타이밍 조정이나 중복 코드 불필요
 * 
 * @module PageInitializer
 */

const PageInitializer = (function () {
    'use strict';

    // 초기화 설정 (모든 페이지에 통일 적용)
    const CONFIG = {
        // 재시도 설정
        maxRetries: 20,
        retryDelay: 100,

        // 타이밍 설정 (모든 페이지에 동일하게 적용 - 통합 관리)
        scriptExecutionDelay: 50,       // 스크립트 실행 후 즉시 시도
        initializationDelay: 150,       // 주요 초기화 시도 (표준)
        fallbackDelay: 300,             // 폴백 초기화 (늦게 등록된 함수 대비)

        // 함수명 패턴 (표준 네이밍 컨벤션)
        functionNamePatterns: {
            grid: 'init{PageName}Grid',    // 예: initSystemCommonCodeGrid
            modal: 'init{PageName}Modal',  // 예: initSystemCommonCodeModal
            page: 'init{PageName}'         // 예: initSystemCommonCode
        }
    };

    /**
     * 페이지명에서 함수명 생성 (표준화된 네이밍 컨벤션)
     * 예: system-common-code.html -> SystemCommonCode
     */
    function generatePageNameFromUrl(url) {
        const pageNameWithHyphens = url.replace('.html', '');
        return pageNameWithHyphens
            .split(/[^a-zA-Z0-9]+/)
            .filter(w => w.length > 0)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join('');
    }

    /**
     * 페이지명에서 가능한 모든 함수명 조합 생성
     */
    function generatePossibleFunctionNames(url, type = 'Grid') {
        const pageName = url.replace('.html', '').replace(/[^a-zA-Z0-9]/g, '');
        const pageNameWithHyphens = url.replace('.html', '');
        const camelCaseName = generatePageNameFromUrl(url);

        // 첫 단어만 사용
        const firstWord = pageNameWithHyphens.split(/[^a-zA-Z0-9]+/)[0];
        const firstWordCapitalized = firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();

        // 마지막 단어만 사용 (예: common-code-management -> Management)
        const words = pageNameWithHyphens.split(/[^a-zA-Z0-9]+/).filter(w => w.length > 0);
        const lastWord = words.length > 0 ? words[words.length - 1] : '';
        const lastWordCapitalized = lastWord ? lastWord.charAt(0).toUpperCase() + lastWord.slice(1).toLowerCase() : '';

        // 첫 단어 + 마지막 단어 조합 (예: customer-management -> CustomerManagement)
        const firstLastCombination = words.length >= 2
            ? firstWordCapitalized + lastWordCapitalized
            : '';

        // 모든 단어 조합 생성
        const capitalizedWords = words.map(word =>
            word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        );

        const wordCombinations = [];
        for (let i = 1; i <= capitalizedWords.length; i++) {
            wordCombinations.push(capitalizedWords.slice(0, i).join(''));
        }

        // 표준화된 함수명 목록 생성 (우선순위 순서)
        const functionNames = [
            // 1순위: CamelCase 전체 이름 (가장 표준)
            `init${camelCaseName}${type}`,
            // 2순위: 첫 단어만 사용 (customer-management -> initCustomerGrid)
            `init${firstWordCapitalized}${type}`,
            // 3순위: 첫 단어 + 마지막 단어 (customer-management -> initCustomerManagementGrid)
            firstLastCombination ? `init${firstLastCombination}${type}` : null,
            // 4순위: 마지막 단어만 사용
            lastWordCapitalized ? `init${lastWordCapitalized}${type}` : null,
            // 5순위: 하이픈 제거 후 전체 이름
            `init${pageName.charAt(0).toUpperCase() + pageName.slice(1)}${type}`,
            // 6순위: 모든 단어 조합
            ...wordCombinations.map(combo => `init${combo}${type}`)
        ].filter(fn => fn !== null); // null 제거

        return [...new Set(functionNames)];
    }

    /**
     * 페이지와 관련된 모든 초기화 함수 찾기
     * 우선순위: 표준 함수명 > 키워드 매칭
     */
    function findPageInitializationFunctions(url) {
        const pageNameWithHyphens = url.replace('.html', '');
        const pageKeywords = pageNameWithHyphens.split(/[^a-zA-Z0-9]+/).filter(w => w.length > 0).map(w => w.toLowerCase());

        // 1순위: 표준 함수명 생성 (CamelCase 기반)
        const standardFunctions = [
            ...generatePossibleFunctionNames(url, 'Grid'),
            ...generatePossibleFunctionNames(url, 'Modal'),
            ...generatePossibleFunctionNames(url, '')
        ];

        // 표준 함수명 중 실제 존재하는 함수 (우선순위 순서 유지)
        const existingStandardFunctions = [];
        for (const fn of standardFunctions) {
            if (typeof window[fn] === 'function') {
                existingStandardFunctions.push(fn);
            }
        }

        // 표준 함수를 찾았으면 그것만 반환 (우선순위)
        if (existingStandardFunctions.length > 0) {
            return existingStandardFunctions;
        }

        // 2순위: 키워드 매칭 (표준 함수를 찾지 못한 경우)
        const allInitFunctions = Object.keys(window).filter(k =>
            k.startsWith('init') &&
            typeof window[k] === 'function'
        );

        // Grid/Table 관련 함수
        const gridFunctions = allInitFunctions.filter(fn =>
            fn.includes('Grid') || fn.includes('Table')
        );

        // 페이지명과 관련된 함수 찾기 (키워드 매칭)
        // 첫 번째 키워드와 매칭되는 함수를 우선적으로 찾음
        const matchingFunctions = [];

        // 첫 번째 키워드로 시작하는 함수 우선 찾기
        if (pageKeywords.length > 0) {
            const firstKeyword = pageKeywords[0];
            const firstKeywordMatches = gridFunctions.filter(fn => {
                const fnLower = fn.toLowerCase();
                return fnLower.includes(firstKeyword) && (
                    fnLower.includes('grid') || fnLower.includes('table')
                );
            });
            matchingFunctions.push(...firstKeywordMatches);
        }

        // 나머지 키워드로 매칭되는 함수 찾기
        const otherMatches = gridFunctions.filter(fn => {
            const fnLower = fn.toLowerCase();
            return pageKeywords.some(keyword => fnLower.includes(keyword)) &&
                !matchingFunctions.includes(fn);
        });
        matchingFunctions.push(...otherMatches);

        return matchingFunctions;
    }

    // 실행된 함수 추적 (중복 실행 방지) - URL별로 관리
    const executedFunctions = new Map(); // url -> Set of functionNames

    /**
     * 초기화 함수 실행 (안전하게, 중복 실행 방지)
     */
    function executeInitializationFunction(functionName, url) {
        if (typeof window[functionName] !== 'function') {
            return false;
        }

        // URL별 실행 기록 관리
        if (!executedFunctions.has(url)) {
            executedFunctions.set(url, new Set());
        }
        const urlExecutedFunctions = executedFunctions.get(url);

        // 이미 실행된 함수는 다시 실행하지 않음 (같은 페이지 로드 내에서)
        if (urlExecutedFunctions.has(functionName)) {
            return true; // 이미 실행됨
        }

        try {
            window[functionName]();
            urlExecutedFunctions.add(functionName);
            // 성공 로그는 개발 모드에서만 출력 (프로덕션에서는 주석 처리 가능)
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                // 성공 로그는 개발 모드에서만 출력 (프로덕션에서는 주석 처리 가능)
                // 개발 중에는 로그를 확인하여 초기화가 제대로 되는지 확인 가능
                if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.search.includes('debug=true')) {
                    console.log(`[PageInitializer] ✅ 초기화 함수 실행 성공: ${functionName} (${url})`);
                }
            }

            return true;
        } catch (e) {
            console.warn(`[PageInitializer] ❌ 초기화 함수 ${functionName} 실행 중 오류:`, e);
            return false;
        }
    }

    /**
     * 페이지 초기화 실행 (통합 관리)
     */
    function initializePage(url, retryCount = 0) {
        if (retryCount >= CONFIG.maxRetries) {
            if (retryCount === CONFIG.maxRetries) {
                // 최대 재시도 횟수에 도달했을 때만 경고 (중복 경고 방지)
                console.warn(`[PageInitializer] ⚠️ 페이지 초기화 실패 (최대 재시도 횟수 초과): ${url}`);
                const availableFunctions = Object.keys(window).filter(k => k.startsWith('init') && typeof window[k] === 'function');
                const pageName = generatePageNameFromUrl(url);
                const expectedFunctionName = `init${pageName}Grid`;
                console.log(`[PageInitializer] 예상 함수명: ${expectedFunctionName}`);
                if (availableFunctions.length > 0) {
                    console.log(`[PageInitializer] 사용 가능한 함수:`, availableFunctions);
                    // 예상 함수명과 유사한 함수 찾기
                    const pageNameLower = url.replace('.html', '').toLowerCase().replace(/-/g, '');
                    const similarFunctions = availableFunctions.filter(fn => {
                        const fnLower = fn.toLowerCase();
                        return pageNameLower.split('').some(char => fnLower.includes(char)) ||
                            fnLower.includes(pageNameLower.substring(0, Math.min(5, pageNameLower.length)));
                    });
                    if (similarFunctions.length > 0) {
                        console.log(`[PageInitializer] 💡 유사한 함수 발견:`, similarFunctions);
                    }
                }
            }
            return false;
        }

        // 초기화 함수 찾기
        const initFunctions = findPageInitializationFunctions(url);

        if (initFunctions.length === 0) {
            // 함수를 찾지 못한 경우 재시도 (조용히)
            if (retryCount < CONFIG.maxRetries) {
                setTimeout(() => {
                    initializePage(url, retryCount + 1);
                }, CONFIG.retryDelay);
            }
            return false;
        }

        // 모든 초기화 함수 실행 (중복 제거, 우선순위 순서 유지)
        let successCount = 0;
        const uniqueFunctions = [...new Set(initFunctions)]; // 중복 제거

        uniqueFunctions.forEach(fn => {
            if (executeInitializationFunction(fn, url)) {
                successCount++;
            }
        });

        // 성공한 경우 true 반환 (재시도 불필요)
        if (successCount > 0) {
            return true;
        }

        // 실행 실패 시 재시도
        if (retryCount < CONFIG.maxRetries) {
            setTimeout(() => {
                initializePage(url, retryCount + 1);
            }, CONFIG.retryDelay);
            return false;
        }

        return false;
    }

    /**
     * SPA 환경에서 페이지 초기화 (타이밍 보장)
     * 중복 실행 방지를 위한 플래그 사용
     * 모든 페이지에 동일한 타이밍 적용
     */
    const initializationFlags = new Map();

    function initializePageWithTiming(url, options = {}) {
        const {
            scriptExecutionDelay = CONFIG.scriptExecutionDelay,
            initializationDelay = CONFIG.initializationDelay,
            fallbackDelay = CONFIG.fallbackDelay
        } = options;

        // 이미 초기화 중이면 중복 실행 방지
        const flagKey = url;
        if (initializationFlags.get(flagKey)) {
            return;
        }
        initializationFlags.set(flagKey, true);

        let hasSuccess = false;

        // 1단계: 스크립트 실행 후 즉시 시도
        setTimeout(() => {
            if (initializePage(url, 0)) {
                hasSuccess = true;
            }
        }, scriptExecutionDelay);

        // 2단계: 초기화 지연 후 시도 (주요 시도) - 모든 페이지에 동일한 타이밍
        setTimeout(() => {
            if (initializePage(url, 0)) {
                hasSuccess = true;
            }
            // 성공했어도 폴백은 실행 (안전장치)
        }, initializationDelay);

        // 3단계: 폴백 시도 (늦게 등록된 함수 대비) - 모든 페이지에 동일한 타이밍
        setTimeout(() => {
            initializePage(url, 0);
            // 초기화 완료 후 플래그 해제
            setTimeout(() => {
                initializationFlags.delete(flagKey);
            }, 1000);
        }, fallbackDelay);
    }

    /**
     * 실행 기록 초기화 (페이지 전환 시)
     */
    function clearExecutionHistory(url) {
        if (url) {
            // 특정 URL의 실행 기록만 제거
            executedFunctions.delete(url);
        } else {
            // 모든 실행 기록 제거
            executedFunctions.clear();
        }
    }

    // Public API
    return {
        /**
         * 페이지 초기화 실행
         * @param {string} url - 페이지 URL
         * @param {object} options - 옵션 (타이밍 등)
         */
        initialize: function (url, options) {
            // 이전 실행 기록 제거 (새로운 페이지 로드)
            clearExecutionHistory(url);
            initializePageWithTiming(url, options);
        },

        /**
         * 즉시 초기화 시도 (재시도 없음)
         */
        initializeOnce: function (url) {
            return initializePage(url, 0);
        },

        /**
         * 페이지명에서 표준 함수명 생성
         * @param {string} url - 페이지 URL
         * @param {string} type - 함수 타입 ('Grid', 'Modal', '')
         * @returns {string} 생성된 함수명
         * 
         * 예시:
         * generateFunctionName('system-common-code.html', 'Grid')
         * => "initSystemCommonCodeGrid"
         */
        generateFunctionName: function (url, type = 'Grid') {
            const pageName = generatePageNameFromUrl(url);
            return `init${pageName}${type}`;
        },

        /**
         * 설정 가져오기
         */
        getConfig: function () {
            return { ...CONFIG };
        },

        /**
         * 설정 변경
         */
        setConfig: function (newConfig) {
            Object.assign(CONFIG, newConfig);
        },

        /**
         * 실행 기록 초기화
         */
        clearHistory: function (url) {
            clearExecutionHistory(url);
        }
    };
})();

// 전역으로 노출
window.PageInitializer = PageInitializer;
