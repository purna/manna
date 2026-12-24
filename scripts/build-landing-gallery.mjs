// Update the five editable source landing pages from one localized gallery.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const version=JSON.parse(readFileSync(root+'scripts/game-version.json','utf8')).version;
const photos=['wilderness','camp','duties','map','story','judgement','council','attack','defences','raid','defend'];
const labels={
 en:{title:'Gameplay gallery',previous:'Previous screenshot',next:'Next screenshot',hint:'Swipe or use the arrows. Select an image to enlarge.',sample:'Screenshots from the English game.',names:['Explore the wilderness','Manage the tribes','Assign daily duties','Follow the journey map','Make story decisions','Judge at the city gate','Consult the war council','Attack a raider camp','Build camp defences','Respond to a raid','Defend the camp']},
 es:{title:'Galería del juego',previous:'Captura anterior',next:'Captura siguiente',hint:'Desliza o usa las flechas. Selecciona una imagen para ampliarla.',sample:'Capturas de la versión en inglés.',names:['Explora el desierto','Administra las tribus','Asigna las tareas diarias','Sigue el mapa del viaje','Toma decisiones de la historia','Juzga a las puertas de la ciudad','Consulta al consejo de guerra','Ataca un campamento de saqueadores','Construye las defensas','Responde a una incursión','Defiende el campamento']},
 he:{title:'גלריית המשחק',previous:'צילום המסך הקודם',next:'צילום המסך הבא',hint:'החליקו או השתמשו בחצים. בחרו תמונה כדי להגדיל אותה.',sample:'צילומי מסך מהגרסה באנגלית.',names:['חקרו את המדבר','נהלו את השבטים','הקצו משימות יומיות','עקבו אחר מפת המסע','קבלו החלטות בסיפור','שפטו בשער העיר','התייעצו במועצת המלחמה','תקפו מחנה פושטים','בנו את הגנות המחנה','הגיבו לפשיטה','הגנו על המחנה']},
 ar:{title:'معرض صور اللعبة',previous:'الصورة السابقة',next:'الصورة التالية',hint:'مرّر الصور أو استخدم الأسهم. اختر صورة لتكبيرها.',sample:'لقطات من النسخة الإنجليزية للعبة.',names:['استكشف البرية','أدر شؤون الأسباط','وزّع المهام اليومية','اتبع خريطة الرحلة','اتخذ قرارات في القصة','احكم عند باب المدينة','استشر مجلس الحرب','هاجم معسكر المغيرين','ابنِ دفاعات المحلّة','استجب للغارة','دافع عن المحلّة']}
};
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
for(const file of ['index','en','es','he','ar']){
 const lang=file==='index'?'en':file;
 const l=labels[lang],width=lang==='en'?1440:1280,height=lang==='en'?900:800;
 const html=`<!-- gameplay-gallery:start -->
    <section class="hero-shot gameplay-gallery" aria-label="${esc(l.title)}" data-gameplay-gallery>
      <h2 class="gallery-heading">${l.title}</h2>
      <div class="gallery-viewport" tabindex="0" aria-label="${esc(l.title)}">
        ${photos.map((name,i)=>`<figure class="gallery-slide" aria-label="${i+1} / ${photos.length}: ${esc(l.names[i])}">
          <a href="${version}/assets/social/gallery/${lang}-${name}.jpg" target="_blank" rel="noopener" aria-label="${esc(l.names[i])}"><img src="${version}/assets/social/gallery/${lang}-${name}.jpg" width="${width}" height="${height}" alt="${esc(l.names[i])}" ${i?'loading="lazy"':'fetchpriority="high"'}></a>
          <figcaption>${l.names[i]}</figcaption>
        </figure>`).join('\n        ')}
      </div>
      <div class="gallery-controls">
        <button type="button" class="gallery-arrow gallery-prev" aria-label="${l.previous}" title="${l.previous}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="gallery-status"><span class="gallery-count" aria-live="polite" dir="ltr">1 / ${photos.length}</span>
          <div class="gallery-dots" aria-label="${esc(l.title)}">${photos.map((n,i)=>`<button type="button" data-slide="${i}" aria-label="${esc(l.names[i])}" title="${esc(l.names[i])}"${i===0?' aria-current="true"':''}></button>`).join('')}</div>
        </div>
        <button type="button" class="gallery-arrow gallery-next" aria-label="${l.next}" title="${l.next}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      <p class="gallery-hint">${l.hint}</p>
    </section>
    <!-- gameplay-gallery:end -->`;
 const p=root+file+'.html';let source=readFileSync(p,'utf8');
 source=source.replace(/<!-- gameplay-gallery:start -->[\s\S]*?<!-- gameplay-gallery:end -->|<figure class="hero-shot">[\s\S]*?<\/figure>/,html);
 if(!source.includes('src="landing-gallery.js"'))source=source.replace('</body>','<script src="landing-gallery.js"></script>\n</body>');
 writeFileSync(p,source);
}
