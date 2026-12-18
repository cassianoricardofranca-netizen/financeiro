const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let estado=JSON.parse(localStorage.getItem('cecb-portaria')||'null')||{jogo:null,reservas:[],checkins:[]};
const salvar=()=>localStorage.setItem('cecb-portaria',JSON.stringify(estado));
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hashLegado(t){return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('cecb-portaria:'+t)));}
async function hashPin(t,saltHex){const salt=saltHex?Uint8Array.from(saltHex.match(/../g).map(x=>parseInt(x,16))):crypto.getRandomValues(new Uint8Array(16));
 const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(t),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:150000},km,256);
 return 'pbkdf2$'+hex(salt)+'$'+hex(bits);}
if(!localStorage.getItem('cecb-portaria-pin'))$('#pinTxt').textContent='Primeiro uso neste aparelho: crie o PIN da portaria com pelo menos 6 dígitos (combine com o Cassiano).';
$('#pinForm').onsubmit=async ev=>{ev.preventDefault();const pin=$('#pin').value.trim();const erro=$('#pinErr');
 const bloqueio=+localStorage.getItem('cecb-portaria-bloqueio')||0;
 if(Date.now()<bloqueio){erro.textContent='Muitas tentativas. Aguarde '+Math.ceil((bloqueio-Date.now())/1000)+'s.';return;}
 const salvo=localStorage.getItem('cecb-portaria-pin');
 if(!salvo){if(!/^\d{6,}$/.test(pin)){erro.textContent='Crie um PIN só de números, com pelo menos 6 dígitos.';return;}
  localStorage.setItem('cecb-portaria-pin',await hashPin(pin));}
 else{let ok=false;
  if(salvo.startsWith('pbkdf2$'))ok=(await hashPin(pin,salvo.split('$')[1]))===salvo;
  else{ok=(await hashLegado(pin))===salvo;if(ok)localStorage.setItem('cecb-portaria-pin',await hashPin(pin));}
  if(!ok){const tent=(+localStorage.getItem('cecb-portaria-tentativas')||0)+1;
   localStorage.setItem('cecb-portaria-tentativas',tent);
   if(tent>=5){localStorage.setItem('cecb-portaria-bloqueio',Date.now()+60000);localStorage.setItem('cecb-portaria-tentativas',0);
    erro.textContent='PIN não confere. Bloqueado por 1 minuto.';}
   else erro.textContent='PIN não confere. Tentativa '+tent+' de 5.';
   return;}}
 localStorage.removeItem('cecb-portaria-tentativas');localStorage.removeItem('cecb-portaria-bloqueio');
 $('#pin').value='';$('#pinCard').classList.add('hide');$('#app').classList.remove('hide');render();};
function render(){
 if(estado.jogo){$('#jogoTitulo').textContent='⚽ '+estado.jogo.data.split('-').reverse().join('/')+' — Campo Bom × '+estado.jogo.adversario;
  $('#jogoInfo').textContent=(estado.jogo.local||'')+' · capacidade '+estado.jogo.capacidade+' · reservas '+estado.reservas.length;}
 const dentro=estado.checkins.reduce((a,c)=>a+(c.qtd||1),0);const cap=estado.jogo?estado.jogo.capacidade:0;
 $('#contador').innerHTML=cap?`<div class="big">${dentro}<span style="font-size:20px;color:var(--mut)"> / ${cap} dentro</span></div>
  <div class="bar"><i style="width:${Math.min(100,dentro/cap*100)}%"></i></div>
  <p class="mut">${Math.max(0,cap-dentro)} vaga(s) restantes</p>`:'';
 $('#entradas').innerHTML=estado.checkins.length?`<table>${estado.checkins.map(c=>`<tr><td>${esc(c.nome)}</td><td>${esc(c.codigo||c.codigoIngresso)}</td><td>${esc((c.quando||'').slice(11,16))}</td></tr>`).join('')}</table>`:'<p class="mut">Nenhuma entrada ainda.</p>';
}
$('#lista').onchange=async e=>{try{if(e.target.files[0].size>2000000)throw 0;
 const o=JSON.parse(await e.target.files[0].text());
 if(!o.jogo||!Array.isArray(o.reservas)||o.reservas.length>10000)throw 0;
 const cap=Math.floor(+o.jogo.capacidade);if(!(cap>=1&&cap<=100000))throw 0;
 const jogo={data:String(o.jogo.data||''),adversario:String(o.jogo.adversario||'').slice(0,120),
  local:String(o.jogo.local||'').slice(0,120),capacidade:cap};
 const reservas=o.reservas.map(r=>({codigo:String(r.codigo||'').slice(0,20),codigoIngresso:String(r.codigoIngresso||'').slice(0,60),
  nome:String(r.nome||'').slice(0,120),plano:String(r.plano||'').slice(0,20),
  qtd:Math.min(20,Math.max(1,Math.floor(+r.qtd)||1)),presente:!!r.presente}));
 estado={jogo,reservas,checkins:reservas.filter(r=>r.presente).map(r=>({codigo:r.codigo,codigoIngresso:r.codigoIngresso,nome:r.nome,qtd:r.qtd,quando:new Date().toISOString()}))};
 salvar();render();alert('Lista carregada: '+reservas.length+' reserva(s).');
}catch(err){alert('Arquivo inválido. Use o JSON exportado do financeiro.');}};
function validar(textoBruto){
 const texto=String(textoBruto||'').trim();const out=$('#resultado');
 if(!estado.jogo){out.innerHTML='<div class="warn"><b>Carregue a lista do jogo primeiro.</b></div>';return;}
 let codigoSocio='',codigoIngresso='';
 const partes=texto.split('|');
 if(partes[0]==='CAMPO BOM FUTSAL'&&partes[1]==='SOCIO')codigoSocio=partes[2];
 else if(/^S[FO]\d{3}$/i.test(texto))codigoSocio=texto.toUpperCase();
 else codigoIngresso=texto.toUpperCase();
 const r=estado.reservas.find(x=>(codigoIngresso&&String(x.codigoIngresso||'').toUpperCase()===codigoIngresso)||(codigoSocio&&x.codigo===codigoSocio));
 if(!r){out.innerHTML=`<div class="no"><div class="big">⛔ NÃO LIBERAR</div><p>Código não está na lista deste jogo${codigoSocio?' (sócio '+esc(codigoSocio)+' sem reserva)':''}. Encaminhe ao responsável.</p></div>`;return;}
 if(estado.checkins.some(c=>c.codigoIngresso===r.codigoIngresso)){out.innerHTML=`<div class="warn"><div class="big">⚠️ JÁ ENTROU</div><p><b>${esc(r.nome)}</b> já fez check-in. Entrada duplicada bloqueada.</p></div>`;return;}
 const dentro=estado.checkins.reduce((a,c)=>a+(c.qtd||1),0);
 if(dentro+(r.qtd||1)>estado.jogo.capacidade){out.innerHTML='<div class="no"><div class="big">⛔ LOTAÇÃO MÁXIMA</div><p>Capacidade do ginásio atingida.</p></div>';return;}
 estado.checkins.push({codigo:r.codigo||'',codigoIngresso:r.codigoIngresso,nome:r.nome,qtd:r.qtd||1,quando:new Date().toISOString()});
 salvar();render();
 out.innerHTML=`<div class="ok"><div class="big">✅ LIBERAR</div><p><b>${esc(r.nome)}</b>${r.codigo?' · '+esc(r.codigo):''}${r.plano?' · Sócio '+esc(r.plano):' · Público'} · ${r.qtd||1} lugar(es)</p></div>`;
 $('#codigo').value='';
}
$('#validar').onclick=()=>validar($('#codigo').value);
$('#codigo').addEventListener('keydown',e=>{if(e.key==='Enter')validar($('#codigo').value);});
let stream=null,loop=null;
$('#abrirCam').onclick=async()=>{
 if(!('BarcodeDetector' in window)){$('#camMsg').textContent='Este aparelho/navegador não lê QR pela câmera aqui. Use o código digitado ou o leitor do celular e cole o código.';return;}
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
  const v=$('#cam');v.srcObject=stream;v.classList.remove('hide');await v.play();
  const det=new BarcodeDetector({formats:['qr_code']});
  let ultimo='',ultimoEm=0;
  loop=setInterval(async()=>{try{const codes=await det.detect(v);
   if(codes.length){const raw=codes[0].rawValue;
    if(raw!==ultimo||Date.now()-ultimoEm>4000){ultimo=raw;ultimoEm=Date.now();validar(raw);}}}catch(e){}},700);
 }catch(e){$('#camMsg').textContent='Câmera não autorizada. Libere a permissão ou digite o código.';}};
$('#fecharCam').onclick=()=>{clearInterval(loop);if(stream)stream.getTracks().forEach(t=>t.stop());$('#cam').classList.add('hide');};
function baixar(nome,conteudo,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
const csvEsc=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};
$('#expJson').onclick=()=>baixar('checkins-'+(estado.jogo?estado.jogo.data:'jogo')+'.json',JSON.stringify({jogo:estado.jogo,checkins:estado.checkins},null,2),'application/json');
$('#expCsv').onclick=()=>baixar('checkins.csv','codigoIngresso;codigo;nome;qtd;quando\n'+estado.checkins.map(c=>[c.codigoIngresso,c.codigo,c.nome,c.qtd,c.quando].map(csvEsc).join(';')).join('\n'),'text/csv;charset=utf-8');
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
