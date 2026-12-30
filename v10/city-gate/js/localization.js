/* Display-only localisation. Canonical English case data, signatures, options,
 * scoring and saves are never mutated by translating the court. */
(function (g) {
  'use strict';
  const CG = (g.CityGate = g.CityGate || {});
  const escapeRE = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const translations = new Map();
  let loaded = null;
  let register = new Map(), hebrewReferenceByReading = new Map();
  let legacyEnglish = {}, originalTemplates = new Map(), render = null;
  const registered = new Map();
  const original = new WeakMap(), originalAttrs = new WeakMap();
  const listeners = new Set();
  let standaloneLanguage = null;
  const language = () => {
    if (typeof I18N !== 'undefined') return I18N.locale;
    const requested = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('lang') : null;
    return standaloneLanguage || (['es','he','ar'].includes(requested) ? requested : 'en');
  };
  function onChange(fn) {
    if (typeof I18N !== "undefined") I18N.onChange(fn);
    else listeners.add(fn);
  }
  function setLanguage(value) {
    if (!["en","es","he","ar"].includes(value)) return;
    if (typeof I18N !== "undefined") return I18N.setLocale(value);
    standaloneLanguage = value;
    if (typeof document !== "undefined") { document.documentElement.lang = value; document.documentElement.dir = ["he","ar"].includes(value) ? "rtl" : "ltr"; }
    for (const listener of listeners) listener(value);
  }
  const revision = typeof document !== 'undefined' && document.currentScript?.src ? new URL(document.currentScript.src).search : '';
  const read = async p => {
    const base = 'locales/' + p + '.json';
    // The installed game precaches the unversioned locale document as part
    // of the same worker revision. Prefer the versioned URL online, but let
    // an offline first visit to a court use that local, matching document.
    let res = await fetch(base + revision).catch(() => null);
    if ((!res || !res.ok) && revision) res = await fetch(base).catch(() => null);
    if (!res?.ok) throw new Error('Cannot load court locale: ' + p);
    return res.json();
  };
  function compile(en, translated, dictionary) {
    if (typeof en === 'string' && typeof translated === 'string' && en) {
      dictionary[en] = translated;
    } else if (en && translated && typeof en === 'object' && typeof translated === 'object') {
      for (const k of Object.keys(en)) compile(en[k], translated[k], dictionary);
    }
  }
  function patternsFor(dictionary) {
    return Object.entries(dictionary).sort((a,b)=>b[0].length-a[0].length).filter(([key]) => key.includes('{')).map(([key,value]) => {
      const names = [];
      const re = key.split(/(\{\w+\})/).map(part => {
        if (/^\{\w+\}$/.test(part)) {
          const name = part.slice(1,-1);
          names.push(name);
          return /^(n|total|year|month|round|before|after|amt|mult|harm|number)$/.test(name) ? '(\\d+(?:[.,]\\d+)?)' : '(.+?)';
        }
        return escapeRE(part);
      }).join('');
      return {key, value, names, re:new RegExp('^'+re+'$'), partial:new RegExp(re,'g')};
    });
  }
  async function load(data) {
    if (loaded) return loaded;
    loaded = (async () => {
      const optional = p => read(p).catch(() => ({}));
      const [en, englishPetitions, legacySource] = await Promise.all([
        read('en/judgement/content'),read('en/judgement/petitions'),optional('en/judgement/legacy')
      ]);
      await Promise.all(['es','he','ar'].map(async lang => {
        const get = name => optional(lang+'/judgement/'+name);
        const [content,ui,petitions,excerpts,legacyCopy,codex,scriptureReferences] = await Promise.all(
          ['content','ui','petitions','scripture','legacy','codex',...(['he','ar'].includes(lang)?['scripture-references']:[])].map(get));
        const dictionary = {...ui,...codex};
        compile(en,content,dictionary);
        compile(englishPetitions,petitions,dictionary);
        translations.set(lang,{dictionary,excerpts,scriptureReferences:scriptureReferences || {},legacy:legacyCopy.templates || {},slotValues:legacyCopy.slotValues || {},patterns:patternsFor(dictionary),caseCopy:new Map()});
      }));
      register = new Map((data.lawRegister || []).map(law => [law.id, law]));
      hebrewReferenceByReading = new Map((data.lawRegister || []).filter(law=>translations.get('he')?.scriptureReferences[law.id]).map(law=>[readingReference(law),translations.get('he').scriptureReferences[law.id]]));
      legacyEnglish = legacySource.templates || {};
      originalTemplates = new Map((g.CityGateData?.templates || []).map(t => [t.id,t]));
      render = CG.Generator.create(data).render;
      return data;
    })().catch(error => { loaded = null; throw error; });
    return loaded;
  }
  function reference(s) {
    const lang = language();
    if (lang === 'en') return s;
    if(lang==='he' && hebrewReferenceByReading.has(String(s))) return hebrewReferenceByReading.get(String(s));
    const names = lang === 'ar' ? {Genesis:'التكوين',Exodus:'الخروج',Leviticus:'اللاويين',Numbers:'العدد',Deuteronomy:'التثنية',Gen:'التكوين',Exod:'الخروج',Lev:'اللاويين',Num:'العدد',Deut:'التثنية'} : lang === 'he' ?
      {Genesis:'בראשית',Exodus:'שמות',Leviticus:'ויקרא',Numbers:'במדבר',Deuteronomy:'דברים',Gen:'בראשית',Exod:'שמות',Lev:'ויקרא',Num:'במדבר',Deut:'דברים'} :
      {Genesis:'Génesis',Exodus:'Éxodo',Leviticus:'Levítico',Numbers:'Números',Deuteronomy:'Deuteronomio',Gen:'Gn',Exod:'Éx',Lev:'Lv',Num:'Nm',Deut:'Dt'};
    return String(s).replace(/\b(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Gen|Exod|Lev|Num|Deut)\b/g,name=>names[name]);
  }
  function substitute(pattern, values, loc) {
    const dictionary=loc.dictionary;
    return pattern.value.replace(/\{(\w+)\}/g, (_,k) => {
      const v = values[pattern.names.indexOf(k)];
      return k === 'reference' ? reference(v) : (['title','note','hint','tier','wager'].includes(k) && v ? text(v) : v && Object.hasOwn(dictionary,v) ? dictionary[v] : v ?? '');
    });
  }
  function text(value) {
    const loc = translations.get(language());
    if (typeof value !== 'string' || !loc) return value;
    const {dictionary,patterns,caseCopy} = loc;
    if (caseCopy.has(value)) return caseCopy.get(value);
    if (Object.hasOwn(dictionary,value)) return dictionary[value];
    for (const p of patterns) {
      const match = value.match(p.re);
      if (match) return substitute(p, match.slice(1),loc);
    }
    // Generated petitions join independent opener, frame and closer sentences.
    // Match those complete sentences rather than rewriting arbitrary words.
    let out = value;
    for (const [key, translation] of Object.entries(dictionary)) {
      if (key.length >= 25 && /[.!?]$/.test(key) && !key.includes('{') && out.includes(key)) {
        out = out.split(key).join(translation);
      }
    }
    for (const p of patterns) {
      if (/[.!?]$/.test(p.key)) out = out.replace(p.partial, (_, ...args) => substitute(p,args.slice(0,p.names.length),loc));
    }
    if (/^(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Gen|Exod|Lev|Num|Deut) \d+:/.test(out)) return reference(out);
    return out;
  }
  // Re-render the same selected template/axes/slots in Spanish. No random
  // draw, rule lookup or scoring occurs here; only display strings are made.
  function legacyView(c, lang = language()) {
    const loc = translations.get(lang);
    if (!loc) return null;
    const tpl = loc.legacy[c?.templateId], recipe = c?.presentation;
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
      [key, typeof value === 'string' ? loc.slotValues[value] || value : value]));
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
    const common = source => source ? fill(loc.dictionary[source] || source) : '';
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
    // Cache each locale separately: a saved hearing can switch languages
    // without changing facts, answer order, or its canonical English text.
    if (!registered.has(c)) {
      const results = new Map();
      registered.set(c, results);
      for (const [lang, loc] of translations) {
        const view = legacyView(c, lang);
        results.set(lang, !!view);
        if (!view) continue;
        const put = (source,target) => {
          if (typeof source === 'string' && source && typeof target === 'string') loc.caseCopy.set(source,target);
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
      }
    }
    const result = registered.get(c);
    return language() === 'en' ? !!result?.get('es') : !!result?.get(language());
  }
  function registerCases(cases) {
    for (const loc of translations.values()) loc.caseCopy.clear();
    registered.clear();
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
  function scriptureReference(law) {
    return translations.get(language())?.scriptureReferences[law.id] || reference(readingReference(law));
  }
  function scripture(law) {
    return translations.get(language())?.excerpts[law.id] || law.excerpt;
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
      const translated = text(m[2]);
      // Isolate Arabic-numeral chapter/verse ranges so RTL rendering does
      // not reverse the hyphenated range. Keep the saved/raw text intact.
      const readable = ['he','ar'].includes(language()) ? translated.replace(/\b\d+:\d+(?:[-–]\d+(?::\d+)?)?\b/g, value => '\u2066'+value+'\u2069') : translated;
      const display = m[1] + readable + m[3];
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
  // Shared between the campaign walkthrough and standalone City Gate.
  // This is a reading guide only; the generator and saved rulings are unchanged.
  function renderLawContext(context,c){
      const law=register.get(c?.templateId);
      if(!context)return;
      if(context.dataset.caseId!==c?.templateId){context.open=false;context.dataset.caseId=c?.templateId||'';}
      context.hidden=!law;
      context.replaceChildren();
      if(law){
        const node=(tag,value,parent=context)=>{const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;};
        node('summary','Scripture study, not a camp ruling');
        node('p','This exercise practises finding the cited text or hearing evidence. It does not establish that this law applies to the present camp, nor impose its biblical penalty.');
        const names={'land':'Land or settlement condition','sanctuary':'Sanctuary service','role':'Named role or office','exception':'Conditional exception','recurring':'Recurring observance','camp':'Wilderness camp practice','one-off':'One-off instruction','king':'Kingship condition','situation':'Situation-specific instruction','study':'Historical study only'};
        const notes=law.readingContext?.relatedPassages||[];
        if(notes.length){
          node('strong','Related passage context (reading guide, not a verdict)');
          for(const note of notes){
            const row=node('p','');
            for(const scope of note.scope)if(names[scope])node('span',names[scope],row).className='cg-context-chip';
            const ref=node('span',reference(note.reference),row);ref.className='cg-context-ref';
          }
        }else node('p','Applicability has not been individually assessed. Read the whole passage before drawing a conclusion.');
        const a=node('a','Read the controlling verses');a.target='_blank';a.rel='noopener noreferrer';
        const ref=law.reading||law.reference,lang=language();
        if(typeof scriptureSourceUrl==='function'){
          a.href=scriptureSourceUrl(ref,lang);a.dataset.scripture=ref;a.dataset.scriptureLocale=lang;
        }else a.href=lang==='he'?'https://www.sefaria.org/'+ref.replace(' ','.').replaceAll(':','.')+'?lang=he':
          'https://www.biblegateway.com/passage/?search='+encodeURIComponent(ref)+'&version='+({es:'RVA',ar:'AVD'}[lang]||'KJV');
      }

  }
  CG.Locale = {renderLawContext,load, text, reference, readingReference, caseReadingText, scripture, scriptureReference, legacyView, registerCase, registerCases, scriptureEdition: law => translations.get(language())?.excerpts[law.id] ? (language() === "he" ? "תנ״ך" : language() === "ar" ? "فاندايك" : "Reina-Valera") : "KJV", language, localizeTree, onChange, setLanguage};
})(typeof globalThis !== 'undefined' ? globalThis : window);
