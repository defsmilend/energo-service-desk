/* ===== 2. Ядро: состояние, помощники, маршрутизация заявок, оболочка ===== */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const app=$('#app');const A={},P={};let F={};
const S={page:'dash',id:null,tab:'info',role:'coord',model:'A',qr:false,me:'e1',off:false,q:[],
 flt:{grp:'open',cat:'',reg:'',eng:'',sla:'',src:'',q:''},tv:'list',stf:{reg:'',st:'',q:''},app:{scr:'home',tid:null,tab:'my',stop:null},
 open:{sd:1},lim:{},nt:0,demoT0:Date.now(),srcs:false};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const chip=(t,c)=>`<span class="chip ${c||''}">${t}</span>`;
const av=(e,b)=>e?`<span class="av ${b?'b':''}" style="background:${e.c}" title="${e.n}">${e.n.split(' ').map(w=>w[0]).join('')}</span>`:'';
const btns=(...b)=>`<div class="row" style="margin-top:16px">${b.join('')}</div>`;
const cancel=`<button class="btn g" onclick="A.close()">Отмена</button>`;
const seg=(g,opts,cur)=>`<div class="seg" data-g="${g}">${opts.map(o=>{const [l,v]=Array.isArray(o)?o:[o,o];return `<button class="${v===cur?'on':''}" onclick="A.pick('${g}','${v}',this)">${l}</button>`}).join('')}</div>`;
const kv=(a,b)=>`<div class="kv"><span>${a}</span><span>${b}</span></div>`;
const nw=t=>`<span class="srct nw">${t||'новое'}</span>`;
const src=(k,t)=>`<span class="srct ${k}">${k==='adm'?'из админки':k==='tz'?'уточнить':'новое'}${t?' · '+t:''}</span>`;
const SRC_LEGEND=()=>`<div class="srcl"><b>Источники данных:</b> ${src('adm')} уже есть в админке, видели в интерфейсе · ${src('tz')} нужно уточнить, есть ли эти данные в платформе · ${src('new')} добавляет Service Desk</div>`;
/* время */
const pad=n=>String(n).padStart(2,'0');
function at(min){const d=new Date(NOW-min*60000),today=d.toDateString()===NOW.toDateString(),y=new Date(NOW-864e5).toDateString()===d.toDateString();return (today?'сегодня':y?'вчера':pad(d.getDate())+'.'+pad(d.getMonth()+1))+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
function dur(min){min=Math.max(0,Math.round(min));if(min<60)return min+' мин';const h=Math.floor(min/60),m=min%60;if(h<24)return h+' ч'+(m?' '+m+' мин':'');const d=Math.floor(h/24);return d+' д '+(h%24)+' ч'}
const ageCls=m=>m<180?'g':m<720?'y':m<1440?'r':'rr';
const AGE_TXT={g:'до 3 ч',y:'3–12 ч',r:'12–24 ч',rr:'больше 24 ч'};
const isOpen=t=>OPEN.includes(t.st);
const tAge=t=>isOpen(t)?t.age:(t.dur||t.age);
const norm=t=>CAT[t.cat].h*60;
const slaP=t=>tAge(t)/norm(t);
const slaSt=t=>{const p=slaP(t);return p>1?['просрочена','c-red']:p>=.8?['риск просрочки','c-orange']:['в норме','c-green']};
const stOf=t=>stById(t.sid),plT=t=>plOf(stOf(t));
const stChip=t=>chip(STS[t.st],t.st==='esc'?'c-red':t.st==='pool'?'c-purple':['closed','auto'].includes(t.st)?'c-green':t.st==='cancel'?'c-gray':['done','check'].includes(t.st)?'c-blue':['coord','new'].includes(t.st)?'c-orange':'c-y');
const ageDot=t=>`<span class="age ${ageCls(tAge(t))}" title="В очереди ${dur(tAge(t))}"></span>`;
const fillP=s=>Math.round(s.pb/s.slots*100);
const fillTxt=s=>s.pb+' из '+s.slots;
const fillCls=s=>{const p=fillP(s);return p<25?'lo':p>75?'hi':''};
/* деньги: оценка потерь от простоя станции (по статистике аренд) */
const RATE={'Метро':2.6,'Торговый центр':1.8,'Вокзал':2.2,'Кинотеатр':1.4,'Бар':1.1,'Ночной клуб':1.5,'Ресторан':.9,'Караоке':1,'Бизнес-центр':1.2,'Отель':.8,'Фитнес':.7};
const LOSS={off:1,fill:.7,unload:.4,fault:.35};
const revH=s=>Math.round((RATE[plOf(s).type]||.6)*150*s.slots/12);
const lossH=t=>isOpen(t)&&LOSS[t.cat]?Math.round((t.mass||[t.sid]).reduce((a,id)=>a+revH(stById(id)),0)*LOSS[t.cat]):0;
const lossSum=t=>Math.round(lossH(t)*Math.min(t.age,4320)/60*.7);
const rub=n=>n.toLocaleString('ru')+' ₽';
const openOf=s=>T.filter(t=>t.sid===s.id&&isOpen(t));
const loadOf=e=>T.filter(t=>t.eng===e.id&&isOpen(t)).length;
const dist=(s,e)=>e.x?Math.hypot(s.x-e.x,s.y-e.y)/55:0;
function nearest(s){return ENG.filter(e=>e.reg===s.reg&&e.shift).map(e=>({e,km:dist(s,e),load:loadOf(e)})).sort((a,b)=>(a.km+a.load*.8)-(b.km+b.load*.8))}
const who=()=>S.role==='kc'?PPL.kc.n:S.role==='lead'?PPL.lead.n:S.role==='eng'?engById(S.me).n:PPL.coord.n;
function log(t,txt,w){t.log.push({min:0,who:w||who(),txt})}
function note(txt,tid,page){N.unshift({t:txt,tid,page,u:1,w:'только что'});bellUpd()}
function bellUpd(){const n=N.filter(x=>x.u).length,b=$('#bell');if(b)b.innerHTML=n?`<span class="bd">${n}</span>`:''}
/* маршрутизация новой заявки по выбранной модели */
function route(t,silent){const s=stOf(t),near=nearest(s)[0];
 if(S.model==='B'){t.st='pool';log(t,'Отправлена на биржу: видят свободные техники рядом ('+nearest(s).length+')','Система');return 'на биржу заявок'}
 if(S.model==='C'&&near){t.st='assigned';t.eng=near.e.id;addStop(near.e.id,{t:t.id},true);log(t,'Встроена в маршрут дня: '+near.e.n+', +'+Math.round(near.km*4+6)+' мин к маршруту','Система');return 'в маршрут: '+near.e.n}
 t.st='coord';log(t,'Передана координатору: '+PPL[t.coord].n,'Система');return 'координатору '+PPL[t.coord].n}
function setSt(t,st,txt,w){t.st=st;if(!isOpen(t))t.dur=t.age;log(t,txt||('Статус: '+STS[st]),w)}
/* маршруты (модель В) */
function addStop(eid,stop,urgent){const r=ROUTE[eid]||(ROUTE[eid]=[]);if(stop.t&&r.some(x=>x.t===stop.t))return;if(urgent){const i=r.findIndex(x=>!x.done);r.splice(i<0?r.length:i+1,0,stop)}else r.push(stop)}
function buildRoutes(){ENG.filter(e=>e.reg==='Москва').forEach(e=>{ROUTE[e.id]=[]});
 T.filter(t=>isOpen(t)&&t.eng&&ROUTE[t.eng]).forEach(t=>ROUTE[t.eng].push({t:t.id}));
 ST.filter(s=>s.reg==='Москва').forEach(s=>{const p=fillP(s),need=p<25?'fill':p>75?'unload':s.trend<=-2&&p<50?'fill':s.trend>=2&&p>55?'unload':s.wash>=21?'wash':null;if(!need)return;
  if(T.some(t=>t.sid===s.id&&isOpen(t)&&(t.cat===need||(need==='wash'&&t.cat==='to'))))return;
  const e=ENG.filter(x=>x.reg==='Москва').filter(x=>x.shift).sort((a,b)=>dist(s,a)-dist(s,b))[0];
  ROUTE[e.id].push({k:need,sid:s.id,n:need==='fill'?Math.round(s.slots*.6)-s.pb:need==='unload'?s.pb-Math.round(s.slots*.5):0,fc:p>=25&&p<=75})});
 Object.keys(ROUTE).forEach(k=>{const e=engById(k);let x=e.x,y=e.y;const r=ROUTE[k],out=[];while(r.length){let bi=0,bd=1e9;r.forEach((st,i)=>{const s=st.t?stOf(tById(st.t)):stById(st.sid);const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;bi=i}});const st=r.splice(bi,1)[0];const s=st.t?stOf(tById(st.t)):stById(st.sid);x=s.x;y=s.y;out.push(st)}ROUTE[k]=out})}
const stopSt=st=>st.t?stOf(tById(st.t)):stById(st.sid);
const STOPK={fill:['Пополнение','⬆'],unload:['Выгрузка','⬇'],wash:['Мойка','🧽']};

/* ---------- оболочка ---------- */
const ROLES={kc:'Оператор КЦ',coord:'Координатор',eng:'Техник',lead:'Руководитель сервиса'};
const DISP={A:'Назначение заявок',B:'Биржа заявок',C:'Маршруты дня'};
const MODELS={A:'Диспетчерская',B:'Биржа заявок',C:'Маршрут дня'};
function sdNav(){const r=S.role,all=['kc','coord','eng','lead'];
 return [['dash','Обзор',['coord','lead']],['tickets','Заявки',['kc','coord','lead']],['new','Новая заявка',['kc']],['disp',DISP[S.model],['coord','lead']],['app','Моя смена',['eng']],['mypb','Мои пауэрбанки',['eng']],['stations','Станции региона',['eng']],['stations','Станции',['kc','coord','lead']],['team','Техники и смены',['coord','lead']],['ot','Переработки',['lead']],['kpi','KPI и отчёты',['lead']],['settings','Настройки SLA',['lead']],['how','Как это работает',all]].filter(x=>x[2].includes(r))}
function badge(k){const o=T.filter(isOpen);return k==='tickets'?o.filter(t=>S.role==='kc'?t.src==='КЦ':true).length:k==='disp'?(S.model==='B'?o.filter(t=>t.st==='pool').length:S.model==='A'?o.filter(t=>['coord','new'].includes(t.st)).length:0):k==='ot'?OT.filter(x=>x.st==='wait').length:0}
const act=k=>S.page===k||(k==='tickets'&&S.page==='ticket')||(k==='stations'&&S.page==='station')||(k==='team'&&S.page==='eng');
const DISPS={A:'Назначение',B:'Биржа',C:'Маршруты'};
function mTabs(){const r=S.role;return r==='kc'?[['tickets','Заявки'],['new'],['stations','Станции'],['more','Ещё']]
 :r==='eng'?[['app','Моя смена'],['mypb','Пауэрбанки'],['stations','Станции'],['more','Ещё']]
 :r==='lead'?[['dash','Обзор'],['tickets','Заявки'],['disp',DISPS[S.model]],['kpi','KPI'],['more','Ещё']]
 :[['dash','Обзор'],['tickets','Заявки'],['disp',DISPS[S.model]],['team','Техники'],['more','Ещё']]}
const mRoots=()=>mTabs().map(x=>x[0]);
function navHtml(){const mi=(k,l,extra)=>`<div class="mi ${act(k)?'on':''}" onclick="A.go('${k}')">${l}${extra||''}</div>`,b=k=>{const n=badge(k);return n?` <span class="new">${n}</span>`:''};
 const grp=(k,t,inner,newb)=>`<div class="grp" onclick="S.open.${k}=!S.open.${k};render()"><span>${t}${newb?' <span class="new">новое</span>':''}</span><span class="mut">${S.open[k]?'⌃':'⌄'}</span></div>${S.open[k]?inner:''}`;
 return grp('sd','Service Desk',sdNav().map(x=>mi(x[0],x[1],b(x[0]))).join(''),1)}
function render(){const m=$('#main'),top=m.scrollTop;
 const r=$('#role');if(r)r.value=S.role;$$('#mseg button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.model));const q=$('#qrt');if(q)q.classList.toggle('on',S.qr);
 $('#hello').textContent='Привет, '+who();$('#hrole').textContent=ROLES[S.role];
 $('#nav').innerHTML=navHtml();
 const ic={dash:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',tickets:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',app:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  stations:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',team:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.9.2 5 2.6 5 5.8"/>',
  disp:'<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H15a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6.5"/>',kpi:'<path d="M3 20h18"/><rect x="5" y="11" width="3" height="7"/><rect x="10.5" y="7" width="3" height="11"/><rect x="16" y="4" width="3" height="14"/>',mypb:'<rect x="7" y="4" width="10" height="17" rx="2"/><path d="M10 2h4M10 10l2-2 2 2M12 8v6"/>'};
 const tb=(k,t,i)=>`<div class="${act(k)?'on':''}" onclick="A.go('${k}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ic[i||k]}</svg>${t}</div>`;
 $('#tabbar').innerHTML=mTabs().map(x=>x[0]==='new'?`<div class="plus" onclick="A.go('new')">+</div>`:tb(x[0],x[1])).join('');
 const mob=app.classList.contains('mobile'),hb=$('#hback');if(hb){const sh=mob&&!mRoots().includes(S.page);hb.hidden=!sh;$('header .logo').hidden=sh}
 app.classList.toggle('srcs',S.srcs);const sb=$('#sbt');if(sb)sb.classList.toggle('on',S.srcs);
 m.innerHTML='<div class="page">'+(S.srcs?SRC_LEGEND():'')+(P[S.page]||P.dash)()+'</div>';
 if(S._nav){m.scrollTop=0;S._nav=false}else m.scrollTop=top;bellUpd()}
function layout(){app.classList.toggle('mobile',document.body.classList.contains('phoneview')||window.innerWidth<768);const pv=$('#pv');if(pv)pv.classList.toggle('on',document.body.classList.contains('phoneview'))}

Object.assign(A,{
 go(p,id,tab){S.hist=S.hist||[];if(mRoots().includes(p)&&!id)S.hist=[];else if(!(S.page===p&&S.id===(id||null)))S.hist.push({p:S.page,id:S.id,tab:S.tab});S.page=p;S.id=id||null;S.tab=tab||'info';S.lim={};S._nav=true;if(p==='new')S.newT0=Date.now();render()},
 back(){if(S.page==='app'&&S.app.scr!=='home')return A.appHome();const h=(S.hist||[]).pop();if(!h)return A.go(mRoots()[0]);S.page=h.p;S.id=h.id;S.tab=h.tab;S.lim={};S._nav=true;render()},
 role(r){S.hist=[];if(r==='eng'&&window.innerWidth>=768&&!document.body.classList.contains('phoneview')){document.body.classList.add('phoneview');S._ap=1;layout()}else if(r!=='eng'&&S._ap){document.body.classList.remove('phoneview');S._ap=0;layout()}S.app.scr='home';S.role=r;S.page=r==='kc'?'new':r==='eng'?'app':r==='lead'?'dash':'disp';if(r==='kc')S.newT0=Date.now();S._nav=true;render()},
 model(m){S.model=m;if(m==='C')buildRoutes();if(S.page==='disp'||S.page==='app'||S.page==='how')render();else render();A.toast('Модель работы: '+MODELS[m]+'. '+(m==='A'?'Заявки распределяет координатор.':m==='B'?'Заявки уходят на биржу техникам рядом.':'Система собирает маршруты дня.'))},
 srcs(){S.srcs=!S.srcs;render();A.toast(S.srcs?'Метки показывают, что уже есть в админке, что нужно уточнить и что добавляет Service Desk':'Метки источников скрыты')},
 phone(){document.body.classList.toggle('phoneview');layout();render()},
 theme(){const d=getComputedStyle(app).getPropertyValue('--card').trim()!=='#fff';app.classList.toggle('dark',!d);app.classList.toggle('light',d)},
 close(){$('#modal').className=''},
 open(h,k){$('#dlg').innerHTML=h;$('#modal').className='on '+(k||'');$('#dlg').scrollTop=0},
 toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(A._t);A._t=setTimeout(()=>e.style.display='none',3600)},
 pick(g,v,el){F[g]=v;[...el.parentNode.children].forEach(b=>b.classList.remove('on'));el.classList.add('on');if(F._cb)F._cb(g,v)},
 set(k,v){S[k]=v;render()},
 flt(k,v,soft){S.flt[k]=v;S.lim={};if(soft&&$('#tbody'))$('#tbody').innerHTML=tBody();else render()},
 more(k,n){S.lim[k]=(S.lim[k]||n)+n;render()},
 bell(){A.open(`<h3>Уведомления</h3>${N.map((n,i)=>`<div class="nt ${n.u?'u':''}" onclick="A.nopen(${i})"><div>${n.t}</div><div class="mut sm">${n.w}</div></div>`).join('')||'<p class="mut">Пока пусто</p>'}<p class="mut sm">Те же уведомления приходят пушем в телефон и, по настройке, на почту.</p>`,'side')},
 nopen(i){const n=N[i];n.u=0;A.close();if(n.tid)A.go('ticket',n.tid);else if(n.page)A.go(n.page);else render()},
 find(q){q=q.trim().toLowerCase();const r=$('#fres');if(!r)return;if(q.length<2){r.innerHTML='';r.hidden=true;return}
  const ts=T.filter(t=>String(t.id).includes(q)).slice(0,4).map(t=>`<div class="fr" onmousedown="A.go('ticket',${t.id})">${chip('Заявка','c-y')} <b>№${t.id}</b> <span class="mut sm">${CAT[t.cat].n} · ${plT(t).n}</span></div>`);
  const ss=ST.filter(s=>(s.code+' '+plOf(s).n+' '+plOf(s).addr).toLowerCase().includes(q)).slice(0,5).map(s=>`<div class="fr" onmousedown="A.go('station',${s.id})">${chip('Станция','c-blue')} <b>${s.code}</b> <span class="mut sm">${plOf(s).n} · ${s.on?'в сети':'не в сети'} · ${fillTxt(s)}</span></div>`);
  r.innerHTML=ts.concat(ss).join('')||'<div class="fr mut">Ничего не найдено</div>';r.hidden=false}
});
