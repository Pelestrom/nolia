'use strict';
// La grille se calcule en dates civiles, indépendamment de la longueur des journées.
const Plan = (() => {
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const dateKey = (d = new Date()) => [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-');
  const ms = d => Date.parse(d + 'T00:00:00Z');
  const key = stamp => new Date(stamp).toISOString().slice(0,10);
  const plus = (d,n) => key(ms(d) + n*DAY);
  const diff = (a,b) => Math.round((ms(a)-ms(b))/DAY);
  const weekday = d => (new Date(ms(d)).getUTCDay()+6)%7;
  function month(d,n,exclusive=false) {
    const [y,m,j] = d.split('-').map(Number);
    const max = new Date(Date.UTC(y,m+n,0)).getUTCDate();
    return key(Date.UTC(y,m-1+n, j<=max ? j : max+(exclusive?1:0)));
  }
  const monday = d => plus(d,-weekday(d));
  const sKey = (it,d) => it.id+'@'+d;
  const maxDate = (...dates) => dates.sort().pop();
  const minDate = (...dates) => dates.sort()[0];
  const phase = (days=15,step=1,offset=0) => ({days,step,offset});
  const blank = (id,name='',form='Lotion',zone='Cuir chevelu',art='lilac',time='',parts=[phase()],mode='phases',unit='days',duration=15) =>
    ({id,name,form,zone,art,time,parts,mode,unit,duration,days:[],start:'',stop:'',memo:'',timer:0});
  function initial() {
    return {version:1,rev:0,name:'Bienvenue',reminders:true,log:{},notes:{},timer:null,items:[]};
  }
  function stages(it) {
    if (!it.start || it.mode!=='phases') return [];
    let a=it.start;
    return it.parts.map((p,i)=>{
      const stage={...p, index:i+1, from:a, first:plus(a,p.offset), to:plus(a,p.days-1)};
      a=plus(a,p.days);
      return stage;
    });
  }
  function end(it) {
    if (!it.start) return '';
    let last='';
    if (it.mode==='phases') last = plus(it.start,it.parts.reduce((sum,p)=>sum+p.days,0)-1);
    else if (it.unit==='months') last = plus(month(it.start,it.duration,true),-1);
    else if(it.unit!=='open') last=plus(it.start,it.duration*(it.unit==='weeks'?7:1)-1);
    return it.stop ? (last ? minDate(last,it.stop) : it.stop) : last;
  }
  function state(it,d=dateKey()) {
    if (!it.start) return 'draft';
    const e=end(it);
    return (e && d>e) ? 'ended' : d<it.start ? 'future' : 'active';
  }
  function due(it,d) {
    if (state(it,d)!=='active') return false;
    if(it.mode==='weekly') return it.days.includes(weekday(d));
    let idx=diff(d,it.start);
    for(const p of it.parts){
      if(idx<p.days) return idx>=p.offset && (idx-p.offset)%p.step===0;
      idx-=p.days;
    }
    return false;
  }
  function next(it,from,log={}) {
    if(!it.start) return '';
    let d=maxDate(from,it.start);
    const e=end(it);
    if(e&&d>e) return '';
    if(it.mode==='weekly'){
      while(!e||d<=e){
        if(it.days.includes(weekday(d))&&!log[sKey(it,d)])return d;
        if(!it.days.length) return '';
        d=plus(d,1);
      }
    }else{
      for(const p of stages(it)){
        if(d>p.to)continue;
        const skip=Math.max(0,Math.ceil(diff(d,p.first)/p.step));
        let candidate=plus(p.first,skip*p.step);
        while(candidate<=p.to && candidate<=e){
          if(!log[sKey(it,candidate)])return candidate;
          candidate=plus(candidate,p.step);
        }
      }
    }
    return '';
  }
  function upcoming(it,from,count,log={}) {
    const dates=[];
    let d=next(it,from,log);
    while(d && dates.length<count){dates.push(d); d=next(it,plus(d,1),log)}
    return dates;
  }
  const sortTime = (a,b)=>a.time.localeCompare(b.time)||a.name.localeCompare(b.name,'fr');
  const forDay = (data,d) => data.items.filter(i=>due(i,d)).sort(sortTime);
  function weekPlan(start,n=2) {
    return Array.from({length:n},(_,j)=>(weekday(start)+Math.floor(7*j/n))%7).sort((a,b)=>a-b);
  }

  // Contrôles appliqués à toute sauvegarde locale et à tout import.
  const str = (v,max) => typeof v==='string' && v.length<=max;
  const int = (v,a,b) => Number.isInteger(v)&&v>=a&&v<=b;
  const obj = v => v!==null && typeof v==='object' && !Array.isArray(v);
  const validDate = d => str(d,10)&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(ms(d))&&key(ms(d))===d;
  const forms = ['Lotion','Pommade','Crème','Soin','Sachets','Shampooing','Gel','Huile','Autre'];
  const arts = ['amber','lilac','blue','rose','mint','aqua'];
  function validItem(i){
    if(!obj(i)||['pendingPhases','genericWash','verifyDuration'].some(k=>k in i && typeof i[k]!=='boolean')||!str(i.id,64)||!(/^[a-z0-9][a-z0-9_-]+$/.test(i.id))||!str(i.name,70)||!i.name.trim()||
      !forms.includes(i.form)||!arts.includes(i.art)||!str(i.zone,80)||!str(i.memo,500)||!int(i.timer,0,180)||
      ![i.start,i.stop].every(d=>d===''||validDate(d))||!str(i.time,5)||
      !((!i.start&&!i.time)||/^([01]\d|2[0-3]):[0-5]\d$/.test(i.time))||
      (i.stop&&(!i.start||i.stop<i.start))||!['weekly','phases'].includes(i.mode)||
      !Array.isArray(i.days)||i.days.length>7||new Set(i.days).size!==i.days.length||i.days.some(d=>!int(d,0,6))||
      !['days','weeks','months','open','choose'].includes(i.unit)||!int(i.duration,0,3650)||
      !Array.isArray(i.parts)||!int(i.parts.length,1,12)||
      i.parts.some((p,k)=>!obj(p)||!int(p.days,i.start&&i.mode==='phases'?1:0,3650)||!int(p.step,1,31)||
        !int(p.offset,0,k===0?0:Math.min(p.step-1,Math.max(0,p.days-1)))))return false;
    if(i.start&&i.mode==='weekly'){
      if(!i.days.includes(weekday(i.start))||i.unit==='choose'||(i.unit!=='open'&&!int(i.duration,1,({days:3650,weeks:520,months:120})[i.unit])))return false;
    }
    return !i.start||!end(i)||end(i)<='2099-12-31';
  }
  function validate(data){
    const bad=()=>{throw new Error('Sauvegarde Nolia invalide ou incompatible.')};
    if(!obj(data)||data.version!==1||!int(data.rev,0,Number.MAX_SAFE_INTEGER)||!str(data.name,30)||!data.name.trim()||
      typeof data.reminders!=='boolean'||!Array.isArray(data.items)||data.items.length>150||!obj(data.log)||!obj(data.notes))bad();
    const items = new Map();
    for(const i of data.items){
      if(!validItem(i)||items.has(i.id))bad();
      items.set(i.id,i);
    }
    for(const [k,l] of Object.entries(data.log)){
      const [id,d,...rest] = k.split('@');
      if(rest.length||!items.has(id)||!validDate(d)||!due(items.get(id),d)||!obj(l)||
        !['done','skip'].includes(l.status)||!(int(l.at,946684800000,4102444800000)||(l.status==='done'&&l.at===null&&['matin','soir'].includes(l.reported))))bad();
    }
    for(const [k,v] of Object.entries(data.notes))if(!validDate(k)||!str(v,2000))bad();
    if(data.timer!==null && (!obj(data.timer)||!items.has(data.timer.id)||!int(data.timer.until,946684800000,4102444800000)))bad();
    return data;
  }
  function exportCalendar(data,from,limit=90,now=new Date()) {
    const stamp=now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nolia//Suivi personnel//FR','CALSCALE:GREGORIAN','X-WR-CALNAME:Nolia'];
    let count=0;
    for(let n=0;n<limit;n++){
      const d=plus(from,n);
      for(const it of forDay(data,d)){
        const t=d.replaceAll('-','')+'T'+it.time.replace(':','')+'00';
        if(data.log[sKey(it,d)]||new Date(d+'T'+it.time+':00')<=now)continue;
        const code=Array.from(it.id,c=>c.charCodeAt(0)).reduce((n,c)=>(Math.imul(n,31)+c)>>>0,17);
        const identifier='n'+code.toString(36);
        lines.push('BEGIN:VEVENT','UID:'+identifier+'-'+d+'@nolia.local','DTSTAMP:'+stamp,
          'SEQUENCE:'+data.rev,'DTSTART:'+t,'DURATION:PT5M','CLASS:PRIVATE','TRANSP:TRANSPARENT',
          'SUMMARY:Nolia · Soin prévu','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Consulter Nolia',
          'TRIGGER:PT0M','END:VALARM','END:VEVENT');
        count++;
      }
    }
    lines.push('END:VCALENDAR');
    return {content:lines.map(line=>line.length>74?line.slice(0,73)+'\r\n '+line.slice(73):line).join('\r\n')+'\r\n',count};
  }
  return {dateKey,plus,diff,weekday,month,monday,sKey,maxDate,minDate,phase,blank,initial,stages,end,state,due,next,upcoming,sortTime,forDay,weekPlan,forms,arts,validItem,validDate,validate,exportCalendar,pad};
})();
if(typeof module!=='undefined') module.exports=Plan;
