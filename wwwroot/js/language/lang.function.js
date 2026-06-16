//HTML 언어변환
function setLanguage() {
    if (isEmpty(gLangCode)) {
        gLangCode = wbLangCode; //브라우저 언어
        localStorage.setItem('gLangCode', gLangCode);
    }

    $('[data-lang]').each(function () {
        var $this = $(this);

        var Val = data_lang[gLangCode][$this.data('lang')];

        if (isEmpty(Val)) Val = $this.data('lang');

        $this.html(Val);
    });

    //현재 언어 세팅
    $("#selectLang").val(gLangCode).prop("selected", true);
}

function setLanguageForTag(sTag) {
    if (isEmpty(gLangCode)) {
        gLangCode = wbLangCode; //브라우저 언어
        localStorage.setItem('gLangCode', gLangCode);
    }

    $(sTag + '[data-lang]').each(function () {
        var $this = $(this);

        var Val = data_lang[gLangCode][$this.data('lang')];

        if (isEmpty(Val)) Val = $this.data('lang');

        $this.html(Val);
    });

    //현재 언어 세팅
    $("#selectLang").val(gLangCode).prop("selected", true);
}

//DevExpress 언어변환
function setDxCaption(caption, addTextRight, addTextLeft) {
    if (isEmpty(gLangCode)) {
        gLangCode = wbLangCode; //브라우저 언어
        localStorage.setItem('gLangCode', gLangCode);
    }

    var retVal = data_lang[gLangCode][caption];

    if (isEmpty(retVal)) retVal = caption;
    if (!isEmpty(addTextRight)) retVal = retVal + addTextRight;
    if (!isEmpty(addTextLeft)) retVal = addTextLeft + retVal;

    return retVal;
}

//Message 언어변환
function getMessage(message) {
    if (isEmpty(gLangCode)) {
        gLangCode = wbLangCode; //브라우저 언어
        localStorage.setItem('gLangCode', gLangCode);
    }

    var retVal = "";

    if (gLangCode !== 'ko') {
        retVal = message_lang[gLangCode][message];
    }

    if (isEmpty(retVal)) retVal = message;

    return retVal;
}

function changeLanguage(obj) {
    //로컬스토리지 언어변경
    var lngCode = obj.value;
    localStorage.setItem('gLangCode', lngCode);
    gLangCode = localStorage.getItem('gLangCode');

    document.location.reload();

    obj.value = lngCode;
}
