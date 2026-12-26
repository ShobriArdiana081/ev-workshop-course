/*
 * LANDING PAGE INTEGRATION
 * Insert this script after the existing Meta Pixel base code and before </body>.
 * Replace WEB_APP_URL with the deployed Apps Script Web App URL.
 * Replace each old inline CTA with: <a href="#" class="btn" data-wa-cta>Button text</a>
 *
 * Keep the existing Watzap script. Test it separately for any duplicate click tracking.
 */
(function () {
  'use strict';

  const WA_NUMBER = '6285770425717';
  const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwgEnlgUSusQAngTl6724O0zwA5BoVIrXjYsEkOQTdovyV2tJUiKtQPMTwlu1Tli4G8Fg/exec';
  const STORAGE_KEY = 'bf_paid_attribution_v1';
  const ATTRIBUTION_TTL_DAYS = 30;
  const DEFAULT_MESSAGE =
    "Hello, I'd like to get more information about Beifang's EV training program.";

  function getCookie(name) {
    const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : '';
  }
  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name) || '';
  }
  function readStored() {
    try {
      const x = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!x || !x.saved_at) return null;
      if (Date.now() - x.saved_at > ATTRIBUTION_TTL_DAYS*86400000) return null;
      return x;
    } catch (_) { return null; }
  }
  function captureAttribution() {
    const params = new URLSearchParams(window.location.search);
    const paid = !!(params.get('fbclid') || params.get('ad_id') ||
      params.get('campaign_id') || params.get('utm_source'));
    const old = readStored();
    // A direct return does not overwrite a previous paid touch.
    if (!paid && old) return old;
    if (!paid && !old) return {
      ref:'BF-' + crypto.randomUUID().slice(0,8).toUpperCase(),
      saved_at:Date.now(), landing_url:location.href, referrer:document.referrer
    };

    const fbclid = getParam('fbclid');
    const fbcCookie = getCookie('_fbc');
    const fbc = fbcCookie || (fbclid ? 'fb.1.' + Date.now() + '.' + fbclid : '');
    const data = {
      ref:'BF-' + crypto.randomUUID().slice(0,8).toUpperCase(),
      saved_at:Date.now(),
      campaign_id:getParam('campaign_id'),
      campaign_name:getParam('campaign_name') || getParam('utm_campaign'),
      adset_id:getParam('adset_id'),
      adset_name:getParam('adset_name') || getParam('utm_term'),
      ad_id:getParam('ad_id'),
      ad_name:getParam('ad_name') || getParam('utm_content'),
      placement:getParam('placement'),
      fbclid:fbclid,
      fbc:fbc,
      fbp:getCookie('_fbp'),
      utm_source:getParam('utm_source'),
      utm_campaign:getParam('utm_campaign'),
      utm_content:getParam('utm_content'),
      landing_url:location.href,
      referrer:document.referrer
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
    return data;
  }
  function logClick(data) {
    if (!WEB_APP_URL || WEB_APP_URL.indexOf('https://script.google.com/') !== 0) return;
    const body = JSON.stringify(Object.assign({type:'attribution_click'}, data));
    // no-cors beacon: browser cannot read response; Apps Script logs the attribution snapshot.
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(WEB_APP_URL, new Blob([body], {type:'text/plain;charset=UTF-8'}));
      } else {
        fetch(WEB_APP_URL, {method:'POST', mode:'no-cors', body:body, keepalive:true});
      }
    } catch (_) {}
  }

  const attribution = captureAttribution();

  document.querySelectorAll('[data-wa-cta]').forEach(function (button) {
    button.addEventListener('click', function (event) {
      event.preventDefault();
      // User-approved funnel definition: click on any WhatsApp CTA = Lead.
      if (typeof window.fbq === 'function') {
        window.fbq('track', 'Lead', {}, {eventID: attribution.ref + '-Lead'});
      }
      logClick(attribution);
      const message = DEFAULT_MESSAGE + '\n\nReference: ' + attribution.ref;
      const waUrl = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message);
      window.location.href = waUrl;
    });
  });
})();
