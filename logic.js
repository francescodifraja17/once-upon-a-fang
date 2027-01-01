'use strict';
/* ===== ONCE UPON A FANG — regole e motore della partita (nessun accesso al DOM: si prova anche da node) ===== */

const MINP=4, MAXP=20, TELEMAX=40, TCMAX=120;
/* i lupi sono da 1 a 4 (5 in partite da 17 in su), ma devono restare meno degli altri */
const maxImp=n=>Math.max(1,Math.min(n>16?5:4,Math.ceil(n/2)-1));
/* i personaggi riempiono al massimo 17 posti (16, e i Gemelli ne prendono due): il resto sono lupi */
const minImp=n=>Math.max(1,n-17);
/* quanti lupi consigliamo */
const sugImp=n=>n<8?1:n<12?2:n<17?3:4;

/* ---- i sedici personaggi ---- */
const CHARS={
 Veggente:{g:'f',d:'Vive sola in fondo al paese. Legge le ossa, le stelle e soprattutto le facce.',
  ab:'La vista',ad:'Ogni notte sceglie un giocatore e scopre subito se è un lupo.',kind:'target',fn:'Indagine'},
 Guaritrice:{g:'f',d:'Erbe, bende e poche domande. In paese le devono tutti qualcosa.',
  ab:'Veglia',ad:'Ogni notte protegge un giocatore dai lupi e gli toglie 20 di Paranoia. Mai lo stesso per due notti di fila, e sé stessa una volta sola per partita.',kind:'target',self:1,fn:'Protezione'},
 Medium:{g:'f',d:'Accende una candela per ogni morto. Qualche volta la candela risponde.',
  ab:'Candela dei morti',ad:'Ogni notte interroga un morto e scopre se era un lupo.',kind:'target',fn:'Indagine'},
 Cacciatore:{g:'m',d:'Conosce il bosco meglio di casa sua. Dorme con il fucile carico accanto.',
  ab:'Ultimo colpo',ad:'Ogni notte prende di mira un giocatore. Se il Cacciatore muore quella notte o il giorno dopo, muore anche il suo bersaglio.',kind:'target',fn:'Vendetta'},
 Cavaliere:{g:'m',d:'È tornato dalla guerra con mezza armatura e un sonno leggerissimo.',
  ab:'Armatura',ad:'La prima volta che i lupi lo attaccano, sopravvive. In più è coraggioso: la sua Paranoia sale solo della metà.',kind:'passive',fn:'Sopravvivenza'},
 Fabbro:{g:'m',d:'Martello, incudine e la chiave di ogni porta del paese.',
  ab:'Porta sbarrata',ad:'Una volta per partita sbarra la porta di un giocatore: la notte dopo quello non può usare il suo potere. Se è un lupo, non può attaccare.',kind:'target',once:1,fn:'Blocco'},
 Contessa:{g:'f',d:'Abita il castello sulla collina. Non dorme mai due volte nella stessa stanza.',
  ab:'Controfigura',ad:'Ogni notte sceglie un giocatore come controfigura. Se quella notte i lupi attaccano lei, muore lui al suo posto. Funziona una volta sola.',kind:'target',trig:1,fn:'Scambio'},
 Falsario:{g:'m',d:'Scrive testamenti, lettere d\'amore e confessioni. Quasi mai le sue.',
  ab:'Prove false',ad:'Una volta per partita prepara prove false su un giocatore, anche su sé stesso: la notte dopo Veggente e Sentinella vedono il contrario della verità.',kind:'target',once:1,self:1,fn:'Depistaggio'},
 Comare:{g:'f',d:'Sempre alla finestra. Se passa un gatto, lei sa di chi è.',
  ab:'Dietro la tenda',ad:'Ogni notte, dalla seconda, scopre quante persone sono andate da un giocatore la notte prima. Non scopre chi.',kind:'target',late:1,fn:'Spionaggio'},
 Sentinella:{g:'m',d:'Fa il giro delle mura con una lanterna e una fiaschetta.',
  ab:'Impronte',ad:'Ogni notte, dalla seconda, scopre se un giocatore ha dormito a casa la notte prima. I lupi escono, ma esce anche chi va da qualcuno con il suo potere.',kind:'target',late:1,fn:'Spionaggio'},
 Cantastorie:{g:'m',d:'Conosce tutte le ballate sui lupi. Alcune non sono inventate.',
  ab:'La ballata dei lupi',ad:'Una volta per partita scopre quanti lupi sono ancora vivi, ma non chi sono.',kind:'free',once:1,fn:'Indagine'},
 Gemelli:{g:'p',d:'Fratello e sorella. Finiscono le frasi l\'uno dell\'altra, e a volte anche le liti.',
  ab:'Legame di sangue',ad:'Sono due giocatori e sanno l\'uno dell\'altra. Se alla fine sono vivi entrambi, vincono insieme, chiunque vinca. Possono parlarsi in segreto ogni notte (online sempre).',kind:'twin',fn:'Legame'},
 Ladro:{g:'m',d:'Entra dalle finestre e saluta sempre prima di uscire.',
  ab:'Mani leste',ad:'Una notte sì e una no ruba un potere a caso a un altro giocatore e lo usa subito, anche se quello l\'aveva già finito. Il derubato, per quella notte, resta senza.',kind:'passive',fn:'Furto'},
 Pifferaio:{g:'m',d:'È arrivato con la fiera e non se n\'è più andato. La sua musica resta in testa.',
  ab:'Melodia',ad:'Ogni notte incanta un giocatore, che non se ne accorge. Gioca da solo: vince se tutti gli altri giocatori vivi sono incantati.',kind:'target',fn:'Incanto',solo:1},
 Borgomastro:{g:'m',d:'Ha il sigillo del paese e un\'opinione su tutto.',
  ab:'Grazia',ad:'Una volta per partita, di notte, grazia un giocatore, anche sé stesso: il giorno dopo non può essere eliminato né con il voto né con il duello.',kind:'target',once:1,self:1,fn:'Immunità'},
 Oste:{g:'m',d:'Il suo vino costa poco. Il mal di testa è compreso nel prezzo.',
  ab:'Vino pesante',ad:'Una volta per partita fa ubriacare un giocatore: il giorno dopo quello non può votare.',kind:'target',once:1,fn:'Silenzio'}
};
const CHAR_ORDER=Object.keys(CHARS);
/* il Lupo è un ruolo come gli altri: chi lo riceve non ha un secondo personaggio */
CHARS.Lupo={g:'m',d:'Di giorno saluta tutti per nome. Di notte pure, ma da più vicino.',
 ab:'Il branco',ad:'Ogni notte sceglie con gli altri lupi chi sbranare. Può anche ululare per far salire la Paranoia. Vince quando i lupi sono tanti quanti gli altri.',kind:'passive',fn:'Lupo'};
/* il Ladro può usare solo i poteri attivi di notte */
const STEALABLE=['Veggente','Guaritrice','Medium','Cacciatore','Fabbro','Contessa','Falsario','Comare','Sentinella','Cantastorie','Borgomastro','Oste'];

/* ---- i jolly: ruoli con un obiettivo tutto loro, al massimo uno per partita. Per il Veggente non sono lupi ---- */
const CORR={
 indemoniato:{n:'L\'Indemoniato',d:'Stai dalla parte dei lupi: **vinci se vincono loro**, anche se muori prima. Tu sai chi sono, loro non sanno di te: potrebbero anche sbranarti. Per il Veggente non sei un lupo: confondi le acque.'},
 giullare:{n:'Il Giullare',d:'Vuoi farti cacciare. **Vinci da solo se il villaggio ti elimina di giorno**, e la partita finisce lì. Se muori di notte, hai perso. Fatti sospettare, ma senza esagerare.'},
 eretico:{n:'L\'Eretico',d:'Ogni notte converti un giocatore, che non se ne accorge. **Vinci anche tu**, chiunque vinca, se alla fine sei vivo e i tuoi convertiti **morti** sono più di quelli ancora **vivi**.'}
};
const COR_KEYS=Object.keys(CORR), corName=k=>k[0].toUpperCase()+k.slice(1);
/* anche i jolly sono ruoli a sé: chi ne riceve uno non ha un altro personaggio */
CHARS.Indemoniato={g:'m',d:'Sente i lupi parlare. Gli danno ragione.',ab:'Voci nel bosco',ad:'Sai chi sono i lupi, ma loro non sanno di te. Vinci se vincono loro.',kind:'passive',fn:'Jolly'};
CHARS.Giullare={g:'m',d:'Ride ai funerali. Anche al suo.',ab:'L\'ultima risata',ad:'Fatti eliminare di giorno: vinci da solo. Se muori di notte, hai perso.',kind:'passive',fn:'Jolly'};
CHARS.Eretico={g:'m',d:'Predica piano, a uno a uno.',ab:'Conversione',ad:'Ogni notte converti un giocatore. Vinci se alla fine sei vivo e i convertiti morti sono più di quelli vivi.',kind:'passive',fn:'Jolly'};

/* ---- la Paranoia: ognuno ha la sua, da 0 a 100. La alzano gli ululati; a 100 si diventa un lupo ---- */
const FEAR={start:0,tutti:10,uno:35,cura:20,eco:10,max:100};
/* più lupi ci sono, meno vale l'ululato di ognuno: insieme restano più forti, ma non il doppio */
const howlV=n=>{ n=Math.sqrt(Math.max(1,n)); return {tutti:Math.round(FEAR.tutti/n),uno:Math.round(FEAR.uno/n)}; };
function fearAdd(x,v){ const p=G.pl[x]; if(!p.alive||p.imp)return; if(p.c==='Cavaliere'&&v>0)v=Math.ceil(v/2); p.fear=Math.max(0,Math.min(FEAR.max,p.fear+v)); }

/* la Paranoia media del villaggio (i lupi non contano): disturba le schermate di tutti e quelle dei morti */
function fearAvg(){ const a=innAlive(); return a.length?Math.round(a.reduce((s,x)=>s+G.pl[x].fear,0)/a.length):0; }

/* ---- stato ---- */
let G=null;
const MAXL=3; /* le vite di ognuno: da 1 a 3, si scelgono prima della partita */
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; };
const pick=a=>a[rnd(a.length)];

function newMatch(names,nImp,opt){
 const n=names.length; opt=opt||{};
 if(n<MINP||n>MAXP)throw new Error('giocatori');
 nImp=Math.max(minImp(n),Math.min(maxImp(n),nImp|0));
 /* il Veggente c'è sempre; i Gemelli occupano due posti; il Pifferaio gioca da solo e compare da 6 giocatori */
 /* prima si tolgono i posti dei lupi, poi si distribuiscono i personaggi */
 const nv=n-nImp, chars=['Veggente'];
 shuffle(CHAR_ORDER.slice(1)).forEach(c=>{
  if(chars.length>=nv)return;
  if(c==='Pifferaio'&&n<6)return;
  if(c==='Gemelli'){ if(nv-chars.length>=2)chars.push(c,c); return; }
  chars.push(c);
 });
 /* resta un posto solo e mancano i Gemelli: entrano loro e uno esce */
 if(chars.length<nv&&chars.indexOf('Gemelli')<0){ chars.splice(1+rnd(chars.length-1),1); chars.push('Gemelli','Gemelli'); }
 /* il jolly compare a caso, sempre o mai, da 5 giocatori in su, e prende il posto di un abitante */
 const cm=opt.cor||'caso';
 if(n>=5&&(cm==='sempre'||(cm==='caso'&&Math.random()<.6))){ const L=chars.map((c,i)=>i).filter(i=>i&&chars[i]!=='Gemelli'&&!CHARS[chars[i]].solo); if(L.length)chars[pick(L)]=corName(pick(COR_KEYS)); }
 for(let i=0;i<nImp;i++)chars.push('Lupo');
 shuffle(chars);
 const lives=Math.max(1,Math.min(MAXL,opt.lives|0));
 G={v:1,day:0,phase:'deal',k:0,
  pl:names.map((nm,i)=>({name:nm,c:chars[i],imp:chars[i]==='Lupo',alive:true,lives:lives,out:null,used:{},self:0,cor:CORR[chars[i].toLowerCase()]?chars[i].toLowerCase():null,conv:false,hyp:false,fear:FEAR.start,mor:null,seen:[],memo:[]})),
  vote:opt.vote||'segreto',timer:opt.timer==null?180:opt.timer,cor:opt.cor||'caso',lives:lives,bonus:!!opt.bonus,
  night:null,last:null,winner:null,nurseLast:{},fx:[],vis:null,voices:[],hist:[],tele:[],pkq:{},pkjs:{},mid:Math.random().toString(36).slice(2,8),nImp0:nImp,duel:null};
 return G;
}
const alive=()=>G.pl.map((p,i)=>i).filter(i=>G.pl[i].alive);
const impAlive=()=>alive().filter(i=>G.pl[i].imp);
const innAlive=()=>alive().filter(i=>!G.pl[i].imp);
const impOf=impAlive;
/* l'Indemoniato conosce i lupi vivi, compresi quelli nuovi; i lupi non sanno niente di lui */
const demOf=i=>G.pl[i].cor==='indemoniato'?impOf().map(nm):null;
const nm=i=>G.pl[i]?G.pl[i].name:'?';
const nmL=n=>n.length<2?n.join(''):n.slice(0,-1).join(', ')+' e '+n[n.length-1];
const nmList=a=>nmL(a.map(nm));
const twinOf=i=>G.pl.findIndex((p,x)=>x!==i&&p.c==='Gemelli');
/* gli effetti preparati di notte: valgono solo per il giorno (o la notte) scritto */
const hasFx=(k,t)=>G.fx.find(e=>e.k===k&&e.t===t&&e.day===G.day);
const barred=i=>!!hasFx('porta',i);

/* il Pifferaio vince da solo quando tutti gli altri vivi sono incantati */
const pifWin=()=>alive().some(x=>G.pl[x].c==='Pifferaio'&&!G.pl[x].imp&&alive().length>1&&alive().every(y=>y===x||G.pl[y].hyp));
function winCheck(){
 if(G.winner)return G.winner;
 if(pifWin())return G.winner='pif';
 if(!impAlive().length)return G.winner='inn';
 if(impAlive().length>=innAlive().length)return G.winner='imp';
 return null;
}

/* ---- la notte ---- */
const ghosts=()=>G.pl.map((p,i)=>i).filter(i=>!G.pl[i].alive&&G.pl[i].out.how!=='abbandono');
function nightStart(){
 G.day++;
 G.night={ord:alive(),k:0,ab:{},kv:{},hv:{},eco:{},nImp:impAlive().length,cv:{},sus:{},out:{},eord:ghosts(),ek:0};
 G.phase='night'; theft();
}
/* il Ladro ruba nelle notti dispari: un potere a caso, di un altro vivo, che stanotte si possa usare.
   Vale anche un potere già finito, perché lo usa lui */
const theftNight=()=>G.day%2===1;
function theft(){
 G.pl.forEach((p,i)=>{ if(!p.alive||p.imp||p.c!=='Ladro'||!theftNight()||barred(i))return;
  const V=alive().filter(x=>{ const q=G.pl[x], C=CHARS[q.c]; return x!==i&&!q.imp&&STEALABLE.indexOf(q.c)>=0&&(C.kind==='free'||abTargets(i,q.c).length>0); });
  if(V.length){ const v=pick(V); p.loot={v:v,c:G.pl[v].c,day:G.day}; } });
}
/* il bottino vale solo per la notte del furto */
const lootOf=i=>{ const l=G.pl[i].loot; return l&&l.day===G.day?l:null; };
const robbedBy=i=>G.pl.findIndex((q,x)=>q.alive&&q.c==='Ladro'&&lootOf(x)&&lootOf(x).v===i);
const spent=i=>{ const p=G.pl[i], C=CHARS[p.c]; return !!((C.once||C.trig)&&p.used.ab); };
/* il personaggio di cui i usa il potere stanotte: il suo, o quello rubato */
const roleOf=i=>{ const l=G.pl[i].c==='Ladro'&&lootOf(i); return l?l.c:G.pl[i].c; };
function abTargets(i,c){
 const p=G.pl[i]; c=c||p.c; const C=CHARS[c];
 if(C.kind!=='target'||(C.late&&!G.vis))return [];
 if(c==='Medium')return G.pl.map((q,t)=>t).filter(t=>!G.pl[t].alive&&p.seen.indexOf(t)<0);
 return alive().filter(t=>{
  if(t===i)return !!C.self&&!(c==='Guaritrice'&&p.self>=1);
  if(c==='Guaritrice'&&G.nurseLast[i]===t)return false;
  if(c==='Pifferaio'&&G.pl[t].hyp)return false;
  return true;
 });
}
/* può usare il potere stanotte? '' = sì, altrimenti il perché */
function abWhy(i){
 const p=G.pl[i], c=roleOf(i), C=CHARS[c];
 if(p.imp)return 'imp';
 if(c==='Ladro')return barred(i)?'porta':theftNight()?'empty':'rest';
 if(C.kind==='passive')return 'passive';
 if(barred(i))return 'porta';
 if(C.kind==='twin')return 'twin';
 if(c===p.c&&spent(i))return 'spent';
 if(c===p.c&&robbedBy(i)>=0)return 'robbed';
 if(C.kind!=='free'&&!abTargets(i,c).length)return C.late&&!G.vis?'late':c==='Medium'?'nodead':'none';
 return '';
}
const abAvail=i=>!abWhy(i);
/* i Gemelli si parlano finché sono vivi tutti e due, anche se uno è diventato lupo o ha la porta sbarrata */
const twinTalk=i=>{ if(G.pl[i].c!=='Gemelli'||!G.pl[i].alive)return false; const t=twinOf(i); return t>=0&&G.pl[t].alive; };
/* tutto quello che serve per mostrare il passo del potere, uguale sul telefono unico e online */
function abInfo(i){
 const p=G.pl[i], c=roleOf(i), why=abWhy(i), P=x=>({i:x,name:nm(x)}), l=p.c==='Ladro'?lootOf(i):null;
 const o={c:c,own:p.c,kind:CHARS[c].kind,avail:!why,why:why,T:why||p.imp?[]:abTargets(i,c).map(P),memo:p.memo.slice(-6)};
 if(p.c==='Gemelli'){ const t=twinOf(i); o.twin=t>=0?nm(t):null; o.twinDead=t<0||!G.pl[t].alive; o.talk=twinTalk(i); o.inbox=G.tele.filter(m=>m.to===i&&!m.read).map(m=>m.t); }
 if(p.c==='Pifferaio')o.hyp=alive().filter(x=>x!==i&&G.pl[x].hyp).map(nm);
 if(l)o.loot={ok:true};
 if(c==='Guaritrice'&&G.nurseLast[i]!=null&&G.pl[G.nurseLast[i]].alive)o.nurseLast=nm(G.nurseLast[i]);
 return o;
}
const killTargets=i=>barred(i)?[]:innAlive();
const convTargets=i=>alive().filter(t=>t!==i);
const susTargets=i=>alive().filter(t=>t!==i);
/* chi non ha niente da fare dice di chi sospetta: così tutti toccano lo schermo, e nessuno si tradisce */
const needSus=i=>{ const p=G.pl[i]; return p.imp||p.cor==='eretico'?barred(i):!abAvail(i); };

/* tutto quello che serve alla schermata della notte di un giocatore */
function nightData(i){
 const N=G.night, p=G.pl[i], P=x=>({i:x,name:nm(x)});
 return {day:G.day,dem:demOf(i),fear:p.imp?0:p.fear,ab:abInfo(i),barred:barred(i),sus:needSus(i),susT:susTargets(i).map(P),
  killT:p.imp?killTargets(i).map(x=>({i:x,name:nm(x),s:G.pl[x].fear})):[],single:p.imp&&N.nImp===1,hv:p.imp?howlV(N.nImp):null,
  howls:p.imp?Object.keys(N.hv).map(Number).filter(x=>x!==i).map(x=>nm(x)+(N.hv[x].m==='tutti'?' ulula a tutti':' ulula a **'+nm(N.hv[x].t)+'**')):[],mates:p.imp?impOf().filter(x=>x!==i).map(nm):[],
  kv:p.imp?Object.keys(N.kv).map(Number).filter(x=>x!==i).map(x=>({by:nm(x),t:nm(N.kv[x])})):[],
  convT:p.cor==='eretico'?convTargets(i).map(P):[],conv:p.cor==='eretico'?G.pl.filter((q,x)=>q.conv&&q.alive&&x!==i).map(q=>q.name):[],convD:p.cor==='eretico'?G.pl.filter((q,x)=>q.conv&&!q.alive&&x!==i).map(q=>q.name):[]};
}
/* la scelta di un giocatore: {ab:{t}|null, kill, conv, tele, sus}. Le scoperte arrivano subito, solo a lui */
function nightAct(i,ch){
 const N=G.night, p=G.pl[i]; ch=ch||{};
 if(!N||N.ord.indexOf(i)<0||N.ab[i]!==undefined)return false;
 let ab=null, tele='';
 const kill=ch.kill!=null?+ch.kill:null, conv=ch.conv!=null?+ch.conv:null, howl=ch.howl||null;
 if(p.imp){ if(ch.ab)return false; if(!barred(i)){
  /* un lupo solo può sbranare e anche ululare; se il branco è più grande, ognuno sceglie una delle due cose */
  const K=killTargets(i); if(kill==null&&!howl)return false; if(kill!=null&&howl&&N.nImp>1)return false;
  if(kill!=null&&K.indexOf(kill)<0)return false; if(howl&&(['tutti','uno'].indexOf(howl.m)<0||(howl.m==='uno'&&K.indexOf(+howl.t)<0)))return false; } }
 if(p.cor==='eretico'&&!barred(i)&&(conv==null||convTargets(i).indexOf(conv)<0))return false;
 const c=roleOf(i), C=CHARS[c];
 if(ch.ab){
  if(!abAvail(i))return false;
  if(C.kind==='free')ab={t:null,c:c};
  else { const t=+ch.ab.t; if(abTargets(i,c).indexOf(t)<0)return false; ab={t:t,c:c}; }
 }
 if(ch.tele!=null&&String(ch.tele).trim()){ if(!twinTalk(i))return false; tele=String(ch.tele).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,TELEMAX); }
 /* da qui in poi si scrive: tutto è già stato controllato */
 if(p.imp&&!barred(i)){ if(kill!=null)N.kv[i]=kill; if(howl)N.hv[i]={m:howl.m,t:howl.m==='uno'?+howl.t:null}; }
 if(p.cor==='eretico'&&!barred(i))N.cv[i]=conv;
 if(ch.sus!=null&&needSus(i)&&susTargets(i).indexOf(+ch.sus)>=0)N.sus[i]=+ch.sus;
 if(p.c==='Gemelli')G.tele.forEach(m=>{ if(m.to===i)m.read=1; });
 if(tele)G.tele.push({from:i,to:twinOf(i),t:tele,day:G.day});
 N.ab[i]=ab;
 N.out[i]=ab?discover(i,ab):null;
 return true;
}
/* cosa scopre subito chi ha indagato (null = il potere non dà notizie) */
function discover(i,a){
 const t=a.t, T=t!=null?nm(t):'', f=t!=null&&!!hasFx('falso',t), p=G.pl[i]; let x=null;
 if(a.c==='Veggente'){ const y=G.pl[t].imp!==f; x={y:y,t:'**'+T+'** '+(y?'**è un lupo**.':'**non è un lupo**.')}; }
 else if(a.c==='Medium'){ const y=G.pl[t].imp; p.seen.push(t); x={y:y,t:'**'+T+'** '+(y?'**era un lupo**.':'**non era un lupo**.')}; }
 else if(a.c==='Sentinella'){ const y=!!G.vis.out[t]!==f; x={y:y,t:'La notte prima **'+T+'** '+(y?'**non ha dormito a casa**.':'**ha dormito nel suo letto**.')}; }
 else if(a.c==='Comare'){ const n=(G.vis.to[t]||[]).filter(v=>v!==i).length; x={y:n>0,t:'La notte prima da **'+T+'** '+(n?(n===1?'è andata **una persona**.':'sono andate **'+n+' persone**.'):'**non è andato nessuno**.')}; }
 else if(a.c==='Cantastorie'){ const n=impAlive().length; x={y:true,t:n===1?'È rimasto **un lupo**.':'Sono rimasti **'+n+' lupi**.'}; }
 if(x)p.memo.push({day:G.day,t:x.t});
 return x;
}
/* chi non sceglie in tempo: il gioco decide per lui. I poteri che si usano una volta sola non vengono sprecati */
function nightAuto(i){
 const N=G.night, p=G.pl[i], ch={ab:null};
 if(!N||N.ord.indexOf(i)<0||N.ab[i]!==undefined)return false;
 if(p.imp){ const mate=Object.keys(N.kv).map(x=>N.kv[x]), K=killTargets(i); if(K.length)ch.kill=mate.length?pick(mate):pick(K); }
 else {
  if(p.cor==='eretico'){ const C=convTargets(i), F=C.filter(x=>!G.pl[x].conv); ch.conv=pick(F.length?F:C); }
  const c=roleOf(i), C=CHARS[c];
  if(abAvail(i)&&!C.once&&!C.trig&&C.kind!=='twin'&&c!=='Cacciatore')ch.ab={t:pick(abTargets(i,c))};
 }
 return nightAct(i,ch);
}
/* i fantasmi: una mossa a testa. Chi stava col villaggio calma un vivo, chi stava coi lupi lo spaventa. Una calma e uno spavento per notte in tutto */
const ecoKind=e=>G.pl[e].imp||G.pl[e].cor==='indemoniato'?'spavento':'calma';
const ecoInfo=e=>{ const N=G.night, k=ecoKind(e), d=N&&N.eco[k]; return {k:k,v:FEAR.eco,free:!!N&&!d,mine:!!d&&d.by===e,T:alive().map(x=>({i:x,name:nm(x)}))}; };
function ecoAct(e,t){ const N=G.night, k=ecoKind(e); t=+t; if(!N||N.eord.indexOf(e)<0||N.eco[k]||!G.pl[t]||!G.pl[t].alive)return false; N.eco[k]={t:t,by:e}; return true; }
function killChoice(){
 const N=G.night, c={}; Object.keys(N.kv).forEach(i=>{ const t=N.kv[i]; if(G.pl[t].alive)c[t]=(c[t]||0)+1; });
 const ks=Object.keys(c); if(!ks.length)return -1;
 const mx=Math.max(...ks.map(k=>c[k])); return +pick(ks.filter(k=>c[k]===mx));
}
/* chi ha più di una vita ne perde una e resta in gioco (finisce in G.hurt). Chi è all'ultima muore; se era il Cacciatore (o il Ladro con il suo fucile) si porta via il bersaglio. Rende i morti in ordine */
function die(x,how){
 const p=G.pl[x], L=[x]; if(!p.alive)return [];
 if(p.lives>1){ p.lives--; (G.hurt=G.hurt||[]).push(x); return []; }
 p.lives=0; p.alive=false; p.out={how:how,day:G.day};
 const y=p.prey&&p.prey.day===G.day?p.prey.t:-1;
 return y>=0&&G.pl[y].alive?L.concat(die(y,'colpo')):L;
}
/* la vita bonus, una volta a testa: chi muore torna con un personaggio che in questa partita non c'è, e riparte da zero.
   Chi è un lupo resta un lupo: se cambiasse squadra conoscerebbe il branco. Rende chi è tornato */
function rebirth(L){
 if(!G.bonus||G.winner)return [];
 return L.filter(x=>{ const p=G.pl[x]; if(p.alive||p.bon)return false;
  p.bon=1; p.reb=G.day; p.alive=true; p.lives=1; p.out=null; p.fear=FEAR.start; p.prey=null; p.loot=null; p.conv=false; p.hyp=false;
  if(!p.imp){
   const no=['Gemelli','Pifferaio'], ok=CHAR_ORDER.filter(c=>no.indexOf(c)<0), F=ok.filter(c=>!G.pl.some(q=>q.c===c||q.was===c));
   p.was=p.c; p.c=pick(F.length?F:ok.filter(c=>c!==p.was)); p.cor=null; p.used={}; p.self=0; p.seen=[]; p.memo=[]; delete G.nurseLast[x];
  }
  return true; });
}
const rebH=x=>'✨ '+nm(x)+' torna in gioco con la vita bonus: '+(G.pl[x].imp?'è ancora un lupo':'ora è '+G.pl[x].c)+'.';
const livesTx=n=>n===1?'resta una vita':'restano '+n+' vite';
/* fine della notte. Ordine: protezioni, attacco, Cacciatore, incanti e conversioni, effetti per il giorno e la notte dopo, furti */
function nightResolve(){
 const N=G.night, P=G.pl, A=N.ord.filter(i=>N.ab[i]), by=c=>A.filter(i=>N.ab[i].c===c), T=i=>N.ab[i].t;
 const H=histDay().n, prot={}; let swap=-1, saved='', deads=[]; G.hurt=[];
 const nl={}; by('Guaritrice').forEach(i=>{ prot[T(i)]=1; nl[i]=T(i); if(T(i)===i)P[i].self++; }); G.nurseLast=nl;
 by('Cacciatore').forEach(i=>{ P[i].prey={t:T(i),day:G.day}; });
 const k0=killChoice(); let k=k0;
 /* la controfigura: se i lupi attaccano la Contessa e nessuno la protegge, il colpo va su chi ha scelto */
 const ct=k>=0?by('Contessa').find(i=>i===k):null;
 if(ct!=null&&!prot[k]&&P[T(ct)].alive){ swap=k; k=T(ct); if(P[ct].c==='Contessa')P[ct].used.ab=1; }
 if(k>=0){
  if(prot[k])saved='c\'era chi vegliava';
  else if(P[k].c==='Cavaliere'&&!P[k].imp&&!P[k].used.ab){ saved='armatura del Cavaliere'; P[k].used.ab=1; }
  else deads=die(k,'notte');
 }
 /* la Paranoia: ululati, fantasmi, poi la Guaritrice */
 const hv=N.hv, hk=Object.keys(hv).map(Number), V=howlV(N.nImp), alone=hk.filter(i=>hv[i].m==='uno');
 hk.forEach(i=>{ if(hv[i].m==='tutti')P.forEach((q,x)=>fearAdd(x,V.tutti)); else fearAdd(hv[i].t,V.uno); });
 if(N.eco.spavento)fearAdd(N.eco.spavento.t,FEAR.eco); if(N.eco.calma)fearAdd(N.eco.calma.t,-FEAR.eco);
 Object.keys(prot).forEach(t=>fearAdd(+t,-FEAR.cura));
 /* chi è uscito e da chi è andato: lo scopriranno Comare e Sentinella la notte dopo */
 const vis={out:{},to:{}}, go=(i,t)=>{ if(t==null||t===i||!P[t])return; vis.out[i]=1; (vis.to[t]=vis.to[t]||[]); if(vis.to[t].indexOf(i)<0)vis.to[t].push(i); };
 A.forEach(i=>{ if(N.ab[i].c!=='Medium')go(i,T(i)); });
 Object.keys(N.cv).forEach(i=>go(+i,N.cv[i]));
 alone.forEach(i=>go(i,hv[i].t)); hk.forEach(i=>{ vis.out[i]=1; });
 if(k0>=0)Object.keys(N.kv).forEach(i=>go(+i,k0));
 G.vis=vis;
 Object.keys(N.cv).forEach(i=>{ P[N.cv[i]].conv=true; });
 by('Pifferaio').forEach(i=>{ if(P[T(i)].alive)P[T(i)].hyp=true; });
 /* gli effetti: il giorno dopo (Borgomastro, Oste) o la notte dopo (Fabbro, Falsario) */
 G.fx=G.fx.filter(e=>e.day>G.day);
 const FX={Borgomastro:['grazia',0],Oste:['vino',0],Fabbro:['porta',1],Falsario:['falso',1]};
 A.forEach(i=>{ const c=N.ab[i].c, f=FX[c], ok=!f||P[T(i)].alive;
  if(f&&ok)G.fx.push({k:f[0],t:T(i),day:G.day+f[1],by:i});
  if(ok&&CHARS[c].once&&P[i].c===c)P[i].used.ab=1; /* se il bersaglio è morto, il potere non va sprecato */
 });
 /* la cronologia: chi ha fatto cosa, svelata a fine partita */
 const VB={Veggente:'ha esaminato',Guaritrice:'ha protetto',Medium:'ha interrogato lo spirito di',Cacciatore:'ha preso di mira',Fabbro:'ha sbarrato la porta di',Contessa:'ha scelto come controfigura',Falsario:'ha preparato prove false su',Comare:'ha spiato la casa di',Sentinella:'ha cercato le impronte di',Pifferaio:'ha incantato',Borgomastro:'ha graziato',Oste:'ha fatto ubriacare'};
 N.ord.forEach(i=>{ const a=N.ab[i];
  if(P[i].c==='Ladro'&&lootOf(i))H.push(who(i)+' ha rubato «'+CHARS[lootOf(i).c].ab+'» a '+nm(lootOf(i).v)+'.');
  if(barred(i))H.push(who(i)+' aveva la porta sbarrata.');
  if(N.kv[i]!=null)H.push(who(i)+' voleva sbranare '+nm(N.kv[i])+'.');
  if(hv[i])H.push(who(i)+(hv[i].m==='tutti'?' ha ululato a tutto il villaggio (+'+V.tutti+' di Paranoia).':' ha ululato sotto la finestra di '+nm(hv[i].t)+' (+'+V.uno+' di Paranoia).'));
  if(N.cv[i]!=null)H.push(who(i)+' ha convertito '+nm(N.cv[i])+'.');
  if(a)H.push(who(i)+' '+(a.c==='Cantastorie'?'ha contato i lupi':VB[a.c]+' '+(a.t===i?'sé stesso':nm(a.t)))+(a.c!==P[i].c?' con il potere rubato':'')+'.');
  if(N.sus[i]!=null)H.push(who(i)+' sospettava di '+nm(N.sus[i])+'.');
 });
 G.tele.filter(m=>m.day===G.day).forEach(m=>H.push(who(m.from)+' ha scritto al gemello: «'+m.t+'».'));
 if(swap>=0)H.push('I lupi hanno attaccato '+nm(swap)+', ma al suo posto c\'era '+nm(k)+'.');
 if(k<0)H.push('I lupi non hanno attaccato nessuno.');
 else H.push(saved?'I lupi hanno attaccato '+nm(k)+' senza riuscirci ('+saved+').':!deads.length?'🩸 I lupi hanno ferito '+nm(k)+': '+livesTx(P[k].lives)+'.':'☠ I lupi hanno sbranato '+nm(k)+'.');
 deads.slice(1).forEach(x=>H.push('☠ Il fucile di chi moriva ha colpito '+nm(x)+'.'));
 if(deads.length)G.hurt.forEach(x=>H.push('🩸 Il fucile di chi moriva ha ferito '+nm(x)+': '+livesTx(P[x].lives)+'.'));
 ['calma','spavento'].forEach(k=>{ const e=N.eco[k]; if(e)H.push('Il fantasma di '+nm(e.by)+(k==='calma'?' ha calmato ':' ha spaventato ')+nm(e.t)+'.'); });
 /* a 100 di Paranoia si diventa un lupo */
 const turned=alive().filter(x=>!P[x].imp&&P[x].fear>=FEAR.max);
 turned.forEach(x=>{ H.push('🐺 '+who(x)+' ha ceduto alla Paranoia: ora è un lupo.'); P[x].imp=true; P[x].cor=null; P[x].conv=false; P[x].mor=G.day; });
 const reb=rebirth(deads); reb.forEach(x=>H.push(rebH(x))); deads=deads.filter(x=>reb.indexOf(x)<0);
 G.last={deads:deads,reb:reb,hurt:G.hurt,howl:hk.length>alone.length?1:0,win:alone.length?1:0,turned:turned.length}; G.night=null;
 return G.last;
}

/* ---- il voto ---- */
const fxToday=k=>{ const e=G.fx.find(e=>e.k===k&&e.day===G.day&&G.pl[e.t].alive); return e?e.t:-1; };
const safeToday=()=>fxToday('grazia'), blkToday=()=>fxToday('vino');
function voteStart(){ const b=blkToday(); G.vt={ord:alive().filter(x=>x!==b),k:0,v:{},blk:b}; }
const voteOpts=i=>alive().filter(t=>t!==i);
function voteCast(i,t){
 const V=G.vt; t=+t; if(V.ord.indexOf(i)<0||V.v[i]!==undefined||(t!==-1&&voteOpts(i).indexOf(t)<0))return false;
 V.v[i]=t; return true;
}
/* chi ha più voti esce; «nessuno» con altrettanti voti vince; pari tra due o più = duello */
function voteTally(){
 const V=G.vt, c={}; Object.keys(V.v).forEach(i=>{ const t=V.v[i]; c[t]=(c[t]||0)+1; });
 const ppl=Object.keys(c).map(Number).filter(t=>t>=0), top=ppl.length?Math.max(...ppl.map(t=>c[t])):0, res={c:c,out:-1};
 if(!top||(c[-1]||0)>=top){ res.kind='none'; return res; }
 const lead=ppl.filter(t=>c[t]===top);
 if(lead.length>1){ res.kind='tie'; res.tie=lead; } else { res.kind='out'; res.out=lead[0]; }
 return res;
}
function voteApply(res){
 if(res.kind==='out'&&safeToday()===res.out){ res.kind='saved'; res.saved=res.out; res.out=-1; }
 /* con più vite, chi perde il voto o il duello resta in gioco finché non finisce l'ultima */
 G.hurt=[]; if(res.kind==='out'){ res.outs=die(res.out,res.duel?'duello':'voto'); if(!res.outs.length)res.kind='hurt'; res.hurt=G.hurt; }
 const H=histDay().d, V=G.vt;
 if(!res.duel&&res.kind!=='left'){
  if(V&&V.blk>=0)H.push(who(V.blk)+' aveva bevuto troppo e non ha votato.');
  if(V&&Object.keys(V.v).length)Object.keys(V.v).forEach(i=>H.push(who(+i)+' ha votato '+(V.v[i]<0?'nessuno':nm(V.v[i]))+'.')); else H.push('Voto a voce.');
 }
 H.push(res.kind==='out'?(res.duel?'⚖ '+who(res.out)+' ha perso il duello ed esce.':'⚖ Il villaggio ha eliminato '+who(res.out)+'.'):res.kind==='hurt'?'🩸 '+who(res.out)+(res.duel?' ha perso il duello':' ha perso il voto')+' e una vita: '+livesTx(G.pl[res.out].lives)+'.':res.kind==='saved'?nm(res.saved)+' doveva uscire, ma aveva la grazia del Borgomastro.':res.kind==='tie'?'Pareggio tra '+nmList(res.tie)+': duello.':res.kind==='left'?nm(res.who)+' ha lasciato la partita: duello annullato.':'Non è uscito nessuno.');
 if(res.kind==='out'){
  res.outs.slice(1).forEach(x=>H.push('☠ Il fucile di chi moriva ha colpito '+nm(x)+'.'));
  res.hurt.forEach(x=>H.push('🩸 Il fucile di chi moriva ha ferito '+nm(x)+': '+livesTx(G.pl[x].lives)+'.'));
  if(G.pl[res.out].cor==='giullare')G.winner='giu';
  res.reb=rebirth(res.outs); res.reb.forEach(x=>H.push(rebH(x))); res.outs=res.outs.filter(x=>res.reb.indexOf(x)<0);
  if(res.reb.indexOf(res.out)>=0)res.kind='reb';
 }
 G.vres=res;
}

/* ---- la fine ---- */
/* l'Eretico vince se alla fine è vivo e i suoi convertiti morti sono più di quelli vivi */
const ereOk=i=>{ const o=G.pl.filter((q,x)=>x!==i&&q.conv); return o.filter(q=>!q.alive).length>o.filter(q=>q.alive).length; };
/* chi ha vinto, giocatore per giocatore: '' = ha perso, altrimenti il motivo */
function winList(){
 const W=G.winner, P=G.pl, tw=P.map((p,i)=>i).filter(i=>P[i].c==='Gemelli'), gem=W&&tw.length===2&&tw.every(i=>P[i].alive);
 return P.map((p,i)=>{ if(p.out&&p.out.how==='abbandono')return '';
  if(W==='inn'&&!p.imp&&!p.cor&&!CHARS[p.c].solo)return 'inn';
  if(W==='imp'&&p.imp)return 'imp';
  if(W==='giu'&&p.cor==='giullare')return 'giu';
  if(W==='pif'&&p.c==='Pifferaio'&&!p.imp)return 'pif';
  if(W==='imp'&&p.cor==='indemoniato')return 'indemoniato';
  if(W!=='giu'&&W!=='pif'&&p.cor==='eretico'&&p.alive&&ereOk(i))return 'eretico';
  return gem&&p.c==='Gemelli'?'gem':''; });
}
function endInfo(){
 const L=winList();
 return {winner:G.winner,pl:G.pl.map((p,i)=>({name:p.name,c:p.c,imp:p.imp,cor:p.cor,conv:p.conv,hyp:p.hyp,was:p.was||null,mor:p.mor,alive:p.alive,out:p.out,won:L[i]})),
  hist:G.hist,voices:G.voices.map(x=>({t:x.t,day:x.day,name:nm(x.i)}))};
}
const who=i=>{ const p=G.pl[i]; return p.name+' ('+(p.imp?'Lupo':p.c)+')'; };
function histDay(){ let h=G.hist.find(x=>x.day===G.day); if(!h){ h={day:G.day,n:[],d:[]}; G.hist.push(h); } return h; }

/* ===================== IL DUELLO =====================
   Pareggio al voto: chi è in parità affronta una prova di abilità.
   Chi fa il punteggio peggiore esce subito. Punteggio: più basso = meglio. */
const MG={
 stallo:{n:'Al lupo!',d:'Lo schermo resta buio. Quando compare **LUPO!**, tocca il più in fretta possibile. Se tocchi prima, perdi.',on:1},
 scrivi:{n:'La pergamena',d:'Compare una frase: copiala il più in fretta possibile. Maiuscole, accenti e punteggiatura non contano.',on:1},
 valvole:{n:'Le dodici pietre',d:'Sullo schermo ci sono 12 pietre numerate: toccale in ordine, da **1** a **12**. Ogni errore costa un secondo in più.',on:1},
 pressione:{n:'L\'arco',d:'Tieni premuto per tendere l\'arco e lascia a **100**. A metà strada la lancetta sparisce: dovrai contare a occhio. Superare 100 costa il doppio.',on:1},
 colore:{n:'Caccia al colore',d:'Il telefono mostra un colore. Alzatevi e toccate un oggetto vero di quel colore: chi arriva **ultimo** esce. Decidono gli altri.',on:0}
};
const MG_FR=['la luna sale dietro il campanile','nessuno esce dopo il tramonto','il lupo conosce la strada di casa','chi tace ha qualcosa da nascondere','le impronte finiscono davanti alla tua porta','stanotte il bosco è troppo silenzioso','la candela si è spenta da sola','qualcuno ha aperto la porta della stalla','non fidarti di chi dorme bene','il corvo ha visto tutto'];
const MG_COL=[['ROSSO','#d0342c'],['BLU','#2f6ec0'],['VERDE','#2f9a4e'],['GIALLO','#e6c229'],['BIANCO','#f2f2f2'],['NERO','#111111'],['MARRONE','#7a4a24']];
const MG_LIM={scrivi:45000,valvole:40000};
function mgData(game){
 if(game==='scrivi')return {fr:pick(MG_FR)};
 if(game==='valvole'){ const sl=shuffle(Array.from({length:20},(_,k)=>k)).slice(0,12); return {pos:sl.map(k=>[k%4,Math.floor(k/4),rnd(30)-15,rnd(30)-15])}; }
 if(game==='pressione')return {ms:2200+rnd(1200)};
 if(game==='colore'){ const c=pick(MG_COL); return {col:c[0],hex:c[1]}; }
 return {};
}
function duelStart(ids,online){
 const pool=Object.keys(MG).filter(k=>!online||MG[k].on), L=ids.filter(x=>G.pl[x].alive), prev=G.duel&&G.duel.game;
 const game=pick(pool.filter(k=>k!==prev));
 G.duel={ids:L,game,data:mgData(game),rd:G.duel?G.duel.rd+1:1,rdy:{},sc:{},fs:{},er:{},vl:{},pg:{},st:'rules',k:0,t0:0,res:null,online:!!online};
 G.phase='duel';
}
/* online: ognuno preme "Sono pronto"; quando ci sono tutti parte il conto alla rovescia */
function duelReady(i){ const D=G.duel; if(!D||D.st!=='rules'||D.ids.indexOf(i)<0)return false; D.rdy[i]=1; if(D.ids.every(x=>D.rdy[x])){ D.st='play'; D.t0=Date.now()+3500; } return true; }
function duelScore(i,v,extra){
 const D=G.duel; if(!D||D.res||D.ids.indexOf(i)<0||(i in D.sc))return false;
 v=Number(v); if(!isFinite(v)||v<0)v=1e9;
 D.sc[i]=Math.min(1e9,Math.round(v)); if(extra&&extra.fs)D.fs[i]=1; if(extra&&extra.err)D.er[i]=extra.err|0; if(extra&&extra.val!=null)D.vl[i]=extra.val|0;
 if(D.ids.every(x=>x in D.sc))duelResolve();
 return true;
}
function duelJudge(x){ const D=G.duel; if(!D||D.game!=='colore'||D.ids.indexOf(x)<0)return false; D.ids.forEach(k=>{ D.sc[k]=k===x?1:0; }); duelResolve(); return true; }
function duelResolve(){
 const D=G.duel, worst=Math.max(...D.ids.map(x=>D.sc[x])), last=D.ids.filter(x=>D.sc[x]===worst);
 D.st='res';
 if(last.length===1)D.res={kind:'out',out:last[0],duel:true,game:D.game,c:{}};
 else if(D.rd>=3)D.res={kind:'none',duel:true,c:{}};
 else D.again=last;
 histDay().d.push('⚔ Duello ('+MG[D.game].n+') tra '+nmList(D.ids)+': '+(D.res&&D.res.kind==='out'?'perde '+nm(D.res.out):D.res?'ancora pari, non esce nessuno':'pari, si rifà')+'.');
}
/* un duellante lascia la partita: se restano in due o più si continua, altrimenti il duello è annullato */
function duelLeave(i){
 const D=G.duel; if(!D||D.ids.indexOf(i)<0)return;
 const off=()=>{ D.st='res'; D.again=null; D.res={kind:'left',who:i,duel:true,c:{}}; };
 if(D.st==='res'){
  if(D.again&&D.again.indexOf(i)>=0){ D.again=D.again.filter(x=>x!==i); if(D.again.length<2)off(); }
  else if(D.res&&D.res.out===i)off();
  return;
 }
 D.ids=D.ids.filter(x=>x!==i); ['rdy','sc','fs','er','vl','pg'].forEach(k=>{ delete D[k][i]; });
 if(D.ids.length<2){ off(); return; }
 if(D.st==='rules'){ if(D.ids.every(x=>D.rdy[x])){ D.st='play'; D.t0=Date.now()+3500; } }
 else if(D.ids.every(x=>x in D.sc))duelResolve();
}
function duelNext(){ const D=G.duel; if(D&&D.again)duelStart(D.again,D.online); }
