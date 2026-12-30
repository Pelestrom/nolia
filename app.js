'use strict';
(() => {
const P=Plan, {icon:I,product}=Visuals, $=s=>document.querySelector(s);
const bar=$('#bar'), view=$('#view'), dialog=$('#panel'), foot=$('#foot');
const STORAGE='nolia-v1', esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const dayNames=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
const longDays=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const dtFormats={};
function date(d,type='short'){
  if(!d)return '';
  const formats={full:{dateStyle:'full'},short:{day:'numeric',month:'short'},weekday:{weekday:'short',day:'numeric',month:'short'},long:{day:'numeric',month:'long',year:'numeric'},month:{month:'long',year:'numeric'},compact:{day:'numeric',month:'short',year:'numeric'}};
  return cap((dtFormats[type] ||= new Intl.DateTimeFormat('fr-FR',{...formats[type],timeZone:'UTC'})).format(new Date(d+'T00:00:00Z')));
}
const stamp=t=>new Date(t).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
const timeStr=t=>t?t.replace(':','\u00a0h\u00a0'):'Heure à choisir';
const hr=t=>!t?'':+t.slice(0,2)<12?'Matin':+t.slice(0,2)<18?'Après-midi':'Soir';
const periodIcon=t=>!t?'clock':+t.slice(0,2)<18?'sun':'moon';
const plural=(n,s,p=s+'s')=>n+' '+(n===1?s:p);
const freq=p=>p.step===1?'Tous les jours':'1 jour sur '+p.step;
const uid=()=>crypto.randomUUID?.()||'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const first=d=>d.slice(0,7)+'-01';
const options=(list,current)=>list.map(([val,label])=>`<option value="${esc(val)}" ${String(val)===String(current)?'selected':''}>${esc(label)}</option>`).join('');
const button=(a,body,cl='btn',label='',extra='')=>`<button type="button" class="${cl}" data-a="${esc(a)}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''} ${extra}>${body}</button>`;
const ib=(a,ic,label,cl='iconbtn')=>button(a,I(ic),cl,label);
const pill=(txt,cl='',ic='')=>`<span class="pill ${cl}">${ic?I(ic,16):''}${txt}</span>`;
const empty=(ic,title,body='')=>`<div class="empty">${I(ic,28)}<b>${title}</b>${body?'<p>'+body+'</p>':''}</div>`;
const head=(name,right='',n=null)=>`<div class="head"><h2>${name}${n!==null?'<span class="counter">'+n+'</span>':''}</h2>${right}</div>`;
const addBtn=()=>button('add',I('plus',19)+'Ajouter un soin','btn primary add','Ajouter un soin');
const desc=it=>esc([it.form===it.name?'':it.form,it.zone].filter(Boolean).join(' · '));
const entryPeriod=(it,d)=>{const log=data.log[P.sKey(it,d)];return log?.at===null?cap(log.reported):timeStr(it.time)};
const waiting=it=>it.pendingPhases&&!it.stop&&it.start;
const displayState=it=>it.stop?'ended':waiting(it)&&P.end(it)<today?'review':P.state(it,today);
const status=(it,d)=>data.log[P.sKey(it,d)]?.status;
const get=id=>data.items.find(x=>x.id===id);
const todayIt=()=>P.forDay(data,today);
let today=P.dateKey(),selected=today,month=first(today),filter='all',historyFilter='all',historyStatus='all',historyN=30;
let data=P.initial(),lastRaw=null,locked=false,toastTimer,formState=null,importCandidate=null,prevFocus=null;
let page='home';
const pages=[['home','Aujourd’hui','home'],['calendar','Calendrier','cal'],['care','Mes soins','bag'],['journal','Historique','history']];
const route=()=>pages.find(p=>p[0]===location.hash.slice(1))?.[0]||'home';
function toast(msg){
  const box=$('#snack');box.textContent=msg;box.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('show'),4600);
}
function warning(msg=''){
  $('#warning').innerHTML=msg?`<div class="wrap warntext">${I('alert')}<span>${esc(msg)}</span>${button('backup','Sauvegardes','textbtn')}</div>`:'';
}
function load(){
  try{
    lastRaw=localStorage.getItem(STORAGE);
    const existing=lastRaw===null?null:P.validate(JSON.parse(lastRaw));
    const current=StartProfile.apply(P,existing,today);
    if(current!==existing){
      P.validate(current);
      const raw=JSON.stringify(current);
      if(lastRaw!==localStorage.getItem(STORAGE))throw Error('conflict');
      if(existing&&current.archiveAvailable&&!localStorage.getItem(STORAGE+'-prior')){
        const record=JSON.stringify({app:'nolia',version:1,exportedAt:new Date().toISOString(),data:existing});
        localStorage.setItem(STORAGE+'-prior',record);
        if(localStorage.getItem(STORAGE+'-prior')!==record)throw Error('storage');
      }
      localStorage.setItem(STORAGE,raw);
      if(raw!==localStorage.getItem(STORAGE))throw Error('storage');
      lastRaw=raw;
    }
    data=current;
    locked=false;warning();
    if(data.reviewRequired&&current!==existing)toast('Certaines saisies existantes ont été conservées. Vérifie ton historique.');
  } catch(e){
    locked=true;
    warning('Impossible de lire le suivi local. Vérifie les autorisations du navigateur ou restaure une sauvegarde. Les modèles affichés ne sont pas ton historique.');
  }
}
function problem(text){
  const area=dialog.open && $('#err');
  if(area){area.textContent=text;area.hidden=false;area.scrollIntoView({block:'nearest'})}
  else toast(text);
}
function save(update,msg='',replace=false){
  if(locked&&!replace){problem('Stockage indisponible. Aucune modification enregistrée.');return false}
  try{
    if(localStorage.getItem(STORAGE)!==lastRaw){
      close();load();render();toast('Un autre onglet a modifié ton suivi. Vérifie les changements et réessaie.');return false;
    }
    const copy=JSON.parse(JSON.stringify(replace?update:data));
    if(!replace)update(copy);
    else copy.profileRevision=2;
    copy.rev=data.rev+1;
    P.validate(copy);
    const raw=JSON.stringify(copy);
    localStorage.setItem(STORAGE,raw);
    if(localStorage.getItem(STORAGE)!==raw)throw new Error('storage');
    data=copy;lastRaw=raw;locked=false;warning();
  }catch(e){
    const t='Échec de la sauvegarde. Vérifie les champs, l’espace disponible et les autorisations du navigateur.';
    problem(t);warning(t);return false;
  }
  close();render();if(msg)toast(msg);
  if(navigator.storage?.persist && data.rev===1)navigator.storage.persist().catch(()=>{});
  return true;
}
window.addEventListener('storage',e=>{
  if((e.key===STORAGE||!e.key)&&!dialog.open){ load();render();toast('Suivi actualisé depuis un autre onglet.') }
});
function open(title,html,wide=false){
  if(!dialog.open)prevFocus=document.activeElement;
  dialog.className=wide?'wide':'';
  dialog.innerHTML=`<div class="dlgHead"><h2 id="dlgTitle">${title}</h2>${ib('close','close','Fermer')}</div><div class="dlgContent">${html}<p class="error" id="err" role="alert" hidden></p></div>`;
  if(!dialog.open)dialog.showModal();
  document.body.classList.add('modalOpen');dialog.scrollTop=0;
  dialog.querySelector('.dlgHead button').focus({preventScroll:true});
}
function close(){
  if(dialog.open){dialog.close();if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true})}
  document.body.classList.remove('modalOpen');
  formState=null;importCandidate=null;
}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}});
function nav(){
  const dot=todayIt().some(it=>!status(it,today)&&it.time<=new Date().toTimeString().slice(0,5));
  bar.innerHTML=`<div class="wrap topbar">
    <a href="#home" class="brand" aria-label="Nolia, accueil"><img src="mark.svg" alt="">Nolia</a>
    <nav aria-label="Navigation principale">${pages.map(([id,txt,icon])=>`<a href="#${id}" ${page===id?'aria-current="page"':''}>${I(icon,20)}${txt}</a>`).join('')}</nav>
    <div class="tools">${ib('alerts','bell','Mes rappels','iconbtn topBell'+(dot?' dot':''))}<span class="vline"></span>
    ${button('profile','<span class="avatar">'+esc(data.name.charAt(0).toUpperCase())+'</span>'+I('down',17),'profile','Profil et sauvegardes')}</div>
    </div>`;
  foot.innerHTML=`${button('backup',I('lock',15)+'Données sur cet appareil','footbtn')}<span>${button('help','Aide','footbtn')}${button('backup','Sauvegardes','footbtn')}</span>`;
}
function banner(rows,drafts){
  const recorded=rows.filter(it=>status(it,today)==='done').length;
  const started=data.items.some(it=>['future','active'].includes(P.state(it,today)));
  const n=rows.length;
  const title=n?`<strong>${recorded} ${recorded>1?'soins validés':'soin validé'} sur ${n}</strong> aujourd’hui`:
    started?'Aucun soin prévu aujourd’hui.':drafts.length?'Choisis un soin pour commencer ton suivi.':'Ajoute un soin pour commencer un nouveau suivi.';
  return `<section class="banner"><div class="heroText"><div class="date">${I('cal',18)}${date(today,'full')}</div>
    <h1>${data.name==='Bienvenue'?'Bienvenue':'Bonjour, '+esc(data.name)}<svg class="spark" width="35" height="36" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#f5a639" stroke-width="3.7" stroke-linecap="round"><path d="M6 14 9 4m6 16 10-10m-4 19 12-3"/></g></svg></h1>
    <p>${title}</p>${n?`<div class="progress" role="progressbar" aria-label="Soins validés" aria-valuenow="${recorded}" aria-valuemax="${n}"><span style="width:${recorded/n*100}%"></span></div>`:''}
    </div></section>`;
}
function badge(it){
  if(it.genericWash&&!it.start)return pill('En attente','waiting','clock');
  if(it.mode==='weekly')return pill((it.days.length||2)+' fois / sem.','week','repeat');
  if(!it.time)return pill('Une fois / jour','daily','sun');
  return pill(hr(it.time),periodIcon(it.time),periodIcon(it.time));
}
function titleBlock(it,sub,action='detail:'+it.id){
  return button(action,product(it)+`<span class="labels"><strong>${esc(it.name)}</strong><small>${sub}</small></span>`,'identity');
}
function draftRow(it){
  return `<div class="row draft">${titleBlock(it,desc(it))}<div class="cadence">${badge(it)}</div>
  ${button('edit:'+it.id,'Démarrer','btn outline','Démarrer '+it.name)}</div>`;
}
function activeRow(it){
  const state=displayState(it),e=P.end(it),n=P.next(it,today,data.log);
  const statusTag=state==='review'?pill('À préciser','waiting'):state==='ended'?pill(it.stop?'Arrêté':'Terminé','daily'):state==='future'?pill('Planifié','moon'):pill('En cours','week');
  let sub=state==='review'?'Suite à confirmer':state==='ended'?'Fin le '+date(e,'compact'):n?(n===today?'Aujourd’hui':date(n,'weekday'))+' · '+timeStr(it.time):'Aucune autre date prévue';
  return `<div class="row active">${titleBlock(it,sub)}${statusTag}${ib('detail:'+it.id,'right','Détails de '+it.name)}</div>`;
}
function plannedRow(it,d){
  const st=status(it,d), key=it.id+':'+d;
  const n=st?P.next(it,P.maxDate(today,P.plus(d,1)),data.log):'';
  const end=P.end(it),stage=P.stages(it).find(s=>s.from<=d&&s.to>=d);
  const progress='Jour '+(P.diff(d,it.start)+1)+(end?' sur '+(P.diff(end,it.start)+1):'')+(waiting(it)?' · Phase 1':stage&&it.parts.length>1?' · Phase '+stage.index+'/'+it.parts.length:'');
  const sub=[entryPeriod(it,d),it.zone].filter(Boolean).map(esc).join(' · ')+'<small class="stepInfo">'+progress+'</small>';
  return `<div class="row scheduled ${st||''}">${titleBlock(it,sub+(st?'<small class="next">'+(n?'Suivant · '+date(n,'weekday'):waiting(it)?'Suite à confirmer':'Aucune autre date à venir')+'</small>':'') )}
    <div class="rowActions">${st?button('log:'+key,(st==='done'?I('check',17)+'Validé':'Non fait'),'btn result '+st,'Corriger le statut de '+it.name):
      d>today?pill('Prévu','daily'):`${it.timer&&d===today?ib('time:'+it.id,'timer','Minuteur de '+it.name):''}${button('done:'+key,I('check',17)+'Valider','btn primary','Valider '+it.name)}`}
      ${ib('log:'+key,'more','Options pour '+it.name)}</div></div>`;
}
function nextList(){
  const sorted=data.items.map(it=>({it,d:P.next(it,P.plus(today,1),data.log)})).filter(v=>v.d).sort((a,b)=>a.d.localeCompare(b.d)||P.sortTime(a.it,b.it));
  if(!sorted.length)return '';
  return `<section class="card">${head('À venir',button('calendar','Calendrier','textbtn'))}${sorted.map(({it,d})=>`<div class="row active">${titleBlock(it,date(d,'weekday')+' · '+timeStr(it.time))}${badge(it)}${ib('detail:'+it.id,'right','Détails de '+it.name)}</div>`).join('')}</section>`;
}
function calendar(big=false){
  const start=P.monday(month),end=P.plus(P.month(month,1),-1);
  const cells=Math.ceil((P.diff(end,start)+1)/7)*7;
  let lines='';
  for(let j=0;j<cells;j++){
    const d=P.plus(start,j),rows=P.forDay(data,d),num=Number(d.slice(-2)),done=rows.filter(it=>status(it,d)==='done').length;
    const muted=d<month||d>end;
    const style=rows.length?done===rows.length?'finished':d<today?'unlogged':'planned':'';
    const isSel=big&&d===selected;
    lines+=button('day:'+d,`<span>${num}</span>${rows.length?(big?'<small>'+done+'/'+rows.length+'</small>':'<i></i>'):''}`,
      `day ${muted?'muted':''} ${d===today?'now':''} ${isSel?'selected':''} ${style}`,
      date(d,'full')+ (rows.length?', '+done+' sur '+rows.length+(done===1?' validé':' validés'):'') , `${d===today?'aria-current="date"':''} ${big?'aria-pressed="'+isSel+'"':''} ${d<'2000-01-01'||d>'2099-12-31'?'disabled':''}`);
  }
  return `<section class="card cal ${big?'large':''}">${head(date(month,'month'),`<div class="calControls">${ib('prev','left','Mois précédent')}${ib('next','right','Mois suivant')}</div>`)}
  <div class="gridDays">${dayNames.map(s=>'<b>'+s+'</b>').join('')}${lines}</div>
  ${big||data.items.some(it=>it.start)?'<div class="legend"><span><i></i>Prévu</span><span><i></i>Validé</span><span><i></i>Incomplet</span></div>':''}
  ${first(today)!==month||(big&&today!==selected)?button('backtoday','Revenir à aujourd’hui','textbtn backtoday'):''}</section>`;
}
function reminderCard(){
  const on=data.reminders;
  return `<section class="card rem"><div class="remTitle"><div class="remIcon">${I('bell',22)}</div><h2>Rappels</h2>${button('switch','<span></span>','switch'+(on?' on':''),'Rappels dans l’application',`role="switch" aria-checked="${on}"`)}</div>
  <p>${on?'Un rappel s’affiche à l’heure prévue si Nolia est ouverte.':'Les rappels dans Nolia sont désactivés.'}</p>${button('alerts','Gérer mes rappels','textbtn')}</section>`;
}
function pendingList(){
  const items=data.items.filter(waiting);
  if(!items.length)return '';
  return `<section class="card explainer pending"><h2>Suite du traitement</h2>
    <p>Pour passer à un soir sur deux, puis à un soir sur trois, confirme le premier soir de chaque phase et la dernière durée. Seule la phase actuelle est programmée.</p>
    ${items.map(it=>`<div class="pendingRow"><div><b>${esc(it.name)}</b><small>Phase 1 jusqu’au ${date(P.end(it),'compact')}</small></div>${button('continue:'+it.id,'Compléter','btn outline','Compléter les phases de '+it.name)}</div>`).join('')}</section>`;
}
function home(){
  const rows=todayIt(),drafts=data.items.filter(it=>!it.start),isStarted=data.items.some(it=>['future','active'].includes(P.state(it,today)));
  return banner(rows,drafts)+`<div class="layout"><div class="stack">
    ${isStarted?`<section class="card">${head('Soins du jour',button('note:'+today,I('note',18)+' Ma note','textbtn'),rows.length)}
    ${rows.map(it=>plannedRow(it,today)).join('')||empty('cal','Journée sans soin prévu','Tes prochaines dates figurent dans le calendrier.')}
    ${data.notes[today]?'<p class="journalNote">'+esc(data.notes[today])+'</p>':''}</section>`:''}
    ${pendingList()}${nextList()}
    ${drafts.length||!isStarted?`<section class="card draftList">${head('Soins à démarrer',addBtn(),drafts.length)}
    ${drafts.map(draftRow).join('')||empty('bag','Aucun soin en attente','Tu peux créer une fiche ou reprendre un suivi depuis Mes soins.')}</section>`:''}
    </div><aside class="stack">${calendar()}${reminderCard()}${backupMini()}</aside></div>`;
}
function backupMini(){
  return button('backup',I('shield',22)+'<span><b>Sauvegarde locale</b><small>Exporter ou importer mes données</small></span>'+I('right',17),'card backupMini');
}
function pageTitle(title,actions=''){
  return `<div class="pageTitle"><h1>${title}</h1>${actions}</div>`;
}
function calendarPage(){
  const rows=P.forDay(data,selected);
  return pageTitle('Calendrier',button('alerts',I('bell',18)+'Rappels','btn outline'))+
    `<div class="layout calendarPage"><div>${calendar(true)}</div><aside class="stack">
    <section class="card dayPlan">${head(date(selected,'weekday'),'',rows.length)}
    ${rows.map(it=>plannedRow(it,selected)).join('')||empty('cal','Aucun soin prévu') }
    </section>${selected<=today?`<section class="card dayNote">${head('Note du jour',ib('note:'+selected,'edit','Modifier la note'))}${data.notes[selected]?'<p class="journalNote">'+esc(data.notes[selected])+'</p>':button('note:'+selected,I('plus',16)+'Ajouter une note','textbtn')}</section>`:''}</aside></div>`;
}
function care(){
  const sets=[['all','Tous'],['active','En cours'],['future','Planifiés'],['draft','À démarrer'],...(data.items.some(i=>displayState(i)==='review')?[['review','À préciser']]:[]),['ended','Terminés']];
  const groups=sets.slice(1).map(([id,name])=>{
    if(filter!=='all'&&id!==filter)return '';
    const its=data.items.filter(i=>displayState(i)===id);
    if(!its.length)return '';
    return `<section class="card">${head(name,'',its.length)}${its.map(id==='draft'?draftRow:activeRow).join('')}</section>`;
  }).join('');
  return pageTitle('Mes soins',addBtn())+`<div class="filters">${sets.map(([id,label])=>button('filter:'+id,label,'chip'+(filter===id?' selected':''))).join('')}</div>
  <div class="layout"><div class="stack">${groups||'<section class="card">'+empty('bag','Aucun soin dans cette catégorie')+'</section>'}</div>
  <aside class="stack"><section class="card explainer"><h2>Mon ordonnance</h2><p>Vérifie les noms, les durées et les consignes avec ton pharmacien ou ton dermatologue. Les heures de rappel sont personnalisables.</p>${button('help','Comprendre le planning','textbtn')}</section>${backupMini()}</aside></div>`;
}
function history(){
  const items=data.items.filter(i=>i.start&&(historyFilter==='all'||i.id===historyFilter));
  const entries=[];
  const from=P.minDate(today,...items.map(i=>i.start),...Object.keys(data.notes));
  const keepNotes=historyFilter==='all'&&['notes','all'].includes(historyStatus);
  for(let d=today;d>=from&&entries.length<=historyN;d=P.plus(d,-1)){
    const list=items.filter(i=>P.due(i,d)&&(historyStatus==='all'||(status(i,d)||'unset')===historyStatus)).sort(P.sortTime);
    const note=keepNotes?data.notes[d]:'';
    if(list.length||note)entries.push({d,list,note});
  }
  const choices=[['all','Tous les soins'],...data.items.filter(i=>i.start).map(i=>[i.id,i.name+' · '+date(i.start,'compact')])];
  return pageTitle('Historique',button('note:'+today,I('note',18)+'Note du jour','btn outline'))+`<div class="filters">
  <select id="historyFilter" aria-label="Filtrer par soin">${options(choices,historyFilter)}</select>
  <select id="historyStatus" aria-label="Filtrer par statut">${options([['all','Tous les statuts'],['done','Validés'],['skip','Non faits'],['unset','Non renseignés'],['notes','Notes seules']],historyStatus)}</select></div>
  <div class="layout"><div class="stack">${entries.slice(0,historyN).map(({d,list,note})=>`<section class="card">${head(date(d,'full'),ib('note:'+d,'note','Note du jour'))}${list.map(it=>{
    const log=data.log[P.sKey(it,d)];
    return `<div class="row record">${titleBlock(it,entryPeriod(it,d)+(log?(log.at===null?' · Application déclarée':' · Saisi le '+stamp(log.at)):''),'log:'+it.id+':'+d)}${button('log:'+it.id+':'+d,log?(log.status==='done'?pill('Validé','week','check'):pill('Non fait','waiting')):pill('Non renseigné','daily'),'recordButton','Modifier le statut de '+it.name)}</div>`
  }).join('')}${note?'<p class="journalNote">'+esc(note)+'</p>':''}</section>`).join('')||'<section class="card">'+empty('history','Aucune entrée','Les soins planifiés et tes notes apparaîtront ici.')+'</section>'}
  ${entries.length>historyN?button('loadmore','Afficher plus de jours','btn outline'):''}</div><aside class="stack">${backupMini()}
  <section class="card explainer"><h2>Corriger une saisie</h2><p>Choisis une ligne pour modifier son statut. Une date sans saisie reste « non renseignée » jusqu’à ta confirmation.</p></section></aside></div>`;
}
function render(){
  page=route();
  nav();
  view.innerHTML=({home,calendar:calendarPage,care,journal:history})[page]();
  document.title='Nolia · '+pages.find(p=>p[0]===page)[1];
  drawTimer();
}
function go(target){
  if(location.hash!=='#'+target)location.hash=target;
  else{render();window.scrollTo(0,0)}
}
window.addEventListener('hashchange',()=>{close();render();window.scrollTo(0,0)});


function dailyPlan(it){
  if(it.mode==='weekly'){
    const days=it.days.slice().sort((a,b)=>a-b).map(d=>longDays[d]).join(', ');
    return `<div class="stage"><b>${days}</b><span>${date(it.start,'compact')} · ${P.end(it)?'jusqu’au '+date(P.end(it),'compact'):'fin non renseignée'}</span></div>`;
  }
  return P.stages(it).filter(p=>p.from<=P.end(it)).map((p,j)=>{
    const end=P.minDate(p.to,P.end(it));
    const dates=P.upcoming(it,p.from,3).filter(d=>d<=end);
    return `<div class="stage ${p.from<=today&&today<=end?'current':''}"><b>${it.parts.length>1?'Phase '+(j+1)+' · ':''}${freq(p)}</b>
      <span>Du ${date(p.from,'compact')} au ${date(end,'compact')}</span>
      ${p.step>1?'<span>Applications · '+(dates.length?dates.map(d=>date(d)).join(', ')+(P.diff(end,dates.at(-1))>=p.step?'…':''):'Aucune')+'</span>':''}
    </div>`;
  }).join('');
}
function advice(it){
  if(it.genericWash)return 'Avec le shampooing de remplacement, fais confirmer le rythme et la durée avant d’activer le suivi. Tu peux laisser cette fiche en attente.';
  if(it.verifyDuration)return 'Fais confirmer la durée du traitement et le temps de pose avant rinçage. Le minuteur reste désactivé tant que tu n’as pas saisi une durée vérifiée.';
  if(it.pendingPhases||it.parts.length>1)return 'Vérifie la durée de la dernière phase et le premier soir de chaque phase avec ton pharmacien ou ton dermatologue.';
  return 'Vérifie le nom, la zone et la fréquence avec ton ordonnance avant de confirmer.';
}
function details(it){
  const state=displayState(it),draft=state==='draft',ended=state==='ended',end=P.end(it),d=P.next(it,today,data.log);
  const day=it.start&&state==='active'?P.diff(today,it.start)+1:0;
  const p=P.stages(it).find(s=>s.from<=today&&today<=s.to);
  const doneCount=Object.keys(data.log).filter(k=>k.startsWith(it.id+'@')&&data.log[k].status==='done').length;
  const rhythm=it.mode==='weekly'?'2 fois par semaine'+(it.unit==='months'?' · '+it.duration+' mois':' · durée à préciser'):it.parts.map((p,j)=>(it.parts.length>1?'Phase '+(j+1)+' · ':'')+freq(p)+' · '+(p.days?plural(p.days,'jour'):'durée à confirmer')).join('<br>');
  open('Fiche du soin',`<div class="detailTitle">${product(it)}<div><h3>${esc(it.name)}</h3><p>${desc(it)}</p></div></div>
  ${draft?`<div class="info"><b>Proposition à vérifier</b><p>${rhythm}${it.time?'<br>'+hr(it.time):''}</p></div><p class="help">${advice(it)}</p>`:
    `<div class="info"><b>${state==='review'?'Suite à confirmer':ended?(it.stop?'Suivi arrêté':'Suivi terminé'):(day?'Jour '+day+(end?' sur '+(P.diff(end,it.start)+1):'')+(p&&it.parts.length>1?' · Phase '+p.index+'/'+it.parts.length:''):'Début le '+date(it.start,'compact'))}</b>
    <p>${d?'Prochain soin · '+date(d,'weekday')+' à '+timeStr(it.time):'Aucune autre date prévue'}<br>${plural(doneCount,'validation')} enregistrée${doneCount===1?'':'s'}${end?(waiting(it)?' · Fin de la phase 1 le ':' · Fin le ')+date(end,'compact'):''}</p></div>
    ${waiting(it)?`<p class="help">La suite reste à préciser. Vérifie les premiers soirs et la durée de la dernière phase.</p>${button('continue:'+it.id,'Compléter les phases','btn outline')}`:''}
    <h3 class="sub">Rappel à ${timeStr(it.time)}</h3><div class="stages">${dailyPlan(it)}</div>
    ${it.timer?'<p class="help">Temps de pose enregistré · '+it.timer+' min</p>':''}
    ${it.memo?'<p class="journalNote">'+esc(it.memo)+'</p>':''}`}
    <div class="actions split">${draft?button('remove:'+it.id,'Retirer','textbtn danger'):ended?'':button('stop:'+it.id,'Arrêter le suivi','textbtn danger')}
      ${ended?button('renew:'+it.id,'Nouveau cycle','btn primary'):button('edit:'+it.id,draft?'Démarrer':'Modifier le planning','btn primary')}</div>`);
}
function startEdit(original=null,renew=false,continuation=false){
  const it=original?JSON.parse(JSON.stringify(original)):P.blank(uid(),'','Soin','','blue','',[P.phase(0)]);
  if(continuation&&waiting(it)){
    it.parts=[it.parts[0],P.phase(15,2,-1),P.phase(0,3,-1)];
    it.pendingPhases=false;
  }
  if(renew){it.id=uid();it.start='';it.stop='';it.days=[]}
  const editing=!!it.start;
  if(!it.start){
    it.start=today;
    if(it.mode==='phases')it.parts.forEach((p,j)=>{if(j>0&&p.step>1)p.offset=-1});
  }
  if(!it.days.length)it.days=P.weekPlan(it.start);
  if(it.mode==='phases'){it.unit='choose';it.duration=0}
  formState={it,editing,add:!original,renew,count:it.days.length};
  editor();
}
function editor(){
  const {it,editing,add,renew}=formState;
  const title=editing?'Modifier le planning':add?'Ajouter un soin':renew?'Nouveau cycle':'Démarrer un soin';
  open(title,`<form id="editor">
    ${!add?`<div class="detailTitle">${product(it)}<div><h3>${esc(it.name)}</h3><p>${desc(it)}</p></div>${button('toggleName',I('edit',16)+'Corriger','textbtn')}</div>`:''}
    <div id="ident" class="fields" ${add?'':'hidden'}>
      <label class="span">Nom du soin<input id="name" maxlength="70" required value="${esc(it.name)}" placeholder="Nom du produit" ${it.genericWash?'readonly':''}></label>
      <label>Forme<select id="form">${options(P.forms.map(f=>[f,f]),it.form)}</select></label>
      <label>Zone<input id="zone" maxlength="80" placeholder="Zone concernée" value="${esc(it.zone)}"></label>
    </div>
    <p class="help infoHelp">${advice(it)}</p>
    <div class="fields">
      <label>Première application<input type="date" required min="2000-01-01" max="2099-12-31" id="start" value="${it.start}"></label>
      <label>Heure de rappel<input type="time" id="time" required value="${it.time}"></label>
    </div>
    <p class="hint">Choisis la date réelle de début, même si elle est passée. L’heure du rappel est modifiable.</p>
    <label>Fréquence<select id="mode">${options([['phases','Tous les jours ou par phases'],['weekly','Jours fixes de la semaine']],it.mode)}</select></label>
    <div id="scheduleFields"></div>
    <label class="timerField">Temps de pose vérifié (min) · facultatif<input type="number" min="0" max="180" id="dwell" value="${it.timer||''}" placeholder="Sans minuteur"></label>
    <details ${it.memo?'open':''}><summary>Consignes personnelles</summary><textarea id="memo" rows="2" maxlength="500" placeholder="Consigne confirmée par ton professionnel de santé">${esc(it.memo)}</textarea></details>
    <div class="actions">${button('close','Annuler','btn ghost')}<button class="btn primary" type="submit">Vérifier les dates</button></div>
  </form>`,true);
  paintSchedule();
}
function paintSchedule(){
  const {it,count}=formState;
  const target=$('#scheduleFields');
  if(it.mode==='weekly'){
    target.innerHTML=`<label>Applications par semaine<select id="count">${options(Array.from({length:7},(_,n)=>[n+1,(n+1)+' fois']),count)}</select></label>
    <div class="weekPick">${dayNames.map((s,n)=>button('weekday:'+n,s,'choice'+(it.days.includes(n)?' selected':''),longDays[n],`aria-pressed="${it.days.includes(n)}"`)).join('')}</div>
    <p class="hint">${count===2?'Les deux jours proposés partent de la première application. ':''}Sélectionne ${plural(count,'jour')} par semaine, dont le jour de début. Vérifie ce choix avec ton professionnel de santé.</p>
    <div class="fields"><label>Durée du suivi<select id="unit" required>${options([['choose','À préciser'],['days','En jours'],['weeks','En semaines'],['months','En mois'],['open','Fin non renseignée']],it.unit)}</select></label>
    ${!['choose','open'].includes(it.unit)?`<label>Nombre de ${({days:'jours',weeks:'semaines',months:'mois'})[it.unit]}<input id="duration" type="number" min="1" max="${({days:3650,weeks:520,months:120})[it.unit]}" value="${it.duration||''}" required placeholder="À confirmer"></label>`:''}</div>
    ${it.unit==='open'?'<p class="hint">Les rappels continueront jusqu’à l’arrêt manuel du suivi. Cette option ne fixe pas une durée de traitement.</p>':''}`;
  }else{
    target.innerHTML=`<div class="phaseBox">${it.parts.map((p,j)=>`<div class="phaseRow">
      <div class="phaseNo">${it.parts.length>1?'Phase '+(j+1):'Rythme'}${j!==0?ib('deletePhase:'+j,'close','Retirer la phase '+(j+1)):''}</div>
      <label>Durée en jours<input id="len${j}" type="number" min="1" max="3650" required value="${p.days||''}" placeholder="À confirmer"></label>
      <label>Intervalle<select id="step${j}">${options(Array.from({length:31},(_,i)=>[i+1,freq({step:i+1})]),p.step)}</select></label>
      ${j>0&&p.step!==1?`<label class="offset">Première application de cette phase<select required id="offset${j}">${options([['','Jour à confirmer'],...Array.from({length:p.step},(_,k)=>[k,'Jour '+(k+1)+' de la phase'])],p.offset<0?'':p.offset)}</select></label>`:''}
      </div>`).join('')}</div>
    ${it.parts.length<12?button('addPhase',I('plus',16)+'Ajouter une phase','textbtn addPhase'):''}
    <p class="hint">Chaque durée compte les jours du calendrier, y compris les jours sans soin. Vérifie les premières dates à l’étape suivante.</p>`;
  }
}
function readSchedule(){
  const {it}=formState;
  if(it.mode==='weekly'){
    if($('#duration'))it.duration=Number($('#duration').value);
  }else{
    it.parts=it.parts.map((p,j)=>P.phase(+$('#len'+j).value,+$('#step'+j).value,($('#offset'+j)?.value===''?-1:+($('#offset'+j)?.value||0))));
  }
}
function prepare(){
  const {it,editing,count}=formState;
  it.name=$('#name').value.trim();it.zone=$('#zone').value.trim();it.form=$('#form').value;
  it.time=$('#time').value;it.start=$('#start').value;it.timer=+$('#dwell').value;it.memo=$('#memo').value.trim();
  readSchedule();
  if(!it.name){$('#ident').hidden=false;problem('Le nom du soin est obligatoire.');return}
  if(it.mode==='weekly'){
    if(it.unit==='choose')return problem('Précise la durée du suivi ou indique explicitement que la fin n’est pas renseignée.');
    if(it.days.length!==count||!it.days.includes(P.weekday(it.start)))return problem('Sélectionne '+plural(count,'jour')+' dont le '+longDays[P.weekday(it.start)].toLowerCase()+', jour de la première application.');
    it.parts=[P.phase()];
  }else{
    it.days=[];
    if(it.parts.some(p=>p.offset<0||p.offset>=p.days||p.offset>=p.step))return problem('Le premier jour choisi doit être compris dans la phase et son intervalle.');
  }
  if(it.mode!=='phases'||it.parts.length>1)it.pendingPhases=false;
  if(!P.validItem(it))return problem('Vérifie les valeurs et les dates. Le planning doit se terminer avant 2100.');
  const invalidLog=Object.keys(data.log).find(k=>k.startsWith(it.id+'@')&&!P.due(it,k.split('@')[1]));
  if(invalidLog)return problem('Une saisie du '+date(invalidLog.split('@')[1],'compact')+' ne correspond plus à ce planning. Garde les dates existantes ou crée un nouveau cycle pour préserver ton historique.');
  const dates=P.upcoming(it,P.maxDate(it.start,today),6,data.log);
  const end=P.end(it);
  const ended=end&&end<today;
  open('Vérifier le planning',`<form id="confirmPlan">
    <div class="detailTitle">${product(it)}<div><h3>${esc(it.name)}</h3><p>${desc(it)} · ${timeStr(it.time)}</p></div></div>
    <div class="stages">${dailyPlan(it)}</div>
    <div class="info"><b>${ended?'Période déjà terminée':dates.length?'Prochaines dates':'Aucune date restante'}</b>
      <p>${dates.map(d=>date(d,'weekday')).join(' · ')||'Tu pourras compléter les dates passées dans le calendrier.'}</p>
      ${end?(waiting(it)?'<p>Fin de la phase 1 · ':'<p>Dernier jour du suivi · ')+date(end,'long')+'</p>':'<p>Aucune date de fin. Arrêt manuel du suivi.</p>'}
      ${it.timer?'<p>Minuteur · '+it.timer+' min</p>':''}
    </div>
    ${it.memo?'<p class="journalNote">'+esc(it.memo)+'</p>':''}
    <p class="help">${editing?'Le nouveau calendrier remplacera le précédent. Les saisies existantes sont conservées. Pense à remplacer les alertes déjà exportées.':'Le démarrage du suivi ne valide aucune application, même pour les dates passées.'}</p>
    <label class="consent"><input type="checkbox" required id="verified"><span>J’ai vérifié le produit, les dates et les consignes avec mon ordonnance ou un professionnel de santé.</span></label>
    <div class="actions">${button('backedit','Modifier','btn ghost')}<button type="submit" class="btn primary">${editing?'Enregistrer':ended?'Créer l’historique':'Confirmer et démarrer'}</button></div>
  </form>`);
}
function confirmPlan(){
  const {it,editing}=formState;
  if(!get(it.id)&&data.items.length>=150)return problem('Le suivi est limité à 150 fiches.');
  filter='all';historyFilter='all';historyStatus='all';
  const saved=save(o=>{const j=o.items.findIndex(i=>i.id===it.id);if(j>=0)o.items[j]=it;else o.items.push(it)},editing?'Planning mis à jour.':it.name+' · Suivi enregistré.');
  if(saved&&!editing)go('home');
}
function stop(it,remove=false){
  const reset=it.start>=today&&!status(it,today);
  open(remove?'Retirer cette fiche ?':'Arrêter le suivi ?',`<p>${esc(it.name)} · ${remove?'Cette fiche sans historique sera supprimée.':reset?'Ce soin reviendra dans les soins à démarrer.':'Les dates à venir ne seront plus proposées. Ton historique restera disponible.'}</p>
  ${remove?'':'<p class="help">Cette action concerne uniquement les rappels de Nolia. Pense à retirer les alertes déjà importées dans ton agenda.</p>'}
  <div class="actions">${button('close','Annuler','btn ghost')}${button((remove?'delete:':'stopOK:')+it.id,remove?'Retirer':'Confirmer l’arrêt','btn red')}</div>`);
}
function logModal(it,d){
  if(!it||!P.due(it,d))return;
  const l=data.log[P.sKey(it,d)],key=it.id+':'+d;
  open('Application du '+date(d),`<div class="detailTitle">${product(it)}<div><h3>${esc(it.name)}</h3><p>${date(d,'full')} · ${entryPeriod(it,d)}</p></div></div>
    ${it.memo?'<p class="journalNote">'+esc(it.memo)+'</p>':''}
    <p class="help">${l?l.at===null?'Application déclarée · Heure exacte non renseignée':(l.status==='done'?'Soin validé':'Soin non fait')+' · Saisi le '+stamp(l.at):d>today?'Tu pourras valider ce soin le jour prévu.':'Indique ce qui a été fait ce jour-là. Les dates suivantes restent inchangées.'}</p>
    <div class="choices">${d<=today?`${l?.status!=='done'?button('done:'+key,I('check')+'Valider ce soin','btn primary'):''}
    ${l?.status!=='skip'?button('skip:'+key,'Marquer comme non fait','btn outline'):''}
    ${l?button('unset:'+key,'Annuler la saisie','btn ghost danger'):''}
    ${it.timer&&d===today&&!l?button('time:'+it.id,I('timer')+'Minuteur · '+it.timer+' min','btn ghost'):''}`:''}
    ${button('detail:'+it.id,'Voir la fiche','btn ghost')}</div>`);
}
function log(it,d,st){
  if(!it||!P.validDate(d)||!P.due(it,d)||d>today||status(it,d)===st)return;
  const id=P.sKey(it,d),n=P.next(it,P.plus(d,1),data.log);
  const msg=st==='unset'?'Saisie annulée.':(st==='done'?'Soin validé. ':'Non fait enregistré. ')+(d<today?'Historique mis à jour.':n?'Date suivante · '+date(n,'weekday')+' à '+timeStr(it.time):'Aucune date suivante.');
  save(o=>{if(st==='unset')delete o.log[id];else o.log[id]={status:st,at:Date.now()};if(o.timer?.id===it.id&&d===today)o.timer=null},msg);
}
function note(d){
  if(!P.validDate(d)||d>today)return;
  open('Note du '+date(d),`<form id="notes" data-day="${d}"><label>Comment va ta peau aujourd’hui ?
  <textarea id="noteText" rows="6" maxlength="2000" placeholder="Zones, démangeaisons, confort, questions pour le prochain rendez-vous…">${esc(data.notes[d])}</textarea></label>
  <p class="hint">Une note par jour. Efface son contenu et enregistre pour la supprimer.</p>
  <div class="actions">${button('close','Annuler','btn ghost')}<button class="btn primary">Enregistrer</button></div></form>`);
}


function profile(){
  open('Mon profil',`<form id="profile"><label>Prénom<input id="nickname" required maxlength="30" value="${esc(data.name)}"></label>
    <div class="actions"><button class="btn primary">Enregistrer</button></div></form>
    <div class="menu">${button('backup',I('shield')+'Sauvegardes et confidentialité','menuLink')}${button('alerts',I('bell')+'Mes rappels','menuLink')}${button('help',I('alert')+'Aide au suivi','menuLink')}</div>`)
}
function help(){
  open('Comprendre mon suivi',`<div class="explain">
    <h3>Rappels et historique</h3><p>Les horaires sont des repères modifiables. Une application déclarée le matin ou le soir ne comporte pas d’heure exacte. Tu peux corriger une saisie dans Historique.</p>
    <h3>Premier jour</h3><p>Lance chaque soin à la date de sa première utilisation réelle. Tu peux définir une date passée, puis compléter uniquement les jours dont tu es sûr dans Calendrier.</p>
    <h3>Changement de rythme</h3><p>Une phase de 15 jours se termine au 15ᵉ jour, même s’il n’y a pas d’application chaque jour. Pour un jour sur deux ou sur trois, vérifie le premier jour d’application de la nouvelle phase. Les dates suivantes partent de ce jour.</p>
    <h3>Jours fixes</h3><p>Pour deux fois par semaine, Nolia propose le premier jour et un second trois jours plus tard. Modifie les jours selon les consignes que tu as reçues. Un mois court jusqu’à la veille du même numéro de jour le mois suivant, ou jusqu’au dernier jour du mois si ce numéro n’existe pas.</p>
    <h3>Un oubli ou un changement</h3><p>Les dates ne sont jamais décalées par une saisie. Pour corriger un statut, touche la ligne dans Historique. L’arrêt du suivi coupe les prochains rappels de Nolia.</p>
    <h3>En cas de doute</h3><p>Les modèles viennent d’une transcription manuscrite. Nolia ne vérifie pas la prescription. Fais confirmer les produits, les durées et la conduite à tenir en cas d’oubli par ton pharmacien ou ton dermatologue.</p>
    <h3>Heure locale</h3><p>Les dates et les heures suivent l’horloge de ton appareil. Les alertes dans l’application dépendent de l’activité du navigateur.</p>
  </div>${button('backup','Gérer mes sauvegardes','btn outline')}`)
}
function backup(){
  open('Mes sauvegardes',`<div class="info"><b>${locked?'Stockage à vérifier':'Enregistrement automatique'}</b>
  <p>${locked?'L’historique local est inaccessible.':plural(data.items.length,'fiche')+' · '+plural(Object.keys(data.log).length,'saisie')+' · '+plural(Object.keys(data.notes).length,'note')}</p></div>
  <p>Après chaque modification, Nolia enregistre tes données dans ce navigateur, sur cet appareil. Elles ne sont pas synchronisées.</p>
  <p class="help">Utilise le même lien et le même profil de navigateur, hors navigation privée. Un effacement des données du site peut supprimer le suivi.</p>
  <div class="choices">${!locked?button('export',I('download',18)+'Exporter en JSON','btn primary'):lastRaw?button('raw',I('download',18)+'Copier les données illisibles','btn outline'):''}
  ${button('import',I('upload',18)+'Restaurer un fichier JSON','btn outline')}<input type="file" accept=".json,application/json" id="importFile" hidden></div>
  ${!locked&&data.archiveAvailable&&localStorage.getItem(STORAGE+'-prior')?button('prior',I('download',18)+'Copie avant mise à jour','textbtn'):''}
  <p class="hint">La sauvegarde JSON contient ton suivi et tes notes en clair. Garde-la dans un emplacement privé. Fais une nouvelle copie avant de changer d’appareil.</p>`);
}
function download(body,type,name){
  const blob=new Blob([body],{type}),link=document.createElement('a');
  link.href=URL.createObjectURL(blob);link.download=name;document.body.append(link);
  link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),45000);
}
function exportJSON(){
  if(locked)return;
  const backup={app:'nolia',version:1,exportedAt:new Date().toISOString(),data:{...data,timer:null}};
  download(JSON.stringify(backup,null,2),'application/json','Nolia-'+today+'.json');
}
async function importJSON(file){
  if(!file)return;
  try{
    if(file.size>7500000)throw Error();
    const obj=JSON.parse(await file.text());
    if(obj.app!=='nolia'||obj.version!==1||!Number.isFinite(Date.parse(obj.exportedAt)))throw Error();
    const o=P.validate(obj.data);
    if(Object.keys(o.log).some(k=>k.split('@')[1]>today))throw Error();
    o.timer=null;
    if(!dialog.open||!$('#importFile'))return;
    importCandidate=o;
    open('Restaurer ce suivi ?',`<div class="info"><b>Copie du ${stamp(obj.exportedAt)}</b><p>${plural(o.items.length,'fiche')} · ${plural(Object.keys(o.log).length,'saisie')} · ${plural(Object.keys(o.notes).length,'note')}</p></div>
      <p>Cette sauvegarde remplacera tout le suivi actuel sur cet appareil. Aucun minuteur ne sera relancé.</p>
      ${!locked?button('export',I('download',17)+'Copier mon suivi actuel','textbtn'):''}
      <div class="actions">${button('close','Annuler','btn ghost')}${button('restore','Remplacer et restaurer','btn primary')}</div>`);
  } catch(e){problem('Ce fichier n’est pas une sauvegarde Nolia valide ou contient des saisies futures. Rien n’a été remplacé.')}
}
function alerts(){
  const next=data.items.map(i=>({i,d:P.next(i,today,data.log)})).filter(x=>x.d).sort((a,b)=>a.d.localeCompare(b.d)||P.sortTime(a.i,b.i));
  open('Mes rappels',`<div class="remTitle"><b>Rappels dans Nolia</b>${button('switchModal','<span></span>','switch'+(data.reminders?' on':''),'Rappels dans Nolia',`role="switch" aria-checked="${data.reminders}"`)}</div>
  <p class="help">Un message s’affiche à l’heure choisie lorsque la page est ouverte et active. Un onglet en veille peut retarder le rappel.</p>
  ${next.length?'<div class="nextDates">'+next.map(({i,d})=>`<div><b>${esc(i.name)}</b><span>${d===today?'Aujourd’hui':date(d,'weekday')} · ${timeStr(i.time)}</span></div>`).join('')+'</div>':'<div class="info">Aucun rappel à venir. Démarre un soin pour créer des dates.</div>'}
  <h3 class="sub">Rappels sur mon téléphone</h3>
  <p>Pour avoir des alertes même quand Nolia est fermée, importe le fichier .ics dans un agenda privé dédié et vérifie ses notifications.</p>
  <label>Période à exporter<select id="horizon">${options([[30,'30 prochains jours'],[90,'90 prochains jours'],[180,'180 prochains jours'],[365,'365 prochains jours']],90)}</select></label>
  <div class="choices">${button('ics',I('download',18)+'Exporter les rappels (.ics)','btn primary')}</div>
  <p class="hint">Chaque alerte s’appelle « Nolia · Soin prévu ». Seules les dates futures sont copiées. Les changements et validations dans Nolia ne modifient pas ton agenda. Supprime l’ancienne copie avant un nouvel import.</p>`);
}
function calendarFile(){
  const {content,count}=P.exportCalendar(data,today,+$('#horizon').value);
  if(!count)return problem('Aucune application à venir dans cette période. Vérifie tes dates de début et les heures choisies.');
  download(content,'text/calendar;charset=utf-8','Nolia-rappels-'+today+'.ics');
  close();toast(plural(count,'rappel')+' dans le fichier à importer dans ton agenda.');
}
let lastReminder='',lastTimer='';
function drawTimer(){
  const host=$('#timerArea');
  if(!data.timer){if(host.innerHTML)host.innerHTML='';lastTimer='';return}
  const it=get(data.timer.id);
  if(!it)return;
  const sec=Math.max(0,Math.ceil((data.timer.until-Date.now())/1000));
  const sig=String(data.timer.until)+(sec?'run':'stop');
  if(lastTimer!==sig){
    host.innerHTML=`<div class="timerStrip">${I('timer',20)}<span>${esc(it.name)}</span><b id="counter" role="timer"></b>${ib('endTimer','close',sec?'Annuler le minuteur':'Fermer le minuteur')}</div>`;
    if(!sec&&lastTimer)toast('Temps de pose écoulé. Vérifie les consignes du soin.');
    lastTimer=sig;
  }
  $('#counter').textContent=sec?Math.floor(sec/60)+':'+P.pad(sec%60):'Temps écoulé';
}
function setupTimer(it){
  if(!it.timer||!P.due(it,today)||status(it,today))return;
  open('Temps de pose',`<p>${esc(it.name)} · ${it.timer} min</p><p class="help">Garde la page active. Le minuteur continue à partir de l’heure de début si tu reviens. Il ne valide jamais un soin à ta place.</p>
  ${data.timer?'<p>Le minuteur actuel sera remplacé.</p>':''}<div class="actions">${button('close','Annuler','btn ghost')}${button('runTimer:'+it.id,'Lancer le minuteur','btn primary')}</div>`);
}
function tick(){
  const now=new Date();
  if(today!==P.dateKey(now)){
    const old=today;today=P.dateKey(now);if(selected===old)selected=today;
    if(month===first(old))month=first(today);
    render();
  }
  drawTimer();
  const hm=now.toTimeString().slice(0,5);
  if(!document.hidden&&lastReminder!==today+hm){
    lastReminder=today+hm;
    const items=todayIt().filter(i=>i.time===hm&&!status(i,today));
    if(items.length){
      nav();
      if(data.reminders){
        const body=plural(items.length,'soin')+' prévu'+(items.length>1?'s':'')+' à '+timeStr(hm)+'. Consulte ta liste du jour.';
        if(!dialog.open)open('Rappel de soin',`<p>${body}</p><div class="actions">${button('close','Fermer','btn ghost')}${button('todayView','Voir mes soins','btn primary')}</div>`);
        else problem(body);
      }
    }
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return;
  if(!dialog.open){load();render()}tick()
});
function act(a){
  const [cmd,id,d]=a.split(':'),it=get(id);
  switch(cmd){
    case 'close':close();break;
    case 'profile':profile();break;
    case 'backup':backup();break;
    case 'help':help();break;
    case 'export':exportJSON();break;
    case 'prior':{
      const prior=localStorage.getItem(STORAGE+'-prior');
      if(prior)download(prior,'application/json','Nolia-avant-mise-a-jour.json');
      break;
    }
    case 'raw':if(lastRaw)download(lastRaw,'text/plain','Nolia-original.txt');break;
    case 'import':$('#importFile').value='';$('#importFile').click();break;
    case 'restore':if(importCandidate){filter=historyFilter=historyStatus='all';month=first(today);selected=today;if(save(importCandidate,'Sauvegarde restaurée.',true))go('home')}break;
    case 'alerts':alerts();break;
    case 'ics':calendarFile();break;
    case 'switch':
    case 'switchModal':
      if(save(o=>{o.reminders=!o.reminders})&&cmd==='switchModal')alerts();
      break;
    case 'todayView':close();go('home');break;
    case 'calendar':month=first(today);selected=today;go('calendar');break;
    case 'filter':filter=id;render();break;
    case 'day':selected=id;month=first(id);if(page==='calendar')render();else go('calendar');if(innerWidth<830&&page==='calendar')$('.dayPlan')?.scrollIntoView({behavior:'smooth',block:'nearest'});break;
    case 'next':
    case 'prev':{
      const m=P.month(month,cmd==='next'?1:-1);
      if(P.validDate(m)){month=m;if(page==='calendar')selected=month===first(today)?today:month;render()}break;
    }
    case 'backtoday':selected=today;month=first(today);render();break;
    case 'detail':details(it);break;
    case 'add':startEdit();break;
    case 'edit':startEdit(it);break;
    case 'continue':startEdit(it,false,true);break;
    case 'renew':startEdit(it,true);break;
    case 'toggleName':$('#ident').hidden=!$('#ident').hidden;break;
    case 'addPhase':readSchedule();formState.it.parts.push(P.phase(0,Math.min(31,formState.it.parts.at(-1).step+1),-1));paintSchedule();break;
    case 'deletePhase':readSchedule();formState.it.parts.splice(+id,1);paintSchedule();break;
    case 'weekday':{
      const days=formState.it.days,i=days.indexOf(+id);
      if(i>=0)days.splice(i,1);else days.push(+id);
      readSchedule();paintSchedule();break;
    }
    case 'backedit':editor();break;
    case 'stop':stop(it);break;
    case 'remove':stop(it,true);break;
    case 'delete':
      if(!it.start)save(o=>{o.items=o.items.filter(i=>i.id!==id)},'Fiche retirée.');
      break;
    case 'stopOK':save(o=>{
      const i=o.items.find(l=>l.id===id);
      if(i.start>=today&&!status(i,today)){i.start='';i.days=[]}else i.stop=status(i,today)?today:P.plus(today,-1);
      if(o.timer?.id===id)o.timer=null;
    },'Le suivi est arrêté.');break;
    case 'note':note(id);break;
    case 'log':logModal(it,d);break;
    case 'done':case 'skip':case 'unset':log(it,d,cmd);break;
    case 'loadmore':historyN+=30;render();break;
    case 'time':setupTimer(it);break;
    case 'runTimer':save(o=>{o.timer={id,until:Date.now()+it.timer*60000}});break;
    case 'endTimer':save(o=>{o.timer=null});break;
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');if(el&&!el.disabled)act(el.dataset.a);
  const link=e.target.closest('nav a,.brand');
  if(link&&link.hash==='#'+page){e.preventDefault();if(page==='home')month=first(today);go(page)}
});
document.addEventListener('change',e=>{
  const id=e.target.id,v=e.target.value;
  if(id==='historyFilter'||id==='historyStatus'){
    if(id==='historyFilter'){historyFilter=v;if(v!=='all'&&historyStatus==='notes')historyStatus='all'}else{historyStatus=v;if(v==='notes')historyFilter='all'}
    historyN=30;render();return;
  }
  if(id==='importFile'){importJSON(e.target.files[0]);return}
  if(!formState||!$('#editor'))return;
  const {it}=formState;
  if(id==='mode'||id==='start'||id==='count'||id==='unit'||id.startsWith('step')){
    readSchedule();
    if(id==='mode')it.mode=v;
    if(id==='start'&&P.validDate(v)){it.start=v;it.days=P.weekPlan(v,formState.count)}
    if(id==='count'){formState.count=+v;it.days=P.weekPlan(it.start,formState.count)}
    if(id==='unit'){it.unit=v;it.duration=0}
    if(id.startsWith('step'))it.parts[+id.slice(4)].offset=(+id.slice(4)>0 && +v>1)?-1:0;
    paintSchedule();
  }
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='editor')prepare();
  if(e.target.id==='confirmPlan')confirmPlan();
  if(e.target.id==='notes'){
    const d=e.target.dataset.day,s=$('#noteText').value.trim();
    save(o=>{if(s)o.notes[d]=s;else delete o.notes[d]},s?'Note enregistrée.':'Note supprimée.');
  }
  if(e.target.id==='profile'){
    const name=$('#nickname').value.trim();if(!name)return problem('Indique ton prénom.');
    save(o=>{o.name=name},'Profil mis à jour.');
  }
});
load();render();tick();setInterval(tick,1000);
})();
