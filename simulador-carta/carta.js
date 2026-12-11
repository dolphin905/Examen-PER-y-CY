(function(){
"use strict";
const $=id=>document.getElementById(id);
// Titulación de la página (<html data-tit="PER"> o "PY"). En PER no hay viento, corriente ni derrotas,
// y de mareas solo se pide la sonda en una pleamar o una bajamar.
const TIT=(document.documentElement.dataset.tit||'PY').toUpperCase(),ES_PER=TIT==='PER';
const oculta=(id,v)=>{const el=$(id);if(el)el.hidden=v};
const D=Math.PI/180;
const sin=x=>Math.sin(x*D),cos=x=>Math.cos(x*D),tan=x=>Math.tan(x*D);
const mod=(x,m)=>((x%m)+m)%m;
const cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const num=v=>{if(v==null)return NaN;v=String(v).trim().replace(',','.').replace('−','-');return v===''?NaN:parseFloat(v)};
const f1=x=>x.toFixed(1).replace('.',',').replace('-','−');
const f2=x=>x.toFixed(2).replace('.',',').replace('-','−');
const p3=x=>String(Math.round(mod(x,360)*10)/10).replace('.',',').padStart(3,'0').replace(/^(\d{3}),/,'$1,');
const rumbo=x=>{const r=Math.round(mod(x,360)*10)/10;const e=Math.floor(r),d=Math.round((r-e)*10);return String(e).padStart(3,'0')+(d?','+d:'')+'°'};
function dm(v){let a=Math.abs(v),g=Math.floor(a+1e-9),m=Math.round((a-g)*600)/10;if(m>=60){g++;m=0}return g+'° '+m.toFixed(1).replace('.',',').padStart(4,'0')+'′'}
const latS=v=>dm(v)+' '+(v<0?'S':'N');
const lonS=v=>{const s=dm(v);return (Math.abs(v)<100?'0':'')+(Math.abs(v)<10?'0':'')+s+' '+(v<0?'W':'E')};
const sgn=v=>(v>=0?'+':'−')+f1(Math.abs(v));
const hm=h=>{if(!isFinite(h))return '—';h=mod(h,24);let H=Math.floor(h),M=Math.round((h-H)*60);if(M===60){H=(H+1)%24;M=0}return String(H).padStart(2,'0')+':'+String(M).padStart(2,'0')};
const durS=h=>{const H=Math.floor(h),M=Math.round((h-H)*60);return H+' h '+String(M).padStart(2,'0')+' min'};
function parseH(s){s=String(s||'').trim().replace(/h\s*/i,':').replace(/[.,\-]/,':').replace(/m(in)?$/i,'');if(!s)return NaN;
  if(/^\d{3,4}$/.test(s)){s=s.padStart(4,'0');return +s.slice(0,2)+(+s.slice(2))/60}
  const p=s.split(/[:\s]+/).map(Number);if(p.some(isNaN))return NaN;return p[0]+(p[1]||0)/60+(p[2]||0)/3600}
function parseAng(v){v=String(v==null?'':v).trim().replace(/[°º′'"]/g,' ').replace(/,/g,'.');if(!v)return NaN;
  const neg=/^[-−]/.test(v);v=v.replace(/^[-−+]/,'');const p=v.split(/\s+/).filter(Boolean).map(Number);if(p.some(isNaN))return NaN;
  const a=p[0]+(p[1]||0)/60;return neg?-a:a}
const rows=(el,list)=>{el.innerHTML=list.map(r=>'<div><span class="dot" style="background:'+(r[2]||'transparent')+'"></span><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>').join('')};

/* ---------------- Datos de la carta ---------------- */
// Marco de la carta de enseñanza del Estrecho (Mercator, escala 1:200 000 en 36° 00′)
const MARCO={n:36+20/60,s:35+40/60,w:-(6+20/60),e:-(5+10/60)};
const ROSA={lat:36,lon:-(6+5/60),r:6};          // rosa de la carta: centro y radio en minutos de longitud
const DMCARTA={v:2+50/60,sen:-1,y:2005,va:7,vas:1};  // «2° 50′ W 2005 (7′ E)»
// Faros, luces y marcas medidos sobre la carta (grados, minutos). t: f faro · p luz de puerto · c marca cardinal · x punto de costa
const FAROS=[
 ['Cabo Roche',36,17.83,6,8.34,'f'],['Cabo Trafalgar',36,11.05,6,2.06,'f'],['Barbate (faro)',36,11.29,5,55.37,'f'],
 ['Barbate (luz roja del espigón)',36,10.85,5,55.48,'p'],['Punta de Gracia (Camarinal)',36,5.48,5,48.54,'f'],
 ['Punta Paloma',36,3.97,5,43.15,'f'],['Isla de Tarifa',36,0.13,5,36.52,'f'],['Punta Carnero',36,4.71,5,25.50,'f'],
 ['Algeciras (luz roja del dique)',36,8.98,5,25.62,'p'],['Marca cardinal E (bahía de Algeciras)',36,6.88,5,24.58,'c'],
 ['Gibraltar (Fl.2s15M)',36,8.05,5,21.72,'p'],['Punta Europa',36,6.58,5,20.60,'f'],['Punta Carbonera',36,14.71,5,18.02,'f'],
 ['Punta Almina',35,53.96,5,16.77,'f'],['Ceuta (luz verde de la bocana)',35,53.78,5,18.56,'p'],['Cabo Negro',35,41.15,5,16.44,'f'],
 ['Punta Leona',35,55.44,5,24.03,'x'],['Isla del Perejil',35,54.8,5,25.1,'x'],['Punta Cires',35,54.68,5,28.79,'f'],
 ['Punta Alcázar',35,50.98,5,33.56,'f'],['Punta Malabata',35,49.14,5,44.89,'f'],['Marca cardinal N (Punta Malabata)',35,49.87,5,45.67,'c'],
 ['Punta de los Judíos',35,48.10,5,50.80,'x'],['Tánger (luz del espigón)',35,47.53,5,47.52,'p'],['Cabo Espartel',35,47.53,5,55.39,'f'],
 ['Marca cardinal S (Barbate)',36,9.25,5,56.92,'c'],['Piscifactoría (Barbate)',36,9.20,5,56.10,'x']
].map(a=>({n:a[0],lat:a[1]+a[2]/60,lon:-(a[3]+a[4]/60),t:a[5]}));
const corto=n=>n.replace(/ \(.*\)$/,'');

function enTierra(p){let d=false;for(const pol of COSTA){for(let i=0,j=pol.length-1;i<pol.length;j=i++){const a=pol[i],b=pol[j];
    if((a[1]>p.lat)!==(b[1]>p.lat)&&p.lon<(b[0]-a[0])*(p.lat-a[1])/(b[1]-a[1])+a[0])d=!d}}return d}
/* ---------------- Navegación plana (carta Mercator, distancias cortas) ---------------- */
const O={lat:36,lon:-5.75};
const toXY=p=>({x:(p.lon-O.lon)*60*cos(O.lat),y:(p.lat-O.lat)*60});
const fromXY=v=>({lat:O.lat+v.y/60,lon:O.lon+v.x/(60*cos(O.lat))});
const u=b=>({x:sin(b),y:cos(b)});
const add=(a,b,k)=>({x:a.x+b.x*(k==null?1:k),y:a.y+b.y*(k==null?1:k)});
// rumbo y distancia loxodrómicos entre dos puntos (latitud media), como en el examen
function rd(a,b){const dl=(b.lat-a.lat)*60,lm=(a.lat+b.lat)/2,dL=(b.lon-a.lon)*60,ap=dL*cos(lm);
  return {R:mod(Math.atan2(ap,dl)/D,360),d:Math.hypot(dl,ap),dl,dL,ap,lm}}
function mueve(a,R,d){const dl=d*cos(R)/60,lat=a.lat+dl,lm=(a.lat+lat)/2;return {lat,lon:a.lon+d*sin(R)/(60*cos(lm))}}

/* ---------------- Corrección total compartida ---------------- */
const K={ctm:'ct',ct:'-6',dm:'2 50',dms:-1,dmy:'2005',dmv:'7',dmvs:1,dmy1:String(new Date().getFullYear()),des:'0'};
function ctCarta(){if(K.ctm==='ct')return {ct:parseAng(K.ct),txt:''};
  const n=(num(K.dmy1)||0)-(num(K.dmy)||0),va=(num(K.dmv)||0)/60*(+K.dmvs),d0=(parseAng(K.dm)||0)*(+K.dms),dmA=d0+n*va,des=parseAng(K.des)||0;
  return {ct:dmA+des,dmA,des,n,va,d0,txt:'dm '+K.dmy+' = '+sgn(d0)+'° '+(n?(va>=0?'+ ':'− ')+n+' años × '+f1(Math.abs(va*60))+'′ = '+sgn(dmA)+'°':'')+' · Δ = '+sgn(des)+'° → Ct = '+sgn(dmA+des)+'°'}}

/* ---------------- Puntos de entrada reutilizables ---------------- */
// Un punto se puede dar por coordenadas, respecto de un faro (rumbo y distancia), eligiéndolo en la carta o con la última situación
const optsFaros=(sel)=>FAROS.map((f,i)=>'<option value="'+i+'"'+(i===sel?' selected':'')+'>'+f.n+'</option>').join('');
let ULTIMA=null;            // última situación obtenida (para encadenar ejercicios)
let PICK=null;              // punto que se está eligiendo en la carta
const PTS={};
function ptUI(id,label,def){
  const P=PTS[id]=Object.assign({src:'coord',lat:36,lon:-5.75,f:1,R:180,d:3},def||{});
  const el=$(id);
  const latA=Math.abs(P.lat),lonA=Math.abs(P.lon);
  el.innerHTML='<div class="f"><span class="l">'+label+'</span><select data-k="src" aria-label="Cómo se da el punto">'+
    '<option value="coord">Por coordenadas</option><option value="faro">Respecto de un faro</option><option value="pick">Eligiéndolo en la carta</option><option value="ult">La última situación obtenida</option></select></div>'+
    '<div class="f" data-s="coord"><span class="l">Latitud</span><div class="coord"><input class="s" data-k="lag" type="text" inputmode="numeric" aria-label="Grados de latitud"><i>°</i><input class="n" data-k="lam" type="text" inputmode="decimal" aria-label="Minutos de latitud"><i>′</i><select data-k="las" aria-label="Hemisferio"><option>N</option><option>S</option></select></div></div>'+
    '<div class="f" data-s="coord"><span class="l">Longitud</span><div class="coord"><input class="s" data-k="log" type="text" inputmode="numeric" aria-label="Grados de longitud"><i>°</i><input class="n" data-k="lom" type="text" inputmode="decimal" aria-label="Minutos de longitud"><i>′</i><select data-k="los" aria-label="Este u oeste"><option>W</option><option>E</option></select></div></div>'+
    '<div class="f" data-s="faro"><span class="l">Faro</span><select data-k="f">'+optsFaros(P.f)+'</select></div>'+
    '<div class="f" data-s="faro"><span class="l">Situados al</span><div class="row"><input class="n" data-k="R" type="text" inputmode="decimal" aria-label="Rumbo verdadero desde el faro"><i>° verdadero del faro, a</i><input class="s" data-k="d" type="text" inputmode="decimal" aria-label="Distancia al faro"><i>millas</i></div></div>'+
    '<div class="f" data-s="pick"><span class="l">En la carta</span><div class="row"><button class="pick" type="button" data-k="pick" aria-pressed="false">Elegir en la carta</button><i data-k="pickt"></i></div></div>'+
    '<p class="note" data-s="ult">Se usa la situación obtenida en el ejercicio anterior.</p>';
  const q=k=>el.querySelector('[data-k="'+k+'"]');
  q('src').value=P.src;q('lag').value=Math.floor(latA);q('lam').value=f1((latA-Math.floor(latA))*60);q('las').value=P.lat<0?'S':'N';
  q('log').value=Math.floor(lonA);q('lom').value=f1((lonA-Math.floor(lonA))*60);q('los').value=P.lon<0?'W':'E';q('R').value=P.R;q('d').value=String(P.d).replace('.',',');
  const vis=()=>el.querySelectorAll('[data-s]').forEach(x=>x.hidden=x.dataset.s!==P.src);vis();
  el.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;
    if(k==='src'){P.src=e.target.value;vis()}
    if(['lag','lam','las'].includes(k)){const v=(num(q('lag').value)||0)+(num(q('lam').value)||0)/60;P.lat=q('las').value==='S'?-v:v;P.src='coord'}
    if(['log','lom','los'].includes(k)){const v=(num(q('log').value)||0)+(num(q('lom').value)||0)/60;P.lon=q('los').value==='W'?-v:v;P.src='coord'}
    if(k==='f')P.f=+e.target.value; if(k==='R')P.R=num(e.target.value); if(k==='d')P.d=num(e.target.value);
    refresh()});
  el.addEventListener('change',e=>{if(e.target.tagName==='SELECT')el.dispatchEvent(new Event('input'))});
  q('pick').addEventListener('click',()=>{PICK=PICK===id?null:id;document.querySelectorAll('button.pick').forEach(b=>b.setAttribute('aria-pressed',b===q('pick')&&PICK===id));
    $('k-hint').textContent=PICK?'Toca la carta en el punto que quieres':'Arrastra: mover · rueda: acercar · toca: medir'});
  P.setPick=(lat,lon)=>{P.plat=lat;P.plon=lon;q('pickt').textContent=latS(lat)+' · '+lonS(lon);q('pick').setAttribute('aria-pressed','false');PICK=null};
}
function ptGet(id){const P=PTS[id];
  if(P.src==='faro'){const f=FAROS[P.f];if(!isFinite(P.R)||!isFinite(P.d))return null;return Object.assign(mueve(f,P.R,P.d),{desc:f1(P.d)+' millas al '+rumbo(P.R)+' de '+corto(f.n)})}
  if(P.src==='pick')return isFinite(P.plat)?{lat:P.plat,lon:P.plon,desc:'punto elegido'}:null;
  if(P.src==='ult')return ULTIMA?Object.assign({},ULTIMA,{desc:'situación anterior'}):null;
  return {lat:P.lat,lon:P.lon,desc:'coordenadas'}}

/* ---------------- Formularios de cada ejercicio ---------------- */
const S={mode:'situacion',
  lops:[{t:'dist',f:24,f2:0,v:'5'},{t:'dist',f:21,f2:0,v:'5'},{t:'no',f:0,f2:1,v:''}],
  rv:'',mrc:'',sol:0,
  rmodo:'pasar',rdest:{f:6},rpasar:'1',rbanda:'er',vb:'',hsal:'',ab:'',abv:'',
  rc:'',ic:'',legs:[{ra:'084',v:'7',t:'2:20',h:-1},{ra:'',v:'',t:'',h:-1},{ra:'',v:'',t:'',h:-1}],h1:'',
  ce_rv:'',ce_v:'',ce_t:''};
const TIPOS=[['no','— sin usar —'],['dv','Demora verdadera a un faro'],['da','Demora de aguja a un faro'],['dist','Distancia a un faro (radar)'],
  ['enf','Enfilación u oposición de dos faros'],['mar','Marcación a un faro'],['par','Paralelo (latitud conocida)'],['mer','Meridiano (longitud conocida)']];
const COLS=['--lop1','--lop2','--lop3'];
function formK(){
  const m=S.mode,box=$('k-form');let h='';
  if(m==='situacion'){
    h='<h3>Líneas de posición</h3><div class="grid">'+S.lops.map((l,i)=>'<div class="card" data-i="'+i+'"><div class="hd"><span class="sw" style="background:var('+COLS[i]+')"></span>Línea '+(i+1)+'</div>'+
      '<select data-k="t" aria-label="Tipo de línea">'+TIPOS.map(t=>'<option value="'+t[0]+'"'+(t[0]===l.t?' selected':'')+'>'+t[1]+'</option>').join('')+'</select>'+
      '<div class="row" data-w="f"><select data-k="f" aria-label="Faro">'+optsFaros(l.f)+'</select></div>'+
      '<div class="row" data-w="f2"><i>y</i><select data-k="f2" aria-label="Segundo faro">'+optsFaros(l.f2)+'</select></div>'+
      '<div class="row" data-w="v"><input data-k="v" class="n" type="text" inputmode="decimal" value="'+l.v+'" aria-label="Valor"><i data-k="u"></i></div></div>').join('')+'</div>'+
      '<div class="grid" style="margin-top:8px"><div class="f"><label for="k-rv">Rumbo verdadero</label><div class="row"><input id="k-rv" class="n" type="text" inputmode="decimal" value="'+S.rv+'"><i>° (para las marcaciones)</i></div></div>'+
      '<div class="f"><label for="k-mrc">o rumbo de aguja</label><div class="row"><input id="k-mrc" class="n" type="text" inputmode="decimal" value="'+S.mrc+'"><i>° (se le suma la Ct)</i></div></div></div>'+
      '<p class="note">Marcación: ángulo desde la proa, positivo por estribor y negativo por babor (o de 0 a 360° por estribor). Enfilación: los dos faros en línea por el mismo lado; oposición: uno a cada lado. Si escribes la demora de aguja de la enfilación, se calcula la Ct.</p>'+
      '<div class="row" id="k-solrow" hidden><i>Hay dos cortes:</i><button type="button" id="k-sol">Usar el otro corte</button></div>'+
      '<div class="row"><button class="go" type="button" id="k-usar">Usar esta situación en el siguiente ejercicio</button></div>';
  }
  if(m==='rumbo'){
    h='<h3>Salida</h3><div class="pt" id="k-p0"></div><h3 style="margin-top:12px">Destino</h3><div class="grid">'+
      '<div class="f"><label for="k-rmodo">Queremos</label><select id="k-rmodo"><option value="punto">ir a un punto</option><option value="pasar">pasar a X millas de un faro</option></select></div></div>'+
      '<div class="pt" id="k-p1"></div>'+
      '<div class="grid" id="k-pasbox"><div class="f"><label for="k-pf">Faro</label><select id="k-pf">'+optsFaros(S.rdest.f)+'</select></div>'+
      '<div class="f"><span class="l">Pasar a</span><div class="row"><input id="k-pd" class="s" type="text" inputmode="decimal" value="'+S.rpasar+'"><i>millas, dejándolo por</i><select id="k-pb" aria-label="Banda"><option value="er">estribor</option><option value="br">babor</option></select></div></div></div>'+
      vientoCorr()+
      '<div class="grid" style="margin-top:8px"><div class="f"><label for="k-vb">Velocidad</label><div class="row"><input id="k-vb" class="n" type="text" inputmode="decimal" value="'+S.vb+'"><i>nudos</i></div></div>'+
      '<div class="f"><label for="k-hs">Hrb de salida</label><input id="k-hs" class="t" type="text" value="'+S.hsal+'" placeholder="10:00"></div></div>';
  }
  if(m==='estima'){
    h='<h3>Salida</h3><div class="pt" id="k-p0"></div><div class="grid" style="margin-top:6px"><div class="f"><label for="k-hs">Hrb de salida</label><input id="k-hs" class="t" type="text" value="'+S.hsal+'" placeholder="13:10"></div></div>'+
      '<h3 style="margin-top:12px">Tramos navegados</h3><div class="grid">'+S.legs.map((l,i)=>'<div class="card" data-l="'+i+'"><div class="hd"><span class="sw" style="background:var(--est)"></span>Tramo '+(i+1)+'</div>'+
      '<div class="row"><select data-k="h" aria-label="Rumbo del tramo"><option value="-1">Ra escrito</option>'+FAROS.map((f,j)=>'<option value="'+j+'"'+(j===l.h?' selected':'')+'>Hacia '+corto(f.n)+'</option>').join('')+'</select></div>'+
      '<div class="row"><i>Ra</i><input data-k="ra" class="n" type="text" inputmode="decimal" value="'+l.ra+'" aria-label="Rumbo de aguja"><i>° · V</i><input data-k="v" class="s" type="text" inputmode="decimal" value="'+l.v+'" aria-label="Velocidad"><i>kn · durante</i><input data-k="t" class="t" type="text" value="'+l.t+'" aria-label="Tiempo navegado" placeholder="h:mm"></div></div>').join('')+'</div>'+
      '<p class="note">El tiempo puede ser «2:20» (2 h 20 min) o, si escribes la Hrb de salida, la Hrb del final del tramo con «a 15:30». Si el enunciado dice «ponemos rumbo a un faro», elige «Hacia» ese faro y deja el Ra vacío.</p>'+vientoCorr()+
      '<div class="row" style="margin-top:8px"><button class="go" type="button" id="k-usar">Usar esta situación en el siguiente ejercicio</button></div>';
  }
  if(m==='corriente'){
    h='<h3>Salida (situación de partida)</h3><div class="pt" id="k-p0"></div>'+
      '<div class="grid" style="margin-top:6px"><div class="f"><label for="k-crv">Ra navegado</label><div class="row"><input id="k-crv" class="n" type="text" inputmode="decimal" value="'+S.ce_rv+'"><i>° (se le suma la Ct)</i></div></div>'+
      '<div class="f"><label for="k-cv">Velocidad</label><div class="row"><input id="k-cv" class="n" type="text" inputmode="decimal" value="'+S.ce_v+'"><i>nudos</i></div></div>'+
      '<div class="f"><label for="k-ct2">Tiempo</label><div class="row"><input id="k-ct2" class="t" type="text" value="'+S.ce_t+'" placeholder="1:30"><i>h:mm</i></div></div></div>'+
      '<h3 style="margin-top:12px">Situación observada al final</h3><div class="pt" id="k-p1"></div>';
  }
  if(m==='medir'){
    h='<h3>Punto A</h3><div class="pt" id="k-p0"></div><h3 style="margin-top:12px">Punto B</h3><div class="pt" id="k-p1"></div>';
  }
  box.innerHTML=h;
  if($('k-p0'))ptUI('k-p0','Punto',m==='estima'?{lat:35+53/60,lon:-(5+46/60)}:m==='rumbo'?{src:'faro',f:11,R:180,d:4.7}:{lat:36+2/60,lon:-(5+40/60)});
  if($('k-p1'))ptUI('k-p1','Punto',m==='rumbo'?{src:'faro',f:6,R:180,d:1}:{lat:35+58/60,lon:-(5+30/60)});
  wireK();
}
function vientoCorr(){
  if(ES_PER)return '';
  return '<details style="margin-top:10px"'+(S.ab||S.rc?' open':'')+'><summary>Viento y corriente</summary><div class="grid" style="margin-top:8px">'+
    '<div class="f"><label for="k-ab">Abatimiento</label><div class="row"><input id="k-ab" class="s" type="text" inputmode="decimal" value="'+S.ab+'"><i>° · viento del</i><input id="k-abv" class="s" type="text" inputmode="decimal" value="'+S.abv+'" aria-label="Dirección de la que viene el viento" style="width:52px"><i>°</i></div></div>'+
    '<div class="f"><label for="k-rc">Corriente</label><div class="row"><i>Rc</i><input id="k-rc" class="s" type="text" inputmode="decimal" value="'+S.rc+'" style="width:52px"><i>° · Ihc</i><input id="k-ic" class="s" type="text" inputmode="decimal" value="'+S.ic+'"><i>nudos</i></div></div>'+
    '<p class="note">El viento se da por la dirección de la que viene (N = 0°, E = 90°…): si entra por babor, el barco abate a estribor y al rumbo se le suma el abatimiento. La corriente se da hacia donde va (Rc).</p></div></details>'}
function wireK(){
  const box=$('k-form');
  box.querySelectorAll('.card[data-i]').forEach(c=>{const i=+c.dataset.i,L=S.lops[i];
    const vis=()=>{const t=L.t;c.querySelector('[data-w="f"]').hidden=t==='no'||t==='par'||t==='mer';c.querySelector('[data-w="f2"]').hidden=t!=='enf';
      c.querySelector('[data-w="v"]').hidden=t==='no';
      c.querySelector('[data-k="u"]').textContent={dv:'° verdadera',da:'° de aguja',dist:'millas',enf:'° de aguja (opcional, da la Ct)',mar:'° (+ Er, − Br)',par:'latitud: «36 04,5»',mer:'longitud: «5 40,2» (W)'}[t]||''};
    vis();
    c.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;L[k]=k==='f'||k==='f2'?+e.target.value:e.target.value;if(k==='t')vis();refresh()});});
  box.querySelectorAll('.card[data-l]').forEach(c=>{const L=S.legs[+c.dataset.l];c.addEventListener('input',e=>{const k=e.target.dataset.k;if(k){L[k]=k==='h'?+e.target.value:e.target.value;refresh()}})});
  const b=(id,k)=>{const el=$(id);if(el){if(el.tagName==='SELECT')el.value=S[k];el.addEventListener('input',()=>{S[k]=el.value;refresh()})}};
  b('k-rv','rv');b('k-mrc','mrc');b('k-vb','vb');b('k-hs','hsal');b('k-ab','ab');b('k-abv','abv');b('k-rc','rc');b('k-ic','ic');
  b('k-rmodo','rmodo');b('k-pd','rpasar');b('k-pb','rbanda');b('k-crv','ce_rv');b('k-cv','ce_v');b('k-ct2','ce_t');
  const pf=$('k-pf');if(pf)pf.addEventListener('input',()=>{S.rdest.f=+pf.value;refresh()});
  const so=$('k-sol');if(so)so.addEventListener('click',()=>{S.sol=1-S.sol;refresh()});
  const us=$('k-usar');if(us)us.addEventListener('click',()=>{if(LAST&&LAST.fix){ULTIMA=LAST.fix;us.textContent='Guardada: '+latS(ULTIMA.lat)+' · '+lonS(ULTIMA.lon)}});
}
let LAST=null;

/* ---------------- Cálculo de cada ejercicio ---------------- */
function abatir(rv){ // rumbo de superficie a partir del verdadero y el viento
  if(ES_PER)return {rs:rv,ab:0,txt:''};
  const ab=num(S.ab),wv=num(S.abv);if(!isFinite(ab)||!ab)return {rs:rv,ab:0,txt:''};
  let lado=1;if(isFinite(wv)){const rel=mod(wv-rv,360);lado=rel>180?1:-1}
  return {rs:mod(rv+lado*ab,360),ab:lado*ab,txt:'Viento '+(lado>0?'por babor: abate a estribor (+)':'por estribor: abate a babor (−)')}}
function corrV(){if(ES_PER)return null;const rc=num(S.rc),ic=num(S.ic);return isFinite(rc)&&isFinite(ic)&&ic>0?{rc,ic,v:{x:ic*sin(rc),y:ic*cos(rc)}}:null}
function lop(L,i,ct,rv){
  const f=FAROS[L.f];if(!f||L.t==='no')return null;
  const col=COLS[i],F=toXY(f);
  if(L.t==='dv'||L.t==='da'){let dv=parseAng(L.v);if(!isFinite(dv))return null;const da=dv;if(L.t==='da'){if(!isFinite(ct))return {err:'Falta la Ct para pasar la demora de aguja a verdadera.'};dv=mod(dv+ct,360)}
    return {k:'line',p:F,dir:mod(dv+180,360),col,f,dv,txt:L.t==='da'?'Dv = Da + Ct = '+rumbo(da)+' '+sgn(ct)+'° = '+rumbo(dv):'Dv = '+rumbo(dv),name:'Demora '+rumbo(dv)+' a '+corto(f.n)}}
  if(L.t==='dist'){const d=num(L.v);if(!(d>0))return null;return {k:'circ',c:F,r:d,col,f,txt:'Círculo de '+f1(d)+' millas alrededor de '+corto(f.n),name:f1(d)+' millas de '+corto(f.n)}}
  if(L.t==='enf'){const g=FAROS[L.f2];if(!g||g===f)return null;const G=toXY(g),b=Math.atan2(G.x-F.x,G.y-F.y)/D;const dv=mod(b,360);
    const da=parseAng(L.v);const r={k:'line',p:F,dir:dv,full:true,col,f,g,txt:'Línea que pasa por '+corto(f.n)+' y '+corto(g.n)+' (Dv '+rumbo(dv)+' / '+rumbo(dv+180)+')',name:'Enfilación '+corto(f.n)+'–'+corto(g.n)};
    if(isFinite(da)){const c1=mod(dv-da+180,360)-180,c2=mod(dv+180-da+180,360)-180;r.ctEnf=Math.abs(c1)<Math.abs(c2)?c1:c2}
    return r}
  if(L.t==='mar'){let m=parseAng(L.v);if(!isFinite(m))return null;if(!isFinite(rv))return {err:'Para una marcación hace falta el rumbo verdadero (o el de aguja y la Ct).'};
    const dv=mod(rv+m,360);return {k:'line',p:F,dir:mod(dv+180,360),col,f,dv,txt:'Dv = Rv + M = '+rumbo(rv)+' '+(m>=0?'+ ':'− ')+f1(Math.abs(m))+'° = '+rumbo(dv),name:'Marcación '+f1(m)+'° a '+corto(f.n)}}
  if(L.t==='par'){const a=parseAng(L.v);if(!isFinite(a))return null;const p=toXY({lat:a,lon:O.lon});return {k:'line',p,dir:90,full:true,col,txt:'Paralelo de '+latS(a),name:'Latitud '+latS(a)}}
  if(L.t==='mer'){const a=parseAng(L.v);if(!isFinite(a))return null;const p=toXY({lat:O.lat,lon:-Math.abs(a)});return {k:'line',p,dir:0,full:true,col,txt:'Meridiano de '+lonS(-Math.abs(a)),name:'Longitud '+lonS(-Math.abs(a))}}
  return null}
function corta(A,B){ // intersecciones entre dos líneas de posición
  const L=(a,b)=>{const d1=u(a.dir),d2=u(b.dir),den=d1.x*d2.y-d1.y*d2.x;if(Math.abs(den)<1e-9)return [];const t=((b.p.x-a.p.x)*d2.y-(b.p.y-a.p.y)*d2.x)/den;return [add(a.p,d1,t)]};
  const LC=(a,c)=>{const d=u(a.dir),fx=a.p.x-c.c.x,fy=a.p.y-c.c.y,bq=fx*d.x+fy*d.y,cq=fx*fx+fy*fy-c.r*c.r,disc=bq*bq-cq;if(disc<0)return [];const s=Math.sqrt(disc);return [add(a.p,d,-bq-s),add(a.p,d,-bq+s)]};
  const CC=(a,b)=>{const dx=b.c.x-a.c.x,dy=b.c.y-a.c.y,d=Math.hypot(dx,dy);if(d>a.r+b.r||d<Math.abs(a.r-b.r)||d<1e-9)return [];
    const x=(a.r*a.r-b.r*b.r+d*d)/(2*d),h=Math.sqrt(Math.max(0,a.r*a.r-x*x)),mx=a.c.x+dx*x/d,my=a.c.y+dy*x/d;return [{x:mx+h*dy/d,y:my-h*dx/d},{x:mx-h*dy/d,y:my+h*dx/d}]};
  if(A.k==='line'&&B.k==='line')return L(A,B);if(A.k==='line')return LC(A,B);if(B.k==='line')return LC(B,A);return CC(A,B)}
function calcK(){
  const C=ctCarta(),ct=C.ct,m=S.mode,R={draw:[],res:[],calc:''};
  $('k-ctnote').textContent=C.txt;
  if(m==='situacion'){
    let rv=num(S.rv);const ra=num(S.mrc);if(!isFinite(rv)&&isFinite(ra)&&isFinite(ct))rv=mod(ra+ct,360);
    const ls=S.lops.map((L,i)=>lop(L,i,ct,rv)).filter(Boolean),ok=ls.filter(l=>!l.err);
    ls.filter(l=>l.err).forEach(l=>R.calc+='<p class="w">'+l.err+'</p>');
    ok.forEach(l=>{R.draw.push(l);R.calc+='<p>'+l.txt+'</p>';if(l.ctEnf!=null){R.res.push(['Ct por la enfilación',sgn(l.ctEnf)+'° ('+(l.ctEnf>=0?'NE':'NW')+')',css('--mag')]);R.calc+='<p class="fm">Ct = Dv de la enfilación − Da = '+sgn(l.ctEnf)+'°</p>'}});
    if(ok.length>=2){let cs=corta(ok[0],ok[1]);
      // de los cortes de una demora con otra línea, solo valen los que quedan del lado del observador
      const valido=(l,p)=>l.k!=='line'||l.full||((p.x-l.p.x)*sin(l.dir)+(p.y-l.p.y)*cos(l.dir))>-1e-6;
      cs=cs.filter(p=>valido(ok[0],p)&&valido(ok[1],p));
      cs.sort((a,b)=>enTierra(fromXY(a))-enTierra(fromXY(b)));   // primero el corte que queda en el mar
      $('k-solrow').hidden=cs.length<2;
      if(!cs.length)R.calc+='<p class="w">Las dos primeras líneas no se cortan. Revisa los datos.</p>';
      else{const P=cs[Math.min(S.sol,cs.length-1)],fix=fromXY(P);R.fix=fix;R.draw.push({k:'fix',p:P,label:'So',alt:cs.length>1?cs[1-Math.min(S.sol,1)]:null});
        R.res.push(['Situación observada',latS(fix.lat)+'<br>'+lonS(fix.lon),css('--fix')]);
        if(ok[2]){const third=ok[2];let dd;if(third.k==='circ')dd=Math.abs(Math.hypot(P.x-third.c.x,P.y-third.c.y)-third.r);else{const d=u(third.dir);dd=Math.abs((P.x-third.p.x)*d.y-(P.y-third.p.y)*d.x)}
          R.res.push(['Distancia de la 3.ª línea al corte',f2(dd)+' millas',css(COLS[2])]);R.calc+='<p class="fm">La tercera línea pasa a '+f2(dd)+' millas del corte de las dos primeras'+(dd<0.3?': las tres se cortan prácticamente en el mismo punto.':': el triángulo que forman indica el error.')+'</p>'}
        FAROS.filter(f=>f.t==='f').map(f=>Object.assign(rd(fix,f),{f})).sort((a,b)=>a.d-b.d).slice(0,3).forEach(x=>R.res.push(['Demora y distancia a '+corto(x.f.n),rumbo(x.R)+' · '+f1(x.d)+' mi']));
        R.calc+='<p class="r">So: '+latS(fix.lat)+' · '+lonS(fix.lon)+'</p>'}}
    else R.calc+='<p class="fm">Rellena al menos dos líneas de posición.</p>';
  }
  if(m==='rumbo'){
    $('k-p1').hidden=S.rmodo!=='punto';$('k-pasbox').hidden=S.rmodo!=='pasar';
    const A=ptGet('k-p0');if(!A){R.calc='<p class="w">Falta el punto de salida.</p>';return R}
    const PA=toXY(A);R.draw.push({k:'pt',p:PA,label:'Salida'});
    let B,Rs,dist,txt='';
    if(S.rmodo==='pasar'){const f=FAROS[S.rdest.f],r=num(S.rpasar),x=rd(A,f);if(!(r>0)||r>=x.d){R.calc='<p class="w">La distancia a pasar tiene que ser menor que la distancia al faro ('+f1(x.d)+' millas).</p>';return R}
      const al=Math.asin(r/x.d)/D;Rs=mod(x.R+(S.rbanda==='er'?-al:al),360);dist=Math.sqrt(x.d*x.d-r*r);B=fromXY(add(PA,u(Rs),dist));
      R.draw.push({k:'circ',c:toXY(f),r,col:'--lop3',dashed:true});R.draw.push({k:'pt',p:toXY(B),label:'Pasa a '+f1(r)+"'"});
      txt='<p class="fm">Demora y distancia al faro: '+rumbo(x.R)+' · '+f2(x.d)+' millas</p><p class="fm">sen α = r / d = '+f1(r)+' / '+f2(x.d)+' → α = '+f1(al)+'°</p><p>Rumbo = demora '+(S.rbanda==='er'?'− α (el faro queda por estribor)':'+ α (el faro queda por babor)')+' = '+rumbo(Rs)+'</p>'}
    else{B=ptGet('k-p1');if(!B){R.calc='<p class="w">Falta el punto de destino.</p>';return R}const x=rd(A,B);Rs=x.R;dist=x.d;R.draw.push({k:'pt',p:toXY(B),label:'Destino'});
      txt='<p class="fm">Δl = '+f1(x.dl)+'′ · ΔL = '+f1(x.dL)+'′ · lm = '+latS(x.lm)+'</p><p class="fm">A = ΔL · cos lm = '+f1(x.ap)+' millas</p><p>R = arctg (A / Δl) = '+rumbo(Rs)+' · D = √(Δl² + A²) = '+f2(dist)+' millas</p>'}
    // corriente: rumbo de superficie para que el efectivo vaya al destino
    const cv=corrV(),vb=num(S.vb);let rsup=Rs,ve=vb;
    if(cv&&vb>0){const d=u(Rs),uc=d.x*cv.v.x+d.y*cv.v.y,disc=uc*uc-(cv.ic*cv.ic)+vb*vb;
      if(disc<0){txt+='<p class="w">Con esa corriente el barco no puede mantener ese rumbo efectivo.</p>'}else{const k=uc+Math.sqrt(disc);const w={x:d.x*k-cv.v.x,y:d.y*k-cv.v.y};rsup=mod(Math.atan2(w.x,w.y)/D,360);ve=k;
        txt+='<p class="fm">Corriente '+rumbo(cv.rc)+' · '+f1(cv.ic)+' kn: el rumbo efectivo debe ser '+rumbo(Rs)+'. Triángulo de velocidades:</p><p>Rumbo de superficie = '+rumbo(rsup)+' · Ve = '+f2(ve)+' kn</p>';
        R.draw.push({k:'tri',p:PA,re:Rs,ve,rs:rsup,vb,cv})}}
    // abatimiento: el rumbo verdadero que hay que poner para hacer ese rumbo de superficie
    let rv=rsup;const ab=ES_PER?NaN:num(S.ab),wv=num(S.abv);
    if(isFinite(ab)&&ab){let lado=1;if(isFinite(wv)){const rel=mod(wv-rsup,360);lado=rel>180?1:-1}rv=mod(rsup-lado*ab,360);
      txt+='<p class="fm">Viento '+(lado>0?'por babor: abate a estribor, se corrige hacia babor':'por estribor: abate a babor, se corrige hacia estribor')+'</p><p>Rv = Rs '+(lado>0?'− ':'+ ')+f1(ab)+'° = '+rumbo(rv)+'</p>'}
    R.res.push(['Rumbo '+(cv||isFinite(ab)&&ab?'efectivo':'verdadero')+' al destino',rumbo(Rs),css('--est')]);
    if(rv!==Rs)R.res.push(['Rumbo verdadero a gobernar',rumbo(rv),css('--est')]);
    if(isFinite(ct)){const ra=mod(rv-ct,360);R.res.push(['Rumbo de aguja (Ra)',rumbo(ra),css('--mag')]);txt+='<p class="fm">Ra = Rv − Ct = '+rumbo(rv)+' '+(ct>=0?'− ':'+ ')+f1(Math.abs(ct))+'°</p><p class="r">Ra = '+rumbo(ra)+'</p>'}
    R.res.push(['Distancia',f2(dist)+' millas']);
    if(ve>0){const t=dist/ve;R.res.push(['Tiempo',durS(t)]);const hs=parseH(S.hsal);if(isFinite(hs))R.res.push(['Hrb de llegada',hm(hs+t)]);txt+='<p class="fm">t = D / V = '+f2(dist)+' / '+f2(ve)+' = '+durS(t)+'</p>'}
    R.draw.push({k:'leg',a:PA,b:toXY(B),label:rumbo(Rs)+' · '+f1(dist)+"'"});R.calc=txt;R.fix=B;
  }
  if(m==='estima'){
    const A=ptGet('k-p0');if(!A){R.calc='<p class="w">Falta la situación de salida.</p>';return R}
    let P=toXY(A),t0=parseH(S.hsal),h=t0,txt='',tot=0;R.draw.push({k:'pt',p:P,label:'Salida'});
    const cv=corrV();
    S.legs.forEach((L,i)=>{let ra=parseAng(L.ra);const v=num(L.v);let t=NaN;const ts=String(L.t||'').trim();
      if(L.h>=0&&isFinite(ct)){const f=FAROS[L.h],x=rd(fromXY(P),f);ra=mod(x.R-ct,360);txt+='<p class="fm">Tramo '+(i+1)+': rumbo hacia '+corto(f.n)+' = Rv '+rumbo(x.R)+' ('+f2(x.d)+' millas) → Ra '+rumbo(ra)+'</p>'}
      if(/^a\s/i.test(ts)&&isFinite(h)){t=mod(parseH(ts.slice(2))-h,24)}else t=parseH(ts);
      if(!isFinite(ra)||!isFinite(v)||!isFinite(t))return;
      if(!isFinite(ct)){txt+='<p class="w">Falta la Ct.</p>';return}
      const rv=mod(ra+ct,360),A2=abatir(rv),d=v*t;let Q=add(P,u(A2.rs),d);
      txt+='<p class="fm">Tramo '+(i+1)+': Rv = Ra + Ct = '+rumbo(ra)+' '+sgn(ct)+'° = '+rumbo(rv)+(A2.ab?' · '+A2.txt+' → Rs = '+rumbo(A2.rs):'')+'</p><p>D = V · t = '+f1(v)+' × '+durS(t)+' = '+f2(d)+' millas</p>';
      if(cv){const Qc=add(Q,cv.v,t);const e=Math.hypot(Qc.x-P.x,Qc.y-P.y)/t,re=mod(Math.atan2(Qc.x-P.x,Qc.y-P.y)/D,360);
        R.draw.push({k:'leg',a:P,b:Q,label:'Rs '+rumbo(A2.rs),thin:true});R.draw.push({k:'vec',a:Q,b:Qc,label:'corriente'});
        txt+='<p class="fm">Corriente '+rumbo(cv.rc)+' · '+f1(cv.ic)+' kn × '+durS(t)+' = '+f2(cv.ic*t)+' millas</p><p>Rumbo efectivo '+rumbo(re)+' · Ve = '+f2(e)+' kn</p>';
        R.res.push(['Tramo '+(i+1)+': rumbo y velocidad efectivos',rumbo(re)+' · '+f2(e)+' kn',css('--cur')]);Q=Qc}
      R.draw.push({k:'leg',a:P,b:Q,label:(cv?'Re ':'R ')+rumbo(Math.atan2(Q.x-P.x,Q.y-P.y)/D)+' · '+f1(Math.hypot(Q.x-P.x,Q.y-P.y))+"'"});
      P=Q;tot+=t;if(isFinite(h))h+=t;});
    const fin=fromXY(P);R.fix=fin;R.draw.push({k:'est',p:P,label:'Se'});
    R.res.unshift(['Situación estimada',latS(fin.lat)+'<br>'+lonS(fin.lon),css('--fix')]);
    if(tot)R.res.push(['Tiempo total',durS(tot)]);if(isFinite(t0)&&tot)R.res.push(['Hrb de llegada',hm(t0+tot)]);
    R.calc=txt+'<p class="r">Se: '+latS(fin.lat)+' · '+lonS(fin.lon)+'</p>';
  }
  if(m==='corriente'){
    const A=ptGet('k-p0'),B=ptGet('k-p1');if(!A||!B){R.calc='<p class="w">Faltan la salida o la situación observada.</p>';return R}
    const ra=parseAng(S.ce_rv),v=num(S.ce_v),t=parseH(S.ce_t);
    if(!isFinite(ra)||!isFinite(v)||!(t>0)||!isFinite(ct)){R.calc='<p class="fm">Escribe el Ra, la velocidad, el tiempo y la Ct.</p>';return R}
    const rv=mod(ra+ct,360),A2=abatir(rv),PA=toXY(A),Se=add(PA,u(A2.rs),v*t),So=toXY(B),c={x:So.x-Se.x,y:So.y-Se.y},dc=Math.hypot(c.x,c.y),rc=mod(Math.atan2(c.x,c.y)/D,360);
    R.draw.push({k:'pt',p:PA,label:'Salida'},{k:'leg',a:PA,b:Se,label:'Rs '+rumbo(A2.rs)},{k:'est',p:Se,label:'Se'},{k:'fix',p:So,label:'So'},{k:'vec',a:Se,b:So,label:'corriente'});
    R.res.push(['Rumbo de la corriente (Rc)',rumbo(rc),css('--cur')],['Intensidad horaria (Ihc)',f2(dc/t)+' nudos',css('--cur')],['Deriva total',f2(dc)+' millas en '+durS(t)]);
    const re=rd(A,B);R.res.push(['Rumbo y velocidad efectivos',rumbo(re.R)+' · '+f2(re.d/t)+' kn']);
    R.calc='<p class="fm">Rv = Ra + Ct = '+rumbo(rv)+(A2.ab?' · Rs = '+rumbo(A2.rs):'')+'</p><p>Situación estimada sin corriente: '+f2(v*t)+' millas al '+rumbo(A2.rs)+'</p><p class="fm">La corriente es lo que va de la Se a la So:</p><p class="r">Rc = '+rumbo(rc)+' · Ihc = '+f2(dc)+' / '+f2(t)+' h = '+f2(dc/t)+' kn</p>';
  }
  if(m==='medir'){
    const A=ptGet('k-p0'),B=ptGet('k-p1');if(!A||!B){R.calc='<p class="w">Faltan los puntos.</p>';return R}
    const x=rd(A,B);R.draw.push({k:'pt',p:toXY(A),label:'A'},{k:'pt',p:toXY(B),label:'B'},{k:'leg',a:toXY(A),b:toXY(B),label:rumbo(x.R)+' · '+f1(x.d)+"'"});
    R.res.push(['A',latS(A.lat)+'<br>'+lonS(A.lon)],['B',latS(B.lat)+'<br>'+lonS(B.lon)],['Rumbo verdadero de A a B',rumbo(x.R),css('--est')],['Distancia',f2(x.d)+' millas',css('--est')],['Diferencia de latitud',f1(Math.abs(x.dl))+'′ '+(x.dl>=0?'N':'S')],['Diferencia de longitud',f1(Math.abs(x.dL))+'′ '+(x.dL>=0?'E':'W')]);
    if(isFinite(ct))R.res.push(['Rumbo de aguja (con la Ct)',rumbo(x.R-ct),css('--mag')]);
    R.calc='<p class="fm">Δl = '+f1(x.dl)+'′ · ΔL = '+f1(x.dL)+'′ · latitud media '+latS(x.lm)+'</p><p class="fm">Apartamiento A = ΔL · cos lm = '+f2(x.ap)+' millas</p><p>R = arctg (A / Δl) = '+rumbo(x.R)+'</p><p class="r">D = √(Δl² + A²) = '+f2(x.d)+' millas</p>';
  }
  return R}

/* ---------------- Dibujo de la carta ---------------- */
const KV={clat:36,clon:-5.75,ppm:0,w:0,h:0,dpr:1};
const merc=la=>Math.log(Math.tan(Math.PI/4+la*D/2))/D;
const X=lon=>KV.w/2+(lon-KV.clon)*60*KV.ppm, Y=lat=>KV.h/2-(merc(lat)-merc(KV.clat))*60*KV.ppm;
const XYp=p=>{const g=fromXY(p);return [X(g.lon),Y(g.lat)]};
const toGeo=(x,y)=>({lon:KV.clon+(x-KV.w/2)/(60*KV.ppm),lat:(()=>{const m=merc(KV.clat)+(KV.h/2-y)/(60*KV.ppm);return (2*Math.atan(Math.exp(m*D))-Math.PI/2)/D})()});
function fitK(){const W=KV.w,H=KV.h;if(!W)return;KV.clon=(MARCO.w+MARCO.e)/2;KV.clat=(MARCO.n+MARCO.s)/2;
  const ml=46,mr=46,mt=24,mb=50;KV.ppm=Math.min((W-ml-mr)/((MARCO.e-MARCO.w)*60),(H-mt-mb)/((merc(MARCO.n)-merc(MARCO.s))*60));
  KV.clon+=((mr-ml)/2)/(60*KV.ppm);const m=merc(KV.clat)+((mb-mt)/2)/(60*KV.ppm);KV.clat=(2*Math.atan(Math.exp(m*D))-Math.PI/2)/D;}
function drawK(R){
  const cv=$('k-cv'),view=$('k-view'),W=view.clientWidth,H=view.clientHeight;if(!W||!H)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=W*dpr;cv.height=H*dpr}
  const cambio=KV.w!==W||KV.h!==H;KV.w=W;KV.h=H;if(!KV.ppm||cambio&&!KV.tocada)fitK();
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const C={sea:css('--sea'),land:css('--land'),coast:css('--coast'),grid:css('--grid'),ink:css('--chartink'),mag:css('--mag'),fix:css('--fix'),est:css('--est'),cur:css('--cur')};
  g.fillStyle=C.sea;g.fillRect(0,0,W,H);
  if(MIA.img){const c=MIA.cal||provisional();g.save();
    const sx=60*KV.ppm*c.lonPx,sy=-60*KV.ppm*c.mPx,ox=X(c.lon0),oy=KV.h/2-(c.m0-merc(KV.clat))*60*KV.ppm;
    g.setTransform(dpr*sx,0,0,dpr*sy,dpr*ox,dpr*oy);g.drawImage(MIA.img,0,0);g.restore();g.setTransform(dpr,0,0,dpr,0,0)}
  if(!MIA.img){
  // tierra
  g.fillStyle=C.land;g.strokeStyle=C.coast;g.lineWidth=1;g.lineJoin='round';
  g.beginPath();COSTA.forEach(p=>{p.forEach((q,i)=>{const x=X(q[0]),y=Y(q[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()});g.fill('evenodd');g.stroke();
  // retícula cada 10′ y marco con escala de minutos
  const x0=X(MARCO.w),x1=X(MARCO.e),y0=Y(MARCO.n),y1=Y(MARCO.s);
  g.strokeStyle=C.grid;g.lineWidth=.7;g.setLineDash([]);
  for(let m=0;m<=70;m+=10){const x=X(MARCO.w+m/60);g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.stroke()}
  for(let m=0;m<=40;m+=10){const y=Y(MARCO.s+m/60);g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke()}
  const bw=Math.max(5,Math.min(9,KV.ppm*.5));
  g.lineWidth=1;g.strokeStyle=C.ink;g.strokeRect(x0,y0,x1-x0,y1-y0);g.strokeRect(x0-bw,y0-bw,x1-x0+2*bw,y1-y0+2*bw);
  g.fillStyle=C.ink;
  for(let m=0;m<70;m++)if(m%2===0){const a=X(MARCO.w+m/60),b=X(MARCO.w+(m+1)/60);g.fillRect(a,y0-bw,b-a,bw);g.fillRect(a,y1,b-a,bw)}
  for(let m=0;m<40;m++)if(m%2===0){const a=Y(MARCO.s+m/60),b=Y(MARCO.s+(m+1)/60);g.fillRect(x0-bw,b,bw,a-b);g.fillRect(x1,b,bw,a-b)}
  g.font='500 10.5px "IBM Plex Mono",monospace';g.textBaseline='bottom';g.textAlign='center';
  const pas=KV.ppm>9?5:10;
  for(let m=0;m<=70;m+=pas){const lon=MARCO.w+m/60,x=X(lon),gr=Math.floor(-lon+1e-9),mi=Math.round((-lon-gr)*60);g.fillText(mi===0?gr+'°W':mi+'′',x,y0-bw-2)}
  g.textAlign='right';g.textBaseline='middle';
  for(let m=0;m<=40;m+=pas){const lat=MARCO.s+m/60,y=Y(lat),gr=Math.floor(lat+1e-9),mi=Math.round((lat-gr)*60);g.fillText(mi===0?gr+'°N':mi+'′',x0-bw-3,y)}
  g.textAlign='left';
  for(let m=0;m<=40;m+=pas){const lat=MARCO.s+m/60,y=Y(lat),gr=Math.floor(lat+1e-9),mi=Math.round((lat-gr)*60);g.fillText(mi===0?gr+'°N':mi+'′',x1+bw+3,y)}
  g.textAlign='center';g.textBaseline='top';
  for(let m=0;m<=70;m+=pas){const lon=MARCO.w+m/60,x=X(lon),gr=Math.floor(-lon+1e-9),mi=Math.round((-lon-gr)*60);g.fillText(mi===0?gr+'°W':mi+'′',x,y1+bw+2)}
  // rosa de la carta (verdadera + magnética interior)
  const rx=X(ROSA.lon),ry=Y(ROSA.lat),rr=ROSA.r*KV.ppm,dmA=DMCARTA.sen*DMCARTA.v+(new Date().getFullYear()-DMCARTA.y)*DMCARTA.va/60*DMCARTA.vas;
  if(rr>30){g.strokeStyle=C.mag;g.fillStyle=C.mag;g.lineWidth=1;g.beginPath();g.arc(rx,ry,rr,0,7);g.stroke();g.beginPath();g.arc(rx,ry,rr*.72,0,7);g.stroke();
    for(let a=0;a<360;a+=(rr>90?2:10)){const L=a%30===0?.09:a%10===0?.06:.035;g.beginPath();g.moveTo(rx+sin(a)*rr,ry-cos(a)*rr);g.lineTo(rx+sin(a)*rr*(1-L),ry-cos(a)*rr*(1-L));g.stroke()}
    g.font='500 '+Math.max(8,Math.min(11,rr/9))+'px "IBM Plex Mono",monospace';g.textAlign='center';g.textBaseline='middle';
    if(rr>60)for(let a=0;a<360;a+=30)g.fillText(String(a).padStart(3,'0'),rx+sin(a)*rr*.84,ry-cos(a)*rr*.84);
    g.beginPath();g.moveTo(rx,ry-rr*.72);g.lineTo(rx,ry+rr*.72);g.moveTo(rx-rr*.72,ry);g.lineTo(rx+rr*.72,ry);g.stroke();
    // norte magnético
    g.lineWidth=2;g.beginPath();g.moveTo(rx,ry);g.lineTo(rx+sin(dmA)*rr*.7,ry-cos(dmA)*rr*.7);g.stroke();
    if(rr>70){g.save();g.translate(rx,ry);g.rotate(-Math.PI/2+dmA*D);g.textAlign='left';g.fillText('2° 50′ W 2005 (7′ E)',rr*.12,-6);g.restore()}}
  }
  // faros y marcas
  const lbl=KV.ppm>10;
  if(!MIA.img||MIA.faros)FAROS.forEach(f=>{const x=X(f.lon),y=Y(f.lat);if(x<-40||x>W+40||y<-40||y>H+40)return;
    if(f.t==='f'||f.t==='p'){g.fillStyle=C.mag;g.save();g.translate(x,y);g.rotate(f.t==='p'?.9:-.6);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(5,9,0,15);g.quadraticCurveTo(-5,9,0,0);g.fill();g.restore();
      g.fillStyle=C.ink;star(g,x,y,f.t==='f'?4.2:3.2)}
    else if(f.t==='c'){g.fillStyle=C.ink;g.beginPath();g.moveTo(x,y-7);g.lineTo(x-3.5,y-1);g.lineTo(x+3.5,y-1);g.closePath();g.fill();g.beginPath();g.arc(x,y+2,2.2,0,7);g.fill()}
    else{g.strokeStyle=C.ink;g.lineWidth=1.2;g.beginPath();g.arc(x,y,2.6,0,7);g.stroke()}
    if(lbl||f.t==='f'){g.font=(f.t==='f'?'600 11px ':'500 10px ')+'"IBM Plex Sans",sans-serif';g.textAlign='left';g.textBaseline='middle';
      halo(g,(f.t==='f'||lbl)?corto(f.n):'',x+7,y-6,C.ink,C.sea)}});
  // elementos del ejercicio
  if(R)R.draw.forEach(e=>{
    if(e.k==='line'){const c=css(e.col),d=u(e.dir),P=e.p;g.strokeStyle=c;g.lineWidth=2;g.setLineDash(e.full?[8,5]:[]);
      const a=XYp(e.full?add(P,d,-60):P),b=XYp(add(P,d,60));g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);
      if(e.name){const m=XYp(add(P,d,Math.min(4,60)));g.font='600 11px "IBM Plex Sans",sans-serif';g.textAlign='left';halo(g,e.name,m[0]+5,m[1]-5,c,C.sea)}}
    if(e.k==='circ'){const c=css(e.col),q=XYp(e.c),r=e.r*KV.ppm*cos(O.lat)/cos(fromXY(e.c).lat)*1;g.strokeStyle=c;g.lineWidth=2;g.setLineDash(e.dashed?[6,5]:[]);
      g.beginPath();for(let a=0;a<=360;a+=3){const p=XYp(add(e.c,u(a),e.r));a?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.stroke();g.setLineDash([]);
      if(e.name){const p=XYp(add(e.c,u(35),e.r));g.font='600 11px "IBM Plex Sans",sans-serif';g.textAlign='left';halo(g,e.name,p[0]+4,p[1]-4,c,C.sea)}}
    if(e.k==='leg'||e.k==='vec'){const a=XYp(e.a),b=XYp(e.b),c=e.k==='vec'?C.cur:C.est;g.strokeStyle=c;g.fillStyle=c;g.lineWidth=e.thin?1.3:2.4;g.setLineDash(e.thin?[5,4]:[]);
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);arrow(g,a,b,e.k==='vec'?8:10);
      if(e.label&&Math.hypot(b[0]-a[0],b[1]-a[1])>40){g.font='600 11px "IBM Plex Mono",monospace';g.textAlign='center';halo(g,e.label,(a[0]+b[0])/2+8,(a[1]+b[1])/2-8,c,C.sea)}}
    if(e.k==='tri'){const P=e.p,dur=Math.min(1,2/Math.max(e.ve,.1));const A=XYp(P),Bv=XYp(add(P,u(e.rs),e.vb*dur)),Cv=XYp(add(add(P,u(e.rs),e.vb*dur),e.cv.v,dur));
      g.lineWidth=1.6;g.strokeStyle=C.est;g.setLineDash([4,3]);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(Bv[0],Bv[1]);g.stroke();g.strokeStyle=C.cur;g.beginPath();g.moveTo(Bv[0],Bv[1]);g.lineTo(Cv[0],Cv[1]);g.stroke();g.setLineDash([])}
    if(e.k==='pt'){const q=XYp(e.p);g.fillStyle=C.est;g.beginPath();g.arc(q[0],q[1],4,0,7);g.fill();g.font='600 11.5px "IBM Plex Sans",sans-serif';g.textAlign='left';halo(g,e.label,q[0]+7,q[1]+10,C.est,C.sea)}
    if(e.k==='fix'){const q=XYp(e.p);if(e.alt){const z=XYp(e.alt);g.strokeStyle=C.fix;g.globalAlpha=.45;g.lineWidth=1.5;g.beginPath();g.arc(z[0],z[1],6,0,7);g.stroke();g.globalAlpha=1}
      g.strokeStyle=C.fix;g.fillStyle=C.fix;g.lineWidth=2.2;g.beginPath();g.arc(q[0],q[1],8,0,7);g.stroke();g.beginPath();g.arc(q[0],q[1],2.4,0,7);g.fill();
      g.font='700 12.5px "IBM Plex Sans",sans-serif';g.textAlign='left';halo(g,e.label,q[0]+11,q[1]-9,C.fix,C.sea)}
    if(e.k==='est'){const q=XYp(e.p);g.strokeStyle=C.fix;g.lineWidth=2;g.strokeRect(q[0]-6,q[1]-6,12,12);g.fillStyle=C.fix;g.fillRect(q[0]-1.5,q[1]-1.5,3,3);
      g.font='700 12.5px "IBM Plex Sans",sans-serif';g.textAlign='left';halo(g,e.label,q[0]+10,q[1]-9,C.fix,C.sea)}});
  // medida con el compás: último toque
  if(MEDIR){const q=[X(MEDIR.lon),Y(MEDIR.lat)];g.strokeStyle=C.ink;g.lineWidth=1.2;g.beginPath();g.moveTo(q[0]-7,q[1]);g.lineTo(q[0]+7,q[1]);g.moveTo(q[0],q[1]-7);g.lineTo(q[0],q[1]+7);g.stroke();
    if(R&&R.fix){const f=[X(R.fix.lon),Y(R.fix.lat)];g.setLineDash([3,3]);g.beginPath();g.moveTo(f[0],f[1]);g.lineTo(q[0],q[1]);g.stroke();g.setLineDash([])}}
  if(RUL.on)drawRegla(g,R,C);
}
/* Regla de la carta: borde graduado en millas desde el cero (A) en la dirección del rumbo */
const RUL={on:false,a:null,th:90,L:12};
function reglaPx(){const A=[X(RUL.a.lon),Y(RUL.a.lat)],Bg=mueve(RUL.a,RUL.th,RUL.L),B=[X(Bg.lon),Y(Bg.lat)];
  const len=Math.hypot(B[0]-A[0],B[1]-A[1])||1,d=[(B[0]-A[0])/len,(B[1]-A[1])/len],n=[-d[1],d[0]];return {A,B,len,d,n,w:30}}
function drawRegla(g,R,C){
  const r=reglaPx(),{A,B,d,n,w}=r,ppmi=r.len/RUL.L;
  g.save();g.globalAlpha=.86;g.fillStyle=css('--panel');g.strokeStyle=C.ink;g.lineWidth=1.2;
  g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.lineTo(B[0]+n[0]*w,B[1]+n[1]*w);g.lineTo(A[0]+n[0]*w,A[1]+n[1]*w);g.closePath();g.fill();g.globalAlpha=1;g.stroke();
  g.strokeStyle=C.mag;g.lineWidth=2;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();
  // divisiones: cada décima, media milla o milla según el zoom
  const paso=ppmi>60?.1:ppmi>14?.5:1,etq=ppmi>28?1:ppmi>9?2:5;
  g.strokeStyle=C.ink;g.fillStyle=C.ink;g.font='500 9.5px "IBM Plex Mono",monospace';g.textAlign='center';g.textBaseline='middle';
  for(let k=0;k<=RUL.L/paso+1e-6;k++){const m=k*paso,x=A[0]+d[0]*m*ppmi,y=A[1]+d[1]*m*ppmi,ent=Math.abs(m-Math.round(m))<1e-6,L=ent?(Math.round(m)%etq===0?12:8):4;
    g.lineWidth=ent?1.1:.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+n[0]*L,y+n[1]*L);g.stroke();
    if(ent&&Math.round(m)%etq===0){g.save();g.translate(x+n[0]*20,y+n[1]*20);let an=Math.atan2(d[1],d[0]);if(an>Math.PI/2||an<-Math.PI/2)an+=Math.PI;g.rotate(an);g.fillText(String(Math.round(m)),0,0);g.restore()}}
  // asas: cero y extremo
  g.fillStyle=C.mag;g.beginPath();g.arc(A[0],A[1],4,0,7);g.fill();
  g.strokeStyle=C.mag;g.lineWidth=2;g.fillStyle=css('--panel');g.beginPath();g.arc(B[0],B[1],9,0,7);g.fill();g.stroke();
  g.beginPath();g.moveTo(B[0]-4,B[1]);g.lineTo(B[0]+4,B[1]);g.moveTo(B[0],B[1]-4);g.lineTo(B[0],B[1]+4);g.stroke();
  // lectura
  let t=rumbo(RUL.th)+' (recíproco '+rumbo(RUL.th+180)+') · '+f1(RUL.L)+' mi',corto2=rumbo(RUL.th)+' · '+f1(RUL.L)+' mi';
  if(R&&R.fix){const x=rd(RUL.a,R.fix),off=x.d*sin(x.R-RUL.th),al=x.d*cos(x.R-RUL.th);
    if(Math.abs(off)<.15&&al>=-.05&&al<=RUL.L+.05){t+=' · pasa por la situación a '+f1(al)+' mi';corto2+=' · pasa por So'}}
  const M=[(A[0]+B[0])/2+n[0]*(w+14),(A[1]+B[1])/2+n[1]*(w+14)];
  g.font='600 11.5px "IBM Plex Mono",monospace';g.textAlign='center';g.textBaseline='middle';halo(g,corto2,M[0],M[1],C.mag,C.sea);
  g.restore();
  $('k-read').textContent='Regla: '+t;
}
function star(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();g.fill()}
function halo(g,t,x,y,c,bg){if(!t)return;g.lineWidth=3.5;g.strokeStyle=bg;g.lineJoin='round';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)}
function arrow(g,a,b,s){const an=Math.atan2(b[1]-a[1],b[0]-a[0]);g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(b[0]-s*Math.cos(an-.4),b[1]-s*Math.sin(an-.4));g.lineTo(b[0]-s*Math.cos(an+.4),b[1]-s*Math.sin(an+.4));g.closePath();g.fill()}

/* interacción con la carta: mover, acercar, tocar */
let MEDIR=null;
const MIA={img:null,cal:null,paso:0,p:[],faros:true};
const CRUCES=[{lat:36+10/60,lon:-6,t:'36° 10′ N con 6° 00′ W'},{lat:35+50/60,lon:-5.5,t:'35° 50′ N con 5° 30′ W'}];
(function(){const cv=$('k-cv'),ptrs=new Map();let drag=null,pinch=null,moved=false;
  const pos=e=>{const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const zoomAt=(x,y,k)=>{KV.tocada=true;const g=toGeo(x,y);KV.ppm=cl(KV.ppm*k,1.5,120);const g2=toGeo(x,y);KV.clon+=g.lon-g2.lon;KV.clat+=g.lat-g2.lat;redraw()};
  let regla=null;
  const enRegla=p=>{if(!RUL.on)return null;const r=reglaPx();if(Math.hypot(p.x-r.B[0],p.y-r.B[1])<18)return 'gira';
    const vx=p.x-r.A[0],vy=p.y-r.A[1],t=vx*r.d[0]+vy*r.d[1],o=vx*r.n[0]+vy*r.n[1];return t>=-12&&t<=r.len+12&&o>=-10&&o<=r.w+6?'mueve':null};
  cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}const p=pos(e);ptrs.set(e.pointerId,p);moved=false;
    const z=ptrs.size===1&&enRegla(p);if(z){regla={modo:z,p,a:[X(RUL.a.lon),Y(RUL.a.lat)]};drag=null;return}
    if(ptrs.size===1)drag={p,clat:KV.clat,clon:KV.clon};else if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),ppm:KV.ppm};drag=null}});
  cv.addEventListener('pointermove',e=>{const p=pos(e);const g0=toGeo(p.x,p.y);$('k-read').textContent=latS(g0.lat)+' · '+lonS(g0.lon);
    if(!ptrs.has(e.pointerId)){cv.style.cursor=enRegla(p)==='gira'?'crosshair':enRegla(p)?'move':'';return}ptrs.set(e.pointerId,p);
    if(regla){moved=true;if(regla.modo==='gira'){const a=[X(RUL.a.lon),Y(RUL.a.lat)],dx=p.x-a[0],dy=p.y-a[1];
        RUL.th=mod(Math.round(Math.atan2(dx,-dy)/D*10)/10,360);const g1=toGeo(p.x,p.y);RUL.L=Math.max(1,Math.round(rd(RUL.a,g1).d*10)/10)}
      else{let ax=regla.a[0]+p.x-regla.p.x,ay=regla.a[1]+p.y-regla.p.y;
        // el cero se engancha a los faros y a la situación
        const cand=FAROS.map(f=>[X(f.lon),Y(f.lat)]);if(LAST&&LAST.fix)cand.push([X(LAST.fix.lon),Y(LAST.fix.lat)]);
        for(const c of cand)if(Math.hypot(c[0]-ax,c[1]-ay)<12){ax=c[0];ay=c[1];break}
        RUL.a=toGeo(ax,ay)}redraw();return}
    if(pinch&&ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};const k=pinch.ppm*d/pinch.d/KV.ppm;zoomAt(m.x,m.y,k);moved=true;return}
    if(drag){const dx=p.x-drag.p.x,dy=p.y-drag.p.y;if(Math.hypot(dx,dy)>4)moved=true;if(!moved)return;
      KV.tocada=true;KV.clon=drag.clon-dx/(60*KV.ppm);const m=merc(drag.clat)+dy/(60*KV.ppm);KV.clat=(2*Math.atan(Math.exp(m*D))-Math.PI/2)/D;redraw()}});
  const up=e=>{const p=pos(e);if(regla){ptrs.delete(e.pointerId);regla=null;drag=null;return}if(ptrs.size===1&&!moved){const g0=toGeo(p.x,p.y);
      if(MIA.paso){const c=MIA.cal||provisional();const u0=(p.x-X(c.lon0))/(60*KV.ppm*c.lonPx),v0=(p.y-(KV.h/2-(c.m0-merc(KV.clat))*60*KV.ppm))/(-60*KV.ppm*c.mPx);
        MIA.p.push({u:u0,v:v0});if(MIA.paso===1){MIA.paso=2;$('k-calt').textContent='Ahora toca el cruce de '+CRUCES[1].t+'.'}
        else{const a=MIA.p[0],b=MIA.p[1],A=CRUCES[0],B=CRUCES[1];const lonPx=(B.lon-A.lon)/(b.u-a.u),mPx=(merc(B.lat)-merc(A.lat))/(b.v-a.v);
          if(isFinite(lonPx)&&isFinite(mPx)&&lonPx>0&&mPx<0){MIA.cal={lonPx,mPx,lon0:A.lon-a.u*lonPx,m0:merc(A.lat)-a.v*mPx};$('k-calt').textContent='Carta calibrada. Comprueba que los faros del simulador caen sobre los de tu carta.'}
          else $('k-calt').textContent='No se ha podido calibrar: toca los cruces en el orden indicado.';MIA.paso=0;MIA.p=[]}redraw()}
      else if(PICK&&PTS[PICK]){PTS[PICK].setPick(g0.lat,g0.lon);$('k-hint').textContent='Arrastra: mover · rueda: acercar · toca: medir';refresh()}
      else{MEDIR=g0;showMedir()}}
    ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size){drag=null;regla=null}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);pinch=null;drag=null});
  cv.addEventListener('wheel',e=>{e.preventDefault();const p=pos(e);zoomAt(p.x,p.y,Math.exp(-e.deltaY*.0015))},{passive:false});
  $('k-mas').addEventListener('click',()=>zoomAt(KV.w/2,KV.h/2,1.4));$('k-menos').addEventListener('click',()=>zoomAt(KV.w/2,KV.h/2,1/1.4));
  $('k-fit').addEventListener('click',()=>{KV.tocada=false;fitK();redraw()});
  $('k-regla').addEventListener('click',()=>{RUL.on=!RUL.on;$('k-regla').setAttribute('aria-pressed',RUL.on);$('k-hint').hidden=RUL.on;
    if(RUL.on){const g0=toGeo(KV.w*.3,KV.h*.62);RUL.a=g0;RUL.th=70;RUL.L=Math.max(3,Math.round(KV.w*.4/(KV.ppm)*cos(g0.lat)))}
    else $('k-read').textContent='';redraw()});
})();
function provisional(){const w=MIA.img.naturalWidth,h=MIA.img.naturalHeight;return {lonPx:(MARCO.e-MARCO.w)/w,mPx:-(merc(MARCO.n)-merc(MARCO.s))/h,lon0:MARCO.w,m0:merc(MARCO.n)}}
$('k-img').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const url=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{MIA.img=im;MIA.cal=null;$('k-cal').disabled=false;$('k-quita').disabled=false;$('k-calt').textContent='Imagen cargada. Pulsa «Calibrar» y toca los dos cruces que se piden.';KV.tocada=false;fitK();redraw()};im.src=url});
$('k-cal').addEventListener('click',()=>{if(!MIA.img)return;MIA.paso=1;MIA.p=[];$('k-calt').textContent='Acerca la carta y toca el cruce de '+CRUCES[0].t+'.'});
$('k-quita').addEventListener('click',()=>{MIA.img=null;MIA.cal=null;MIA.paso=0;$('k-cal').disabled=true;$('k-quita').disabled=true;$('k-calt').textContent='';$('k-img').value='';redraw()});
$('k-mios').addEventListener('change',e=>{MIA.faros=e.target.checked;redraw()});
function showMedir(){if(!MEDIR)return;let t=latS(MEDIR.lat)+' · '+lonS(MEDIR.lon);
  const ref=LAST&&LAST.fix;if(ref){const x=rd(ref,MEDIR);t+='  ·  desde la situación: '+rumbo(x.R)+' · '+f1(x.d)+' mi'}
  $('k-read').textContent=t;redraw()}

/* ---------------- MAREAS ---------------- */
const MS={mode:ES_PER?'extremo':'altura',tb:'07:21',hb:'0,33',tp:'13:36',hp:'3,33',t:'10:00',q:'',e:'p',sc:'5',p:'1018',cal:''};
function calcM(){
  const tb=parseH(MS.tb),tp=parseH(MS.tp),hb=num(MS.hb),hp=num(MS.hp),sc=num(MS.sc),P=num(MS.p),cal=num(MS.cal);
  const R={res:[],calc:'',ok:false};
  // Sonda en una pleamar o una bajamar: basta con la altura de esa marea (en PER siempre se hace así, sin curva)
  if(MS.mode==='extremo'&&(ES_PER||![tb,tp,hb,hp].every(isFinite))){
    const pm=MS.e==='p',h=pm?hp:hb,t=pm?tp:tb,nom=pm?'pleamar':'bajamar',corrP=isFinite(P)?(1013-P)/100:0;
    if(!isFinite(h)){R.calc='<p class="fm">Escribe la altura de la '+nom+' que da el Anuario.</p>';return R}
    const s0=isFinite(sc)?sc:0,sm=s0+h+corrP;Object.assign(R,{t,h,sm,sc});
    let c='<p>Altura de la '+nom+(isFinite(t)?' de las '+hm(t):'')+' (Anuario) = '+f2(h)+' m</p>';
    if(isFinite(P))c+='<p class="fm">Corrección por presión = (1013 − '+f1(P)+') cm = '+(corrP>=0?'+':'−')+f2(Math.abs(corrP))+' m</p>';
    c+='<p class="fm">Sonda del momento = sonda de la carta + altura de la marea + corrección por presión</p><p class="r">Sm = '+f2(s0)+' + '+f2(h)+' '+(corrP>=0?'+ ':'− ')+f2(Math.abs(corrP))+' = '+f2(sm)+' m</p>';
    if(isFinite(t))R.res.push(['Hora de la '+nom,hm(t)]);
    R.res.push(['Altura de la marea',f2(h)+' m',css('--lop1')]);if(isFinite(P))R.res.push(['Corrección por presión',(corrP>=0?'+':'−')+f2(Math.abs(corrP))+' m']);
    R.res.push(['Sonda en el momento',f2(sm)+' m',css('--fix')]);if(isFinite(cal))R.res.push(['Agua bajo la quilla',f2(sm-cal)+' m',sm-cal>=0?css('--lop2'):css('--fix')]);
    R.calc=c;return R}
  if(![tb,tp,hb,hp].every(isFinite)){R.calc='<p class="fm">Escribe la hora y la altura de la bajamar y de la pleamar.</p>';return R}
  let Dh=tp-tb;if(Dh<-12)Dh+=24;if(Dh>12)Dh-=24;const sube=Dh>0,dur=Math.abs(Dh),A=hp-hb;
  const corrP=isFinite(P)?(1013-P)/100:0;
  R.ok=true;Object.assign(R,{tb,tp,hb,hp,sube,dur,A,corrP,sc});
  const alt=t=>{let dt=t-(sube?tb:tp);dt=mod(dt+12,24)-12;const fr=cl(dt/dur,0,1);return sube?hb+A*(1-Math.cos(Math.PI*fr))/2:hp-A*(1-Math.cos(Math.PI*fr))/2};
  R.alt=alt;
  let c='<p class="fm">Duración de la '+(sube?'creciente':'vaciante')+' = '+durS(dur)+' · amplitud = '+f2(hp)+' − '+f2(hb)+' = '+f2(A)+' m</p>';
  if(isFinite(P))c+='<p class="fm">Corrección por presión = (1013 − '+f1(P)+') cm = '+(corrP>=0?'+':'−')+f2(Math.abs(corrP))+' m</p>';
  if(MS.mode==='altura'||MS.mode==='extremo'){let t,h;
    if(MS.mode==='extremo'){t=MS.e==='p'?tp:tb;h=MS.e==='p'?hp:hb;c+='<p>Altura de la '+(MS.e==='p'?'pleamar':'bajamar')+' (Anuario) = '+f2(h)+' m</p>'}
    else{t=parseH(MS.t);if(!isFinite(t)){R.calc=c+'<p class="w">Escribe la hora pedida.</p>';return R}h=alt(t);let dt=mod(t-(sube?tb:tp)+12,24)-12;
      c+='<p class="fm">Tiempo desde la '+(sube?'bajamar':'pleamar')+' = '+durS(Math.abs(dt))+(Math.abs(dt)>dur+1e-6||dt<0?' (fuera del intervalo: se toma el extremo)':'')+'</p>'+
        '<p class="fm">h = '+(sube?'hBM + A·(1 − cos(180°·t/D))/2':'hPM − A·(1 − cos(180°·t/D))/2')+'</p><p>h = '+f2(h)+' m</p>';
      // regla de los doceavos para comparar
      const fr=cl(Math.abs(dt)/dur,0,1)*6,acc=[0,1,3,6,9,11,12];const k=Math.floor(fr),dz=(acc[Math.min(k,6)]+(k<6?(acc[k+1]-acc[k])*(fr-k):0))/12;
      R.doce=sube?hb+A*dz:hp-A*dz;c+='<p class="fm">Con la regla de los doceavos saldría '+f2(R.doce)+' m</p>'}
    const sm=(isFinite(sc)?sc:0)+h+corrP;R.t=t;R.h=h;R.sm=sm;
    R.res.push(['Altura de la marea',f2(h)+' m',css('--lop1')]);if(isFinite(P))R.res.push(['Corrección por presión',(corrP>=0?'+':'−')+f2(Math.abs(corrP))+' m']);
    R.res.push(['Sonda en el momento',f2(sm)+' m',css('--fix')]);if(isFinite(cal))R.res.push(['Agua bajo la quilla',f2(sm-cal)+' m',sm-cal>=0?css('--lop2'):css('--fix')]);
    c+='<p class="fm">Sonda del momento = sonda de la carta + altura de la marea + corrección por presión</p><p class="r">Sm = '+f2(isFinite(sc)?sc:0)+' + '+f2(h)+' '+(corrP>=0?'+ ':'− ')+f2(Math.abs(corrP))+' = '+f2(sm)+' m</p>'}
  if(MS.mode==='hora'){const q=num(MS.q);if(!isFinite(q)){R.calc=c+'<p class="w">Escribe la sonda buscada.</p>';return R}
    const h=q-(isFinite(sc)?sc:0)-corrP;c+='<p>Altura de marea necesaria = '+f2(q)+' − '+f2(isFinite(sc)?sc:0)+' '+(corrP>=0?'− ':'+ ')+f2(Math.abs(corrP))+' = '+f2(h)+' m</p>';
    const fr=sube?(h-hb)/A:(hp-h)/A;
    if(fr<0||fr>1){R.calc=c+'<p class="w">Esa altura no se alcanza entre esta bajamar y esta pleamar.</p>';return R}
    const t=(sube?tb:tp)+Math.acos(1-2*fr)/Math.PI*dur;R.t=t;R.h=h;R.sm=q;
    c+='<p class="fm">cos(180°·t/D) = 1 − 2·'+(sube?'(h − hBM)':'(hPM − h)')+' / A → t = '+durS(Math.acos(1-2*fr)/Math.PI*dur)+' después de la '+(sube?'bajamar':'pleamar')+'</p><p class="r">Hora = '+hm(t)+'</p>';
    R.res.push(['Altura de marea necesaria',f2(h)+' m',css('--lop1')],['Hora',hm(t),css('--fix')])}
  R.calc=c;return R}
function drawM(R){
  const cv=$('m-cv'),view=$('m-view'),W=view.clientWidth,H=view.clientHeight;if(!W||!H)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const C={sea:css('--sea'),ink:css('--chartink'),grid:css('--grid'),l1:css('--lop1'),fix:css('--fix'),land:css('--land'),coast:css('--coast'),mute:css('--mute'),shoal:css('--shoal'),l2:css('--lop2')};
  g.fillStyle=C.sea;g.fillRect(0,0,W,H);if(!R.ok&&!isFinite(R.sm))return;
  // curva (izquierda) y columna de agua (derecha)
  const estrecho=W<560,cw=estrecho?W:W*.62,mx=46,my=34,gx=mx,gw=cw-mx-14,gy=my,gh=(estrecho?H*.58:H)-my-46;
  if(R.ok){
  const t0=Math.min(R.tb,R.tp)-R.dur*.5,t1=t0+R.dur*2;const hmax=Math.max(R.hp,R.hb)+.4,hmin=Math.min(0,R.hb)-.2;
  const tx=t=>gx+(t-t0)/(t1-t0)*gw,hy=h=>gy+gh-(h-hmin)/(hmax-hmin)*gh;
  g.strokeStyle=C.grid;g.lineWidth=.7;g.font='500 10.5px "IBM Plex Mono",monospace';g.fillStyle=C.ink;g.textAlign='right';g.textBaseline='middle';
  for(let h=Math.ceil(hmin);h<=hmax;h+=1){g.beginPath();g.moveTo(gx,hy(h));g.lineTo(gx+gw,hy(h));g.stroke();g.fillText(h+' m',gx-6,hy(h))}
  g.textAlign='center';g.textBaseline='top';
  const paso=gw<330?4:2;
  for(let t=Math.ceil(t0);t<=t1;t+=1){if(Math.round(t)%paso)continue;g.beginPath();g.moveTo(tx(t),gy);g.lineTo(tx(t),gy+gh);g.stroke();g.fillText(hm(t),tx(t),gy+gh+6)}
  g.strokeStyle=C.l1;g.lineWidth=2.4;g.beginPath();
  for(let i=0;i<=200;i++){const t=t0+(t1-t0)*i/200;const ph=((t-(R.sube?R.tb:R.tp))/R.dur);const h=(R.hb+R.hp)/2+(R.sube?-1:1)*R.A/2*Math.cos(Math.PI*ph);i?g.lineTo(tx(t),hy(h)):g.moveTo(tx(t),hy(h))}g.stroke();
  [[R.tb,R.hb,'BM'],[R.tp,R.hp,'PM']].forEach(([t,h,n])=>{g.fillStyle=C.l1;g.beginPath();g.arc(tx(t),hy(h),4,0,7);g.fill();g.font='600 11px "IBM Plex Sans",sans-serif';g.textBaseline='bottom';halo(g,n+' '+hm(t)+' · '+f2(h)+' m',tx(t),hy(h)-7,C.l1,C.sea)});
  if(isFinite(R.t)){g.strokeStyle=C.fix;g.setLineDash([4,3]);g.lineWidth=1.4;g.beginPath();g.moveTo(tx(R.t),gy);g.lineTo(tx(R.t),gy+gh);g.moveTo(gx,hy(R.h));g.lineTo(tx(R.t),hy(R.h));g.stroke();g.setLineDash([]);
    g.fillStyle=C.fix;g.beginPath();g.arc(tx(R.t),hy(R.h),5,0,7);g.fill();g.textBaseline='top';halo(g,hm(R.t)+' · '+f2(R.h)+' m',tx(R.t),hy(R.h)+8,C.fix,C.sea)}
  g.font='600 12px "IBM Plex Sans",sans-serif';g.textAlign='left';g.textBaseline='top';g.fillStyle=C.ink;g.fillText(estrecho?'Curva de marea':'Curva de marea (alturas sobre el cero hidrográfico)',gx,8);
  }
  // columna de agua
  if(isFinite(R.sm)){const solo=!R.ok,cx=solo?Math.max(20,(W-Math.min(280,W-40))/2):estrecho?gx:cw+20,cw2=solo?Math.min(280,W-40):estrecho?gw:W-cx-18,sc=isFinite(R.sc)?R.sc:0,tot=Math.max(R.sm,sc)+1.2,top=solo?44:estrecho?H*.58+30:gy+10,bot=solo?H-30:estrecho?H-16:gy+gh,k=(bot-top)/tot;
    const ycero=bot-sc*k,ysup=bot-R.sm*k;
    g.fillStyle=C.shoal;g.fillRect(cx,ysup,cw2,bot-ysup);
    g.fillStyle=C.land;g.fillRect(cx,bot,cw2,12);g.strokeStyle=C.coast;g.beginPath();g.moveTo(cx,bot);g.lineTo(cx+cw2,bot);g.stroke();
    g.strokeStyle=C.ink;g.setLineDash([5,4]);g.beginPath();g.moveTo(cx,ycero);g.lineTo(cx+cw2,ycero);g.stroke();g.setLineDash([]);
    g.strokeStyle=C.l1;g.lineWidth=2;g.beginPath();g.moveTo(cx,ysup);g.lineTo(cx+cw2,ysup);g.stroke();
    const cal=num(MS.cal);if(isFinite(cal)){const yq=ysup+cal*k;g.fillStyle=C.ink;g.beginPath();g.moveTo(cx+cw2*.25,ysup-8);g.lineTo(cx+cw2*.75,ysup-8);g.lineTo(cx+cw2*.62,yq);g.lineTo(cx+cw2*.38,yq);g.closePath();g.fill()}
    g.font='500 10.5px "IBM Plex Mono",monospace';g.textAlign='left';g.textBaseline='middle';
    const tag=(y,t,c)=>halo(g,t,cx+4,y,c,C.sea);
    tag(ysup-10,'superficie',C.l1);tag(ycero-9,'cero hidrográfico',C.ink);
    g.textAlign='right';g.strokeStyle=C.ink;g.lineWidth=1;
    const cota=(ya,yb,t,x)=>{g.beginPath();g.moveTo(x,ya);g.lineTo(x,yb);g.stroke();g.textAlign='right';halo(g,t,x-4,(ya+yb)/2,C.ink,C.sea)};
    cota(bot,ycero,'Sc '+f1(sc),cx+cw2-6);cota(ycero,ysup,'marea '+f2(R.sm-sc),cx+cw2-6);
    g.textAlign='left';g.font='600 12px "IBM Plex Sans",sans-serif';g.fillStyle=C.ink;g.textBaseline='top';g.fillText('Sonda en el momento '+f2(R.sm)+' m',cx,solo?14:estrecho?top-24:8)}
}

/* ---------------- AGUJA ---------------- */
const AS={dm:'2 50',dms:-1,y0:'2005',va:'7',vas:1,y1:String(new Date().getFullYear()),des:'-3',ra:'345',rv:'',cu:'N 80 W'};
function calcA(){const n=(num(AS.y1)||0)-(num(AS.y0)||0),va=(num(AS.va)||0)/60*(+AS.vas),d0=(parseAng(AS.dm)||0)*(+AS.dms),dmA=d0+n*va,des=parseAng(AS.des)||0,ct=dmA+des;
  const ra=parseAng(AS.ra),rv=parseAng(AS.rv);const R={ct,dmA,des,res:[],calc:''};
  const s=v=>dm(Math.abs(v))+' '+(v>=0?'NE (+)':'NW (−)');
  if(n&&va)R.res.push(['Variación en '+n+' años',dm(Math.abs(n*va))+(n*va>=0?' al E':' al W'),css('--lop1')]);
  R.res.push(['Declinación actual (dm)',s(dmA),css('--lop1')],['Desvío (Δ)',s(des),css('--mag')],['Corrección total (Ct)',s(ct)+' = '+sgn(ct)+'°',css('--fix')]);
  let c=(n&&va?'<p class="fm">dm actual = dm de la carta + años × variación (al E suma, al W resta)</p><p>dm = '+sgn(d0)+'° '+(n*va>=0?'+ ':'− ')+n+' × '+f1(Math.abs(va*60))+'′ = '+s(dmA)+'</p>':'')+
    '<p class="fm">Ct = dm + Δ, cada una con su signo</p><p class="r">Ct = '+sgn(dmA)+'° '+(des>=0?'+ ':'− ')+f1(Math.abs(des))+'° = '+sgn(ct)+'°</p>';
  if(isFinite(ra)){const v=mod(ra+ct,360);R.rv=v;R.res.push(['Rumbo verdadero (Rv = Ra + Ct)',rumbo(v),css('--est')]);c+='<p>Rv = Ra + Ct = '+rumbo(ra)+' '+sgn(ct)+'° = '+rumbo(v)+'</p>'}
  if(isFinite(rv)){const a=mod(rv-ct,360);R.res.push(['Rumbo de aguja (Ra = Rv − Ct)',rumbo(a),css('--mag')]);c+='<p>Ra = Rv − Ct = '+rumbo(rv)+' '+(ct>=0?'− ':'+ ')+f1(Math.abs(ct))+'° = '+rumbo(a)+'</p>';R.rv=rv}
  const m=String(AS.cu||'').toUpperCase().replace(/\s+/g,'').match(/^([NS])(\d+(?:[.,]\d+)?)([EW])$/);
  if(m){const a=num(m[2]),circ=m[1]==='N'?(m[3]==='E'?a:360-a):(m[3]==='E'?180-a:180+a);R.res.push(['Rumbo cuadrantal '+m[1]+' '+f1(a)+'° '+m[3],'= '+rumbo(circ)+' circular']);
    c+='<p class="fm">'+(m[1]==='N'?(m[3]==='E'?'N…E: el mismo valor':'N…W: 360° − valor'):(m[3]==='E'?'S…E: 180° − valor':'S…W: 180° + valor'))+'</p>'}
  R.calc=c;return R}
function drawA(R){
  const cv=$('a-cv'),view=$('a-view'),W=view.clientWidth,H=view.clientHeight;if(!W||!H)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const C={sea:css('--sea'),ink:css('--chartink'),mag:css('--mag'),l1:css('--lop1'),fix:css('--fix'),est:css('--est'),grid:css('--grid')};
  g.fillStyle=C.sea;g.fillRect(0,0,W,H);
  const top=46,cx=W/2,cy=top+(H-top)/2,Rr=Math.max(40,Math.min(W,H-top)/2-36);
  const P=(a,r)=>[cx+sin(a)*r,cy-cos(a)*r];
  const mx=Math.max(Math.abs(R.dmA),Math.abs(R.ct),Math.abs(R.des)),k=mx>0&&mx<=12?3:1;
  g.strokeStyle=C.grid;g.lineWidth=1;g.beginPath();g.arc(cx,cy,Rr,0,7);g.stroke();
  for(let a=0;a<360;a+=5){const p=P(a,Rr),q=P(a,Rr-(a%30===0?12:5));g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}
  g.font='500 11px "IBM Plex Mono",monospace';g.fillStyle=C.ink;g.textAlign='center';g.textBaseline='middle';[['E',90],['S',180],['W',270]].forEach(t=>{const p=P(t[1],Rr+14);g.fillText(t[0],p[0],p[1])});
  const north=(a,c,t,len)=>{const p=P(a,len);g.strokeStyle=c;g.lineWidth=2.2;g.beginPath();g.moveTo(cx,cy);g.lineTo(p[0],p[1]);g.stroke();const q=P(a,len+14);g.font='600 13px "IBM Plex Sans",sans-serif';halo(g,t,q[0],q[1],c,C.sea)};
  const arcN=(a0,a1,rad,c,t)=>{if(Math.abs(a1-a0)<.05)return;g.strokeStyle=c;g.lineWidth=2.6;g.beginPath();g.arc(cx,cy,rad,(Math.min(a0,a1)-90)*D,(Math.max(a0,a1)-90)*D);g.stroke();const p=P((a0+a1)/2,rad+12);g.font='600 12px "IBM Plex Sans",sans-serif';halo(g,t,p[0],p[1],c,C.sea)};
  if(isFinite(R.rv)){const p=P(R.rv,Rr*.95);g.strokeStyle=C.est;g.lineWidth=3;g.beginPath();g.moveTo(cx,cy);g.lineTo(p[0],p[1]);g.stroke();const q=P(R.rv,Rr+28);g.font='600 12px "IBM Plex Sans",sans-serif';halo(g,'Proa · Rv '+rumbo(R.rv),q[0],q[1],C.est,C.sea)}
  north(0,C.ink,'Nv',Rr*.9);north(R.dmA*k,C.l1,'Nm',Rr*.76);north(R.ct*k,C.mag,'Na',Rr*.62);
  arcN(0,R.ct*k,Rr*.26,C.fix,'Ct');arcN(0,R.dmA*k,Rr*.4,C.l1,'dm');arcN(R.dmA*k,R.ct*k,Rr*.52,C.mag,'Δ');
  $('a-cap').textContent=(R.ct>=0?'Ct al NE: lo verdadero es mayor que lo de aguja.':'Ct al NW: lo verdadero es menor que lo de aguja.')+(k>1?' Los ángulos entre los nortes están dibujados al triple.':'');
}

/* ---------------- NAVEGACIÓN LOXODRÓMICA (PY) ---------------- */
// Se calcula como en el examen: por estima con la latitud media (apartamiento A = ΔL · cos lm) y, si hay varios rumbos, tramo a tramo.
const DS={mode:'ab',a:{lat:36,lon:-7},b:{lat:35+52.3/60,lon:-(8+2.4/60)},
  legs:[{r:'239',d:'125'},{r:'',d:''},{r:'',d:''},{r:'',d:''}],v:'',rc:'',ic:'',hs:''};
function coordUI(id,P){const el=$(id),la=Math.abs(P.lat),lo=Math.abs(P.lon);
  el.innerHTML='<input class="s" data-k="lag" type="text" inputmode="numeric" aria-label="Grados de latitud" value="'+Math.floor(la)+'"><i>°</i><input class="n" data-k="lam" type="text" inputmode="decimal" aria-label="Minutos de latitud" value="'+f1((la-Math.floor(la))*60)+'"><i>′</i><select data-k="las" aria-label="N o S"><option>N</option><option'+(P.lat<0?' selected':'')+'>S</option></select>'+
    '<span style="width:8px"></span><input class="s" data-k="log" type="text" inputmode="numeric" aria-label="Grados de longitud" value="'+Math.floor(lo)+'"><i>°</i><input class="n" data-k="lom" type="text" inputmode="decimal" aria-label="Minutos de longitud" value="'+f1((lo-Math.floor(lo))*60)+'"><i>′</i><select data-k="los" aria-label="E o W"><option'+(P.lon<0?' selected':'')+'>W</option><option'+(P.lon>=0?' selected':'')+'>E</option></select>';
  const q=k=>el.querySelector('[data-k="'+k+'"]');
  el.addEventListener('input',()=>{const a=(num(q('lag').value)||0)+(num(q('lam').value)||0)/60,b=(num(q('log').value)||0)+(num(q('lom').value)||0)/60;P.lat=q('las').value==='S'?-a:a;P.lon=q('los').value==='W'?-b:b;refresh()});
  el.addEventListener('change',()=>el.dispatchEvent(new Event('input')))}
// rumbo circular («237») o cuadrantal («S 57 W», «N38ºE»)
function parseRumbo(v){const s=String(v==null?'':v).toUpperCase().replace(/[°º\s]/g,'').replace(',','.');
  const m=s.match(/^([NS])(\d+(?:\.\d+)?)([EW])$/);if(m){const a=+m[2];return m[1]==='N'?(m[3]==='E'?a:360-a):(m[3]==='E'?180-a:180+a)}
  const n=num(s);return isFinite(n)?mod(n,360):NaN}
const cuad=r=>{r=Math.round(mod(r,360)*10)/10;const ns=r<=90||r>=270?'N':'S',ew=r<=180?'E':'W',a=ns==='N'?(r<=90?r:360-r):(r<=180?180-r:r-180);
  return ns+' '+f1(a).replace(/,0$/,'')+'° '+ew};
const rumboC=r=>rumbo(r)+' (= '+cuad(r)+')';
const mins=x=>f1(Math.abs(x))+'′ '; 
function calcD(){const a=DS.a,R={res:[],calc:'',pts:[a]};let c='';
  if(DS.mode==='estima'){let P=a,dt=0,n=0;
    DS.legs.forEach((L,i)=>{const r=parseRumbo(L.r),d=num(L.d);if(!isFinite(r)||!(d>0))return;n++;
      const dl=d*cos(r),A=d*sin(r),lat=P.lat+dl/60,lm=(P.lat+lat)/2,dL=A/cos(lm),Q={lat,lon:P.lon+dL/60};
      c+='<p class="fm">Tramo '+(i+1)+': R = '+rumboC(r)+' · D = '+f1(d)+' millas</p>'+
        '<p class="fm">Δl = D · cos R = '+mins(dl)+(dl>=0?'N':'S')+' · A = D · sen R = '+f1(Math.abs(A))+' millas '+(A>=0?'E':'W')+'</p>'+
        '<p class="fm">l llegada = '+latS(lat)+' · lm = '+latS(lm)+' · ΔL = A / cos lm = '+mins(dL)+(dL>=0?'E':'W')+'</p>'+
        '<p>Llegada del tramo: '+latS(Q.lat)+' · '+lonS(Q.lon)+'</p>';
      R.pts.push(Q);P=Q;dt+=d});
    if(!n){R.calc='<p class="fm">Escribe al menos un rumbo y una distancia.</p>';return R}
    R.b=P;R.res.push(['Situación de llegada',latS(P.lat)+'<br>'+lonS(P.lon),css('--fix')]);
    if(n>1){const x=rd(a,P);R.res.push(['Rumbo y distancia directos (salida → llegada)',rumbo(x.R)+' · '+f1(x.d)+' millas'],['Distancia navegada',f1(dt)+' millas'])}
    R.calc=c+'<p class="r">Llegada: '+latS(P.lat)+' · '+lonS(P.lon)+'</p>';return R}
  const b=DS.b;R.b=b;R.pts.push(b);
  const x=rd(a,b);
  R.res.push(['Rumbo directo (loxodrómico)',rumbo(x.R)+'<br>'+cuad(x.R),css('--est')],['Distancia directa',f1(x.d)+' millas',css('--est')],
    ['Diferencia de latitud',mins(x.dl)+(x.dl>=0?'N':'S')],['Diferencia de longitud',mins(x.dL)+(x.dL>=0?'E':'W')]);
  c='<p class="fm">Δl = '+mins(x.dl)+(x.dl>=0?'N':'S')+' · ΔL = '+mins(x.dL)+(x.dL>=0?'E':'W')+'</p>'+
    '<p class="fm">Latitud media lm = '+latS(x.lm)+'</p><p class="fm">Apartamiento A = ΔL · cos lm = '+f1(Math.abs(x.ap))+' millas</p>'+
    '<p>tg R = A / Δl → R = '+rumboC(x.R)+'</p><p class="r">D = √(Δl² + A²) = '+f1(x.d)+' millas</p>';
  // velocidad, corriente y hora de llegada (opcional)
  const vb=num(DS.v),rc=parseRumbo(DS.rc),ic=num(DS.ic);
  if(vb>0){let ve=vb,rv=x.R;
    if(isFinite(rc)&&ic>0){const d=u(x.R),cv={x:ic*sin(rc),y:ic*cos(rc)},uc=d.x*cv.x+d.y*cv.y,disc=uc*uc-ic*ic+vb*vb;
      if(disc<0){c+='<p class="w">Con esa corriente no se puede mantener ese rumbo efectivo.</p>';R.calc=c;return R}
      ve=uc+Math.sqrt(disc);rv=mod(Math.atan2(d.x*ve-cv.x,d.y*ve-cv.y)/D,360);
      c+='<p class="fm">Corriente '+rumbo(rc)+' · '+f1(ic)+' kn. El rumbo efectivo es el directo: Re = '+rumboC(x.R)+'</p><p class="fm">Triángulo de velocidades: Rv = '+rumboC(rv)+' · Ve = '+f2(ve)+' kn</p>';
      R.res.push(['Rumbo verdadero a gobernar',rumbo(rv)+'<br>'+cuad(rv),css('--mag')],['Velocidad efectiva',f2(ve)+' nudos',css('--cur')])}
    const t=x.d/ve;R.res.push(['Tiempo',durS(t)]);c+='<p class="fm">t = D / V'+(ve!==vb?'e':'')+' = '+f1(x.d)+' / '+f2(ve)+' = '+durS(t)+'</p>';
    const hs=parseH(DS.hs);if(isFinite(hs)){const dias=Math.floor((hs+t)/24);R.res.push(['Hora de llegada',hm(hs+t)+(dias?' (+'+dias+' d)':'')])}}
  R.calc=c;return R}
function drawD(R){
  const cv=$('d-cv'),view=$('d-view'),W=view.clientWidth,H=view.clientHeight;if(!W||!H)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const C={sea:css('--sea'),ink:css('--chartink'),grid:css('--grid'),est:css('--est'),fix:css('--fix')};
  g.fillStyle=C.sea;g.fillRect(0,0,W,H);const P=R.pts||[];if(P.length<2)return;
  const top=40,lats=P.map(p=>p.lat),lons=P.map(p=>p.lon);let la0=Math.min(...lats),la1=Math.max(...lats),lo0=Math.min(...lons),lo1=Math.max(...lons);
  const padLa=Math.max(.3,(la1-la0)*.18),padLo=Math.max(.3,(lo1-lo0)*.18);la0-=padLa;la1+=padLa;lo0-=padLo;lo1+=padLo;
  const m0=merc(la0),m1=merc(la1),s=Math.min((W-60)/(lo1-lo0),(H-top-40)/(m1-m0));
  const cxo=(W-(lo1-lo0)*s)/2,cyo=top+(H-top-30-(m1-m0)*s)/2,px=p=>[cxo+(p.lon-lo0)*s,cyo+(m1-merc(p.lat))*s];
  const span=Math.max(lo1-lo0,la1-la0),st=[.25,.5,1,2,5,10,20].find(v=>span/v<=8)||30;
  g.strokeStyle=C.grid;g.lineWidth=.7;g.font='500 10.5px "IBM Plex Mono",monospace';g.fillStyle=C.ink;
  for(let lo=Math.ceil(lo0/st)*st;lo<=lo1;lo+=st){const x=px({lat:la0,lon:lo})[0];g.beginPath();g.moveTo(x,cyo);g.lineTo(x,cyo+(m1-m0)*s);g.stroke();g.textAlign='center';g.textBaseline='top';g.fillText(lonS(lo).replace(/,0′/,'′'),x,cyo+(m1-m0)*s+4)}
  for(let la=Math.ceil(la0/st)*st;la<=la1;la+=st){const y=px({lat:la,lon:lo0})[1];g.beginPath();g.moveTo(cxo,y);g.lineTo(cxo+(lo1-lo0)*s,y);g.stroke();g.textAlign='left';g.textBaseline='bottom';g.fillText(latS(la).replace(/,0′/,'′'),cxo+3,y-2)}
  g.strokeStyle=C.est;g.fillStyle=C.est;g.lineWidth=2.4;
  for(let i=1;i<P.length;i++){const A=px(P[i-1]),B=px(P[i]);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();arrow(g,A,B,10)}
  P.forEach((p,i)=>{const q=px(p),t=i===0?'Salida':i===P.length-1?'Llegada':String(i);g.fillStyle=C.fix;g.beginPath();g.arc(q[0],q[1],i===0||i===P.length-1?5:3.5,0,7);g.fill();
    g.font='700 12px "IBM Plex Sans",sans-serif';g.textAlign='left';g.textBaseline='bottom';halo(g,t,q[0]+8,q[1]-6,C.fix,C.sea)});
}

/* ---------------- Refresco, pestañas y eventos ---------------- */
let dirty=true,TAB='carta';const refresh=()=>{dirty=true};const redraw=()=>{dirty=true};
function update(){
  if(TAB==='carta'){const R=calcK();LAST=R;rows($('k-res'),R.res);$('k-calc').innerHTML=R.calc;drawK(R)}
  if(TAB==='mareas'){oculta('m-tbox',MS.mode!=='altura');oculta('m-qbox',MS.mode!=='hora');oculta('m-ebox',MS.mode!=='extremo');
    if(ES_PER){oculta('m-rowp',MS.e!=='p');oculta('m-rowb',MS.e!=='b')}const R=calcM();rows($('m-res'),R.res);$('m-calc').innerHTML=R.calc;drawM(R)}
  if(TAB==='aguja'){const R=calcA();rows($('a-res'),R.res);$('a-calc').innerHTML=R.calc;drawA(R)}
  if(TAB==='derrota'){$('d-bbox').hidden=DS.mode!=='ab';$('d-ebox').hidden=DS.mode!=='estima';const R=calcD();rows($('d-res'),R.res);$('d-calc').innerHTML=R.calc;drawD(R)}
}
const PESTANAS=[...document.querySelectorAll('.tabs button')].map(b=>b.dataset.tab);
const MODOS_MAREA=[...$('m-mode').options].map(o=>o.value);
function go2(t,modo){if(!PESTANAS.includes(t))t='carta';TAB=t;
  document.querySelectorAll('.tab').forEach(el=>el.hidden=el.id!=='tab-'+t);
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));
  if(t==='carta'&&modo&&[...$('k-mode').options].some(o=>o.value===modo)&&modo!==S.mode){S.mode=modo;$('k-mode').value=modo;formK()}
  if(t==='mareas'&&modo&&MODOS_MAREA.includes(modo)){MS.mode=modo;$('m-mode').value=modo}
  try{const h=t+(modo?'-'+modo:'');if(location.hash.slice(1)!==h&&!(t==='carta'&&!modo))history.replaceState(null,'','#'+h)}catch(_){}
  refresh()}
function goHash(){const h=location.hash.slice(1),i=h.indexOf('-'),t=i<0?h:h.slice(0,i),m=i<0?null:h.slice(i+1);go2(t||'carta',m)}
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>go2(b.dataset.tab)));
window.addEventListener('hashchange',goHash);
$('k-mode').addEventListener('change',e=>{S.mode=e.target.value;S.sol=0;formK();refresh()});
// corrección total
const kb=(id,k,ev)=>{const el=$(id);if(el.tagName==='SELECT')el.value=K[k];else el.value=typeof K[k]==='number'?String(K[k]).replace('.',','):K[k];el.addEventListener(ev||'input',()=>{K[k]=el.value;if(k==='ctm'){$('k-ctbox').hidden=K.ctm!=='ct';$('k-dmbox').hidden=K.ctm!=='dm'}refresh()})};
kb('k-ctm','ctm','change');kb('k-ct','ct');kb('k-dm','dm');kb('k-dms','dms','change');kb('k-dmy','dmy');kb('k-dmv','dmv');kb('k-dmvs','dmvs','change');kb('k-dmy1','dmy1');kb('k-des','des');
// mareas
[['m-tb','tb'],['m-hb','hb'],['m-tp','tp'],['m-hp','hp'],['m-t','t'],['m-q','q'],['m-sc','sc'],['m-p','p'],['m-cal','cal']].forEach(([id,k])=>{const el=$(id);el.value=MS[k];el.addEventListener('input',()=>{MS[k]=el.value;refresh()})});
$('m-mode').addEventListener('change',e=>{MS.mode=e.target.value;refresh()});$('m-e').addEventListener('change',e=>{MS.e=e.target.value;refresh()});
// aguja
[['a-dm','dm'],['a-y0','y0'],['a-va','va'],['a-y1','y1'],['a-des','des'],['a-ra','ra'],['a-rv','rv'],['a-cu','cu']].forEach(([id,k])=>{const el=$(id);el.value=AS[k];el.addEventListener('input',()=>{AS[k]=el.value;refresh()})});
[['a-dms','dms'],['a-vas','vas']].forEach(([id,k])=>{const el=$(id);el.value=AS[k];el.addEventListener('change',()=>{AS[k]=+el.value;refresh()})});
// derrotas (solo PY)
if($('tab-derrota')){coordUI('d-a',DS.a);coordUI('d-b',DS.b);
  [['d-v','v'],['d-rc','rc'],['d-ic','ic'],['d-hs','hs']].forEach(([id,k])=>{const el=$(id);el.value=DS[k];el.addEventListener('input',()=>{DS[k]=el.value;refresh()})});
  $('d-legs').innerHTML=DS.legs.map((L,i)=>'<div class="row" data-l="'+i+'"><i>Tramo '+(i+1)+': R</i><input data-k="r" type="text" style="width:96px" value="'+L.r+'" aria-label="Rumbo del tramo '+(i+1)+'" placeholder="237"><i>·</i><input data-k="d" class="n" type="text" inputmode="decimal" value="'+L.d+'" aria-label="Distancia del tramo '+(i+1)+'"><i>millas</i></div>').join('');
  $('d-legs').addEventListener('input',e=>{const r=e.target.closest('[data-l]'),k=e.target.dataset.k;if(r&&k){DS.legs[+r.dataset.l][k]=e.target.value;refresh()}});
  $('d-mode').addEventListener('change',e=>{DS.mode=e.target.value;refresh()})}
['k-view','m-view','a-view','d-view'].forEach(id=>{if($(id))new ResizeObserver(refresh).observe($(id))});
if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',refresh);
new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function frame(){if(dirty){dirty=false;try{update()}catch(err){console.error(err)}}requestAnimationFrame(frame)}
window.simPER=window.simCarta={TIT,dibuja:update,RUL,MIA,KV,X,Y,merc,S,K,MS,AS,DS,calcK,calcM,calcA,calcD,FAROS,rd,mueve,go2,refresh,PTS,ptGet,get LAST(){return LAST}};
formK();goHash();requestAnimationFrame(frame);
})();
