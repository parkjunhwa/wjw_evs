//언어별 JS 파일 불러오기
var plugin_path = $('script:last').attr('src').replace(/[^\/]*\.js/, '');

if (!$.isFunction($.fn.plugin_name)) {
    //국가별 언어 정보 JS
    $.ajax({ async: false, type: 'GET', dataType: 'script', url: plugin_path + 'lang.ko.js' });
    $.ajax({ async: false, type: 'GET', dataType: 'script', url: plugin_path + 'lang.en.js' });
    $.ajax({ async: false, type: 'GET', dataType: 'script', url: plugin_path + 'lang.ja.js' });
    $.ajax({ async: false, type: 'GET', dataType: 'script', url: plugin_path + 'lang.zh.js' });

    //국가별 메세지 정보 JS
    $.ajax({ async: false, type: 'GET', dataType: 'script', url: plugin_path + 'messages.en.js' });
    $.ajax({ async: false, type: 'GET', dataType: 'script', url: plugin_path + 'messages.ja.js' });
    $.ajax({ async: false, type: 'GET', dataType: 'script', url: plugin_path + 'messages.zh.js' });
}

//언어 전역변수
var data_lang = {};
var message_lang = {};
var gLangCode = '';
var wbLangCode = navigator.language.substr(0, 2);  //브라우저 언어

//한국어 추가
if (data_lang.ko !== undefined) delete data_lang.ko;
data_lang.ko = lang_ko;

//영어 추가
if (data_lang.en !== undefined) delete data_lang.en;
if (message_lang.en !== undefined) delete message_lang.en;
data_lang.en = lang_en;
message_lang.en = messages_en;

//일본어 추가
if (data_lang.ja !== undefined) delete data_lang.ja;
if (message_lang.ja !== undefined) delete message_lang.ja;
data_lang.ja = lang_ja;
message_lang.ja = messages_ja;

//중국어 추가
if (data_lang.zh !== undefined) delete data_lang.zh;
if (message_lang.zh !== undefined) delete message_lang.zh;
data_lang.zh = lang_zh;
message_lang.zh = messages_zh;

//로컬스토리지 언어코드 체크
gLangCode = localStorage.getItem('gLangCode');

//로컬스토리지 언어코드에 값이 없으면 브라우저 언어 세팅
if (isEmpty(gLangCode)) {
    gLangCode = wbLangCode; //브라우저 언어
    localStorage.setItem('gLangCode', gLangCode);
}

//데브익스프레스 언어 세팅
Globalize.locale(gLangCode);
