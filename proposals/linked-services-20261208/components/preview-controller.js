(function (window, document) {
  'use strict';

  function init() {
    var form = document.getElementById('partner-quote-form');
    var preview = document.getElementById('quote-preview');
    var body = document.getElementById('quote-preview-body');
    var title = document.getElementById('quote-preview-title');
    var mailLink = document.getElementById('request-mail');
    var selection = window.HHPartnerSelection;
    if (!form || !preview || !body || !selection || form.dataset.previewControllerReady === 'true') return;
    form.dataset.previewControllerReady = 'true';
    // This controller is only for the local review file, never the live site's
    // submission endpoint. Remove an accidentally retained inline submit hook.
    form.removeAttribute('onsubmit');
    selection.init(form);
    var requestText = '';
    var LIMITS = { name: 120, contact: 60, email: 254, purpose: 150, people: 120, vehicles: 200, message: 2000, partner_request_notes: 1500 };

    function field(name) { return form.elements.namedItem(name); }
    function value(name) { var element = field(name); return element && typeof element.value === 'string' ? element.value.trim() : ''; }
    function text(element, content) { element.textContent = content; return element; }
    function node(tag, content, className) {
      var element = document.createElement(tag);
      if (content !== undefined) element.textContent = content;
      if (className) element.className = className;
      return element;
    }
    function shown(content) { return content || '미정'; }
    function dateLabel() {
      var date = value('date');
      if (!date) return '미정';
      var parts = date.split('-');
      return parts.length === 3 ? parts[0] + '년 ' + Number(parts[1]) + '월 ' + Number(parts[2]) + '일' : date;
    }
    function timeLabel() {
      var start = value('time_start'), end = value('time_end');
      if (!start && !end) return '미정';
      var nextDay = start && end && end <= start;
      return shown(start) + ' ~ ' + (nextDay ? '익일 ' : '') + shown(end);
    }
    function estimate() {
      var amount = document.getElementById('est-v');
      var explanation = document.getElementById('est-d');
      return {
        amount: amount && amount.textContent.trim() ? amount.textContent.trim() : '상담 후 안내',
        explanation: explanation ? explanation.textContent.trim() : ''
      };
    }
    function status(message) {
      var target = document.getElementById('quote-preview-status') || document.querySelector('[data-request-status]') || document.getElementById('request-status');
      if (!target) {
        target = node('p', '', 'quote-preview-status');
        target.id = 'quote-preview-status';
        target.setAttribute('role', 'status');
        target.setAttribute('aria-live', 'polite');
        preview.appendChild(target);
      }
      target.textContent = message;
    }
    function appendRow(list, label, content) {
      list.appendChild(node('dt', label));
      list.appendChild(node('dd', shown(content)));
    }
    function checkLimits() {
      Object.keys(LIMITS).forEach(function (name) {
        var element = field(name);
        if (!element || typeof element.setCustomValidity !== 'function') return;
        var tooLong = element.value.length > LIMITS[name];
        element.setCustomValidity(tooLong ? '이 항목은 ' + LIMITS[name].toLocaleString('ko-KR') + '자 이내로 작성해 주세요.' : '');
      });
    }

    function render() {
      var state = selection.read(form);
      var space = estimate();
      var previousCopyArea = document.getElementById('request-copy-fallback');
      if (previousCopyArea) previousCopyArea.remove();
      while (body.firstChild) body.removeChild(body.firstChild);
      var basic = node('dl', undefined, 'quote-preview-fields');
      appendRow(basic, '이름 / 회사명', value('name'));
      appendRow(basic, '연락처', value('contact'));
      appendRow(basic, '이메일', value('email'));
      appendRow(basic, '이용 날짜', dateLabel());
      appendRow(basic, '이용 시간', timeLabel());
      appendRow(basic, '대관 목적', value('purpose'));
      appendRow(basic, '예상 인원', value('people'));
      appendRow(basic, '장비 반입', value('equipment'));
      appendRow(basic, '차량', value('vehicles'));
      body.appendChild(basic);

      var price = node('section', undefined, 'quote-space-estimate');
      price.appendChild(node('h3', '예상 공간 대관료 · 부가세 별도'));
      price.appendChild(node('p', space.amount, 'quote-estimate-amount'));
      if (space.explanation) price.appendChild(node('p', space.explanation, 'quote-estimate-explanation'));
      price.appendChild(node('p', '연계 서비스 비용은 포함되지 않습니다. 정확한 대관료는 상담 후 안내드립니다.', 'quote-estimate-note'));
      body.appendChild(price);

      var services = node('section', undefined, 'quote-partner-services');
      services.appendChild(node('h3', '연계 서비스 요청'));
      if (!state.linkedServicesRequested) services.appendChild(node('p', '연계 서비스 요청 없음 · 공간 대관만 문의합니다.'));
      else if (!state.partners.length) services.appendChild(node('p', '연계 서비스 필요 · 서비스 미정 · 상담을 요청합니다.'));
      else {
        var list = node('ul', undefined, 'quote-selected-list');
        state.partners.forEach(function (partner) {
          var item = node('li');
          item.appendChild(node('strong', partner.service + ' · ' + partner.name));
          list.appendChild(item);
        });
        services.appendChild(list);
        services.appendChild(node('p', '선택하신 업체에 대한 상담 요청이며, 예약은 확정되지 않습니다. 상담 후 비용과 진행 방법을 안내드립니다.', 'quote-estimate-note'));
      }
      if (state.partnerRequestNotes) {
        services.appendChild(node('h4', '서비스 추가 요청사항'));
        services.appendChild(node('p', state.partnerRequestNotes, 'quote-user-note'));
      }
      body.appendChild(services);
      if (value('message')) {
        body.appendChild(node('h3', '추가 요청사항'));
        body.appendChild(node('p', value('message'), 'quote-user-note'));
      }

      var lines = [
        '[한남하우스 대관·연계 견적 요청]', '',
        '이름 / 회사명: ' + shown(value('name')),
        '연락처: ' + shown(value('contact')),
        '이메일: ' + shown(value('email')),
        '이용 날짜: ' + dateLabel(),
        '이용 시간: ' + timeLabel(),
        '대관 목적: ' + shown(value('purpose')),
        '예상 인원: ' + shown(value('people')),
        '장비 반입: ' + shown(value('equipment')),
        '차량: ' + shown(value('vehicles')), '',
        '[공간 대관]',
        '예상 대관료: ' + space.amount + ' (부가세 별도)'
      ];
      if (space.explanation) lines.push(space.explanation);
      lines.push('정확한 대관료는 상담 후 확인합니다. 연계 서비스 비용은 포함하지 않습니다.', '', '[연계 서비스 요청]');
      if (!state.linkedServicesRequested) lines.push('연계 서비스 요청 없음 · 공간 대관만 문의합니다.');
      else if (!state.partners.length) lines.push('연계 서비스 필요 · 서비스 미정 · 상담 요청');
      else state.partners.forEach(function (partner) {
        lines.push('• ' + partner.service + ' · ' + partner.name);
      });
      if (state.partnerRequestNotes) lines.push('서비스 추가 요청사항: ' + state.partnerRequestNotes);
      if (value('message')) lines.push('', '[추가 요청사항]', value('message'));
      lines.push('', '선택하신 업체에 대한 상담 요청이며, 예약은 확정되지 않습니다. 서비스 비용은 대관료와 별도이며, 상담 후 안내드립니다.');
      requestText = lines.join('\n');
      if (mailLink) {
        var subject = '[한남하우스 견적 요청] ' + shown(value('name')) + ' / ' + dateLabel();
        mailLink.href = 'mailto:hhannam.house@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(requestText);
      }
      return requestText;
    }

    function revealPreview() {
      render();
      preview.hidden = false;
      if (title) {
        title.setAttribute('tabindex', '-1');
        title.focus({ preventScroll: true });
      }
      preview.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      status('문의 내용 미리보기를 작성했습니다. 아직 접수되지 않았습니다.');
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      checkLimits();
      if (!form.reportValidity()) return;
      revealPreview();
    }, true);

    function refreshIfOpen() {
      checkLimits();
      if (!preview.hidden) render();
    }
    form.addEventListener('input', refreshIfOpen);
    form.addEventListener('change', refreshIfOpen);
    document.addEventListener('hh:partner-selection-change', function () {
      if (!preview.hidden) render();
    });
    form.addEventListener('reset', function () {
      window.setTimeout(function () {
        if (!preview.hidden) {
          render();
          status('입력 내용을 초기화했습니다. 필요한 정보를 다시 작성해 주세요.');
        }
        checkLimits();
      }, 0);
    });

    function copyFallback(content) {
      var old = document.getElementById('request-copy-fallback');
      if (old) old.remove();
      var area = node('textarea', undefined, 'request-copy-fallback');
      area.id = 'request-copy-fallback';
      area.value = content;
      area.readOnly = true;
      area.rows = 10;
      area.setAttribute('aria-label', '복사할 견적 요청 내용');
      preview.appendChild(area);
      area.focus();
      area.select();
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (_) {}
      if (copied) {
        area.remove();
        status('견적 요청 내용을 복사했습니다. 이메일이나 메시지에 붙여 넣어 주세요.');
      } else {
        status('자동 복사가 지원되지 않아 내용을 선택했습니다. 복사 단축키를 눌러 복사해 주세요.');
      }
    }

    document.querySelectorAll('[data-request-copy]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        checkLimits();
        if (!form.reportValidity()) return;
        render();
        if (window.navigator.clipboard && typeof window.navigator.clipboard.writeText === 'function') {
          window.navigator.clipboard.writeText(requestText).then(function () {
            status('견적 요청 내용을 복사했습니다. 이메일이나 메시지에 붙여 넣어 주세요.');
          }).catch(function () { copyFallback(requestText); });
        } else copyFallback(requestText);
      });
    });
    document.querySelectorAll('[data-request-edit]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var first = form.querySelector('input:not([type="hidden"]),select,textarea');
        if (first) first.focus({ preventScroll: true });
      });
    });
    document.querySelectorAll('[data-request-print]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        checkLimits();
        if (!form.reportValidity()) return;
        render();
        window.print();
      });
    });
    if (mailLink) mailLink.addEventListener('click', function (event) {
      checkLimits();
      if (!form.reportValidity()) { event.preventDefault(); return; }
      render();
      status('메일 앱에서 내용을 확인한 뒤 직접 발송해 주세요. 이 화면에서는 문의를 전송하지 않습니다.');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(window, document);
