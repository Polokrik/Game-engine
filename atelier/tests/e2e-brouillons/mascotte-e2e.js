/* Mascotte personnalisée : dépôt, détourage, couverture composée, export, réouverture. Usage : node mascotte-e2e.js DOSSIER */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '.', P = f => path.join(OUT, f), URL0 = 'file://' + path.resolve(__dirname, '../../atelier-jeux.html');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('atelier-accueil-vu', '1'); } catch (e) {} });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let ko = 0; const v = (n, ok, d) => { if (!ok) ko++; console.log(ok ? 'ok ' : 'KO ', n, d === undefined ? '' : d); };
  await p.goto(URL0); await p.selectOption('#f-jeu', 'cas'); await p.click('#tab-identite');
  // hibou d'essai, avec de larges marges transparentes ; variante opaque ; couverture
  const img = await p.evaluate(() => {
    const h = (fond) => { const c = document.createElement('canvas'); c.width = 1000; c.height = 1000; const g = c.getContext('2d'); if (fond) { g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1000); }
      const q = (k, ...a) => { g.fillStyle = k; g.beginPath(); a.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
      q('#6d4a8f', [350, 300], [650, 300], [700, 600], [500, 800], [300, 600]); q('#4b2f6b', [500, 300], [650, 300], [700, 600], [500, 800]); q('#8d68b0', [350, 300], [340, 200], [450, 300]); q('#6d4a8f', [650, 300], [660, 200], [550, 300]);
      q('#fff3d6', [380, 340], [490, 340], [435, 440]); q('#fff3d6', [510, 340], [620, 340], [565, 440]); q('#f0a030', [480, 430], [520, 430], [500, 490]); return c.toDataURL('image/png').split(',')[1]; };
    const c = document.createElement('canvas'); c.width = 1672; c.height = 941; const g = c.getContext('2d'); g.fillStyle = '#cfe3ee'; g.fillRect(0, 0, 1672, 941);
    return { t: h(false), o: h(true), c: c.toDataURL('image/png').split(',')[1] }; });
  for (const [n, d] of Object.entries(img)) fs.writeFileSync(P('masc_' + n + '.png'), Buffer.from(d, 'base64'));
  const jeu = () => p.frames().find(f => f !== p.mainFrame());
  const poser = async (role, f) => { const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click(`[data-og-choisir="${role}"]`)]); await fc.setFiles(f); await p.waitForTimeout(900); };
  v('renard par défaut', await p.inputValue('#f-og-mascotte') === 'renard' && await p.isHidden('#og-perso'));
  await p.selectOption('#f-og-mascotte', 'perso'); await p.waitForTimeout(600);
  v('avis tant que rien n\'est choisi', /renard/.test(await p.textContent('#og-avis')));
  v('sans image : couverture du renard', await jeu().evaluate(() => !document.querySelector('.heros')));
  await poser('perso', P('masc_o.png')); v('fond opaque signalé', /fond transparent/.test(await p.textContent('#og-avis')));
  await poser('perso', P('masc_t.png')); v('avis levé', await p.isHidden('#og-avis'));
  const dim = await p.evaluate(() => { const i = document.getElementById('og-ap-perso'); return i.naturalWidth + 'x' + i.naturalHeight; }); v('marges retirées', dim === '400x600' || dim === '401x601', dim);
  v('couverture composée', await jeu().evaluate(() => !!document.querySelector('.heros') && document.querySelector('.heros').naturalWidth > 0));
  await p.fill('#f-og-perso', 'Olga'); await p.waitForTimeout(500);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btn-exporter')]); await dl.saveAs(P('masc_jeu.html'));
  const [dj] = await Promise.all([p.waitForEvent('download'), p.click('#btn-enregistrer')]); await dj.saveAs(P('masc_edition.json'));
  const html = fs.readFileSync(P('masc_jeu.html'), 'utf8'), src = JSON.parse(fs.readFileSync(P('masc_edition.json'))).origami.images.perso;
  v('image une seule fois dans l\'export', html.split(src.slice(0, 400)).length === 2, Math.round(html.length / 1024) + ' Ko');
  v('renard absent de l\'export', !html.includes(await p.evaluate(() => ORIGAMI.mascottes.renard.couverture.slice(0, 600))));
  await poser('couverture', P('masc_c.png')); v('couverture fournie utilisée', await jeu().evaluate(() => !document.querySelector('.heros')));
  await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(900);
  v('brouillon conservé', await p.inputValue('#f-og-mascotte') === 'perso' && await p.isVisible('#og-ap-perso') || await p.evaluate(() => !!cfg.origami.images.perso));
  // édition piégée : une « image » qui n'en est pas une est ignorée
  const m = JSON.parse(fs.readFileSync(P('masc_edition.json'))); m.origami.images = { perso: "x');}</style><script>window.PIEGE=1</script>", couverture: 'javascript:1' }; fs.writeFileSync(P('masc_piege.json'), JSON.stringify(m));
  await p.setInputFiles('#fichier-edition', P('masc_piege.json')); await p.waitForTimeout(900);
  v('édition piégée neutralisée', await p.evaluate(() => cfg.origami.images.perso === '' && cfg.origami.images.couverture === ''));
  await p.setInputFiles('#fichier-edition', P('masc_edition.json')); await p.waitForTimeout(900); v('édition rouverte', await p.evaluate(() => cfg.origami.images.perso.length > 1000));
  for (const [n, w, h] of [['pc', 1440, 900], ['tel', 390, 844]]) {
    const g = await ctx.newPage(); g.on('pageerror', e => errs.push(e.message)); await g.setViewportSize({ width: w, height: h }); await g.goto('file://' + path.resolve(P('masc_jeu.html'))); await g.waitForTimeout(900);
    await g.screenshot({ path: P('masc_' + n + '.png') }); v('pas de défilement horizontal ' + n, await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (n === 'pc') { await g.click('[data-do="play"]'); await g.click('[data-do="hint"]'); v('prénom dans l\'indice', /Olga/.test(await g.textContent('#dtitle'))); await g.click('#dialog .primary');
      for (const id of await g.evaluate(() => MISSIONS[0].choices.map((c, i) => c.ok ? i : -1).filter(i => i >= 0))) await g.click(`.stamp[data-id="${id}"]`);
      await g.click('[data-do="check"]'); await g.waitForSelector('.fox'); await g.waitForTimeout(500); await g.screenshot({ path: P('masc_vol.png') }); }
  }
  await p.click('#tab-identite'); await p.screenshot({ path: P('masc_editeur.png') });
  console.log('erreurs', errs, '| échecs', ko); await b.close(); process.exit(ko || errs.length ? 1 : 0);
})();
