'use strict';
/* Le regole sono le stesse del telefono (logic.js): il server le carica una volta sola
   e le usa per ogni stanza, scambiando lo stato della partita prima di ogni chiamata. */
const fs=require('fs'), path=require('path'), vm=require('vm');
const SRC=fs.readFileSync(path.join(__dirname,'logic.js'),'utf8');
const ctx={console,Math,JSON,Object,Array,String,Number,Error,Date,isFinite};
vm.createContext(ctx);
vm.runInContext(SRC+`
function __set(x){ G=x; }
function __get(){ return G; }
Object.assign(this,{CHARS,CORR,TCMAX,maxImp,minImp,fearAvg,twinTalk,twinOf,sugImp,alive,impAlive,impOf,demOf,killTargets,convTargets,susTargets,needSus,barred,abInfo,abAvail,abTargets,roleOf,abWhy,endInfo,safeToday,voteOpts,duelReady,duelStart,duelScore,duelLeave,duelNext,duelJudge,histDay,nightAct,nightData,ecoInfo,ecoAct,nightAuto,nightStart,nightResolve,newMatch,winCheck,voteStart,voteCast,voteTally,voteApply,winList});
`,ctx,{filename:'logic.js'});
/* esegue fn con lo stato g di una stanza: il codice è sincrono, quindi una stanza alla volta */
function withG(g,fn){ ctx.__set(g); try{ return fn(ctx); } finally{ ctx.__set(null); } }
module.exports={R:ctx,withG};
