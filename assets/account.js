'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const main = $('main');
  const API = main.dataset.api.replace(/\/+$/, '');
  const KEY = 'xenith-web-session-v1';

  const LANGS11 = ['en', 'es', 'pt', 'fr', 'de', 'ja', 'ko', 'zh', 'ar', 'hi', 'tr'];
  const curLang = () => { try { const l = localStorage.getItem('xenith_lang'); return LANGS11.includes(l) ? l : 'en'; } catch { return 'en'; } };
  const curFemale = () => { try { return localStorage.getItem('xenith_persona') === 'female'; } catch { return false; } };
  const dateLoc = () => curLang() === 'en' ? 'en-AU' : curLang();
  // Dynamic account copy (status badges/headings/summaries, meter, offer, form states, review
  // hints) lives only in the 11-language dictionary in assets/i18n.js, loaded before this file.
  // {engineer}/{chief} fill from the stored persona.
  function T(key, vars) {
    const dict = (typeof window !== 'undefined' && window.I18N) || globalThis.I18N || {};
    const d = dict[key];
    const lang = curLang(), female = curFemale();
    let s = d ? ((female && d[lang + 'F']) || d[lang] || d.en) : null;
    if (s == null) s = key;
    const names = female ? { engineer: 'Jamie', chief: 'Pauline' } : { engineer: 'James', chief: 'Paul' };
    s = s.split('{engineer}').join(names.engineer).split('{chief}').join(names.chief);
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v ?? ''));
    return s;
  }

  let session = null;
  try { session = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch {}
  let currentAccount = null;
  let currentOffer = null;
  let next = null; // what to do after starting, as a key of the dictionary

  const saveSession = s => {
    session = s;
    try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch {}
    document.dispatchEvent(new Event('xenith:session'));
  };

  const fmtDate = ms => ms ? new Date(ms).toLocaleDateString(dateLoc(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const fmtDateTime = ms => ms ? new Date(ms).toLocaleString(dateLoc(), { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';

  async function api(path, body, auth = false) {
    try { return await callServer(API, path, body, auth ? () => session : undefined, saveSession); }
    catch (e) { if (e.status === 401 && auth) { saveSession(null); showAuth(); } throw e; }
  }

  // Only a signed-in driver can post, so only a signed-in driver gets the form.
  function hintReview() {
    const inside = !!session?.access, hint = $('review-hint');
    hint.dataset.i18n = inside ? 'reviewHintIn' : 'reviewHintOut'; hint.textContent = T(hint.dataset.i18n);
    $('review-form').hidden = !inside;
  }

  function showAuth() {
    currentAccount = currentOffer = null;
    accountLoad++; showDownload();
    $('acct-auth').hidden = false;
    $('acct-home').hidden = true;
    $('code-form').hidden = true;
    $('email-form').hidden = false;
    hintReview();
  }

  // /v1/app is the same release decision the desktop uses. A preview alone
  // is a hold, even for testers. Never build a URL from the version or plan.
  function installer(app) {
    if (typeof app?.preview !== 'string' || !app.preview.trim()) throw new Error();
    if (!app.download && app.size == null && app.sha256 == null) return null;
    if (typeof app.download !== 'string' || !Array.isArray(app.hosts)) throw new Error();
    const url = new URL(app.download);
    const hosts = [new URL(API).hostname, ...app.hosts];
    if (url.protocol !== 'https:' || url.username || url.password || url.hash ||
        !hosts.some(h => h.toLowerCase() === url.hostname) ||
        !Number.isInteger(app.size) || app.size < 1 || app.size > 2000000000 ||
        typeof app.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(app.sha256)) throw new Error();
    return url.href;
  }

  // accountLoad numbers each look at the account, so an answer that comes after a refresh or a sign-out is dropped.
  let accountLoad = 0, release = null;
  function showDownload(state, app) {
    const link = $('acct-download');
    dropLink();
    release = state === 'ready' ? app : null;
    if (release) {
      link.href = installer(app);
      link.download = '';
      link.dataset.release = app.preview;
    }
    for (const s of ['ready', 'held', 'error']) $('acct-download-' + s).hidden = s !== state;
    sizeDownload();
  }
  function sizeDownload() {
    $('acct-download-size').textContent = release
      ? new Intl.NumberFormat(dateLoc(), { style: 'unit', unit: 'megabyte', maximumFractionDigits: 0 }).format(Math.max(1, release.size / 1e6))
      : '';
  }
  // While it looks again the panel stays as it was, so nothing jumps, but an old link can't be followed.
  function dropLink() {
    const link = $('acct-download');
    link.removeAttribute('href');
    link.removeAttribute('download');
    delete link.dataset.release;
  }
  function clearDownload() { accountLoad++; dropLink(); }

  async function loadDownload(load) {
    let app, state = 'error';
    try {
      const response = await fetch(API + '/v1/app', {
        cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error();
      app = await response.json();
      state = installer(app) ? 'ready' : 'held';
    } catch {}
    if (load === accountLoad && session?.access) showDownload(state, app);
  }

  async function loadAccount() {
    clearDownload();
    const load = accountLoad;
    $('acct-err').textContent = '';
    let account;
    try { account = await api('/v1/account', undefined, true); }
    catch (e) { if (load === accountLoad && session?.access) showDownload('error'); throw e; }
    if (load !== accountLoad || !session?.access) return;
    currentAccount = account;
    currentOffer = null;
    loadDownload(load);
    const cardFreeTrial = currentAccount.cardFreeTrial ?? (currentAccount.stage === 'trialing' && !currentAccount.renews && !currentAccount.cancelled && !currentAccount.tester && !currentAccount.guest);
    const needOffer = ['none', 'ended', 'trialing'].includes(currentAccount.stage) && !currentAccount.tester && !currentAccount.guest || cardFreeTrial;
    if (needOffer) {
      const offer = await api('/v1/offer', { pc: null }, true).catch(() => null);
      if (load !== accountLoad) return;
      currentOffer = offer;
    }
    renderAccount(currentAccount, currentOffer);
    document.dispatchEvent(new Event('xenith:prefs'));
  }

  function renderAccount(a, offer) {
    sizeDownload();
    $('acct-auth').hidden = true;
    $('acct-home').hidden = false;
    $('acct-email').textContent = a.email || session?.email || '';
    hintReview();
    const cardFreeTrial = a.cardFreeTrial ?? (a.stage === 'trialing' && !a.renews && !a.cancelled && !a.tester && !a.guest);
    const hasPortal = a.hasBillingPortal ?? (a.sells && !cardFreeTrial && !a.tester && !a.guest);

    const badge = $('acct-badge');
    if (a.tester) {
      badge.className = 'badge-tester'; badge.textContent = T('acctBadgeTester');
      $('acct-heading').textContent = T('acctHeadingTester');
      $('acct-summary').textContent = T('acctSummaryTester', { date: fmtDate(a.ends) });
    } else if (a.guest) {
      badge.className = 'badge-tester'; badge.textContent = T('acctBadgeGuest');
      $('acct-heading').textContent = T('acctHeadingGuest');
      $('acct-summary').textContent = T('acctSummaryGuest', { date: fmtDate(a.ends) });
    } else if (cardFreeTrial) {
      badge.className = 'badge-tester'; badge.textContent = T('acctBadgeTrial');
      $('acct-heading').textContent = T('acctHeadingTrial');
      $('acct-summary').textContent = T('acctSummaryTrial', { date: fmtDateTime(a.ends) });
    } else if (a.stage === 'trialing' && a.renews) {
      // Started with a card: free until a date, then charged. Both are said, with the price.
      badge.className = 'badge-tester'; badge.textContent = T('acctBadgeTrial');
      $('acct-heading').textContent = T('acctHeadingTrial');
      $('acct-summary').textContent = T('acctSummaryTrialCard', { date: fmtDateTime(a.ends), price: offer ? offerPrice(offer) : offerMoney(1499, 'usd') });
    } else if (a.stage === 'active' || a.stage === 'trialing') {
      badge.className = 'badge-tester'; badge.textContent = a.renews ? T('acctBadgeActive') : T('acctBadgeCancelledActive');
      $('acct-heading').textContent = T('acctHeadingDriver');
      $('acct-summary').textContent = a.renews
        ? T('acctSummaryRenews', { date: fmtDate(a.ends) })
        : T('acctSummaryCancelled', { date: fmtDateTime(a.ends) });
    } else if (a.stage === 'past_due') {
      badge.className = 'badge-price'; badge.textContent = T('acctBadgePastDue');
      $('acct-heading').textContent = T('acctHeadingPastDue');
      $('acct-summary').textContent = T('acctSummaryPastDue');
    } else if (a.stage === 'ended') {
      badge.className = 'badge-price'; badge.textContent = T('acctBadgeEnded');
      $('acct-heading').textContent = T('acctHeadingEnded');
      $('acct-summary').textContent = T('acctSummaryEnded');
    } else {
      badge.className = 'badge-price'; badge.textContent = T('acctBadgeFree');
      $('acct-heading').textContent = T('acctHeadingFree');
      $('acct-summary').textContent = T(a.requiresCard && (!offer || offer.startsOpen === false) ? 'tpPaused' : 'acctSummaryFree');
    }

    const activeMeter = a.stage === 'trialing' || a.stage === 'active';
    $('acct-meter-box').hidden = !activeMeter;
    if (activeMeter) {
      const pct = 100 - Math.min(100, Math.max(0, Number(a.used || 0)));
      $('acct-used-label').textContent = T('acctLeftPct', { pct });
      $('acct-reset-label').textContent = a.resets ? T('acctReset', { date: fmtDateTime(a.resets) }) : '';
      $('acct-meter-bar').setAttribute('aria-valuenow', String(pct));
      $('acct-meter-fill').style.width = pct + '%';
      $('acct-meter-bar').classList.toggle('warn', pct <= 15);
      $('acct-text-budget').textContent = a.textUsed != null
        ? T('acctTextBudget', { used: a.textUsed, remaining: 100 - a.textUsed })
        : '';
    }

    // Card-free tester activation
    const showTester = !!(offer?.testerEligible && (a.stage === 'none' || a.stage === 'ended'));
    $('acct-tester-box').hidden = !showTester;
    if (showTester) {
      $('acct-tester-copy').textContent = T('acctTesterCopy');
    }

    // Starting the free week with a card, subscribing after it has ended, or keeping James after a card-free week (P108-03).
    const withCard = a.stage === 'none' && !!a.requiresCard, starting = withCard && offer?.trial === true;
    const showSub = !!(offer && !showTester && (a.stage === 'ended' || cardFreeTrial || withCard) && offer.startsOpen !== false);
    $('acct-subscribe-box').hidden = !showSub || next === 'acctConfirming';
    if (showSub) {
      const button = starting ? 'acctAddCard' : cardFreeTrial ? 'acctCheckoutTrial' : 'acctOfferHeading';
      $('acct-checkout').dataset.i18nDyn = button;
      $('acct-checkout').textContent = T(button);
      $('acct-offer-heading').textContent = T(starting ? 'tpStartH' : cardFreeTrial ? 'acctOfferHeadingTrial' : 'acctOfferHeading');
      $('acct-offer-badge').textContent = offerLine(offer);
      $('acct-offer-terms').replaceChildren(...offerTerms(offer).map(t => {
        const li = document.createElement('li'); li.textContent = t; return li;
      }));
      $('acct-methods-note').textContent = T('acctMethodsStripe');
    }
    // The panel under it says the same and has the button, so the summary would only be in the way.
    $('acct-summary').hidden = a.stage === 'none' && (showTester || showSub);
    $('acct-next').hidden = !next;
    $('acct-next').textContent = next ? T(next, { email: a.email || session?.email || '', refresh: T('acctRefreshBtn') }) : '';

    // Paid Stripe subscription controls — NEVER shown on card-free trial (P108-02/03)
    $('acct-portal').hidden = !hasPortal;
    $('acct-portal').classList.toggle('quiet', a.stage !== 'past_due');
    $('acct-cancel').hidden = !(hasPortal && a.renews);
    $('acct-resume').hidden = !(hasPortal && !a.renews && a.cancelled);
  }

  $('email-form').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim();
    $('auth-err').textContent = '';
    if (!/^\S+@\S+\.\S{2,}$/.test(email)) { $('auth-err').textContent = T('acctErrEmailInvalid'); return; }
    $('send-code').disabled = true; $('send-code').textContent = T('acctSending');
    try {
      await api('/v1/auth/start', { email });
      $('email-form').hidden = true;
      $('code-form').hidden = false;
      $('code-sent').textContent = T('acctCodeSent', { email });
      $('code').value = '';
      $('code').focus();
    } catch (err) {
      $('auth-err').textContent = err.message;
    } finally {
      $('send-code').disabled = false; $('send-code').textContent = T('acctSendCode');
    }
  };

  $('change-email').onclick = () => {
    $('code-form').hidden = true; $('email-form').hidden = false; $('code-err').textContent = ''; $('email').focus();
  };

  $('code-form').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim(), code = $('code').value.trim();
    $('code-err').textContent = '';
    if (!code) { $('code-err').textContent = T('acctErrCodeEmpty'); return; }
    $('verify-code').disabled = true; $('verify-code').textContent = T('acctChecking');
    try {
      const tok = await api('/v1/auth/finish', { email, code, device: 'Website account' });
      saveSession({ access: tok.access, refresh: tok.refresh, email: tok.email || email });
      await loadAccount();
    } catch (err) {
      $('code-err').textContent = err.message;
    } finally {
      $('verify-code').disabled = false; $('verify-code').textContent = T('acctContinue');
    }
  };

  $('acct-activate-tester').onclick = async () => {
    $('acct-err').textContent = '';
    $('acct-activate-tester').disabled = true; $('acct-activate-tester').textContent = T('acctActivating');
    try {
      await api('/v1/tester/activate', {}, true);
      next = 'tpReadyP';
      await loadAccount();
    } catch (err) {
      $('acct-err').textContent = err.message;
    } finally {
      $('acct-activate-tester').disabled = false; $('acct-activate-tester').textContent = T('acctActivateTester');
    }
  };

  $('acct-checkout').onclick = async () => {
    if (!currentOffer) return;
    $('acct-err').textContent = '';
    $('acct-checkout').disabled = true; $('acct-checkout').textContent = T('acctOpeningStripe');
    try {
      const returnUrl = location.origin + location.pathname;
      const res = await api('/v1/checkout', {
        pc: null,
        trial: currentOffer.trial === true,
        amount: currentOffer.amount,
        currency: currentOffer.currency,
        returnUrl
      }, true);
      if (res?.url) location.href = res.url;
      else throw new Error(T('acctErrStripeNoUrl'));
    } catch (err) {
      $('acct-err').textContent = err.message;
      $('acct-checkout').disabled = false;
      $('acct-checkout').textContent = T($('acct-checkout').dataset.i18nDyn);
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

  const refreshAccount = () => loadAccount().catch(e => { $('acct-err').textContent = e.message; });
  $('acct-refresh').onclick = () => { next = null; refreshAccount(); };
  $('acct-download-retry').onclick = refreshAccount;
  // Coming back with the browser's back button can bring up the page as it was left, so it looks again.
  window.addEventListener('pagehide', clearDownload);
  window.addEventListener('pageshow', e => { if (e.persisted && session?.access) { $('acct-checkout').disabled = false; refreshAccount(); } });
  $('acct-signout').onclick = async () => {
    clearDownload();
    try { if (session?.access) await api('/v1/auth/signout', {}, true); } catch {}
    saveSession(null); next = null; currentAccount = currentOffer = null;
    showAuth();
  };

  offerGoogle(API, $('google-row'));

  async function exchangeWebCode() {
    const code = backFromGoogle($('auth-err'));
    if (!code) return;
    try {
      const tok = await api('/v1/auth/web-exchange', { code });
      saveSession({ access: tok.access, refresh: tok.refresh, email: tok.email || '' });
    } catch (err) {
      $('auth-err').textContent = err.status === 401 ? T('acctErrLinkExpired') : err.message;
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
      $('review-err').textContent = T('acctReviewSignInFirst');
      $('acct-auth').scrollIntoView({ block: 'start' });
      return;
    }
    if (!rating || rating < 1 || rating > 5) { $('review-err').textContent = T('acctReviewChooseRating'); $('review-rating').focus(); return; }
    if (!text) { $('review-err').textContent = T('acctReviewWriteWords'); $('review-text').focus(); return; }
    if (text.length < 10 || text.length > 600) {
      $('review-text').reportValidity();
      $('review-text').focus();
      return;
    }
    $('review-submit').disabled = true; $('review-submit').textContent = T('acctPosting');
    try {
      // The same single optional field serves both "sim · car" and a car name alone.
      const parts = tag.split(/\s*[·/]\s*/);
      const sims = {iracing:'iRacing',acc:'ACC',lmu:'Le Mans Ultimate','le mans ultimate':'Le Mans Ultimate',
        evo:'Assetto Corsa EVO','ac evo':'Assetto Corsa EVO','assetto corsa evo':'Assetto Corsa EVO'};
      const key = parts[0].toLowerCase();
      const sim = Object.hasOwn(sims,key) ? sims[key] : undefined;
      const car = sim ? parts.slice(1).join(' · ') : tag;
      await api('/v1/reviews', { rating, body:text, author:'Xenith Radio driver', sim, car:car || undefined }, true);
      reviewForm.reset();
      $('review-done').textContent = T('acctReviewThanks');
    } catch (err) {
      $('review-err').textContent = err.message;
    } finally {
      $('review-submit').disabled = false; $('review-submit').textContent = T('reviewSubmit');
      document.dispatchEvent(new Event('xenith:prefs'));
    }
  };

  // Language/persona switches handled in assets/site.js re-render only [data-i18n] copy, so
  // re-render this page's dynamic strings once site.js has stored the new prefs (deferred
  // past its own change handlers, which also write localStorage).
  function refreshDynamic() {
    if (currentAccount) { renderAccount(currentAccount, currentOffer); return; }
    hintReview();
    const sentEmail = $('email').value.trim();
    if (!$('code-form').hidden && sentEmail) $('code-sent').textContent = T('acctCodeSent', { email: sentEmail });
  }
  document.addEventListener('xenith:prefs', refreshDynamic);
  const langSel = $('lang-select');
  if (langSel) langSel.addEventListener('change', () => setTimeout(refreshDynamic, 0));
  document.querySelectorAll('[data-persona-btn]').forEach(b => b.addEventListener('click', () => setTimeout(refreshDynamic, 0)));

  // Stripe can send the browser back a moment before it tells our server. Wait for it, so nobody is offered the same thing twice.
  const running = () => ['trialing', 'active'].includes(currentAccount?.stage) && !!currentAccount.renews;
  async function confirmed() {
    for (let i = 0; i < 12 && !running(); i++) {
      if (i) await new Promise(r => setTimeout(r, 1500));
      if (!session?.access) return;
      currentAccount = await api('/v1/account', undefined, true);
    }
    next = running() ? 'tpReadyP' : 'acctConfirmSlow';
    await loadAccount();
  }

  (async () => {
    const paid = backFromStripe() === 'paid';
    await exchangeWebCode();
    if (session?.access) {
      if (paid) next = 'acctConfirming';
      // Only our server can end a session. Anything else that goes wrong is said, and a reload picks up where this left off.
      loadAccount().then(() => paid && confirmed()).catch(e => {
        if (session && currentAccount) { if (paid) next = 'acctConfirmSlow'; renderAccount(currentAccount, currentOffer); $('acct-err').textContent = e.message; }
        else { showAuth(); $('auth-err').textContent = e.message; }
      });
    } else {
      showAuth();
    }
  })();
})();
