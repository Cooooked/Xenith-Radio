'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const form = byId('form'), fields = byId('fields'), send = byId('send');
  const status = byId('status'), detail = byId('detail');
  const endpoint = 'https://xenith-radio-beta.azurewebsites.net/v1/support/bug';
  let pending = null;
  const ready = () => {
    if (!window.crypto?.randomUUID) {
      status.textContent = 'Please use a current browser over HTTPS or send a report from the app.';
      return;
    }
    send.disabled = false;
  };
  ready();
  detail.addEventListener('input', () => detail.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (send.disabled || form.hidden) return;
    if (detail.value.trim().length < 5) {
      detail.setCustomValidity('Please describe the issue in a few words.');
      detail.reportValidity();
      return;
    }
    // Reuse the request id after a timeout. Never keep a report in browser storage.
    if (!pending) pending = {
      source: 'website', description: '[' + byId('area').value + '] ' + detail.value.trim(),
      sim: byId('sim').value, replyTo: byId('email').value.trim(),
      requestId: crypto.randomUUID().replaceAll('-', '')
    };
    send.disabled = fields.disabled = true;
    status.textContent = 'Sending to Xenith support…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(pending), signal: controller.signal
      });
      if (response.status === 400 || response.status === 429) {
        pending = null;
        fields.disabled = false;
        status.textContent = response.status === 429
          ? 'Too many requests. Wait ten minutes and try again.'
          : 'Check the reply email and description, then try again.';
        return;
      }
      const receipt = await response.json();
      if (response.status !== 202 || receipt.ok !== true || !/^XR-BUG-\d{8}-\d{4,}$/.test(receipt.ticketId)) throw Error();
      byId('reference').textContent = receipt.ticketId;
      pending = null;
      form.reset();
      form.hidden = true;
      status.textContent = '';
      byId('receipt').hidden = false;
      byId('opened').focus();
    } catch {
      status.textContent = 'We couldn’t confirm receipt. Retry here with the same details to avoid opening a second ticket.';
      send.textContent = 'Retry this ticket';
    } finally {
      clearTimeout(timeout);
      if (!form.hidden) send.disabled = false;
    }
  });
  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(byId('reference').textContent);
      byId('feedback').textContent = 'Reference copied.';
    } catch {
      byId('feedback').textContent = 'Select the reference above to copy it.';
    }
  });
})();
