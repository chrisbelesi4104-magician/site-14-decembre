var $=function(i){return document.getElementById(i)};
/* Carte : blocs de bâtiments générés */
(function(){var g=$("blocks"),h="",s=7;function r(){s=(s*9301+49297)%233280;return s/233280}
for(var x=-300;x<1500;x+=62)for(var y=-200;y<700;y+=54){var w=34+r()*20,hh=30+r()*18;h+='<rect x="'+(x+r()*8)+'" y="'+(y+r()*8)+'" width="'+w+'" height="'+hh+'" rx="3" fill="'+(r()>.5?"#e3d3ba":"#dccbb0")+'"/>'}
g.innerHTML=h})();
/* Carte : zoom + déplacement */
var svg=$("svg"),M=$("map"),V0=[0,0,1200,420],V=V0.slice();
function ap(){svg.setAttribute("viewBox",V.join(" "))}
function zm(k,cx,cy){var w=Math.max(300,Math.min(2400,V[2]*k)),f=w/V[2];cx=cx==null?V[0]+V[2]/2:cx;cy=cy==null?V[1]+V[3]/2:cy;V=[cx-(cx-V[0])*f,cy-(cy-V[1])*f,w,V[3]*f];ap()}
function pt(e){var b=svg.getBoundingClientRect();return[V[0]+(e.clientX-b.left)/b.width*V[2],V[1]+(e.clientY-b.top)/b.height*V[3]]}
$("zi").onclick=function(){zm(.7)};$("zo").onclick=function(){zm(1.4)};$("zr").onclick=function(){V=V0.slice();ap()};
M.addEventListener("wheel",function(e){e.preventDefault();var p=pt(e);zm(e.deltaY<0?.85:1.18,p[0],p[1])},{passive:false});
var dr=null;M.addEventListener("pointerdown",function(e){if(e.target.closest(".zoom"))return;dr={x:e.clientX,y:e.clientY,v:V.slice()};M.setPointerCapture(e.pointerId)});
M.addEventListener("pointermove",function(e){if(!dr)return;var b=svg.getBoundingClientRect();V[0]=dr.v[0]-(e.clientX-dr.x)/b.width*V[2];V[1]=dr.v[1]-(e.clientY-dr.y)/b.height*V[3];ap()});
M.addEventListener("pointerup",function(){dr=null});
/* Badge ouvert / fermé (heure de Goma) */
(function(){var p=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Lubumbashi",weekday:"short",hour:"numeric",hour12:false}).formatToParts(new Date()),d,h;
p.forEach(function(x){if(x.type==="weekday")d=x.value;if(x.type==="hour")h=+x.value});
var o=["Mon","Tue","Wed","Thu","Fri"].indexOf(d)>-1&&h>=10&&h<18,b=$("bd");b.className="badge"+(o?"":" off");b.querySelector("em").textContent=o?"Ouvert maintenant":"Fermé"})();
/* Hero : onde sonore + raccourcis */
(function(){var w=$("wave"),h="";for(var i=0;i<36;i++){var env=Math.sin(i/35*Math.PI);h+='<span style="--h:'+(.25+env*(.45+Math.random()*.3)).toFixed(2)+';--d:'+(.7+Math.random()*.9).toFixed(2)+'s;--l:-'+(Math.random()*1.5).toFixed(2)+'s"></span>'}w.innerHTML=h})();
document.querySelectorAll(".chips button").forEach(function(b){b.onclick=function(){$("s").value=b.dataset.s;$("s").parentNode.classList.remove("bad");$("f").scrollIntoView({behavior:"smooth",block:"center"});setTimeout(function(){$("n").focus({preventScroll:true})},500)}});
/* Copier */
document.querySelectorAll(".cp").forEach(function(b){b.onclick=function(){var t=b.dataset.c;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(function(){}).then(function(){b.textContent="Copié ✓";setTimeout(function(){b.textContent="Copier"},1600)})}});
/* Formulaire */
var n=$("n"),e=$("e"),s=$("s"),m=$("m"),p=$("p");
m.oninput=function(){$("c").textContent=m.value.length};
function chk(el,ok){el.parentNode.classList.toggle("bad",!ok);return ok}
n.onblur=function(){chk(n,n.value.trim().length>1)};e.onblur=function(){chk(e,/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e.value))};
s.onchange=function(){chk(s,!!s.value)};m.onblur=function(){chk(m,m.value.trim().length>=10)};
p.onchange=function(){$("pe").style.display=p.checked?"none":"block"};
$("f").onsubmit=function(ev){ev.preventDefault();
 var a=[chk(n,n.value.trim().length>1),chk(e,/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e.value)),chk(s,!!s.value),chk(m,m.value.trim().length>=10)],pk=p.checked;
 $("pe").style.display=pk?"none":"block";
 if(a.indexOf(false)>-1||!pk){var f=document.querySelector(".bad input,.bad select,.bad textarea");if(f)f.focus();return}
 var b=$("b");b.disabled=true;$("bt").textContent="Envoi…";
 setTimeout(function(){$("okt").textContent="Merci "+n.value.trim().split(" ")[0]+", nous revenons vers toi sous 24h.";$("f").style.display="none";$("ok").style.display="block";b.disabled=false;$("bt").textContent="✈ Envoyer le message"},1000)};
$("again").onclick=function(){$("f").reset();$("c").textContent=0;$("ok").style.display="none";$("f").style.display="block"};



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

/* ===== APPARITION AU DÉFILEMENT (petite animation) ===== */
(function () {
  var cibles = document.querySelectorAll(".panel, .map, .dark h2, .dark p.s, .mb");
  if (!("IntersectionObserver" in window)) return;
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (x) {
      if (x.isIntersecting) { x.target.classList.add("visible"); obs.unobserve(x.target); }
    });
  }, { threshold: 0.12 });
  cibles.forEach(function (c) { c.classList.add("reveal"); obs.observe(c); });
})();