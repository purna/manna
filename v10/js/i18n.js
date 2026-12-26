/* --------------------------------- i18n ---------------------------------
   Minimal translation core for MANNA. The English string is the key:
   each locale folder (locales/<lang>/*.json) maps "English text" to the
   translated text, grouped by domain (muster, hud, siege …). Unknown
   strings and missing locales fall back to the key itself, so English
   shows even before a call site is added to the locale files.

   t('Punished — order restored.')            plain string
   t('{name} approaches from the {dir}!',      placeholders by name
     { name: 'Amalek', dir: 'north' })

   I18N.locale        current language code (persisted, default 'en')
   I18N.setLocale(l)  switch language and re-apply [data-i18n] nodes
   I18N.applyDOM()    translate static markup marked data-i18n              */
const I18N = {
  locale: 'en',
  catalogs: {},   // lang -> merged domain map
  available: {},          // lang -> { name, files }
  ready: null,            // promise resolved once the startup locale loads
  eventsReady: false, events: {}, loadedYears: {}, requestedYears: new Set()
};

const I18N_LANG_KEY = 'manna-locale';

function t(text, vars){
  let out = text;
  if (typeof text === 'string' && text.startsWith('story.')) out = I18N.events[I18N.locale]?.[text] ?? I18N.events.en?.[text] ?? text;
  const lang = I18N.catalogs[I18N.locale];
  if (lang && lang[text] != null) out = lang[text];
  else if (I18N.locale !== 'en' && I18N.catalogs.en?.[text] != null) out = I18N.catalogs.en[text];
  if (vars){
    // Plural convention: a '{n} x[one]' variant holds the singular form.
    if (vars.n === 1 && lang){
      const one = lang[text + '[one]'];
      if (one != null) out = one;
    }
    for (const [k, v] of Object.entries(vars)) {
      const month = (k === "m" || k === "month") && typeof v === "string" && /^(Nisan|Iyar|Sivan|Tammuz|Av|Elul|Tishrei|Cheshvan|Kislev|Tevet|Shevat|Adar)$/.test(v);
      out = out.split(`{${k}}`).join(month ? t(v) : v);
    }
  }
  return out;
}

/* Apply translations to static markup: <el data-i18n="English text"> keeps
   its key in the attribute and renders the translation as its content;
   data-i18n-title / data-i18n-aria translate the matching attributes. */
function i18nApplyDOM(root){
  for (const el of (root || document).querySelectorAll('[data-i18n]')){
    const key = el.getAttribute('data-i18n');
    const translated = t(key);
    if (translated !== el.textContent) el.textContent = translated;
  }
  for (const el of (root || document).querySelectorAll('[data-i18n-title],[data-i18n-aria]')){
    const tk = el.getAttribute('data-i18n-title');
    if (tk) el.setAttribute('title', t(tk));
    const ak = el.getAttribute('data-i18n-aria');
    if (ak) el.setAttribute('aria-label', t(ak));
  }
  // The media site is external to packaged/offline gameplay. Keep the
  // destination synchronized with the active game language.
  for (const el of (root || document).querySelectorAll('[data-press-kit-link]')){
    const lang = ['en','es','he','ar'].includes(I18N.locale) ? I18N.locale : 'en';
    el.href = 'https://purna.github.io/manna/press/' + lang + '.html';
  }
}

async function i18nLoad(lang){
  const meta = I18N.available[lang];
  if (!meta) return;
  const domains = await Promise.all((meta.files || []).map(async file => {
    try {
      const res = await fetch(`locales/${lang}/${file}.json`);
      return res.ok ? await res.json() : {};
    } catch { return {}; }
  }));
  const merged = Object.assign({}, ...domains); // manifest order preserves any shared key precedence
  I18N.catalogs[lang] = merged;
}

async function i18nLoadEvents(lang){
  const path = I18N.available[lang]?.events;
  if (!path) return false;
  try {
    const res = await fetch('locales/' + path);
    if (!res.ok) return false;
    const data = await res.json();
    // The common story strings only; event texts arrive per year on demand.
    if (!data || typeof data !== 'object' || !data['story.chronicle'] || !data['story.confirm']) return false;
    I18N.events[lang] = data;
    I18N.loadedYears[lang] = new Set();
    return true;
  } catch { return false; }
}
/* Event texts live one file per in-game year (locales/<eventsDir>/year-NN.json),
   so the 3,360-day chronicle never loads its whole catalogue at once. Only the
   years whose entries are actually shown are fetched; each fetch merges into
   the catalogue t() reads. */
async function i18nLoadEventsYear(year, lang){
  const meta = I18N.available[lang];
  if (!lang || !meta?.eventsDir) return false;
  const nn = String(Math.max(1, Math.min(40, year))).padStart(2, '0');
  const loaded = I18N.loadedYears[lang] || (I18N.loadedYears[lang] = new Set());
  if (loaded.has(nn)) return true;
  try {
    const res = await fetch(`locales/${meta.eventsDir}/year-${nn}.json`);
    if (!res.ok) return false;
    const data = await res.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    I18N.events[lang] = Object.assign(I18N.events[lang] || {}, data);
    loaded.add(nn);
    return true;
  } catch { return false; }
}
// English is always loaded as a per-key fallback, even for Spanish. Track
// requested years so a language switch cannot show untranslated key names
// for a pending event while the new language is still loading.
I18N.ensureEventsYear = async (year, lang = I18N.locale) => {
  if (!Number.isInteger(year) || year < 1 || year > 40) return false;
  I18N.requestedYears.add(year);
  const enReady = await i18nLoadEventsYear(year, 'en');
  if (lang === 'en') return enReady;
  const localReady = await i18nLoadEventsYear(year, lang);
  return localReady || enReady;
};
I18N.reloadEvents = async () => {
  if (!I18N.available.en){
    try {
      const res = await fetch('locales/locales.json');
      if (res.ok) I18N.available = await res.json();
    } catch {}
  }
  I18N.eventsReady = await i18nLoadEvents('en');
  if (I18N.locale !== 'en') await i18nLoadEvents(I18N.locale);
  return I18N.eventsReady;
};

async function i18nSetLocale(lang){
  if (!I18N.available[lang]) return;
  if (!I18N.catalogs[lang]) await i18nLoad(lang);
  if (!I18N.events[lang]) await i18nLoadEvents(lang);
  // Only hydrate years the player has already requested, including a year
  // whose first event is currently loading. Other years remain lazy.
  // Repeat if a story opened during the asynchronous fetch.
  let count;
  do {
    count = I18N.requestedYears.size;
    await Promise.all([...I18N.requestedYears].map(y => I18N.ensureEventsYear(y, lang)));
  } while (count !== I18N.requestedYears.size);
  I18N.locale = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = I18N.available[lang]?.direction || 'ltr';
  try { localStorage.setItem(I18N_LANG_KEY, lang); } catch {}
  i18nApplyDOM();
  for (const fn of I18N._listeners) { try { fn(lang); } catch {} }
}
I18N.setLocale = i18nSetLocale;          // public: switch language
I18N.applyDOM = i18nApplyDOM;            // public: re-translate markup
I18N.onChange = fn => { I18N._listeners.push(fn); };  // subscribe to switches
I18N._listeners = [];

/* Boot: read the manifest, restore the saved language, preload its strings. */
I18N.ready = (async function i18nBoot(){
  try {
    const res = await fetch('locales/locales.json');
    if (res.ok) I18N.available = await res.json();
  } catch {}
  let saved = 'en';
  try { saved = localStorage.getItem(I18N_LANG_KEY) || 'en'; } catch {}
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested && I18N.available[requested]) saved = requested;
  // English display values may differ from their stable source keys. Always
  // load this catalogue even when the player begins in Spanish.
  if (I18N.available.en) await i18nLoad('en');
  if (I18N.available[saved]){
    if (saved !== 'en') await i18nLoad(saved);
    I18N.locale = saved;
    document.documentElement.lang = saved;
    document.documentElement.dir = I18N.available[saved]?.direction || 'ltr';
    try { localStorage.setItem(I18N_LANG_KEY, saved); } catch {}
    i18nApplyDOM();
  }
  await I18N.reloadEvents();
  i18nApplyDOM();
})();
