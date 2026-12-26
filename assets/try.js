'use strict';
// The free week, in three steps: sign in, start, drive. Words come from assets/i18n.js through tr() in assets/site.js.
(() => {
  const $ = id => document.getElementById(id);
  const main = $('main');
  // Another server can be named for testing, but only by a copy of this page running on the same PC.
  const local = u => { try { return /^(127\.0\.0\.1|localhost)$/.test(new URL(u).hostname); } catch { return false; } };
  const other = new URLSearchParams(location.search).get('api');
  const API = (local(location.href) && local(other) ? other : main.dataset.api).replace(/\/+$/, '');
  const KEY = 'xenith-web-session-v1';
  const say = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(String(v ?? '')), tr(key));
  // Text that is one entry of the dictionary keeps its key, so a change of language reaches it by itself.
  const put = (el, key) => { el.dataset.i18n = key; el.textContent = tr(key); };

  let session = null;
  try { session = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch {}
  let currentOffer = null, currentAccount = null, draw = null;

  const saveSession = s => {
    session = s;
    try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch {}
    document.dispatchEvent(new Event('xenith:session'));
  };

  function setStep(n) {
    $('step-auth').hidden = n !== 1;
    $('step-trial').hidden = n !== 2;
    $('step-download').hidden = n !== 3;
    for (const li of $('progress').children) {
      const k = Number(li.dataset.step);
      li.className = k < n ? 'done' : k === n ? 'now' : '';
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    }
  }

  async function api(path, body, auth = false) {
    try { return await callServer(API, path, body, auth ? () => session : undefined, saveSession); }
    catch (e) { if (e.status === 401 && auth) { saveSession(null); setStep(1); } throw e; }
  }

  // A button that is waiting says so, and gets its own words back whatever happens.
  async function busy(button, waiting, err, work) {
    const own = button.dataset.i18n;
    err.textContent = ''; button.disabled = true; put(button, waiting);
    try { await work(); } catch (e) { err.textContent = e.message; } finally { button.disabled = false; put(button, own); }
  }

  const fmtDate = ms => ms ? new Date(ms).toLocaleDateString(langPref === 'en' ? 'en-AU' : langPref, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  async function enterSignedIn() {
    currentAccount = await api('/v1/account', undefined, true);
    const running = currentAccount.ready || currentAccount.stage === 'trialing' || currentAccount.stage === 'active';
    if (!running || currentAccount.renews) try { currentOffer = await api('/v1/offer', { pc: null }, true); } catch (e) { if (!running) throw e; }
    if (running) return showReady(currentAccount);
    showStart(currentAccount, currentOffer);
  }

  const lines = (list, items) => list.replaceChildren(...items.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));

  function showStart(acct, offer) {
    draw = () => {
      // A new driver starts with a card. Someone the server lets in without one, like an invited tester, never sees a price.
      const isTester = !!offer.testerEligible, open = offer.startsOpen !== false, fresh = !isTester && acct.stage === 'none';
      const free = fresh && !acct.requiresCard, card = fresh && !free && offer.trial === true;
      $('trial-email').textContent = acct.email || session?.email || '';
      if (isTester) $('back-to-tester').hidden = false;
      // Someone who has had the free week isn't promised another one.
      put($('try-h'), free || card || isTester ? 'tpH1' : 'acctHeadingEnded');
      put($('try-lead'), card ? 'tpLead' : free || isTester ? 'tpLeadFree' : 'acctSummaryEnded');
      put($('public-heading'), free || card ? 'tpStartH' : 'acctOfferHeading');
      $('public-badge').hidden = free || !open;
      $('public-badge').textContent = offerLine(offer);
      lines($('public-terms'), !open ? [] : free ? [say('tpT1'), say('tpT2'), say('tpT3')] : offerTerms(offer));
      $('public-note').hidden = open; $('public-note').textContent = open ? '' : say('tpPaused');
      $('methods-note').textContent = free || !open ? '' : say('acctMethodsStripe');
      $('start-free-trial').hidden = !free || !open;
      $('start-checkout').hidden = free || !open;
      put($('start-checkout'), card ? 'acctAddCard' : 'acctCheckoutTrial');
    };
    $('tester-err').textContent = $('public-err').textContent = '';
    $('tester-panel').hidden = !offer.testerEligible;
    $('public-panel').hidden = !!offer.testerEligible;
    $('back-to-tester').hidden = true;
    draw(); setStep(2);
  }

  let release = null;
  async function loadInstaller() {
    release = await offeredInstaller(API).catch(() => null);
    linkInstaller($('dl-link'), release);
    $('dl-held').hidden = !!release;
    $('dl-unsigned').hidden = !release;
    $('dl-size').textContent = installerSize(release);
  }

  function showReady(acct) {
    loadInstaller();
    draw = () => {
      $('dl-size').textContent = installerSize(release);
      const email = acct.email || session?.email || '';
      $('dl-email').textContent = email;
      $('dl-next').textContent = say('tpReadyP', { email });
      $('dl-status').textContent = acct.tester ? say('acctSummaryTester', { date: fmtDate(acct.ends) })
        : acct.stage === 'trialing' && !acct.renews ? say('tpEnds', { date: fmtDate(acct.ends) })
        : acct.renews && acct.stage === 'trialing' ? say('acctSummaryTrialCard', { date: fmtDate(acct.ends), price: currentOffer ? offerPrice(currentOffer) : offerMoney(1499, 'usd') })
        : acct.renews ? say('acctSummaryRenews', { date: fmtDate(acct.ends) }) : say('acctSummaryCancelled', { date: fmtDate(acct.ends) });
    };
    draw(); setStep(3);
  }

  // ---- 1: sign in with a code
  let sentTo = '';
  const sent = () => { $('code-sent').textContent = sentTo ? say('acctCodeSent', { email: sentTo }) : ''; };
  $('email-form').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim();
    if (!/^\S+@\S+\.\S{2,}$/.test(email)) { $('auth-err').textContent = say('acctErrEmailInvalid'); $('email').focus(); return; }
    await busy($('send-code'), 'acctSending', $('auth-err'), async () => {
      await api('/v1/auth/start', { email });
      sentTo = email; sent();
      $('email-form').hidden = true;
      $('code-form').hidden = false;
      $('code').value = '';
      $('code').focus();
    });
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
    if (!code) { $('code-err').textContent = say('acctErrCodeEmpty'); $('code').focus(); return; }
    await busy($('verify-code'), 'acctChecking', $('code-err'), async () => {
      const tok = await api('/v1/auth/finish', { email, code, device: 'Website signup' });
      saveSession({ access: tok.access, refresh: tok.refresh, email: tok.email || email });
      await enterSignedIn();
    });
  };

  // ---- 2: start. Testers and the free week need no card and never leave this page; only a subscription goes to Stripe.
  const begin = (button, waiting, err, path, body) => { button.onclick = () => busy(button, waiting, err, async () => { currentAccount = await api(path, body, true); showReady(currentAccount); }); };
  begin($('activate-tester'), 'acctActivating', $('tester-err'), '/v1/tester/activate', {});
  begin($('start-free-trial'), 'tpStarting', $('public-err'), '/v1/trial/start', { pc: null });
  $('show-public-preview').onclick = () => { $('tester-panel').hidden = true; $('public-panel').hidden = false; $('back-to-tester').hidden = false; };
  $('back-to-tester').onclick = () => { $('public-panel').hidden = true; $('tester-panel').hidden = false; };
  $('start-checkout').onclick = () => currentOffer && busy($('start-checkout'), 'acctOpeningStripe', $('public-err'), async () => {
    const res = await api('/v1/checkout', { pc: null, trial: currentOffer.trial === true, amount: currentOffer.amount, currency: currentOffer.currency, returnUrl: location.origin + location.pathname }, true);
    if (!res?.url) throw new Error(say('acctErrStripeNoUrl'));
    location.href = res.url;
  });

  // ---- 3: drive
  const signOut = async () => {
    try { if (session?.access) await api('/v1/auth/signout', {}, true); } catch {}
    saveSession(null); draw = null;
    put($('try-h'), 'tpH1'); put($('try-lead'), 'tpLead');
    $('code-form').hidden = true;
    $('email-form').hidden = false;
    setStep(1);
  };
  $('signout-trial').onclick = signOut;
  $('signout-dl').onclick = signOut;
  $('refresh-account').onclick = () => enterSignedIn().catch(e => { $('dl-status').textContent = e.message; });

  // Another language or the other voices: sentences with a date, a price or an address in them are written again.
  document.addEventListener('xenith:applied', () => { sent(); draw?.(); });

  // Carry on where this browser left off, also on the way back from Stripe.
  setStep(1);
  const paid = backFromStripe() === 'paid';
  // Stripe can send the browser back a moment before it tells our server, so wait before offering the same thing again.
  const settle = async () => {
    for (let i = 0; paid && i < 12; i++) {
      if (['trialing', 'active'].includes((await api('/v1/account', undefined, true)).stage)) break;
      if (!i) { $('send-code').disabled = true; put($('try-lead'), 'acctConfirming'); }
      await new Promise(r => setTimeout(r, 1500));
    }
    $('send-code').disabled = false; put($('try-lead'), 'tpLead');
    await enterSignedIn();
  };
  offerGoogle(API, $('google-row'));
  (async () => {
    const code = backFromGoogle($('auth-err'));
    if (code) try {
      const tok = await api('/v1/auth/web-exchange', { code });
      saveSession({ access: tok.access, refresh: tok.refresh, email: tok.email || '' });
    } catch (e) { $('auth-err').textContent = e.status === 401 ? say('acctErrLinkExpired') : e.message; }
    // Only our server can end a session. Anything else that goes wrong is said, and a reload picks up where this left off.
    if (session?.access) await settle().catch(e => { setStep(1); $('send-code').disabled = false; put($('try-lead'), 'tpLead'); $('auth-err').textContent = e.message; });
  })();
})();
