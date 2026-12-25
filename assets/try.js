'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const main = $('main');
  const params = new URLSearchParams(location.search);
  const apiOverride = params.get('api');
  const isSafeApi = u => {
    try {
      const a = new URL(u);
      return a.protocol === 'https:' || (a.protocol === 'http:' && (a.hostname === '127.0.0.1' || a.hostname === 'localhost'));
    } catch { return false; }
  };
  const API = (apiOverride && isSafeApi(apiOverride) ? apiOverride : main.dataset.api).replace(/\/+$/, '');
  const KEY = 'xenith-web-session-v1';
  const LOCAL_DL = '';

  let session = null;
  try { session = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch {}
  let currentOffer = null;
  let currentAccount = null;

  const saveSession = s => {
    session = s;
    try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch {}
  };

  function setStep(n) {
    $('step-auth').hidden = n !== 1;
    $('step-trial').hidden = n !== 2;
    $('step-download').hidden = n !== 3;
    for (const li of $('progress').querySelectorAll('li')) {
      const k = Number(li.dataset.step);
      li.className = k < n ? 'done' : k === n ? 'now' : '';
    }
  }

  async function api(path, body, auth = false) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && session?.access) headers['Authorization'] = 'Bearer ' + session.access;
    let r;
    try {
      r = await fetch(API + path, { method: body !== undefined ? 'POST' : 'GET', headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch {
      throw new Error('Could not reach the Xenith server. Check your connection and try again.');
    }
    let data = null;
    try { data = await r.json(); } catch {}
    if (!r.ok) {
      if (r.status === 401 && auth) { saveSession(null); setStep(1); }
      throw new Error(data?.error?.message || `Request failed (${r.status}).`);
    }
    return data;
  }

  const fmtDate = ms => ms ? new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  async function enterSignedIn() {
    currentAccount = await api('/v1/account', undefined, true);
    const entitled = currentAccount.ready || currentAccount.stage === 'trialing' || currentAccount.stage === 'active';
    if (entitled) return showDownload(currentAccount);
    currentOffer = await api('/v1/offer', { pc: null }, true);
    showTrial(currentAccount, currentOffer);
    document.dispatchEvent(new Event('xenith:prefs'));
  }

  function showTrial(acct, offer) {
    $('trial-email').textContent = acct.email || session?.email || '';
    $('tester-err').textContent = '';
    $('public-err').textContent = '';
    const isTester = !!offer.testerEligible;
    $('tester-panel').hidden = !isTester;
    $('public-panel').hidden = isTester;
    $('back-to-tester').hidden = !isTester;

    if (isTester) {
      $('tester-copy').textContent = offer.testerNote || 'You are on the authorized closed-alpha tester list. Activate access with no card details and no charges.';
      const weeks = offer.testerWeeks || 4;
      const lines = [
        `Closed-alpha test access (${weeks} ${weeks === 1 ? 'week' : 'weeks'}) — card-free, zero charges.`,
        'Your free access includes the same weekly allowance as a standard subscriber.',
        'Restricted server-side to authorized private testers during closed alpha.'
      ];
      $('tester-terms').replaceChildren(...lines.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
    }

    const canCardFree = acct.stage === 'none' && offer.trial !== false;
    const badge = offer.placeholder
      ? `${canCardFree ? '7-day card-free trial · ' : ''}Closed alpha test price ${offer.price}/month (target ${offer.targetPrice || 'US$14.99'}/month)`
      : `${canCardFree ? '7-day card-free trial · ' : ''}${offer.price}/${offer.every}`;
    $('public-badge').textContent = badge;
    $('public-heading').textContent = canCardFree ? 'Start your 7-day card-free James trial' : 'Subscribe to James';
    $('public-note').hidden = !offer.note;
    $('public-note').textContent = offer.note || '';
    $('public-terms').replaceChildren(...(offer.say || []).map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
    $('stripe-note').textContent = canCardFree
      ? 'No card required and nothing is charged when your 7-day trial ends. Paul (Crew Chief) and lap analysis stay free either way.'
      : 'Payments are securely processed by Stripe. Xenith Radio never sees your card details.';
    $('methods-note').textContent = !canCardFree && offer.paymentMethods?.length
      ? 'Available payment methods on Stripe Checkout: ' + offer.paymentMethods.join(', ') + '.'
      : '';
    $('start-free-trial').hidden = !canCardFree;
    $('start-free-trial').disabled = offer.startsOpen === false;
    $('start-checkout').hidden = canCardFree;
    $('start-checkout').disabled = offer.startsOpen === false;
    setStep(2);
  }

  async function showDownload(acct) {
    const email = acct.email || session?.email || '';
    $('dl-email').textContent = email;
    $('dl-same-email').textContent = email;
    $('dl-badge').textContent = acct.tester ? 'Closed Alpha Private Tester — Active' : acct.stage === 'trialing' ? '7-Day Card-Free Trial — Active' : 'Subscription Active';
    $('dl-status').textContent = acct.tester
      ? `Card-free closed-alpha test access is active until ${fmtDate(acct.ends)}. No card on file and no charges.`
      : acct.stage === 'trialing' && !acct.renews
        ? `Your 7-day card-free James trial is active until ${fmtDate(acct.ends)}. Nothing is charged when it ends.`
        : `Your ${acct.title || 'Xenith Driver'} plan is active until ${fmtDate(acct.ends)}. Sign into the desktop app with this email and press Start James.`;
    let appInfo = null;
    try { appInfo = await api('/v1/app', undefined, false); } catch {}
    const btn = $('dl-button');
    if (appInfo?.download) {
      btn.href = appInfo.download;
      $('dl-meta').textContent = `Latest Windows build: ${appInfo.preview || appInfo.version} (${(appInfo.size / 1048576).toFixed(1)} MB) · SHA-256 verified.`;
    } else {
      $('dl-meta').textContent = 'Public installer downloads are currently paused during private Closed Alpha testing.';
    }
    document.dispatchEvent(new Event('xenith:prefs'));
    setStep(3);
  }

  // Step 1: Email code sign-in
  $('email-form').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim();
    $('auth-err').textContent = '';
    if (!/^\S+@\S+\.\S{2,}$/.test(email)) { $('auth-err').textContent = 'Enter a valid email address.'; return; }
    $('send-code').disabled = true; $('send-code').textContent = 'Sending…';
    try {
      await api('/v1/auth/start', { email });
      $('email-form').hidden = true;
      $('code-form').hidden = false;
      $('code-sent').textContent = `We sent a 6-digit code to ${email}. It works once, for ten minutes.`;
      $('code').value = '';
      $('code').focus();
    } catch (err) {
      $('auth-err').textContent = err.message;
    } finally {
      $('send-code').disabled = false; $('send-code').textContent = 'Email me a sign-in code';
    }
  };

  $('change-email').onclick = () => {
    $('code-form').hidden = true;
    $('email-form').hidden = false;
    $('code-err').textContent = '';
    $('email').focus();
  };

  $('code-form').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim(), code = $('code').value.trim();
    $('code-err').textContent = '';
    if (!code) { $('code-err').textContent = 'Enter the 6-digit code from your email.'; return; }
    $('verify-code').disabled = true; $('verify-code').textContent = 'Checking…';
    try {
      const tok = await api('/v1/auth/finish', { email, code, device: 'Website signup' });
      saveSession({ access: tok.access, refresh: tok.refresh, email: tok.email || email });
      await enterSignedIn();
    } catch (err) {
      $('code-err').textContent = err.message;
    } finally {
      $('verify-code').disabled = false; $('verify-code').textContent = 'Continue';
    }
  };

  // Step 2a: Authorized card-free tester activation
  $('activate-tester').onclick = async () => {
    $('tester-err').textContent = '';
    $('activate-tester').disabled = true; $('activate-tester').textContent = 'Activating…';
    try {
      const acct = await api('/v1/tester/activate', {}, true);
      currentAccount = acct;
      await showDownload(acct);
    } catch (err) {
      $('tester-err').textContent = err.message;
    } finally {
      $('activate-tester').disabled = false; $('activate-tester').textContent = 'Activate free closed-alpha access';
    }
  };

  // Step 2b: Card-free 7-day James trial (P105-34 — zero card/checkout redirect)
  $('start-free-trial').onclick = async () => {
    $('public-err').textContent = '';
    $('start-free-trial').disabled = true; $('start-free-trial').textContent = 'Starting trial…';
    try {
      const acct = await api('/v1/trial/start', { pc: null }, true);
      currentAccount = acct;
      await showDownload(acct);
    } catch (err) {
      $('public-err').textContent = err.message;
    } finally {
      $('start-free-trial').disabled = false; $('start-free-trial').textContent = 'Start 7-day card-free trial';
    }
  };

  $('show-public-preview').onclick = () => { $('tester-panel').hidden = true; $('public-panel').hidden = false; };
  $('back-to-tester').onclick = () => { $('public-panel').hidden = true; $('tester-panel').hidden = false; };

  // Step 2c: Post-trial paid Stripe Checkout (redirects back here on completion)
  $('start-checkout').onclick = async () => {
    if (!currentOffer) return;
    $('public-err').textContent = '';
    $('start-checkout').disabled = true; $('start-checkout').textContent = 'Opening Stripe…';
    try {
      const returnUrl = location.origin + location.pathname;
      const res = await api('/v1/checkout', {
        pc: null,
        trial: false,
        amount: currentOffer.amount,
        currency: currentOffer.currency,
        returnUrl
      }, true);
      if (res?.url) location.href = res.url;
      else throw new Error('Stripe checkout did not return a page address.');
    } catch (err) {
      $('public-err').textContent = err.message;
      $('start-checkout').disabled = false;
      $('start-checkout').textContent = 'Subscribe to James';
      document.dispatchEvent(new Event('xenith:prefs'));
    }
  };

  const doSignOut = async () => {
    try { if (session?.access) await api('/v1/auth/signout', {}, true); } catch {}
    saveSession(null);
    $('code-form').hidden = true;
    $('email-form').hidden = false;
    setStep(1);
  };
  $('signout-trial').onclick = doSignOut;
  $('signout-dl').onclick = doSignOut;
  $('refresh-account').onclick = () => enterSignedIn().catch(e => { $('dl-status').textContent = e.message; });
  // Privacy-preserving download click beacon (P107-05)
  (() => {
    const qs = new URLSearchParams(location.search);
    if (qs.get('qa') === '1') try { localStorage.setItem('xenith_qa_test', '1'); } catch {}
    const isQa = () => { try { return qs.get('qa') === '1' || localStorage.getItem('xenith_qa_test') === '1'; } catch { return qs.get('qa') === '1'; } };
    const vid = () => { try { let id = localStorage.getItem('xenith_dl_vid'); if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('xenith_dl_vid', id); } return id; } catch { return ''; } };
    let lastAt = 0;
    for (const a of document.querySelectorAll('a[download],a[href*="Xenith-Radio-Setup.exe"]')) {
      a.addEventListener('click', () => {
        try { if (localStorage.getItem('xenith_cookie_consent') === 'rejected') return; } catch {}
        const now = Date.now(); if (now - lastAt < 1500) return; lastAt = now;
        try { fetch(API + '/v1/events/download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitorId: vid(), release: '0.8.0-preview.109', page: location.pathname || '/try.html', qaTest: isQa() }), keepalive: true }).catch(() => {}); } catch {}
      });
    }
  })();

  // Resume existing browser session (including return from Stripe ?checkout=paid)
  if (session?.access) {
    enterSignedIn().catch(() => { saveSession(null); setStep(1); });
  } else {
    setStep(1);
  }
})();
