const { chromium } = require('playwright');
const fs = require('fs');
const URL = 'file:///home/user/game-engine/atelier/atelier-jeux.html';
const OUT = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{width:1366,height:900}, acceptDownloads:true });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push('PAGE '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  await p.goto(URL); await p.waitForTimeout(1200);
  // 1. novice : choisit « Cas pratiques » dans l'accueil, part de l'exemple
  await p.click('#bienvenue [data-type="cas"]'); await p.click('#bienvenue [data-bv="exemple"]'); await p.waitForTimeout(800); /* ce test vérifie l'habillage standard */ await p.click('#tab-identite'); await p.selectOption('#f-habillage', 'standard'); await p.click('#tab-questions'); await p.waitForTimeout(500);
  console.log('1. type :', await p.inputValue('#f-jeu'), '| onglet :', (await p.locator('.onglets [aria-selected=true]').textContent()).trim(), '| cartes :', await p.locator('#liste-cas details').count(), '| liste questions cachée :', await p.locator('#liste-questions').isHidden());
  console.log('   qualité :', (await p.locator('#controle-qualite').innerText()).split('\n').slice(0,3).join(' | '));
  const sc = p.locator('#scene');
  console.log('   aperçu accueil :', (await sc.locator('h1').first().textContent()), '|', (await sc.locator('.qz-regles').innerText()).replace(/\n/g,' / ').slice(0,160));
  await p.screenshot({path:OUT+'/cas1_editeur.png'});
  // 2. jouer le cas 1 dans l'aperçu : une juste + une fausse, puis corriger
  await sc.locator('text=Commencer sans le son').click(); await p.waitForTimeout(300);
  const props = await sc.locator('[data-prop]').allTextContents();
  console.log('2. cas 1 :', (await sc.locator('.cp-consigne').textContent()), '| props :', props.length);
  const justes = ['Répartir la formation en plusieurs séances courtes','Prévoir un rappel quelques jours après le lancement'];
  const btn = (txt) => sc.locator('[data-prop]', { hasText: txt });
  await btn(justes[0]).click(); await btn('Allonger la journée').click();
  console.log('   valider actif :', await sc.locator('button:has-text("Valider")').isEnabled());
  await sc.locator('button:has-text("Valider")').click(); await p.waitForTimeout(200);
  console.log('   retour erreur :', (await sc.locator('.qz-retour').innerText()).replace(/\n/g,' / ').slice(0,200));
  console.log('   bonne gardée :', await btn(justes[0]).getAttribute('aria-label'), '| écartée :', await btn('Allonger la journée').isDisabled());
  await p.screenshot({path:OUT+'/cas2_erreur.png'});
  await sc.locator('button:has-text("Indice")').click(); console.log('   indice :', (await sc.locator('.qz-indice').textContent()).slice(0,60));
  await btn(justes[1]).click(); await sc.locator('button:has-text("Valider")').click(); await p.waitForTimeout(200);
  console.log('3. fiche résultat :', (await sc.locator('.cp-resultat').innerText()).replace(/\n/g,' / ').slice(0,140), '| points :', await sc.locator('.cp-score').last().textContent());
  await sc.locator('.cp-etsi summary').click(); console.log('   et si :', (await sc.locator('.cp-etsi').innerText()).replace(/\n/g,' / ').slice(0,120));
  await p.screenshot({path:OUT+'/cas3_resultat.png'});
  // 4. finir sans faute avec le clavier pour le cas à une seule bonne réponse
  for (let k = 1; k < 5; k++) {
    await sc.locator('button:has-text("Cas suivant")').click(); await p.waitForTimeout(150);
    const lab = await sc.locator('[data-prop]').evaluateAll(bs => bs.map(b=>b.getAttribute('aria-label')));
    const cfgCas = await p.evaluate((k)=>cfg.cas[k].propositions.filter(x=>x.juste).map(x=>x.texte), k);
    for (const j of cfgCas) await btn(j).click();
    await sc.locator('button:has-text("Valider")').click(); await p.waitForTimeout(150);
  }
  await sc.locator('button:has-text("Voir mon bilan")').click(); await p.waitForTimeout(300);
  console.log('4. bilan :', await sc.locator('.qz-gain-final').textContent(), '|', await sc.locator('.qz-score').textContent(), '| mémo 1er :', (await sc.locator('.qz-memo-item').first().innerText()).replace(/\n/g,' / ').slice(0,90));
  await p.screenshot({path:OUT+'/cas4_bilan.png'});
  // 5. éditeur : ajouter un cas vide, contrôle des problèmes et qualité
  await p.click('#btn-ajouter-cas'); await p.waitForTimeout(200);
  const nv = p.locator('#liste-cas details').last();
  console.log('5. nouveau cas état :', await nv.locator('.q-etat').textContent());
  await nv.locator('textarea[id$="-situation"]').fill('Un client mécontent demande un geste commercial hors procédure. Que faire ?');
  await nv.locator('input[id$="-p0"]').fill('Écouter puis proposer ce que la procédure permet');
  await nv.locator('input[id$="-p1"]').fill('Accorder le geste pour calmer le client');
  console.log('   état après saisie :', JSON.stringify(await nv.locator('.q-etat').textContent()), '| conseils :', await nv.locator('.q-avis li').allTextContents());
  console.log('   compteur onglet :', (await p.locator('#tab-questions').textContent()).trim());
  // 6. export du jeu cas
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btn-exporter')]);
  const f = OUT + '/export-cas.html'; await dl.saveAs(f);
  const html = fs.readFileSync(f,'utf8');
  console.log('6. export :', Math.round(html.length/1024)+' Ko', '| mountCas :', html.includes('mountCas(document'), '| questions vides :', /"questions":\[\]/.test(html), '| cas :', (html.match(/"situation":/g)||[]).length);
  const q = await ctx.newPage(); q.on('pageerror',e=>errs.push('EXPORT '+e.message));
  await q.goto('file://'+f); await q.waitForTimeout(500);
  await q.locator('text=Commencer avec le son').click(); await q.waitForTimeout(200);
  console.log('   export jouable :', (await q.locator('.cp-consigne').textContent()), '| son :', await q.locator('[data-son]').count());
  // 7. import Excel du modèle (feuille Cas pratiques)
  const [dm] = await Promise.all([p.waitForEvent('download'), p.click('#btn-modele')]);
  const fm = OUT + '/modele.xlsx'; await dm.saveAs(fm);
  await p.setInputFiles('#fichier-import', fm); await p.waitForTimeout(800);
  console.log('7. import modèle :', (await p.locator('#import-bilan').innerText()).split('\n')[0]);
  await p.click('[data-import="remplacer"]'); await p.waitForTimeout(400);
  console.log('   après import, cas :', await p.evaluate(()=>cfg.cas.length), '| 1er :', await p.evaluate(()=>cfg.cas[0].titre+' / justes '+cfg.cas[0].propositions.filter(x=>x.juste).length+' / '+cfg.cas[0].propositions.length));
  // 8. CSV d'erreurs
  fs.writeFileSync(OUT+'/cas.csv', 'situation;prop_A;prop_B;prop_C;justes\nSit 1;a;b;c;B\n;a;b;;A\nSit 3;a;b;;A,B\nSit 4;a;;;A\nSit 5;a;b;c;D\n');
  await p.setInputFiles('#fichier-import', OUT+'/cas.csv'); await p.waitForTimeout(500);
  console.log('8. csv :', (await p.locator('#import-bilan').innerText()).replace(/\n/g,' / '));
  console.log('erreurs :', errs.length ? errs : 'aucune');
  await b.close();
})();
