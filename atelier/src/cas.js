/* Cas pratiques : lecteur du jeu. Une situation de travail, plusieurs propositions dont N sont justes.
   Chaque proposition fausse explique sa conséquence ; la fiche résultat donne la règle, sa référence et un « Et si… ? ».
   Dépend de fabriquerEl, appliquerTheme, creerMoteurSons, creerTableauScores et vueTableauScores (src/commun.js).
   Recopié tel quel dans les jeux exportés. */

function mountCas(racine, config, options) {
  options = options || {};
  var doc = racine.ownerDocument;
  var el = fabriquerEl(doc);
  var meta = config.meta || {}, theme = config.theme || {}, reg = config.casRegles || {};
  appliquerTheme(racine, theme);

  var LETTRES = ["A", "B", "C", "D", "E", "F"];
  var POINTS = 10; /* par bonne proposition trouvée du premier coup */
  var melangerProps = reg.melanger !== false, avecIndice = reg.indice !== false;
  function propre(x) { return String(x == null ? "" : x).trim(); }
  function pluriel(n, un, plusieurs) { return n + " " + (Math.abs(n) > 1 ? plusieurs : un); }
  function formatScore(s) { return pluriel(s, "point", "points"); }

  /* ---------- contenu ---------- */
  var cas = (config.cas || []).map(function (c) {
    var props = (c.propositions || []).map(function (p) {
      return { texte: propre(p && p.texte), juste: !!(p && p.juste), consequence: propre(p && p.consequence) };
    }).filter(function (p) { return p.texte; }).slice(0, 6);
    return {
      titre: propre(c.titre), contexte: propre(c.contexte), situation: propre(c.situation), props: props,
      indice: propre(c.indice), resultat: propre(c.resultat), regle: propre(c.regle), reference: propre(c.reference),
      etSi: propre(c.etSi), nuance: propre(c.nuance), theme: propre(c.theme),
      nbJustes: props.filter(function (p) { return p.juste; }).length
    };
  }).filter(function (c) {
    return c.situation && c.props.length >= 2 && c.nbJustes >= 1 && c.nbJustes < c.props.length;
  });
  var maxTotal = cas.reduce(function (s, c) { return s + c.nbJustes * POINTS; }, 0);

  /* ---------- sons et scores ---------- */
  var sonsCfg = config.sons || {};
  var moteur = creerMoteurSons(sonsCfg.pistes, sonsCfg.volume, sonsCfg.ambiance);
  var aSons = sonsCfg.actif !== false && (moteur.disponible || moteur.ambiance.disponible);
  var aMusique = sonsCfg.actif !== false && moteur.ambiance.disponible;
  var tableauScores = creerTableauScores(config.scores, "qz-scores-" + (meta.id || "defaut"), options.persistance !== false);
  function signaler(type, d) {
    if (typeof options.onEvenement === "function") { try { options.onEvenement(type, d || {}); } catch (e) {} }
  }
  function melanger(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- état ---------- */
  var etat = null;
  function nouvellePartie() {
    moteur.arreter();
    etat = { ecran: "accueil", i: 0, s: null, points: [], parfait: [], scoreEtat: { fait: false, rang: 0, nom: "", pseudo: "" } };
  }
  function ouvrirCas(i) {
    var c = cas[i], ordre = c.props.map(function (p, k) { return k; });
    etat.i = i;
    etat.ecran = "cas";
    etat.s = { ordre: melangerProps ? melanger(ordre) : ordre, choisis: [], retenues: [], ecartees: [], erreurs: [], indiceVu: false };
  }
  function score() { return etat.points.reduce(function (s, p) { return s + (p || 0); }, 0); }

  /* ---------- éléments communs ---------- */
  function logo(cls) { return theme.logo ? el("img", { class: cls, src: theme.logo, alt: "" }) : null; }
  function boutonSon() {
    if (!aSons) return null;
    var actif = moteur.actif();
    return el("button", {
      class: "qz-btn qz-son", type: "button", "data-son": "1", "aria-pressed": actif ? "true" : "false",
      title: actif ? "Couper le son" : "Activer le son", text: actif ? "Son activé" : "Son coupé",
      onclick: function () {
        if (moteur.actif()) { moteur.activer(false); moteur.arreter(); } else moteur.activer(true);
        rendre(false);
        var b = racine.querySelector("[data-son]");
        if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} }
      }
    });
  }
  function boutonMusique() {
    if (!aMusique || !moteur.actif()) return null;
    var v = moteur.ambiance.voulue();
    return el("button", {
      class: "qz-btn qz-son", type: "button", "data-musique": "1", "aria-pressed": v ? "true" : "false",
      title: v ? "Couper la musique" : "Remettre la musique", text: v ? "Musique activée" : "Musique coupée",
      onclick: function () {
        moteur.ambiance.basculer();
        rendre(false);
        var b = racine.querySelector("[data-musique]");
        if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} }
      }
    });
  }
  function entete() {
    return el("header", { class: "qz-entete" }, [
      logo("qz-logo"),
      el("span", { class: "qz-titre-court", text: meta.titre || "" }),
      el("span", { class: "cp-score", text: "Score : " + score() }),
      boutonSon(),
      boutonMusique()
    ]);
  }
  function progression() {
    var l = [];
    for (var k = 0; k < cas.length; k++) {
      var cls = "cp-etape" + (k < etat.i || (k === etat.i && etat.ecran === "resultat") ? " cp-faite" : k === etat.i ? " cp-encours" : "");
      l.push(el("span", { class: cls }));
    }
    return el("div", { class: "cp-progression", role: "img", "aria-label": "Cas " + (etat.i + 1) + " sur " + cas.length }, l);
  }

  /* ---------- accueil ---------- */
  function demarrer(avecSon) {
    moteur.activer(avecSon);
    signaler("debut", { total: cas.length, son: !!avecSon });
    ouvrirCas(0);
    rendre(true);
  }
  function vueAccueil() {
    var entetes = [logo("qz-logo-grand"), el("h1", { text: meta.titre || "Cas pratiques" })];
    if (!cas.length) {
      return el("div", { class: "qz-accueil" }, entetes.concat([
        el("p", { class: "qz-vide", text: "Ce jeu n'est pas encore jouable. Ajoutez au moins un cas complet : une situation, deux propositions ou plus, et au moins une proposition juste et une fausse." })
      ]));
    }
    var minutes = Math.max(2, Math.round(cas.length * 1.2));
    var regles = [
      pluriel(cas.length, "cas", "cas") + " tirés de situations de travail, environ " + minutes + " minutes.",
      "Pour chaque cas, choisissez les propositions justes : le nombre à trouver est indiqué.",
      "Une erreur vous explique sa conséquence ; vous corrigez ensuite votre choix.",
      POINTS + " points par bonne proposition trouvée du premier coup."
    ];
    var bas;
    if (aSons) {
      bas = el("div", { class: "qz-choix-son" }, [
        el("p", { class: "qz-avis-son" }, [
          el("strong", { text: "Ce jeu comporte des effets sonores. " }),
          "Ils sont facultatifs : commencez sans le son si vous préférez le silence. Vous pourrez aussi les couper à tout moment avec le bouton « Son » en haut de l'écran."
        ]),
        el("div", { class: "qz-actions-debut" }, [
          el("button", { class: "qz-btn qz-principal", type: "button", "data-focus": "1", text: "Commencer avec le son", onclick: function () { demarrer(true); } }),
          el("button", { class: "qz-btn", type: "button", text: "Commencer sans le son", onclick: function () { demarrer(false); } })
        ])
      ]);
    } else {
      bas = el("button", { class: "qz-btn qz-principal", type: "button", "data-focus": "1", text: "Commencer", onclick: function () { demarrer(false); } });
    }
    return el("div", { class: "qz-accueil" }, entetes.concat([
      meta.sousTitre ? el("p", { class: "qz-accroche", text: meta.sousTitre }) : null,
      el("ul", { class: "qz-regles" }, regles.map(function (t) { return el("li", { text: t }); })),
      bas,
      vueTableauScores(el, tableauScores, { compact: true, format: formatScore })
    ]));
  }

  /* ---------- un cas ---------- */
  function basculer(k) {
    var s = etat.s, c = cas[etat.i];
    if (s.retenues.indexOf(k) >= 0 || s.ecartees.indexOf(k) >= 0) return;
    var pos = s.choisis.indexOf(k);
    if (pos >= 0) s.choisis.splice(pos, 1);
    else {
      if (s.choisis.length >= c.nbJustes) {
        /* déjà plein : on remplace le dernier choix qui n'est pas encore validé */
        for (var j = s.choisis.length - 1; j >= 0; j--) {
          if (s.retenues.indexOf(s.choisis[j]) < 0) { s.choisis.splice(j, 1); break; }
        }
        if (s.choisis.length >= c.nbJustes) return;
      }
      s.choisis.push(k);
    }
    s.erreurs = [];
    rendre(false);
    var b = racine.querySelector('[data-prop="' + k + '"]');
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} }
  }
  function valider() {
    var s = etat.s, c = cas[etat.i];
    if (s.choisis.length !== c.nbJustes) return;
    var bons = s.choisis.filter(function (k) { return c.props[k].juste; });
    var faux = s.choisis.filter(function (k) { return !c.props[k].juste; });
    if (etat.points[etat.i] == null) {
      etat.points[etat.i] = bons.length * POINTS;
      etat.parfait[etat.i] = faux.length === 0;
      signaler("reponse", { cas: etat.i + 1, titre: c.titre, juste: faux.length === 0, points: etat.points[etat.i] });
    }
    if (faux.length) {
      s.retenues = bons.slice();
      s.ecartees = s.ecartees.concat(faux);
      s.choisis = bons.slice();
      s.erreurs = faux;
      moteur.jouer("cas_faux");
      rendre(false);
      var r = racine.querySelector(".qz-retour");
      if (r) { try { r.focus({ preventScroll: false }); } catch (e) {} }
      return;
    }
    moteur.jouer("cas_correct");
    etat.ecran = "resultat";
    rendre(true);
  }
  function vueCas() {
    var c = cas[etat.i], s = etat.s, reste = c.nbJustes - s.choisis.length;
    var consigne = c.nbJustes > 1 ? "Choisissez les " + c.nbJustes + " propositions justes" : "Choisissez la proposition juste";
    var props = el("div", { class: "qz-reponses cp-props", role: "group", "aria-label": "Propositions" }, s.ordre.map(function (k, n) {
      var p = c.props[k], choisie = s.choisis.indexOf(k) >= 0, ecartee = s.ecartees.indexOf(k) >= 0, retenue = s.retenues.indexOf(k) >= 0;
      var cls = "qz-rep" + (retenue ? " qz-bonne" : ecartee ? " qz-fausse cp-ecartee" : choisie ? " qz-choisie" : "");
      return el("button", {
        class: cls, type: "button", "data-prop": String(k), "data-focus": n === 0 ? "1" : null,
        "aria-pressed": choisie ? "true" : "false", disabled: ecartee || retenue,
        "aria-label": LETTRES[n] + ". " + p.texte + (ecartee ? " (écartée)" : retenue ? " (validée)" : ""),
        onclick: function () { basculer(k); }
      }, [
        el("span", { class: "qz-lettre", text: LETTRES[n] }),
        el("span", { class: "qz-rep-texte", text: p.texte }),
        el("span", { class: "qz-marque", "aria-hidden": "true", text: retenue ? "✓" : ecartee ? "✗" : "" })
      ]);
    }));
    var retour = null;
    if (s.erreurs.length) {
      retour = el("div", { class: "qz-retour qz-retour-ko", tabindex: "-1", role: "status" }, [
        el("p", { class: "qz-retour-titre", text: s.erreurs.length > 1 ? "Deux choix sont à revoir" : "Un choix est à revoir" }),
        el("ul", { class: "cp-erreurs" }, s.erreurs.map(function (k) {
          var p = c.props[k];
          return el("li", {}, [el("strong", { text: p.texte }), el("p", { text: p.consequence || "Cette proposition ne répond pas à la situation." })]);
        })),
        el("p", { class: "qz-doux", text: s.retenues.length ? "Vos bons choix restent en place. Choisissez " + pluriel(c.nbJustes - s.retenues.length, "proposition", "propositions") + " de plus." : "Choisissez une autre proposition." })
      ]);
    }
    return el("div", { class: "qz-jeu" }, [
      entete(),
      el("div", { class: "cp-colonne" }, [
        progression(),
        el("p", { class: "qz-etiquette", text: "Cas " + (etat.i + 1) + " sur " + cas.length + (c.theme ? " · " + c.theme : "") }),
        el("article", { class: "cp-situation" }, [
          c.titre ? el("h2", { class: "cp-titre", text: c.titre }) : null,
          c.contexte ? el("p", { class: "cp-contexte", text: c.contexte }) : null,
          el("p", { class: "cp-texte", text: c.situation })
        ]),
        el("p", { class: "cp-consigne", text: consigne }),
        props,
        retour,
        s.indiceVu && c.indice ? el("p", { class: "qz-indice", text: "Indice : " + c.indice }) : null,
        el("div", { class: "qz-actions" }, [
          el("span", { class: "qz-doux", "aria-live": "polite", text: s.choisis.length + " sur " + c.nbJustes + " choisie" + (c.nbJustes > 1 ? "s" : "") }),
          el("div", { class: "qz-actions-debut" }, [
            avecIndice && c.indice && !s.indiceVu ? el("button", { class: "qz-btn", type: "button", text: "Indice", onclick: function () { s.indiceVu = true; rendre(false); } }) : null,
            el("button", { class: "qz-btn qz-principal", type: "button", disabled: reste !== 0, text: "Valider", onclick: valider })
          ])
        ])
      ])
    ]);
  }

  /* ---------- fiche résultat ---------- */
  function suivant() {
    if (etat.i + 1 < cas.length) { ouvrirCas(etat.i + 1); rendre(true); return; }
    terminer();
  }
  function blocRegle(c) {
    if (!c.regle && !c.reference) return null;
    return el("div", { class: "cp-regle" }, [
      el("p", { class: "qz-etiquette", text: "La règle" + (c.reference ? " · " + c.reference : "") }),
      c.regle ? el("p", { text: c.regle }) : null
    ]);
  }
  function blocEtSi(c) {
    if (!c.etSi || !c.nuance) return null;
    return el("details", { class: "cp-etsi" }, [el("summary", { text: c.etSi }), el("p", { text: c.nuance })]);
  }
  function vueResultat() {
    var c = cas[etat.i], pts = etat.points[etat.i] || 0, max = c.nbJustes * POINTS, dernier = etat.i + 1 >= cas.length;
    var justes = c.props.filter(function (p) { return p.juste; });
    return el("div", { class: "qz-jeu" }, [
      entete(),
      el("div", { class: "cp-colonne" }, [
        progression(),
        el("div", { class: "qz-retour qz-retour-ok cp-resultat" }, [
          el("p", { class: "qz-etiquette", text: "Cas " + (etat.i + 1) + " résolu" + (etat.parfait[etat.i] ? " du premier coup" : "") }),
          el("h2", { class: "cp-titre", text: c.titre || "Bonne réponse" }),
          el("ul", { class: "cp-justes" }, justes.map(function (p) { return el("li", { text: p.texte }); })),
          c.resultat ? el("p", { text: c.resultat }) : null
        ]),
        blocRegle(c),
        blocEtSi(c),
        el("div", { class: "qz-actions" }, [
          el("span", { class: "cp-score", text: pts + " / " + max + " points" }),
          el("button", { class: "qz-btn qz-principal", type: "button", "data-focus": "1", text: dernier ? "Voir mon bilan" : "Cas suivant", onclick: suivant })
        ])
      ])
    ]);
  }

  /* ---------- bilan ---------- */
  function terminer() {
    etat.ecran = "fin";
    moteur.jouer("cas_fin");
    signaler("fin", { score: score(), max: maxTotal, pourcentage: maxTotal ? Math.round(100 * score() / maxTotal) : 0 });
    rendre(true);
  }
  function vueFin() {
    var total = score(), pct = maxTotal ? Math.round(100 * total / maxTotal) : 0;
    var ordre = cas.map(function (c, i) { return i; }).sort(function (a, b) { return (etat.parfait[a] ? 1 : 0) - (etat.parfait[b] ? 1 : 0); });
    var memo = ordre.map(function (i) {
      var c = cas[i], ok = !!etat.parfait[i];
      return el("li", { class: "qz-memo-item" }, [
        el("span", { class: "qz-memo-marque " + (ok ? "qz-ok" : "qz-ko"), text: ok ? "✓" : "✗", title: ok ? "Réussi du premier coup" : "À revoir" }),
        el("div", {}, [
          el("p", { class: "qz-memo-q", text: (c.titre || "Cas " + (i + 1)) + " · " + (etat.points[i] || 0) + " / " + c.nbJustes * POINTS }),
          c.regle ? el("p", { class: "qz-memo-info", text: c.regle }) : null,
          c.reference ? el("p", { class: "qz-source", text: c.reference }) : null
        ])
      ]);
    });
    return el("div", { class: "qz-fin" }, [
      boutonSon(),
      boutonMusique(),
      logo("qz-logo-grand"),
      el("p", { class: "qz-etiquette", text: "Bilan" }),
      el("h1", { class: "qz-gain-final", text: total + " / " + maxTotal }),
      el("p", { class: "qz-score", text: pct + " % des points · " + pluriel(etat.parfait.filter(Boolean).length, "cas réussi", "cas réussis") + " du premier coup sur " + cas.length }),
      meta.messageFin ? el("p", { class: "qz-accroche", text: meta.messageFin }) : null,
      vueTableauScores(el, tableauScores, { score: total, format: formatScore, etat: etat.scoreEtat, rerendre: function () { rendre(true); } }),
      el("button", { class: "qz-btn qz-principal", type: "button", "data-focus": "1", text: "Rejouer", onclick: function () { nouvellePartie(); rendre(true); } }),
      el("section", { class: "qz-memo" }, [el("h2", { text: "Les règles à retenir" }), el("ol", {}, memo)])
    ]);
  }

  /* ---------- affichage ---------- */
  function rendre(focaliser) {
    var vue = etat.ecran === "cas" ? vueCas() : etat.ecran === "resultat" ? vueResultat() : etat.ecran === "fin" ? vueFin() : vueAccueil();
    while (racine.firstChild) racine.removeChild(racine.firstChild);
    racine.appendChild(el("div", { class: "qz-cadre" }, [vue]));
    if (focaliser) {
      racine.scrollTop = 0;
      var cible = racine.querySelector("[data-focus]") || racine;
      try { cible.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function touche(ev) {
    if (!etat || etat.ecran !== "cas" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var k = String(ev.key || "").toLowerCase(), n = "abcdef".indexOf(k);
    if (n < 0) n = "123456".indexOf(k);
    if (k.length !== 1 || n < 0 || n >= etat.s.ordre.length) return;
    basculer(etat.s.ordre[n]);
  }
  var ecouteur = options.touchesGlobales ? doc : racine;
  ecouteur.addEventListener("keydown", touche);

  /* ---------- départ (aperçu de l'éditeur : on saute directement à un écran) ---------- */
  nouvellePartie();
  var dep = options.depart || {};
  if (cas.length && (dep.ecran === "cas" || dep.ecran === "resultat")) {
    var idx = Math.max(0, Math.min(cas.length - 1, Number(dep.index) || 0));
    for (var p = 0; p < idx; p++) { etat.points[p] = cas[p].nbJustes * POINTS; etat.parfait[p] = true; }
    ouvrirCas(idx);
    if (dep.ecran === "resultat") { etat.points[idx] = cas[idx].nbJustes * POINTS; etat.parfait[idx] = true; etat.ecran = "resultat"; }
  } else if (cas.length && dep.ecran === "fin") {
    cas.forEach(function (c, k) { var ok = k % 3 !== 1; etat.points[k] = ok ? c.nbJustes * POINTS : POINTS * (c.nbJustes - 1); etat.parfait[k] = ok; });
    etat.i = cas.length - 1; etat.ecran = "fin";
  }
  rendre(!!options.autoFocus);

  return { detruire: function () { moteur.detruire(); ecouteur.removeEventListener("keydown", touche); } };
}

const CAS_CSS = `
.cp-score{flex:none;font-variant-numeric:tabular-nums;font-weight:700;color:var(--accent)}
.cp-colonne{display:flex;flex-direction:column;gap:16px;max-width:860px;width:100%}
.cp-progression{display:flex;gap:6px}
.cp-etape{flex:1;max-width:56px;height:6px;border-radius:99px;background:color-mix(in srgb,var(--texte) 16%,transparent)}
.cp-faite{background:var(--accent)}
.cp-encours{background:color-mix(in srgb,var(--accent) 55%,transparent)}
.cp-situation{background:var(--carte);border-radius:var(--rayon);padding:18px 20px;display:flex;flex-direction:column;gap:8px;border-left:5px solid var(--accent)}
.cp-titre{font-size:clamp(20px,3.2cqi,28px);line-height:1.2;letter-spacing:-.01em;text-wrap:balance}
.cp-contexte{font-size:14px;color:var(--doux);font-style:italic}
.cp-texte{font-size:17.5px;max-width:68ch}
.cp-consigne{font-weight:700;font-size:17px}
.cp-props{grid-template-columns:repeat(2,minmax(0,1fr))}
.cp-ecartee .qz-rep-texte{text-decoration:line-through}
.cp-erreurs{list-style:none;padding:0;display:flex;flex-direction:column;gap:10px;width:100%}
.cp-erreurs li{display:flex;flex-direction:column;gap:2px}
.cp-resultat{gap:10px}
.cp-justes{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px;font-weight:600}
.cp-regle{background:var(--carte);border-radius:var(--rayon);padding:16px 18px;display:flex;flex-direction:column;gap:6px;max-width:72ch}
.cp-etsi{background:var(--carte);border-radius:var(--rayon);padding:12px 18px;max-width:72ch}
.cp-etsi summary{cursor:pointer;font-weight:700;color:var(--accent)}
.cp-etsi p{margin-top:8px}
@container (max-width:560px){.cp-props{grid-template-columns:1fr}}
`;
