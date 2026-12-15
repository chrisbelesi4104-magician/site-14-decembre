/* Équipe : modifie ici (nom, rôle, BPM, mood)
   PHOTO : pour mettre une image, écris son chemin dans  i:"images/nom.jpg"
   (sinon les initiales sont affichées).
   Autre méthode : ouvre la page avec  apropos.html?edition  puis clique sur 📷 sur chaque membre. */
var team=[
 {n:"UBINO IWA Simon",r:"Fondateur",c:"#c2410c",b:"128 BPM",m:"« veni,vidi,vici »",i:"simon.jpeg"},
 {n:"Henriette Zombeya",r:"Directrice de la photographie",c:"#7c3aed",b:"140 BPM",m:"",i:"henriette.jpeg"},
 {n:"Zacharie G.",r:"Designer graphique",c:"#0f766e",b:"112 BPM",m:"",i:"zacharie.jpeg"},
 {n:"Abigael UBINO IWA",r:"Finance et Administration",c:"#1d4ed8",b:"96 BPM",m:"",i:"abigael.jpeg"},
 {n:"Koko Wakama",r:"Directeur artistique",c:"#be185d",b:"120 BPM",m:"",i:"koko.jpeg"},
 {n:"Myrna Slamine",r:"Musicienne du label",c:"#a16207",b:"104 BPM",m:"",i:"slamine.jpeg"},
 {n:"Elioreth ILUNGA",r:"Administration et relation public",c:"#a38d6e",b:"104 BPM",m:"",i:"elioreth2.jpeg"}
];

/* Mode édition : apropos.html?edition  (les visiteurs normaux ne voient pas les boutons 📷) */
var edition=new URLSearchParams(location.search).has("edition");

/* Réduit la photo choisie pour qu'elle tienne dans la mémoire du navigateur
   (largeur max 600 px : assez net pour bien voir le visage sur la grande photo) */
function reduirePhoto(fichier,rappel){
 var lecteur=new FileReader();
 lecteur.onload=function(){
  var img=new Image();
  img.onload=function(){
   var ech=Math.min(1,600/img.width),cv=document.createElement("canvas");
   cv.width=img.width*ech;cv.height=img.height*ech;
   cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
   rappel(cv.toDataURL("image/jpeg",0.85));
  };
  img.src=lecteur.result;
 };
 lecteur.readAsDataURL(fichier);
}

var tr=document.getElementById("track"),dt=document.getElementById("dots");
team.forEach(function(p,i){
 var ini=p.n.split(" ").map(function(w){return w[0]}).join("");
 var grad="linear-gradient(135deg,"+p.c+",#111)",cle="ubino-equipe-"+i;
 var d=document.createElement("article");d.className="m";
 d.innerHTML='<div class="av"></div><h4>'+p.n+'</h4><small>'+p.r+'</small><div class="eq"><i></i><i></i><i></i><i></i><i></i></div><div class="mood">'+p.m+'</div><div class="soc"><span>◎</span><span>in</span><span>♪ '+p.b+'</span></div>';

 /* photo ou initiales */
 var av=d.querySelector(".av");
 function afficher(src){
  /* "center 20%" : on cadre vers le haut de la photo pour bien garder le visage */
  if(src){av.style.background='url("'+src+'") center 20% / cover no-repeat';av.textContent="";av.classList.add("avec-photo")}
  else{av.style.background=grad;av.textContent=ini;av.classList.remove("avec-photo")}
 }
 var sauvee=null;
 try{sauvee=localStorage.getItem(cle)}catch(x){}
 afficher(sauvee||"");
 if(!sauvee&&p.i){var test=new Image();test.onload=function(){afficher(p.i)};test.src=p.i}

 /* boutons de choix de photo (seulement en mode édition) */
 if(edition){
  var outils=document.createElement("div");outils.className="outils-photo";
  var champ=document.createElement("input");champ.type="file";champ.accept="image/*";champ.hidden=true;
  var bPhoto=document.createElement("button");bPhoto.type="button";bPhoto.textContent="📷";bPhoto.title="Choisir une photo";
  var bRetirer=document.createElement("button");bRetirer.type="button";bRetirer.textContent="✕";bRetirer.title="Retirer la photo";
  bPhoto.onclick=function(ev){ev.stopPropagation();champ.click()};
  champ.onclick=function(ev){ev.stopPropagation()};
  bRetirer.onclick=function(ev){ev.stopPropagation();try{localStorage.removeItem(cle)}catch(x){}afficher(p.i||"")};
  champ.onchange=function(){
   if(!champ.files[0])return;
   reduirePhoto(champ.files[0],function(data){
    afficher(data);
    try{localStorage.setItem(cle,data)}catch(x){alert("Photo trop lourde pour la mémoire du navigateur. Choisis-en une plus petite.")}
   });
  };
  outils.appendChild(bPhoto);outils.appendChild(bRetirer);outils.appendChild(champ);d.appendChild(outils);
 }

 d.onclick=function(){go(i)};tr.appendChild(d);
 var b=document.createElement("button");b.setAttribute("aria-label","Membre "+(i+1));b.onclick=function(){go(i)};dt.appendChild(b);
});

if(edition){
 var infoEdition=document.createElement("div");infoEdition.className="badge-edition";
 infoEdition.textContent="Mode édition : clique sur 📷 pour choisir une photo";
 document.body.appendChild(infoEdition);
}

var cards=[].slice.call(tr.children),dots=[].slice.call(dt.children),cur=0,timer;
function go(i){i=(i+cards.length)%cards.length;var c=cards[i];tr.scrollTo({left:c.offsetLeft-(tr.clientWidth-c.offsetWidth)/2,behavior:"smooth"})}
function mark(){
 var mid=tr.scrollLeft+tr.clientWidth/2,best=0,bd=1e9;
 cards.forEach(function(c,i){var d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;best=i}});
 cur=best;cards.forEach(function(c,i){c.classList.toggle("act",i===best);dots[i].classList.toggle("on",i===best)});
}
tr.addEventListener("scroll",function(){requestAnimationFrame(mark)});
document.querySelector(".prev").onclick=function(){go(cur-1)};
document.querySelector(".next").onclick=function(){go(cur+1)};
function auto(){clearInterval(timer);if(edition)return;timer=setInterval(function(){go(cur+1)},3800)}
var car=document.querySelector(".car");
car.onmouseenter=function(){clearInterval(timer)};car.onmouseleave=auto;car.addEventListener("touchstart",function(){clearInterval(timer)},{passive:true});
window.addEventListener("load",function(){tr.scrollLeft=0;mark();auto()});
/* Apparition + compteurs */
var io=new IntersectionObserver(function(es){es.forEach(function(e){
 if(!e.isIntersecting)return;e.target.classList.add("in");io.unobserve(e.target);
 e.target.querySelectorAll("[data-n]").forEach(function(el){
  var n=+el.dataset.n,s=el.dataset.s,t0=performance.now();
  (function f(t){var k=Math.min((t-t0)/1400,1);el.textContent=Math.round(n*(1-Math.pow(1-k,3)))+s;if(k<1)requestAnimationFrame(f)})(t0);
 });
})},{threshold:.25});
document.querySelectorAll(".rv").forEach(function(e){io.observe(e)});
/* Vidéo : pause / lecture */
var v=document.getElementById("vid"),vb=document.getElementById("vbtn");
vb.onclick=function(){if(v.paused){v.play();vb.textContent="❚❚"}else{v.pause();vb.textContent="▶"}};
v.addEventListener("error",function(){v.style.display="none"},true);
v.querySelector("source").addEventListener("error",function(){v.style.display="none";vb.style.display="none"});

/* vitesse de la vidéo (corrigé : l'ancienne ligne getElementById sans "document." bloquait le reste du script) */
v.playbackRate = 0.4;



   const formulaire = document.getElementById("newsletter");
  const message = document.getElementById("message");

  formulaire.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    message.textContent = "Merci ! " + email + " est bien inscrit.";
    formulaire.reset();
    setTimeout(() => (message.textContent = ""), 4000);
  });

/* ===== MENU BURGER ===== */
const burgerBtn = document.getElementById("burger");
const menuNav = document.getElementById("menu");
const menuOverlay = document.getElementById("menuFond");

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
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") basculerMenu(false); });
window.addEventListener("resize", () => { if (window.innerWidth > 768) basculerMenu(false); });