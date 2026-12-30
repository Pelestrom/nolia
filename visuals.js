'use strict';
const Visuals = (() => {
const shapes={
 home:'<path d="M3 10.5 12 3l9 7.5v9A1.5 1.5 0 0 1 19.5 21h-5v-7h-5v7h-5A1.5 1.5 0 0 1 3 19.5Z"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M7.5 3v4m9-4v4M8 14h.1M12 14h.1M16 14h.1M8 17.5h.1M12 17.5h.1"/>',
 bag:'<rect x="2.5" y="7" width="19" height="14" rx="3"/><path d="M8 7V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V7m-4 4v6m-3-3h6"/>',
 history:'<path d="M3 11a9 9 0 1 1 1 6M3 5v6h6m3-4v5l3 2"/>',
 bell:'<path d="M5.5 10a6.5 6.5 0 1 1 13 0c0 5.4 2.5 5 2.5 7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1c0-2 2.5-2 2.5-7ZM10 21a3 3 0 0 0 4 0M12 2v1.5"/>',
 plus:'<path d="M5 12h14M12 5v14"/>', close:'<path d="M6 6l12 12m0-12L6 18"/>',
 check:'<path d="m4 12 5 5L20 6"/>', down:'<path d="m6 9 6 6 6-6"/>', left:'<path d="m15 6-6 6 6 6"/>', right:'<path d="m9 6 6 6-6 6"/>',
 sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M20.8 14.3A9 9 0 0 1 9.7 3.2a9 9 0 1 0 11.1 11.1Z"/>',
 drop:'<path d="M19 14a7 7 0 1 1-14 0c0-4 7-12 7-12s7 8 7 12Z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 repeat:'<path d="m15 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h12M9 22l-4-4 4-4m12-1v1a4 4 0 0 1-4 4H5"/>',
 shield:'<path d="M12 2c3 2 5 2.7 8 3.5V12c0 4-3 7-8 10-5-3-8-6-8-10V5.5C7 4.7 9 4 12 2Z"/><path d="m8.5 12 2.3 2.3 4.7-4.6"/>',
 lock:'<rect x="4.5" y="10" width="15" height="11" rx="2.3"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
 upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
 edit:'<path d="m15 5 4 4M4 20l4.6-1L21 6.6 17.4 3 5 15.4Z"/>',
 more:'<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>',
 note:'<path d="M5 3h14a1 1 0 0 1 1 1v11l-6 6H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM14 21v-6h6M8 8h8m-8 4h5"/>',
 timer:'<circle cx="12" cy="14" r="8"/><path d="M12 10v4l3 1M10 2h4m-2 0v4m6 2 2-2"/>',
 alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3h.1"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
 trash:'<path d="M3 6h18m-13 0V3h8v3M5 6l1 15h12l1-15m-9 5v5m4-5v5"/>',
 person:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
};
const icon=(name,size=20,cls='')=>'<svg aria-hidden="true" class="ic '+cls+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>';
const colors={
 amber:['#fff1d9','#ffbc58','#dd7929','#ac571c'],
 lilac:['#eeeaff','#abaaee','#7362d0','#523ca2'],
 blue:['#e4efff','#83bdff','#3983e9','#285db6'],
 rose:['#ffe9e6','#f6aaa2','#e67c7a','#ba5360'],
 mint:['#def7ee','#7bd9c0','#31ac94','#198372'],
 aqua:['#e0f4fd','#74caea','#359dc9','#247598']
};
let seq=0;
function product(it) {
  const [bg,light,mid,dark]=colors[it.art];
  const id='pack'+(++seq);
  const body='url(#'+id+'b)', color='url(#'+id+'c)';
  const gradient=(s,stops)=>'<linearGradient id="'+id+s+'">'+stops.map((c,i)=>'<stop offset="'+(i/(stops.length-1))+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
  const label=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.7" fill="white" opacity=".91"/><path d="M'+(x+2)+' '+(y+3)+'h'+(w-4)+'m-'+(w-4)+' 2.5h'+(w*.55)+'" stroke="'+mid+'" stroke-width="1.2" stroke-linecap="round"/>';
  let p;
  if (it.form==='Sachets') {
    p='<g transform="rotate(-13 24 27)"><rect x="10" y="10" width="22" height="32" rx="2.3" fill="'+color+'"/><rect x="11" y="12" width="20" height="28" fill="#faffff" opacity=".7"/></g><g transform="rotate(10 29 27)"><rect x="18" y="10" width="23" height="33" rx="2.3" fill="'+color+'"/><path d="M19 13h21v26H19Z" fill="'+body+'"/><path d="M20 26h19v8H20Z" fill="'+color+'"/><path d="M23 18h13m-13 3h9" stroke="'+mid+'" stroke-width="1.7" stroke-linecap="round"/></g>';
  }else if(['Pommade','Crème','Soin','Gel'].includes(it.form)){
    p='<g transform="rotate(13 26 26)"><path d="M14 7h24l-4 30q-.4 2-2 2H20q-1.6 0-2-2Z" fill="'+body+'"/><path d="M14 7h24l-.6 4H14.6Zm2.4 18 19.3-2-1.5 10-16.6 2Z" fill="'+color+'"/><path d="M20 16h12m-11 3h8" stroke="'+mid+'" stroke-width="1.8" stroke-linecap="round"/><rect x="19" y="38" width="14" height="7" rx="2" fill="'+color+'"/><path d="M20 40h12" stroke="'+dark+'" opacity=".5"/></g>';
  }else if(it.form==='Shampooing'){
    p='<rect x="20" y="6" width="12" height="6" rx="1.8" fill="'+dark+'"/><path d="M21 11h10c.5 4 6 4 6 11v17q0 5-5 5H20q-5 0-5-5V22c0-7 5.5-7 6-11Z" fill="'+color+'"/><path d="M19 22q0-3 2-4" stroke="#fff" stroke-width="2.3" opacity=".4" stroke-linecap="round"/>'+label(18,25,16,11);
  }else if(it.art==='lilac'||it.form==='Huile'){
    p='<rect x="22" y="4" width="8" height="12" rx="4" fill="'+dark+'"/><rect x="18" y="12" width="16" height="8" rx="1.8" fill="'+color+'"/><rect x="20" y="19" width="12" height="4" fill="'+mid+'"/><rect x="15" y="21" width="22" height="24" rx="5" fill="'+color+'"/>'+label(17,27,18,11)+'<path d="M19 24h2m0-10h2" stroke="white" opacity=".6" stroke-width="1.6" stroke-linecap="round"/>';
  }else{
    p='<path d="M26 13V7h11l2 2" stroke="'+dark+'" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="19" y="11" rx="2" width="14" height="7" fill="'+color+'"/><rect x="15" y="17" width="22" height="28" rx="5" fill="'+body+'"/><path d="M15 24h22v14H15Z" fill="'+color+'"/>'+label(18,27,16,8.3)+'<path d="M18 22q0-2 2-2" stroke="white" stroke-width="2" fill="none" stroke-linecap="round"/>';
  }
  return '<span class="pack" style="background:'+bg+'"><svg viewBox="0 0 52 52" aria-hidden="true"><defs>'+gradient('b',['#c5d2e5','#f7fcff','#fff','#f8faff','#cad7ed'])+gradient('c',[mid,light,light,mid,dark])+'</defs><ellipse cx="26" cy="45" rx="14" ry="2.1" fill="'+dark+'" opacity=".13"/>'+p+'</svg></span>';
}
return {icon,product};
})();
