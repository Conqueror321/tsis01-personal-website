/* Contact form (FR-10): validate in the page language, then hand off to the visitor's mail app.
   Nothing is sent to a server. Messages come from <script type="application/json" id="contact-i18n">. */
(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  var dataNode = document.getElementById('contact-i18n');
  if (!form || !dataNode) return;

  var i18n;
  try {
    i18n = JSON.parse(dataNode.textContent);
  } catch (e) {
    return;
  }
  var msg = i18n.errors;
  var summary = document.getElementById('form-summary');
  var status = document.getElementById('form-status');
  var FIELDS = ['name', 'email', 'message'];
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  var attempted = false;

  function control(name) {
    return form.elements.namedItem(name);
  }

  function values() {
    return {
      name: control('name').value.trim(),
      email: control('email').value.trim(),
      message: control('message').value.trim()
    };
  }

  /* Returns [{ field, message }] in field order; empty when everything is valid. */
  function validate(v) {
    var errors = [];
    if (v.name.length === 0) errors.push({ field: 'name', message: msg.nameRequired });
    else if (v.name.length > 80) errors.push({ field: 'name', message: msg.nameLong });

    if (v.email.length === 0) errors.push({ field: 'email', message: msg.emailRequired });
    else if (v.email.length > 254 || !EMAIL_PATTERN.test(v.email)) errors.push({ field: 'email', message: msg.emailInvalid });

    if (v.message.length === 0) errors.push({ field: 'message', message: msg.messageRequired });
    else if (v.message.length < 10) errors.push({ field: 'message', message: msg.messageShort });
    else if (v.message.length > 2000) errors.push({ field: 'message', message: msg.messageLong });
    return errors;
  }

  function recipient() {
    var node = document.querySelector('.email[data-user][data-domain]');
    return node ? node.getAttribute('data-user') + '@' + node.getAttribute('data-domain') : '';
  }

  function buildMailto(v) {
    var subject = i18n.subjectPrefix + ': ' + v.name;
    var body = v.message + '\r\n\r\n' + v.name + ' <' + v.email + '>';
    return 'mailto:' + recipient() + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  function errorNode(name) {
    return document.getElementById('cf-' + name + '-error');
  }

  function showErrors(errors) {
    var byField = {};
    errors.forEach(function (e) {
      byField[e.field] = e.message;
    });
    FIELDS.forEach(function (name) {
      var input = control(name);
      if (byField[name]) {
        input.setAttribute('aria-invalid', 'true');
        errorNode(name).textContent = byField[name];
      } else {
        input.removeAttribute('aria-invalid');
        errorNode(name).textContent = '';
      }
    });

    summary.textContent = '';
    if (!errors.length) return;
    var intro = document.createElement('p');
    intro.textContent = msg.summary;
    var list = document.createElement('ul');
    errors.forEach(function (e) {
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = '#cf-' + e.field;
      link.textContent = e.message;
      link.addEventListener('click', function (event) {
        event.preventDefault();
        control(e.field).focus();
      });
      item.appendChild(link);
      list.appendChild(item);
    });
    summary.appendChild(intro);
    summary.appendChild(list);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    attempted = true;
    status.textContent = '';
    var v = values();
    var errors = validate(v);
    showErrors(errors);
    if (errors.length) {
      control(errors[0].field).focus();
      return;
    }
    status.textContent = i18n.success;
    window.location.href = buildMailto(v);
  });

  /* After the first attempt, re-check a field as the visitor corrects it (errors only clear here). */
  FIELDS.forEach(function (name) {
    control(name).addEventListener('input', function () {
      if (!attempted || control(name).getAttribute('aria-invalid') !== 'true') return;
      var stillWrong = validate(values()).some(function (e) {
        return e.field === name;
      });
      if (!stillWrong) {
        control(name).removeAttribute('aria-invalid');
        errorNode(name).textContent = '';
      }
    });
  });
})();
