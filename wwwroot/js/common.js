const _SessionKey = "LoginSession";
const _SessionOut = "SessionOut";

const _SEARCHST = "R";
const _INSERTST = "C";
const _UPDATEST = "U";
const _DELETEST = "D";

const _vrRequired = 'required';
const _vrPattern = 'pattern';
const _vrCustom = 'custom';
const _vrReset = 'reset';

// 토스트 표시 함수 (전역 함수로 등록)
var showToast_count = 0;
var showToast = function (type, message, title = '', callback = function () { }, delay = 3200) {
    var toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        // Toast 컨테이너가 없으면 생성
        toastContainer = document.createElement('div');
        toastContainer.id = 'toastContainer';
        toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        toastContainer.style.zIndex = 1055;
        document.body.appendChild(toastContainer);
    }

    var icons = {
        primary: 'bi-info-circle',
        success: 'bi-check-circle',
        danger: 'bi-x-circle',
        warning: 'bi-exclamation-triangle',
        info: 'bi-info-circle'
    };
    var titles = {
        success: '성공',
        danger: '오류',
        warning: '경고',
        info: '알림'
    };

    var view_title = !title ? titles[type] : title;

    var toastId = 'toast-' + Date.now();
    var toastHTML = `
        <div id="${toastId}" class="toast-modals toast" role="alert" aria-live="assertive" aria-atomic="true">
          <div class="toast-header" style="font-size: 1rem;">
            <i class="bi ${icons[type]} text-${type} me-2"></i>
            <strong class="me-auto" style="font-size: 1rem;">${view_title}</strong>
            <small style="font-size: 0.875rem;">방금 전</small>
            <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
          </div>
          <div class="toast-body" style="font-size: 1rem;">
            ${message}
          </div>
        </div>
      `;

    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    var toastElement = document.getElementById(toastId);
    if (!toastElement) {
        console.error('Toast 요소를 찾을 수 없습니다.');
        return;
    }

    var etc_popup_list = document.querySelectorAll('.dx-popup-wrapper .dx-overlay-content.dx-popup-normal, .modal.fade.show:has(.modal-content > *)');
    var etc_popup_zindex = [];
    if (etc_popup_list.length) {
        etc_popup_list.forEach(x => {
            etc_popup_zindex.push(!x.style.zIndex ? 1060 : x.style.zIndex);
        });
        var max_zIndex = Math.max.apply(null, etc_popup_zindex);
        if (max_zIndex) {
            toastContainer.setAttribute('style', 'z-index: ' + (max_zIndex + 100) + ';');
        }
    }

    try {
        var toast = bootstrap.Toast.getOrCreateInstance(toastElement, {
            autohide: true,
            delay: delay
        })
            || new bootstrap.Toast(toastElement, {
                autohide: true,
                delay: delay
            });

        if (showToast_count == 0) {
            showToast_count++;
            toast.show();
        }
        toastElement.addEventListener('hidden.bs.toast', function () {
            toastElement.remove();
            showToast_count = 0;
        });
    } catch (e) {
        console.error('Toast 초기화 오류:', e);
        // 대체 방법: show 클래스 추가
        toastElement.classList.add('show');
        setTimeout(function () {
            toastElement.remove();
            showToast_count = 0;
        }, delay);
    }

    if (callback) {
        return callback();
    }
}

// bootstrap Alert Message
var showMessage_OkCount = 0;
var showMessage = function (title, message, type = '', ok_callback = function () { }, customCss) {
    var mmModal = document.getElementById('msgModal');

    var icons = {
        success: 'bi-check-circle',
        danger: 'bi-x-circle',
        warning: 'bi-exclamation-triangle',
        info: 'bi-info-circle'
    };
    var titles = {
        success: '성공',
        danger: '오류',
        warning: '경고',
        info: '알림'
    };

    var view_title = !title ? titles[type] : title;

    var msgHTML = `
        <button type="button" class="btn btn-warning d-none" id="msgModalOpen" data-bs-toggle="modal" data-bs-target="#msgModal">modal</button>
        <div class="msg-modals modal fade" id="msgModal" tabindex="-1" data-bs-backdrop="static" data-bs-keyboard="false" aria-labelledby="msgModalLabel" style="z-index: 1055; display: none;" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="msgModalLabel">${view_title}</h5>
            </div>
            <div class="modal-body">
              <div class="d-flex align-items-start gap-3">
                <i class="bi ${icons[type]} text-${type} fs-3"></i>
                <div class="msg-content">
                    ${message}
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary p-ok">확인</button>
            </div>
          </div>
        </div>
      </div>
      `;

    if (!mmModal) {
        const modal_div = document.createElement('div');
        modal_div.innerHTML = msgHTML;

        document.body.appendChild(modal_div);
        mmModal = document.getElementById('msgModal');
    }

    //공통을 초기화하고 항상 메시지 갱신처리 
    mmModal.className = 'modal fade msg-modals';

    // custom class 적용
    if (customCss) {
        customCss.split(' ').forEach(c => {
            mmModal.classList.add(c);
        });
    }

    mmModal.querySelector('.modal-title').innerHTML = view_title;
    mmModal.querySelector('.msg-content').innerHTML = message;

    // 모달 띄우기전에 세팅.
    var show_modals = document.querySelectorAll('.modal.show:not(#msgModal)');
    var prev_modal_id = show_modals.length > 0 ? show_modals[0].getAttribute('id') : null;
    var prev_modal = show_modals.length > 0 ? show_modals[0] : null;

    PageUtils.setupNestedModal('msgModal', prev_modal_id, {
        preventParentClose: true
    });

    var parentModal = null;
    var getModals = document.querySelectorAll('.modal.fade:not(#msgModal)');
    if (getModals.length > 0) {
        parentModal = getModals[0];
        $(mmModal).addClass('modal-p3-child');
    }

    var cfmMd = bootstrap.Modal.getInstance(mmModal) || new bootstrap.Modal(mmModal);

    if (typeof ok_callback === 'function') {
        var ok_func = function () {
            if (showMessage_OkCount == 0) {
                showMessage_OkCount++;
                ok_callback();
            }
            setTimeout(function () {
                cfmMd.hide();
                showMessage_OkCount = 0;
            }, 200);
        };
        mmModal.querySelector('.btn-secondary').addEventListener('click', ok_func, false);
    }

    if (parentModal && prev_modal) {
        setTimeout(() => {
            cfmMd.show();
        }, 70);
    }
    else {
        cfmMd.show();
    }

    showMessage_OkCount = 0;
}

// bootstrap confirm 창 (일반)
var showConfirm_OkCount = 0;
var showConfirm = function (title, message, type = '', ok_callback = function () { }, cancel_callback = function () { }) {
    var cfmModal = document.getElementById('confirmModal');

    var icons = {
        success: 'bi-check-circle',
        danger: 'bi-x-circle',
        warning: 'bi-exclamation-triangle',
        info: 'bi-info-circle'
    };
    var titles = {
        success: '성공',
        danger: '오류',
        warning: '경고',
        info: '알림'
    };

    var view_title = !title ? titles[type] : title;

    var confirmHTML = `
        <button type="button" class="btn btn-warning d-none" id="cfmModalOpen" data-bs-toggle="modal" data-bs-target="#confirmModal">modal</button>
        <div class="cfm-modals modal fade" id="confirmModal" tabindex="-1" data-bs-backdrop="static" data-bs-keyboard="false" aria-labelledby="confirmModalLabel" style="z-index: 1055; display: none;" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="confirmModalLabel">${view_title}</h5>
            </div>
            <div class="modal-body">
              <div class="d-flex align-items-start gap-3">
                <i class="bi ${icons[type]} text-${type} fs-3"></i>
                <div>
                  <p class="mb-1">${message}</p>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary p-ok">확인</button>
              <button type="button" class="btn btn-light p-cancel" data-bs-dismiss="modal">취소</button>
            </div>
          </div>
        </div>
      </div>
      `;

    if (!cfmModal) {
        const modal_div = document.createElement('div');
        modal_div.innerHTML = confirmHTML;
        document.documentElement.appendChild(modal_div);
        cfmModal = document.getElementById('confirmModal');
    }
    else {
        cfmModal.querySelector('.modal-title').innerHTML = view_title;
        cfmModal.querySelector('.modal-body p').innerHTML = message;
    }


    // 모달 띄우기전에 세팅.
    var show_modals = document.querySelectorAll('.modal.show:not(#confirmModal)');
    var prev_modal_id = show_modals.length > 0 ? show_modals[0].getAttribute('id') : null;
    var prev_modal = show_modals.length > 0 ? show_modals[0] : null;

    PageUtils.setupNestedModal('confirmModal', prev_modal_id, {
        preventParentClose: true
    });

    var parentModal = null;
    var getModals = document.querySelectorAll('.modal.fade:not(#confirmModal)');
    if (getModals.length > 0) {
        parentModal = getModals[0];
        $(cfmModal).addClass('modal-p3-child');
    }

    var cfmMd = bootstrap.Modal.getInstance(cfmModal) || new bootstrap.Modal(cfmModal);

    if (ok_callback) {
        if (window['confirm_ok_function']) {
            window['confirm_ok_function'] = null;
        }
        window['confirm_ok_function'] = ok_callback;
        var ok_func = function () {
            if (showConfirm_OkCount == 0) {
                showConfirm_OkCount++;
                window['confirm_ok_function']();
            }
            setTimeout(function () {
                cfmMd.hide();
                showConfirm_OkCount = 0;
            }, 200);
        };
        cfmModal.querySelector('.btn-secondary').addEventListener('click', ok_func, false);
    }
    if (cancel_callback) {
        cfmModal.querySelector('.btn-light').addEventListener('click', cancel_callback, false);
    }

    if (parentModal && prev_modal) {
        setTimeout(() => {
            cfmMd.show();
        }, 70);
    }
    else {
        cfmMd.show();
    }

    showConfirm_OkCount = 0;
}

// bootstrap confirm 창 (devextreme dxPopup 전용)
var showConfirm_pop_OkCount = 0;
var showConfirm_popup = function (title, message, type = '', ok_callback = function () { }, cancel_callback = function () { }) {
    var cfmModal = document.getElementById('confirmModal_dx');

    var icons = {
        success: 'bi-check-circle',
        danger: 'bi-x-circle',
        warning: 'bi-exclamation-triangle',
        info: 'bi-info-circle'
    };
    var titles = {
        success: '성공',
        danger: '오류',
        warning: '경고',
        info: '알림'
    };

    var view_title = !title ? titles[type] : title;

    var confirmHTML = `
        <button type="button" class="btn btn-warning d-none" id="cfmModalOpen_dx" data-bs-toggle="modal" data-bs-target="#confirmModal_dx">modal</button>
        <div class="cfm-modals modal fade" id="confirmModal_dx" tabindex="-1" data-bs-backdrop="static" data-bs-keyboard="false" aria-labelledby="confirmModalLabel_dx" style="z-index: 4025 !important; display: none;" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="confirmModalLabel_dx">${view_title}</h5>
            </div>
            <div class="modal-body">
              <div class="d-flex align-items-start gap-3">
                <i class="bi ${icons[type]} text-${type} fs-3"></i>
                <div>
                  <p class="mb-1">${message}</p>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary p-ok">확인</button>
              <button type="button" class="btn btn-light p-cancel" data-bs-dismiss="modal">취소</button>
            </div>
          </div>
        </div>
      </div>
      `;

    if (!cfmModal) {
        const modal_div = document.createElement('div');
        modal_div.innerHTML = confirmHTML;
        document.documentElement.appendChild(modal_div);
        cfmModal = document.getElementById('confirmModal_dx');
    }
    else {
        cfmModal.querySelector('.modal-title').innerHTML = view_title;
        cfmModal.querySelector('.modal-body p').innerHTML = message;
    }


    // 모달 띄우기전에 세팅.
    var show_modals = document.querySelectorAll('.dx-overlay-wrapper.dx-popup-wrapper');
    var prev_modal_id = show_modals.length > 0 ? '.dx-overlay-wrapper.dx-popup-wrapper' : null;
    var prev_modal = show_modals.length > 0 ? show_modals[0] : null;

    PageUtils.setupNestedModal('confirmModal_dx', prev_modal_id, {
        preventParentClose: true
    });

    var parentModal = null;
    var getModals = document.querySelectorAll('.dx-overlay-wrapper.dx-popup-wrapper');
    if (getModals.length > 0) {
        parentModal = getModals[0];
        //$(cfmModal).addClass('modal-p3-child');
    }

    var cfmMd = bootstrap.Modal.getInstance(cfmModal) || new bootstrap.Modal(cfmModal);

    if (ok_callback) {
        if (window['confirm_ok_function']) {
            window['confirm_ok_function'] = null;
        }
        window['confirm_ok_function'] = ok_callback;
        var ok_func = function () {
            if (showConfirm_pop_OkCount == 0) {
                showConfirm_pop_OkCount++;
                window['confirm_ok_function']();
            }
            setTimeout(function () {
                cfmMd.hide();
                showConfirm_pop_OkCount = 0;
            }, 200);
        };
        cfmModal.querySelector('.btn-secondary').addEventListener('click', ok_func, false);
    }
    if (cancel_callback) {
        cfmModal.querySelector('.btn-light').addEventListener('click', cancel_callback, false);
    }

    if (parentModal && prev_modal) {
        setTimeout(() => {
            cfmMd.show();
        }, 70);
    }
    else {
        cfmMd.show();
    }

    showConfirm_OkCount = 0;
}

// bootstrap confirm 창 (3개 버튼)
var showConfirm_btn1Count = 0;
var showConfirm_btn2Count = 0;
var showConfirm_3btn = function (title, message, type, btn1_caption, btn2_caption, close_caption, btn1_event, btn2_event, close_event) {
    var cfmModal = document.getElementById('confirmModal_ex');

    var icons = {
        success: 'bi-check-circle',
        danger: 'bi-x-circle',
        warning: 'bi-exclamation-triangle',
        info: 'bi-info-circle'
    };
    var titles = {
        success: '성공',
        danger: '오류',
        warning: '경고',
        info: '알림'
    };

    var view_title = !title ? titles[type] : title;

    var confirmHTML = `
        <button type="button" class="btn btn-warning d-none" id="cfmModalOpen_ex" data-bs-toggle="modal" data-bs-target="#confirmModal_ex">modal</button>
        <div class="cfm-modals modal fade" id="confirmModal_ex" tabindex="-1" data-bs-backdrop="static" data-bs-keyboard="false" aria-labelledby="confirmModalLabel_ex" style="z-index: 4025 !important; display: none;" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="confirmModalLabel_ex">${view_title}</h5>
            </div>
            <div class="modal-body">
              <div class="d-flex align-items-start gap-3">
                <i class="bi ${icons[type]} text-${type} fs-3"></i>
                <div>
                  <p class="mb-1">${message}</p>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary p-btn1">${btn1_caption}</button>
              <button type="button" class="btn btn-secondary p-btn2">${btn2_caption}</button>
              <button type="button" class="btn btn-light p-close" data-bs-dismiss="modal">${close_caption}</button>
            </div>
          </div>
        </div>
      </div>
      `;

    if (!cfmModal) {
        const modal_div = document.createElement('div');
        modal_div.innerHTML = confirmHTML;
        document.documentElement.appendChild(modal_div);
        cfmModal = document.getElementById('confirmModal_ex');
    }
    else {
        cfmModal.querySelector('.modal-title').innerHTML = view_title;
        cfmModal.querySelector('.modal-body p').innerHTML = message;
    }


    // 모달 띄우기전에 세팅.
    var prev_modal_id = '';
    var show_modals = document.querySelectorAll('.dx-overlay-wrapper.dx-popup-wrapper');
    if (!show_modals.length) {
        show_modals = document.querySelectorAll('.modal.show:not(#confirmModal_ex)');
        prev_modal_id = show_modals.length > 0 ? show_modals[0].getAttribute('id') : null;
    }
    else {
        prev_modal_id = show_modals.length > 0 ? '.dx-overlay-wrapper.dx-popup-wrapper' : null;
    }
    var prev_modal = show_modals.length > 0 ? show_modals[0] : null;

    PageUtils.setupNestedModal('confirmModal_ex', prev_modal_id, {
        preventParentClose: true
    });

    var parentModal = null;
    var getModals = document.querySelectorAll('.dx-overlay-wrapper.dx-popup-wrapper');
    if (getModals.length > 0) {
        parentModal = getModals[0];
        //$(cfmModal).addClass('modal-p3-child');
    }

    var cfmMd = bootstrap.Modal.getInstance(cfmModal) || new bootstrap.Modal(cfmModal);

    if (btn1_event) {
        if (window['confirm_btn1_function']) {
            window['confirm_btn1_function'] = null;
        }
        window['confirm_btn1_function'] = btn1_event;
        var btn1_func = function () {
            if (showConfirm_btn1Count == 0) {
                showConfirm_btn1Count++;
                window['confirm_btn1_function']();
            }
            setTimeout(function () {
                cfmMd.hide();
                showConfirm_btn1Count = 0;
            }, 200);
        };
        cfmModal.querySelectorAll('.btn-secondary')[0].addEventListener('click', btn1_func, false);
    }
    if (btn2_event) {
        if (window['confirm_btn2_function']) {
            window['confirm_btn2_function'] = null;
        }
        window['confirm_btn2_function'] = btn2_event;
        var btn2_func = function () {
            if (showConfirm_btn2Count == 0) {
                showConfirm_btn2Count++;
                window['confirm_btn2_function']();
            }
            setTimeout(function () {
                cfmMd.hide();
                showConfirm_btn2Count = 0;
            }, 200);
        };
        cfmModal.querySelectorAll('.btn-secondary')[1].addEventListener('click', btn2_func, false);
    }
    if (close_event) {
        cfmModal.querySelector('.btn-light').addEventListener('click', close_event, false);
    }

    if (parentModal && prev_modal) {
        setTimeout(() => {
            cfmMd.show();
        }, 70);
    }
    else {
        cfmMd.show();
    }

    showConfirm_btn1Count = 0;
    showConfirm_btn2Count = 0;
}

// 토스트 MsgBox 대체
var MsgBox = function (type, msg, callback_function = function () { }, isToast = true, toastDelay = 3200) {
    if (isToast) {
        return showToast(type, msg, null, callback_function, toastDelay);
    }
    else {
        return showMessage(null, msg, type, callback_function);
    }
}

// 토스트 ErrorMsg 대체
var ErrorMsg = function (error_code, error_msg, callback_function = function () { }, isToast = true, toastDelay = 3200) {
    if (isToast) {
        return showToast('danger', error_msg, error_code, callback_function, toastDelay);
    }
    else {
        return showMessage(error_code, error_msg, 'danger', callback_function);
    }
}

// bootstrap YesNoMsg 대체 (일반)
var YesNoMsg = function (msg, ok_function = function () { }, cancel_function = function () { }) {
    return showConfirm(null, msg, 'info', ok_function, cancel_function);
}

// bootstrap YesNoMsg 대체 (dx-popup)
var YesNoMsg_Popup = function (msg, ok_function = function () { }, cancel_function = function () { }) {
    return showConfirm_popup(null, msg, 'info', ok_function, cancel_function);
}

// bootstrap YesNoMsg 3개 버튼 (캡션 변경가능)
var YesNoMsg_3button = function (msg, btn1_caption = 'Action 1', btn2_caption = 'Action 2', close_caption = 'Close', btn1_event, btn2_event, close_event) {
    return showConfirm_3btn(null, msg, 'info', btn1_caption, btn2_caption, close_caption, btn1_event, btn2_event, close_event);
}

//로그인 페이지로 이동
var gotoLogin = function () {
    window.location = "/Account/Login?url=Login";
}

var getDateBoxValue = function (ctrId) {
    return new Date($("#" + ctrId.toString().replace(/#/gi, "")).dxDateBox("instance").option('value'));
}

var setDateBoxValue = function (ctrId, objValue) {
    $("#" + ctrId.toString().replace(/#/gi, "")).dxDateBox("instance").option('value', objValue);
}

var getPageHeight = function (ctrId, searchRow, type) {

    let vHeight = "";
    let dHeight = 235;   //pagetop + searchtop + copylight 픽셀값
    let MinusVal = 0;
    let addMinus = 0;   //팝업창의 경우 52pixel 추가 빼줌
    var UserAgent = navigator.userAgent;
    var vType = type;

    if (vType == "pop") {
        addMinus = 52;
    }

    //모바일인지 체크
    if (UserAgent.match(/iPhone|iPod|Android|Windows CE|BlackBerry|Symbian|Windows Phone|webOS|Opera Mini|Opera Mobi|POLARIS|IEMobile|lgtelecom|nokia|SonyEricsson/i) != null || UserAgent.match(/LG|SAMSUNG|Samsung/) != null) {

        //모바일인경우 screen 으로 height 가져오기
        MinusVal = 170;
        vHeight = screen.height - MinusVal;

    } else {

        //웹의 경우 서치창의 row 수를 받아서 계산해서 return
        MinusVal = (searchRow * 30) + dHeight + addMinus;
        vHeight = (parent.document.getElementById(ctrId.toString()) ? parent.document.getElementById(ctrId.toString()) : parent.document.getElementById('main-content')).clientHeight - MinusVal;

    }


    return vHeight;

}


//입력컨트롤 Get Value
var getEditorValue = function (ctrId) {
    var ctrl;
    var inputType;
    var ctrl_instance;
    var rValue;

    try {
        ctrl = "#" + ctrId.toString().replace(/#/gi, "");
        inputType = getEditorType(ctrl);
        ctrl_instance = eval("$('" + ctrl + "')." + inputType + "('instance')");
        rValue = ctrl_instance.option('value');

        if (rValue == null || rValue == undefined) return "";

        if (typeof (rValue) == "object") return rValue[0];
    }
    catch {
        rValue = "";
    }

    return rValue;
}

//입력컨트롤 Set Value
var setEditorValue = function (ctrId, objValue) {
    if (objValue == undefined || objValue == null) objValue = "";

    var ctrl = "#" + ctrId.toString().replace(/#/gi, "");
    var inputType = getEditorType(ctrl);
    var ctrl_instance = eval("$('" + ctrl + "')." + inputType + "('instance')");

    ctrl_instance.option('value', objValue);
}


//입력컨트롤 Set disabled
var setEditorDisabled = function (ctrId, bValue = false) {
    var ctrl = "#" + ctrId.toString().replace(/#/gi, "");
    var inputType = getEditorType(ctrl);
    eval("$('" + ctrl + "')." + inputType + "({ disabled: bValue })");
}

//입력컨트롤 Get disabled
var getEditorDisabled = function (ctrld) {
    var ctrl = "#" + ctrld.toString().replace(/#/gi, "");
    var inputType = getEditorType(ctrl);
    var ctrl_instance = eval("$('" + ctrl + "')." + inputType + "('instance')");
    return ctrl_instance.option("disabled");
}

//입력컨트롤 타입
var getEditorType = function (ctrId) {
    //console.log("getEditorType : " + ctrId);
    try {
        var classList = $(ctrId).get(0).classList;
        //var classList = $(ctrId).element()[0].classList;

        if (classList.contains('dx-selectbox')) {
            return 'dxSelectBox';
        }
        if (classList.contains('dx-numberbox')) {
            return 'dxNumberBox';
        }
        if (classList.contains('dx-checkbox')) {
            return 'dxCheckBox';
        }
        if (classList.contains('dx-datebox')) {
            return 'dxDateBox';
        }
        if (classList.contains('dx-radiogroup')) {
            return 'dxRadioGroup';
        }
        if (classList.contains('dx-dropdownbox')) {
            return 'dxDropDownBox';
        }
        if (classList.contains('dx-textarea')) {
            return 'dxTextArea';
        }
        if (classList.contains('dx-fileuploader')) {
            return 'dxFileUploader';
        }
        else {
            return 'dxTextBox';
        }
    }
    catch (error) {
        console.log("getEditorType error : " + error);
        console.log("ctrId : " + ctrId);

        return 'dxTextBox';
    }
}


//입력컨트롤 Set Validator
var setEditorValidator = function (ctrId, vrtype, msg, CallbackOrPattern) {
    var ctrl = "#" + ctrId.toString().replace(/#/gi, "");

    if (vrtype == _vrCustom) {
        $(ctrl).dxValidator({
            validationRules: [{
                type: vrtype,
                reevaluate: true,
                validationCallback: CallbackOrPattern,
                message: msg
            }]
        });
    }
    else if (vrtype == _vrPattern) {
        $(ctrl).dxValidator({
            validationRules: [{
                type: vrtype,
                reevaluate: true,
                pattern: CallbackOrPattern,
                message: msg
            }]
        });
    }
    else if (vrtype == _vrReset) {
        $(ctrl).dxValidator('instance').reset();
    }
    else {
        $(ctrl).dxValidator({
            validationRules: [{ type: vrtype, message: msg }]
        });
    }
}


//입력 컨트롤 Validation 체크
var isEditorValid = function (ctrId) {
    var ctrl = "#" + ctrId.toString().replace(/#/gi, "");
    var isValid = $(ctrl).dxValidator("instance").validate().isValid;
    if (!isValid) $(ctrl).dxValidator("instance").validate();
    return isValid;
}


//그리드 Validation 체크
var isGridValid = function (grdInstance) {
    var chgColumn = [];

    for (var i = 0; i < grdInstance.getVisibleColumns().length; i++) {
        if (grdInstance.getVisibleColumns()[i].validationRules !== undefined) {
            chgColumn.push(grdInstance.getVisibleColumns()[i].dataField);
        }
    }

    if (chgColumn.length > 0) {
        var objChange = grdInstance.option().editing.changes;

        for (var objIdx in objChange) {

            if (objChange.hasOwnProperty(objIdx)) {

                var type = objChange[objIdx].type;

                if (type === "insert") {

                    for (var i = 0; i < chgColumn.length; i++) {

                        var validData = eval('objChange[objIdx].data.' + chgColumn[i]);

                        if (isEmpty(validData)) {
                            grdInstance.saveEditData();
                            return false;
                        }
                    }
                }
                else if (type === "update") {

                    var raw = objChange[objIdx].data;

                    var filtered = Object.keys(raw)
                        .filter(key => chgColumn.includes(key))
                        .reduce((obj, key) => {
                            obj[key] = raw[key];
                            return obj;
                        }, {});

                    for (var proFilter in filtered) {

                        if (filtered.hasOwnProperty(proFilter)) {

                            var validData = eval('raw.' + proFilter);

                            if (isEmpty(validData)) {
                                grdInstance.saveEditData();
                                return false;
                            }
                        }
                    }
                }
            }
        }
    }

    return true;
}


//빈값 체크
var isEmpty = function (value) {

    if (value == "" || value == null || value == undefined || (value != null && typeof value == "object" && !Object.keys(value).length)) {
        return true
    } else {
        return false
    }

};

//저장할 Model 정보를 전송 할 수있는 정보 생성후 리턴
var CreatSelectArray = function (objOldData, objChangeData) {

    var CheckData = [];

    for (var objIdx in objChangeData) {

        if (objChangeData.hasOwnProperty(objIdx)) {

            var objKey = objChangeData[objIdx].key;
            var newData = objChangeData[objIdx].data;

            //처리할 데이터 조회(x:요소 , i:인덱스 , array: 원 배열) 
            var result = objOldData.find((x, i, array) => {
                var iArr = [];

                if (typeof (objKey) === "string") {
                    //Key 컬럼이 Object 가 아닌경우
                    if (eval('x.' + grdInstance.getDataSource()._store._key) === objKey) {
                        return array[i];
                    }
                }
                else {

                    var keyCnt = 0;
                    var findCnt = 0;

                    //배열의 인덱스 찾기
                    for (var property in objKey) {
                        if (objKey.hasOwnProperty(property)) {
                            keyCnt++;
                            if (eval('x.' + property) === objKey[property]) {
                                if ($.inArray(i, iArr) === -1) iArr.push(i);
                                findCnt++;
                            }
                        }
                    }

                    if (keyCnt === findCnt) return array[iArr[0]];
                }
            });

            var selecteddata = result;

            for (var property in selecteddata) {

                for (var newProperty in newData) {
                    if (newData.hasOwnProperty(newProperty)) {
                        if (property === newProperty) {
                            if (wjs_isDate(newData[newProperty])) {
                                selecteddata[property] = fnDateToString2(newData[property]);
                            }
                            else {
                                selecteddata[property] = newData[property];
                            }
                        }
                    }
                }
            }
            CheckData.push(selecteddata);
        }
    }

    return CheckData;
}

//저장할 Model 정보를 전송 할 수있는 정보 생성후 리턴
var CreateSaveElement = function (arr) {

    var frmDIv;

    //item:요소 , index:인덱스 , array: 원 배열
    arr.forEach(function (item, index, array) {

        var frmDivID = "#" + item.frmDivID.toString().replace(/#/gi, "");

        var grdInstance;
        var listId;

        $("#frmKimJeongHwanDiv").remove();
        $(frmDivID).append("<div id='frmKimJeongHwanDiv' style='height: 0px; visibility: hidden;'></div>");

        $(frmDivID)
            .find('.dx-textbox,.dx-selectbox,.dx-numberbox,.dx-checkbox,.dx-datebox,.dx-radiogroup,.dx-dropdownbox')
            .map((i, el) => {
                var $el = $(el);
                var input = $el.find('input');

                if (input.attr('name') != undefined) CreateInputElement(input.attr('name'), input.val(), i, $(frmDivID)[0]);

            });

        //언어추가
        CreateInputElement("LANG", gLangCode, 0, $(frmDivID)[0])

        var arrDetails = item.Details;

        arrDetails.forEach(function (item, index, array) {

            if (item.gridType == "dxTreeList") {
                grdInstance = $("#" + item.gridId).dxTreeList("instance");
            }
            else {
                grdInstance = $("#" + item.gridId).dxDataGrid("instance");
            }

            listId = item.listId;

            var objOldData = grdInstance.getDataSource().store()._array;
            var objChange = grdInstance.option().editing.changes;
            var idx = -1;

            for (var objIdx in objChange) {

                idx++;

                if (objChange.hasOwnProperty(objIdx)) {

                    switch (objChange[objIdx].type) {
                        case "insert":

                            //추가할 데이터 처리
                            var item = objChange[objIdx].data;

                            for (var property in item) {
                                if (item.hasOwnProperty(property)) {
                                    if (wjs_isDate(item[property])) {
                                        CreateInputElement(property, fnDateToString2(item[property]), idx, $(frmDivID)[0], listId);
                                    }
                                    else {
                                        CreateInputElement(property, item[property], idx, $(frmDivID)[0], listId);
                                    }
                                }
                            }

                            //플래그 el 생성
                            CreateInputElement("CUDFLAG", _INSERTST, idx, $(frmDivID)[0], listId);
                            CreateInputElement("CUDFLAG", "", 0, $(frmDivID)[0], listId);

                            break;
                        case "update":

                            var objKey = objChange[objIdx].key;
                            var newData = objChange[objIdx].data;

                            //처리할 데이터 조회(x:요소 , i:인덱스 , array: 원 배열)
                            var result = objOldData.find((x, i, array) => {
                                var iArr = [];

                                if (typeof (objKey) === "string") {
                                    //Key 컬럼이 Object 가 아닌경우
                                    if (eval('x.' + grdInstance.getDataSource()._store._key) === objKey) {
                                        return array[i];
                                    }
                                }
                                else {

                                    var keyCnt = 0;
                                    var findCnt = 0;

                                    //배열의 인덱스 찾기
                                    for (var property in objKey) {
                                        if (objKey.hasOwnProperty(property)) {
                                            keyCnt++;
                                            if (eval('x.' + property) === objKey[property]) {
                                                if ($.inArray(i, iArr) === -1) iArr.push(i);
                                                findCnt++;
                                            }
                                        }
                                    }

                                    if (keyCnt === findCnt) return array[iArr[0]];
                                }
                            });

                            var data = result;

                            //수정할 데이터 및 el 생성
                            for (var property in data) {
                                if (data.hasOwnProperty(property)) {
                                    var iChgCnt = 0;

                                    for (var newProperty in newData) {
                                        if (newData.hasOwnProperty(newProperty)) {
                                            if (property === newProperty) {
                                                if (wjs_isDate(newData[newProperty])) {
                                                    CreateInputElement(property, fnDateToString2(newData[newProperty]), idx, $(frmDivID)[0], listId);
                                                }
                                                else {
                                                    CreateInputElement(property, newData[newProperty], idx, $(frmDivID)[0], listId);
                                                }
                                                iChgCnt++;
                                            }
                                        }
                                    }

                                    if (iChgCnt == 0) {
                                        if (property === "CUDFLAG") {
                                            CreateInputElement(property, _UPDATEST, idx, $(frmDivID)[0], listId);
                                            CreateInputElement(property, "", 0, $(frmDivID)[0], listId);
                                        }
                                        else {
                                            if (wjs_isDate(data[property])) {
                                                CreateInputElement(property, fnDateToString2(data[property]), idx, $(frmDivID)[0], listId);
                                            }
                                            else {
                                                CreateInputElement(property, data[property], idx, $(frmDivID)[0], listId);
                                            }
                                        }
                                    }
                                }
                            }

                            break;
                        case "remove":

                            //추가할 데이터 처리
                            var item = objChange[objIdx].key;

                            if (typeof (item) === "string") {
                                CreateInputElement(grdInstance.getDataSource()._store._key, item, idx, $(frmDivID)[0], listId);
                            }
                            else {

                                for (var property in item) {
                                    if (item.hasOwnProperty(property)) {
                                        if (wjs_isDate(item[property])) {
                                            CreateInputElement(property, fnDateToString2(item[property]), idx, $(frmDivID)[0], listId);
                                        }
                                        else {
                                            CreateInputElement(property, item[property], idx, $(frmDivID)[0], listId);
                                        }
                                    }
                                }
                            }

                            //플래그 el 생성
                            CreateInputElement("CUDFLAG", _DELETEST, idx, $(frmDivID)[0], listId);
                            CreateInputElement("CUDFLAG", "", 0, $(frmDivID)[0], listId);

                            break;
                    }
                }
            }

            //변경된 데이터가 없으면 처리
            if (idx < 0) {
                //플래그 el 생성
                CreateInputElement("CUDFLAG", "", 0, $(frmDivID)[0], listId);
            }

        });

        frmDIv = $(frmDivID + " :input");   //.serialize();
    });

    $("#frmKimJeongHwanDiv").remove();

    return frmDIv;
}

//헤더의 Model 정보를 전송 할 수있는 정보 생성후 리턴
var CreateHeaderElement = function (frmID) {

    var frmDIv;
    var frmDivID = "#" + frmID.toString().replace(/#/gi, "");

    $("#frmKimJeongHwanDiv").remove();
    $(frmDivID).append("<div id='frmKimJeongHwanDiv' style='height: 0px; visibility: hidden;'></div>");

    $(frmDivID)
        .find('.dx-textbox,.dx-selectbox,.dx-numberbox,.dx-checkbox,.dx-datebox,.dx-radiogroup,.dx-dropdownbox')
        .map((i, el) => {
            var $el = $(el);
            var input = $el.find('input');

            if (input.attr('name') != undefined) CreateInputElement(input.attr('name'), input.val(), i, $(frmDivID)[0]);

        });

    //언어추가
    CreateInputElement("LANG", gLangCode, 0, $(frmDivID)[0])

    frmDIv = $(frmDivID + " :input");   //.serialize();

    $("#frmKimJeongHwanDiv").remove();

    return frmDIv;
}


//Model 정보를 전송 할 수있는 Input Element 생성
var CreateInputElement = function (itemName, itemValue, itemIndex, container, listId) {
    var $input = $("<input/>");

    container = $("#frmKimJeongHwanDiv")[0];

    if (listId == undefined) {
        $input.appendTo(container).attr({ type: "hidden", name: itemName }).val(itemValue);
    }
    else {
        $input.appendTo(container).attr({ type: "hidden", name: listId + "[" + itemIndex + "]." + itemName }).val(itemValue);
    }
}


//Data Grid Or Tree List Row 추가
var AddNewRow = function (grid, e) {

    if (grid.NAME == "dxTreeList") {

        //if (e.row.isNewRow) {
        //    return;
        //}

        if (TreeCheckRequired(grid, grid.option("keyExpr"))) {

            if (e == undefined || e == null) grid.addRow();
            else grid.addRow(e.row.key);

        }

    }
    else {
        grid.addRow();
    }
}

//Data Grid Or Tree List Row 제거
var DeleteRow = function (grid, e) {

    if (e.row.dataIndex != undefined) {

        if (grid.NAME == "dxTreeList") {

            if (isEmpty(e)) {
                alert("TreeList 컨트롤일 경우 element 정보가 필요합니다. DeleteRow(tree component, e) 입니다.");
                return;
            }

            if (TreeCheckRequired(grid, grid.option("keyExpr"), true)) {

                //삭제되는 행 키값 처리
                TreeSetDeleteKeys(grid, e.row.node);

                grid.deleteRow(e.row.rowIndex);

                grid.saveEditData();
            }
        }
        else {

            //행을 Hidden 시킴
            var el = grid.getRowElement(e.row.rowIndex);
            grid.element().find(el).hide();
        }
    }
    else {
        grid.deleteRow(e.row.rowIndex);
    }
}

//삭제되는 행 키값처리
var TreeSetDeleteKeys = function (Tree, items) {

    //사용자 정의 옵션 값 확인
    var arrDeletedRowsKey = Tree.option('deletedRowsKey');

    if (arrDeletedRowsKey === undefined) {
        arrDeletedRowsKey = [];
    }

    //키값 배열에 키값 Push
    arrDeletedRowsKey.push(items.data);

    //사용자 정의 옵션에 삭제되는 키값 저장
    Tree.option('deletedRowsKey', arrDeletedRowsKey);

    //하위 노드에 대해서 재귀 호출로 키값 처리
    if (items.children.length > 0) {

        var arr = items.children;

        arr.forEach(function (item, index, array) {

            //삭제되는 하위 행 키값처리
            TreeSetDeleteKeys(Tree, item);
        });
    }
}

//Tree List 필수 입력 체크 및 Tree 데이터 임시 저장
var TreeCheckRequired = function (tree, keyField, bDelRow) {

    var rowDatas = tree.getController("data").items();

    const dupChkarr = [];

    jQuery.grep(rowDatas, function (item) {
        var data;

        if (item.isNewRow) {
            data = eval("item.data." + keyField);
        } else {
            data = item.key;
        }

        return dupChkarr.push(data);
    });

    const dupChkset = new Set(dupChkarr);

    if (dupChkarr.length !== dupChkset.size) {
        parent.Message_Modal("트리 Node에 동일한 Key값이 존재합니다.");
        return false;
    }

    //사용자 정의 옵션 값 확인
    var arrinsertRowsKey = tree.option('insertRowsKey');
    var arrupdateRowsKey = tree.option('updateRowsKey');

    if (arrinsertRowsKey === undefined) {
        arrinsertRowsKey = [];
    }

    if (arrupdateRowsKey === undefined) {
        arrupdateRowsKey = [];
    }

    for (const rowElement of rowDatas) {

        if (rowElement.isEditing || rowElement.isNewRow) {

            //수정된 데이터일 경우
            if (rowElement.isNewRow) {
                arrinsertRowsKey.push(eval("rowElement.data." + keyField));
            }

            //수정된 데이터일 경우
            if (rowElement.isEditing) {
                if ($.inArray(eval("rowElement.data." + keyField), arrinsertRowsKey) < 0) arrupdateRowsKey.push(eval("rowElement.data." + keyField));
            }

            var colDatas = tree.option("columns");

            for (const colElement of colDatas) {

                var vr = colElement.validationRules;

                if (vr != undefined) {

                    for (const vrType of vr) {

                        var colData = eval('rowElement.data.' + colElement.dataField).toString();

                        if (vrType.type == "required" && (colData == undefined || colData == "")) {
                            tree.editCell(rowElement.rowIndex, colElement.dataField)
                            return false;
                        }
                    }
                }
            }
        }
    }

    //사용자 정의 옵션에 추가 또는 수정되는 키값 저장
    if (arrinsertRowsKey.length > 0) tree.option('insertRowsKey', arrinsertRowsKey);
    if (arrupdateRowsKey.length > 0) tree.option('updateRowsKey', arrupdateRowsKey);

    //트리데이터 임시저장
    if (isEmpty(bDelRow)) tree.saveEditData();

    //tree.saveEditData().done(function () {

    //    //delRows.forEach(function (item, index, array) {
    //    //    debugger;
    //    //    var rowIdx = tree.getRowIndexByKey(item);

    //    //    //삭제된 행을 Hidden 시킴
    //    //    tree.element().find(tree.getRowElement(rowIdx)).hide();

    //    //});

    //});

    return true;
}


//Data Grid Or Tree List 데이터 로드
var LoadDataSource = function (grid, data) {
    setTimeout(function () {
        grid.option("dataSource", data);
    }, grid.cancelEditData());
}


//Data Grid Or Tree List 데이터 리로드
var ReloadDataSource = function (grid, data) {
    setTimeout(function () {
        LoadDataSource(grid, data);
    }, ClearDataSource(grid));
}


//Data Grid Or Tree List 데이터 클리어
var ClearDataSource = function (grid) {
    setTimeout(function () {
        grid.option("dataSource", []);
    }, grid.cancelEditData());
}


//Data Grid Toolbar button
var OnStdToolbarPreparing = function (e, callBack, fns) {
    var grid = e.component
    let toolbarItems = e.toolbarOptions.items;
    var canAddRow = fns?.canAddRowCallback;
    var afterAddRow = fns?.afterAddRowCallback;

    // Modifies an existing item
    toolbarItems.forEach(function (item) {

        switch (item.name) {
            case "columnChooserButton":
                break;
            case "addRowButton":
                item.options.hint = setDxCaption('BTN_00008'); //행추가
                item.options.text = setDxCaption('BTN_00008'); //행추가
                item.showText = "always";
                item.options.onClick = function (e) {
                    grid.addRow();
                    if (typeof afterAddRow === "function") {
                        afterAddRow();
                    }
                };
                break;
            case "saveButton":
                item.visible = false;
                break;
            case "revertButton":
                //item.options.hint = setDxCaption('BTN_00023'); //변경사항취소
                item.visible = false;
                break;
            case "exportButton":
                break;
            case "applyFilterButton":
                break;
        }

        if (item.name === "saveButton") {
            item.options = {
                icon: "custom-save-icon",
                onClick: function (e) {
                    // Implement custom save logic here
                }
            }
        }
    });

    //사용자 정의 함수 호출
    if (!isEmpty(callBack)) callBack();
}

//TreeList ContentReady
function TreetoolbarCustom(e, treeListName) {

    e.toolbarOptions.items.unshift({
        location: "after",
        widget: "dxButton",
        options: {
            text: "Collapse All",
            width: 100,
            onClick: function (e) {
                var expanding = e.component.option("text") === "Expand All";

                if (expanding) {
                    expandAll(treeListName);
                }
                else {
                    collapseAll(treeListName);
                }

                e.component.option("text", expanding ? "Collapse All" : "Expand All");
            }
        }
    });
}

//Data Grid Or Tree List Header Align
var OnStdHeaderAlign = function (e, align, valign) {
    if (e.rowType == "header") {
        e.cellElement.css("text-align", align);

        if (!isEmpty(valign)) e.cellElement.css("vertical-align", valign);
    }
}

//Data Grid  Row Merge 
var OnDataGridRowMerge = function (cellInfo, colDataFeild) {

    var dataColums = {};
    var dataColNm = "";

    dataColums = colDataFeild.split("|");

    if (cellInfo.rowType == "data") {

        for (var colIndex = 0; colIndex < dataColums.length; colIndex++) {

            dataColNm = dataColums[colIndex];

            if (cellInfo.rowIndex > 0 && cellInfo.column.command != "edit") {
                if (cellInfo.component.cellValue(cellInfo.rowIndex - 1, dataColNm) == cellInfo.value) {
                    if (cellInfo.component.cellValue(cellInfo.rowIndex - 1, dataColNm)) {
                        var prev = mergelements[cellInfo.rowIndex - 1][dataColNm]
                        if (!mergelements[cellInfo.rowIndex]) mergelements[cellInfo.rowIndex] = {};
                        mergelements[cellInfo.rowIndex][dataColNm] = prev;
                        if (prev) {
                            cellInfo.cellElement.css("display", "none");
                            var span = prev.attr('rowspan');
                            if (span)
                                prev.attr('rowspan', Number(span) + 1);
                            else
                                prev.attr('rowspan', 2);
                        }
                    }
                    else {
                        if (!mergelements[cellInfo.rowIndex]) mergelements[cellInfo.rowIndex] = {};
                        mergelements[cellInfo.rowIndex][dataColNm] = cellInfo.cellElement;
                    }

                }
                else {
                    if (!mergelements[cellInfo.rowIndex]) mergelements[cellInfo.rowIndex] = {};
                    mergelements[cellInfo.rowIndex][dataColNm] = cellInfo.cellElement;
                }
            }
            else {
                if (!mergelements[cellInfo.rowIndex]) mergelements[cellInfo.rowIndex] = {};
                mergelements[cellInfo.rowIndex][dataColNm] = cellInfo.cellElement;
            }
        }
    }
    var mergelements = {};
}

var SetCommaValue = function (value) {
    var rxSplit = new RegExp('([0-9])([0-9][0-9][0-9][,.])');
    var dimValue = value.toString().trim().replace(/,/gi, "").split('.');
    dimValue[0] += '.';
    do {
        dimValue[0] = dimValue[0].replace(rxSplit, '$1,$2');
    } while (rxSplit.test(dimValue[0]));
    if (dimValue.length > 1) {
        return dimValue.join('');
    } else {
        return dimValue[0].split('.')[0];
    }
}
var OnDisabledColumnColor = function (e) {
    if (e.rowType == "data") {
        if (!e.column.allowEditing) {
            //e.cellElement.css("background", "#ebebeb");
            //e.cellElement.css("color", "#333");
            e.cellElement.css("color", "#999");
        }
    }
}

//Data Grid Or Tree List Header Align
var OnStdToolbarHide = function (e) {
    e.toolbarOptions.visible = false;
}

//Tree 모두 펼치기
var expandAll = function (Tree) {
    var treeList = $("#" + Tree).dxTreeList("instance");
    treeList.forEachNode(function (node) {
        treeList.expandRow(node.key);
    });
}

//Tree 모두 접기
var collapseAll = function (Tree) {
    var treeList = $("#" + Tree).dxTreeList("instance");
    treeList.forEachNode(function (node) {
        treeList.collapseRow(node.key);
    });
}

//공통적으로 사용할 GetValue jQuery 함수
function GetValue(strQry, returnType) {
    var strUrl = "/Base/GetValue";

    if (!isEmpty(returnType)) strUrl = "/Base/GetArray";

    $.extend({
        xResponse: function (Qry, Url) {
            var retValue = null;

            var objData = {
                QryString: Qry
            };

            jQuery.ajaxSettings.traditional = true;

            //jQuery ajax
            $.ajax({
                url: encodeURI(Url),
                type: 'POST',
                data: JSON.stringify(objData),
                contentType: "application/json; charset=utf-8",
                async: false,
                success: function (data) {

                    if (isEmpty(data.ErrorMessage)) {
                        retValue = data.ResValue;
                    }
                    else {
                        parent.Message_Modal(data.ErrorMessage, data.ResponseCode);
                    }

                },
                error: function (msg) {
                    parent.Message_Modal(msg.responseText);
                    retValue = "";
                }
            });

            return retValue;
        }
    });

    var xData = $.xResponse(strQry, strUrl);

    return xData;
}

function GetDueDate(vCARDCD, vDOCDT, vTAXDT) {
    $.extend({
        xResponse: function (CARDCD, DOCDT, TAXDT) {
            var retValue = null;

            var objData = {
                CARDCD: CARDCD,
                DOCDT: DOCDT,
                TAXDT: TAXDT
            };

            jQuery.ajaxSettings.traditional = true;

            //jQuery ajax
            $.ajax({
                url: encodeURI("/Base/GetDueDate"),
                type: 'POST',
                data: JSON.stringify(objData),
                contentType: "application/json; charset=utf-8",
                async: false,
                success: function (data) {

                    if (isEmpty(data.ErrorMessage)) {
                        retValue = data.DUEDT;
                    }
                    else {
                        parent.Message_Modal(data.ErrorMessage, data.ResponseCode);
                    }

                },
                error: function (msg) {
                    parent.Message_Modal(msg.responseText);
                    retValue = "";
                }
            });

            return retValue;
        }
    });

    var xData = $.xResponse(vCARDCD, vDOCDT, vTAXDT);

    return xData;
}

function GetFIyear(vDOCDT) {
    $.extend({
        xResponse: function (DOCDT) {
            var retValue = null;

            var objData = {
                DOCDT: DOCDT
            };

            jQuery.ajaxSettings.traditional = true;

            //jQuery ajax
            $.ajax({
                url: encodeURI("/Base/GetFIyear"),
                type: 'POST',
                data: JSON.stringify(objData),
                contentType: "application/json; charset=utf-8",
                async: false,
                success: function (data) {

                    if (isEmpty(data.ErrorMessage)) {
                        retValue = data.FIYEAR;
                    }
                    else {
                        parent.Message_Modal(data.ErrorMessage, data.ResponseCode);
                    }

                },
                error: function (msg) {
                    parent.Message_Modal(msg.responseText);
                    retValue = "";
                }
            });

            return retValue;
        }
    });

    var xData = $.xResponse(vDOCDT);

    return xData;
}

function Common_GetBudget(vBTYY, vBTITM, vBTOR, vPRJCD, vDOCDT, vBTTP, vBTPRD, vNEXTYN) {
    $.extend({
        xResponse: function (BTYY, BTITM, BTOR, PRJCD, DOCDT, BTTP, BTPRD, NEXTYN) {
            var retValue = null;

            var objData = {
                BTYY: BTYY,
                BTITM: BTITM,
                BTOR: BTOR,
                PRJCD: PRJCD,
                DOCDT: DOCDT,
                BTTP: BTTP,
                BTPRD: BTPRD,
                NEXTYN: NEXTYN
            };

            jQuery.ajaxSettings.traditional = true;

            //jQuery ajax
            $.ajax({
                url: encodeURI("/Base/GetBudget"),
                cache: false,
                async: true,
                type: 'POST',
                data: JSON.stringify(objData),
                contentType: "application/json; charset=utf-8",
                async: false,
                success: function (data) {
                    if (isEmpty(data.ErrorMessage)) {
                        retValue = data.BUDGETAMT;
                    }
                    else {
                        parent.Message_Modal(data.ErrorMessage, data.ResponseCode);
                    }
                },
                error: function (msg) {
                    parent.Message_Modal(msg.responseText);
                    retValue = "";
                }
            });

            return retValue;
        }
    });

    var xData = $.xResponse(vBTYY, vBTITM, vBTOR, vPRJCD, vDOCDT, vBTTP, vBTPRD, vNEXTYN);

    return xData;
}

/***********************************************************************
* 달력 컨트롤
***********************************************************************/
// 달력 날짜값을 yyyyMMdd 로 반환
function fnDateToString1(dt) {
    try {
        if (dt == null) {
            return "";
        }

        var sRetValue = "";
        var strTemp = null;

        sRetValue = dt.getFullYear();

        if (sRetValue < "2000") {
            return "";
        }

        strTemp = dt.getMonth() + 1;

        if (strTemp < 10) {
            sRetValue = sRetValue + "0";
        }
        sRetValue = sRetValue + strTemp.toString();

        strTemp = dt.getDate();
        if (strTemp < 10) {
            sRetValue = sRetValue + "0";
        }
        sRetValue = sRetValue + strTemp.toString();

        return sRetValue;
    }
    catch (error) {
        return dt;
    }
}

// 달력 날짜값을 yyyy-MM-dd 로 반환
function fnDateToString2(dt) {
    try {
        if (dt == null) {
            return "";
        }

        var sRetValue = "";
        var strTemp = null;

        sRetValue = dt.getFullYear().toString();

        if (sRetValue < "2000") {
            return "";
        }
        sRetValue = sRetValue + "-";

        strTemp = dt.getMonth() + 1;

        if (strTemp < 10) {
            sRetValue = sRetValue + "0";
        }
        sRetValue = sRetValue + strTemp.toString();
        sRetValue = sRetValue + "-";

        strTemp = dt.getDate();
        if (strTemp < 10) {
            sRetValue = sRetValue + "0";
        }
        sRetValue = sRetValue + strTemp.toString();

        return sRetValue;
    }
    catch (error) {
        return dt;
    }
}


// String을 Date형태로 변경
function fnStringToDate(dt) {

    if (dt != null && dt != undefined && dt.length == 8) {
        var Year = dt.substring(0, 4);
        var Month = dt.substring(4, 6) - 1;
        var Day = dt.substring(6, 8);

        return new Date(Year, Month, Day);
    }
    else {
        return null;
    }
}

function wjs_isDate(value) {
    if (typeof value === "object" && value instanceof Date) {
        return true;
    }
    else {
        return false;
    }
}

/***********************************************************************
* 숫자 컨트롤
***********************************************************************/

function toInt(value) {
    if (isNaN(value)) {
        return 0;
    }
    else if (value == null) {
        return 0;
    }
    else if (value == NaN) {
        return 0;
    }
    else if (value == undefined) {
        return 0;
    }
    else {
        return parseInt(value);
    }
}

function toFloat(value) {
    if (isNaN(value)) {
        return 0;
    }
    else if (value == null) {
        return 0;
    }
    else if (value == NaN) {
        return 0;
    }
    else if (value == undefined) {
        return 0;
    }
    else {
        return parseFloat(value);
    }
}


function toBool(value) {
    if (value == null) {
        return false;
    }
    else if (value == NaN) {
        return false;
    }
    else if (value == undefined) {
        return false;
    }
    else if (value == "N") {
        return false;
    }
    else if (value == "Y") {
        return true;
    }
    else {
        return false;
    }
}

function toDisable(value) {
    if (value == null) {
        return true;
    }
    else if (value == NaN) {
        return true;
    }
    else if (value == undefined) {
        return true;
    }
    else if (value == "N") {
        return true;
    }
    else if (value == "Y") {
        return false;
    }
    else {
        return true;
    }
}
function WJW_isNull(value) {
    if (value == "" || value == null || value == NaN || value == undefined) {
        return true;
    }
    else {
        return false;
    }
}

function setDivCaption(divID, caption) {
    $("#" + divID).html(setDxCaption(caption));
}

//현재 문자열의 시작을 다른 문자열로 채워, 주어진 길이를 만족하는 새로운 문자열을 반환합니다. 채워넣기는 대상 문자열의 시작(좌측)부터 적용됩니다.
// const strl = '15';
// strl.padStart(5,'0'); => 00015
function padStart(targetLength, padString) {
    targetLength = targetLength >> 0; //truncate if number or convert non-number to 0;
    padString = String((typeof padString !== 'undefined' ? padString : ' '));
    if (this.length > targetLength) {
        return String(this);
    }
    else {
        targetLength = targetLength - this.length;
        if (targetLength > padString.length) {
            padString += padString.repeat(targetLength / padString.length); //append to original to ensure we are longer than needed
        }
        return padString.slice(0, targetLength) + String(this);
    }
}

//현재 문자열에 다른 문자열을 채워, 주어진 길이를 만족하는 새로운 문자열을 반환합니다. 채워넣기는 대상 문자열의 끝(우측)부터 적용됩니다.
// const strl = 'kim';
// strl.padEnd(3,','); => kim...
function padEnd(targetLength, padString) {
    targetLength = targetLength >> 0; //floor if number or convert non-number to 0;
    padString = String((typeof padString !== 'undefined' ? padString : ' '));
    if (this.length > targetLength) {
        return String(this);
    }
    else {
        targetLength = targetLength - this.length;
        if (targetLength > padString.length) {
            padString += padString.repeat(targetLength / padString.length); //append to original to ensure we are longer than needed
        }
        return String(this) + padString.slice(0, targetLength);
    }
};

var SetSelectedFlag = function (grid) {

    const pageSize = grid.pageSize();
    const dataSource = grid.getDataSource().store()._array;
    const grd1_rows = grid.getSelectedRowsData();

    const selectedRowIndexes = grd1_rows.map(rowData => {
        const globalIndex = dataSource.findIndex(item =>
            JSON.stringify(item) === JSON.stringify(rowData)
        );

        if (globalIndex !== -1) {
            const pageNumber = Math.floor(globalIndex / pageSize) + 1;
            const pageIndex = globalIndex % pageSize;
            return { globalIndex, pageNumber, pageIndex };
        }
        return null;
    }).filter(index => index !== null);

    selectedRowIndexes.forEach((key) => {
        grid.cellValue(key.globalIndex, "SELECT_YN", true);
    });
}

var SetDummySelectedFlag = function (grid) {
    var grd1_rows = grid.getVisibleRows();

    for (var iLoop = 0; iLoop < grd1_rows.length; iLoop++) {

        if (grd1_rows[iLoop].removed != true || grd1_rows[iLoop].removed == undefined) {
            grid.cellValue(iLoop, "DUMMYFLAG", "Y");
            grid.cellValue(iLoop, "SELECT_YN", true);

            if (grd1_rows[iLoop].isSelected == true) {
                grid.cellValue(iLoop, "SELECT_YN", true);
            }
            else {
                grid.cellValue(iLoop, "SELECT_YN", false);
            }
        }
    }
}

//현재 수정중인 그리드 데이터 전체
async function fnGetAllData(grid, dateCols) {
    const ds = grid.getDataSource();
    await ds.load();                       // 데이터 보장
    let grdDataRows = ds.items().map(r => ({ ...r })); // 전체 아이템 복사

    const editing = grid.option('editing');
    const changes = (editing && Array.isArray(editing.changes)) ? editing.changes : [];

    const keyExpr = grid.option('keyExpr');
    const keyOf = (row) => {
        if (!keyExpr) return row.id ?? row.ID ?? row.key; // 키 미설정 시 추정
        if (Array.isArray(keyExpr)) { return JSON.stringify(keyExpr.reduce((o, k) => (o[k] = row[k], o), {})); }

        return row[keyExpr];
    };
    const normKey = (k) => Array.isArray(keyExpr) ? JSON.stringify(k) : k;

    changes.forEach(ch => {
        if (ch.type === 'insert') {
            grdDataRows.push({ ...ch.data });
        } else if (ch.type === 'update') {
            const idx = grdDataRows.findIndex(r => keyOf(r) === normKey(ch.key));
            if (idx >= 0) grdDataRows[idx] = { ...grdDataRows[idx], ...ch.data };
        } else if (ch.type === 'remove') {
            const k = normKey(ch.key);
            grdDataRows = grdDataRows.filter(r => keyOf(r) !== k);
        }
    });

    var grdFDataRows = fixDateCols(grdDataRows, dateCols);

    return grdFDataRows;
}

//일자변환
const fixDateCols = (arr, dateCols) => {
    if (!Array.isArray(arr)) return arr;

    const toYMD = (v) => {
        if (!v) return v;
        const d = new Date(v);
        if (isNaN(d)) return v;
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    for (let i = 0, len = arr.length; i < len; i++) {
        const row = arr[i];
        if (!row || typeof row !== 'object') continue;
        for (const col of dateCols) {
            if (col in row && row[col]) {
                row[col] = toYMD(row[col]);
            }
        }
    }
    return arr;
};

// 현재 브라우저의 창/탭에 해당하는 세션값으로 리로드.
function nowTab_SessionSet() {
    /*
    if (sessionStorage.getItem("EVS_TAB_ID")) {
        document.cookie = 'wjw_evs_tabkey=' + JSON.parse(sessionStorage.getItem("EVS_TAB_ID"))['key'] + '; path=/; SameSite=Strict';

        $.ajax({
            url: '/Base/SessionStand',
            type: 'POST',
            cache: false,
            async: false,
            //dataType: 'json',
            data: sessionStorage.getItem("EVS_TAB_ID"),
            contentType: "application/json; charset=utf-8",
            success: function (result) {
                //if (result.changed == 'true') {
                //    history.go(0);
                //}
            }
        });
    }*/
}