const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path'); const OUT = process.argv[2] || '.'; const P = (f) => path.join(OUT, f);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push('atelier: ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '../../atelier-jeux.html'));
  await p.click('#bienvenue [data-type="cas"]'); await p.click('#bienvenue [data-bv="exemple"]');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: P('og_a_editeur.png') });
  const fr = p.frames().find(f => f !== p.mainFrame());
  console.log('iframe:', !!fr, fr && await fr.evaluate(() => document.getElementById('game').className + ' | ' + document.querySelector('h1').textContent));
  // vue cas 2
  await p.selectOption('#f-vue', 'c1'); await p.waitForTimeout(1200); await p.screenshot({ path: P('og_b_cas2.png') });
  await p.selectOption('#f-vue', 'v0'); await p.waitForTimeout(1200); await p.screenshot({ path: P('og_c_vol.png') });
  await p.selectOption('#f-vue', 'fin'); await p.waitForTimeout(1200); await p.screenshot({ path: P('og_d_fin.png') });
  // onglet identité
  await p.click('#tab-identite'); await p.waitForTimeout(200);
  console.log('couleurs cachées:', await p.evaluate(() => document.querySelector('.hors-origami').hidden), '| og-zone visible:', await p.evaluate(() => !document.querySelector('.og-zone').hidden));
  await p.fill('#f-og-surtitre', 'Mission mémoire'); await p.waitForTimeout(900);
  const fr2 = p.frames().find(f => f !== p.mainFrame());
  await p.selectOption('#f-vue', 'accueil'); await p.waitForTimeout(1200);
  const fr3 = p.frames().find(f => f !== p.mainFrame());
  console.log('surtitre aperçu:', await fr3.evaluate(() => (document.querySelector('.mark')||{}).textContent));
  // export
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btn-exporter')]);
  const out = P('og_export.html'); await dl.saveAs(out); console.log('export Ko:', Math.round(fs.statSync(out).size / 1024));
  // bascule standard
  await p.selectOption('#f-habillage', 'standard'); await p.waitForTimeout(800);
  console.log('standard -> iframe ?', p.frames().length > 1, '| couleurs visibles:', await p.evaluate(() => !document.querySelector('.hors-origami').hidden));
  await p.selectOption('#f-habillage', 'origami');
  // partie exportée
  const g = await ctx.newPage(); g.on('pageerror', e => errs.push('jeu: ' + e.message));
  await g.goto('file://' + path.resolve(out)); await g.waitForTimeout(800);
  await g.screenshot({ path: P('og_e_couverture.png') });
  await g.click('[data-do="play"]'); await g.waitForTimeout(700);
  const cfg = await g.evaluate(() => MISSIONS.map(m => m.choices.map(c => c.ok)));
  console.log('cas:', cfg.length, cfg.map(c => c.filter(Boolean).length + '/' + c.length).join(' '));
  for (let i = 0; i < cfg.length; i++) {
    // choisir d'abord une fausse pour le cas 0
    const ok = cfg[i];
    const fausse = ok.findIndex(x => !x), justes = ok.map((x, j) => x ? j : -1).filter(j => j >= 0);
    if (i === 0) {
      const sel = [fausse, ...justes.slice(1)];
      for (const id of sel) await g.click(`.stamp[data-id="${id}"]`);
      await g.click('[data-do="check"]'); await g.waitForTimeout(500);
      if (i === 0) await g.screenshot({ path: P('og_f_erreur.png') });
      console.log('modal:', await g.evaluate(() => document.querySelector('#dialog h2').textContent + ' | ' + document.querySelector('#dialog .dlg-body > p').textContent));
      await g.click('#dialog [data-do="close"]');
      await g.click(`.stamp[data-id="${justes[0]}"]`);
    } else {
      for (const id of justes) await g.click(`.stamp[data-id="${id}"]`);
    }
    if (i === 0) await g.screenshot({ path: P('og_g_lettre.png') });
    await g.click('[data-do="check"]'); await g.waitForTimeout(1400);
    if (await g.$('[data-do="auto"]')) { if (i === 0) await g.screenshot({ path: P('og_h_vol.png') }); await g.click('[data-do="auto"]'); await g.waitForTimeout(2600); }
    if (i === 0) await g.screenshot({ path: P('og_i_resultat.png') });
    console.log('résultat', i + 1, ':', await g.evaluate(() => document.querySelector('.rewards').textContent.trim()));
    await g.click('[data-do="next"]'); await g.waitForTimeout(700);
  }
  await g.screenshot({ path: P('og_j_bilan.png') });
  console.log('bilan:', await g.evaluate(() => document.querySelector('.scores').textContent + ' | ' + document.querySelector('.recap > p').textContent));
  await g.click('[data-do="book"]'); await g.waitForTimeout(400); await g.screenshot({ path: P('og_k_carnet.png') });
  console.log('carnet entrées:', await g.evaluate(() => document.querySelectorAll('#dialog .entry').length));
  // téléphone
  const t = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); t.on('pageerror', e => errs.push('mobile: ' + e.message));
  await t.goto('file://' + path.resolve(out)); await t.waitForTimeout(600); await t.screenshot({ path: P('og_l_mobile.png') });
  await t.click('[data-do="play"]'); await t.waitForTimeout(600); await t.screenshot({ path: P('og_m_mobile_lettre.png'), fullPage: true });
  console.log('défilement horizontal mobile:', await t.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('erreurs:', errs);
  await b.close();
})();
