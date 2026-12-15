/* ============ UBINO Label : TOUT le code JavaScript des articles dans UN seul fichier ============
   Cette page (articles.html) a deux affichages :
   - sans "?a=" dans l'adresse : la LISTE des articles (+ espace administrateur)
   - avec "?a=titre-de-larticle" (ou /post/titre-de-larticle) : la PAGE de cet article
   Deux modes pour les données, choisis automatiquement :
   - EN LIGNE (Firebase configuré) : tout le monde voit les articles et chaque lien ouvre son article.
   - LOCAL (Firebase pas encore configuré) : les articles restent dans le navigateur de l'administrateur. */

/* ===== PARTIE 1 : réglages et outils communs ===== */

/* ---------- RÉGLAGES À MODIFIER ---------- */
const LIEN_CHAINE = "https://www.whatsapp.com/channel/0029VaCjVBzLCoWy93SY3n3N";   // lien de ta chaîne
/* false = la personne arrive sur l'article et voit un bouton "Rejoindre la chaîne"
   true  = la personne qui clique sur un lien partagé est envoyée directement vers la chaîne
   (garde false : le lien partagé ouvre bien l'article pour tout le monde) */
const REDIRIGER_VERS_CHAINE = false;
const CODE_ADMIN = "ubino2026";   // utilisé SEULEMENT en mode local (sans Firebase)

/* Forme des liens d'article :
   false -> articles.html?a=titre-de-larticle   (marche partout)
   true  -> /post/titre-de-larticle            (demande le fichier _redirects sur Netlify, voir les explications) */
const LIENS_POST = false;

/* Colle ici la configuration de ton projet Firebase (voir les explications) */
const FIREBASE_CONFIG = {
  apiKey: "COLLE_ICI",
  authDomain: "COLLE_ICI",
  projectId: "COLLE_ICI",
  appId: "COLLE_ICI"
};

const CONFIG_REMPLIE = !String(FIREBASE_CONFIG.apiKey).startsWith("COLLE");
const EN_LIGNE = CONFIG_REMPLIE && typeof firebase !== "undefined";
let db = null;
let auth = null;
if (EN_LIGNE) {
  firebase.initializeApp(FIREBASE_CONFIG);
  db = firebase.firestore();
  auth = firebase.auth();
}

/* ---------- Stockage local (mode local + mémoire des lectures) ---------- */
const CLE_ARTICLES = "ubino_articles";
const CLE_LUS = "ubino_articles_lus";
const CLE_AUTEUR = "ubino_auteur";

function lire(cle, defaut) {
  try {
    const v = localStorage.getItem(cle);
    return v ? JSON.parse(v) : defaut;
  } catch {
    return defaut;
  }
}
/* Renvoie true si c'est bien enregistré, false si la mémoire du navigateur est pleine */
function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
    return true;
  } catch {
    return false;
  }
}

function articlesDepart() {
  const maintenant = Date.now();
  const jour = 24 * 60 * 60 * 1000;
  return [
    {
      id: "bienvenue-chez-ubino-label",
      titre: "Bienvenue chez UBINO Label",
      auteur: "L'équipe UBINO",
      categorie: "Actualité",
      contenu: "Voici le tout premier article de notre label.\n\nIci, tu retrouveras nos sorties, nos coulisses et les histoires des artistes qui font vivre UBINO.\n\nReste connecté et abonne-toi à la newsletter pour ne rien rater.",
      publie: maintenant - 3 * jour,
      lectures: 0,
      couverture: "",
      photos: []
    },
    {
      id: "dans-les-coulisses-du-studio",
      titre: "Dans les coulisses du studio",
      auteur: "L'équipe UBINO",
      categorie: "Coulisses",
      contenu: "Une session d'enregistrement, c'est des heures de travail, beaucoup de café et énormément de passion.\n\nNous t'emmenons dans les coulisses pour voir comment naît un morceau.",
      publie: maintenant - 1 * jour,
      lectures: 0,
      couverture: "",
      photos: []
    }
  ];
}

/* Mode local : la liste est gardée dans le navigateur */
function lireArticlesLocal() {
  let liste = lire(CLE_ARTICLES, null);
  if (!liste) {
    liste = articlesDepart();
    ecrire(CLE_ARTICLES, liste);
  }
  return liste;
}

let lus = lire(CLE_LUS, []);      // articles déjà comptés pour ce navigateur

/* ---------- Outils ---------- */
const $ = (id) => document.getElementById(id);

function el(balise, classe, texte) {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Date complète : jour, date, heure et minutes */
function dateTexte(ts) {
  const d = new Date(ts);
  const jour = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return jour + " à " + heure;
}

/* Date courte pour les cartes : 7 déc. 2026 */
function dateCourte(ts) {
  return new Date(ts).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function extrait(texte, max) {
  const propre = texte.replace(/\s+/g, " ").trim();
  max = max || 170;
  return propre.length > max ? propre.slice(0, max).trim() + "…" : propre;
}

/* Transforme un titre en adresse : "Sortie du single !" -> "sortie-du-single" */
function slugify(texte) {
  const s = texte
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return s || "article";
}

/* Adresse unique : si elle existe déjà, on ajoute -2, -3... */
function slugUnique(titre, existants) {
  const base = slugify(titre);
  let slug = base;
  let n = 2;
  while (existants.includes(slug)) { slug = base + "-" + n; n += 1; }
  return slug;
}

/* Lien vers la page d'un article */
function urlArticle(slug, partage) {
  const u = new URL(location.href);
  u.hash = "";
  u.search = "";
  if (LIENS_POST) {
    u.pathname = "/post/" + encodeURIComponent(slug);
  } else {
    u.pathname = u.pathname.replace(/[^/]*$/, "articles.html");
    u.searchParams.set("a", slug);
  }
  /* ?partage=1 permet de reconnaître les personnes qui arrivent depuis un lien partagé */
  if (partage) u.searchParams.set("partage", "1");
  return u.toString();
}

/* Les anciens articles avaient une photo (a.photo) ou une liste (a.photos) */
function couvertureDe(a) {
  if (a.couverture) return a.couverture;
  if (Array.isArray(a.photos) && a.photos[0]) return a.photos[0];
  return a.photo || "";
}

let minuterie;
function notif(message) {
  const ancien = document.querySelector(".notif");
  if (ancien) ancien.remove();
  const n = el("div", "notif", message);
  document.body.append(n);
  clearTimeout(minuterie);
  minuterie = setTimeout(() => n.remove(), 3200);
}

/* Les chiffres montent doucement jusqu'à leur valeur */
function animer(element, cible) {
  const debut = Number(element.textContent) || 0;
  if (reduit || debut === cible) { element.textContent = cible; return; }
  const duree = 600;
  const t0 = performance.now();
  function pas(t) {
    const p = Math.min((t - t0) / duree, 1);
    element.textContent = Math.round(debut + (cible - debut) * p);
    if (p < 1) requestAnimationFrame(pas);
  }
  requestAnimationFrame(pas);
}

/* ---------- Icônes ---------- */
const ICONE_USER = '<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
const ICONE_CALENDRIER = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
const ICONE_OEIL = '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

const SVG_PARTAGE = {
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.600 15L2 22l5.200-1.400A10 10 0 1 0 12 2Zm0 18.200c-1.500 0-3-.4-4.200-1.200l-.3-.2-3.100.8.8-3-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100-1.500-.7-2.500-1.300-3.500-3-.3-.5.300-.5.800-1.500.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.100-.7.300-.7.700-1 1.500-1 2.400.1 1 .5 1.900 1.100 2.700 1.200 1.600 2.700 2.900 4.500 3.600 1.700.6 2.300.7 3.200.5.700-.1 1.700-.7 1.900-1.400.2-.6.200-1.200.2-1.300-.1-.1-.3-.2-.5-.3Z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24"><path d="M13.500 22v-8.200h2.800l.5-3.300h-3.300V8.400c0-.9.400-1.700 1.800-1.700h1.600V3.800s-1.400-.3-2.800-.3c-2.800 0-4.500 1.700-4.500 4.700v2.300H7v3.300h2.600V22h3.900Z"/></svg>',
  copier: '<svg class="trait" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  natif: '<svg class="trait" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>'
};
const NOM_PARTAGE = { whatsapp: "WhatsApp", facebook: "Facebook", copier: "Copier le lien", natif: "Autres" };

function infosItem(icone, texte, classe) {
  const s = el("span", "infos__item" + (classe ? " " + classe : ""));
  s.innerHTML = icone;
  s.append(document.createTextNode(texte));
  return s;
}

/* ---------- Partage ---------- */
function partager(type, a) {
  const lien = urlArticle(a.id, true);
  switch (type) {
    case "whatsapp":
      window.open("https://wa.me/?text=" + encodeURIComponent(a.titre + " " + lien), "_blank", "noopener");
      break;
    case "facebook":
      window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(lien), "_blank", "noopener");
      break;
    case "natif":
      navigator.share({ title: a.titre, url: lien }).catch(() => {});
      break;
    case "copier":
      if (navigator.clipboard) {
        navigator.clipboard.writeText(lien).then(() => notif("Lien copié !"), () => window.prompt("Copie ce lien :", lien));
      } else {
        window.prompt("Copie ce lien :", lien);
      }
      break;
  }
}

function boutonPartage(type, a, avecTexte) {
  const b = el("button");
  b.type = "button";
  b.dataset.partage = type;
  b.innerHTML = SVG_PARTAGE[type] + (avecTexte ? " " + NOM_PARTAGE[type] : "");
  if (!avecTexte) {
    b.setAttribute("aria-label", "Partager : " + NOM_PARTAGE[type]);
    b.title = NOM_PARTAGE[type];
  }
  b.addEventListener("click", () => partager(type, a));
  return b;
}

/* Petits boutons ronds sur les cartes */
function creerActions(a) {
  const d = el("div", "actions");
  d.append(boutonPartage("whatsapp", a), boutonPartage("facebook", a), boutonPartage("copier", a));
  return d;
}

/* Rangée "Partager :" sur la page d'un article */
function creerPartage(a) {
  const d = el("div", "partage");
  d.append(el("span", "partage__titre", "Partager :"));
  d.append(boutonPartage("whatsapp", a, true), boutonPartage("facebook", a, true), boutonPartage("copier", a, true));
  if (navigator.share) d.append(boutonPartage("natif", a, true));
  return d;
}

/* ---------- Carte d'article (comme sur la maquette du client) ---------- */
function creerCarte(a, i, surSupprimer) {
  const url = urlArticle(a.id);
  const c = el("article", "carte");
  c.style.setProperty("--i", i);
  c.dataset.id = a.id;

  /* grande photo + étiquette de catégorie */
  const media = el("a", "carte__media");
  media.href = url;
  media.tabIndex = -1;
  media.setAttribute("aria-hidden", "true");
  const photo = couvertureDe(a);
  if (photo) {
    const img = el("img", "carte__photo");
    img.src = photo;
    img.alt = "";
    img.loading = "lazy";
    media.append(img);
  } else {
    media.append(el("span", "carte__vide", "♫"));
  }
  media.append(el("span", "badge", a.categorie));

  const corps = el("div", "carte__corps");

  const titre = el("h3", "carte__titre");
  const lienTitre = el("a", "", a.titre);
  lienTitre.href = url;
  titre.append(lienTitre);

  const infos = el("div", "infos");
  infos.append(
    infosItem(ICONE_USER, a.auteur, "infos__item--auteur"),
    infosItem(ICONE_CALENDRIER, dateCourte(a.publie)),
    infosItem(ICONE_OEIL, String(a.lectures))
  );

  const bas = el("div", "carte__bas");
  bas.append(creerActions(a));
  if (surSupprimer) {
    const b = el("button", "supprimer", "Supprimer");
    b.type = "button";
    b.addEventListener("click", () => surSupprimer(a.id));
    bas.append(b);
  }
  const suite = el("a", "carte__suite", "Lire la suite ›");
  suite.href = url;
  bas.append(suite);

  corps.append(titre, infos, el("p", "carte__extrait", extrait(a.contenu)), bas);
  c.append(media, corps);
  return c;
}

/* ---------- Compteur de lectures ---------- */
/* Une lecture par navigateur et par article. Renvoie true si la lecture a été comptée. */
function compterLecture(a) {
  if (lus.includes(a.id)) return false;
  lus.push(a.id);
  ecrire(CLE_LUS, lus);
  a.lectures = (a.lectures || 0) + 1;
  if (EN_LIGNE) {
    db.collection("articles").doc(a.id)
      .update({ lectures: firebase.firestore.FieldValue.increment(1) })
      .catch(() => {});
  } else {
    const liste = lireArticlesLocal();
    const cible = liste.find((x) => x.id === a.id);
    if (cible) { cible.lectures = a.lectures; ecrire(CLE_ARTICLES, liste); }
  }
  return true;
}

/* ---------- Arrivée par un lien partagé ---------- */
const viaPartage = new URLSearchParams(location.search).has("partage");
let adminLocal = false;
if (!EN_LIGNE) {
  try { adminLocal = sessionStorage.getItem("ubino_admin") === "1"; } catch {}
}
if (viaPartage && !adminLocal && REDIRIGER_VERS_CHAINE) {
  location.replace(LIEN_CHAINE);      // direction la chaîne
}
if (viaPartage) {
  /* les boutons de la chaîne se mettent à battre */
  document.body.classList.add("via-partage");
  setTimeout(() => notif("Bienvenue ! Rejoins notre chaîne pour ne rien rater"), 1200);
}

/* Tous les boutons "Rejoindre la chaîne" pointent vers LIEN_CHAINE */
document.querySelectorAll("[data-chaine]").forEach((a) => { a.href = LIEN_CHAINE; });

if (CONFIG_REMPLIE && typeof firebase === "undefined") {
  notif("Base de données injoignable : les articles en ligne ne peuvent pas s'afficher");
}

/* ---------- Newsletter du pied de page ---------- */
const formNewsletter = $("newsletter");
if (formNewsletter) {
  formNewsletter.addEventListener("submit", (e) => {
    e.preventDefault();
    const message = $("message");
    message.textContent = "Merci ! " + $("email").value + " est bien inscrit.";
    formNewsletter.reset();
    setTimeout(() => (message.textContent = ""), 4000);
  });
}

/* ---------- Menu burger ---------- */
const burgerBtn = $("burger");
const menuNav = $("menu");
const menuOverlay = $("menuFond");

function basculerMenu(ouvrir) {
  burgerBtn.classList.toggle("ouvert", ouvrir);
  menuNav.classList.toggle("ouvert", ouvrir);
  menuOverlay.classList.toggle("actif", ouvrir);
  burgerBtn.setAttribute("aria-expanded", ouvrir);
  document.body.style.overflow = ouvrir ? "hidden" : "";
}

burgerBtn.addEventListener("click", () => basculerMenu(!menuNav.classList.contains("ouvert")));
menuOverlay.addEventListener("click", () => basculerMenu(false));
menuNav.querySelectorAll("a").forEach((lien) => lien.addEventListener("click", () => basculerMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") basculerMenu(false); });
window.addEventListener("resize", () => { if (window.innerWidth > 768) basculerMenu(false); });


/* ===== PARTIE 2 : la LISTE des articles et l'espace administrateur ===== */

/* Ancien format de lien (articles.html#article-...) : on renvoie vers la vraie page de l'article */
const ancienLien = location.hash.match(/^#article-(.+)$/);
if (ancienLien) location.replace(urlArticle(ancienLien[1], viaPartage));

let articles = [];
let charge = false;               // true quand la liste d'articles est arrivée
let admin = false;                // true seulement après la connexion administrateur
if (!EN_LIGNE) admin = adminLocal;

const MAX_PHOTOS = 6;             // nombre maximum de photos par article
let photosData = [];              // photos choisies dans le formulaire (texte base64)

/* ---------- Photos de l'article ---------- */
/* Réduit une photo : largeur max + qualité, pour qu'elle tienne dans la base de données */
function reduirePhoto(source, largeurMax, qualite) {
  return new Promise((resolve, reject) => {
    function traiter(url) {
      const img = new Image();
      img.onerror = () => reject();
      img.onload = () => {
        const echelle = Math.min(1, largeurMax / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * echelle);
        canvas.height = Math.round(img.height * echelle);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";                       // fond blanc pour les PNG transparents
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", qualite));
      };
      img.src = url;
    }
    if (typeof source === "string") { traiter(source); return; }
    const lecteur = new FileReader();
    lecteur.onerror = () => reject();
    lecteur.onload = () => traiter(lecteur.result);
    lecteur.readAsDataURL(source);
  });
}

/* Petites vignettes des photos choisies, avec une croix pour retirer chacune */
function afficherApercu() {
  const zone = $("apercuPhotos");
  zone.replaceChildren();
  photosData.forEach((data, i) => {
    const item = el("div", "apercu-item");
    const img = el("img");
    img.src = data;
    img.alt = "Photo " + (i + 1);
    const retirer = el("button", "apercu-retirer", "×");
    retirer.type = "button";
    retirer.dataset.index = i;
    retirer.setAttribute("aria-label", "Retirer cette photo");
    item.append(img, retirer);
    if (i === 0) item.append(el("span", "apercu-couverture", "Couverture"));
    zone.append(item);
  });
  zone.hidden = photosData.length === 0;
}

function viderPhotos() {
  photosData = [];
  $("photo").value = "";
  afficherApercu();
}

$("photo").addEventListener("change", async () => {
  const fichiers = [...$("photo").files].filter((f) => f.type.startsWith("image/"));
  $("photo").value = "";                       // permet de rechoisir le même fichier plus tard
  if (fichiers.length === 0) { notif("Choisis des fichiers image (jpg, png, webp…)"); return; }

  const place = MAX_PHOTOS - photosData.length;
  if (place <= 0) { notif("Maximum " + MAX_PHOTOS + " photos par article"); return; }
  if (fichiers.length > place) notif("Maximum " + MAX_PHOTOS + " photos : seules les premières sont gardées");

  try {
    const nouvelles = await Promise.all(fichiers.slice(0, place).map((f) => reduirePhoto(f, 900, 0.7)));
    photosData.push(...nouvelles);
    afficherApercu();
  } catch {
    notif("Une photo n'a pas pu être lue");
  }
});

$("apercuPhotos").addEventListener("click", (e) => {
  const bouton = e.target.closest("button[data-index]");
  if (!bouton) return;
  photosData.splice(Number(bouton.dataset.index), 1);
  afficherApercu();
});

/* ---------- Chargement des articles ---------- */
function apresChargement() {
  charge = true;
  afficherListe();
  majStats();
}

function chargerArticles() {
  if (EN_LIGNE) {
    /* Liste en direct : un nouvel article apparaît chez tout le monde sans recharger la page */
    db.collection("articles").onSnapshot(
      (snap) => {
        articles = snap.docs.map((d) => {
          const data = d.data();
          return { ...data, id: d.id, lectures: data.lectures || 0 };
        });
        apresChargement();
      },
      () => {
        notif("Impossible de charger les articles. Vérifie ta connexion.");
        apresChargement();
      }
    );
  } else {
    articles = lireArticlesLocal();
    apresChargement();
  }
}

/* ---------- Affichage de la liste ---------- */
function afficherListe() {
  const liste = $("liste");
  liste.replaceChildren();
  const tries = [...articles].sort((a, b) => b.publie - a.publie);
  if (tries.length === 0) {
    liste.append(el("p", "vide", charge ? "Aucun article pour le moment." : "Chargement des articles…"));
  } else {
    tries.forEach((a, i) => liste.append(creerCarte(a, i, admin ? supprimer : null)));
  }
}

function majStats() {
  animer($("nbArticles"), articles.length);
  animer($("totalLectures"), articles.reduce((somme, a) => somme + a.lectures, 0));
}

/* ---------- Écrire un article (administrateur) ---------- */
function ouvrirFormulaire(ouvert) {
  $("redaction").hidden = !ouvert;
  $("btnRedaction").textContent = ouvert ? "Fermer le formulaire" : "Écrire un article";
  if (ouvert) {
    $("auteur").value = $("auteur").value || lire(CLE_AUTEUR, "");
    $("redaction").scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "start" });
    $("titre").focus({ preventScroll: true });
  }
}

$("btnRedaction").addEventListener("click", () => ouvrirFormulaire($("redaction").hidden));
$("btnAnnuler").addEventListener("click", () => { viderPhotos(); ouvrirFormulaire(false); });

$("formArticle").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!admin) return;     // seul l'administrateur peut publier
  const titre = $("titre").value.trim();
  const contenu = $("contenu").value.trim();
  const auteur = $("auteur").value.trim() || "Anonyme";
  if (!titre || !contenu) { notif("Le titre et le texte sont obligatoires"); return; }

  const boutonPublier = $("formArticle").querySelector('button[type="submit"]');
  boutonPublier.disabled = true;

  /* L'adresse de l'article vient de son titre : "Sortie du single" -> sortie-du-single */
  const existants = EN_LIGNE ? articles.map((a) => a.id) : lireArticlesLocal().map((a) => a.id);
  const slug = slugUnique(titre, existants);

  try {
    /* La 1re photo sert de couverture : on en garde une petite version dans l'article
       (la liste reste légère), les photos complètes sont stockées à part. */
    const couverture = photosData.length ? await reduirePhoto(photosData[0], 600, 0.6) : "";
    const article = {
      titre,
      auteur,
      categorie: $("categorie").value,
      contenu,
      publie: Date.now(),          // jour, heure et minutes de publication
      lectures: 0,
      couverture,
      nbPhotos: photosData.length
    };

    if (EN_LIGNE) {
      const lot = db.batch();
      lot.set(db.collection("articles").doc(slug), article);
      photosData.forEach((data, i) => {
        lot.set(db.collection("photos").doc(), { article: slug, ordre: i, data });
      });
      await lot.commit();
    } else {
      const liste = lireArticlesLocal();
      liste.push({ ...article, id: slug, photos: photosData.slice() });
      if (!ecrire(CLE_ARTICLES, liste)) throw new Error("memoire-pleine");
    }
  } catch (err) {
    boutonPublier.disabled = false;
    notif(EN_LIGNE
      ? "Publication impossible : vérifie ta connexion et ta session administrateur"
      : "Mémoire du navigateur pleine : choisis des photos plus légères ou supprime d'anciens articles");
    return;
  }
  boutonPublier.disabled = false;

  lus.push(slug);              // l'auteur ne fait pas monter son propre compteur
  ecrire(CLE_LUS, lus);
  ecrire(CLE_AUTEUR, auteur);
  try { sessionStorage.setItem("ubino_message", "Article publié ! Copie son lien ou partage-le."); } catch {}

  /* On ouvre la page de l'article qui vient d'être publié */
  location.href = urlArticle(slug);
});

async function supprimer(id) {
  if (!admin) return;     // seul l'administrateur peut supprimer
  if (!window.confirm("Supprimer cet article ?")) return;
  if (EN_LIGNE) {
    try {
      const lot = db.batch();
      const photos = await db.collection("photos").where("article", "==", id).get();
      photos.docs.forEach((d) => lot.delete(db.collection("photos").doc(d.id)));
      lot.delete(db.collection("articles").doc(id));
      await lot.commit();                     // la liste se met à jour toute seule
    } catch {
      notif("Suppression impossible : vérifie ta session administrateur");
    }
    return;
  }
  articles = articles.filter((a) => a.id !== id);
  ecrire(CLE_ARTICLES, articles);
  afficherListe();
  majStats();
}

/* ---------- Administrateur ---------- */
function majAdmin() {
  $("btnRedaction").hidden = !admin;
  if (!admin) ouvrirFormulaire(false);
  $("btnAdmin").textContent = admin ? "Se déconnecter" : "Espace administrateur";
  afficherListe();
}

/* Fenêtre de connexion (mode en ligne : e-mail + mot de passe Firebase) */
function ouvrirConnexion(ouvert) {
  $("connexion").hidden = !ouvert;
  $("connexionErreur").hidden = true;
  if (ouvert) $("adminEmail").focus();
  else $("formConnexion").reset();
}

$("connexionAnnuler").addEventListener("click", () => ouvrirConnexion(false));
$("connexion").addEventListener("click", (e) => { if (e.target === $("connexion")) ouvrirConnexion(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("connexion").hidden) ouvrirConnexion(false); });

$("formConnexion").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!EN_LIGNE) return;
  const bouton = $("formConnexion").querySelector('button[type="submit"]');
  bouton.disabled = true;
  try {
    await auth.signInWithEmailAndPassword($("adminEmail").value.trim(), $("adminMdp").value);
    ouvrirConnexion(false);
    notif("Connecté en tant qu'administrateur");
  } catch (err) {
    const reseau = err && err.code === "auth/network-request-failed";
    $("connexionErreur").textContent = reseau
      ? "Pas de connexion internet. Réessaie."
      : "E-mail ou mot de passe incorrect.";
    $("connexionErreur").hidden = false;
  }
  bouton.disabled = false;
});

$("btnAdmin").addEventListener("click", async () => {
  if (EN_LIGNE) {
    if (admin) {
      await auth.signOut();
      notif("Déconnecté");
    } else {
      ouvrirConnexion(true);
    }
    return;
  }

  /* Mode local : simple code */
  if (!admin) {
    const code = window.prompt("Code administrateur :");
    if (code === null) return;
    if (code !== CODE_ADMIN) { notif("Code incorrect"); return; }
    admin = true;
    try { sessionStorage.setItem("ubino_admin", "1"); } catch {}
    notif("Connecté en tant qu'administrateur");
  } else {
    admin = false;
    try { sessionStorage.removeItem("ubino_admin"); } catch {}
  }
  majAdmin();
});

/* Démarrage de la liste des articles */
function demarrerListe() {
  if (EN_LIGNE) {
    /* L'état de connexion vient de Firebase (la session est gardée d'une visite à l'autre) */
    auth.onAuthStateChanged((utilisateur) => {
      admin = !!utilisateur;
      majAdmin();
    });
  }
  majAdmin();
  chargerArticles();
}


/* ===== PARTIE 3 : la PAGE d'UN article ===== */

function lireSlug() {
  const param = new URLSearchParams(location.search).get("a");
  if (param) return param;
  const chemin = location.pathname.match(/\/post\/([^/]+)\/?$/);
  if (chemin) return decodeURIComponent(chemin[1]);
  const ancien = location.hash.match(/^#article-(.+)$/);
  if (ancien) return ancien[1];
  return "";
}

function messagePage(texte, avecRetour) {
  const m = $("aMessage");
  m.replaceChildren(document.createTextNode(texte));
  if (avecRetour) {
    const lien = el("a", "btn", "Voir tous les articles");
    lien.href = "articles.html";
    m.append(el("br"), el("br"), lien);
  }
  m.hidden = false;
  $("article").hidden = true;
}

/* ---------- Données ---------- */
async function chargerArticle(slug) {
  if (EN_LIGNE) {
    const d = await db.collection("articles").doc(slug).get();
    if (!d.exists) return null;
    const data = d.data();
    return { ...data, id: d.id, lectures: data.lectures || 0 };
  }
  return lireArticlesLocal().find((a) => a.id === slug) || null;
}

/* Photos complètes de l'article (stockées à part en ligne, dans l'article en mode local) */
async function chargerPhotos(a) {
  if (Array.isArray(a.photos)) return a.photos;          // mode local et anciens articles
  if (a.photo) return [a.photo];
  if (EN_LIGNE && a.nbPhotos) {
    const snap = await db.collection("photos").where("article", "==", a.id).get();
    return snap.docs
      .map((d) => d.data())
      .sort((x, y) => x.ordre - y.ordre)
      .map((d) => d.data);
  }
  return [];
}

async function chargerTous() {
  if (EN_LIGNE) {
    const snap = await db.collection("articles").get();
    return snap.docs.map((d) => {
      const data = d.data();
      return { ...data, id: d.id, lectures: data.lectures || 0 };
    });
  }
  return lireArticlesLocal();
}

/* ---------- Affichage ---------- */
function afficherInfos(a) {
  const infos = $("aInfos");
  infos.replaceChildren(
    infosItem(ICONE_USER, a.auteur, "infos__item--auteur"),
    infosItem(ICONE_CALENDRIER, dateTexte(a.publie)),
    infosItem(ICONE_OEIL, a.lectures + (a.lectures > 1 ? " lectures" : " lecture"))
  );
}

function afficherCouverture(src, titre) {
  const fig = $("aCouverture");
  if (!src) { fig.hidden = true; return; }
  fig.querySelector("img").src = src;
  fig.querySelector("img").alt = titre;
  fig.hidden = false;
}

function afficherArticle(a) {
  document.title = a.titre + " | UBINO Label";
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", extrait(a.contenu, 160));

  $("aCategorie").textContent = a.categorie;
  $("aTitre").textContent = a.titre;
  afficherInfos(a);
  afficherCouverture(couvertureDe(a), a.titre);

  const texte = $("aTexte");
  texte.replaceChildren();
  a.contenu.split(/\n+/).forEach((p) => { if (p.trim()) texte.append(el("p", "", p)); });

  $("aPartage").replaceChildren(creerPartage(a));
  $("aMessage").hidden = true;
  $("article").hidden = false;
}

function afficherPhotos(a, photos) {
  if (photos.length) afficherCouverture(photos[0], a.titre);
  const galerie = $("aGalerie");
  galerie.replaceChildren();
  photos.slice(1).forEach((src, i) => {
    const img = el("img");
    img.src = src;
    img.alt = a.titre + " (photo " + (i + 2) + ")";
    img.loading = "lazy";
    galerie.append(img);
  });
  galerie.hidden = photos.length < 2;
}

function afficherSimilaires(a, tous) {
  const autres = tous.filter((x) => x.id !== a.id).sort((x, y) => y.publie - x.publie);
  const memeCategorie = autres.filter((x) => x.categorie === a.categorie);
  const reste = autres.filter((x) => x.categorie !== a.categorie);
  const choisis = [...memeCategorie, ...reste].slice(0, 3);
  if (choisis.length === 0) return;
  const liste = $("listeSimilaires");
  liste.replaceChildren();
  choisis.forEach((x, i) => liste.append(creerCarte(x, i)));
  $("similaires").hidden = false;
}

/* Démarrage de la page d'un article */
async function demarrerArticle() {
  try {
    const message = sessionStorage.getItem("ubino_message");
    if (message) {
      sessionStorage.removeItem("ubino_message");
      setTimeout(() => notif(message), 400);
    }
  } catch {}

  const slug = lireSlug();
  if (!slug) { messagePage("Aucun article demandé.", true); return; }

  let a;
  try {
    a = await chargerArticle(slug);
  } catch {
    messagePage("Impossible de charger l'article. Vérifie ta connexion.", true);
    return;
  }
  if (!a) { messagePage("Cet article n'existe plus ou a été supprimé.", true); return; }

  afficherArticle(a);

  /* Une lecture par navigateur et par article */
  if (compterLecture(a)) afficherInfos(a);

  /* Photos complètes et articles similaires arrivent ensuite, sans bloquer le texte */
  chargerPhotos(a).then((photos) => afficherPhotos(a, photos)).catch(() => {});
  chargerTous().then((tous) => afficherSimilaires(a, tous)).catch(() => {});
}


/* ===== DÉPART : on choisit l'affichage d'après l'adresse ===== */
const SLUG_DEMANDE = lireSlug();
if (SLUG_DEMANDE) {
  $("vueListe").hidden = true;
  $("vueArticle").hidden = false;
  demarrerArticle();
} else {
  demarrerListe();
}