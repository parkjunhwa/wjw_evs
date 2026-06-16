/**
 * 컨텐츠 페이지(iframe 내부용)가 최상위로 직접 열렸을 때,
 * 쉘 페이지(index.html)로 리다이렉트하여 동일한 구조(헤더/사이드바/탭/라우터)를 보장한다.
 *
 * URL 규칙: index.html?page=<content-page>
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

    // iframe 내부면 컨텐츠로 정상 동작
    if (isInIframe()) return;

    const page = (window.location.pathname.split('/').pop() || '').trim();
    if (!page || page === 'index.html' || page === '/' || page === 'login.html') return;

    // index.html?page=... 로 이동 (history 오염 방지)
    const target = `index.html?page=${encodeURIComponent(page)}`;
    window.location.replace(target);
})();


