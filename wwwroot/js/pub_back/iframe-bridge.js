/**
 * iframe 컨텐츠 페이지에서 발생한 네비게이션(<a>, <form>)을
 * 부모 창의 Router로 위임하여 탭/사이드바/히스토리 상태를 일관되게 유지한다.
 */
(function () {
    'use strict';

    function isInIframe() {
        try {
            return window.self !== window.top;
        } catch (e) {
            return true;
        }
    }

    if (!isInIframe()) return;

    function shouldIgnoreLink(link, href) {
        if (!link || !href) return true;
        if (link.hasAttribute('data-spa-exclude')) return true;
        if (link.hasAttribute('download')) return true;
        const target = link.getAttribute('target');
        if (target && target !== '_self') return true;
        if (/^(https?:|mailto:|tel:|javascript:)/.test(href)) return true;
        if (href.startsWith('#') && !href.startsWith('#!')) return true;
        return false;
    }

    function normalizeTarget(href) {
        let targetUrl = href;
        if (targetUrl.startsWith('/')) targetUrl = targetUrl.substring(1);
        // 전체 경로면 파일명만
        if (targetUrl.includes('/')) targetUrl = targetUrl.split('/').pop() || targetUrl;
        return targetUrl;
    }

    document.addEventListener(
        'click',
        function (e) {
            const link = e.target.closest('a[href]');
            if (!link) return;

            const href = link.getAttribute('href');
            if (shouldIgnoreLink(link, href)) return;

            // 상대 경로 링크는 모두 SPA로 처리 (조건 완화)
            const isHtmlFile = href.endsWith('.html') || href === 'index.html';
            const isRelativePath = !href.startsWith('http') && !href.startsWith('//') && !href.startsWith('mailto:') && !href.startsWith('tel:') && !href.startsWith('javascript:');
            const hasPath = href.includes('/');

            // HTML 파일이 아니고 상대 경로도 아니면 기본 동작 유지
            if (!isHtmlFile && !isRelativePath && !hasPath) {
                return;
            }

            // Router가 없으면 잠시 대기 후 재시도
            if (!window.parent || !window.parent.Router || !window.parent.Router.navigate) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();

                // Router가 로드될 때까지 최대 1초 대기
                let retries = 0;
                const maxRetries = 20;
                function waitForRouter() {
                    if (window.parent && window.parent.Router && window.parent.Router.navigate) {
                        const target = normalizeTarget(href);
                        window.parent.Router.navigate(target, { pushState: true, skipAnimation: false });
                    } else if (retries < maxRetries) {
                        retries++;
                        setTimeout(waitForRouter, 100);
                    } else {
                        // Router를 찾을 수 없으면 기본 동작으로 복구 (SPA 해제)
                        console.warn('[iframe-bridge] Router를 찾을 수 없습니다. 기본 네비게이션으로 진행합니다.');
                        const linkClone = link.cloneNode(true);
                        link.parentNode.replaceChild(linkClone, link);
                        linkClone.click();
                    }
                }
                waitForRouter();
                return;
            }

            const target = normalizeTarget(href);
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            window.parent.Router.navigate(target, { pushState: true, skipAnimation: false });
        },
        true
    );

    document.addEventListener(
        'submit',
        function (e) {
            const form = e.target;
            if (!form || form.tagName !== 'FORM') return;
            if (form.hasAttribute('data-spa-exclude')) return;

            const action = form.getAttribute('action');
            if (!action) return;
            if (/^(https?:|mailto:|tel:)/.test(action)) return;

            // 상대 경로 form은 모두 SPA로 처리 (조건 완화)
            const isHtmlFile = action.endsWith('.html') || action === 'index.html';
            const isRelativePath = !action.startsWith('http') && !action.startsWith('//') && !action.startsWith('mailto:') && !action.startsWith('tel:');
            const hasPath = action.includes('/');

            if (!isHtmlFile && !isRelativePath && !hasPath) {
                return;
            }

            // Router가 없으면 잠시 대기 후 재시도
            if (!window.parent || !window.parent.Router || !window.parent.Router.navigate) {
                e.preventDefault();
                e.stopPropagation();

                // Router가 로드될 때까지 최대 1초 대기
                let retries = 0;
                const maxRetries = 20;
                function waitForRouter() {
                    if (window.parent && window.parent.Router && window.parent.Router.navigate) {
                        const target = normalizeTarget(action);
                        window.parent.Router.navigate(target, { pushState: true, skipAnimation: false });
                    } else if (retries < maxRetries) {
                        retries++;
                        setTimeout(waitForRouter, 100);
                    } else {
                        // Router를 찾을 수 없으면 기본 동작으로 복구 (SPA 해제)
                        console.warn('[iframe-bridge] Router를 찾을 수 없습니다. 기본 form 제출로 진행합니다.');
                        const formClone = form.cloneNode(true);
                        form.parentNode.replaceChild(formClone, form);
                        formClone.submit();
                    }
                }
                waitForRouter();
                return;
            }

            const target = normalizeTarget(action);
            e.preventDefault();
            e.stopPropagation();
            window.parent.Router.navigate(target, { pushState: true, skipAnimation: false });
        },
        true
    );
})();


