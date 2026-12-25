'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const main = $('main');
  const API = main.dataset.api.replace(/\/+$/, '');
  const KEY = 'xenith-web-session-v1';

  let session = null;
  try { session = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch {}
  let currentAccount = null;
  let currentOffer = null;

  const saveSession = s => {
    session = s;
    try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch {}
  };

  const fmtDate = ms => ms ? new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const fmtDateTime = ms => ms ? new Date(ms).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';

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
      if (r.status === 401 && auth) { saveSession(null); showAuth(); }
      throw new Error(data?.error?.message || `Request failed (${r.status}).`);
    }
    return data;
  }

  function showAuth() {
    $('acct-auth').hidden = false;
    $('acct-home').hidden = true;
    $('code-form').hidden = true;
    $('email-form').hidden = false;
    const hint = $('review-hint');
    if (hint) hint.textContent = 'Sign in above with your email code (or Google when it is connected), then tell us what Xenith Radio is like to drive with. Reviews appear on the home page once approved.';
  }

  async function loadAccount() {
    $('acct-err').textContent = '';
    currentAccount = await api('/v1/account', undefined, true);
    currentOffer = null;
    const cardFreeTrial = currentAccount.cardFreeTrial ?? (currentAccount.stage === 'trialing' && !currentAccount.renews && !currentAccount.cancelled && !currentAccount.tester && !currentAccount.guest);
    const needOffer = currentAccount.stage === 'none' || currentAccount.stage === 'ended' || cardFreeTrial;
    if (needOffer) {
      try { currentOffer = await api('/v1/offer', { pc: null }, true); } catch {}
    }
    renderAccount(currentAccount, currentOffer);
    document.dispatchEvent(new Event('xenith:prefs'));
  }

  function renderAccount(a, offer) {
    $('acct-auth').hidden = true;
    $('acct-home').hidden = false;
    $('acct-email').textContent = a.email || session?.email || '';
    const hint = $('review-hint');
    if (hint) hint.textContent = `Signed in as ${a.email || session?.email || 'a Xenith driver'} — tell us what Xenith Radio is like to drive with. Your review appears on the home page once approved.`;
    const cardFreeTrial = a.cardFreeTrial ?? (a.stage === 'trialing' && !a.renews && !a.cancelled && !a.tester && !a.guest);
    const hasPortal = a.hasBillingPortal ?? (a.sells && !cardFreeTrial && !a.tester && !a.guest);

    const badge = $('acct-badge');
    if (a.tester) {
      badge.className = 'badge-tester'; badge.textContent = 'Closed Alpha Private Tester — Active';
      $('acct-heading').textContent = 'Closed-alpha access active';
      $('acct-summary').textContent = `Card-free closed-alpha access is active until ${fmtDate(a.ends)}. No card on file and nothing is charged.`;
    } else if (a.guest) {
      badge.className = 'badge-tester'; badge.textContent = 'Guest Pass — Active';
      $('acct-heading').textContent = 'Guest access active';
      $('acct-summary').textContent = `Active until ${fmtDate(a.ends)}. Nothing to pay.`;
    } else if (cardFreeTrial) {
      badge.className = 'badge-tester'; badge.textContent = '7-Day Card-Free Trial — Active';
      $('acct-heading').textContent = 'Your 7-day free James trial is running';
      $('acct-summary').textContent = `Active until ${fmtDateTime(a.ends)}. No payment method is required and nothing is charged when it ends. You can optionally subscribe below if you want James to keep running after your trial.`;
    } else if (a.stage === 'active' || a.stage === 'trialing') {
      badge.className = 'badge-tester'; badge.textContent = a.renews ? 'Subscription Active' : 'Cancelled — Active Until End';
      $('acct-heading').textContent = a.title || 'Xenith Driver';
      $('acct-summary').textContent = a.renews
        ? `Your subscription renews on ${fmtDate(a.ends)}.`
        : `Cancelled. James stays active until ${fmtDateTime(a.ends)}, and nothing more is charged.`;
    } else if (a.stage === 'past_due') {
      badge.className = 'badge-price'; badge.textContent = 'Payment Needed';
      $('acct-heading').textContent = 'Your last payment did not go through';
      $('acct-summary').textContent = a.why || 'Update your payment method in Stripe to restart James. Paul and lap analysis still work.';
    } else if (a.stage === 'ended') {
      badge.className = 'badge-price'; badge.textContent = 'Trial / Plan Ended';
      $('acct-heading').textContent = 'Your James plan has ended';
      $('acct-summary').textContent = 'Paul (Crew Chief) and local lap analysis stay free to use. Subscribe below whenever you want James back.';
    } else {
      badge.className = 'badge-price'; badge.textContent = 'Free Tier — Paul & Telemetry';
      $('acct-heading').textContent = 'No James trial started yet';
      $('acct-summary').textContent = 'Download Xenith Radio for Windows and press Try James inside the app to start your instant 7-day card-free trial — no card needed.';
    }

    const activeMeter = a.stage === 'trialing' || a.stage === 'active';
    $('acct-meter-box').hidden = !activeMeter;
    if (activeMeter) {
      const pct = Math.min(100, Math.max(0, Number(a.used || 0)));
      $('acct-used-label').textContent = `${pct}% of this week used`;
      $('acct-reset-label').textContent = a.resets ? `Resets ${fmtDateTime(a.resets)}` : '';
      $('acct-meter-bar').setAttribute('aria-valuenow', String(pct));
      $('acct-meter-fill').style.width = pct + '%';
      $('acct-meter-bar').classList.toggle('warn', pct >= 85);
      $('acct-text-budget').textContent = a.textUsed != null
        ? `Text analysis reserve: ${a.textUsed}% used (${100 - a.textUsed}% remaining if weekly voice time fills up).`
        : '';
    }

    // Card-free tester activation
    const showTester = !!(offer?.testerEligible && (a.stage === 'none' || a.stage === 'ended'));
    $('acct-tester-box').hidden = !showTester;
    if (showTester) {
      $('acct-tester-copy').textContent = offer.testerNote || 'You are on the authorized closed-alpha tester list. Activate card-free access with zero charges.';
    }

    // Optional voluntary Stripe subscription (for ended plans OR voluntary conversion during card-free trial — P108-03)
    const showSub = !!(offer && !showTester && (a.stage === 'ended' || cardFreeTrial) && offer.startsOpen !== false);
    $('acct-subscribe-box').hidden = !showSub;
    if (showSub) {
      $('acct-offer-badge').textContent = offer.placeholder
        ? `Closed alpha test price ${offer.price}/month · Target ${offer.targetPrice || 'US$14.99'}/month`
        : `${offer.price}/${offer.every || 'month'}`;
      $('acct-offer-heading').textContent = cardFreeTrial
        ? 'Optional: subscribe now to keep James after your trial'
        : 'Subscribe to James';
      $('acct-offer-terms').replaceChildren(...(offer.say || []).map(t => {
        const li = document.createElement('li'); li.textContent = t; return li;
      }));
      $('acct-methods-note').textContent = offer.paymentMethods?.length
        ? 'Stripe Checkout payment methods: ' + offer.paymentMethods.join(', ') + '.'
        : 'Processed securely by Stripe. Xenith Radio never sees your card details.';
      $('acct-checkout').textContent = cardFreeTrial ? 'Continue to Stripe Checkout' : 'Subscribe to James';
    }

    // Paid Stripe subscription controls — NEVER shown on card-free trial (P108-02/03)
    $('acct-portal').hidden = !hasPortal;
    $('acct-cancel').hidden = !(hasPortal && a.renews);
    $('acct-resume').hidden = !(hasPortal && !a.renews && a.cancelled);
  }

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
    $('code-form').hidden = true; $('email-form').hidden = false; $('code-err').textContent = ''; $('email').focus();
  };

  $('code-form').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim(), code = $('code').value.trim();
    $('code-err').textContent = '';
    if (!code) { $('code-err').textContent = 'Enter the 6-digit code from your email.'; return; }
    $('verify-code').disabled = true; $('verify-code').textContent = 'Checking…';
    try {
      const tok = await api('/v1/auth/finish', { email, code, device: 'Website account' });
      saveSession({ access: tok.access, refresh: tok.refresh, email: tok.email || email });
      await loadAccount();
    } catch (err) {
      $('code-err').textContent = err.message;
    } finally {
      $('verify-code').disabled = false; $('verify-code').textContent = 'Continue';
    }
  };

  $('acct-activate-tester').onclick = async () => {
    $('acct-err').textContent = '';
    $('acct-activate-tester').disabled = true; $('acct-activate-tester').textContent = 'Activating…';
    try {
      await api('/v1/tester/activate', {}, true);
      await loadAccount();
    } catch (err) {
      $('acct-err').textContent = err.message;
    } finally {
      $('acct-activate-tester').disabled = false; $('acct-activate-tester').textContent = 'Activate free closed-alpha access';
    }
  };

  $('acct-checkout').onclick = async () => {
    if (!currentOffer) return;
    $('acct-err').textContent = '';
    $('acct-checkout').disabled = true; $('acct-checkout').textContent = 'Opening Stripe…';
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
      $('acct-err').textContent = err.message;
      $('acct-checkout').disabled = false;
      $('acct-checkout').textContent = 'Continue to Stripe Checkout';
    }
  };

  $('acct-portal').onclick = async () => {
    $('acct-err').textContent = '';
    $('acct-portal').disabled = true;
    try {
      const res = await api('/v1/portal', {}, true);
      if (res?.url) location.href = res.url;
    } catch (err) {
      $('acct-err').textContent = err.message;
    } finally {
      $('acct-portal').disabled = false;
    }
  };

  $('acct-cancel').onclick = async () => {
    $('acct-err').textContent = '';
    $('acct-cancel').disabled = true;
    try {
      await api('/v1/renew', { on: false }, true);
      await loadAccount();
    } catch (err) {
      $('acct-err').textContent = err.message;
    } finally {
      $('acct-cancel').disabled = false;
    }
  };

  $('acct-resume').onclick = async () => {
    $('acct-err').textContent = '';
    $('acct-resume').disabled = true;
    try {
      await api('/v1/renew', { on: true }, true);
      await loadAccount();
    } catch (err) {
      $('acct-err').textContent = err.message;
    } finally {
      $('acct-resume').disabled = false;
    }
  };

  $('acct-refresh').onclick = () => loadAccount().catch(e => { $('acct-err').textContent = e.message; });
  $('acct-signout').onclick = async () => {
    try { if (session?.access) await api('/v1/auth/signout', {}, true); } catch {}
    saveSession(null);
    showAuth();
  };

  // Continue with Google (W49): ask the server which providers are configured. Enabled ->
  // redirect to the web sign-in begin endpoint; not yet configured -> honest plain-English note,
  // never a dead error page.
  let googleEnabled = false;
  async function loadGoogleProvider() {
    try {
      const d = await api('/v1/auth/providers');
      googleEnabled = d?.google === true || d?.google?.enabled === true
        || (Array.isArray(d?.providers) && d.providers.includes('google'))
        || d?.providers?.google === true || d?.providers?.google?.enabled === true
        || (Array.isArray(d) && d.includes('google'));
    } catch { googleEnabled = false; }
    const note = $('google-note');
    if (note) note.hidden = googleEnabled;
  }
  const googleBtn = $('google-signin');
  if (googleBtn) googleBtn.onclick = () => {
    if (googleEnabled) {
      const ret = encodeURIComponent(location.origin + location.pathname);
      location.href = API + '/signin/web/begin?return=' + ret;
    } else {
      const note = $('google-note');
      if (note) note.hidden = false;
      $('auth-err').textContent = '';
    }
  };
  loadGoogleProvider();

  // Google web return (W49): #web_code=... in the URL fragment -> exchange it for a bearer
  // session, then clear the hash so the one-time code never lingers in the address bar.
  async function exchangeWebCode() {
    let code = null;
    try { code = new URLSearchParams(location.hash.replace(/^#/, '')).get('web_code'); } catch {}
    if (!code) return false;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const tok = await api('/v1/auth/web-exchange', { code });
      saveSession({ access: tok.access || tok.token, refresh: tok.refresh || null, email: tok.email || tok.account?.email || '' });
      return true;
    } catch (err) {
      $('auth-err').textContent = err.message || 'That sign-in link had expired. Use your email code below instead.';
      return false;
    }
  }

  // Leave a review (#review, W49): signed-in drivers post real feedback; it renders on the
  // home page once approved. No fake ratings are ever shown state-side.
  const reviewForm = $('review-form');
  if (reviewForm) reviewForm.onsubmit = async e => {
    e.preventDefault();
    const rating = Number($('review-rating').value);
    const text = $('review-text').value.trim();
    const tag = $('review-tag').value.trim();
    $('review-err').textContent = '';
    $('review-done').textContent = '';
    if (!session?.access) {
      $('review-err').textContent = 'Sign in above first — reviews are posted from your Xenith Radio account, so we know they come from a real driver.';
      $('acct-auth').scrollIntoView({ block: 'start' });
      return;
    }
    if (!rating || rating < 1 || rating > 5) { $('review-err').textContent = 'Choose a star rating first.'; $('review-rating').focus(); return; }
    if (!text) { $('review-err').textContent = 'Write a few words about your drive.'; $('review-text').focus(); return; }
    $('review-submit').disabled = true; $('review-submit').textContent = 'Posting…';
    try {
      await api('/v1/reviews', { rating, text, tag: tag || undefined }, true);
      reviewForm.reset();
      $('review-done').textContent = 'Thank you — your review has been sent and will appear on the home page once approved.';
    } catch (err) {
      $('review-err').textContent = err.message;
    } finally {
      $('review-submit').disabled = false; $('review-submit').textContent = 'Post review';
      document.dispatchEvent(new Event('xenith:prefs'));
    }
  };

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
        try { fetch(API + '/v1/events/download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitorId: vid(), release: '0.8.0-preview.109', page: location.pathname || '/account.html', qaTest: isQa() }), keepalive: true }).catch(() => {}); } catch {}
      });
    }
  })();

  (async () => {
    await exchangeWebCode();
    if (session?.access) {
      loadAccount().catch(() => { saveSession(null); showAuth(); });
    } else {
      showAuth();
    }
  })();
})();
