/* Display-only localisation. Canonical English case data, signatures, options,
 * scoring and saves are never mutated by translating the court. */
(function (g) {
  'use strict';
  const CG = (g.CityGate = g.CityGate || {});
  const escapeRE = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let spanish = {}, patterns = [], excerpts = {}, loaded = null;
  let register = new Map();
  let legacy = {}, legacyEnglish = {}, originalTemplates = new Map(), slotValues = {}, render = null, caseCopy = new Map();
  const registered = new Map();
  const original = new WeakMap(), originalAttrs = new WeakMap();
  const listeners = new Set();
  let standaloneLanguage = null;
  const language = () => {
    if (typeof I18N !== 'undefined') return I18N.locale;
    return standaloneLanguage || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('lang') === 'es' ? 'es' : 'en');
  };
  function onChange(fn) {
    if (typeof I18N !== "undefined") I18N.onChange(fn);
    else listeners.add(fn);
  }
  function setLanguage(value) {
    if (value !== "en" && value !== "es") return;
    if (typeof I18N !== "undefined") return I18N.setLocale(value);
    standaloneLanguage = value;
    if (typeof document !== "undefined") document.documentElement.lang = value;
    for (const listener of listeners) listener(value);
  }
  const revision = typeof document !== 'undefined' && document.currentScript?.src ? new URL(document.currentScript.src).search : '';
  const read = async p => {
    const res = await fetch('locales/' + p + '.json' + revision);
    if (!res.ok) throw new Error('Cannot load court locale: ' + p);
    return res.json();
  };
  function compile(en, es) {
    if (typeof en === 'string' && typeof es === 'string' && en) {
      spanish[en] = es;
    } else if (en && es && typeof en === 'object' && typeof es === 'object') {
      for (const k of Object.keys(en)) compile(en[k], es[k]);
    }
  }
  async function load(data) {
    if (loaded) return loaded;
    loaded = (async () => {
      const [en, es, ui, englishPetitions, petitions, scripture, legacyCopy, legacySource, codexCopy] = await Promise.all([
        read('en/judgement/content'), read('es/judgement/content'),
        read('es/judgement/ui'), read('en/judgement/petitions'), read('es/judgement/petitions'), read('es/judgement/scripture'),
        read('es/judgement/legacy').catch(error => { console.warn(error); return null; }),
        read('en/judgement/legacy').catch(error => { console.warn(error); return null; }),
        read('es/judgement/codex').catch(error => { console.warn(error); return {}; })
      ]);
      spanish = {...ui, ...codexCopy};
      compile(en, es);
      compile(englishPetitions, petitions);
      excerpts = scripture;
      register = new Map((data.lawRegister || []).map(law => [law.id, law]));
      legacy = legacyCopy?.templates || {};
      legacyEnglish = legacySource?.templates || {};
      originalTemplates = new Map((g.CityGateData?.templates || []).map(t => [t.id,t]));
      slotValues = legacyCopy?.slotValues || {};
      render = CG.Generator.create(data).render;
      // The English templates are the interpolation keys. Capture values rather
      // than translating IDs, facts, or changing the RNG/answer ordering.
      patterns = Object.entries(spanish).sort((a,b)=>b[0].length-a[0].length).filter(([key]) => key.includes('{')).map(([key,value]) => {
        const names = [];
        const re = key.split(/(\{\w+\})/).map(part => {
          if (/^\{\w+\}$/.test(part)) {
            const name = part.slice(1,-1);
            names.push(name);
            return /^(n|total|year|month|round|before|after|amt|mult|harm|number)$/.test(name) ? '(\\d+(?:[.,]\\d+)?)' : '(.+?)';
          }
          return escapeRE(part);
        }).join('');
        return {key, value, names, re:new RegExp('^'+re+'$'), partial:new RegExp(re, 'g')};
      });
      return data;
    })().catch(error => { loaded = null; throw error; });
    return loaded;
  }
  function reference(s) {
    if (language() !== 'es') return s;
    return String(s).replace(/\b(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Gen|Exod|Lev|Num|Deut)\b/g,
      name => ({Genesis:'Génesis',Exodus:'Éxodo',Leviticus:'Levítico',Numbers:'Números',Deuteronomy:'Deuteronomio',Gen:'Gn',Exod:'Éx',Lev:'Lv',Num:'Nm',Deut:'Dt'})[name]);
  }
  function substitute(pattern, values) {
    return pattern.value.replace(/\{(\w+)\}/g, (_,k) => {
      const v = values[pattern.names.indexOf(k)];
      return k === 'reference' ? reference(v) : (['title','note','hint','tier','wager'].includes(k) && v ? text(v) : v && Object.hasOwn(spanish,v) ? spanish[v] : v ?? '');
    });
  }
  function text(value) {
    if (typeof value !== 'string' || language() !== 'es') return value;
    if (caseCopy.has(value)) return caseCopy.get(value);
    if (Object.hasOwn(spanish,value)) return spanish[value];
    for (const p of patterns) {
      const match = value.match(p.re);
      if (match) return substitute(p, match.slice(1));
    }
    // Generated petitions join independent opener, frame and closer sentences.
    // Match those complete sentences rather than rewriting arbitrary words.
    let out = value;
    for (const [key, translation] of Object.entries(spanish)) {
      if (key.length >= 25 && /[.!?]$/.test(key) && !key.includes('{') && out.includes(key)) {
        out = out.split(key).join(translation);
      }
    }
    for (const p of patterns) {
      if (/[.!?]$/.test(p.key)) out = out.replace(p.partial, (_, ...args) => substitute(p,args.slice(0,p.names.length)));
    }
    if (/^(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Gen|Exod|Lev|Num|Deut) \d+:/.test(out)) return reference(out);
    return out;
  }
  // Re-render the same selected template/axes/slots in Spanish. No random
  // draw, rule lookup or scoring occurs here; only display strings are made.
  function legacyView(c) {
    const tpl = legacy[c?.templateId], recipe = c?.presentation;
    const source = legacyEnglish[c?.templateId];
    if (!tpl || !source || !recipe || !render) return null;
    // A saved petition may predate the current locale's text revisions. Check
    // its English reconstruction before showing the corresponding translation,
    // so changing authored text cannot silently change the facts of a save.
    const originalAxes = {};
    for (const [axis,id] of Object.entries(recipe.picks)) {
      if (!source.axes[axis]?.[id]) return null;
      originalAxes[axis] = source.axes[axis][id];
    }
    const originalCtx = {slots:recipe.slots,axes:originalAxes};
    const originalFill = value => render(value,originalCtx);
    // The original bundle contains the pre-editorial wording. Accept that
    // earlier rationale only if all saved facts, titles and answer text still
    // match the stored recipe. This keeps a resumed hearing translated after
    // a wording-only explanation revision, without accepting altered facts.
    const previous = originalTemplates.get(c.templateId);
    const rationaleMatches = originalFill(source.rules[recipe.rule]?.rationale) === c.rationale ||
      (previous?.rules?.[recipe.rule]?.rationale != null && originalFill(previous.rules[recipe.rule].rationale) === c.rationale);
    if (originalFill(source.titles[recipe.title]) !== c.title ||
        [recipe.opener,source.frames[recipe.frame],recipe.closer].map(originalFill).filter(Boolean).join(' ') !== c.petition ||
        !rationaleMatches ||
        c.options.some(o=>originalFill(source.rulings[o.id]?.label)!==o.label || originalFill(source.rulings[o.id]?.summary)!==o.summary)) {
      return null;
    }
    const slots = Object.fromEntries(Object.entries(recipe.slots).map(([key,value]) =>
      [key, typeof value === 'string' ? slotValues[value] || value : value]));
    const axes = {};
    for (const [axis,id] of Object.entries(recipe.picks)) {
      if (!tpl.axes[axis]?.[id]) return null;
      axes[axis] = tpl.axes[axis][id];
    }
    const selectedRule = tpl.rules[recipe.rule];
    const frame = tpl.frames[recipe.frame], title = tpl.titles[recipe.title];
    if (!selectedRule || frame == null || title == null) return null;
    const ctx = {slots, axes};
    const fill = source => render(source, ctx);
    // Openers and closers share the existing catalogue; translate the source
    // before interpolation to preserve names and avoid English word order.
    const common = source => source ? fill(spanish[source] || source) : '';
    const options = c.options.map(o => {
      const tr = tpl.rulings[o.id];
      return tr ? {...o,label:fill(tr.label),summary:fill(tr.summary)} : o;
    });
    return {
      title:fill(title),
      petition:[common(recipe.opener),fill(frame),common(recipe.closer)].filter(Boolean).join(' '),
      evidence:fill(tpl.evidence).replace(/;\s*;/g,';').replace(/^[;\s]+/,''),
      witness:fill(tpl.witness),
      hint:fill(tpl.hint),
      rationale:fill(selectedRule.rationale),
      wrongRationale:selectedRule.wrongRationale ? fill(selectedRule.wrongRationale) : null,
      blessing:selectedRule.blessing && {title:fill(selectedRule.blessing.title),effect:fill(selectedRule.blessing.effect)},
      penalties:Object.fromEntries(Object.entries(tpl.rulings).filter(([,r])=>r.penalty).map(([id,r]) =>
        [id,{title:fill(r.penalty.title),effect:fill(r.penalty.effect)}])),
      options
    };
  }
  function registerCase(c) {
    // The signatures omit random names; use object identity to distinguish
    // two sessions with the same structural variant.
    if (registered.has(c)) return registered.get(c);
    const view = legacyView(c);
    registered.set(c, !!view);
    if (!view) return false;
    const put = (source,target) => {
      if (typeof source === 'string' && source && typeof target === 'string') caseCopy.set(source,target);
    };
    for (const field of ['title','petition','evidence','witness','hint','rationale','wrongRationale']) put(c[field],view[field]);
    for (const o of view.options) {
      const source = c.options.find(item => item.id === o.id);
      put(source?.label,o.label); put(source?.summary,o.summary);
    }
    put(c.blessing?.title,view.blessing?.title); put(c.blessing?.effect,view.blessing?.effect);
    for (const [id,p] of Object.entries(view.penalties)) {
      put(c.penalties[id]?.title,p.title); put(c.penalties[id]?.effect,p.effect);
    }
    return true;
  }
  function registerCases(cases) {
    caseCopy = new Map(); registered.clear();
    for (const c of cases || []) registerCase(c);
  }
  // The source-index citation is persistent case metadata. Only the presentation
  // uses the verified reading reference for the two editions.
  function readingReference(law) { return law?.reading || law?.reference || ''; }
  function caseReadingText(c, value) {
    const law = register.get(c?.templateId);
    if (!law || typeof value !== 'string') return value;
    return value.split(law.reference).join(readingReference(law));
  }
  function scripture(law) {
    return language() === 'es' && excerpts[law.id] ? excerpts[law.id] : law.excerpt;
  }
  // Keeps text nodes reversible when the language is changed; never touches
  // HTML markup, data attributes, inputs, option IDs or event handlers.
  function localizeTree(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('style,script,textarea')) continue;
      const prev = original.get(node);
      const source = prev && prev.display === node.nodeValue ? prev.source : node.nodeValue;
      const m = source.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m[2]) continue;
      const display = m[1] + text(m[2]) + m[3];
      original.set(node,{source,display});
      if (node.nodeValue !== display) node.nodeValue = display;
    }
    for (const el of root.querySelectorAll('[aria-label],[title],[placeholder]')) {
      for (const attr of ['aria-label','title','placeholder']) {
        if (!el.hasAttribute(attr)) continue;
        const attrs = originalAttrs.get(el) || {};
        const current = el.getAttribute(attr), prev = attrs[attr];
        const source = prev && prev.display === current ? prev.source : current;
        const value = text(source);
        attrs[attr] = {source,display:value};
        originalAttrs.set(el,attrs);
        if (el.getAttribute(attr) !== value) el.setAttribute(attr,value);
      }
    }
  }
  CG.Locale = {load, text, reference, readingReference, caseReadingText, scripture, legacyView, registerCase, registerCases, scriptureEdition: law => language() === "es" && excerpts[law.id] ? "Reina-Valera" : "KJV", language, localizeTree, onChange, setLanguage};
})(typeof globalThis !== 'undefined' ? globalThis : window);
