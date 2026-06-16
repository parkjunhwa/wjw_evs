/**
 * 메인 JavaScript 파일
 * 공통 기능 및 초기화 (DevExtreme 위젯 기반)
 */

const App = (function () {
    'use strict';

    function isInIframe() {
        try {
            return window.self !== window.top;
        } catch (e) {
            // cross-origin 등으로 접근 불가한 경우 iframe으로 간주
            return true;
        }
    }

    function init() {
        // AppInitializer가 있으면 초기화는 AppInitializer에서 처리
        // 여기서는 유틸리티 함수만 제공
        if (window.AppInitializer) {
            return;
        }
    }

    function loadPage(url, pushState, skipAnimation) {
        if (window.Router && window.Router.navigate) {
            window.Router.navigate(url, {
                pushState: pushState !== false,
                skipAnimation: skipAnimation === true
            });
            return;
        }

        console.error('[App] Router가 없습니다.');
    }

    function updateDevExtremeComponents() {
        // iframe 기반에서는 iframe 내부에서 DevExtreme 초기화가 처리됨
        // 필요시 iframe 내부 컴포넌트 업데이트 로직 추가 가능
    }

    function showToast(message, type = 'info') {
        if (window.DevExpress && window.DevExpress.ui && window.DevExpress.ui.notify) {
            window.DevExpress.ui.notify(message, type || 'info', 3000);
        }
    }

    function showConfirm(title, message, onConfirm, onCancel) {
        if (window.$ && window.$.fn.dxPopup) {
            const popup = $('<div>').dxPopup({
                title: title,
                contentTemplate: function () {
                    return $('<div>').text(message);
                },
                showTitle: true,
                width: 400,
                height: 'auto',
                showCloseButton: true,
                toolbarItems: [
                    {
                        location: 'after',
                        widget: 'dxButton',
                        options: {
                            text: '취소',
                            onClick: function () {
                                popup.dxPopup('instance').hide();
                                if (onCancel) onCancel();
                            }
                        }
                    },
                    {
                        location: 'after',
                        widget: 'dxButton',
                        options: {
                            text: '확인',
                            type: 'default',
                            onClick: function () {
                                popup.dxPopup('instance').hide();
                                if (onConfirm) onConfirm();
                            }
                        }
                    }
                ]
            });

            popup.dxPopup('instance').show();
        }
    }

    function formatDate(date, format = 'yyyy-MM-dd') {
        if (!date) return '';
        const d = new Date(date), y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'),
            da = String(d.getDate()).padStart(2, '0'), h = String(d.getHours()).padStart(2, '0'),
            mi = String(d.getMinutes()).padStart(2, '0'), s = String(d.getSeconds()).padStart(2, '0');
        return format.replace('yyyy', y).replace('MM', m).replace('dd', da).replace('HH', h).replace('mm', mi).replace('ss', s);
    }

    function formatNumber(num) {
        return num.toLocaleString();
    }

    // 메뉴검색 추가
    function handleSearch(query) {
        //if (query.trim()) console.log('검색어:', query);
        var keyword = query.trim();
        var res_tbl = $('.header-content #searchResList');

        // 메뉴 depth
        var depth_1 = window.wjw_menus;
        var depth_2 = depth_1.flatMap(x => x.children).filter(x => x);
        var depth_3 = depth_2.flatMap(x => x.children).filter(x => x);

        // 메뉴 depth 에서 검색필터용으로 변환
        var dpt_1_ftr = depth_1.map(x => [x.label, x.href]);
        var dpt_2_ftr = depth_2.map(x => [x.label, x.href]);
        var dpt_3_ftr = depth_3.map(x => [x.label, x.href]);

        // 각 변환된 depth 핕터를 합체, 동시에 href 값이 있는 항목만 세팅.
        var all_depth_filter = dpt_1_ftr.concat(dpt_2_ftr).concat(dpt_3_ftr).filter(x => x[1].match(/[^\#|\s]/gi));

        if (!hasVowel(keyword) || !keyword) {
            $(res_tbl).parent().hide();
            $(res_tbl).html('');
            return;
        }

        // 검색
        var search = all_depth_filter.filter(x => x[0].match(keyword) || x[1].match(keyword));
        if (search.length) {

            $(res_tbl).html('');

            $(search).each(function (a, b) {
                var title = document.createElement('li');
                title.innerHTML = b[0];
                title.setAttribute('data-href', b[1]);
                title.setAttribute('class', 'list-group-item');
                title.style.cursor = 'pointer';
                title.setAttribute('onclick', 'App.search_menu_click(this)');

                $(res_tbl).append(title);
            });

            $(res_tbl).parent().show();
        }
    }

    // 자음필터
    function hasVowel(str) {
        return /[ㄱ-힣a-zA-Z]/i.test(str);
    }

    // 메뉴 검색결과 클릭
    function search_menu_click(obj) {

        gLoadPanelInstance().show();

        var res_tbl = $('.header-content #searchResList');
        $('.header-content #searchInput').val('');
        $(res_tbl).parent().hide();
        $(res_tbl).html('');

        window.Router.navigate($(obj).attr('data-href'), {
            pushState: true,
            skipAnimation: false
        });
    }

    return {
        init,
        showToast,
        showConfirm,
        formatDate,
        formatNumber,
        handleSearch,
        loadPage,
        updateDevExtremeComponents,
        search_menu_click
    };
})();

document.addEventListener('DOMContentLoaded', function () {
    App.init();
});

