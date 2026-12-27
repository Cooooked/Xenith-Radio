'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const form = byId('form'), fields = byId('fields'), send = byId('send');
  const status = byId('status'), detail = byId('detail');
  const endpoint = 'https://xenith-radio-beta.azurewebsites.net/v1/support/bug';
  let pending = null;
  const ready = () => {
    if (!window.crypto?.randomUUID) {
      status.textContent = tr('supOld');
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
      detail.setCustomValidity(tr('supShort'));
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
    status.textContent = tr('supSending');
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
          ? tr('supMany')
          : tr('supCheck');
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
      status.textContent = tr('supUnsure');
      send.dataset.i18n = 'supRetry'; send.textContent = tr('supRetry');
    } finally {
      clearTimeout(timeout);
      if (!form.hidden) send.disabled = false;
    }
  });
  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(byId('reference').textContent);
      byId('feedback').textContent = tr('supCopied');
    } catch {
      byId('feedback').textContent = tr('supCopyBy');
    }
  });
})();
