/* Heures intermittence — code de l'appli */
/* Version logiciel (Tauri) ou web */
const T=window.__TAURI__||null;
const DESK=!!(T&&T.fs&&T.core);
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})

{
/* ---------- Barème (modifiable dans Réglages) ---------- */
const DEFAULT_PAR={
  version:"2026-12-06", date:"6 décembre 2026 (SMIC du 1er décembre)", manual:false,
  ajMin:31.96,   // allocation journalière minimale (annexes 8 et 10, convention du 15/11/2024)
  floor8:38, floor10:44,   // montant minimum d'AJ
  ajMax:181.18,  // 34,4 % de 1/365 du plafond annuel des contributions (4 PASS 2026) — confirmé
  pmss:4005,     // plafond mensuel de la Sécurité sociale 2026
  smicH:12.51, smicM:1897.35, // SMIC au 1er décembre 2026 (décret n° 2026-1082 du 25 novembre 2026)
  smicJ:62.55,   // SMIC journalier retenu pour la franchise salaires (hypothèse : base 35 h / 7 jours)
  retraite:0.0093, csg:0.062, csgReduit:0.038, crds:0.005, seuilCsg:62 // seuil d'exonération CSG/CRDS — confirmé
};
const PAR_LABELS={ajMin:"AJ minimale (€)",floor8:"AJ plancher annexe 8 (€)",floor10:"AJ plancher annexe 10 (€)",ajMax:"AJ plafond (€)",pmss:"Plafond mensuel Sécu (€)",smicH:"SMIC horaire (€)",smicM:"SMIC mensuel (€)",smicJ:"SMIC journalier retenu (€)",retraite:"Retenue retraite (taux)",csg:"CSG (taux)",crds:"CRDS (taux)",csgReduit:"CSG taux réduit",seuilCsg:"Seuil d'exonération CSG/CRDS (€/jour)"};

const KEY="intermittence-v1";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const eur=n=>isFinite(n)?n.toLocaleString("fr-FR",{style:"currency",currency:"EUR",maximumFractionDigits:n>=1000?0:2}):"—";
const eur0=n=>isFinite(n)?n.toLocaleString("fr-FR",{style:"currency",currency:"EUR",maximumFractionDigits:0}):"—";
const hh=n=>(Math.round(n*10)/10).toLocaleString("fr-FR")+" h";
const D=s=>{const[y,m,d]=s.split("-").map(Number);return Date.UTC(y,m-1,d)};
const S=t=>new Date(t).toISOString().slice(0,10);
const DAY=864e5;
const now=new Date();const TODAY=S(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
const addD=(s,n)=>S(D(s)+n*DAY);
const MOIS_L=["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const MOIS=["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
const fmtD=s=>{const d=new Date(D(s));return d.getUTCDate()+" "+MOIS[d.getUTCMonth()]+" "+d.getUTCFullYear()};
const uid=()=>Math.random().toString(36).slice(2,10);

/* ---------- Données ---------- */
function sample(){
  const it=(o,ann,met,cach,serv,hq,sal,emp,inc)=>({id:uid(),date:addD(TODAY,o),type:"travail",annexe:ann,metier:met,cach,serv,hq,hps:4,total:null,sal,emp,inc:!!inc});
  const A="Artiste dramatique (comédien·ne)",R="Régisseur lumière";
  return {sample:true,memo:"",profile:{da:addD(TODAY,120),indem:true,ajMode:"jour",aj:62.4,annexe:"auto",hps:4,age50:false,metier:A,annexeDef:"10"},par:{...DEFAULT_PAR},
  items:[it(-230,"10",A,4,0,0,640,"Cie La Traverse"),it(-200,"10",A,6,0,0,960,"Festival d'été"),it(-170,"8",R,0,0,35,620,"Théâtre municipal"),
  it(-150,"10",A,5,0,0,800,"Cie La Traverse"),it(-120,"10",A,3,0,0,450,"Concert privé"),{id:uid(),date:addD(TODAY,-95),type:"formation",annexe:"10",qty:40,sal:0,emp:"Stage AFDAS",inc:false,hps:4},
  it(-70,"10",A,6,0,0,1020,"Tournée Ouest"),it(-40,"10",A,4,0,0,640,"Cie La Traverse"),it(-12,"10",A,3,0,0,480,"Scène nationale",true),
  it(20,"10",A,5,0,0,800,"Reprise — Cie La Traverse"),it(48,"10",A,4,0,0,600,"Festival d'hiver",true),it(75,"8",R,0,0,24,420,"Régie salle des fêtes")]};
}

let st;
try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){st=null}
if(!st||!Array.isArray(st.items))st=sample();
st.par={...DEFAULT_PAR,...(st.par||{})};
if(!st.par.manual&&(st.par.version||"")<DEFAULT_PAR.version)st.par={...DEFAULT_PAR};
if(st.profile&&st.profile.indem===undefined&&+st.profile.aj>0){st.profile.indem=true;st.profile.ajMode="jour"}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};

/* ---------- Règles ---------- */
const P=()=>st.par;
function hoursOf(it){const q=+it.qty||0;switch(it.type){case"travail":return it.total!=null?+it.total||0:(+it.cach||0)*12+(+it.serv||0)*(+it.hps||+st.profile.hps||0)+(+it.hq||0);case"cachet":return q*12;case"service":return q*(+it.hps||+st.profile.hps||0);case"assim":case"at":case"suspension":return q*5;case"neutre":case"horsSpec":return 0;default:return q}}
const worked=it=>["cachet","heures","service","travail"].includes(it.type);
const status=it=>it.inc?"inc":(it.date>TODAY?"prev":"ok");
/* Période : 365 jours avant la date anniversaire ; sans elle (pas encore indemnisé·e), 365 jours avant la dernière saisie (ou aujourd'hui).
   Périodes neutralisées (maladie entre deux contrats, congé paternité) : la période est allongée d'autant. */
function period(){let end=st.profile.da;const noDa=!end;
  if(noDa){end=TODAY;for(const i of st.items)if(worked(i)&&!i.inc&&i.date>end)end=i.date}
  let start=addD(end,-365);
  const neu=st.items.filter(i=>i.type==="neutre"&&i.date>addD(end,-730)&&i.date<=end).reduce((a,i)=>a+(+i.qty||0),0);
  if(neu>0)start=addD(start,-Math.min(neu,365));
  return{start,end,noDa,neu}}
const inP=(it,p)=>(it.date>p.start&&it.date<=p.end)||(it.src==="mois"&&it.date.slice(0,7)===p.end.slice(0,7)&&it.date>p.end);
/* Saisie mensuelle d'un mois coupé par la période : part au prorata des jours du mois situés dans la période. */
function partOf(it,p){if(it.src!=="mois")return 1;const m=it.date.slice(0,7),nd=+it.date.slice(8,10);
  if(m===p.end.slice(0,7)&&it.date>p.end)return(+p.end.slice(8,10))/nd;
  if(m===p.start.slice(0,7)&&it.date>p.start)return(nd-(+p.start.slice(8,10)))/nd;return 1}

/* Compte les heures de la période, avec les plafonds (formation ≤ 2/3 de 507, enseignement ≤ 70/120 h, 28 cachets/mois). */
function compute(withInc,withPrev=true){
  const p=period();const order={ok:0,prev:1,inc:2};
  const items=st.items.filter(i=>inP(i,p)&&(withPrev||i.date<=TODAY)).sort((a,b)=>order[status(a)]-order[status(b)]||a.date.localeCompare(b.date));
  let form=0,ens=0;const cach={},h8m={},emp8={};const capE=st.profile.age50?120:70;
  for(const i of items)if(worked(i)&&i.annexe==="8"){const m=i.date.slice(0,7);(emp8[m]=emp8[m]||new Set()).add(i.src==="mois"?"l"+(i.ligne||0)+(i.emp||""):(i.emp||"").trim().toLowerCase()||i.id)}
  const tot={ok:0,prev:0,inc:0,incFut:0},nat={cachet:0,cachetH:0,heures:0,service:0,serviceH:0,assim:0,formation:0,enseignement:0},ann={"8":0,"10":0};
  let SR={sure:0,all:0},NHT={sure:0,all:0},WH={sure:0,all:0},RAW={sure:0,all:0},NHTM={sure:0,all:0},adj={sure:0,all:0},AN={sure:{"8":0,"10":0},all:{"8":0,"10":0}};const warns=new Set();
  for(const i of items){
    const part=partOf(i,p);let h=hoursOf(i)*part;const s=status(i);
    if(i.type==="formation"){h=Math.max(0,Math.min(h,338-form-ens));form+=h;if(h<hoursOf(i))warns.add("Formation et enseignement : 338 h au maximum à eux deux.")}
    if(i.type==="enseignement"){h=Math.max(0,Math.min(h,capE-ens,338-form-ens));ens+=h;if(h<hoursOf(i))warns.add(`Enseignement : plafonné à ${capE} h, et 338 h au maximum avec la formation.`)}
    const cap28=Math.round(28*part*10)/10;
    if(i.type==="travail"&&+i.cach){const m=i.date.slice(0,7);const nc=+i.cach*part;const used=cach[m]||0;const ok=Math.max(0,Math.min(nc,cap28-used));cach[m]=used+ok;if(ok<nc-1e-9){warns.add("Annexe 10 : 28 cachets maximum par mois sont retenus (proratisé si le mois est coupé).");h=Math.max(0,h-(nc-ok)*12)}}
    if(i.type==="cachet"){const m=i.date.slice(0,7);const nc=+i.qty*part;const used=cach[m]||0;const ok=Math.max(0,Math.min(nc,cap28-used));cach[m]=used+ok;if(ok<nc-1e-9)warns.add("Annexe 10 : 28 cachets maximum par mois sont retenus (proratisé si le mois est coupé).");h=ok*12}
    if(worked(i)&&i.annexe==="8"&&h>0){const m=i.date.slice(0,7);const cap8=(emp8[m]&&emp8[m].size>1?250:208)*part;const used=h8m[m]||0;const ok=Math.max(0,Math.min(h,cap8-used));h8m[m]=used+ok;if(ok<h-1e-9){warns.add("Annexe 8 : 208 h par mois au plus (250 h avec plusieurs employeurs).");h=ok}}
    tot[s]+=h;if(s==="inc"&&i.date>TODAY)tot.incFut+=h;
    const sure=s!=="inc";
    if(worked(i)&&h>0){
      const sal=(+i.sal||0)*part;
      if(sure){SR.sure+=sal;NHT.sure+=h;NHTM.sure+=h;WH.sure+=h/(i.annexe==="8"?8:10);AN.sure[i.annexe]+=h}
      SR.all+=sal;NHT.all+=h;NHTM.all+=h;WH.all+=h/(i.annexe==="8"?8:10);AN.all[i.annexe]+=h;
    }
    if(i.type==="assim"&&h>0){if(sure)NHTM.sure+=h;NHTM.all+=h}
    if((worked(i)||i.type==="horsSpec")&&+i.sal>0){const v=(+i.sal||0)*part;if(sure)RAW.sure+=v;RAW.all+=v}
    if((i.type==="assim"||i.type==="at"||i.type==="suspension")&&h>0){if(sure){NHT.sure+=h;if(i.type==="assim")adj.sure+=+i.qty||0}NHT.all+=h;if(i.type==="assim")adj.all+=+i.qty||0}
    if(withInc||sure){ if(i.type==="travail"){const ch=(+i.cach||0)*12,sh=(+i.serv||0)*(+i.hps||+st.profile.hps||0);nat.cachet+=+i.cach||0;nat.cachetH+=Math.min(ch,h);nat.service+=+i.serv||0;nat.serviceH+=Math.min(sh,Math.max(0,h-ch));nat.heures+=Math.max(0,h-ch-sh)}else if(i.type==="cachet"){nat.cachet+=+i.qty;nat.cachetH+=h}else if(i.type==="service"){nat.service+=+i.qty;nat.serviceH+=h}else if(i.type==="suspension"||i.type==="at")nat.assim+=h;else if(i.type in nat)nat[i.type]+=h; if(worked(i))ann[i.annexe]+=h }
  }
  /* congé maternité, adoption, ALD hors contrat : salaire annuel de référence = SR / (365 − jours) × 365 */
  for(const k of ["sure","all"])if(adj[k]>0&&adj[k]<365)SR[k]=SR[k]/(365-adj[k])*365;
  return {p,tot,nat,ann,SR,NHT,WH,RAW,NHTM,AN,warns:[...warns],items};
}
function pickAnn(an){const f=st.profile.annexe;if(f==="8"||f==="10")return f;return an["8"]>an["10"]?"8":"10"}
function ajOf(SR,NHT,a){const p=P();const m=p.ajMin;let A,B,C,fl;
  if(a==="8"){A=m*(0.42*Math.min(SR,14400)+0.05*Math.max(SR-14400,0))/5000;B=m*(0.26*Math.min(NHT,720)+0.08*Math.max(NHT-720,0))/507;C=m*0.40;fl=p.floor8}
  else{A=m*(0.36*Math.min(SR,13700)+0.05*Math.max(SR-13700,0))/5000;B=m*(0.26*Math.min(NHT,690)+0.08*Math.max(NHT-690,0))/507;C=m*0.70;fl=p.floor10}
  return Math.min(Math.max(A+B+C,fl),p.ajMax)}
const sjmOf=(SR,NHT,a)=>NHT>0?SR/(NHT/(a==="8"?8:10)):0;
const SJM_MAX=1500; /* garde-fou seulement contre une saisie aberrante (l'annexe ne prévoit pas de borne) */
function netOf(aj,sjm){const p=P(),mode=st.profile.csgMode||"normal";const ret=Math.min(p.retraite*Math.min(Math.max(sjm||0,0),SJM_MAX),Math.max(0,aj-p.ajMin));const a1=aj-ret;
  if(mode==="exo"||a1<=p.seuilCsg)return a1;const t=(mode==="reduit"?p.csgReduit:p.csg)+p.crds;return Math.max(p.seuilCsg,a1-a1*0.9825*t)}
/* brut à partir du net reçu (inverse approché) */
function brutFromNet(n,sjm){let lo=n,hi=n*1.25+5;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(netOf(m,sjm)<n)lo=m;else hi=m}return Math.round(hi*100)/100}
/* jours = jours travaillés (heures de travail ÷ 8 ou ÷ 10, hors heures assimilées) */
/* Franchise salaires (guide France Travail p. 14-15) :
   (salaires bruts non plafonnés de la période, tous régimes ÷ SMIC mensuel) × (SJM ÷ (3 × SMIC journalier)) − 27, arrondi à l'entier inférieur.
   SJM = salaire de référence ÷ (NHTM ÷ 8 ou ÷ 10), NHTM = heures de travail plafonnées + heures assimilées maternité, adoption, ALD.
   Répartie sur les 8 premiers mois (droit de 12 mois) : franchise ÷ 8, arrondi à l'entier supérieur, dans la limite du total. */
function franchises(SR,NHT,a,jours,raw,nhtm){const p=P();const div=a==="8"?8:10;const jt=jours!=null?jours:NHT/div;
  const cp=Math.min(30,Math.floor(jt*2.5/24));
  const base=nhtm>0?nhtm:NHT;const sjm=base>0?SR/(base/div):0;const sal=raw!=null?raw:SR;
  const fs=Math.max(0,Math.floor((sal/p.smicM)*(sjm/(3*p.smicJ))-27));
  return{attente:ajCur()?0:7,cp,cpMois:cp<=24?2:3,fs,fsMois:Math.ceil(fs/8)}}

/* ---------- Rendu : Résumé ---------- */
function renderResume(){
  const wi=$("withInc").checked,sp=$("showPrev").checked;const c=compute(wi,sp);const {tot,p}=c;const prevAll=sp?tot.prev:compute(wi,true).tot.prev;
  const sure=tot.ok+tot.prev,all=sure+tot.inc;
  const prevS=tot.prev,incS=wi?tot.inc:0,shown=tot.ok+prevS+incS;
  $("kSureL").textContent=sp?"sûres (faites + prévues)":"sûres (faites)";$("kAllL").textContent=sp?"si les incertaines se confirment":"faites, incertaines comprises";
  const C=2*Math.PI*84,f=h=>Math.min(h,507)/507*C;
  const a=f(tot.ok),b=Math.max(0,f(tot.ok+prevS)-a),cc=Math.max(0,f(shown)-a-b);
  $("sOk").setAttribute("stroke-dasharray",`${a} ${C}`);
  $("sPrev").setAttribute("stroke-dasharray",`0 ${a} ${b} ${C}`);
  $("sInc").setAttribute("stroke-dasharray",`0 ${a+b} ${cc} ${C}`);
  $("lgPrev").hidden=!sp;
  $("bigH").textContent=hh(shown);$("bigSub").textContent=sp||incS?`dont ${hh(tot.ok)} déjà faites`:"faites à ce jour";
  const left=Math.max(0,507-shown);const days=Math.max(0,Math.round((D(p.end)-D(TODAY))/DAY));
  $("kSure").textContent=hh(sure);$("kAll").textContent=hh(all);
  $("kLeft").textContent=left?hh(left):"Atteint";$("kLeftL").textContent=left?(sp?"encore à trouver":"à trouver (hors prévues)"):"les 507 h sont là";
  $("kDays").textContent=p.noDa?"—":days+"\u00a0j";$("kDaysL").textContent=p.noDa?"pas de date anniversaire":"jusqu'au "+fmtD(p.end);
  let hl;
  if(!left)hl=incS&&shown-incS<507?`507 h atteintes avec les incertaines · sans elles : ${hh(507-(shown-incS))} manquantes`:"507 h atteintes";
  else if(p.noDa){const nc=Math.ceil(left/12);hl=`${hh(left)} à trouver · ≈ ${nc} cachet${nc>1?"s":""} · période : 12 mois avant le ${fmtD(p.end)}`}
  else{const mo=Math.max(1,days/30.4),nc=Math.ceil(left/12);hl=days>0?`${hh(left)} à trouver en ${days} jours · ≈ ${hh(left/mo)} par mois · ≈ ${nc} cachet${nc>1?"s":""}`:`Période terminée · ${hh(left)} manquantes · voir Informations & ressources`;
    if(!sp&&prevAll>0&&days>0)hl+=` · prévues : ${hh(prevAll)}`}
  $("headline").textContent=hl;
  /* Allocation estimée */
  const k=wi?"all":"sure";const SR=c.SR[k],NHT=c.NHT[k];const an=pickAnn(c.AN[k]);
  let h="";const curA=ajCur();
  const tbl=(aj,nj)=>`<table style="margin:6px 0 4px"><thead><tr><th></th><th class="n">Brut</th><th class="n">Net, sur le compte</th></tr></thead><tbody><tr><td>Par jour</td><td class="n">${eur(aj)}</td><td class="n">≈ ${eur(nj)}</td></tr><tr><td>Mois complet sans travail (30 jours)</td><td class="n">${eur0(aj*30)}</td><td class="n">≈ ${eur0(nj*30)}</td></tr></tbody></table>`;
  $("ajTitle").textContent=curA?"Allocation":"Prochaine allocation (estimation)";
  if(curA)h+=`<h3 style="margin-top:8px;font-size:16px">Allocation actuelle <span class="tag${st.profile.ajValid?"":" inc"}" style="font-family:Inter,sans-serif;font-weight:600">${st.profile.ajValid?"taux vérifié":"taux non vérifié"}</span></h3>${tbl(curA,netOfCur(curA))}<h3 style="margin-top:16px;font-size:16px">${p.noDa?"Droit suivant (estimation)":`Prochain droit, au ${fmtD(p.end)} (estimation)`}</h3>`;
  if(shown<507)h+=`<p class="note" style="margin:4px 0">Hypothèse : 507 h atteintes</p>`;
  if(NHT>0){const aj=ajOf(SR,NHT,an),sj=sjmOf(SR,NHT,an),fr=franchises(SR,NHT,an,c.WH[k],c.RAW[k],c.NHTM[k]);
    h+=tbl(aj,netOf(aj,sj))+`<p class="note" style="margin:2px 0">Annexe ${an==="8"?"8 — technique":"10 — artiste"}</p>
    <details class="more"><summary>Plus d'informations</summary><p class="note">Base : ${eur(SR)} · ${hh(NHT)}${wi?" · incertaines comprises":" · sans incertaines"}${sp?"":" · sans prévues"}</p>
    <p class="note">Retenue retraite complémentaire : ${eur(Math.min(P().retraite*Math.min(sj,SJM_MAX),Math.max(0,aj-P().ajMin)))} par jour (0,93 % du salaire journalier moyen, ${eur(Math.min(sj,SJM_MAX))}).</p>
    <p class="note">Net = brut − retraite complémentaire − CSG et CRDS (${{normal:"taux normal",reduit:"taux réduit",exo:"exonéré"}[st.profile.csgMode||"normal"]}, réglable dans Réglages ; aucune CSG/CRDS sous ${eur(P().seuilCsg)} par jour).</p>
    <p class="note">Ouverture : délai d'attente ${fr.attente} j${fr.attente?"":" (déjà appliqué dans les 12 mois : droit en cours)"} · franchise CP ≈ ${fr.cp.toLocaleString("fr-FR")} j (${fr.cpMois} j/mois) · franchise salaires ≈ ${fr.fs} j${fr.fs?` (≈ ${fr.fsMois} j/mois, 8 mois)`:""}</p></details>`;
    if(!wi&&c.NHT.all>c.NHT.sure){const aj2=ajOf(c.SR.all,c.NHT.all,pickAnn(c.AN.all));h+=`<p class="note">Avec incertaines : ${eur(aj2)} brut / jour</p>`}
  }else h+=`<p class="note">Aucun contrat avec salaire</p>`;
  $("ajBox").innerHTML=h;
  /* Nature */
  const n=c.nat;const rows=[["Cachets",n.cachet?`${n.cachet} → ${hh(n.cachetH)}`:""],["Heures",n.heures?hh(n.heures):""],["Services",n.service?`${n.service} → ${hh(n.serviceH)}`:""],["Maternité, AT, arrêts…",n.assim?hh(n.assim):""],["Formation",n.formation?hh(n.formation):""],["Enseignement",n.enseignement?hh(n.enseignement):""],["dont annexe 10 — artiste",c.ann["10"]?hh(c.ann["10"]):""],["dont annexe 8 — technique",c.ann["8"]?hh(c.ann["8"]):""]].filter(r=>r[1]);
  $("natBox").innerHTML=(rows.length?`<table><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td class="n">${r[1]}</td></tr>`).join("")}</tbody></table>`:`<p class="note">—</p>`)+(c.warns.length?`<details class="more"><summary>Plus d'informations</summary>${c.warns.map(w=>`<p class="note">${esc(w)}</p>`).join("")}</details>`:"");
  /* Barres mensuelles */
  $("perLabel").textContent=`Période du ${fmtD(addD(p.start,1))} au ${fmtD(p.end)}`+(p.neu?` (allongée de ${p.neu} jours neutralisés)`:"")+(p.noDa?" · sans date anniversaire : 12 mois avant la dernière saisie":"");
  const months=[];let d=new Date(D(addD(p.start,1)));d.setUTCDate(1);
  for(let k2=0;k2<13;k2++){const key=d.toISOString().slice(0,7);if(key>p.end.slice(0,7))break;months.push(key);d.setUTCMonth(d.getUTCMonth()+1)}
  const by={};for(const i of c.items){const m=i.date.slice(0,7);by[m]=by[m]||{ok:0,prev:0,inc:0};by[m][status(i)]+=hoursOf(i)}
  const max=Math.max(60,...months.map(m=>{const v=by[m]||{};return(v.ok||0)+(v.prev||0)+(v.inc||0)}));
  $("yearBars").innerHTML=months.map(m=>{const v=by[m]||{ok:0,prev:0,inc:0};const t=v.ok+v.prev+(wi?v.inc:0);const[y,mm]=m.split("-");
    return`<div class="bar"><span>${MOIS[+mm-1]} ${y.slice(2)}</span><span class="t"><i class="ok" style="width:${v.ok/max*100}%"></i><i class="prev" style="width:${v.prev/max*100}%"></i><i class="inc" style="width:${(wi?v.inc:0)/max*100}%"></i></span><span>${hh(t)}</span></div>`}).join("");
}

/* ---------- Rendu : Contrats ---------- */
const nfr=n=>(Math.round(n*100)/100).toLocaleString("fr-FR");
const pl=(n,w)=>`${nfr(n)} ${w}${n>1?"s":""}`;
const desc=i=>{const q=+i.qty||0,hps=+i.hps||+st.profile.hps||4,P2=[];
  const add=(c,sv,h)=>{if(c)P2.push(`${pl(c,"cachet")} (${hh(c*12)})`);if(sv)P2.push(`${pl(sv,"service")} (${hh(sv*hps)})`);if(h)P2.push(`${hh(h)} de travail`)};
  switch(i.type){case"travail":add(+i.cach||0,+i.serv||0,+i.hq||0);break;case"cachet":add(q,0,0);break;case"service":add(0,q,0);break;case"heures":add(0,0,q);break;
    case"assim":case"at":case"suspension":P2.push(`${pl(q,"jour")} (${hh(q*5)}, 5 h par jour)`);break;case"neutre":P2.push(`${pl(q,"jour")} : période allongée d'autant, sans heures`);break;case"horsSpec":P2.push("salaire hors spectacle (franchise salaires seulement)");break;case"formation":P2.push(`${hh(q)} de formation`);break;case"enseignement":P2.push(`${hh(q)} d'enseignement`);break}
  return P2.join(" + ")||"—"};
const TYPE_L={cachet:"cachet(s)",heures:"h",service:"service(s)",assim:"jour(s) assimilé(s)",at:"jour(s) d'accident du travail",neutre:"jour(s) neutralisé(s)",horsSpec:"salaire hors spectacle",suspension:"jour(s) d'arrêt",formation:"h de formation",enseignement:"h d'enseignement"};
function renderList(){
  const f=$("filter").value;const p=period();
  let it=[...st.items];
  if(f==="inc")it=it.filter(i=>i.inc);if(f==="prev")it=it.filter(i=>i.date>TODAY);if(f==="win")it=it.filter(i=>inP(i,p));
  const ents=[],groups={};
  for(const i of it){if(i.src!=="mois"){ents.push({one:i,date:i.date});continue}
    const k=i.date.slice(0,7)+"|"+(i.ligne!=null?i.ligne:i.annexe+(i.inc?"i":""));if(!groups[k]){groups[k]={key:k,items:[],date:i.date};ents.push(groups[k])}groups[k].items.push(i)}
  ents.sort((a,b)=>b.date.localeCompare(a.date));
  $("list").innerHTML=ents.length?ents.map(e=>{
    let v,title,id,inc,sal,ann;
    if(e.one){v=e.one;title=esc(v.emp)||"Sans nom";id=`data-id="${esc(v.id)}"`;inc=!!v.inc;sal=+v.sal||0;ann=v.annexe}
    else{const g=e.items,sum=t=>g.filter(x=>x.type===t).reduce((a,x)=>a+(+x.qty||0),0);v=g.length===1&&g[0].type==="travail"?g[0]:{type:"travail",cach:sum("cachet")+g.filter(x=>x.type==="travail").reduce((a,x)=>a+(+x.cach||0),0),serv:sum("service"),hq:sum("heures"),hps:g[0].hps,total:null,date:e.date};
      title=`${MOIS_L[+e.date.slice(5,7)-1]} ${e.date.slice(0,4)} · saisie du mois`;id=`data-g="${esc(e.key)}"`;inc=g.some(x=>x.inc);sal=g.reduce((a,x)=>a+(+x.sal||0),0);ann=g[0].annexe}
    const fut=e.date>TODAY;
    return`<li class="it ${inc?"isinc":""} ${fut&&!inc?"isprev":""}" data-ids="${esc((e.one?[e.one]:e.items).map(x=>x.id).join(" "))}">
    <div><h3>${title}</h3><div class="meta">${e.one?fmtD(v.date)+" · ":""}${e.one&&e.one.metier?esc(e.one.metier)+" · ":""}${!e.one&&e.items[0].metier?esc(e.items[0].metier)+" · ":""}${ann==="8"?"Annexe 8 — technique":"Annexe 10 — artiste"}${sal&&st.are!==false?` · ${eur(sal)}`:""}</div>
    <div style="margin-top:4px">${esc(desc(v))}</div>
    <div style="margin-top:2px"><b>Total : ${hh(hoursOf(v))}</b>${v.total!=null?` <span class="note">(saisi à la main)</span>`:""}</div>
    <div class="row" style="margin-top:4px">${fut?`<span class="tag">à venir</span>`:""}${inc?`<span class="tag inc">incertain</span>`:""}</div></div>
    <div class="acts"><button type="button" class="inc" data-act="inc" ${id} aria-pressed="${inc}">${inc?"Incertain":"Marquer incertain"}</button><button type="button" data-act="ed" ${id}>Modifier</button><button type="button" data-act="del" ${id}>Supprimer</button></div></li>`}).join(""):`<li class="note">Aucune saisie</li>`;
}

let editing=null;
let totManual=false;
const autoTot=()=>(+$("fCach").value||0)*12+(+$("fServ").value||0)*(+$("fHps").value||+st.profile.hps||4)+(+$("fHeu").value||0);
function setQtyLabel(){const t=$("fType").value,w=t==="travail";
  document.querySelectorAll("#addForm .wk").forEach(e=>e.hidden=!w);$("qtyWrap").hidden=w||$("fType").value==="horsSpec";
  $("qLabel").textContent={at:"Nombre de jours",neutre:"Nombre de jours",assim:"Nombre de jours",suspension:"Nombre de jours",formation:"Heures de formation",enseignement:"Heures d'enseignement"}[t]||"Quantité";
  $("fHint").innerHTML=w?HINT_TOT:({horsSpec:"Pas d'heures pour les 507 h. Salaire brut pris en compte seulement pour la franchise salaires (toutes rémunérations, tous régimes)",at:"Compté 5 h par jour",neutre:"Aucune heure : la période de 12 mois est allongée de ces jours",assim:"Compté 5 h par jour, salaire de référence ajusté",suspension:"Compté 5 h par jour",formation:"Jusqu'à 338 h",enseignement:"Jusqu'à 70 h (120 h à 50 ans et plus)"}[t]||"")}
["fCach","fServ","fHps","fHeu"].forEach(id=>$(id).addEventListener("input",()=>{$("fTot").value=hh(autoTot())}));

function resetForm(){editing=null;totManual=false;$("addForm").reset();$("fMet").closest(".pick")._last="";$("fTot").value="";$("fAnn").value=st.profile.annexeDef||"10";$("fHps").value=st.profile.hps||4;$("fDate").value=TODAY;$("fInc").checked=false;$("fSubmit").textContent="Ajouter";$("formTitle").textContent="Saisie";$("fCancel").hidden=true;$("fSalMode").value=st.lastSalMode||"brut";$("fPreset").value="";$("fPresetDel").hidden=true;setQtyLabel();salUI();applyMode()}

/* ---------- Rendu : Chaque mois ---------- */
function renderMois(){
  const wi=$("withInc").checked,sp=$("showPrev").checked;const c=compute(wi,sp);const p=c.p;const k=wi?"all":"sure";
  const reached=(c.tot.ok+c.tot.prev+(wi?c.tot.inc:0))>=507;
  const an=pickAnn(c.AN[k]);const newAj=c.NHT[k]>0&&reached?ajOf(c.SR[k],c.NHT[k],an):null;
  const fr=c.NHT[k]>0?franchises(c.SR[k],c.NHT[k],an,c.WH[k],c.RAW[k],c.NHTM[k]):null;const sj=c.NHT[k]?sjmOf(c.SR[k],c.NHT[k],an):0;
  const cur=ajCur();const cap=1.18*P().pmss;
  const annCur=st.profile.annexeDroit==="8"||st.profile.annexeDroit==="10"?st.profile.annexeDroit:(st.profile.annexeDef||an);
  /* reste à retirer : délai d'attente, franchise CP, franchise salaires ; ce qui ne peut pas être retiré un mois est reporté */
  let att=fr?fr.attente:0,cpLeft=fr?fr.cp:0,fsLeft=fr?fr.fs:0,cpDue=0,fsDue=0,newIdx=0;const rows=[];
  const d=new Date(D(TODAY));d.setUTCDate(1);
  for(let m=0;m<6;m++){
    const y=d.getUTCFullYear(),mo=d.getUTCMonth();const first=S(Date.UTC(y,mo,1));const nd=new Date(Date.UTC(y,mo+1,0)).getUTCDate();const key=first.slice(0,7);
    const its=st.items.filter(i=>i.date.slice(0,7)===key&&worked(i)&&(wi||!i.inc)&&(sp||i.date<=TODAY));
    let hrs=0,sal=0;for(const i of its){hrs+=hoursOf(i);sal+=+i.sal||0}
    /* jours avant / après la date anniversaire dans ce mois */
    const cut=p.noDa?0:(p.end<first?0:(p.end.slice(0,7)===key?+p.end.slice(8,10):nd));
    const dOld=cut,dNew=nd-cut;const hasNew=dNew>0&&!p.noDa;
    const rule=a=>({div:a==="8"?8:10,coef:a==="8"?1.4:1.3,max:a==="8"?26:27});
    /* annexe du droit en vigueur pour le mois (part la plus longue) */
    const aM=dNew>dOld&&hasNew?an:annCur;const R=rule(aM);const jt=hrs/R.div;
    let jni=Math.floor(jt*R.coef);let ind=jt>=R.max?0:Math.max(0,nd-jni);
    let indOld=Math.round(ind*dOld/nd),indNew=ind-indOld;if(!hasNew){indOld=ind;indNew=0}
    let fdays=0;
    if(hasNew&&fr&&newAj){cpDue+=Math.min(cpLeft,fr.cpMois);cpLeft-=Math.min(cpLeft,fr.cpMois);if(newIdx<8){fsDue+=Math.min(fsLeft,fr.fsMois);fsLeft-=Math.min(fsLeft,fr.fsMois)}
      let room=indNew;const t1=Math.min(room,att);att-=t1;room-=t1;const t2=Math.min(room,cpDue);cpDue-=t2;room-=t2;const t3=Math.min(room,fsDue);fsDue-=t3;room-=t3;
      fdays=t1+t2+t3;indNew=room;newIdx++}
    else if(hasNew&&!newAj)indNew=0;
    const ajOld=cur,ajNew=newAj;
    let are=null;if(ajOld||ajNew){are=(ajOld||0)*indOld+(ajNew||0)*indNew}
    let paid=(ajOld?indOld:0)+(ajNew?indNew:0);
    /* plafond de cumul : jours payés recalculés, arrondis à l'entier supérieur */
    if(are!=null&&are>0&&sal+are>cap){const ajM=are/paid;are=Math.max(0,cap-sal);paid=Math.min(paid,Math.ceil(are/ajM))}
    const net=are!=null&&paid?(ajOld?indOld*netOfCur(ajOld):0)+(ajNew?indNew*netOf(ajNew,sj):0):null;
    const netA=net!=null&&are!=null&&(ajOld*indOld+(ajNew||0)*indNew)>0?net*are/((ajOld||0)*indOld+(ajNew||0)*indNew):net;
    rows.push({lab:MOIS[mo]+" "+y,h:hrs,sal,unpaid:nd-paid,fdays,paid,are,net:netA,tag:hasNew?(dOld>0?`nouveau droit le ${+p.end.slice(8,10)+1}`:"nouveau droit"):"",a:aM});
    d.setUTCMonth(mo+1);
  }
  const hyp=!reached&&!p.noDa?` · après le ${fmtD(p.end)} : 507 h non atteintes, pas de nouveau droit estimé`:"";
  $("moisLead").textContent=(cur?`AJ actuelle : ${eur(cur)} / jour (annexe ${annCur})`:"AJ actuelle : à renseigner dans Réglages")+(newAj?` · après le ${fmtD(p.end)} : ≈ ${eur(newAj)} / jour`:hyp);
  $("moisTable").innerHTML=`<thead><tr><th>Mois</th><th class="n">Heures</th><th class="n">Salaires</th><th class="n">Jours non payés</th><th class="n">Jours payés</th><th class="n">Allocation brute</th><th class="n">Net approx.</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.lab}${r.tag?` <span class="tag">${r.tag}</span>`:""}</td><td class="n">${r.h?hh(r.h):"–"}</td><td class="n">${r.sal?eur0(r.sal):"–"}</td><td class="n">${r.unpaid}${r.fdays?` <span class="note">(dont ${r.fdays} d'attente ou de franchise)</span>`:""}</td><td class="n">${r.paid}</td><td class="n">${r.are!=null?eur0(r.are):"—"}</td><td class="n">${r.net!=null?eur0(r.net):"—"}</td></tr>`).join("")}</tbody>`;
  $("moisNote").innerHTML=`Calcul : les heures du mois sont converties en jours selon l'annexe du droit en cours (÷ 8 et × 1,4 en annexe 8 ; ÷ 10 et × 1,3 en annexe 10), arrondi à l'entier inférieur, puis retirées des jours payés. À partir de 26 jours (annexe 8) ou 27 jours (annexe 10) : pas d'allocation ce mois-là. Salaires + allocation ne dépassent pas ${eur(cap)} par mois. Délai d'attente et franchises du nouveau droit : retirés sur les premiers mois, la part non retirée est reportée. Net : retraite complémentaire (0,93 %) et CSG/CRDS selon le taux choisi dans Réglages.`;
}

/* ---------- Rendu : À venir ---------- */
function renderAvenir(){
  const wi=$("withInc").checked;const c=compute(wi,$("showPrev").checked);const fut=st.items.filter(i=>i.date>TODAY).sort((a,b)=>a.date.localeCompare(b.date));
  const left=Math.max(0,507-(c.tot.ok+c.tot.prev+(wi?c.tot.inc:0)));
  $("avLead").textContent=left?`Reste à trouver : ${hh(left)} · échéance ${fmtD(c.p.end)}`:`507 h atteintes · échéance ${fmtD(c.p.end)}`;
  const g={};for(const i of fut){const m=i.date.slice(0,7);(g[m]=g[m]||[]).push(i)}
  $("avList").innerHTML=Object.keys(g).length?Object.entries(g).map(([m,its])=>{const[y,mm]=m.split("-");const t=its.reduce((s,i)=>s+hoursOf(i),0);
    return`<div class="card" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><h3>${MOIS[+mm-1]} ${y}</h3><b>${hh(t)}</b></div><ul class="items" style="margin-top:8px">${its.map(i=>`<li class="meta">${fmtD(i.date)} — ${esc(i.emp)||"Sans nom"} · ${esc(desc(i))}${i.inc?` <span class="tag inc">incertain</span>`:""}</li>`).join("")}</ul></div>`}).join(""):`<p class="note">Aucun contrat à venir</p>`;
}

/* ---------- Repères ---------- */
const FICHES=[
["Les 507 heures",`<p>507 heures de travail (ou assimilées) dans les 12 mois avant la fin de contrat retenue. Les heures des annexes 8 et 10 s'additionnent. 1 cachet = 12 heures, dans la limite de 28 cachets par mois. Annexe 8 : 208 heures par mois au plus (250 h avec plusieurs employeurs).</p><p>Annexe attribuée : celle qui totalise le plus d'heures sur la période.</p>`],
["La date anniversaire",`<p>Droits ouverts jusqu'à la date anniversaire. À cette date, France Travail recherche 507 heures sur les 12 derniers mois. Si elles y sont : nouveau droit, nouveau montant. Si un contrat spectacle est en cours à cette date, l'examen est reporté au premier jour chômé.</p>`],
["Congé maternité, adoption, paternité",`<p>Congé maternité (Sécurité sociale ou Audiens) et congé d'adoption hors contrat : <b>5 heures par jour</b>, et salaire de référence ajusté. Suspension pendant un contrat : 5 heures par jour. Une période de travail après le congé est nécessaire pour qu'il soit pris en compte. À déclarer lors de l'actualisation.</p><p><b>Congé paternité entre deux contrats</b> : pas d'heures ; la période de 12 mois est <b>allongée d'autant</b> (saisie « Maladie entre deux contrats, congé paternité »).</p>`],
["Arrêt maladie, accident du travail",`<p>Accident du travail prolongé après le contrat, ou affection de longue durée hors contrat (après au moins une ouverture de droits en annexe 8 ou 10) : <b>5 h par jour</b>. Salaire de référence ajusté pour l'ALD, pas pour l'accident du travail. Arrêt maladie entre deux contrats, indemnisé par la Sécurité sociale : pas d'heures, mais la période de 365 jours est <b>allongée d'autant</b>.</p>`],
["Formation et enseignement",`<p>Formation non rémunérée par l'assurance chômage : jusqu'aux deux tiers de 507 h (338 h). Enseignement dispensé dans un établissement agréé : jusqu'à 70 h, ou 120 h à partir de 50 ans. <b>Formation et enseignement ensemble : 338 h au maximum.</b> Ces heures ne comptent pas dans le calcul du montant de l'allocation.</p>`],
["Déclarer ses heures",`<p>Actualisation chaque mois. Artistes : cachets déclarés en cachets, sans conversion en heures ; heures de répétition payées en heures déclarées en heures. Absence de plus de 7 jours et changement de situation : à déclarer (sous 72 heures pour un changement).</p>`],
["Délai d'attente et franchises",`<ul><li><b>Délai d'attente</b> : 7 jours non payés à l'ouverture, sauf s'il a déjà été appliqué dans les 12 mois (cas habituel d'un renouvellement à la date anniversaire). Il court à partir du premier jour indemnisable.</li><li><b>Franchise congés payés</b> : jours travaillés × 2,5 ÷ 24, arrondi à l'entier inférieur, 30 jours au plus ; retirée à raison de 2 jours par mois (franchise de 24 jours ou moins) ou 3 jours. Ce qui ne peut pas être retiré un mois est reporté.</li><li><b>Franchise salaires</b> : calculée sur toutes les rémunérations brutes de la période, tous régimes (saisie « Salaire hors spectacle » pour les autres activités), et sur le salaire journalier moyen. Répartie sur les 8 premiers mois, la part non retirée est reportée.</li></ul>`],
["Travailler un mois donné",`<p>Les jours travaillés du mois (heures ÷ 8 en annexe 8, ÷ 10 en annexe 10) sont multipliés par 1,4 ou 1,3 et ne sont pas payés. À partir de 26 jours travaillés (annexe 8) ou 27 jours (annexe 10), pas d'allocation ce mois-là. Le calcul suit l'annexe du droit en cours, pour toutes les heures du mois. Salaires et allocation ensemble ne dépassent pas 1,18 fois le plafond mensuel de la Sécurité sociale.</p>`],
["Sources officielles",`<ul><li><a href="https://www.francetravail.fr/spectacle/les-guides.html" target="_blank" rel="noopener noreferrer">France Travail Spectacle — les guides</a> (guide intermittents, allocations de solidarité)</li><li><a href="https://www.francetravail.fr/files/live/sites/PE/files/fichiers-en-telechargement/fichiers-en-telechargement---dem/GUIDE%20INTERMITTENT.pdf" target="_blank" rel="noopener noreferrer">Guide intermittents du spectacle (PDF, France Travail)</a></li><li><a href="https://www.unedic.org/la-reglementation/conventions-d-assurance-chomage/annexe-8-au-reglement-general-annexe-a-la-convention-du-15-novembre-2024" target="_blank" rel="noopener noreferrer">Unédic — annexe 8 (convention du 15 novembre 2024)</a></li><li><a href="https://www.unedic.org/la-reglementation/fiches-thematiques/retenues-sociales-sur-les-allocations" target="_blank" rel="noopener noreferrer">Unédic — retenues sociales sur les allocations</a></li><li><a href="https://www.artcena.fr/" target="_blank" rel="noopener noreferrer">ARTCENA — précis juridique du spectacle vivant</a></li></ul>`]];
const FIN=[
["Période de recherche allongée",`<p>Après un premier droit : si les 507 h ne sont pas réunies sur 365 jours, France Travail peut chercher plus loin en arrière, avec 42 heures de plus par tranche de 30 jours (par exemple 549 h sur 395 jours), sans remonter avant la fin de contrat qui a servi au droit précédent.</p>`],
["Clause de rattrapage",`<p>Si les 507 h ne sont pas atteintes à la date anniversaire : <b>jusqu'à 6 mois</b> d'allocation, au même montant, pour compléter les heures.</p><ul><li>Au moins <b>338 h</b> sur les 12 mois (formation retenue dans la limite de 226 h).</li><li><b>5 ans d'ancienneté</b> dans les 10 ans : 5 ouvertures de droits en annexe 8 ou 10, ou 2 535 h.</li><li>Demande par courrier ou courriel <b>dans les 30 jours</b> suivant la notification de rejet. Sans demande : renoncement aussi à l'APS et à l'AFD. Une fois accordée, la clause est irrévocable.</li><li>Seulement après un rejet pour heures insuffisantes ; les 5 ans ne doivent pas avoir servi à une précédente clause.</li><li>Franchises : forfait de 2 jours par mois pour chacune, non reportable, dans la limite de ce qui reste dû.</li><li>Fin dès qu'une réadmission est possible. Pas d'aide à la création d'entreprise pendant la clause.</li></ul>`],
["Allocation de professionnalisation et de solidarité (APS)",`<p>Allocation financée par l'État, pour les intermittents involontairement privés d'emploi dont le droit spectacle (annexes 8 ou 10) est épuisé et qui ne peuvent pas être réadmis en ARE. Possible à la fin d'un droit ARE spectacle, d'une clause de rattrapage ou d'un droit APS, ou au cours d'une AFD.</p>`],
["Allocation de fin de droits (AFD)",`<p>Pour les intermittents qui ne remplissent les conditions ni de l'ARE ni de l'APS. Versée dès le lendemain du dernier jour payé, sans délai d'attente. Nombre limité : une seule fois avec moins de 5 ans d'ancienneté dans l'indemnisation spectacle (notice France Travail « Allocations de solidarité »). France Travail étudie chaque mois un passage possible vers l'ARE ou l'APS.</p>`],
["Clause de sauvegarde",`<p>Activités alternées entre plusieurs régimes, sans régime applicable : droit de 182 jours à l'allocation journalière minimale, avec au moins 130 jours travaillés ou 910 heures (tous régimes) dans les 28 ou 36 mois avant la fin de contrat. Seulement sans reliquat d'ARE, sans clause de rattrapage ni APS possibles.</p>`],
["Maintien jusqu'à la retraite",`<p>À partir de 62 à 64 ans selon l'année de naissance : maintien possible des allocations au-delà de la date anniversaire, jusqu'à la retraite et au plus tard 67 ans. Conditions : être indemnisé (hors clause de rattrapage), 100 trimestres validés, et 9 000 h en annexe 8 ou 10 (congés payés des Congés Spectacles comptés 8 h par jour en annexe 8, 12 h en annexe 10) ou 15 ans d'affiliation. À partir de 6 000 h, chaque période de 365 jours d'affiliation peut compléter les 9 000 h.</p>`],
["Droit d'option",`<p>En cours d'indemnisation dans un autre régime, avec 507 h en annexes 8 et 10 : passage possible au régime spectacle si l'allocation actuelle est inférieure à 20 € par jour, ou si le nouveau droit est supérieur d'au moins 30 %. Demande expresse par courrier ou courriel, puis confirmation dans les 21 jours ; choix irrévocable, le reste du droit précédent est perdu.</p>`],
["Aides Audiens et Fonds de professionnalisation et de solidarité",`<p>Pour les intermittents en difficulté de parcours : entretien professionnel, accompagnement (formation, reconversion), aides sociales et professionnelles.</p>`]];
$("fin").innerHTML=FIN.map(f=>`<details><summary>${f[0]}</summary>${f[1]}</details>`).join("")+`<p class="note" style="margin-top:12px">Sources : <a href="https://www.francetravail.fr/spectacle/les-guides.html" target="_blank" rel="noopener noreferrer">guide France Travail des intermittents et guide des allocations de solidarité</a> · <a href="https://www.artcena.fr/precis-juridique/droit-du-travail/assurance-chomage/assurance-chomage-les-mesures-complementaires" target="_blank" rel="noopener noreferrer">ARTCENA, mesures complémentaires</a> · <a href="https://www.audiens.org/" target="_blank" rel="noopener noreferrer">Audiens</a></p>`;
const RESS=[
 ["Annexes et France Travail",[["Liste annexe 8","Fonctions techniques, par secteur d'activité (notice France Travail)","https://www.francetravail.fr/files/live/sites/PE/files/masters/spectacle/les-notices-reglementaires/Notice%20-%20Liste%20Annexe%208.pdf"],["Liste annexe 10","Artistes du spectacle (Code du travail, article L7121-2)","https://code.travail.gouv.fr/code-du-travail/l7121-2"],["3949","Contacter France Travail pour poser la question · depuis l'étranger : +33 1 77 86 39 49"]]],
 ["Violences, agressions",[["01 87 20 30 90","Cellule d'écoute violences sexistes et sexuelles du spectacle (Audiens) : psychologues et consultation juridique, gratuite et anonyme · violences-sexuelles-culture@audiens.org","https://www.violences-sexuelles-culture.org/fr/"],["3919","Violences Femmes Info · 7 j/7"],["0 800 05 95 95","SOS Viols Femmes Informations"],["3133","Maltraitance envers un adulte"]]],
 ["Solidarité spectacle",[["audiens.org","Audiens : action sociale (aides sous conditions de ressources), accompagnement maternité, prévoyance","https://www.audiens.org/"],["FPS","Fonds de professionnalisation et de solidarité des artistes et techniciens, géré par Audiens","https://www.francetravail.fr/spectacle/actualites-spectacle-2/fonds-de-professionnalisation-et.html"],["AFD","Allocation de fin de droits : pour les intermittents sans droit à l'ARE ni à l'APS (France Travail)","https://www.francetravail.fr/spectacle/spectacle--intermittents/beneficier-regime-spectacle.html"]]],
 ["Santé",[["Mon soutien psy","Séances chez un psychologue partenaire, prises en charge en partie par l'Assurance maladie, sur orientation d'un médecin. Annuaire sur ameli.fr","https://www.info.gouv.fr/actualite/mon-soutien-psy-12-seances-remboursees-par-an"],["Santé mentale","Dossier d'information de l'État : dispositifs, aides, comprendre","https://www.info.gouv.fr/public/index.php/grand-dossier/parlons-sante-mentale/aides-dispositifs-et-politiques-publiques-sur-la-sante-mentale"]]],
 ["Syndicats",[["CGT Spectacle","Fédération du spectacle, du cinéma et de l'audiovisuel","https://www.fnsac-cgt.com/"],["SFA-CGT","Artistes interprètes · 01 53 25 09 09","https://www.sfa-cgt.fr/"],["SNAM-CGT","Artistes musiciens","https://www.snam-cgt.org/"],["SYNPTAC-CGT","Techniciens et administratifs du spectacle vivant","https://www.synptac-cgt.com/"],["F3C-CFDT","Communication, conseil, culture","https://f3c.cfdt.fr/"],["SNAPAC-CFDT","Artistes et professionnels de la culture"],["FASAP-FO","Spectacle, presse et audiovisuel"]]]];
const telOf=n=>/^[0-9 ]+$/.test(n)?n.replace(/ /g,""):null;
$("ress").innerHTML=RESS.map(([t,list])=>`<div class="card"><h3>${t}</h3><ul class="items" style="margin-top:8px">${list.map(([n,d,u])=>`<li style="display:grid;grid-template-columns:minmax(6.5em,auto) minmax(0,1fr);gap:4px 12px;padding:6px 0;border-bottom:1px solid var(--line)"><b style="white-space:nowrap">${telOf(n)?`<a href="tel:${telOf(n)}">${n}</a>`:u?`<a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>`:n}</b><span class="note" style="font-size:14px">${d}${telOf(n)&&u?` · <a href="${u}" target="_blank" rel="noopener noreferrer">site</a>`:""}</span></li>`).join("")}</ul></div>`).join("");
$("fiches").innerHTML=FICHES.map(f=>`<details><summary>${f[0]}</summary>${f[1]}</details>`).join("");

/* ---------- Réglages ---------- */
/* Retenue retraite du droit en cours : son salaire journalier moyen n'est pas connu ; valeur des saisies, bornée à 400 € */
function sjmGuess(){const c=compute(false);const a=pickAnn(c.AN.sure);const v=sjmOf(c.SR.sure,c.NHT.sure,a);return Math.min(Math.max(v||0,0),400)}
function netCur(){const pr=st.profile;if(!pr.indem||pr.ajMode!=="net")return null;const n=+pr.net||0,j=+pr.joursN||30;return n>0&&j>0?n/j:null}
function ajCur(){const pr=st.profile;if(!pr.indem)return null;if(pr.ajMode==="mois"){const m=+pr.mon||0,j=+pr.jours||30;return m>0&&j>0?Math.round(m/j*100)/100:null}
  if(pr.ajMode==="net"){const nj=netCur();return nj?brutFromNet(nj,sjmGuess()):null}return +pr.aj||null}
const netOfCur=a=>{const nj=netCur();return nj!=null?nj:netOf(a,sjmGuess())};
function renderIndem(){const pr=st.profile;$("pIndem").checked=!!pr.indem;$("indemBox").hidden=!pr.indem;const md=pr.ajMode||"jour";$("pModeJ").checked=md==="jour";$("pModeM").checked=md==="mois";$("pModeN").checked=md==="net";$("wAj").hidden=md!=="jour";$("wMon").hidden=md!=="mois";$("wNet").hidden=md!=="net";$("pNet").value=pr.net||"";$("pJoursN").value=pr.joursN||30;$("pCsg").value=pr.csgMode||"normal";
  $("pAnnDroit").value=pr.annexeDroit||"";$("pAj").value=pr.aj||"";$("pMon").value=pr.mon||"";$("pJours").value=pr.jours||30;$("pValid").checked=!!pr.ajValid;const a=ajCur();
  $("pAjRes").innerHTML=ajResTxt()}
function ajResTxt(){const pr=st.profile,a=ajCur();if(!a)return`<span class="note">Taux à indiquer</span>`;return`Taux retenu : <b>${eur(a)} / jour</b> brut${pr.ajMode==="net"?" (recalculé depuis le net)":""} · ≈ ${eur(netOfCur(a))} net${pr.ajValid?" · vérifié":""}`}
function renderReglages(){renderIndem();
  $("pDa").value=st.profile.da||"";$("pAnn").value=st.profile.annexe||"auto";$("pHps").value=st.profile.hps||4;$("pNetRate").value=Math.round(netRate()*1000)/10;$("p50").checked=!!st.profile.age50;$("pAuto").checked=st.autoSave===true;$("pMet").value=st.profile.metier||"";metHint($("pMet").value,$("pMetRes"));$("pWarn").checked=!st.hideWarn;
  $("barDate").innerHTML=`Barème en vigueur dans l'appli : <b>${esc(P().date)}</b>${P().manual?" — <b>modifié à la main</b>":""}.`;
  $("barPending").hidden=!pendingBar;
  if(pendingBar)$("barPending").innerHTML=`Un nouveau barème est disponible (<b>${esc(pendingBar.libelle)}</b>). Barème actuel modifié à la main : remplacer ? <div class="row" style="margin-top:8px"><button type="button" class="main" id="bApplyPending">Utiliser le nouveau barème</button></div>`;
  renderSnap();$("pMail").value=st.mailTo||"";$("pPwd").checked=!!st.mailPwd;$("pwdNote").hidden=!st.mailPwd;
  $("pHermit").checked=!!st.hermit;$("bCheckBar").hidden=!!st.hermit;
  $("hermitNote").textContent=st.hermit?"Mode ermite activé : aucune connexion pour le barème. Mise à jour uniquement par import de fichier (reçu par e-mail, par exemple) ou réglage manuel.":"Mise à jour automatique à l'ouverture quand une nouvelle version est publiée. Mode ermite : aucune mise à jour à distance, import manuel du fichier barème.";
  $("parForm").innerHTML=Object.keys(PAR_LABELS).map(k=>`<label class="f">${PAR_LABELS[k]}<input type="number" step="any" data-par="${k}" value="${P()[k]}"></label>`).join("");
}
function renderAll(){renderPresets();renderImp();$("daTxt").textContent=st.profile.da?fmtD(st.profile.da):"aucune";applyAre();renderResume();renderList();renderMsgs();renderMois();renderAvenir();$("sampleBar").hidden=!st.sample;$("memo").value=st.memo||""}

/* ---------- Évènements ---------- */
const views=["resume","contrats","mois","avenir","reperes","reglages","messages"];
function route(){let v=views.includes(location.hash.slice(1))?location.hash.slice(1):"resume";if(v==="mois"&&st.are===false)v="resume";
  for(const x of views){$("v-"+x).classList.toggle("on",x===v)}
  document.querySelectorAll("nav.tabs a").forEach(a=>a.toggleAttribute("aria-current",a.dataset.v===v)&&a.setAttribute("aria-current","page"));
  if(v==="reglages")renderReglages();window.scrollTo(0,0)}
addEventListener("hashchange",route);

const dataSig=()=>{const t=JSON.stringify([st.items,st.memo,st.profile]);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return String(h)};
const unsaved=()=>!st.sample&&st.items.length>0&&dataSig()!==st.backupSig;
function markSave(){const u=unsaved();$("quickSave").classList.toggle("dirty",u);$("quickSave").title=u?"Modifications non sauvegardées en fichier":"Tout est sauvegardé"}
const change=()=>{save();renderAll();markSave();schedLinked();askPersist();deskSched()};
$("showPrev").addEventListener("change",()=>{st.showPrev=$("showPrev").checked;change()});
$("withInc").addEventListener("change",()=>{st.withInc=$("withInc").checked;change()});
$("fType").addEventListener("change",setQtyLabel);
$("fCancel").addEventListener("click",resetForm);
$("addForm").addEventListener("submit",e=>{e.preventDefault();
  const t=$("fType").value,base={metier:$("fMet").value.trim().slice(0,120),id:editing||uid(),date:$("fDate").value,type:t,annexe:$("fAnn").value,hps:+$("fHps").value||+st.profile.hps||4,sal:+$("fSal").value||0,emp:$("fEmp").value.trim(),inc:$("fInc").checked,...salFields()};
  const o=t==="travail"?{...base,cach:+$("fCach").value||0,serv:+$("fServ").value||0,hq:+$("fHeu").value||0,total:null}:{...base,qty:+$("fQty").value||0};
  if(!o.date)return;
  if(t==="neutre"){if(!(o.qty>0)){toast("Nombre de jours à indiquer");return}}
  else if(t==="horsSpec"){if(!(o.sal>0)){toast("Salaire brut à indiquer");return}o.qty=0}
  else if(hoursOf(o)<=0){toast("Aucune heure saisie");return}
  if(editing){const i=st.items.findIndex(x=>x.id===editing);if(i>=0)st.items[i]=o}else st.items.push(o);
  toast(editing?"Contrat modifié":"Contrat ajouté");resetForm();change()});
$("filter").addEventListener("change",renderList);
$("indemCard").addEventListener("input",e=>{const pr=st.profile,t=e.target;
  if(t.id==="pIndem"){pr.indem=t.checked;if(!pr.ajMode)pr.ajMode="jour"}
  if(t.name==="ajMode")pr.ajMode=t.value;
  if(t.id==="pAj"){pr.aj=+t.value||0;pr.ajValid=false}if(t.id==="pMon"){pr.mon=+t.value||0;pr.ajValid=false}if(t.id==="pJours"){pr.jours=Math.max(1,Math.min(31,+t.value||30));pr.ajValid=false}if(t.id==="pNet"){pr.net=+t.value||0;pr.ajValid=false}if(t.id==="pJoursN"){pr.joursN=Math.max(1,Math.min(31,+t.value||30));pr.ajValid=false}if(t.id==="pCsg")pr.csgMode=t.value;
  if(t.id==="pValid")pr.ajValid=t.checked;if(t.id==="pAnnDroit")pr.annexeDroit=t.value;
  save();renderAll();markSave();schedLinked();deskSched();if(["pIndem","pValid"].includes(t.id)||t.name==="ajMode")renderIndem();else{$("pValid").checked=!!pr.ajValid;$("pAjRes").innerHTML=ajResTxt()}});

/* ---------- Points à vérifier ---------- */
function findIssues(){
  const out=[],its=st.items,smic=P().smicH,add=(key,ids,title,text)=>out.push({key,ids,title,text});
  const wk=its.filter(i=>worked(i)&&hoursOf(i)>0&&+i.sal>0),rates=wk.map(i=>+i.sal/hoursOf(i)).sort((a,b)=>a-b),med=rates.length>=5?rates[Math.floor(rates.length/2)]:null;
  const cnt={"8":0,"10":0};its.filter(worked).forEach(i=>cnt[i.annexe]+=hoursOf(i));const tot=cnt["8"]+cnt["10"],main=cnt["8"]>cnt["10"]?"8":"10";
  const lbl=i=>i.src==="mois"?`${MOIS_L[+i.date.slice(5,7)-1]} ${i.date.slice(0,4)} (saisie du mois)`:`${i.emp||"Sans nom"}, ${fmtD(i.date)}`;
  for(const i of its){const h=hoursOf(i),sal=+i.sal||0,sig=`${i.id}|${h}|${sal}|${i.annexe}|${i.date}`;
    if(worked(i)&&sal>0&&h>0){const r=sal/h;
      if(r>150)add("r-high|"+sig,[i.id],`Salaire très élevé : ${lbl(i)}`,`${eur(sal)} pour ${hh(h)}, soit ${eur(r)} de l'heure. Possible faute de frappe (un zéro en trop ?).`);
      else if(med&&r>med*3)add("r-med|"+sig,[i.id],`Salaire inhabituel : ${lbl(i)}`,`${eur(r)} de l'heure, plus de trois fois le taux habituel des autres saisies (${eur(med)} de l'heure).`);
      if(r<smic*0.9)add("r-low|"+sig,[i.id],`Salaire sous le SMIC horaire : ${lbl(i)}`,`${eur(sal)} pour ${hh(h)}, soit ${eur(r)} de l'heure, alors que le SMIC horaire brut est de ${eur(smic)}. Montant net saisi au lieu du brut, ou heures en trop ?`)}
    if(worked(i)&&sal>0&&h===0)add("nohours|"+sig,[i.id],`Salaire sans heures : ${lbl(i)}`,`${eur(sal)} saisis, mais aucun cachet, service ou heure.`);
    if(worked(i)&&h>(i.annexe==="8"?208:250))add("big|"+sig,[i.id],`Nombre d'heures très élevé : ${lbl(i)}`,`${hh(h)} sur une seule saisie. Annexe 8 : 208 h par mois au plus (250 h avec plusieurs employeurs).`);
    if(i.type==="travail"&&+i.hps>12)add("hps|"+sig,[i.id],`Durée de service inhabituelle : ${lbl(i)}`,`${hh(+i.hps)} par service. Faute de frappe ?`);
    const dd=(D(i.date)-D(TODAY))/DAY;if(dd>540||dd<-1100)add("date|"+sig,[i.id],`Date inhabituelle : ${lbl(i)}`,`${fmtD(i.date)} : ${dd>0?"plus de 18 mois dans le futur":"plus de 3 ans dans le passé"}. Faute de frappe sur l'année ?`)}
  const bym={};for(const i of its.filter(worked)){const m=i.date.slice(0,7);(bym[m]=bym[m]||[]).push(i)}
  for(const [m,l] of Object.entries(bym)){const h=l.reduce((a,i)=>a+hoursOf(i),0),c=l.reduce((a,i)=>a+(i.type==="cachet"?+i.qty||0:i.type==="travail"?+i.cach||0:0),0),nm=`${MOIS_L[+m.slice(5)-1]} ${m.slice(0,4)}`;
    const h8=l.filter(i=>i.annexe==="8").reduce((a,i)=>a+hoursOf(i),0);
    if(h>250||h8>208)add(`mh|${m}|${h}`,l.map(i=>i.id),`Mois très chargé : ${nm}`,`${hh(h)} au total sur le mois${h8?`, dont ${hh(h8)} en annexe 8`:""}. Annexe 8 : 208 h retenues au plus (250 h avec plusieurs employeurs). Doublon possible ?`);
    if(c>28)add(`mc|${m}|${c}`,l.map(i=>i.id),`Plus de 28 cachets : ${nm}`,`${c} cachets sur le mois ; 28 au maximum sont retenus en annexe 10.`)}
  const seen={};for(const i of its){const k=`${i.date}|${i.emp}|${hoursOf(i)}|${i.sal}|${i.src||""}`;if(i.src!=="mois"&&seen[k])add("dup|"+seen[k].id+"|"+i.id,[seen[k].id,i.id],`Doublon possible : ${lbl(i)}`,"Deux saisies identiques (même date, employeur, heures et salaire).");else seen[k]=i}
  if(!st.sample&&its.length){const last=+st.lastBackup||0,days=last?Math.floor((Date.now()-last)/DAY):null;
    if(days==null||days>=15)out.unshift({key:`bk|${last}|${Math.floor((days||0)/15)}`,ids:[],act:"save",title:"Sauvegarde à faire",text:days==null?"Aucune sauvegarde en fichier pour l'instant.":`Dernière sauvegarde il y a ${days} jours. Une sauvegarde tous les 15 jours protège les saisies si le navigateur est vidé.`})}
  return out}
function renderMsgs(){const all=findIssues(),ign=st.ignored||{},act=all.filter(x=>!ign[x.key]),ig=all.filter(x=>ign[x.key]);
  $("alertBtn").classList.toggle("none",!act.length);$("alertN").textContent=act.length||"";$("alertBtn").title=act.length?`${act.length} point(s) à vérifier`:"Aucun point à vérifier";
  const li=(x,ignored)=>`<li class="it"><div><h3>${esc(x.title)}</h3><div style="margin-top:4px">${esc(x.text)}</div></div><div class="acts">${x.act==="save"?`<button type="button" class="main" data-save="1">Sauvegarder maintenant</button>`:`<button type="button" data-go="${esc(x.ids[0])}">Voir la saisie</button>`}<button type="button" data-ign="${esc(x.key)}">${ignored?"Rétablir":"Ignorer"}</button></div></li>`;
  $("msgList").innerHTML=act.length?act.map(x=>li(x,false)).join(""):`<li class="note">Aucun point à vérifier.</li>`;
  $("msgIgnWrap").hidden=!ig.length;$("msgIgn").innerHTML=ig.map(x=>li(x,true)).join("")}
$("alertBtn").addEventListener("click",()=>{location.hash="#messages"});
$("daBtn").addEventListener("click",()=>{location.hash="#reglages";setTimeout(()=>{const el=$("pDa");el.scrollIntoView({behavior:"smooth",block:"center"});el.focus({preventScroll:true});el.closest("label").classList.add("flashf");setTimeout(()=>el.closest("label").classList.remove("flashf"),2200)},120)});
$("v-messages").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.save){quickSave();return}
  if(b.dataset.ign){st.ignored=st.ignored||{};if(st.ignored[b.dataset.ign])delete st.ignored[b.dataset.ign];else st.ignored[b.dataset.ign]=1;save();renderMsgs()}
  if(b.dataset.go){const id=b.dataset.go;$("filter").value="all";location.hash="#contrats";setTimeout(()=>{renderList();const el=[...document.querySelectorAll("#list li[data-ids]")].find(x=>x.dataset.ids.split(" ").includes(id));if(el){el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),2500)}},80)}});
let undo=null;
function toast(msg,u){$("toastMsg").textContent=msg;$("toastUndo").hidden=!u;undo=u||null;const t=$("toast");t.style.display="flex";clearTimeout(t._t);t._t=setTimeout(()=>t.style.display="none",u?6000:2200)}
$("toastUndo").addEventListener("click",()=>{if(undo){undo();undo=null;$("toast").style.display="none"}});
$("list").addEventListener("click",e=>{const b=e.target.closest("button[data-act]");if(!b)return;const act=b.dataset.act;
  if(b.dataset.g){const k=b.dataset.g,[m,l]=k.split("|");const g=st.items.filter(i=>i.src==="mois"&&i.date.slice(0,7)===m&&String(i.ligne!=null?i.ligne:i.annexe+(i.inc?"i":""))===l);
    if(act==="inc"){const v=!g.some(x=>x.inc);g.forEach(x=>x.inc=v);change()}
    if(act==="del"){st.items=st.items.filter(i=>!g.includes(i));change();toast("Saisie supprimée",()=>{st.items.push(...g);change()})}
    if(act==="ed"){st.showMois=true;save();applyMode();setMonth(m);prefillMonth();$("monthForm").scrollIntoView({behavior:"smooth",block:"start"})}
    return}
  const id=b.dataset.id;
  if(act==="inc"){const i=st.items.find(x=>x.id===id);i.inc=!i.inc;change()}
  if(act==="del"){const idx=st.items.findIndex(x=>x.id===id);const [rm]=st.items.splice(idx,1);change();toast("Saisie supprimée",()=>{st.items.splice(idx,0,rm);change()})}
  if(act==="ed"){const i=st.items.find(x=>x.id===id);editing=i.id;$("fDate").value=i.date;const legacy={cachet:["fCach"],service:["fServ"],heures:["fHeu"]}[i.type];$("fType").value=legacy||i.type==="travail"?"travail":i.type;$("fAnn").value=i.annexe;
    $("fCach").value=i.type==="travail"?i.cach||"":i.type==="cachet"?i.qty:"";$("fServ").value=i.type==="travail"?i.serv||"":i.type==="service"?i.qty:"";$("fHeu").value=i.type==="travail"?i.hq||"":i.type==="heures"?i.qty:"";
    $("fMet").value=i.metier||"";$("fMet").closest(".pick")._last=i.metier||"";$("fHps").value=i.hps||st.profile.hps||4;totManual=false;setTimeout(()=>{$("fTot").value=hh(autoTot())});$("fQty").value=legacy||i.type==="travail"?"":i.qty;$("fSal").value=i.sal||"";$("fEmp").value=i.emp||"";$("fInc").checked=!!i.inc;setQtyLabel();$("fSalMode").value=i.salMode||"brut";$("fSalIn").value=i.salIn||"";$("fRC").value=i.rC||"";$("fRS").value=i.rS||"";$("fRH").value=i.rH||"";salUI();
    $("fSubmit").textContent="Enregistrer";$("formTitle").textContent="Modification";$("fCancel").hidden=false;applyMode();$("addForm").scrollIntoView({behavior:"smooth",block:"start"})}});
/* ---------- Métiers → annexe ---------- */
const METIERS=[{"n": "Artiste lyrique (chanteur·se d'opéra)", "a": "10", "s": "Code du travail, art. L7121-2, 1°"}, {"n": "Artiste dramatique (comédien·ne)", "a": "10", "s": "Code du travail, art. L7121-2, 2°"}, {"n": "Artiste chorégraphique (danseur·se)", "a": "10", "s": "Code du travail, art. L7121-2, 3°"}, {"n": "Artiste de variétés", "a": "10", "s": "Code du travail, art. L7121-2, 4°"}, {"n": "Musicien·ne", "a": "10", "s": "Code du travail, art. L7121-2, 5°"}, {"n": "Chansonnier·ère", "a": "10", "s": "Code du travail, art. L7121-2, 6°"}, {"n": "Artiste de complément (figurant·e)", "a": "10", "s": "Code du travail, art. L7121-2, 7°"}, {"n": "Chef·fe d'orchestre", "a": "10", "s": "Code du travail, art. L7121-2, 8°"}, {"n": "Arrangeur·se-orchestrateur·rice", "a": "10", "s": "Code du travail, art. L7121-2, 9°"}, {"n": "Metteur·se en scène", "a": "10", "s": "Code du travail, art. L7121-2, 10°"}, {"n": "Réalisateur·rice", "a": "10", "s": "Code du travail, art. L7121-2, 10°"}, {"n": "Chorégraphe", "a": "10", "s": "Code du travail, art. L7121-2, 10°"}, {"n": "Artiste de cirque", "a": "10", "s": "Code du travail, art. L7121-2, 11°"}, {"n": "Marionnettiste", "a": "10", "s": "Code du travail, art. L7121-2, 12°"}, {"n": "Accessoiriste", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Administrateur de production", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Administrateur de tournée", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Architecte décorateur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Armurier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Artificier/technicien de pyrotechnie", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Attaché de production/chargé de production", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Bottier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Chapelier/modiste", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Cintrier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Coiffeur/posticheur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Collaborateur artistique du metteur en scène/du chorégraphe/du directeur musical", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Concepteur des éclairages/éclairagiste", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Concepteur des coiffures, des maquillages et des perruques", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Concepteur du son/ingénieur du son", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Conseiller technique", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Costumier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Décorateur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Directeur de production", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Directeur technique", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Dramaturge", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Electricien", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Ensemblier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Habilleur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Lingère/repasseuse/retoucheuse", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Machiniste/constructeur de décors et structures", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Maquilleur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Menuisier de décors", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Monteur de structures", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Monteur son", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Opérateur lumière/pupitreur/technicien CAO-PAO", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Opérateur son/preneur de son", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Peintre de décors", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Peintre décorateur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Perruquier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Réalisateur coiffures, perruques", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Réalisateur costumes", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Réalisateur lumière", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Réalisateur maquillages, masque", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Réalisateur son", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur/régisseur de production", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur d'orchestre", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur de salle et de site (festival exclusivement)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur de scène/régisseur d'équipement scénique", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur général", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur lumière", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur plateau son (retours)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur son", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Répétiteur/souffleur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Rigger (accrocheur)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Scénographe", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Sculpteur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Serrurier/serrurier métallier de théâtre", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Staffeur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Surtitreur/sous-titreur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Tailleur/couturier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Tapissier", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien console", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien de maintenance (tournée et festival exclusivement)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien de plateau", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien effets spéciaux", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien instruments de musique (backline)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien lumières", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien son/technicien HF", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien de sécurité (cirques)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien groupe électrogène (groupman)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Teinturier coloriste", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Cadreur (audiovisuel dans les spectacles)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Chef opérateur (audiovisuel dans les spectacles)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Monteur (audiovisuel dans les spectacles)", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Opérateur image/pupitreur", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Opérateur vidéo", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Projectionniste", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Régisseur audiovisuel/vidéo", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Technicien vidéo", "a": "8", "s": "Annexe 8, liste 6 (spectacle vivant)"}, {"n": "Concepteur artificier", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Concepteur lumière", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Constructeur de décor", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Directeur artistique", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Garçon ou fille d'orchestre", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Menuisier", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Plumassier", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Poursuiteur", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Technicien prompteur", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Sonorisateur", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Régisseur de chœur", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Régisseur plateau", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}, {"n": "Technicien hydraulique/cariste de spectacles", "a": "8", "s": "Annexe 8, liste 7 (spectacle vivant privé)"}];
const norm=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/·[a-z]*/g,"").replace(/\s+/g," ").trim();
const findMet=v=>{const q=norm(v);if(!q)return null;return METIERS.find(m=>norm(m.n)===q)||METIERS.find(m=>norm(m.n).split("/").some(p=>p.trim()===q))||null};
const annL=a=>a==="8"?"Annexe 8 — technique":"Annexe 10 — artiste";
$("metList").innerHTML=["10","8"].map(a=>`<h3 style="margin-top:12px">${annL(a)}</h3><ul style="margin:6px 0;padding-left:18px;columns:2 14em;font-size:14px">${METIERS.filter(m=>m.a===a).map(m=>`<li>${esc(m.n)}</li>`).join("")}</ul>`).join("");
/* Suggestions : synonymes courants, fautes de frappe, quelques noms célèbres */
const SYN={acteur:["Artiste dramatique"],actrice:["Artiste dramatique"],comedien:["Artiste dramatique"],comedienne:["Artiste dramatique"],theatre:["Artiste dramatique","Metteur"],mime:["Artiste dramatique"],conteur:["Artiste dramatique"],
 danseur:["Artiste chorégraphique"],danseuse:["Artiste chorégraphique"],danse:["Artiste chorégraphique","Chorégraphe"],ballet:["Artiste chorégraphique"],
 chanteur:["Artiste lyrique","Artiste de variétés"],chanteuse:["Artiste lyrique","Artiste de variétés"],chant:["Artiste lyrique","Artiste de variétés"],opera:["Artiste lyrique"],lyrique:["Artiste lyrique"],
 musicien:["Musicien"],musicienne:["Musicien"],guitariste:["Musicien"],pianiste:["Musicien"],batteur:["Musicien"],bassiste:["Musicien"],violoniste:["Musicien"],violoncelliste:["Musicien"],saxophoniste:["Musicien"],trompettiste:["Musicien"],percussionniste:["Musicien"],
 humoriste:["Artiste de variétés"],magicien:["Artiste de variétés"],imitateur:["Artiste de variétés"],figurant:["Artiste de complément"],figurante:["Artiste de complément"],
 clown:["Artiste de cirque"],acrobate:["Artiste de cirque"],jongleur:["Artiste de cirque"],trapeziste:["Artiste de cirque"],cirque:["Artiste de cirque","Technicien de sécurité"],marionnette:["Marionnettiste"],
 orchestre:["Chef","Régisseur d'orchestre"],arrangeur:["Arrangeur"],realisatrice:["Réalisateur·rice"],cineaste:["Réalisateur·rice"],metteuse:["Metteur"],mise:["Metteur"],
 admin:["Administrateur"],administratrice:["Administrateur"],administration:["Administrateur"],production:["Administrateur de production","Attaché de production","Directeur de production","Régisseur/régisseur de production"],prod:["Attaché de production","Administrateur de production","Directeur de production"],chargee:["Attaché de production"],attachee:["Attaché de production"],tournee:["Administrateur de tournée"],
 regie:["Régisseur"],regisseuse:["Régisseur"],lumiere:["Régisseur lumière","Concepteur des éclairages","Opérateur lumière","Technicien lumière","Réalisateur lumière","Poursuiteur"],eclairage:["Concepteur des éclairages","Régisseur lumière"],light:["Régisseur lumière","Technicien lumière"],
 son:["Régisseur son","Concepteur du son","Opérateur son","Technicien son","Sonorisateur","Monteur son"],sono:["Sonorisateur","Technicien son"],ingeson:["Concepteur du son"],
 plateau:["Technicien de plateau","Régisseur plateau","Machiniste"],machino:["Machiniste"],video:["Technicien vidéo","Opérateur vidéo","Régisseur audiovisuel"],
 costume:["Costumier","Habilleur","Réalisateur costumes","Tailleur"],couturiere:["Tailleur"],maquillage:["Maquilleur","Réalisateur maquillages"],maquilleuse:["Maquilleur"],coiffure:["Coiffeur","Réalisateur coiffures"],coiffeuse:["Coiffeur"],
 decor:["Décorateur","Constructeur de décor","Peintre de décors","Machiniste","Menuisier de décors"],scenographie:["Scénographe"],technicienne:["Technicien"],tech:["Technicien","Directeur technique"]};
const FAMOUS={"brad pitt":"acteur","isabelle huppert":"actrice","juliette binoche":"actrice","marion cotillard":"actrice","omar sy":"acteur","jean dujardin":"acteur","louis de funes":"acteur","charlie chaplin":"acteur","edith piaf":"chanteuse","johnny hallyday":"chanteur","stromae":"chanteur","beyonce":"chanteuse","maria callas":"opera","rudolf noureev":"danseur","pina bausch":"choregraphe","ariane mnouchkine":"metteuse","agnes varda":"realisatrice","mozart":"musicien"};
const lev=(a,b)=>{const m=a.length,n=b.length;if(!m||!n)return m||n;let pr=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const cu=[i];for(let j=1;j<=n;j++)cu.push(Math.min(pr[j]+1,cu[j-1]+1,pr[j-1]+(a[i-1]===b[j-1]?0:1)));pr=cu}return pr[n]};
const thr=t=>t.length<=4?1:t.length<=8?2:3;
function suggest(raw){let q=norm(raw).replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();if(!q)return{list:[]};let via=null;
  const fk=Object.keys(FAMOUS).find(k=>k===q||lev(k,q)<=2);if(fk){via=`${raw.trim()} → ${FAMOUS[fk]}`;q=FAMOUS[fk]}
  const toks=q.split(" ").filter(t=>t.length>=2),sc=new Map(),bump=(m,v)=>sc.set(m,(sc.get(m)||0)+v);
  for(const m of METIERS){const n=norm(m.n).replace(/[^a-z0-9 ]/g," ");if(n.includes(q))bump(m,100-n.indexOf(q));const ws=n.split(" ").filter(Boolean);
    for(const t of toks){let best=99;for(const w of ws){best=Math.min(best,lev(t,w),w.startsWith(t)&&t.length>=3?0:99,t.length>=5?lev(t,w.slice(0,t.length)):99)}if(best<=thr(t))bump(m,70-best*15)}}
  for(const t of toks)for(const k in SYN)if(k===t||(t.length>=5&&lev(t,k)<=Math.max(1,thr(t)-1))||(t.length>=4&&k.startsWith(t)))for(const pre of SYN[k]){const P=norm(pre);for(const m of METIERS)if(norm(m.n).startsWith(P))bump(m,50)}
  return{via,list:[...sc.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x[0])}}
function pickInit(wrap,onPick){if(!wrap||wrap._ok)return;wrap._ok=1;const inp=wrap.querySelector("input"),pl=wrap.querySelector(".pl"),btn=wrap.querySelector(".pk");
  const row=m=>`<button type="button" data-n="${esc(m.n)}">${esc(m.n)}<small>${annL(m.a)}</small></button>`;
  const show=html=>{pl.innerHTML=html;pl.hidden=false};
  const sugg=()=>{const r=suggest(inp.value);if(!norm(inp.value)){pl.hidden=true;return}show((r.via?`<div class="gh">${esc(r.via)}</div>`:"")+(r.list.length?r.list.map(row).join(""):`<div class="gh">Aucune suggestion. Liste complète : bouton ▾</div>`))};
  inp.addEventListener("input",sugg);inp.addEventListener("focus",()=>{if(norm(inp.value)&&!findMet(inp.value))sugg()});
  btn.addEventListener("click",()=>{if(!pl.hidden&&pl.dataset.full){pl.hidden=true;pl.dataset.full="";return}pl.dataset.full="1";show(["10","8"].map(a=>`<div class="gh">${annL(a)}</div>`+METIERS.filter(m=>m.a===a).map(row).join("")).join(""))});
  pl.addEventListener("mousedown",e=>e.preventDefault());
  pl.addEventListener("click",e=>{const b=e.target.closest("button[data-n]");if(!b)return;const m=METIERS.find(x=>x.n===b.dataset.n);inp.value=m.n;wrap._last=m.n;pl.hidden=true;pl.dataset.full="";onPick(m)});
  inp.addEventListener("keydown",e=>{if(e.key==="Escape")pl.hidden=true});
  inp.addEventListener("change",()=>{const m=findMet(inp.value);if(m&&wrap._last!==m.n){wrap._last=m.n;onPick(m)}});
  wrap.addEventListener("focusout",()=>setTimeout(()=>{if(!wrap.contains(document.activeElement)){pl.hidden=true;pl.dataset.full=""}},120))}
const metHint=(v,el)=>{const m=findMet(v);el.textContent=m?`→ ${annL(m.a)} · ${m.s}`:(norm(v)?"Métier absent de la liste : vérifier dans la liste annexe 8 ou annexe 10 (Informations & ressources), ou demander à France Travail.":"");return m};
const fWarn=()=>{$("fAnnWarn").textContent=annWarn($("fMet").value,$("fAnn").value)};$("fAnn").addEventListener("change",fWarn);$("fMet").addEventListener("input",fWarn);
pickInit($("fMet").closest(".pick"),m=>{$("fAnn").value=m.a;fWarn();$("fHint").textContent=`→ ${annL(m.a)} · ${m.s}`});
pickInit($("pMet").closest(".pick"),m=>{$("pMet").value=m.n;metHint(m.n,$("pMetRes"));st.profile.metier=m.n;st.profile.annexeDef=m.a;save();lines.forEach(l=>{if(!+l.cach&&!+l.heures&&!+l.serv&&!+l.sal){l.annexe=m.a;if(!l.metier)l.metier=m.n}});renderLines()});
$("pMet").addEventListener("input",()=>{metHint($("pMet").value,$("pMetRes"));st.profile.metier=$("pMet").value.slice(0,120);save()});

/* ---------- Modes : saisie mensuelle / détaillée, calcul ARE ---------- */
function applyMode(){if(st.showMois===undefined){st.showMois=st.mode!=="contrat";st.showContrat=st.mode==="contrat"}
  $("monthForm").hidden=!st.showMois||!!editing;$("addForm").hidden=!st.showContrat&&!editing;
  $("cMois").checked=$("oMois").checked=!!st.showMois;$("cContrat").checked=$("oContrat").checked=!!st.showContrat}
function applyAre(){const on=st.are!==false;document.body.classList.toggle("noare",!on);$("oAre").checked=on}
const setShow=(k,v)=>{st[k]=v;save();resetForm()};
$("cMois").addEventListener("change",e=>setShow("showMois",e.target.checked));$("oMois").addEventListener("change",e=>setShow("showMois",e.target.checked));
$("cContrat").addEventListener("change",e=>setShow("showContrat",e.target.checked));$("oContrat").addEventListener("change",e=>setShow("showContrat",e.target.checked));
$("oAre").addEventListener("change",e=>{st.are=e.target.checked;change();toast(st.are?"Calcul de l'allocation activé":"Suivi des heures uniquement")});
const lastDay=m=>{const[y,mo]=m.split("-").map(Number);return S(Date.UTC(y,mo,0))};
let lines=[];
{const y0=+TODAY.slice(0,4);$("mMo").innerHTML=MOIS_L.map((m,i)=>`<option value="${String(i+1).padStart(2,"0")}">${m}</option>`).join("");$("mYr").innerHTML=[y0-3,y0-2,y0-1,y0,y0+1,y0+2].map(y=>`<option>${y}</option>`).join("")}
function setMonth(v){$("mMonth").value=v;$("mMo").value=v.slice(5,7);if(![...$("mYr").options].some(o=>o.value===v.slice(0,4)))$("mYr").insertAdjacentHTML("beforeend",`<option>${v.slice(0,4)}</option>`);$("mYr").value=v.slice(0,4)}
const onMonthSel=()=>{$("mMonth").value=`${$("mYr").value}-${$("mMo").value}`;prefillMonth()};
$("mMo").addEventListener("change",onMonthSel);$("mYr").addEventListener("change",onMonthSel);
const lineAuto=l=>(+l.cach||0)*12+(+l.serv||0)*(+l.hps||+st.profile.hps||4)+(+l.heures||0);
const lineTotal=l=>lineAuto(l);
const blankLine=()=>({metier:st.profile.metier&&findMet(st.profile.metier)?st.profile.metier:"",annexe:st.profile.annexeDef||"10",cach:"",serv:"",hps:String(st.profile.hps||4),heures:"",tot:"",totManual:false,sal:"",inc:false});
const annWarn=(met,ann)=>{const m=findMet(met);return m&&m.a!==ann?`Attention : « ${m.n} » relève de l'${annL(m.a)} d'après la liste officielle.`:""};
const HINT_TOT='1 cachet = 12 h<span class="dt"> · durée d\'un service modifiable (défaut dans Réglages) · total calculé automatiquement</span>';
function renderLines(){
  $("mLines").innerHTML=lines.map((l,i)=>`<div class="line" data-i="${i}">${lines.length>1?`<div style="grid-column:1/-1;display:flex;justify-content:space-between;align-items:center"><span class="note">Ligne ${i+1}</span><button type="button" data-del-line="${i}" style="min-height:36px;padding:4px 10px;font-size:13px">Retirer</button></div>`:""}
    <div class="f" style="grid-column:1/-1;display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--mute)">Métier<div class="pick"><input data-k="metier" value="${esc(l.metier||"")}" placeholder="Taper ou choisir un métier" autocomplete="off" maxlength="120"><button type="button" class="pk" aria-label="Voir toute la liste des métiers">▾</button><div class="pl" hidden></div></div></div>
    <label class="f" style="grid-column:1/-1">Annexe<select data-k="annexe"><option value="10"${l.annexe==="10"?" selected":""}>Annexe 10 — artiste</option><option value="8"${l.annexe==="8"?" selected":""}>Annexe 8 — technique</option></select><span class="note" data-warn style="color:var(--ink)">${esc(annWarn(l.metier,l.annexe))}</span></label>
    <label class="f">Cachets<input type="number" data-k="cach" min="0" step="1" inputmode="numeric" placeholder="0" value="${esc(l.cach)}"></label>
    <label class="f">Services<input type="number" data-k="serv" min="0" step="1" inputmode="numeric" placeholder="0" value="${esc(l.serv)}"></label>
    <label class="f">Heures par service<input type="number" data-k="hps" min="0.5" step="0.5" inputmode="decimal" value="${esc(l.hps)}"></label>
    <label class="f">Heures<input type="number" data-k="heures" min="0" step="0.5" inputmode="decimal" placeholder="0" value="${esc(l.heures)}"></label>
    <label class="f">Nombre total d'heures (calculé)<input type="text" data-tot readonly tabindex="-1" value="${hh(lineTotal(l))}" style="background:var(--lil2)"></label>
    <label class="f areOnly">Salaire brut total de cette ligne, pour le mois (€)<input type="number" data-k="sal" min="0" step="0.01" inputmode="decimal" placeholder="0" value="${esc(l.sal)}"></label>
    <label class="switch"><input type="checkbox" data-k="inc"${l.inc?" checked":""}> Incertain</label>
  </div>`).join("");
  $("mHint").innerHTML=HINT_TOT;
  document.querySelectorAll("#mLines .line").forEach(ln=>pickInit(ln.querySelector(".pick"),m=>{const i=+ln.dataset.i;lines[i].metier=m.n;lines[i].annexe=m.a;ln.querySelector('[data-k="annexe"]').value=m.a;ln.querySelector("[data-warn]").textContent=""}));
}
function onLine(e){const k=e.target.dataset.k;if(!k)return;const ln=e.target.closest(".line"),i=+ln.dataset.i,l=lines[i];
  l[k]=k==="inc"?e.target.checked:e.target.value;
  if(["cach","serv","hps","heures"].includes(k))ln.querySelector("[data-tot]").value=hh(lineAuto(l));
  if(k==="annexe"||k==="metier")ln.querySelector("[data-warn]").textContent=annWarn(l.metier,l.annexe)}
$("mLines").addEventListener("input",onLine);$("mLines").addEventListener("change",onLine);
$("mLines").addEventListener("click",e=>{const b=e.target.closest("[data-del-line]");if(b){lines.splice(+b.dataset.delLine,1);renderLines()}});
$("mAdd").addEventListener("click",()=>{const l=blankLine();if(lines.length)l.annexe=lines.at(-1).annexe==="10"?"8":"10";l.metier="";lines.push(l);renderLines()});
const monthAll=m=>st.items.filter(i=>i.src==="mois"&&i.date.slice(0,7)===m);
function prefillMonth(){const m=$("mMonth").value;if(!m)return;const g={};
  for(const i of monthAll(m)){const key=i.ligne!=null?"l"+i.ligne:i.annexe+(i.inc?"i":"");const l=g[key]=g[key]||{...blankLine(),annexe:i.annexe,inc:!!i.inc,metier:i.metier||"",hps:String(i.hps||st.profile.hps||4)};
    if(i.type==="travail"){l.cach=i.cach||"";l.serv=i.serv||"";l.heures=i.hq||"";}
    if(i.type==="cachet")l.cach=i.qty;if(i.type==="heures"&&i.qty)l.heures=i.qty;if(i.type==="service")l.serv=i.qty;l.sal=String((+l.sal||0)+(+i.sal||0)||"")}
  lines=Object.values(g);if(!lines.length)lines=[blankLine()];renderLines()}
$("mMonth").addEventListener("change",prefillMonth);
$("monthForm").addEventListener("submit",e=>{e.preventDefault();const m=$("mMonth").value;if(!m)return;
  const old=monthAll(m);st.items=st.items.filter(i=>!old.includes(i));const d=lastDay(m);let n=0;
  lines.forEach(l=>{const sal=+l.sal||0,tot=lineTotal(l);if(tot<=0&&sal<=0)return;
    st.items.push({id:uid(),src:"mois",ligne:n++,date:d,type:"travail",metier:String(l.metier||"").slice(0,120),annexe:l.annexe,cach:+l.cach||0,serv:+l.serv||0,hps:+l.hps||+st.profile.hps||4,hq:+l.heures||0,total:null,sal,emp:"Saisie mensuelle",inc:!!l.inc})});
  change();toast(old.length?"Mois mis à jour":"Mois enregistré")});
$("memo").addEventListener("input",()=>{st.memo=$("memo").value;save();markSave();schedLinked();deskSched()});
$("pNetRate").addEventListener("change",()=>{const v=+$("pNetRate").value;if(v>=50&&v<=100){st.netRate=v/100;change();salUI()}});
$("pfGo").addEventListener("click",()=>{const b=+$("pfB").value,n=+$("pfN").value;if(!(b>0&&n>0&&n<=b&&n/b>=0.5)){toast("Brut et net à vérifier");return}st.netRate=Math.round(n/b*1000)/1000;$("pNetRate").value=Math.round(st.netRate*1000)/10;change();salUI();toast("Taux net / brut : "+String(Math.round(st.netRate*1000)/10).replace(".",",")+" %")});
$("profForm").addEventListener("input",e=>{if(["pMet","pNetRate","pfB","pfN"].includes(e.target.id))return;setTimeout(renderLines);st.profile={...st.profile,da:$("pDa").value,annexe:$("pAnn").value,hps:+$("pHps").value||4,age50:$("p50").checked};change()});
$("parForm").addEventListener("input",e=>{const k=e.target.dataset.par;if(k&&e.target.value!==""){st.par[k]=+e.target.value;st.par.manual=true;change();$("barDate").innerHTML=`Barème en vigueur dans l'appli : <b>${esc(P().date)}</b> — <b>modifié à la main</b>.`}});
const blank=()=>({memo:"",profile:{da:"",aj:0,annexe:"auto",hps:4,age50:false},par:{...officialBar()},items:[]});
$("clearSample").addEventListener("click",()=>{st=blank();change();location.hash="#reglages";toast("Exemple effacé. Date anniversaire à indiquer ici.")});

/* --- Fenêtre de confirmation Oui / Non --- */
function ask(title,html,yes,no){return new Promise(res=>{const d=$("ask");$("askT").textContent=title;$("askP").innerHTML=html;$("askYes").textContent=yes||"Oui";$("askNo").textContent=no||"Non";
  const done=v=>{d.close();res(v)};$("askYes").onclick=()=>done(true);$("askNo").onclick=()=>done(false);d.oncancel=e=>{e.preventDefault();done(false)};
  try{d.showModal()}catch(e){d.setAttribute("open","")}$("askNo").focus()})}

/* --- Enregistrer un fichier sur l'appareil --- */
const framed=(()=>{try{return window.self!==window.top}catch(e){return true}})();
async function saveFile(name,data){
  if(DESK)return deskSave(name,data);
  try{if(window.claude&&window.claude.use){const dl=await window.claude.use("downloads");
    if(dl){try{await dl.save({filename:name,data});return"ok"}catch(e){return e&&e.code==="declined"?"no":"fail"}}}}catch(e){}
  if(!framed){try{const a=document.createElement("a");a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=name;document.body.appendChild(a);a.click();a.remove();return"ok"}catch(e){}}
  return"fail";
}
const backup=()=>JSON.stringify({...st,sample:false,exportedAt:new Date().toISOString()});
const SNAP=KEY+"-sauvegarde";
const getSnap=()=>{try{return JSON.parse(localStorage.getItem(SNAP))}catch(e){return null}};
function renderSnap(){const s=getSnap();$("snapInfo").innerHTML=s?`Dernière copie dans l'appli : <b>${esc(new Date(s.at).toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"}))}</b>${s.auto?" (automatique, à la fermeture)":""}`:"Aucune sauvegarde rapide.";$("bSnapRestore").hidden=$("bSnapDel").hidden=!s}
async function quickSave(){
  const data=backup();try{localStorage.setItem(SNAP,JSON.stringify({at:Date.now(),data}))}catch(e){}
  const r=await saveFile("sauvegarde-heures-intermittent-"+TODAY+".json",data);renderSnap();
  if(r==="ok"){st.lastBackup=Date.now();st.backupSig=dataSig();save();markSave();renderMsgs();toast("Sauvegarde enregistrée sur l'appareil")}
  else if(r==="no")toast("Fichier non enregistré. Copie interne conservée.");
  else{toast("Fichier impossible ici. Copie interne conservée ; copie texte possible dans Réglages.")}
}
$("quickSave").addEventListener("click",quickSave);$("bSave").addEventListener("click",quickSave);
$("bSnapRestore").addEventListener("click",async()=>{const s=getSnap();if(!s)return;
  if(await ask("Restaurer la sauvegarde ?",`Données actuelles remplacées par celles du ${esc(new Date(s.at).toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"}))}.`,"Oui, restaurer"))restore(s.data)});
$("bSnapDel").addEventListener("click",async()=>{if(await ask("Supprimer la sauvegarde ?","Suppression de la copie interne. Saisies actuelles et fichiers déjà enregistrés inchangés.","Oui, supprimer")){try{localStorage.removeItem(SNAP)}catch(e){}renderSnap();toast("Sauvegarde supprimée")}});
$("bCopy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(backup());st.lastBackup=Date.now();st.backupSig=dataSig();save();markSave();renderMsgs();toast("Sauvegarde copiée dans le presse-papiers")}catch(e){$("pasteArea").value=backup();$("pasteArea").closest("details").open=true;toast("Copie impossible ici : texte affiché, à sélectionner")}});
/* --- Fichier de sauvegarde lié (Chrome, Edge ordinateur, hors aperçu) --- */
const FSA=!DESK&&!framed&&"showSaveFilePicker" in window&&"indexedDB" in window;
let fh=null,fhOk=false,fhAt=0,linkT=null;
const idb=(mode,fn)=>new Promise((res,rej)=>{const r=indexedDB.open("heures-intermittence",1);r.onupgradeneeded=()=>r.result.createObjectStore("h");
  r.onerror=()=>rej(r.error);r.onsuccess=()=>{try{const t=r.result.transaction("h",mode);const q=fn(t.objectStore("h"));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)}catch(e){rej(e)}}});
const idbGet=()=>idb("readonly",o=>o.get("fichier")),idbSet=v=>idb("readwrite",o=>o.put(v,"fichier")),idbDel=()=>idb("readwrite",o=>o.delete("fichier"));
function renderLink(){if(!FSA)return;$("linkBox").hidden=false;
  $("linkInfo").innerHTML=!fh?"Aucun fichier lié.":fhOk?`Fichier lié : <b>${esc(fh.name)}</b>${fhAt?` — enregistré à ${new Date(fhAt).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}`:""}`:`Fichier lié : <b>${esc(fh.name)}</b> — <b>autorisation à renouveler</b> (1 clic).`;
  $("bLink").hidden=!!fh;$("bRelink").hidden=!fh||fhOk;$("bUnlink").hidden=!fh}
async function writeLinked(){if(!fh||!fhOk||st.sample)return;
  try{const w=await fh.createWritable();await w.write(backup());await w.close();fhAt=Date.now();st.lastBackup=fhAt;st.backupSig=dataSig();save();markSave();renderMsgs()}
  catch(e){fhOk=false;toast("Fichier lié inaccessible : Réglages › Données")}renderLink()}
function schedLinked(){try{if(!fhOk)return}catch(e){return}clearTimeout(linkT);linkT=setTimeout(writeLinked,800)}
if(FSA){
  $("bLink").addEventListener("click",async()=>{try{fh=await showSaveFilePicker({suggestedName:"sauvegarde-heures-intermittence.json",types:[{description:"Sauvegarde Heures intermittence",accept:{"application/json":[".json"]}}]});
    fhOk=true;try{await idbSet(fh)}catch(e){}await writeLinked();toast("Fichier lié : enregistrement automatique")}catch(e){}renderLink()});
  $("bRelink").addEventListener("click",async()=>{try{fhOk=(await fh.requestPermission({mode:"readwrite"}))==="granted"}catch(e){fhOk=false}if(fhOk){await writeLinked();toast("Enregistrement dans le fichier repris")}renderLink()});
  $("bUnlink").addEventListener("click",async()=>{if(!await ask("Délier le fichier ?","Plus d'enregistrement automatique. Le fichier reste sur l'ordinateur.","Oui, délier"))return;try{await idbDel()}catch(e){}fh=null;fhOk=false;renderLink()});
  (async()=>{try{fh=await idbGet()||null;if(fh){fhOk=(await fh.queryPermission({mode:"readwrite"}))==="granted";if(fhOk&&unsaved())writeLinked();else if(!fhOk)toast("Fichier de sauvegarde lié : 1 clic pour reprendre (Réglages › Données)")}}catch(e){fh=null}renderLink()})();
}
/* --- Ajout à l'écran d'accueil / installation --- */
const standalone=()=>{try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){return false}};
const UA=navigator.userAgent||"";
const isIOS=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1);
const isAndroid=/Android/.test(UA);
let deferredInstall=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;renderInstall()});
addEventListener("appinstalled",()=>{deferredInstall=null;$("installBar").hidden=true;toast("Appli installée");renderInstall()});
function installSteps(){
  const iosSafari=isIOS&&!/CriOS|FxiOS|EdgiOS/.test(UA);
  if(framed)return"<p>Aperçu Claude : installation possible une fois l'appli sur son propre site.</p><p class='note'>Étapes à suivre alors, selon l'appareil :</p>"+["iPhone, iPad","Android","Ordinateur"].map((t,i)=>"<p><b>"+t+"</b> : "+STEPS[i]+"</p>").join("");
  if(isIOS)return(iosSafari?"":"<p><b>Ouvrir l'appli dans Safari</b> (autres navigateurs : ajout parfois impossible).</p>")+"<p>"+STEPS[0]+"</p>";
  if(isAndroid)return"<p>"+STEPS[1]+"</p>";
  return"<p>"+STEPS[2]+"</p>";
}
const STEPS=["<b>0. Sauvegarder d'abord</b> (bouton Sauvegarder en haut) : l'appli ajoutée ne reprend pas les saisies faites dans Safari. Au premier lancement depuis l'icône : restaurer ce fichier.<br>1. Bouton <b>Partager</b> (carré avec flèche vers le haut, en bas ou en haut de Safari).<br>2. <b>« Sur l'écran d'accueil »</b> (faire défiler si besoin).<br>3. <b>Ajouter</b>. Ensuite : ouvrir l'appli depuis son icône.",
  "Menu <b>⋮</b> de Chrome, puis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.",
  "Chrome ou Edge : icône d'installation à droite de la barre d'adresse (écran avec flèche), ou menu, puis <b>« Installer Heures intermittence »</b>. Safari sur Mac : menu Fichier, <b>« Ajouter au Dock »</b>."];
async function doInstall(){
  if(deferredInstall){const e=deferredInstall;deferredInstall=null;try{await e.prompt();const c=await e.userChoice;if(c&&c.outcome==="accepted"){$("installBar").hidden=true}}catch(_){}renderInstall();return}
  await ask("Ajouter à l'écran d'accueil",installSteps(),"Compris","Fermer");
}
function renderInstall(){const inst=standalone();
  $("instInfo").innerHTML=inst?"<b>Appli installée.</b> Ouverture depuis son icône.":"<b>Appli non installée.</b> Ajout fortement recommandé, surtout sur iPhone et iPad.";
  $("bInstall").hidden=inst;$("warnInstall").hidden=inst}
if(standalone()&&!st.items.length){try{if(localStorage.getItem(KEY+"-rb")!=="1")$("restoreBar").hidden=false}catch(e){$("restoreBar").hidden=false}}
$("rbNo").addEventListener("click",()=>{$("restoreBar").hidden=true;try{localStorage.setItem(KEY+"-rb","1")}catch(e){}});
$("rbFile").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;$("restoreBar").hidden=true;await restoreAny(await f.text())});
for(const id of ["installBtn","bInstall","warnInstall"])$(id).addEventListener("click",doInstall);
$("installLater").addEventListener("click",()=>{$("installBar").hidden=true;try{localStorage.setItem(KEY+"-install",String(Date.now()))}catch(e){}});
(()=>{let later=0;try{later=+localStorage.getItem(KEY+"-install")||0}catch(e){}
  if(!standalone()&&Date.now()-later>7*864e5)$("installBar").hidden=false;renderInstall()})();
if(!framed&&"serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}))}

/* Stockage persistant : le navigateur ne vide plus ces données de lui-même (si accepté) */
let persistAsked=false;
function askPersist(){if(persistAsked||!st.items.length||st.sample)return;persistAsked=true;try{navigator.storage&&navigator.storage.persisted&&navigator.storage.persisted().then(ok=>{if(!ok&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}).catch(()=>{})}catch(e){}}

/* --- Envoi par e-mail, chiffrement optionnel --- */
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const unb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function keyOf(pw,salt,it=600000){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:it,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
async function encryptTxt(txt,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const c=await crypto.subtle.encrypt({name:"AES-GCM",iv},await keyOf(pw,salt),new TextEncoder().encode(txt));
  return JSON.stringify({format:"intermittence-chiffre",v:2,kdf:"PBKDF2-SHA256",it:600000,salt:b64(salt),iv:b64(iv),data:b64(c)})}
async function decryptTxt(o,pw){const p=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(o.iv)},await keyOf(pw,unb64(o.salt),Math.min(5e6,Math.max(1e5,+o.it||310000))),unb64(o.data));return new TextDecoder().decode(p)}
const isEnc=txt=>{try{const o=JSON.parse(txt);return o&&o.format==="intermittence-chiffre"?o:null}catch(e){return null}};
async function askPwd(confirm){
  const ok=await ask(confirm?"Mot de passe du fichier":"Fichier protégé",
    `<label class="f">Mot de passe<input type="password" id="pw1" autocomplete="new-password" maxlength="200"></label>${confirm?`<label class="f">Confirmation<input type="password" id="pw2" autocomplete="new-password" maxlength="200"></label><p class="note">8 caractères au moins. <b>Oubli = sauvegarde illisible.</b></p>`:""}`,
    confirm?"Chiffrer":"Ouvrir","Annuler");
  const a=$("pw1")?$("pw1").value:"",b=$("pw2")?$("pw2").value:a;$("askP").innerHTML="";
  if(!ok)return null;if(confirm&&a.length<8){toast("Mot de passe trop court (8 caractères au moins)");return null}
  if(a!==b){toast("Les deux mots de passe diffèrent");return null}return a}
async function restoreAny(txt){const o=isEnc(txt);if(!o)return restore(txt);
  const pw=await askPwd(false);if(pw==null)return;
  try{restore(await decryptTxt(o,pw))}catch(e){toast("Mot de passe incorrect ou fichier abîmé")}}
async function mailBackup(){
  const to=$("pMail").value.trim();
  if(to&&!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(to)){toast("Adresse e-mail invalide");return}
  let data=backup(),name="sauvegarde-heures-intermittent-"+TODAY+".json";
  if($("pPwd").checked){const pw=await askPwd(true);if(pw==null)return;
    try{data=await encryptTxt(data,pw);name="sauvegarde-heures-intermittent-"+TODAY+"-protegee.json"}catch(e){toast("Chiffrement impossible sur cet appareil");return}}
  const subj="Sauvegarde intermittence — "+fmtD(TODAY),body="Fichier de sauvegarde joint ("+name+"). Restauration : Réglages › Restaurer depuis un fichier.";
  const done=()=>{st.lastBackup=Date.now();st.backupSig=dataSig();save();markSave();renderMsgs()};
  let file=null;try{file=new File([data],name,{type:"application/json"})}catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
    if(to){try{await navigator.clipboard.writeText(to)}catch(e){}}
    try{await navigator.share({files:[file],title:subj,text:body});done();toast(to?"Adresse copiée : à coller dans le destinataire":"Fichier transmis");return}
    catch(e){if(e&&e.name==="AbortError"){toast("Envoi annulé");return}}}
  const r=await saveFile(name,data);
  if(r!=="ok"){toast(r==="no"?"Fichier non enregistré":"Fichier impossible ici");return}
  done();
  const a=document.createElement("a");a.href="mailto:"+encodeURIComponent(to)+"?subject="+encodeURIComponent(subj)+"&body="+encodeURIComponent(body.replace("joint","à joindre, enregistré dans "+(DESK?"Documents › Heures intermittence":"Téléchargements")));a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove();
  await ask("Dernière étape","Fichier enregistré : <b>"+esc(name)+"</b> ("+(DESK?"Documents › Heures intermittence":"dossier Téléchargements")+").<br>Message préparé dans la messagerie : <b>joindre ce fichier</b>, puis envoyer.","OK","Fermer");
}
$("bMail").addEventListener("click",mailBackup);
$("pMail").addEventListener("change",()=>{st.mailTo=$("pMail").value.trim().slice(0,120);save()});
$("pPwd").addEventListener("change",()=>{st.mailPwd=$("pPwd").checked;$("pwdNote").hidden=!st.mailPwd;save()});
/* --- Salaire : brut, net, tarifs ; conversion net → brut par le taux net/brut personnel --- */
const netRate=()=>Math.max(0.5,Math.min(+st.netRate||0.78,1));
const n2b=n=>Math.round(n/netRate()*100)/100;
function salFields(){const m=$("fSalMode").value;if($("fType").value!=="travail"&&m!=="net"&&m!=="brut")return{};
  if(m==="brut")return{};if(m==="net")return{salMode:"net",salIn:+$("fSalIn").value||0};
  return{salMode:m,rC:+$("fRC").value||0,rS:+$("fRS").value||0,rH:+$("fRH").value||0}}
function salCompute(){const m=$("fSalMode").value;if(m==="brut")return;
  let v=0;if(m==="net")v=n2b(+$("fSalIn").value||0);
  else{const raw=(+$("fCach").value||0)*(+$("fRC").value||0)+(+$("fServ").value||0)*(+$("fRS").value||0)+(+$("fHeu").value||0)*(+$("fRH").value||0);v=m==="tarifN"?n2b(raw):Math.round(raw*100)/100}
  $("fSal").value=v?v.toFixed(2):""}
function salUI(){const m=$("fSalMode").value,wk=$("fType").value==="travail";
  $("wSalIn").hidden=m!=="net";document.querySelectorAll("#addForm .wr").forEach(e=>e.hidden=!(wk&&(m==="tarifB"||m==="tarifN")));
  document.querySelectorAll("#addForm .lr").forEach((e,k)=>e.textContent=["Montant par cachet","Montant par service","Taux horaire"][k]+(m==="tarifN"?" net":" brut")+" (€)");
  const calc=m!=="brut";$("fSal").readOnly=calc;$("fSal").style.background=calc?"var(--lil2)":"";$("fSal").tabIndex=calc?-1:0;
  $("lSal").textContent=calc?`Salaire brut retenu (calculé${m==="net"||m==="tarifN"?`, net ÷ ${String(Math.round(netRate()*1000)/10).replace(".",",")} %`:""})`:"Salaire brut total du contrat (€)";salCompute()}
$("fSalMode").addEventListener("change",()=>{st.lastSalMode=$("fSalMode").value;save();salUI()});
["fSalIn","fRC","fRS","fRH","fCach","fServ","fHeu"].forEach(id=>$(id).addEventListener("input",salCompute));
$("fType").addEventListener("change",salUI);
/* --- Pré-réglages de contrat (employeur, métier, annexe, tarifs) --- */
function cleanPresets(a){return Array.isArray(a)?a.slice(0,100).map(p=>({name:String(p&&p.name||"").slice(0,60),emp:String(p.emp||"").slice(0,80),metier:String(p.metier||"").slice(0,120),annexe:p.annexe==="8"?"8":"10",hps:Math.max(0,Math.min(+p.hps||0,24))||undefined,salMode:["brut","net","tarifB","tarifN"].includes(p.salMode)?p.salMode:"brut",rC:+p.rC||0,rS:+p.rS||0,rH:+p.rH||0})).filter(p=>p.name):[]}
function renderPresets(){const sel=$("fPreset"),v=sel.value;sel.innerHTML='<option value="">Aucun</option>'+(st.presets||[]).map((p,k)=>`<option value="${k}">${esc(p.name)}</option>`).join("");sel.value=v&&st.presets[+v]?v:"";$("fPresetDel").hidden=!sel.value}
$("fPreset").addEventListener("change",()=>{const p=(st.presets||[])[+$("fPreset").value];$("fPresetDel").hidden=!p;if(!p||$("fPreset").value==="")return;
  $("fType").value="travail";$("fEmp").value=p.emp;$("fMet").value=p.metier;$("fMet").closest(".pick")._last=p.metier;$("fAnn").value=p.annexe;if(p.hps)$("fHps").value=p.hps;
  $("fSalMode").value=p.salMode;$("fRC").value=p.rC||"";$("fRS").value=p.rS||"";$("fRH").value=p.rH||"";setQtyLabel();salUI();$("fTot").value=hh(autoTot());toast("Pré-réglage appliqué : "+p.name)});
$("fPresetSave").addEventListener("click",async()=>{const emp=$("fEmp").value.trim(),met=$("fMet").value.trim();
  const def=[emp,met].filter(Boolean).join("_").replace(/\s+/g,"-").slice(0,60)||"pre-reglage";
  const ok=await ask("Enregistrer un pré-réglage",`<label class="f">Nom du pré-réglage<input type="text" id="psName" maxlength="60" value="${esc(def)}"></label><p class="note">Garde : employeur, métier, annexe, heures par service, mode de salaire et tarifs. Pas les dates ni les quantités.</p>`,"Enregistrer","Annuler");
  const name=($("psName")?$("psName").value:"").trim();if(!ok||!name)return;
  const p={name,emp,metier:met,annexe:$("fAnn").value,hps:+$("fHps").value||undefined,salMode:$("fSalMode").value,rC:+$("fRC").value||0,rS:+$("fRS").value||0,rH:+$("fRH").value||0};
  st.presets=st.presets||[];const k=st.presets.findIndex(x=>x.name===name);if(k>=0)st.presets[k]=p;else st.presets.push(p);change();renderPresets();$("fPreset").value=String(k>=0?k:st.presets.length-1);$("fPresetDel").hidden=false;toast("Pré-réglage enregistré : "+name)});
$("fPresetDel").addEventListener("click",async()=>{const k=+$("fPreset").value;const p=(st.presets||[])[k];if(!p)return;if(!await ask("Supprimer ce pré-réglage ?",esc(p.name),"Supprimer"))return;st.presets.splice(k,1);change();renderPresets();toast("Pré-réglage supprimé")});
const TYPES=["travail","cachet","heures","service","assim","at","neutre","horsSpec","suspension","formation","enseignement"];
const cleanItem=i=>({src:i.src==="mois"?"mois":undefined,ligne:i.ligne!=null?Math.max(0,Math.min(+i.ligne||0,50)):undefined,id:/^[a-z0-9]{1,20}$/i.test(String(i.id||""))?String(i.id):uid(),date:/^\d{4}-\d{2}-\d{2}$/.test(i.date)?i.date:TODAY,type:TYPES.includes(i.type)?i.type:"heures",annexe:i.annexe==="8"?"8":"10",qty:Math.max(0,Math.min(+i.qty||0,10000)),hps:Math.max(0,Math.min(+i.hps||4,24)),sal:Math.max(0,Math.min(+i.sal||0,1e7)),emp:String(i.emp||"").slice(0,80),metier:String(i.metier||"").slice(0,120),inc:!!i.inc,cach:Math.max(0,Math.min(+i.cach||0,1000)),serv:Math.max(0,Math.min(+i.serv||0,1000)),hq:Math.max(0,Math.min(+i.hq||0,10000)),salMode:["net","tarifB","tarifN"].includes(i.salMode)?i.salMode:undefined,salIn:i.salIn?Math.max(0,Math.min(+i.salIn||0,1e7)):undefined,rC:i.rC?Math.max(0,Math.min(+i.rC||0,1e5)):undefined,rS:i.rS?Math.max(0,Math.min(+i.rS||0,1e5)):undefined,rH:i.rH?Math.max(0,Math.min(+i.rH||0,1e4)):undefined,row:i.row!=null&&isFinite(+i.row)?Math.max(1,Math.min(+i.row|0,1e6)):undefined,impSig:typeof i.impSig==="string"?i.impSig.slice(0,400):undefined,total:i.total!=null&&isFinite(+i.total)?Math.max(0,Math.min(+i.total,10000)):null});
function restore(txt){try{const o=JSON.parse(txt);if(!o||!Array.isArray(o.items)||o.items.length>5000)throw 0;
  const pr=o.profile||{};const par=o.par&&validBar({version:String(o.par.version||""),libelle:String(o.par.date||""),valeurs:o.par})?{...DEFAULT_PAR,...o.par}:officialBar();
  st={presets:cleanPresets(o.presets),netRate:Math.max(0.5,Math.min(+o.netRate||0.78,1)),lastSalMode:["brut","net","tarifB","tarifN"].includes(o.lastSalMode)?o.lastSalMode:"brut",imp:cleanImp(o.imp),mailTo:String(o.mailTo||"").slice(0,120),mailPwd:!!o.mailPwd,backupSig:typeof o.backupSig==="string"?o.backupSig:"",autoSave:typeof o.autoSave==="boolean"?o.autoSave:undefined,lastBackup:+o.lastBackup||0,detail:!!o.detail,zoom:+o.zoom||100,taille:+o.taille||null,ignored:o.ignored&&typeof o.ignored==="object"?o.ignored:{},sample:false,mode:o.mode==="contrat"?"contrat":"mois",showMois:o.showMois,showContrat:o.showContrat,are:o.are!==false,withInc:!!o.withInc,showPrev:!!o.showPrev,hermit:!!o.hermit,hideWarn:!!o.hideWarn,memo:String(o.memo||"").slice(0,20000),items:o.items.map(cleanItem),
    profile:{csgMode:['normal','reduit','exo'].includes(pr.csgMode)?pr.csgMode:'normal',net:Math.max(0,Math.min(+pr.net||0,20000)),joursN:Math.max(1,Math.min(+pr.joursN||30,31)),indem:!!pr.indem||+pr.aj>0,ajMode:['mois','net'].includes(pr.ajMode)?pr.ajMode:'jour',ajValid:!!pr.ajValid,mon:Math.max(0,Math.min(+pr.mon||0,20000)),jours:Math.max(1,Math.min(+pr.jours||30,31)),da:/^\d{4}-\d{2}-\d{2}$/.test(pr.da)?pr.da:"",aj:Math.max(0,Math.min(+pr.aj||0,500)),annexe:["8","10"].includes(pr.annexe)?pr.annexe:"auto",hps:Math.max(0,Math.min(+pr.hps||4,24)),age50:!!pr.age50,annexeDroit:["8","10"].includes(pr.annexeDroit)?pr.annexeDroit:"",metier:String(pr.metier||"").slice(0,120),annexeDef:pr.annexeDef==="8"?"8":"10"},par};change();renderReglages();toast("Sauvegarde restaurée")}catch(e){toast("Ce n'est pas une sauvegarde valide")}}
$("bFile").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(f&&await ask("Restaurer ce fichier ?","Données actuelles remplacées par celles du fichier.","Oui, restaurer"))restoreAny(await f.text())});
$("bPaste").addEventListener("click",async()=>{if(await ask("Restaurer ce texte ?","Données actuelles remplacées.","Oui, restaurer"))restoreAny($("pasteArea").value)});

/* --- Tout effacer : deux confirmations --- */
$("bWipe").addEventListener("click",async()=>{
  if(!await ask("Tout effacer ?","Saisies, note, réglages et sauvegarde interne supprimés de cet appareil."))return;
  if(!await ask("Vraiment sûr·e ?","<b>Suppression définitive.</b> Sans fichier de sauvegarde, aucune récupération possible.","Oui, tout effacer"))return;
  try{localStorage.removeItem(KEY);localStorage.removeItem(SNAP)}catch(_){}st=blank();renderAll();renderReglages();
  if(DESK){try{await T.fs.writeTextFile(await dj(DFILE),backup())}catch(_){}toast("Données effacées (copies datées conservées dans le sous-dossier Copies)")}
  else toast("Toutes les données ont été effacées")});

/* --- Export Excel --- */
const NAT_L={travail:"Contrat",cachet:"Cachets",heures:"Heures",service:"Services",assim:"Maternité / adoption / ALD (jours)",at:"Accident du travail (jours)",neutre:"Période neutralisée (jours)",horsSpec:"Salaire hors spectacle (€)",suspension:"Arrêt pendant contrat (jours)",formation:"Formation (h)",enseignement:"Enseignement (h)"};
/* Bibliothèques chargées seulement au moment de l'export (fichiers locaux de l'appli) */
const loadLib=src=>new Promise((res,rej)=>{const t=document.createElement("script");t.src=src;t.onload=res;t.onerror=rej;document.head.appendChild(t)});
async function exportXlsx(){if(!window.XLSX){try{await loadLib("xlsx.full.min.js")}catch(e){}}
  if(!window.XLSX){toast("Module Excel non chargé. Nouvel essai possible dans un instant.");return}
  const wb=XLSX.utils.book_new();
  const its=[...st.items].sort((a,b)=>a.date.localeCompare(b.date));
  const rows=[["Date","Employeur / projet","Métier","Détail","Total heures","Annexe","Salaire brut total (€)","Statut"]].concat(its.map(i=>[(([y,m,d])=>new Date(y,m-1,d,12))(i.date.split("-").map(Number)),i.src==="mois"?"Saisie du mois":(i.emp||""),i.metier||"",desc(i),hoursOf(i),i.annexe==="8"?"8 — technique":"10 — artiste",+i.sal||0,i.inc?"Incertain":(i.date>TODAY?"Prévu":"Fait")]));
  const ws=XLSX.utils.aoa_to_sheet(rows,{cellDates:true,dateNF:"dd/mm/yyyy"});ws["!cols"]=[{wch:12},{wch:28},{wch:28},{wch:40},{wch:13},{wch:15},{wch:18},{wch:10}];
  XLSX.utils.book_append_sheet(wb,ws,"Saisies");
  const c=compute(false),c2=compute(true),p=c.p;
  const res=[["Résumé au",fmtD(TODAY)],["Période suivie",`du ${fmtD(addD(p.start,1))} au ${fmtD(p.end)}`],[],["Heures faites",c.tot.ok],["Heures prévues",c.tot.prev],["Heures incertaines",c2.tot.inc],["Total sûr (fait + prévu)",c.tot.ok+c.tot.prev],["Total avec incertaines",c2.tot.ok+c2.tot.prev+c2.tot.inc],["Reste à trouver (sans incertaines)",Math.max(0,507-c.tot.ok-c.tot.prev)],[],["Allocation journalière actuelle (€)",+st.profile.aj||""],[],["Estimation indicative — simulateur, ne remplace pas la notification France Travail."],["Barème",P().date]];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(res),"Résumé");
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([["Paramètre","Valeur"]].concat(Object.keys(PAR_LABELS).map(k=>[PAR_LABELS[k],P()[k]]))),"Barème");
  const buf=XLSX.write(wb,{bookType:"xlsx",type:"array"});
  const r=await saveFile("heures-"+TODAY+".xlsx",new Blob([buf]));
  toast(r==="ok"?"Fichier Excel enregistré":r==="no"?"Export annulé":"Export impossible dans cette vue");
}
document.querySelectorAll(".xlsBtn").forEach(b=>b.addEventListener("click",exportXlsx));

/* --- Export Word (.docx), construit sur l'appareil --- */
const xe=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const wRun=(t,o={})=>`<w:r><w:rPr>${o.b?"<w:b/>":""}${o.sz?`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`:""}${o.c?`<w:color w:val="${o.c}"/>`:""}</w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
const wP=(t,o={})=>`<w:p><w:pPr><w:spacing w:after="${o.after??120}"/>${o.right?'<w:jc w:val="right"/>':""}</w:pPr>${wRun(t,o)}</w:p>`;
const wCell=(t,o={})=>`<w:tc><w:tcPr><w:tcW w:w="${o.w||0}" w:type="${o.w?"dxa":"auto"}"/>${o.fill?`<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>`:""}</w:tcPr><w:p><w:pPr><w:spacing w:after="0"/>${o.right?'<w:jc w:val="right"/>':""}</w:pPr>${wRun(t,{b:o.b,sz:18})}</w:p></w:tc>`;
const wTable=(head,rows,rightCols=[])=>`<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${["top","left","bottom","right","insideH","insideV"].map(k=>`<w:${k} w:val="single" w:sz="4" w:space="0" w:color="BFB8CC"/>`).join("")}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>
  ${head?`<w:tr><w:trPr><w:tblHeader/></w:trPr>${head.map((h,i)=>wCell(h,{b:true,fill:"EFEAF7",right:rightCols.includes(i)})).join("")}</w:tr>`:""}${rows.map(r=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((c,i)=>wCell(c,{right:rightCols.includes(i)})).join("")}</w:tr>`).join("")}</w:tbl>`;
async function exportDocx(){if(!window.JSZip){try{await loadLib("jszip.min.js")}catch(e){}}
  if(!window.JSZip){toast("Module Word non chargé. Réessayer dans un instant.");return}
  const c=compute(false),c2=compute(true),p=c.p,are=st.are!==false,cur=ajCur();
  const its=[...st.items].sort((a,b)=>a.date.localeCompare(b.date));
  let body=wP("Heures intermittence — relevé",{b:true,sz:36,after:60})+wP(`Établi le ${fmtD(TODAY)} · période du ${fmtD(addD(p.start,1))} au ${fmtD(p.end)}`,{sz:20,c:"62577A",after:240});
  body+=wP("Résumé",{b:true,sz:26});
  const res=[["Heures faites",hh(c.tot.ok)],["Heures prévues",hh(c.tot.prev)],["Heures incertaines",hh(c2.tot.inc)],["Total sûr (faites + prévues)",hh(c.tot.ok+c.tot.prev)],["Reste à trouver (sans incertaines)",hh(Math.max(0,507-c.tot.ok-c.tot.prev))]];
  if(are&&cur)res.push(["Allocation journalière actuelle",`${eur(cur)} brut${st.profile.ajValid?" (vérifiée)":""}`]);
  body+=wTable(null,res,[1])+wP("",{after:120});
  body+=wP("Saisies",{b:true,sz:26});
  const head=["Date","Employeur, métier","Détail","Total","Annexe"].concat(are?["Salaire brut total"]:[]).concat(["Statut"]);
  const rows=its.map(i=>[fmtD(i.date),[i.src==="mois"?"Saisie du mois":i.emp,i.metier].filter(Boolean).join(" · "),desc(i),hh(hoursOf(i)),i.annexe==="8"?"8 — technique":"10 — artiste"].concat(are?[+i.sal?eur(+i.sal):"—"]:[]).concat([i.inc?"Incertain":(i.date>TODAY?"Prévu":"Fait")]));
  body+=rows.length?wTable(head,rows,are?[3,5]:[3]):wP("Aucune saisie.");
  body+=wP("",{after:120})+wP(`Estimation indicative, établie avec un simulateur (barème au ${P().date}). Seule la notification de droits de France Travail fait foi. 1 cachet = 12 h.`,{sz:18,c:"62577A"});
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1021" w:bottom="1134" w:left="1021" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`;
  const z=new JSZip();
  z.file("[Content_Types].xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
  z.file("_rels/.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  z.file("word/_rels/document.xml.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file("word/document.xml",doc);z.file("word/styles.xml",styles);
  const blob=await z.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
  const r=await saveFile("heures-"+TODAY+".docx",blob);
  toast(r==="ok"?"Fichier Word enregistré":r==="no"?"Export annulé":"Export impossible dans cette vue");
}
document.querySelectorAll(".docBtn").forEach(b=>b.addEventListener("click",exportDocx));

/* --- Barème : mise à jour automatique, import, export, manuel --- */
let pendingBar=null;
function officialBar(){try{const b=JSON.parse(localStorage.getItem(KEY+"-bareme"));if(validBar(b))return barToPar(b)}catch(e){}return{...DEFAULT_PAR}}
/* Fourchettes de vraisemblance : un fichier hors de ces limites est refusé (erreur de frappe ou fichier piégé). */
const RANGES={ajMin:[10,100],floor8:[10,150],floor10:[10,150],ajMax:[50,500],pmss:[2000,10000],smicH:[5,30],smicM:[800,4500],smicJ:[20,250],retraite:[0,0.05],csg:[0,0.15],crds:[0,0.02],csgReduit:[0,0.1],seuilCsg:[20,150]};
const validBar=b=>!!(b&&typeof b==="object"&&/^\d{4}-\d{2}-\d{2}$/.test(b.version)&&(b.libelle==null||(typeof b.libelle==="string"&&b.libelle.length<=60))&&b.valeurs&&typeof b.valeurs==="object"&&Object.keys(PAR_LABELS).every(k=>{const v=b.valeurs[k],r=RANGES[k];return typeof v==="number"&&isFinite(v)&&v>=r[0]&&v<=r[1]}));
const barDiff=b=>{const ch=Object.keys(PAR_LABELS).filter(k=>b.valeurs[k]!==P()[k]);return ch.length?"<ul>"+ch.map(k=>`<li>${PAR_LABELS[k]} : ${esc(P()[k])} → <b>${esc(b.valeurs[k])}</b></li>`).join("")+"</ul>":"<p>Aucun chiffre ne change.</p>"};
const barToPar=b=>({...DEFAULT_PAR,...b.valeurs,version:b.version,date:String(b.libelle||b.version),manual:false});
function useBar(b){try{localStorage.setItem(KEY+"-bareme",JSON.stringify(b))}catch(e){}st.par=barToPar(b);pendingBar=null;change();renderReglages();$("wDate").textContent=P().date}
function offerBar(b,byHand){
  if(!validBar(b)){if(byHand)toast("Ce fichier n'est pas un barème valide");return}
  if(b.version<=(st.par.version||"")&&!byHand){return}
  if(b.version<=(st.par.version||"")&&byHand==="check"){toast("Barème à jour ("+P().date+")");return}
  if(st.par.manual&&byHand!=="file"){pendingBar=b;renderReglages();toast("Nouveau barème disponible : voir Réglages");return}
  useBar(b);toast("Barème mis à jour : "+b.libelle);
}
async function checkBar(byHand){if(st.hermit)return;try{const r=await fetch(await remoteUrl("bareme.json"),{cache:"no-store"});if(!r.ok)throw 0;offerBar(await r.json(),byHand)}catch(e){if(byHand)toast("Vérification impossible pour l'instant (pas de connexion ?)")}}
$("bCheckBar").addEventListener("click",()=>checkBar("check"));
/* Adresse qui reçoit les demandes d'inscription aux envois du barème (à renseigner). */
const CONTACT_EMAIL="";
$("pHermit").addEventListener("change",async()=>{
  if($("pHermit").checked){
    const subj=encodeURIComponent("Inscription : barème par e-mail"),body=encodeURIComponent("Bonjour,\n\nJe souhaite recevoir les mises à jour du barème par e-mail.\n\nMerci");
    const contact=CONTACT_EMAIL?`<p><a href="mailto:${esc(CONTACT_EMAIL)}?subject=${subj}&body=${body}"><b>Inscription par e-mail</b></a><br><span class="note">ou écrivez à ${esc(CONTACT_EMAIL)}</span></p>`:`<p class="note">Inscription par e-mail : adresse bientôt disponible.</p>`;
    const ok=await ask("Mode ermite",`<p>Plus aucune réception à distance. Barème : par fichier, import manuel.</p><p><b>Recevoir le barème par e-mail (facultatif)</b></p>${contact}<p class="note">Ouverture de la messagerie avec un message prêt, à envoyer soi-même. Seule l'adresse e-mail est transmise, jamais les heures ni les salaires.</p>`,"Activer le mode ermite");
    if(!ok){$("pHermit").checked=false;return}
  }
  st.hermit=$("pHermit").checked;save();renderReglages();toast(st.hermit?"Mode ermite activé":"Mises à jour automatiques réactivées")});
$("bBarFile").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;let b;try{b=JSON.parse(await f.text())}catch(_){toast("Ce fichier n'est pas un barème valide");return}
  if(!validBar(b)){toast("Fichier refusé : ce n'est pas un barème valide ou un chiffre est invraisemblable");return}
  if(await ask("Utiliser ce barème ?",`Barème « ${esc(b.libelle||b.version)} ». Changements :${barDiff(b)}<p class="note">Fichiers de source connue uniquement.</p>`,"Oui, l'utiliser"))offerBar(b,"file")});
$("bBarExport").addEventListener("click",async()=>{const v={};for(const k of Object.keys(PAR_LABELS))v[k]=P()[k];
  const r=await saveFile("bareme-"+(P().version||TODAY)+".json",JSON.stringify({version:P().version,libelle:P().date,valeurs:v},null,2));toast(r==="ok"?"Barème exporté":r==="no"?"Export annulé":"Export impossible dans cette vue")});
$("barPending").addEventListener("click",e=>{if(e.target.id==="bApplyPending"&&pendingBar)useBar(pendingBar)});
$("bResetPar").addEventListener("click",async()=>{if(await ask("Revenir au barème officiel ?","Modifications manuelles remplacées.")){st.par=officialBar();change();renderReglages();checkBar(false);toast("Barème officiel rétabli")}});

/* --- Soutien : heures de développement, taux horaire, palier --- */
const SKEY=KEY+"-soutien";
const num=(v,max)=>typeof v==="number"&&isFinite(v)&&v>=0&&v<=max?v:null;
function cleanSoutien(o){if(!o||typeof o!=="object")return null;const h=num(o.heures,100000);if(h==null)return null;
  const smic=o.tauxHoraire==="smic",ec=num(o.ecartSmic,5)??0.01;
  const em=typeof o.email==="string"&&/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(o.email)?o.email:null;
  const r=o.rib&&typeof o.rib==="object"&&typeof o.rib.iban==="string"&&/^[A-Z]{2}[0-9A-Z ]{12,40}$/.test(o.rib.iban)?{iban:o.rib.iban,bic:String(o.rib.bic||"").slice(0,20),titulaire:String(o.rib.titulaire||"").slice(0,80),reference:String(o.rib.reference||"").slice(0,60)}:null;
  return{email:em,rib:r,heures:h,smic,ec,taux:smic?null:num(o.tauxHoraire,1000),palier:num(o.palier,1e7),collecte:num(o.collecte,1e7)||0,lien:typeof o.lien==="string"&&/^https:\/\/[^\s"'<>]+$/.test(o.lien)?o.lien:null,maj:/^\d{4}-\d{2}-\d{2}$/.test(o.majLe)?o.majLe:null}}
function renderSoutien(o){if(!o)return;
  const taux=o.smic?Math.max(0,Math.round((P().smicH-o.ec)*100)/100):o.taux;const k=[[hh(o.heures),"de développement"]];if(taux!=null){k.push([eur(taux)+" / h",o.smic?`brut, SMIC − ${eur(o.ec)}`:"taux horaire brut"]);k.push([eur(o.heures*taux),"valeur du travail"])}
  if(o.palier!=null)k.push([eur0(o.collecte),"dons reçus sur "+eur0(o.palier)]);
  $("sKpis").innerHTML=k.map(x=>`<div class="kpi"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("");
  const pct=o.palier?Math.min(100,o.collecte/o.palier*100):null;
  $("sBar").innerHTML=pct==null?"":`<div class="bar" style="grid-template-columns:minmax(0,1fr) 4em"><span class="t" style="height:14px"><i class="ok" style="width:${pct}%"></i></span><span>${Math.round(pct)}\u00a0%</span></div>`;
  $("sLink").hidden=!o.lien;if(o.lien)$("sLink").href=o.lien;
  $("sRib").hidden=!o.rib;$("sNone").hidden=!!(o.lien||o.rib);
  if(o.rib){const R=o.rib;$("sRib").innerHTML=`<b>Virement</b><br>${R.titulaire?`Titulaire : ${esc(R.titulaire)}<br>`:""}IBAN : <span style="white-space:nowrap">${esc(R.iban)}</span><br>${R.bic?`BIC : ${esc(R.bic)}<br>`:""}${R.reference?`Référence à indiquer : <b>${esc(R.reference)}</b><br>`:""}<div class="row" style="margin-top:8px"><button type="button" id="ribCopy">Copier l'IBAN</button><button type="button" id="ribDl">Télécharger le RIB</button></div>`;
    $("ribCopy").onclick=async()=>{try{await navigator.clipboard.writeText(R.iban.replace(/ /g,""));toast("IBAN copié")}catch(e){toast("Copie impossible ici")}};
    $("ribDl").onclick=async()=>{const t=`RIB - dons\n\nTitulaire : ${R.titulaire}\nIBAN : ${R.iban}\nBIC : ${R.bic}\nRéférence à indiquer : ${R.reference}\n`;const r2=await saveFile("rib-dons.txt",t);toast(r2==="ok"?"RIB enregistré":r2==="no"?"Annulé":"Téléchargement impossible ici")}}
  $("sMail").innerHTML=o.email?`Demande ou problème : <a href="mailto:${esc(o.email)}">${esc(o.email)}</a>`:`<span class="note">Adresse de contact : bientôt disponible.</span>`;
  $("sMaj").textContent=o.maj?"Mis à jour le "+fmtD(o.maj):""}
const SOUTIEN_DEFAUT={majLe:"2026-12-02",heures:1,tauxHoraire:"smic",ecartSmic:0.01,palier:null,collecte:0,lien:null,email:null,rib:null};
{let o=null;try{o=cleanSoutien(JSON.parse(localStorage.getItem(SKEY)))}catch(e){}renderSoutien(o||cleanSoutien(SOUTIEN_DEFAUT))}
const openSupport=()=>{try{$("sDlg").showModal()}catch(e){$("sDlg").setAttribute("open","")}};
$("supportBtn").addEventListener("click",openSupport);$("supportBtn2").addEventListener("click",openSupport);$("sClose").addEventListener("click",()=>$("sDlg").close());
async function checkSoutien(){if(st.hermit)return;try{const r=await fetch(await remoteUrl("soutien.json"),{cache:"no-store"});if(!r.ok)return;const raw=await r.json();const o=cleanSoutien(raw);if(o){try{localStorage.setItem(SKEY,JSON.stringify(raw))}catch(e){}renderSoutien(o)}}catch(e){}}

/* Clic en dehors d'une fenêtre : fermeture (« Non » pour une question) */
for(const d of document.querySelectorAll("dialog"))d.addEventListener("click",e=>{if(e.target!==d)return;if(d.id==="ask")$("askNo").click();else if(d.id==="warn")$("warnOk").click();else d.close()});

/* Taille de l'affichage (réglage propre à cet appareil) */
const ZL=[50,60,70,80,90,100,110,120,130,140,150],ZBASE=0.8; /* 100 % affiché = 80 % de la taille d'origine */
if(st.taille==null&&st.zoom){st.taille=Math.min(150,Math.max(50,Math.round(st.zoom/ZBASE/10)*10))}
const curZ=()=>ZL.includes(st.taille)?st.taille:100;
function applyZoom(){const z=curZ();document.body.style.zoom=z/100*ZBASE;$("zVal").textContent=z+" %";$("zMinus").disabled=z===ZL[0];$("zPlus").disabled=z===ZL.at(-1)}
$("zMinus").addEventListener("click",()=>{st.taille=ZL[Math.max(0,ZL.indexOf(curZ())-1)];save();applyZoom()});
$("zPlus").addEventListener("click",()=>{st.taille=ZL[Math.min(ZL.length-1,ZL.indexOf(curZ())+1)];save();applyZoom()});
applyZoom();

/* Comparer avec une notification */
function cmpCalc(){const a=$("cAnn").value,sr=+$("cSR").value||0,n=+$("cNHT").value||0,aj=+$("cAJ").value||0;if(!sr||!n)return null;const est=ajOf(sr,n,a);return{a,sr,n,aj,est,d:aj?est-aj:null}}
function cmpRender(){const r=cmpCalc();if(!r){$("cRes").innerHTML=`<p class="note">Salaire de référence et nombre d'heures à indiquer.</p>`;return}
  const ok=r.d!=null&&Math.abs(r.d)<0.05;
  $("cRes").innerHTML=`<table><tbody><tr><td>Estimation de l'appli</td><td class="n"><b>${eur(r.est)}</b> / jour</td></tr>${r.aj?`<tr><td>Notifiée</td><td class="n">${eur(r.aj)} / jour</td></tr><tr><td>Écart</td><td class="n"><b>${r.d>0?"+":""}${eur(r.d)}</b> (${r.d>0?"+":""}${(r.d/r.aj*100).toLocaleString("fr-FR",{maximumFractionDigits:1})} %)</td></tr>`:""}</tbody></table>${r.aj?`<p style="margin:8px 0 0">${ok?"Résultat identique.":"Écart à signaler : il aide à corriger le calcul."}</p>`:""}`}
$("cmpCard").addEventListener("input",cmpRender);
$("cCopy").addEventListener("click",async()=>{const r=cmpCalc();if(!r){toast("Chiffres à indiquer d'abord");return}
  const t=`Comparaison — appli Heures intermittence (barème ${P().date})\nAnnexe : ${r.a}\nSalaire de référence : ${r.sr} €\nHeures retenues : ${r.n}\nAJ notifiée : ${r.aj||"?"} €\nAJ estimée : ${r.est.toFixed(2)} €\nÉcart : ${r.d!=null?r.d.toFixed(2)+" €":"?"}`;
  try{await navigator.clipboard.writeText(t);toast("Cas copié")}catch(e){toast("Copie impossible ici")}});
cmpRender();

/* Sauvegarde automatique (avec accord) */
const snapNow=()=>{if(st.autoSave!==true||st.sample)return;try{localStorage.setItem(SNAP,JSON.stringify({at:Date.now(),data:backup(),auto:true}))}catch(e){}};
addEventListener("pagehide",snapNow);
addEventListener("beforeunload",e=>{if(!DESK&&st.autoSave===false&&unsaved()){e.preventDefault();e.returnValue=""}});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")snapNow()});
$("pAuto").addEventListener("change",e=>{st.autoSave=e.target.checked;save();toast(st.autoSave?"Sauvegarde automatique activée":"Rappel de sauvegarde à chaque fermeture")});
async function autoSaveFlow(){if(DESK||st.sample||!st.items.length)return;
  if(st.autoSave===undefined){const ok=await ask("Sauvegarde automatique ?","<p><b>À chaque fermeture de l'appli</b>, une copie de toutes les saisies est enregistrée automatiquement dans ce navigateur.</p><p>Elle permet de retrouver la dernière version après une erreur : saisie supprimée par mégarde, mois écrasé, mauvaise restauration (Réglages → Restaurer cette sauvegarde).</p><p>Elle ne protège pas d'un navigateur vidé : pour cela, l'enregistrement d'un fichier est proposé tous les 15 jours.</p><p class='note'>Sans sauvegarde automatique : rappel à chaque fermeture pour sauvegarder la session. Modifiable dans Réglages → Options.</p>","Activer","Non, rappel à la fermeture");st.autoSave=ok;save();toast(ok?"Sauvegarde automatique activée":"Rappel de sauvegarde à chaque fermeture");return}
  if(st.autoSave===false&&unsaved()){if(await ask("Session non sauvegardée","<p>Des saisies de la dernière session ne sont pas encore dans un fichier de sauvegarde.</p><p>Enregistrer un fichier maintenant ?</p>","Enregistrer"))quickSave();return}
  if(st.autoSave===true){const last=+st.lastBackup||0;if(!last||Date.now()-last>=15*DAY){if(await ask("Sauvegarde","<p>"+(last?`Dernière sauvegarde en fichier il y a ${Math.floor((Date.now()-last)/DAY)} jours.`:"Aucune sauvegarde en fichier pour l'instant.")+"</p><p>Enregistrer un fichier maintenant ?</p>","Enregistrer"))quickSave()}}}
/* Navigation privée : détection approchée */
async function detectPrivate(){if(DESK)return false;try{
  if(/Chrome|Chromium|Edg/.test(navigator.userAgent)&&navigator.storage&&navigator.storage.estimate){const q=(await navigator.storage.estimate()).quota||0;const lim=performance.memory?performance.memory.jsHeapSizeLimit:1073741824;if(q&&q<Math.min(lim*2,1.3e9))return true}
  if(!framed&&/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg/.test(navigator.userAgent)&&navigator.storage&&navigator.storage.getDirectory){try{await navigator.storage.getDirectory()}catch(e){if(/unknown transient/i.test(String(e&&e.message)))return true}}
 }catch(e){}return false}
$("privOk").addEventListener("click",()=>{$("privBar").hidden=true;try{sessionStorage.setItem(KEY+"-priv","1")}catch(e){}});
detectPrivate().then(pv=>{let seen=false;try{seen=sessionStorage.getItem(KEY+"-priv")==="1"}catch(e){}if(pv&&!seen)$("privBar").hidden=false});

/* Infos détaillées : case dans le bandeau */
const openMore=()=>{if(st.detail)document.querySelectorAll("details.more").forEach(d=>d.open=true)};
function applyDetail(){document.body.classList.toggle("detail",!!st.detail);$("dtlChk").checked=!!st.detail;openMore()}
new MutationObserver(openMore).observe(document.body,{childList:true,subtree:true});
$("dtlChk").addEventListener("change",e=>{st.detail=e.target.checked;save();applyDetail()});
applyDetail();

/* Avertissement à chaque ouverture */
$("wDate").textContent=P().date;
const openWarn=()=>{$("warnHide").checked=!!st.hideWarn;try{$("warn").showModal()}catch(e){$("warn").setAttribute("open","")}};
$("warnOk").addEventListener("click",()=>{if($("warnHide").checked){st.hideWarn=true;save()}$("warn").close()});
$("pWarn").addEventListener("change",()=>{st.hideWarn=!$("pWarn").checked;save();toast(st.hideWarn?"L'avertissement ne s'affichera plus à l'ouverture":"L'avertissement s'affichera à chaque ouverture")});
$("infoBtn").addEventListener("click",openWarn);
$("helpBtn").addEventListener("click",()=>{try{$("help").showModal()}catch(e){$("help").setAttribute("open","")}});
$("helpOk").addEventListener("click",()=>$("help").close());

if(!st.par.manual){const ob=officialBar();if((ob.version||"")>(st.par.version||""))st.par=ob}
$("withInc").checked=!!st.withInc;$("showPrev").checked=!!st.showPrev;
/* ===================== Mon fichier personnel : import tel quel, export sur le même modèle ===================== */
const IMP_F=[["date","Date du contrat",1],["emp","Employeur",0],["metier","Métier",0],["annexe","Annexe",0],["cach","Cachets",0],["serv","Services",0],["heu","Heures",0],["tot","Total d'heures",0],["brut","Salaire brut",0],["net","Salaire net",0]];
const IMP_SYN={date:["date","date contrat","date de debut","debut","date debut","jour","date du contrat","du","date de fin","fin","date fin","periode"],emp:["employeur","structure","compagnie","cie","production","producteur","societe","client","organisme","theatre","lieu","entreprise"],metier:["metier","poste","fonction","emploi","role","intitule"],annexe:["annexe","regime"],cach:["cachet","cachets","nb cachets","nombre de cachets","nbre cachets"],serv:["service","services","nb services","nombre de services"],heu:["heures","heure","nb heures","nombre d heures","nbre heures","heures travaillees","h"],tot:["total heures","total h","heures totales","total d heures","total","heures retenues"],brut:["brut","salaire brut","montant brut","remuneration brute","brut total","total brut"],net:["net","salaire net","net a payer","montant net","net paye","net total"]};
const normH=t=>String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g," ").trim();
let impW=null; /* {wb,ext,name,buf,sheets} pendant l'import */
function cleanImp(o){if(!o||typeof o!=="object")return null;const map={};for(const [k] of IMP_F){const v=o.map&&o.map[k];if(Number.isInteger(v)&&v>=0&&v<500)map[k]=v}
  return{name:String(o.name||"").slice(0,120),ext:["xlsx","xls","ods","csv"].includes(o.ext)?o.ext:"xlsx",sheet:String(o.sheet||"").slice(0,80),head:Math.max(1,Math.min(+o.head||1,1000)),c0:Math.max(0,+o.c0||0),map,sep:o.sep===";"||o.sep==="\t"?o.sep:",",dfmt:["date","dmy","iso"].includes(o.dfmt)?o.dfmt:"date",ann:o.ann&&typeof o.ann==="object"?{"8":String(o.ann["8"]||"").slice(0,30),"10":String(o.ann["10"]||"").slice(0,30)}:{},at:+o.at||0,last:Math.max(0,+o.last||0),rows:Array.isArray(o.rows)?o.rows.filter(n=>Number.isInteger(n)&&n>0).slice(0,10000):[]}}
const numOf=v=>{if(v==null||v==="")return 0;if(typeof v==="number")return isFinite(v)?v:0;const t=String(v).replace(/[\s €]/g,"").replace(/h$/i,"");if(!t)return 0;const n=+(/,\d{1,2}$/.test(t)?t.replace(/\./g,"").replace(",","."):t.replace(/,/g,""));return isFinite(n)?n:0};
function dateOf(v){if(v instanceof Date&&!isNaN(v))return S(Date.UTC(v.getFullYear(),v.getMonth(),v.getDate()));
  if(typeof v==="number"&&v>20000&&v<80000){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5);return S(d.getTime())}
  const t=String(v==null?"":v).trim();let m=t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);if(m){let y=+m[3];if(y<100)y+=2000;return valid(y,+m[2],+m[1])}
  m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return valid(+m[1],+m[2],+m[3]);return null;
  function valid(y,mo,d){if(mo<1||mo>12||d<1||d>31||y<1990||y>2100)return null;return `${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`}}
function annOf(v){const t=normH(v);if(!t)return null;if(/(^|\D)8(\D|$)|tech/.test(t))return"8";if(/(^|\D)10(\D|$)|artis/.test(t))return"10";return null}
async function impRead(file){const ext=(file.name.split(".").pop()||"").toLowerCase();if(!["xlsx","xls","ods","csv"].includes(ext)){toast("Format non reconnu (xlsx, xls, ods ou csv)");return}
  if(file.size>15e6){toast("Fichier trop lourd (15 Mo au plus)");return}
  if(!window.XLSX){try{await loadLib("xlsx.full.min.js")}catch(e){}}if(!window.XLSX){toast("Module de lecture non chargé");return}
  const buf=new Uint8Array(await file.arrayBuffer());let wb,sep=",";
  try{if(ext==="csv"){const txt=new TextDecoder(/�/.test(new TextDecoder().decode(buf.slice(0,4000)))?"windows-1252":"utf-8").decode(buf);const first=txt.split(/\r?\n/).slice(0,5).join("\n");sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?";":(first.match(/\t/g)||[]).length>(first.match(/,/g)||[]).length?"\t":",";wb=XLSX.read(txt,{type:"string",FS:sep,raw:true})}
    else wb=XLSX.read(buf,{type:"array",cellDates:true})}catch(e){toast("Fichier illisible");return}
  impW={wb,ext,name:file.name,buf,sep};$("impSheet").innerHTML=wb.SheetNames.map(n=>`<option>${esc(n)}</option>`).join("");
  /* feuille la plus probable : celle qui a le plus de titres reconnus */
  let best=wb.SheetNames[0],bs=-1;for(const n of wb.SheetNames){const g=impGuess(n);if(g.score>bs){bs=g.score;best=n}}
  $("impSheet").value=best;impSheet(true);$("impBox").hidden=false;$("impBox").scrollIntoView({block:"nearest"})}
function impRows(name){const ws=impW.wb.Sheets[name];if(!ws||!ws["!ref"])return{rows:[],r0:0,c0:0};const rg=XLSX.utils.decode_range(ws["!ref"]);
  return{rows:XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:true,defval:null}),r0:rg.s.r,c0:rg.s.c}}
function impGuess(name){const {rows}=impRows(name);let best={score:0,head:0,map:{}};
  for(let r=0;r<Math.min(rows.length,20);r++){const map={},used=new Set();let score=0;
    for(const [k] of IMP_F){let bi=-1,bq=0;(rows[r]||[]).forEach((c,ci)=>{if(used.has(ci))return;const h=normH(c);if(!h)return;const syn=IMP_SYN[k];let q=syn.includes(h)?3:syn.some(x=>x.length>2&&(h.startsWith(x+" ")||h.endsWith(" "+x)||h.includes(" "+x+" ")))?2:0;
      if(k==="heu"&&/total/.test(h))q=0;if(k==="tot"&&!/total|retenu/.test(h))q=0;if(k==="date"&&/naiss/.test(h))q=0;if(q>bq){bq=q;bi=ci}});if(bi>=0){map[k]=bi;used.add(bi);score+=bq}}
    if(score>best.score)best={score,head:r,map}}return best}
function impSheet(auto){const name=$("impSheet").value;const g=impGuess(name);impW.sheet=name;if(auto||!impW.map){impW.head=g.head;impW.map=g.map}$("impHead").value=impW.head+1;impMapUI();impPreview()}
function impMapUI(){const {rows}=impRows(impW.sheet);const hdr=rows[impW.head]||[];const n=Math.max(hdr.length,...rows.slice(impW.head,impW.head+30).map(r=>(r||[]).length));
  const opts=k=>`<option value="">—</option>`+Array.from({length:n},(_,ci)=>`<option value="${ci}"${impW.map[k]===ci?" selected":""}>${esc(XLSX.utils.encode_col(ci))} · ${esc(String(hdr[ci]==null?"":hdr[ci]).slice(0,30))}</option>`).join("");
  $("impMap").innerHTML=IMP_F.map(([k,l,req])=>`<label class="f">${l}${req?" *":""}<select data-k="${k}">${opts(k)}</select></label>`).join("")}
function impParse(){const {rows,r0}=impRows(impW.sheet);const m=impW.map,out=[],skip=[];
  const g=(r,k)=>m[k]!=null?(r||[])[m[k]]:null;
  for(let r=impW.head+1;r<rows.length;r++){const row=rows[r]||[];if(row.every(c=>c==null||c===""))continue;
    if(row.some(c=>typeof c==="string"&&/^\s*(sous[- ]?)?total/i.test(c))){skip.push(r);continue}
    const date=dateOf(g(row,"date"));const cach=numOf(g(row,"cach")),serv=numOf(g(row,"serv")),heu=numOf(g(row,"heu")),tot=numOf(g(row,"tot")),brut=numOf(g(row,"brut")),net=numOf(g(row,"net"));
    if(!date||(cach+serv+heu+tot+brut+net)<=0){skip.push(r);continue}
    const met=String(g(row,"metier")??"").trim();const fm=met?findMet(met):null;
    const a=annOf(g(row,"annexe"))||(fm&&fm.a)||(cach>0&&heu===0&&serv===0?"10":null)||st.profile.annexeDef||"10";
    const it={id:uid(),date,type:"travail",annexe:a,cach,serv,hq:heu,hps:+st.profile.hps||4,qty:0,emp:String(g(row,"emp")??"").trim().slice(0,80),metier:String(g(row,"metier")??"").trim().slice(0,120),inc:false,total:null,row:r0+r+1};
    if(cach+serv+heu===0&&tot>0)it.hq=tot;
    if(brut>0)it.sal=Math.round(brut*100)/100;else if(net>0){it.sal=n2b(net);it.salMode="net";it.salIn=net}else it.sal=0;
    it.impSig=impSig(it);out.push(it)}
  return{items:out,skip}}
const impSig=i=>JSON.stringify([i.date,i.emp||"",i.metier||"",i.annexe,+i.cach||0,+i.serv||0,+i.hq||0,Math.round((+i.sal||0)*100)]);
function impPreview(){const {items,skip}=impParse();const ok=impW.map.date!=null;
  $("impSum").innerHTML=ok?`<b>${items.length} contrat${items.length>1?"s":""}</b> reconnu${items.length>1?"s":""} · ${skip.length} ligne${skip.length>1?"s":""} ignorée${skip.length>1?"s":""} (titres, totaux, lignes vides ou incomplètes) · ${hh(items.reduce((a,i)=>a+hoursOf(i),0))} au total`:"<b>Colonne de date à indiquer.</b>";
  $("impPrev").innerHTML=`<thead><tr><th>Ligne</th><th>Date</th><th>Employeur</th><th>Annexe</th><th class="n">Heures</th><th class="n">Brut</th></tr></thead><tbody>${items.slice(0,12).map(i=>`<tr><td>${i.row}</td><td>${fmtD(i.date)}</td><td>${esc(i.emp)}</td><td>${i.annexe}</td><td class="n">${hh(hoursOf(i))}</td><td class="n">${i.sal?eur(i.sal)+(i.salMode==="net"?" (depuis net)":""):"–"}</td></tr>`).join("")}${items.length>12?`<tr><td colspan="6" class="note">… et ${items.length-12} autres</td></tr>`:""}</tbody>`;
  $("impGo").disabled=!ok||!items.length;$("impGo").textContent=`Importer ${items.length} contrat${items.length>1?"s":""}`}
async function impGo(){const {items}=impParse();if(!items.length)return;
  const rep=$("impReplace").checked;if(rep&&st.items.length&&!st.sample&&!await ask("Remplacer les saisies actuelles ?",`${st.items.length} saisies actuelles remplacées par ${items.length} contrats du fichier.`,"Remplacer"))return;
  /* format d'origine : séparateur CSV, format des dates, écriture de l'annexe */
  const {rows}=impRows(impW.sheet);let dfmt="date";const dc=impW.map.date;const sample=rows.slice(impW.head+1).map(r=>(r||[])[dc]).find(v=>v!=null&&v!=="");
  if(typeof sample==="string")dfmt=/^\d{4}-/.test(sample)?"iso":"dmy";
  const ann={};if(impW.map.annexe!=null)for(const r of rows.slice(impW.head+1)){const v=(r||[])[impW.map.annexe];const a=annOf(v);if(a&&!ann[a])ann[a]=String(v)}
  const {c0}=impRows(impW.sheet);
  st.imp={name:impW.name,ext:impW.ext,sheet:impW.sheet,head:impW.head+1,c0,map:{...impW.map},sep:impW.sep,dfmt,ann,at:Date.now(),last:Math.max(...items.map(i=>i.row)),rows:items.map(i=>i.row)};
  try{await idb("readwrite",o=>o.put(impW.buf,"importFile"))}catch(e){toast("Modèle non mémorisé (stockage du navigateur indisponible) : export sur le modèle impossible");st.imp=null}
  if(rep||st.sample){st.items=items;st.sample=false}else st.items.push(...items);
  impW=null;$("impBox").hidden=true;$("impFile").value="";change();renderImp();toast(`${items.length} contrats importés`)}
function renderImp(){const m=st.imp;$("impExport").hidden=!m;$("impForget").hidden=!m;
  $("impInfo").innerHTML=m?`Modèle mémorisé : <b>${esc(m.name)}</b>, feuille « ${esc(m.sheet)} » (import du ${new Date(m.at).toLocaleDateString("fr-FR")}).`:""}
/* écriture d'une valeur dans le format d'origine */
function impVal(k,i){const m=st.imp;switch(k){
  case"date":return m.dfmt==="date"?new Date(Date.UTC(+i.date.slice(0,4),+i.date.slice(5,7)-1,+i.date.slice(8,10),12)):m.dfmt==="iso"?i.date:`${i.date.slice(8,10)}/${i.date.slice(5,7)}/${i.date.slice(0,4)}`;
  case"emp":return i.emp||"";case"metier":return i.metier||"";
  case"annexe":{const s=m.ann[i.annexe];if(s)return s;const o=m.ann[i.annexe==="8"?"10":"8"];return o?o.replace(/10|8/,i.annexe):+i.annexe}
  case"cach":return +i.cach||null;case"serv":return +i.serv||null;case"heu":return +i.hq||null;case"tot":return hoursOf(i)||null;
  case"brut":return Math.round((+i.sal||0)*100)/100;case"net":return i.salMode==="net"&&i.salIn?+i.salIn:Math.round((+i.sal||0)*netRate()*100)/100}}
function impPlan(){const m=st.imp;const work=st.items.filter(i=>i.type==="travail"&&!i.src);
  const keep=new Set(work.filter(i=>i.row).map(i=>i.row));
  const upd=work.filter(i=>i.row&&i.impSig!==impSig(i)),add=work.filter(i=>!i.row).sort((a,b)=>a.date<b.date?-1:1);
  return{upd,add,keep}}
function impInfoRows(){const c=compute(false,false),p=c.p;const an=pickAnn(c.AN.sure);const aj=c.NHT.sure&&c.tot.ok>=507?ajOf(c.SR.sure,c.NHT.sure,an):null;
  return[["Heures intermittence — informations ajoutées"],["Export du",fmtD(TODAY)],[],["Période suivie",`${fmtD(addD(p.start,1))} au ${fmtD(p.end)}`],["Heures faites (sûres)",c.tot.ok],["Heures prévues",c.tot.prev],["Reste pour 507 h",Math.max(0,507-c.tot.ok)],["Annexe estimée",an],["Allocation journalière estimée (brut)",aj?Math.round(aj*100)/100:"507 h non atteintes"],[],["Simulateur : montants indicatifs. Seule la notification France Travail fait foi."],[],["Date","Employeur","Métier","Annexe","Cachets","Services","Heures","Total heures","Salaire brut","Origine"],
    ...st.items.filter(i=>!st.sample).sort((a,b)=>a.date<b.date?-1:1).map(i=>[fmtD(i.date),i.emp||"",i.metier||"",i.annexe,+i.cach||0,+i.serv||0,+i.hq||0,hoursOf(i),Math.round((+i.sal||0)*100)/100,i.row?"ligne "+i.row+" du fichier":"ajouté dans l'appli"])]}
async function impExport(){const m=st.imp;if(!m)return;let buf=null;try{buf=await idb("readonly",o=>o.get("importFile"))}catch(e){}
  if(!buf){toast("Fichier modèle introuvable : réimporter le fichier");return}
  const {upd,add,keep}=impPlan();const base=m.name.replace(/\.[^.]+$/,"");const outName=`${base}-mis-a-jour-${TODAY}.${m.ext==="csv"?"csv":m.ext==="xlsx"?"xlsx":m.ext}`;
  const removed=(m.rows||[]).filter(r=>!keep.has(r));
  try{
    if(m.ext==="xlsx"){if(!window.ExcelJS){try{await loadLib("exceljs.min.js")}catch(e){}}if(!window.ExcelJS)throw new Error("excel");
      const wb=new ExcelJS.Workbook();await wb.xlsx.load(buf.buffer?buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength):buf);const ws=wb.getWorksheet(m.sheet);if(!ws)throw new Error("feuille");
      const put=(r,i)=>{for(const [k] of IMP_F){const ci=m.map[k];if(ci==null)continue;const cell=ws.getRow(r).getCell(ci+1);if(cell.formula||cell.sharedFormula)continue;cell.value=impVal(k,i)}};
      for(const i of upd)put(i.row,i);
      let r=m.last;for(const i of add){r++;ws.insertRow(r,[],"i");put(r,i)}
      for(const rr of removed.sort((a,b)=>b-a))ws.spliceRows(rr,1);
      const old=wb.getWorksheet("Heures intermittence");if(old)wb.removeWorksheet(old.id);
      const wi=wb.addWorksheet("Heures intermittence");impInfoRows().forEach(rw=>wi.addRow(rw));wi.getRow(1).font={bold:true,size:13};wi.getColumn(1).width=38;for(let c=2;c<=10;c++)wi.getColumn(c).width=16;
      const out=await wb.xlsx.writeBuffer();await impFinish(outName,new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),upd.length,add.length,removed.length)}
    else{if(!window.XLSX){try{await loadLib("xlsx.full.min.js")}catch(e){}}
      let wb;if(m.ext==="csv"){const txt=new TextDecoder(/�/.test(new TextDecoder().decode(buf.slice(0,4000)))?"windows-1252":"utf-8").decode(buf);wb=XLSX.read(txt,{type:"string",FS:m.sep,raw:true})}else wb=XLSX.read(buf,{type:"array",cellDates:true});
      const ws=wb.Sheets[m.sheet];const rg=XLSX.utils.decode_range(ws["!ref"]);const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:true,defval:null});
      const idx=r=>r-1-rg.s.r;const put=(r,i)=>{const a=aoa[idx(r)]=aoa[idx(r)]||[];for(const [k] of IMP_F){const ci=m.map[k];if(ci==null)continue;let v=impVal(k,i);if(v instanceof Date&&m.ext==="csv")v=`${i.date.slice(8,10)}/${i.date.slice(5,7)}/${i.date.slice(0,4)}`;a[ci]=v}};
      for(const i of upd)put(i.row,i);let r=m.last;for(const i of add){r++;aoa.splice(idx(r),0,[]);put(r,i)}
      for(const rr of removed.sort((a,b)=>b-a))aoa.splice(idx(rr),1);
      const nws=XLSX.utils.aoa_to_sheet(aoa,{cellDates:true,origin:XLSX.utils.encode_cell({r:rg.s.r,c:rg.s.c})});if(ws["!cols"])nws["!cols"]=ws["!cols"];wb.Sheets[m.sheet]=nws;
      if(m.ext==="csv"){let csv=XLSX.utils.sheet_to_csv(nws,{FS:m.sep,blankrows:true});if(m.sep!==",")csv=csv.replace(/(^|[;\t])"(-?\d+)\.(\d+)"(?=[;\t]|$)/gm,"$1$2,$3");await impFinish(outName,"﻿"+csv,upd.length,add.length,removed.length)}
      else{if(wb.SheetNames.includes("Heures intermittence")){delete wb.Sheets["Heures intermittence"];wb.SheetNames=wb.SheetNames.filter(n=>n!=="Heures intermittence")}
        XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(impInfoRows()),"Heures intermittence");
        const out=XLSX.write(wb,{type:"array",bookType:m.ext==="xls"?"biff8":"ods"});await impFinish(outName,new Blob([out]),upd.length,add.length,removed.length)}}
  }catch(e){toast("Export impossible sur ce modèle : export Excel classique disponible")}}
async function impFinish(name,data,u,a,d){const r=await saveFile(name,data);if(r==="ok")toast(`Export : ${u} ligne${u>1?"s":""} modifiée${u>1?"s":""}, ${a} ajoutée${a>1?"s":""}, ${d} retirée${d>1?"s":""}`)}
$("impFile").addEventListener("change",e=>{const f=e.target.files[0];if(f)impRead(f)});
$("impSheet").addEventListener("change",()=>impSheet(true));
$("impHead").addEventListener("change",()=>{const v=Math.max(1,+$("impHead").value||1);impW.head=v-1;impW.map=impGuessAt(impW.sheet,impW.head);impMapUI();impPreview()});
function impGuessAt(name,h){const {rows}=impRows(name);const map={},used=new Set();for(const [k] of IMP_F){(rows[h]||[]).forEach((c,ci)=>{if(map[k]!=null||used.has(ci))return;const t=normH(c);if(t&&IMP_SYN[k].includes(t)){map[k]=ci;used.add(ci)}})}return map}
$("impMap").addEventListener("change",e=>{const k=e.target.dataset.k;if(!k)return;const v=e.target.value;if(v==="")delete impW.map[k];else impW.map[k]=+v;impPreview()});
$("impCancel").addEventListener("click",()=>{impW=null;$("impBox").hidden=true;$("impFile").value=""});
$("impGo").addEventListener("click",impGo);
$("impExport").addEventListener("click",impExport);
$("impForget").addEventListener("click",async()=>{if(!await ask("Oublier le modèle ?","Les saisies restent. Export sur le modèle indisponible jusqu'au prochain import.","Oublier"))return;st.imp=null;try{await idb("readwrite",o=>o.delete("importFile"))}catch(e){}change();renderImp()});

/* ===================== Version logiciel (Windows, Tauri) =====================
   Enregistrement automatique dans un dossier choisi (par défaut Documents › Heures intermittence),
   copies datées, liens ouverts dans le navigateur, mise à jour automatique signée. */
const DSUB="Heures intermittence",DFILE="sauvegarde-heures-intermittence.json",DKEEP=10,DKEY=KEY+"-dossier";
let deskT=null,deskAt=0,deskErr=false,deskDir=null;
async function deskDefault(){return T.path.join(await T.path.documentDir(),DSUB)}
async function deskGetDir(){if(deskDir)return deskDir;let d=null;try{d=localStorage.getItem(DKEY)}catch(e){}deskDir=d||await deskDefault();return deskDir}
const dj=async(...a)=>T.path.join(await deskGetDir(),...a);
async function deskEnsure(){await T.fs.mkdir(await dj("Copies"),{recursive:true})}
const deskShow=async()=>{const d=await deskGetDir();const def=await deskDefault();return d===def?"Documents › "+DSUB:d};
async function deskSave(name,data){
  try{await deskEnsure();const path=await dj(name);
    if(typeof data==="string")await T.fs.writeTextFile(path,data);
    else{const buf=data instanceof Blob?new Uint8Array(await data.arrayBuffer()):data instanceof ArrayBuffer?new Uint8Array(data):data;await T.fs.writeFile(path,buf)}
    toast("Enregistré : "+(await deskShow())+" › "+name);return"ok"}
  catch(e){toast("Enregistrement impossible dans le dossier choisi (Réglages › Données)");return"fail"}}
async function deskWrite(){if(!DESK||st.sample)return;
  try{await deskEnsure();const data=backup();await T.fs.writeTextFile(await dj(DFILE),data);
    await T.fs.writeTextFile(await dj("Copies","sauvegarde-"+TODAY+".json"),data);
    try{const l=(await T.fs.readDir(await dj("Copies"))).map(e=>e.name).filter(n=>/^sauvegarde-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
      for(const n of l.slice(0,Math.max(0,l.length-DKEEP)))await T.fs.remove(await dj("Copies",n))}catch(e){}
    deskAt=Date.now();deskErr=false;st.lastBackup=deskAt;st.backupSig=dataSig();save();markSave();renderMsgs()}
  catch(e){deskErr=true}renderDesk()}
function deskSched(){if(!DESK)return;clearTimeout(deskT);deskT=setTimeout(deskWrite,700)}
async function renderDesk(){if(!DESK)return;const show=await deskShow();
  $("deskPath").textContent=show;
  $("deskInfo").innerHTML=deskErr?"<b>Enregistrement impossible.</b> Dossier accessible ? (clé USB retirée, dossier supprimé…)":deskAt?`Dernier enregistrement : ${new Date(deskAt).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}`:"Enregistrement à la prochaine modification."}
async function deskOpenDir(){try{await deskEnsure();await T.opener.openPath(await deskGetDir())}catch(e){toast("Dossier : "+(await deskShow()))}}
async function deskChooseDir(){let picked=null;
  try{picked=await T.dialog.open({directory:true,multiple:false,defaultPath:await deskGetDir(),title:"Dossier de sauvegarde"})}catch(e){toast("Choix du dossier impossible");return}
  if(!picked)return;picked=Array.isArray(picked)?picked[0]:picked;
  const target=/[\\/]Heures intermittence$/i.test(picked)?picked:await T.path.join(picked,DSUB);
  const exists=await T.fs.exists(await T.path.join(target,DFILE)).catch(()=>false);
  deskDir=target;try{localStorage.setItem(DKEY,target)}catch(e){}
  if(exists){const take=await ask("Sauvegarde déjà présente",`<p>Ce dossier contient déjà un fichier de sauvegarde.</p><p><b>Reprendre ce fichier</b> : données actuelles remplacées.<br><b>Garder les données actuelles</b> : le fichier du dossier est remplacé (une copie datée reste dans Copies).</p>`,"Reprendre ce fichier","Garder les données actuelles");
    if(take){try{restore(await T.fs.readTextFile(await T.path.join(target,DFILE)))}catch(e){toast("Fichier illisible")}}}
  await deskWrite();toast("Dossier de sauvegarde : "+(await deskShow()));renderDesk()}
async function deskResetDir(){try{localStorage.removeItem(DKEY)}catch(e){}deskDir=null;await deskWrite();toast("Dossier par défaut : Documents › "+DSUB);renderDesk()}
/* barème et soutien : en logiciel, lus en ligne sur le dépôt GitHub de l'appli (build-info.json écrit à la fabrication) */
let remoteBase=null;
async function remoteUrl(name){if(!DESK)return name;
  if(remoteBase===null){remoteBase="";try{const r=await fetch("build-info.json",{cache:"no-store"});if(r.ok){const b=await r.json();if(/^[\w.-]+\/[\w.-]+$/.test(b.repo||""))remoteBase="https://raw.githubusercontent.com/"+b.repo+"/main/appli/"}}catch(e){}}
  return remoteBase?remoteBase+name:name}
async function deskUpdate(){try{const u=await T.updater.check();if(!u)return;
  if(await ask("Nouvelle version disponible",`<p>Version <b>${esc(u.version)}</b> (version actuelle : ${esc(u.currentVersion||"")}).</p>${u.body?`<p class="note">${esc(u.body).slice(0,600)}</p>`:""}<p>Les données sont conservées.</p>`,"Mettre à jour","Plus tard")){
    toast("Téléchargement de la mise à jour…");await deskWrite();await u.downloadAndInstall();await T.process.relaunch()}}
  catch(e){}}
if(DESK){
  document.body.classList.add("desk");
  for(const id of ["installBar","privBar","restoreBar"]){const e=$(id);if(e)e.hidden=true}
  $("bDeskOpen").addEventListener("click",deskOpenDir);
  $("bDeskDir").addEventListener("click",deskChooseDir);
  $("bDeskReset").addEventListener("click",deskResetDir);
  /* liens externes (ressources, courriel) : navigateur ou messagerie de l'ordinateur */
  document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");if(!a)return;const h=a.getAttribute("href")||"";
    if(/^(https?:|mailto:|tel:)/i.test(h)){e.preventDefault();T.opener.openUrl(h).catch(()=>toast("Lien impossible à ouvrir"))}},true);
  /* reprise automatique : logiciel vide mais fichier présent (réinstallation, nouvel ordinateur avec le dossier) */
  (async()=>{try{if((!st.items.length||st.sample)&&await T.fs.exists(await dj(DFILE))){restore(await T.fs.readTextFile(await dj(DFILE)));toast("Données reprises depuis "+(await deskShow()))}else if(st.items.length&&!st.sample)deskWrite()}catch(e){}renderDesk()})();
  setTimeout(deskUpdate,4000);
}

setMonth(TODAY.slice(0,7));resetForm();prefillMonth();renderAll();route();if(!st.hideWarn){openWarn();$("warn").addEventListener("close",()=>setTimeout(autoSaveFlow,300),{once:true})}else setTimeout(autoSaveFlow,600);checkBar(false);checkSoutien();markSave();
}
