'use strict';
/* App Técnico CECB v2 — elenco, comissão, partida/convocação, prancheta, admin.
   Mesmo Supabase/login do financeiro. Permissões por tela validadas no servidor (RLS). */
const SB='https://ahvmbwxqckbhzclwjavg.supabase.co';
const KEY='sb_publishable_cv5226mn-CWTcOzi8ionSQ_ITruS0CR';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dt=v=>v?new Date(v).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const PARTICLES=new Set(['de','da','do','das','dos','e']);
const titleName=v=>String(v||'').trim().replace(/\s+/g,' ').split(' ').filter(Boolean).map((w,i)=>{
  if(/\d/.test(w))return w.toUpperCase();
  if(w===w.toUpperCase()&&w.length<=3&&i>0)return w;
  const low=w.toLocaleLowerCase('pt-BR');
  if(i>0&&PARTICLES.has(low))return low;
  return low.split('-').map(x=>x?x[0].toLocaleUpperCase('pt-BR')+x.slice(1):x).join('-');
}).join(' ');
const displayNick=v=>{const t=String(v||'').trim();if(!t)return '';
  return (/\d/.test(t)||(/[a-zà-ÿ]/.test(t)&&/[A-ZÀ-Ÿ]/.test(t.slice(1))))?t:titleName(t)};
const cap=v=>{const t=String(v||'').trim();return t?t[0].toLocaleUpperCase('pt-BR')+t.slice(1):t};
const STATUS_LABEL={ativo:'Ativo',lesionado:'Lesionado',suspenso:'Suspenso',inativo:'Inativo',afastado:'Afastado'};
const ROLE_LABEL={presidente:'Presidente',admin:'Admin',futebol:'Futebol',comissao:'Comissão',consulta:'Consulta'};
const MATCH_STATUS={agendado:'Agendado',convocacao_aberta:'Convocação aberta',convocacao_fechada:'Convocação fechada',em_jogo:'Em jogo',encerrado:'Encerrado',cancelado:'Cancelado'};
const COST_KIND={transporte:'Transporte',alimentacao:'Alimentação',exame:'Exame',material:'Material',outro:'Outro'};

/* ícones exclusivos por posição — SVG próprio, usados na quadra, banco, convocação e elenco */
const POS_META={
 'Goleiro':{cls:'pos-goleiro',label:'Goleiro',svg:'<path d="M7 21V11a2.2 2.2 0 0 1 4.4 0V6.5a2.2 2.2 0 0 1 4.4 0V11a2.2 2.2 0 0 1 4.4 0v4.2c0 3.4-2.6 5.8-6.2 5.8H12c-2.8 0-5-1.6-5-4z"/><circle cx="12" cy="15.6" r="2.3"/>'},
 'Goleiro-linha':{cls:'pos-goleiro',label:'Goleiro-linha',svg:'<path d="M5 20V12a2 2 0 0 1 4 0V7.5a2 2 0 0 1 4 0V12a2 2 0 0 1 4 0v3.6c0 2.8-2.2 4.4-5 4.4h-2c-2.4 0-5-.8-5-3z"/><path d="M16.5 13.5 20 10M20 13.8V10h-3.8"/>'},
 'Fixo':{cls:'pos-fixo',label:'Fixo',svg:'<path d="M4 20V6l8-2.4L20 6v14"/><path d="M4 11h16M4 15.5h16M9 8.2v2.8M15 8.2v2.8M12 11v4.5M8.5 15.5V20M15.5 15.5V20"/>'},
 'Ala':{cls:'pos-ala',label:'Ala',svg:'<path d="M20 4c-6 .6-11 4.4-13.4 10.2L4 20l5.8-2.6C15.6 15 19.4 10 20 4z"/><path d="M6.6 14.2C9 10.6 12.4 7.8 16.4 6.2M3 15.5h4M5.5 11h3.4"/>'},
 'Ala E':{cls:'pos-ala',label:'Ala esquerda',svg:'<path d="M20 4c-6 .6-11 4.4-13.4 10.2L4 20l5.8-2.6C15.6 15 19.4 10 20 4z"/><path d="M6.6 14.2C9 10.6 12.4 7.8 16.4 6.2M3 15.5h4M5.5 11h3.4"/>'},
 'Ala D':{cls:'pos-ala pos-ala-d',label:'Ala direita',svg:'<path d="M20 4c-6 .6-11 4.4-13.4 10.2L4 20l5.8-2.6C15.6 15 19.4 10 20 4z"/><path d="M6.6 14.2C9 10.6 12.4 7.8 16.4 6.2M3 15.5h4M5.5 11h3.4"/>'},
 'Pivô':{cls:'pos-pivo',label:'Pivô',svg:'<circle cx="12" cy="10" r="6.4"/><circle cx="12" cy="10" r="2.6"/><path d="M12 3.6V1.8M12 18.4V21M5.6 10H3.4M20.6 10h-2.2M8 20.6h8"/>'},
 'Universal':{cls:'pos-universal',label:'Universal',svg:'<path d="M12 3v18M3 12h18"/><path d="M8.6 6.2 12 3l3.4 3.2M8.6 17.8 12 21l3.4-3.2M6.2 8.6 3 12l3.2 3.4M17.8 8.6 21 12l-3.2 3.4"/><circle cx="12" cy="12" r="2.2"/>'},
 '':{cls:'pos-sem',label:'Sem posição',svg:'<circle cx="12" cy="12" r="8.6" stroke-dasharray="3.4 3"/><path d="M9.6 9.4a2.6 2.6 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 2"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>'}};
const posMeta=pos=>POS_META[pos]||POS_META[''];
const posIcon=(pos,extra='')=>{const m=posMeta(pos);
  return `<span class="posIcon ${m.cls} ${extra}" title="${esc(m.label)}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${m.svg}</svg></span>`};
const rolePos=role=>({'GOL':'Goleiro','G-LINHA':'Goleiro-linha','FIX':'Fixo','ALA':'Ala','ALA E':'Ala E','ALA D':'Ala D','PIV':'Pivô'}[role]||'');
const isInactive=p=>p&&p.status==='inativo';

const initials=n=>String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const SCREENS=[['resumo','Resumo','📊',null],['partida','Partida','⚽','tecnico_partida'],['quadra','Quadra','🏟','tecnico_quadra'],['scout','Scout','📋','tecnico_scout'],['analise','Análise IA','✨','tecnico_analise'],
 ['elenco','Elenco','👥','tecnico_elenco'],['comissao','Comissão','🧑‍🏫','tecnico_comissao'],
 ['acordos','Acordos','🤝','tecnico_acordos'],['custos','Custos','🧾','tecnico_custos'],
 ['admin','Presidente','👑','tecnico_admin']];
const STAFF_CATS={treinador:'Treinador',auxiliar_tecnico:'Auxiliar técnico',
 preparador_fisico:'Preparador físico',fisioterapeuta:'Fisioterapeuta',medico:'Médico',
 massagista:'Massagista',roupeiro:'Roupeiro',analista_desempenho:'Analista de desempenho',
 diretor_futebol:'Diretor de futebol',outro:'Outro'};
/* documentos típicos por categoria (todos opcionais) */
const STAFF_DOCS={
 treinador:{license:'Licença de treinador (CBFS/FGFS)',extra:'Curso de treinador'},
 auxiliar_tecnico:{license:'Licença/certificado de auxiliar',extra:'Curso de treinador'},
 preparador_fisico:{license:'CREF',extra:'Especialização em preparação física'},
 fisioterapeuta:{license:'CREFITO',extra:'Especialização em fisioterapia esportiva'},
 medico:{license:'CRM',extra:'Especialidade / medicina do esporte'},
 massagista:{license:'Certificado de massoterapia',extra:'Curso complementar'},
 roupeiro:{license:'Documento de identificação',extra:'Curso/treinamento'},
 analista_desempenho:{license:'Certificado de análise de desempenho',extra:'Software/ferramenta que usa'},
 diretor_futebol:{license:'Documento de identificação',extra:'Curso de gestão esportiva'},
 outro:{license:'Documento/registro profissional',extra:'Curso complementar'}};
const CHECKS=['Documentos dos atletas e comissão','Uniformes de jogo + alternativo','Uniforme dos goleiros',
 'Bolas de aquecimento e de jogo','Água / isotônico','Kit médico e gelo','Súmula / relação de convocados',
 'Coletes de aquecimento','Tênis reserva e material do roupeiro','Transporte confirmado','Arbitragem / mesário confirmados'];
const FORMATIONS={
 '3-1':[['GOL',8,50],['FIX',30,50],['ALA E',48,18],['ALA D',48,82],['PIV',76,50]],
 '1-2-1':[['GOL',8,50],['FIX',28,50],['ALA E',52,16],['ALA D',52,84],['PIV',80,50]],
 '2-2':[['GOL',8,50],['FIX',34,26],['ALA',34,74],['ALA',68,26],['PIV',68,74]],
 '4-0':[['GOL',8,50],['ALA E',42,14],['FIX',42,38],['ALA D',42,86],['PIV',42,62]],
 'goleiro-linha':[['G-LINHA',55,50],['FIX',38,20],['ALA E',62,12],['ALA D',62,88],['PIV',82,50]],
 'defesa':[['GOL',8,50],['FIX',26,38],['ALA E',26,62],['ALA D',40,22],['PIV',40,78]]};

/* ---------- sessão persistente ---------- */
let session=null,profile=null,perms={},data={seasons:[],squads:[],players:[],links:[],staff:[],
 matches:[],agreements:[],costs:[],summary:[]},v2=true;
function storeSession(s,keep){
  session=s;
  localStorage.removeItem('tecnico-session');sessionStorage.removeItem('tecnico-session');
  if(s)(keep?localStorage:sessionStorage).setItem('tecnico-session',JSON.stringify(s));
}
function readSession(){
  try{return JSON.parse(localStorage.getItem('tecnico-session')||sessionStorage.getItem('tecnico-session')||'null')}catch{return null}
}
async function api(path,opt={}){
  const r=await fetch(SB+path,{...opt,headers:{apikey:KEY,'Content-Type':'application/json',
    ...(session?{Authorization:'Bearer '+session.access_token}:{}),
    Prefer:'return=representation',...(opt.headers||{})}});
  const t=await r.text();let j;try{j=t?JSON.parse(t):null}catch{j=t}
  if(!r.ok){const e=new Error((j&&(j.message||j.msg||j.hint))||('HTTP '+r.status));e.status=r.status;throw e}
  return j;
}
async function refreshIfNeeded(){
  if(!session)return false;
  const exp=session.expires_at?session.expires_at*1000:0;
  if(exp&&exp-Date.now()>120000)return true;
  if(!session.refresh_token)return false;
  try{
    const keep=!!localStorage.getItem('tecnico-session');
    const s=await api('/auth/v1/token?grant_type=refresh_token',
      {method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});
    storeSession(s,keep);return true;
  }catch{return false}
}
setInterval(()=>{if(session)refreshIfNeeded()},5*60*1000);

function can(screen,edit){
  if(!profile)return false;
  if(['presidente','admin'].includes(profile.role))return true;
  if(profile.role==='futebol')return screen!=='tecnico_admin';
  const p=perms[screen];if(p&&(edit?p.can_edit:p.can_view))return true;
  if(['tecnico_quadra','tecnico_scout','tecnico_analise'].includes(screen)){
    const q=perms['tecnico_partida'];return !!(q&&(edit?q.can_edit:q.can_view));}
  return false;
}
const isPrivate=()=>profile&&['presidente','admin'].includes(profile.role);
function msg(t,err){const m=$('#msg');m.textContent=t||'';m.style.color=err?'var(--red)':'var(--ok)'}

async function boot(){
  session=readSession();if(!session)return;
  if(!(await refreshIfNeeded())){storeSession(null);return}
  const p=await api('/rest/v1/profiles?select=display_name,role,active&user_id=eq.'+session.user.id);
  if(!p.length||!p[0].active)throw new Error('Perfil sem acesso ativo. Peça liberação ao presidente.');
  profile=p[0];
  const rows=await api('/rest/v1/user_permissions?select=screen,can_view,can_edit&user_id=eq.'+session.user.id).catch(()=>[]);
  perms={};rows.forEach(r=>perms[r.screen]=r);
  $('#login').hidden=true;$('#app').hidden=false;$('#btnLogout').hidden=false;
  $('#who').textContent=titleName(profile.display_name)+' · '+(ROLE_LABEL[profile.role]||cap(profile.role));
  const sw=$('#sideWho');if(sw)sw.textContent=titleName(profile.display_name)+' · '+(ROLE_LABEL[profile.role]||cap(profile.role));
  $$('.onlyPrivate').forEach(e=>e.hidden=!isPrivate());
  buildNav();await load();
}
function buildNav(){
  const nav=$('#nav');nav.innerHTML='';
  SCREENS.forEach(([id,label,icon,screen])=>{
    if(screen&&!can(screen))return;
    if(id==='admin'&&profile.role!=='presidente')return;
    const b=document.createElement('button');
    b.innerHTML='<i>'+icon+'</i>'+esc(label);b.dataset.tab=id;
    if(id==='resumo')b.classList.add('on');
    b.onclick=()=>showTab(id);nav.appendChild(b);
  });
}
function showTab(id){
  $$('.tab').forEach(t=>t.hidden=true);
  const el=$('#tab-'+id);if(el)el.hidden=false;
  $$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===id));
  window.scrollTo({top:0});
  if(id==='admin')loadAdmin();
  if(id==='quadra'){syncMatchPickers();renderCourt()}
  if(id==='scout'){syncMatchPickers();renderScout()}
  if(id==='analise'){syncMatchPickers();renderAnalysisPlaceholder()}
}

/* ---------- carga ---------- */
async function load(){
  try{
    const [seasons,squads,players,links]=await Promise.all([
      api('/rest/v1/seasons?select=*&order=year.desc').catch(()=>[]),
      api('/rest/v1/squads?select=*&order=name').catch(()=>[]),
      api('/rest/v1/players?select=*&order=full_name').catch(()=>[]),
      api('/rest/v1/player_squads?select=*').catch(()=>[])]);
    if(isPrivate()){const privs=await api('/rest/v1/player_private?select=player_id,photo_path').catch(()=>[]);const pm=new Map(privs.map(x=>[x.player_id,x.photo_path]));players.forEach(x=>x.photo_path=pm.get(x.id)||null)}
    Object.assign(data,{seasons,squads,players,links,
      season:seasons.find(s=>s.active)||seasons[0]});
    $('#filterSquad').innerHTML='<option value="">Todas</option>'+
      squads.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
    $$('.squadSelect').forEach(e=>e.innerHTML=squads.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join(''));
    $$('.playerSelect').forEach(e=>e.innerHTML=players.filter(p=>!isInactive(p)).map(p=>`<option value="${p.id}">${esc(titleName(p.full_name))}${p.nickname?' ('+esc(displayNick(p.nickname))+')':''}</option>`).join(''));
    const ps=$('#playerSquads');if(ps){const checked=new Set([...ps.querySelectorAll('input:checked')].map(x=>x.value));
      ps.innerHTML=squads.map(s=>`<label class="check"><input type="checkbox" name="squad_ids" value="${s.id}" ${checked.has(s.id)?'checked':''}> ${esc(s.name)}</label>`).join('')||'<span class="mut">Sem equipes cadastradas.</span>'}
    renderPlayers();
    if(can('tecnico_comissao')||can('tecnico_partida'))
      data.staff=await api('/rest/v1/staff_members?select=*&order=full_name').catch(()=>{v2=false;return[]});
      if(isPrivate()&&data.staff.length){const sp=await api('/rest/v1/staff_private?select=staff_id,photo_path').catch(()=>[]);const sm=new Map(sp.map(x=>[x.staff_id,x.photo_path]));data.staff.forEach(x=>x.photo_path=sm.get(x.id)||null)}
    renderStaff();
    if(can('tecnico_partida')||can('tecnico_quadra')||can('tecnico_scout')||can('tecnico_analise'))
      data.matches=await api('/rest/v1/tech_matches?select=*&order=match_at.asc.nullslast').catch(()=>{v2=false;return[]});
    renderMatches();syncMatchPickers();renderHome();
    if(can('tecnico_acordos')){
      data.agreements=await api('/rest/v1/player_agreements?select=*,players(full_name)&order=created_at.desc').catch(()=>[]);
      data.installments=await api('/rest/v1/player_installments?select=*&order=due_date').catch(()=>[]);
      renderAgreements();
    }
    if(can('tecnico_custos')){
      data.costs=await api('/rest/v1/player_costs?select=*,players(full_name)&order=cost_date.desc').catch(()=>[]);
      renderCosts();
    }
    $('#summaryCard').hidden=!can('tecnico_resumo');
    if(can('tecnico_resumo')){
      data.summary=await api('/rest/v1/squad_cost_summary?select=*').catch(()=>[]);
      $('#summary').innerHTML=data.summary.length?data.summary.map(s=>
        `<div class="playerCard"><div class="avatar">🏆</div><div><h3>${esc(s.squad)} ${s.year}</h3>
         <span class="mut">${s.players} jogadores</span><div class="tags">
         <span class="tag">Acordos ${money(s.agreements_total)}</span>
         <span class="tag">Custos ${money(s.costs_total)}</span></div></div></div>`).join('')
        :'<div class="empty">Sem resumo ainda.</div>';
    }
    $('#banner').innerHTML=v2?'':'<div class="warnBox">⚠️ A migração v2 (partida/comissão) ainda não foi aplicada no Supabase — elenco funciona, mas partida e comissão só salvam depois de rodar o SQL v2.</div>';
  }catch(e){msg('Erro ao carregar: '+e.message,true)}
}
function squadNames(pid){return data.links.filter(l=>l.player_id===pid).map(l=>{
  const s=data.squads.find(x=>x.id===l.squad_id);return s?s.name+(l.shirt_number?' #'+l.shirt_number:''):''}).join(', ')}
function shirtNum(pid){const l=data.links.find(l=>l.player_id===pid&&l.shirt_number);return l?l.shirt_number:''}
const playerById=id=>data.players.find(p=>p.id===id);
const staffById=id=>data.staff.find(s=>s.id===id);
const isGk=p=>p&&(p.position==='Goleiro');


/* v8 Football Manager: nota, estrelas, condição e profundidade */
function fmAutoRating(p){const miss=playerPending(p).length;let r=62+(p.position?10:0)+(squadNames(p.id)?8:0)+(shirtNum(p.id)?5:0)+(p.dominant_foot?3:0)+(p.fgfs_id&&p.cbfs_id?4:0)-miss*4;
 if(p.status==='lesionado')r-=12; if(p.status==='suspenso')r-=8; if(p.status==='inativo')r-=20;
 try{if(typeof scout!=='undefined'&&scout.some(x=>x.player_id===p.id))r=Math.round((r+playerRating(p.id)*10)/2)}catch(e){}
 return Math.max(40,Math.min(99,r))}
function fmManualRating(p){const n=Number(p&&p.manual_rating);return Number.isInteger(n)&&n>=40&&n<=99?n:null}
function fmRating(p){return fmManualRating(p)??fmAutoRating(p)}
function fmStars(p){const n=Math.max(1,Math.min(5,Math.round((fmRating(p)-50)/10)));return '★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n)}
function fmCondition(p){return p.status==='ativo'?100:p.status==='lesionado'?35:p.status==='suspenso'?70:20}
function fmPanel(p){const r=fmRating(p),manual=fmManualRating(p),cls=r>=80?'elite':r>=72?'good':r>=64?'mid':'low';
 const attrs=[['Téc',p.position?72:55],['Fís',fmCondition(p)],['Men',p.status==='ativo'?78:55],['Cad',100-playerPending(p).length*25]];
 return `<div class="fmCard"><div class="fmOvr ${cls}" title="${manual?'Nota manual':'Nota automática'}"><b>${r}</b><span>${esc((p.position||'—').slice(0,3).toUpperCase())}</span><small>${manual?'MANUAL':'AUTO '+fmAutoRating(p)}</small></div>
 <div class="fmMeta"><div class="fmStars" aria-label="Avaliação">${fmStars(p)}</div>
 <div class="fmBars">${attrs.map(([l,v])=>`<div class="fmBar"><span>${l}</span><i><em style="width:${v}%"></em></i><b>${v}</b></div>`).join('')}</div>
 <div class="fmCond"><span>Condição</span><i><em style="width:${fmCondition(p)}%"></em></i><b>${fmCondition(p)}%</b></div></div></div>`}
function renderFmDepth(){const el=$('#fmDepth');if(!el)return;const act=data.players.filter(p=>!isInactive(p));
 if(!act.length){el.innerHTML='<div class="empty">Cadastre jogadores para ver profundidade, melhores por posição e relatório da comissão.</div>';return}
 const depth=POS_ORDER.map(pos=>{const ps=act.filter(p=>p.position===pos).sort((a,b)=>fmRating(b)-fmRating(a));
  const lvl=ps.length>=4?'Excelente':ps.length===3?'Muito bom':ps.length===2?'Bom':ps.length===1?'Atenção':'Crítico';
  return `<div class="fmDepthRow"><div>${posIcon(pos)}<b>${pos}</b><small>${ps.length} opção(ões)</small></div>
  <div class="fmDepthNames">${ps.slice(0,4).map(p=>`<span>${esc(displayNick(p.nickname)||titleName(p.full_name))} <b>${fmRating(p)}</b></span>`).join('')||'<span class="mut">Sem jogador</span>'}</div>
  <span class="badge ${ps.length>=2?'ok':ps.length===1?'warn':'red'}">${lvl}</span></div>`}).join('');
 const best=[...act].sort((a,b)=>fmRating(b)-fmRating(a)).slice(0,5);
 const weak=POS_ORDER.filter(pos=>act.filter(p=>p.position===pos).length<2);
 el.innerHTML=`<div class="fmReport"><div><h3>⭐ Melhores avaliados</h3>${best.map((p,i)=>`<div class="fmBest"><span>${i+1}. ${esc(displayNick(p.nickname)||titleName(p.full_name))}</span><b>${fmRating(p)}</b><small>${esc(p.position||'Sem posição')}</small></div>`).join('')}</div>
 <div><h3>🧭 Opinião da comissão</h3><p>${weak.length?'Reforçar / completar: <b>'+weak.join(', ')+'</b> (menos de 2 opções ativas).':'Profundidade mínima atendida em todas as posições.'}</p>
 <p class="mut">Nota manual definida no elenco substitui a automática; apagar o campo volta ao cálculo por cadastro, posição, equipe, número, condição e scout.</p>
 <div class="btnRow wrap"><button class="small" data-goto-tab="elenco">Ver elenco</button><button class="small ghost" data-goto-tab="scout">Abrir scout</button><button class="small ghost" data-goto-tab="quadra">Montar quinteto</button></div></div></div>
 <h3>Profundidade por posição</h3>${depth}`}

function renderHome(){
  const activePlayers=data.players.filter(p=>!isInactive(p));
  const gks=activePlayers.filter(isGk).length;
  $('#heroTitle').textContent=activePlayers.length?activePlayers.length+' atletas ativos no elenco':'Campo Bom Futsal';
  $('#heroSub').textContent=(data.season?'Temporada '+data.season.year+' · ':'')+'Adulto + Sub-20 · base forte, futuro garantido';
  const k=[['Jogadores ativos',activePlayers.length],['Goleiros',gks],['Comissão ativa',data.staff.filter(s=>s.status!=='inativo').length],['Partidas',data.matches.length]];
  if(can('tecnico_acordos'))k.push(['Acordos ativos',data.agreements.filter(a=>a.status==='ativo').length]);
  $('#kpis').innerHTML=k.map(([l,v])=>`<div class="card kpi"><span>${l}</span><b>${v}</b></div>`).join('');
  const next=data.matches.filter(m=>m.status!=='encerrado'&&m.status!=='cancelado')
    .sort((a,b)=>String(a.match_at||'9999').localeCompare(String(b.match_at||'9999')))[0];
  $('#nextMatch').innerHTML=next?`<div class="listItem on"><div><b>Campo Bom × ${esc(titleName(next.opponent))}</b>
    <div class="mut">${dt(next.match_at)} · ${esc(next.venue||'local a definir')} · ${esc(next.competition||'')}</div></div>
    <button class="small" data-action="open-match" data-id="${next.id}" data-goto="partida">Abrir</button></div>`
    :'<div class="empty">Nenhuma partida cadastrada. Crie na tela Partida.</div>';
  const alerts=[];
  const today=new Date();today.setHours(0,0,0,0);
  data.staff.forEach(s=>{if(s.license_expires_on){
    const d=Math.round((new Date(s.license_expires_on+'T12:00')-today)/86400000);
    if(d<0)alerts.push('🔴 Documento vencido: '+esc(titleName(s.full_name))+' ('+esc(s.license_type||'documento')+')');
    else if(d<=45)alerts.push('🟡 Documento vence em '+d+' dias: '+esc(titleName(s.full_name)));
  }});
  const hurt=data.players.filter(p=>p.status==='lesionado');
  if(hurt.length)alerts.push('🩺 Lesionados: '+hurt.map(p=>esc(displayNick(p.nickname)||titleName(p.full_name))).join(', '));
  if(gks<2&&activePlayers.length)alerts.push('🧤 Elenco com menos de 2 goleiros cadastrados.');
  $('#alerts').innerHTML=alerts.length?alerts.map(a=>'<div class="listItem">'+a+'</div>').join('')
    :'<p class="mut">Nenhum aviso no momento.</p>';
  renderFmDepth();
}

/* ---------- elenco ---------- */
let elencoFilter='todos';
const POS_ORDER=['Goleiro','Fixo','Ala','Pivô','Universal'];
function playerPending(p){
  const miss=[];
  if(!p.position)miss.push('posição');
  if(!data.links.some(l=>l.player_id===p.id))miss.push('equipe');
  if(!shirtNum(p.id))miss.push('número');
  return miss;
}
function renderPlayers(){
  const q=($('#search').value||'').toLocaleLowerCase('pt-BR'),sq=$('#filterSquad').value;
  const posF=($('#filterPosition')||{}).value||'',stF=($('#filterStatus')||{}).value||'';
  const sort=($('#sortPlayers')||{}).value||'posicao';
  const complete=data.players.filter(p=>!playerPending(p).length).length;
  const pct=data.players.length?Math.round(complete/data.players.length*100):0;
  const prog=$('#elencoProgress');
  if(prog)prog.innerHTML=data.players.length?
    `<p class="mut" style="margin:4px 0 0">Cadastro completo (posição, equipe e número): <b>${complete} de ${data.players.length}</b> · ${pct}%</p>
     <div class="progressWrap"><div class="progressBar" style="width:${pct}%"></div></div>`:'';
  let list=data.players.filter(p=>{
    const miss=playerPending(p);
    return (!sq||data.links.some(l=>l.player_id===p.id&&l.squad_id===sq))&&
    (!posF||(posF==='__sem'?!p.position:p.position===posF))&&
    (stF==='__ativos'?!isInactive(p):!stF||p.status===stF)&&
    (elencoFilter!=='pendencias'||miss.length)&&
    (elencoFilter!=='completos'||!miss.length)&&
    (elencoFilter!=='semequipe'||!data.links.some(l=>l.player_id===p.id))&&
    (!q||(p.full_name+' '+(p.nickname||'')+' '+(p.position||'')).toLocaleLowerCase('pt-BR').includes(q))});
  const byName=(a,b)=>titleName(a.full_name).localeCompare(titleName(b.full_name),'pt-BR');
  if(sort==='nome')list.sort(byName);
  else if(sort==='numero')list.sort((a,b)=>(shirtNum(a.id)||999)-(shirtNum(b.id)||999)||byName(a,b));
  else if(sort==='nota')list.sort((a,b)=>fmRating(b)-fmRating(a)||byName(a,b));
  else if(sort==='pendencias')list.sort((a,b)=>playerPending(b).length-playerPending(a).length||byName(a,b));
  else list.sort((a,b)=>((POS_ORDER.indexOf(a.position)+1||99)-(POS_ORDER.indexOf(b.position)+1||99))||byName(a,b));
  const cnt=$('#elencoCount');
  const inactiveCount=data.players.filter(isInactive).length;
  if(cnt)cnt.textContent='Mostrando '+list.length+' de '+data.players.length+' jogador(es).'+
    (stF==='__ativos'&&inactiveCount?' '+inactiveCount+' inativo(s) oculto(s) — use o filtro Status para ver.':'');
  const canEdit=can('tecnico_elenco',true);
  const card=p=>{
    const miss=playerPending(p);
    const mySquads=new Set(data.links.filter(l=>l.player_id===p.id).map(l=>l.squad_id));
    return `<div class="playerCard">
    <div class="avatar">${p.photo_path?'<img src="'+esc(p.photo_path)+'" alt="">':esc(initials(p.full_name))}${shirtNum(p.id)?'<span class="num">#'+shirtNum(p.id)+'</span>':''}</div>
    <div class="main"><h3>${esc(titleName(p.full_name))}${p.nickname?' <span class="mut">“'+esc(displayNick(p.nickname))+'”</span>':''}</h3>
    <span class="badge ${p.status==='ativo'?'ok':p.status==='lesionado'?'red':'warn'}">${esc(STATUS_LABEL[p.status]||cap(p.status))}</span>
    <div class="tags"><span class="tag posTag ${p.position?'':'pendingTag'}">${posIcon(p.position||'','mini')}${esc(p.position||'Sem posição')}</span>
    <span class="tag ${squadNames(p.id)?'':'pendingTag'}">${esc(squadNames(p.id)||'Sem equipe')}</span>
    ${p.dominant_foot?'<span class="tag">Pé '+esc(p.dominant_foot)+'</span>':''}
    ${p.fgfs_id?'<span class="tag">FGFS '+esc(p.fgfs_id)+'</span>':''}
    ${p.cbfs_id?'<span class="tag">CBFS '+esc(p.cbfs_id)+'</span>':''}
    ${miss.length?'<span class="tag pendingTag">Falta: '+esc(miss.join(', '))+'</span>':'<span class="tag">Cadastro completo ✓</span>'}</div>${fmPanel(p)}
    ${canEdit?`<div class="quickEdit"><span class="qLabel">Edição rápida — salva ao alterar</span>
      <select data-action="quick-position" data-id="${p.id}" aria-label="Posição de ${esc(titleName(p.full_name))}">
        <option value="">Posição…</option>
        ${POS_ORDER.map(x=>`<option ${x===p.position?'selected':''}>${x}</option>`).join('')}
      </select>
      <input type="number" min="1" max="99" placeholder="Nº" value="${shirtNum(p.id)||''}"
        data-action="quick-number" data-id="${p.id}" aria-label="Número da camisa">
      ${data.squads.map(sq2=>`<button type="button" class="squadToggle ${mySquads.has(sq2.id)?'on':''}"
        data-action="quick-squad" data-id="${p.id}" data-squad="${sq2.id}"
        title="${mySquads.has(sq2.id)?'Remover de':'Adicionar a'} ${esc(sq2.name)}">${mySquads.has(sq2.id)?'✓ ':''}${esc(sq2.name)}</button>`).join('')}
      <label class="quickRating">Nota manual
        <input type="number" min="40" max="99" step="1" inputmode="numeric" placeholder="Auto ${fmAutoRating(p)}"
          value="${fmManualRating(p)??''}" data-action="quick-manual-rating" data-id="${p.id}"
          aria-label="Nota manual de ${esc(titleName(p.full_name))}, de 40 a 99; vazio usa nota automática">
      </label>
      ${fmManualRating(p)?`<button type="button" class="small ghost" data-action="clear-manual-rating" data-id="${p.id}">Usar automática</button>`:''}
      <select data-action="player-status" data-id="${p.id}" aria-label="Status">
      ${['ativo','lesionado','suspenso','inativo'].map(x=>`<option value="${x}" ${x===p.status?'selected':''}>${STATUS_LABEL[x]}</option>`).join('')}
      </select>
      <button class="small ghost" data-action="edit-player" data-id="${p.id}">✎ Cadastro completo</button>
      ${isPrivate()&&can('tecnico_comissao',true)?`<button class="small ghost" data-action="player-to-staff" data-id="${p.id}">⇄ Mover p/ comissão</button>`:''}
      <button class="small danger" data-action="delete-player" data-id="${p.id}">🗑 Excluir</button>
    </div>`:''}
    </div></div>`};
  if(!list.length){$('#players').innerHTML='<div class="empty">Nenhum jogador com esses filtros.</div>';return}
  if(sort==='posicao'){
    $('#players').innerHTML=[...POS_ORDER,''].map(pos=>{
      const g=list.filter(p=>(p.position||'')===pos);if(!g.length)return'';
      return `<h3 class="groupTitle">${posIcon(pos)} ${pos||'Sem posição'} <span class="badge">${g.length}</span></h3>
        <div class="cards">${g.map(card).join('')}</div>`}).join('');
  }else{
    $('#players').innerHTML='<div class="cards">'+list.map(card).join('')+'</div>';
  }
}
async function quickPatchPlayer(id,patch,okText){
  try{await api('/rest/v1/players?id=eq.'+id,{method:'PATCH',body:JSON.stringify(patch)});
    Object.assign(playerById(id),patch);renderPlayers();renderHome();if(cur)renderCallup();
    msg(okText)}catch(e){msg(e.message,true);renderPlayers()}
}
window.quickSetManualRating=(id,value)=>{
  const raw=String(value??'').trim();
  if(!raw)return quickPatchPlayer(id,{manual_rating:null},'Nota manual removida; voltou para a automática.');
  const n=Number(raw);
  if(!Number.isInteger(n)||n<40||n>99){msg('Nota manual deve ser um número inteiro de 40 a 99. Apague o campo para usar a automática.',true);renderPlayers();return}
  return quickPatchPlayer(id,{manual_rating:n},'Nota manual '+n+' salva.');
};
window.quickSetPosition=(id,position)=>quickPatchPlayer(id,{position:position||null},
  position?'Posição atualizada: '+position+'.':'Posição removida.');
window.quickSetNumber=async(id,value)=>{
  const num=value?+value:null;
  const links=data.links.filter(l=>l.player_id===id&&(!data.season||l.season_id===data.season.id));
  if(!links.length)return msg('Selecione a equipe (Adulto/Sub-20) antes de definir o número.',true),renderPlayers();
  try{
    for(const l of links){
      await api('/rest/v1/player_squads?player_id=eq.'+id+'&squad_id=eq.'+l.squad_id+'&season_id=eq.'+l.season_id,
        {method:'PATCH',body:JSON.stringify({shirt_number:num})});
      l.shirt_number=num;
    }
    renderPlayers();if(cur)renderCallup();msg(num?'Número #'+num+' salvo.':'Número removido.');
  }catch(e){msg(e.message,true);renderPlayers()}
};
window.quickToggleSquad=async(id,squadId)=>{
  if(!data.season)return msg('Sem temporada ativa cadastrada.',true);
  const link=data.links.find(l=>l.player_id===id&&l.squad_id===squadId&&l.season_id===data.season.id);
  const sq=data.squads.find(x=>x.id===squadId);
  try{
    if(link){
      await api('/rest/v1/player_squads?player_id=eq.'+id+'&squad_id=eq.'+squadId+'&season_id=eq.'+data.season.id,{method:'DELETE'});
      data.links=data.links.filter(l=>l!==link);
      msg('Removido de '+(sq?sq.name:'equipe')+'.');
    }else{
      const[row]=await api('/rest/v1/player_squads',{method:'POST',body:JSON.stringify({
        player_id:id,squad_id:squadId,season_id:data.season.id,
        shirt_number:shirtNum(id)||null,status:'ativo'})});
      data.links.push(row);
      msg('Adicionado a '+(sq?sq.name:'equipe')+'.');
    }
    renderPlayers();if(cur)renderCallup();
  }catch(e){msg(e.message,true)}
};
window.setPlayerStatus=async(id,status)=>{
  try{await api('/rest/v1/players?id=eq.'+id,{method:'PATCH',body:JSON.stringify({status})});
    const p=playerById(id);if(p)p.status=status;renderPlayers();renderHome();msg('Status atualizado.')}
  catch(e){msg(e.message,true)}
};

window.editPlayer=async id=>{
  const p=playerById(id);if(!p)return;
  showTab('elenco');
  const f=$('#formPlayer');f.reset();$('#playerFormWrap').open=true;
  $('#playerFormTitle').textContent='✎ Editar jogador — '+titleName(p.full_name);
  $('#btnSavePlayer').textContent='Salvar alterações';$('#btnCancelPlayer').hidden=false;
  ['id','full_name','nickname','position','dominant_foot','fgfs_id','cbfs_id','status','manual_rating'].forEach(k=>{
    if(f.elements[k])f.elements[k].value=p[k]??''});
  const links=data.links.filter(l=>l.player_id===id&&(!data.season||l.season_id===data.season.id));
  $$('#playerSquads input').forEach(x=>x.checked=links.some(l=>l.squad_id===x.value));
  const num=links.find(l=>l.shirt_number);f.elements.shirt_number.value=num?num.shirt_number:'';
  if(isPrivate()){
    try{const[priv]=await api('/rest/v1/player_private?select=*&player_id=eq.'+id);
      if(priv)['birth_date','cpf','rg','parent_names','whatsapp','pix_key','photo_path'].forEach(k=>{
        if(f.elements[k])f.elements[k].value=priv[k]??''});
      f.elements.image_authorization.checked=!!(priv&&priv.image_authorization);
    }catch(e){msg('Não consegui carregar os dados privados: '+e.message,true)}
  }
  f.scrollIntoView({behavior:'smooth'});
  const first=f.elements.position;if(first&&!p.position)first.focus();
};
function resetPlayerForm(){
  const f=$('#formPlayer');f.reset();f.elements.id.value='';
  $$('#playerSquads input').forEach(x=>x.checked=false);
  $('#playerFormTitle').textContent='+ Novo jogador';
  $('#btnSavePlayer').textContent='Salvar jogador';$('#btnCancelPlayer').hidden=true;
}

/* ---------- comissão ---------- */
function docTag(s){
  if(!s.license_type&&!s.license_number)return '';
  let cls='tag',extra='';
  if(s.license_expires_on){
    const d=Math.round((new Date(s.license_expires_on+'T12:00')-Date.now())/86400000);
    if(d<0){cls+=' exp';extra=' · vencido'}else if(d<=45){cls+=' soon';extra=' · vence em '+d+'d'}
  }
  return `<span class="${cls}">${esc(s.license_type||'Documento')}${s.license_number?' '+esc(s.license_number):''}${extra}</span>`;
}
function renderStaff(){
  const el=$('#staffList');if(!el)return;
  const stF=(($('#staffStatusFilter')||{}).value)||'__ativos';
  const list=data.staff.filter(s=>stF==='__ativos'?s.status!=='inativo':!stF||s.status===stF);
  const cnt=$('#staffCount');
  if(cnt)cnt.textContent=data.staff.length?'Mostrando '+list.length+' de '+data.staff.length+' integrante(s).'+
    (stF==='__ativos'&&data.staff.some(s=>s.status==='inativo')?' Inativos ocultos — use o filtro Status para ver.':''):'';
  el.innerHTML=list.length?list.map(s=>`<div class="playerCard">
    <div class="avatar">${s.photo_path?'<img src="'+esc(s.photo_path)+'" alt="">':esc(initials(s.full_name))}</div>
    <div><h3>${esc(titleName(s.full_name))}${s.nickname?' <span class="mut">“'+esc(s.nickname)+'”</span>':''}</h3>
    <span class="badge ${s.status==='ativo'?'ok':'warn'}">${esc(STAFF_CATS[s.category]||s.category)}</span>
    <div class="tags">${docTag(s)}
    ${s.federation_id?'<span class="tag">Federação '+esc(s.federation_id)+'</span>':''}
    ${s.course_name?'<span class="tag">'+esc(s.course_name)+'</span>':''}
    ${s.whatsapp?'<span class="tag">'+esc(s.whatsapp)+'</span>':''}</div>
    ${can('tecnico_comissao',true)?`<div class="btnRow mt8">
      <button class="small ghost" data-action="edit-staff" data-id="${s.id}">Editar</button>
      ${isPrivate()&&can('tecnico_elenco',true)?`<button class="small ghost" data-action="staff-to-player" data-id="${s.id}">⇄ Mover p/ elenco</button>`:''}
      <button class="small danger" data-action="delete-staff" data-id="${s.id}">🗑 Excluir</button></div>`:''}
    </div></div>`).join('')
    :(data.staff.length?'<div class="empty">Nenhum integrante com esse filtro de status.</div>'
      :'<div class="empty">Nenhum integrante cadastrado. Cadastre treinador, auxiliar, preparador, fisioterapeuta, médico, massagista e roupeiro.</div>');
}

async function confirmDelete(kind,name){
  if(!confirm('Excluir definitivamente '+kind+' "'+name+'"?\n\nEsta ação não pode ser desfeita. Para apenas afastar, cancele e use o status Inativo.'))return false;
  const typed=prompt('Para confirmar, digite EXCLUIR:');
  return typed==='EXCLUIR';
}
window.deletePlayer=async id=>{
  const p=playerById(id);if(!p||!can('tecnico_elenco',true))return;
  if(!await confirmDelete('o jogador',titleName(p.full_name)))return;
  try{await api('/rest/v1/players?id=eq.'+id,{method:'DELETE'});
    msg('Jogador excluído.');await load();if(cur)renderCallup();
  }catch(e){msg('Não foi possível excluir (pode haver acordos, custos ou partidas vinculados). Use Inativo para preservar o histórico. Detalhe: '+e.message,true)}
};
window.deleteStaff=async id=>{
  const s=staffById(id);if(!s||!can('tecnico_comissao',true))return;
  if(!await confirmDelete('o integrante da comissão',titleName(s.full_name)))return;
  try{await api('/rest/v1/staff_members?id=eq.'+id,{method:'DELETE'});
    msg('Integrante da comissão excluído.');await load();
  }catch(e){msg('Não foi possível excluir. Detalhe: '+e.message,true)}
};
window.playerToStaff=async id=>{
  const p=playerById(id);if(!p||!isPrivate()||!can('tecnico_elenco',true)||!can('tecnico_comissao',true))return;
  const cats=Object.entries(STAFF_CATS);
  const choice=prompt('Mover '+titleName(p.full_name)+' para a comissão técnica.\nDigite o número da categoria:\n'+cats.map((x,i)=>(i+1)+' - '+x[1]).join('\n'),'10');
  if(choice===null)return;
  const cat=cats[+choice-1];if(!cat)return msg('Categoria inválida. Nada foi alterado.',true);
  if(!confirm('Confirmar conversão de jogador para '+cat[1]+'?\n\nNome, apelido, nascimento, CPF, RG, WhatsApp, Pix e foto serão copiados. Posição, equipes, convocações e histórico de jogador serão removidos ao excluir o cadastro original. Acordos/custos vinculados podem bloquear a exclusão.'))return;
  let staff=null;
  try{
    const[priv]=await api('/rest/v1/player_private?select=*&player_id=eq.'+id).catch(()=>[null]);
    [staff]=await api('/rest/v1/staff_members',{method:'POST',body:JSON.stringify({
      full_name:p.full_name,nickname:p.nickname,category:cat[0],
      status:p.status==='inativo'?'inativo':'ativo',whatsapp:priv?.whatsapp||null,
      birth_date:priv?.birth_date||null,federation_id:p.fgfs_id||p.cbfs_id||null,
      notes:'Convertido do elenco em '+new Date().toLocaleDateString('pt-BR')+'.'})});
    const sp={staff_id:staff.id,cpf:priv?.cpf||null,rg:priv?.rg||null,pix_key:priv?.pix_key||null,photo_path:priv?.photo_path||p.photo_path||null};
    try{await api('/rest/v1/staff_private?on_conflict=staff_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(sp)})}
    catch(e){delete sp.photo_path;await api('/rest/v1/staff_private?on_conflict=staff_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(sp)})}
    await api('/rest/v1/players?id=eq.'+id,{method:'DELETE'});
    msg(titleName(p.full_name)+' agora está na comissão técnica ('+cat[1]+').');await load();showTab('comissao');
  }catch(e){
    if(staff){try{await api('/rest/v1/staff_members?id=eq.'+staff.id,{method:'DELETE'})}catch{}}
    msg('Conversão não concluída; cadastro original preservado. Detalhe: '+e.message,true);await load();
  }
};
window.staffToPlayer=async id=>{
  const s=staffById(id);if(!s||!isPrivate()||!can('tecnico_elenco',true)||!can('tecnico_comissao',true))return;
  const choice=prompt('Mover '+titleName(s.full_name)+' para o elenco.\nDigite o número da posição (ou deixe em branco):\n'+POS_ORDER.map((x,i)=>(i+1)+' - '+x).join('\n'),'');
  if(choice===null)return;
  const position=choice.trim()?POS_ORDER[+choice-1]:null;
  if(choice.trim()&&!position)return msg('Posição inválida. Nada foi alterado.',true);
  if(!confirm('Confirmar conversão da comissão para jogador'+(position?' ('+position+')':'')+'?\n\nNome, apelido, nascimento, CPF, RG, WhatsApp, Pix e foto serão copiados. Categoria/documentos da comissão serão removidos ao excluir o cadastro original. Depois defina equipe e número no elenco.'))return;
  let player=null;
  try{
    const[priv]=await api('/rest/v1/staff_private?select=*&staff_id=eq.'+id).catch(()=>[null]);
    [player]=await api('/rest/v1/players',{method:'POST',body:JSON.stringify({
      full_name:s.full_name,nickname:s.nickname,position:position||null,
      fgfs_id:s.federation_id||null,status:s.status==='inativo'?'inativo':'ativo'})});
    await api('/rest/v1/player_private?on_conflict=player_id',{method:'POST',
      headers:{Prefer:'resolution=merge-duplicates,return=representation'},
      body:JSON.stringify({player_id:player.id,birth_date:s.birth_date,cpf:priv?.cpf||null,rg:priv?.rg||null,
        whatsapp:s.whatsapp,pix_key:priv?.pix_key||null,photo_path:priv?.photo_path||s.photo_path||null})});
    await api('/rest/v1/staff_members?id=eq.'+id,{method:'DELETE'});
    msg(titleName(s.full_name)+' agora está no elenco. Defina equipe e número.');await load();showTab('elenco');
  }catch(e){
    if(player){try{await api('/rest/v1/players?id=eq.'+player.id,{method:'DELETE'})}catch{}}
    msg('Conversão não concluída; cadastro original preservado. Detalhe: '+e.message,true);await load();
  }
};
function staffDocFields(cat){
  const d=STAFF_DOCS[cat]||STAFF_DOCS.outro;
  $('#staffDocFields').innerHTML=`
   <div class="row"><div><label>${esc(d.license)} — tipo<input name="license_type" placeholder="${esc(d.license)}"></label></div>
   <div><label>Número do registro<input name="license_number"></label></div></div>
   <div class="row"><div><label>Órgão emissor<input name="license_body" placeholder="FGFS, CBFS, conselho..."></label></div>
   <div><label>Validade<input name="license_expires_on" type="date"></label></div>
   <div><label>ID na federação (FGFS/CBFS)<input name="federation_id"></label></div></div>
   <div class="row"><div><label>${esc(d.extra)}<input name="course_name"></label></div>
   <div><label>Carga horária<input name="course_hours" type="number" min="0"></label></div>
   <div><label>Conclusão<input name="course_completed_on" type="date"></label></div></div>`;
}
window.editStaff=id=>{
  const s=staffById(id);if(!s)return;
  const f=$('#formStaff');$('#staffFormWrap').open=true;
  $('#staffCategory').value=s.category;staffDocFields(s.category);
  Object.keys(s).forEach(k=>{if(f.elements[k])f.elements[k].value=s[k]??''});
  f.scrollIntoView({behavior:'smooth'});
};

/* ---------- acordos / custos ---------- */
function renderAgreements(){
  $('#agreements').innerHTML=data.agreements.length?data.agreements.map(a=>{
    const ins=(data.installments||[]).filter(i=>i.agreement_id===a.id);
    const open=ins.filter(i=>i.status==='aberto').sort((x,y)=>x.due_date.localeCompare(y.due_date))[0];
    return `<div class="playerCard"><div class="avatar">🤝</div><div>
     <b>${esc(titleName(a.players?.full_name||''))}</b> · ${money(+a.monthly_amount+ +a.allowance_amount)}/mês
     <div class="mut">${a.starts_on} a ${a.ends_on} · vence dia ${a.due_day} ·
     ${ins.filter(i=>i.status==='pago').length}/${ins.length} pagas
     ${open?'<br>Próxima: '+open.due_date+' · '+money(open.amount):''}</div></div></div>`}).join('')
    :'<div class="empty">Nenhum acordo.</div>';
}
function renderCosts(){
  $('#costs').innerHTML=data.costs.length?data.costs.map(c=>`<div class="playerCard">
    <div class="avatar">🧾</div><div><b>${esc(titleName(c.players?.full_name||''))}</b> · ${esc(COST_KIND[c.kind]||cap(c.kind))} · ${money(c.amount)}
    <div class="mut">${esc(c.description)} · ${c.cost_date} · ${c.entry_id?'pago':'a pagar'}</div></div></div>`).join('')
    :'<div class="empty">Nenhum custo.</div>';
}

/* ---------- partida ---------- */
let cur=null,callups=[],matchStaff=[],lineups=[],plays=[],events=[];
let court={slots:[],opp:false,ball:false,tool:'move',armed:null,zoom:1,vertical:false,
  strokes:[],current:null,frames:[],playing:false,objects:[]};
let live={period:1,seconds:1200,running:false,timer:null,minutes:{},onSince:{}};

function renderMatches(){
  const canDelete=can('tecnico_partida',true);
  $('#matches').innerHTML=data.matches.length?data.matches.map(m=>
    `<div class="listItem ${cur&&cur.id===m.id?'on':''}">
     <button type="button" class="matchOpen" data-action="open-match" data-id="${m.id}"
       aria-label="Abrir jogo Campo Bom contra ${esc(titleName(m.opponent))}">
      <span><b>Campo Bom × ${esc(titleName(m.opponent))}</b><br><span class="mut">${dt(m.match_at)} ·
      ${esc(m.venue||'local a definir')} · ${esc(m.competition||'')}</span></span>
      <span class="badge">${esc(MATCH_STATUS[m.status]||cap(String(m.status||'').replaceAll('_',' ')))}</span>
     </button>
     ${canDelete?`<button type="button" class="danger deleteMatchBtn" data-action="delete-match" data-id="${m.id}"
       aria-label="Excluir jogo Campo Bom contra ${esc(titleName(m.opponent))} e todo o registro">🗑 Excluir jogo e todo o registro</button>`:''}
    </div>`).join('')
    :'<div class="empty">Nenhuma partida. Crie a primeira em “+ Nova partida”.</div>';
}
window.deleteMatch=async id=>{
  const m=data.matches.find(x=>x.id===id);
  if(!m)return;
  if(!can('tecnico_partida',true))return msg('Sem permissão para excluir jogos. É preciso edição liberada na tela Partida.',true);
  const label='Campo Bom × '+titleName(m.opponent)+' ('+dt(m.match_at)+')';
  if(!confirm('Excluir definitivamente o jogo "'+label+'" e TODO o registro dele?\n\nSerão apagados também, em cascata: convocação, comissão da partida, quintetos/escalações, jogadas vinculadas, eventos, scout, análise, checklist, placar e plano de jogo. Jogadores e comissão cadastrados NÃO serão excluídos.\n\nEsta ação não pode ser desfeita.'))return;
  const typed=prompt('Confirmação dupla: digite EXCLUIR para apagar o jogo e todo o registro:');
  if(String(typed||'').trim().toUpperCase()!=='EXCLUIR')return msg('Exclusão cancelada. Nada foi apagado.');
  try{
    const deleted=await api('/rest/v1/tech_matches?id=eq.'+encodeURIComponent(id),{method:'DELETE'});
    if(!Array.isArray(deleted)||!deleted.length)
      throw new Error('o servidor não confirmou a exclusão (sem permissão ou jogo já removido)');
    try{localStorage.removeItem('tecnico-scout-'+id);localStorage.removeItem('tecnico-analise-'+id)}catch{}
    const wasCurrent=cur&&cur.id===id;
    data.matches=data.matches.filter(x=>x.id!==id);
    if(wasCurrent){
      cur=null;callups=[];matchStaff=[];lineups=[];plays=[];events=[];
      scout=[];scoutPlayer=null;lastAnalysis=null;
      if(live.timer)clearInterval(live.timer);
      live={period:1,seconds:1200,running:false,timer:null,minutes:{},onSince:{}};
      court.slots=[];court.strokes=[];court.frames=[];court.objects=[];court.armed=null;
      $('#matchWork').hidden=true;
      const qw=$('#quadraWork');if(qw)qw.hidden=true;
      const sw=$('#scoutWork');if(sw)sw.hidden=true;
      renderAnalysisPlaceholder();
    }
    const f=$('#formMatch');
    if(f&&f.elements.id&&f.elements.id.value===id){f.reset();f.elements.id.value=''}
    renderMatches();syncMatchPickers();renderHome();
    msg('Jogo "'+label+'" e todo o registro foram excluídos.');
  }catch(e){msg('Não foi possível excluir o jogo. Nada foi apagado pelo app. Detalhe: '+e.message,true)}
};
window.openMatch=async id=>{
  cur=data.matches.find(m=>m.id===id);if(!cur)return;
  $('#matchWork').hidden=false;renderMatches();
  const sq=data.squads.find(s=>s.id===cur.squad_id);
  $('#matchHead').innerHTML=`<div class="cardHead"><div>
    <h2>Campo Bom × ${esc(titleName(cur.opponent))}</h2>
    <div class="mut">${dt(cur.match_at)} · ${esc(cur.venue||'')} ${esc(cur.city||'')} ·
    ${esc(cur.competition||'')} ${esc(cur.round_label||'')} · ${esc(sq?sq.name:'')} ·
    concentração ${dt(cur.concentration_at)}</div>
    ${cur.game_plan?'<p><b>Plano:</b> '+esc(cur.game_plan)+'</p>':''}
    ${cur.opponent_notes?'<p class="mut"><b>Adversário:</b> '+esc(cur.opponent_notes)+'</p>':''}
    </div><div class="btnRow"><button class="small ghost" data-action="edit-match">Editar</button>
    ${can('tecnico_partida',true)?`<button class="danger deleteMatchBtn" data-action="delete-match" data-id="${cur.id}">🗑 Excluir jogo e todo o registro</button>`:''}
    </div></div>`;
  $('#formation').value=FORMATIONS[cur.formation]?cur.formation:'3-1';
  try{
    [callups,matchStaff,lineups,plays,events]=await Promise.all([
      api('/rest/v1/match_callups?select=*&match_id=eq.'+id),
      api('/rest/v1/match_staff?select=*&match_id=eq.'+id),
      api('/rest/v1/match_lineups?select=*&match_id=eq.'+id+'&order=created_at'),
      api('/rest/v1/playbooks?select=*&or=(match_id.eq.'+id+',match_id.is.null)&order=created_at.desc'),
      api('/rest/v1/match_events?select=*&match_id=eq.'+id+'&order=created_at')]);
  }catch(e){callups=[];matchStaff=[];lineups=[];plays=[];events=[];msg('Migração v2 pendente: '+e.message,true)}
  const start=lineups.find(l=>l.is_starting)||lineups[0];
  court.slots=start&&Array.isArray(start.slots)?start.slots:[];
  court.strokes=[];court.frames=[];court.armed=null;court.objects=[];
  $('#savedLineups').innerHTML='<option value="">Quintetos salvos…</option>'+
    lineups.map(l=>`<option value="${l.id}">${esc(l.name)} (${esc(l.formation)})</option>`).join('');
  $('#savedPlays').innerHTML='<option value="">Jogadas salvas…</option>'+
    plays.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
  live.minutes={};live.onSince={};
  renderCallup();renderCourt();renderEvents();renderChecklist();updateFramesInfo();await loadScout();renderScout();syncMatchPickers();
  $('#scoreFor').textContent=cur.score_for||0;$('#scoreAgainst').textContent=cur.score_against||0;
  $('#quadraWork').hidden=false;$('#scoutWork').hidden=false;
};
window.editMatch=()=>{
  if(!cur)return;const f=$('#formMatch');$('#formMatchWrap').open=true;
  Object.keys(cur).forEach(k=>{if(!f.elements[k])return;
    let v=cur[k]??'';
    if((k==='match_at'||k==='concentration_at'||k==='departure_at')&&v)v=v.slice(0,16);
    f.elements[k].value=v});
  f.scrollIntoView({behavior:'smooth'});
};
const calledIds=()=>callups.filter(c=>['convocado','confirmado','duvida'].includes(c.status)).map(c=>c.player_id);
function callupStats(){
  const act=callups.filter(c=>['convocado','confirmado','duvida'].includes(c.status));
  const g=act.filter(c=>c.is_goalkeeper).length,f=act.length-g;
  return{g,f,total:act.length,ok:g>=2&&f>=8&&f<=12&&act.length<=14};
}
let callupFilter='todos';
function renderCallup(){
  if(!cur)return;
  const q=(($('#callupSearch')||{}).value||'').toLowerCase();
  const showAll=!!($('#callupAll')||{}).checked;
  const linked=p=>data.links.some(l=>l.player_id===p.id&&l.squad_id===cur.squad_id);
  const noSquad=p=>!data.links.some(l=>l.player_id===p.id);
  const pool=data.players.filter(p=>(showAll||!cur.squad_id||linked(p)||noSquad(p)||calledIds().includes(p.id))&&
    (callupFilter==='inativos'||!isInactive(p)||calledIds().includes(p.id))&&
    (!q||(p.full_name+' '+(p.nickname||'')).toLowerCase().includes(q)));
  const calledSet=new Set(calledIds());
  const chipPool=pool.filter(p=>{
    const c=callups.find(x=>x.player_id===p.id);
    const called=calledSet.has(p.id);
    if(callupFilter==='convocados')return called;
    if(callupFilter==='goleiros')return isGk(p)||(c&&c.is_goalkeeper&&called);
    if(callupFilter==='linha')return (p.position&&!isGk(p))||(c&&!c.is_goalkeeper&&called);
    if(callupFilter==='semposicao')return !p.position;
    if(callupFilter==='inativos')return isInactive(p);
    return true});
  const hiddenCount=data.players.length-data.players.filter(p=>!cur.squad_id||linked(p)||noSquad(p)||calledIds().includes(p.id)).length;
  const noPos=pool.filter(p=>!p.position).length;
  const inactiveHidden=callupFilter==='inativos'?0:data.players.filter(p=>isInactive(p)&&!calledIds().includes(p.id)).length;
  $('#callupHint').innerHTML=
    (inactiveHidden?'<p class="mut">'+inactiveHidden+' jogador(es) inativo(s) oculto(s) — use o filtro “Inativos” para ver.</p>':'')+
    (noSquadCount()?'<p class="badge warn">'+noSquadCount()+' jogador(es) sem equipe no cadastro estão visíveis aqui para convocar. Use ✎ para preencher equipe/posição.</p>':'')+
    (hiddenCount&&!showAll?'<p class="mut">'+hiddenCount+' jogador(es) de outra equipe ocultos — marque “Mostrar todos” para ver.</p>':'');
  function noSquadCount(){return data.players.filter(noSquad).length}
  const pick=(p,kind)=>{
    const c=callups.find(x=>x.player_id===p.id);
    const sel=c&&['convocado','confirmado','duvida'].includes(c.status);
    const gk=kind==='gk'?true:kind==='field'?false:isGk(p);
    const sub=[p.position||'Sem posição',squadNames(p.id)||'Sem equipe',STATUS_LABEL[p.status]||cap(p.status)].join(' · ');
    if(kind==='nopos'&&!sel)return `<div class="pick ${p.status!=='ativo'?'out':''}">
      <span class="dot">${shirtNum(p.id)||initials(p.full_name)}</span>
      <span class="pickName">${esc(displayNick(p.nickname)||titleName(p.full_name))}<small>${posIcon(p.position||'','mini')} ${esc(sub)}</small></span>
      <span class="btnRow"><button class="small iconBtn2" data-action="toggle-callup" data-gk="1" data-id="${p.id}" title="Convocar como goleiro">${posIcon('Goleiro','mini')} Goleiro</button>
      <button class="small ghost iconBtn2" data-action="toggle-callup" data-gk="0" data-id="${p.id}" title="Convocar como linha">${posIcon('Universal','mini')} Linha</button>
      <button class="cap" data-action="edit-player" data-id="${p.id}" title="Editar cadastro">✎</button></span></div>`;
    return `<div class="pick ${sel?'sel':''} ${p.status!=='ativo'?'out':''}">
      <button class="dot" data-action="toggle-callup" data-gk="${gk?1:0}" data-id="${p.id}"
        title="Convocar/remover">${shirtNum(p.id)||initials(p.full_name)}</button>
      <span class="pickName" data-action="toggle-callup" data-gk="${gk?1:0}" data-id="${p.id}">${esc(displayNick(p.nickname)||titleName(p.full_name))}
      <small>${posIcon(p.position||'','mini')} ${esc(sub)}${sel?(c.is_goalkeeper?' · Convocado (goleiro)':' · Convocado (linha)'):''}${c&&c.status==='duvida'?' · Dúvida':''}</small></span>
      <button class="small callBtn" data-action="toggle-callup" data-gk="${gk?1:0}" data-id="${p.id}">${sel?'Remover':'Convocar'}</button>
      ${sel?`<button class="cap" title="Capitão" data-action="captain" data-id="${p.id}">${c.is_captain?'★':'☆'}</button>`:''}
      <button class="cap" data-action="edit-player" data-id="${p.id}" title="Editar cadastro">✎</button>
    </div>`};
  const calledGk=p=>{const c=callups.find(x=>x.player_id===p.id);return c&&c.is_goalkeeper&&['convocado','confirmado','duvida'].includes(c.status)};
  const calledField=p=>{const c=callups.find(x=>x.player_id===p.id);return c&&!c.is_goalkeeper&&['convocado','confirmado','duvida'].includes(c.status)};
  $('#callupGk').innerHTML=chipPool.filter(p=>isGk(p)||calledGk(p)).map(p=>pick(p,'gk')).join('')||'<div class="empty">Nenhum goleiro com posição Goleiro. Defina em ✎ ou convoque alguém de “Sem posição” como goleiro.</div>';
  $('#callupField').innerHTML=chipPool.filter(p=>(p.position&&!isGk(p)&&!calledGk(p))||calledField(p)).map(p=>pick(p,'field')).join('')||'<div class="empty">Sem jogadores de linha com posição preenchida.</div>';
  $('#callupNoPos').innerHTML=chipPool.filter(p=>!p.position&&!calledIds().includes(p.id)).map(p=>pick(p,'nopos')).join('')||'<div class="empty">Todos com posição preenchida ✓</div>';
  $('#callupStaff').innerHTML=data.staff.filter(s=>s.status==='ativo').map(s=>{
    const sel=matchStaff.some(x=>x.staff_id===s.id);
    return `<button class="pick ${sel?'sel':''}" data-action="toggle-staff" data-id="${s.id}">
      <span class="dot">${initials(s.full_name)}</span>
      <span>${esc(displayNick(s.nickname)||titleName(s.full_name))}<small>${esc(STAFF_CATS[s.category]||s.category)}</small></span></button>`}).join('')
    ||'<div class="empty">Cadastre a comissão na tela Comissão.</div>';
  const st=callupStats();
  $('#callupCount').textContent=st.g+' goleiros · '+st.f+' linha · '+st.total+'/14';
  $('#callupCount').className='badge '+(st.ok?'ok':st.total?'warn':'');
  const probs=[];
  if(st.g<2)probs.push('faltam goleiros (mín. 2)');
  if(st.f<8)probs.push('faltam jogadores de linha (mín. 8)');
  if(st.f>12)probs.push('excesso de linha (máx. 12)');
  if(st.total>14)probs.push('excesso de convocados (máx. 14)');
  $('#callupMsg').innerHTML=st.ok?'<p class="badge ok">Convocação dentro da regra ✓</p>'
    :(st.total?'<p class="badge warn">Para fechar: '+probs.join('; ')+'.</p>'
      :'<p class="mut">Toque nos jogadores abaixo para convocar.</p>');
  const showSec=(title,grid,on)=>{const t=$(title),g=$(grid);if(t)t.hidden=!on;if(g)g.hidden=!on};
  showSec('#callupGkTitle','#callupGk',callupFilter!=='linha'&&callupFilter!=='semposicao');
  showSec('#callupFieldTitle','#callupField',callupFilter!=='goleiros'&&callupFilter!=='semposicao');
  showSec('#callupNoPosTitle','#callupNoPos',callupFilter==='todos'||callupFilter==='semposicao'||callupFilter==='inativos');
  showSec('#callupStaffTitle','#callupStaff',callupFilter==='todos');
  const bar=$('#callupBar');
  if(bar)bar.innerHTML=`<div class="cardHead"><b>${st.ok?'Convocação pronta ✓':'Convocação em montagem'}</b>
    <span class="badge ${st.ok?'ok':'warn'}">${st.total}/14 convocados</span></div>
    <div class="meters">
      <div class="meter">Goleiros: ${st.g} de no mínimo 2
        <div class="progressWrap"><div class="progressBar ${st.g>=2?'full':''}" style="width:${Math.min(100,st.g/2*100)}%"></div></div></div>
      <div class="meter">Linha: ${st.f} de 8 a 12
        <div class="progressWrap"><div class="progressBar ${st.f>12?'over':st.f>=8?'full':''}" style="width:${Math.min(100,st.f/12*100)}%"></div></div></div>
    </div>`;
  $('#evPlayer').innerHTML='<option value="">—</option>'+calledIds().map(id=>{
    const p=playerById(id);return p?`<option value="${id}">${esc(displayNick(p.nickname)||titleName(p.full_name))}</option>`:''}).join('');
  renderBench();renderStarters();
}
window.toggleCallup=async(pid,asGk)=>{
  if(!can('tecnico_partida',true))return msg('Sem permissão de edição na partida.',true);
  const p=playerById(pid),c=callups.find(x=>x.player_id===pid);
  try{
    if(c&&['convocado','confirmado','duvida'].includes(c.status)){
      await api('/rest/v1/match_callups?id=eq.'+c.id,{method:'DELETE'});
      callups=callups.filter(x=>x.id!==c.id);
      court.slots=court.slots.filter(s=>s.player_id!==pid);
    }else{
      const st=callupStats();
      if(st.total>=14)return msg('Limite de 14 convocados atingido.',true);
      const gk=asGk===undefined?isGk(p):!!asGk;
      if(!gk&&st.f>=12)return msg('Limite de 12 jogadores de linha.',true);
      const [row]=await api('/rest/v1/match_callups',{method:'POST',body:JSON.stringify({
        match_id:cur.id,player_id:pid,is_goalkeeper:gk,
        shirt_number:shirtNum(pid)||null,status:'convocado'})});
      callups.push(row);
    }
    renderCallup();renderCourt();
  }catch(e){msg(e.message,true)}
};
window.setCaptain=async pid=>{
  try{
    for(const c of callups)if(c.is_captain&&c.player_id!==pid){
      await api('/rest/v1/match_callups?id=eq.'+c.id,{method:'PATCH',body:JSON.stringify({is_captain:false})});
      c.is_captain=false}
    const c=callups.find(x=>x.player_id===pid);
    await api('/rest/v1/match_callups?id=eq.'+c.id,{method:'PATCH',body:JSON.stringify({is_captain:!c.is_captain})});
    c.is_captain=!c.is_captain;renderCallup();renderCourt();
  }catch(e){msg(e.message,true)}
};
window.toggleMatchStaff=async sid=>{
  if(!can('tecnico_partida',true))return msg('Sem permissão de edição na partida.',true);
  try{
    if(matchStaff.some(x=>x.staff_id===sid)){
      await api('/rest/v1/match_staff?match_id=eq.'+cur.id+'&staff_id=eq.'+sid,{method:'DELETE'});
      matchStaff=matchStaff.filter(x=>x.staff_id!==sid);
    }else{
      const s=staffById(sid);
      const [row]=await api('/rest/v1/match_staff',{method:'POST',body:JSON.stringify({
        match_id:cur.id,staff_id:sid,role_in_match:STAFF_CATS[s.category]||s.category})});
      matchStaff.push(row);
    }
    renderCallup();
  }catch(e){msg(e.message,true)}
};

/* ---------- 5 titulares + presskit ---------- */
const STARTER_ROLES=[['GOL','Goleiro'],['FIX','Fixo'],['ALA E','Ala esquerda'],['ALA D','Ala direita'],['PIV','Pivô']];
const activeCallups=()=>callups.filter(c=>['convocado','confirmado','duvida'].includes(c.status));
function starterIds(){
  return STARTER_ROLES.map(([role],i)=>{
    const s=court.slots.find(x=>x.role===role)||court.slots[i];
    return s&&calledIds().includes(s.player_id)?s.player_id:'';
  });
}
function startersValid(){
  const ids=starterIds();
  if(ids.some(x=>!x)||new Set(ids).size!==5)return false;
  const cs=ids.map(id=>callups.find(c=>c.player_id===id));
  return cs[0].is_goalkeeper&&cs.slice(1).every(c=>!c.is_goalkeeper);
}
function renderStarters(){
  const box=$('#starterPick');if(!box)return;
  const act=activeCallups(),ids=starterIds();
  box.innerHTML=STARTER_ROLES.map(([role,label],i)=>{
    const pool=act.filter(c=>i===0?c.is_goalkeeper:!c.is_goalkeeper);
    return `<div><label>${i+1}. ${label} titular *
      <select data-starter="${i}" aria-label="${label} titular">
        <option value="">Selecione…</option>
        ${pool.map(c=>{const p=playerById(c.player_id);if(!p)return'';
          return `<option value="${c.player_id}" ${ids[i]===c.player_id?'selected':''}>${esc(String(c.shirt_number||shirtNum(c.player_id)||'–'))} · ${esc(displayNick(p.nickname)||titleName(p.full_name))}${c.is_captain?' (C)':''}</option>`}).join('')}
      </select></label></div>`;
  }).join('');
  box.querySelectorAll('select[data-starter]').forEach(sel=>sel.onchange=()=>{
    const i=+sel.dataset.starter,pid=sel.value,curIds=starterIds();
    if(pid&&curIds.some((x,j)=>x===pid&&j!==i)){
      msg('Esse jogador já é titular em outra posição. Escolha outro.',true);renderStarters();return;
    }
    const form=FORMATIONS['3-1'];
    const next=curIds.slice();next[i]=pid;
    court.slots=next.map((id,j)=>id?{player_id:id,role:STARTER_ROLES[j][0],x:form[j][1],y:form[j][2]}:null).filter(Boolean);
    const f=$('#formation');if(f)f.value='3-1';
    renderStarters();renderCourt();
    msg(startersValid()?'5 titulares definidos ✓ Agora pode fechar a convocação.':'Titular '+(i+1)+' definido. Faltam '+(5-starterIds().filter(Boolean).length)+' titular(es).');
  });
  const n=ids.filter(Boolean).length,ok=startersValid();
  const sm=$('#starterMsg');
  if(sm)sm.innerHTML=ok?'<p class="badge ok">5 titulares definidos ✓</p>'
    :`<p class="badge warn">Selecione os 5 titulares (1 goleiro + 4 de linha) — ${n}/5 escolhidos. Sem isso a convocação não fecha.</p>`;
  renderPresskitPreview();
}
const pkName=p=>p?esc(displayNick(p.nickname)||titleName(p.full_name)):'';
const pkNum=c=>esc(String((c&&c.shirt_number)||(c&&shirtNum(c.player_id))||'–'));
function presskitHtml(){
  const act=activeCallups().slice().sort((a,b)=>(+a.shirt_number||+shirtNum(a.player_id)||99)-(+b.shirt_number||+shirtNum(b.player_id)||99));
  const group=(title,list)=>list.length?`<div class="pkGroup"><span>${title}:</span>${list.map(c=>{
    const p=playerById(c.player_id);
    return `<div><b>${pkNum(c)}</b> ${pkName(p)}${c.is_captain?' (C)':''}</div>`}).join('')}</div>`:'';
  const byPos=pos=>act.filter(c=>!c.is_goalkeeper&&(playerById(c.player_id)||{}).position===pos);
  const grouped=new Set([...act.filter(c=>c.is_goalkeeper),...byPos('Fixo'),...byPos('Ala'),...byPos('Ala E'),...byPos('Ala D'),...byPos('Pivô')].map(c=>c.player_id));
  const others=act.filter(c=>!grouped.has(c.player_id));
  const ids=starterIds(),form=FORMATIONS['3-1'];
  const opp=titleName(cur.opponent||'Adversário'),oppShort=esc((opp.trim().split(/\s+/).length===1?opp.trim().slice(0,4):initials(opp).slice(0,3)).toUpperCase()||'ADV');
  const d=cur.match_at?new Date(cur.match_at):null;
  const months=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
  const days=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];
  const dateBig=d?String(d.getDate()).padStart(2,'0')+'.'+months[d.getMonth()]:'DATA';
  const dateSub=d?days[d.getDay()]+' '+String(d.getHours()).padStart(2,'0')+'H'+(d.getMinutes()?String(d.getMinutes()).padStart(2,'0'):''):'A DEFINIR';
  const sq=data.squads.find(s=>s.id===cur.squad_id);
  const called=new Set(calledIds());
  const linked=data.players.filter(p=>p.status==='ativo'&&data.links.some(l=>l.player_id===p.id&&l.squad_id===cur.squad_id));
  const fora=(linked.length?linked:data.players.filter(p=>p.status==='ativo'))
    .filter(p=>!called.has(p.id))
    .sort((a,b)=>(+shirtNum(a.id)||99)-(+shirtNum(b.id)||99));
  const staffLine=matchStaff.map(x=>{const s=staffById(x.staff_id);
    return s?esc(displayNick(s.nickname)||titleName(s.full_name))+' ('+esc(x.role_in_match||STAFF_CATS[s.category]||'')+')':''}).filter(Boolean).join(' · ');
  const details=[cur.concentration_at?'Concentração '+dt(cur.concentration_at):'',
    cur.departure_at?'Saída '+dt(cur.departure_at):'',
    cur.uniform_main?'Uniforme '+cur.uniform_main:'',cur.gk_uniform?'Goleiro '+cur.gk_uniform:'',
    sq?'Equipe '+sq.name:'',cur.home_away?({casa:'Em casa',fora:'Fora de casa',neutro:'Campo neutro'}[cur.home_away]||cur.home_away):'']
    .filter(Boolean).join(' · ');
  return `<div class="presskit">
    <div class="pkLeft">
      <div class="pkBrand">CAMPO BOM</div><div class="pkTitle">PRESSKIT</div>
      <div class="pkVs">CBF X ${oppShort}</div>
      ${group('Goleiros',act.filter(c=>c.is_goalkeeper))}
      ${group('Fixos',byPos('Fixo'))}
      ${group('Alas',[...byPos('Ala'),...byPos('Ala E'),...byPos('Ala D')])}
      ${group('Pivô',byPos('Pivô'))}
      ${group('Convocados',others)}
    </div>
    <div class="pkCenter">
      <div class="pkShields"><img src="logo.jpg" alt="Campo Bom Futsal"><div class="pkAdv">${oppShort}</div></div>
      <div class="pkComp">${esc((cur.competition||'Partida').toUpperCase())}</div>
      <div class="pkRound">${esc((cur.round_label||'').toUpperCase())}</div>
      <div class="pkShields big"><img src="logo.jpg" alt=""><span class="pkX">X</span><div class="pkAdv">${oppShort}</div></div>
      <div class="pkOppName">${esc(opp.toUpperCase())}</div>
      <div class="pkDate">${dateBig}</div><div class="pkTime">${dateSub}</div>
      <div class="pkVenue">${esc((cur.venue||'Ginásio a definir').toUpperCase())}<br>${esc((cur.city||'Campo Bom/RS').toUpperCase())}</div>
      ${details?`<div class="pkDetails">${esc(details)}</div>`:''}
      ${staffLine?`<div class="pkDetails">Comissão: ${staffLine}</div>`:''}
    </div>
    <div class="pkRight">
      <div class="pkCourt">${ids.map((id,i)=>{const c=callups.find(x=>x.player_id===id);
        return `<span class="pkDot" style="left:${form[i][1]}%;top:${form[i][2]}%">${c?pkNum(c):''}</span>`}).join('')}</div>
      <div class="pkStarters">${ids.map((id,i)=>{const c=callups.find(x=>x.player_id===id),p=playerById(id);
        return `<div class="${i===0?'pkFirst':''}"><b>${c?pkNum(c):'–'}</b> ${pkName(p).toUpperCase()}${c&&c.is_captain?' (C)':''}</div>`}).join('')}</div>
      <div class="pkFora"><span>FORA DA PARTIDA:</span>
        <div>${fora.length?fora.slice(0,16).map(p=>esc(String(shirtNum(p.id)||'–'))+' '+pkName(p).toUpperCase()).join(' &nbsp;|&nbsp; ')+(fora.length>16?' &nbsp;|&nbsp; +'+(fora.length-16):''):'—'}</div></div>
    </div>
    <div class="pkFooter">PATROCINADORES • LOGOS AQUI</div>
  </div>`;
}
function renderPresskitPreview(){
  const el=$('#presskitPreview');if(!el||!cur)return;
  el.innerHTML=startersValid()?presskitHtml()
    :'<div class="empty">O presskit aparece aqui quando os 5 titulares estiverem selecionados.</div>';
}
function printPresskit(){
  if(!startersValid()){msg('Selecione os 5 titulares antes de imprimir o presskit.',true);
    const b=$('#starterPick');if(b)b.scrollIntoView({behavior:'smooth'});return false}
  $('#printSheet').innerHTML=presskitHtml();
  window.print();return true;
}

function callupText(){
  const act=callups.filter(c=>['convocado','confirmado','duvida'].includes(c.status));
  const line=c=>{const p=playerById(c.player_id);
    return (c.shirt_number||shirtNum(c.player_id)||'–')+' · '+(p?titleName(p.full_name):'')+
      (c.is_captain?' (capitão)':'')+(c.status==='duvida'?' — dúvida':'')};
  return ['Convocação — Campo Bom Futsal',
    'Campo Bom × '+titleName(cur.opponent)+(cur.competition?' · '+cur.competition:''),
    dt(cur.match_at)+' · '+(cur.venue||''),'Concentração: '+dt(cur.concentration_at),'',
    'Goleiros',...act.filter(c=>c.is_goalkeeper).map(line),'',
    'Linha',...act.filter(c=>!c.is_goalkeeper).map(line),'',
    'Comissão',...matchStaff.map(x=>{const s=staffById(x.staff_id);
      return (s?titleName(s.full_name):'')+' — '+(x.role_in_match||'')})].join('\n');
}

/* ---------- quadra ---------- */
function courtSvg(){
  const v=court.vertical;
  $('#courtSvg').setAttribute('viewBox',v?'0 0 200 340':'0 0 400 200');
  const L='stroke="#fff" stroke-width="2" fill="none" opacity=".9"';
  $('#courtSvg').innerHTML=v?`
    <rect x="6" y="6" width="188" height="328" ${L}/>
    <line x1="6" y1="170" x2="194" y2="170" ${L}/><circle cx="100" cy="170" r="30" ${L}/>
    <circle cx="100" cy="170" r="2.5" fill="#fff"/>
    <path d="M40 6 A60 60 0 0 0 160 6" ${L}/><path d="M40 334 A60 60 0 0 1 160 334" ${L}/>
    <circle cx="100" cy="66" r="2.5" fill="#fff"/><circle cx="100" cy="274" r="2.5" fill="#fff"/>
    <rect x="78" y="0" width="44" height="7" fill="#fff"/><rect x="78" y="333" width="44" height="7" fill="#fff"/>
    <rect x="6" y="140" width="5" height="60" fill="#ffd400" opacity=".8"/>`
  :`<rect x="6" y="6" width="388" height="188" ${L}/>
    <line x1="200" y1="6" x2="200" y2="194" ${L}/><circle cx="200" cy="100" r="30" ${L}/>
    <circle cx="200" cy="100" r="2.5" fill="#fff"/>
    <path d="M6 40 A60 60 0 0 1 6 160" ${L}/><path d="M394 40 A60 60 0 0 0 394 160" ${L}/>
    <circle cx="66" cy="100" r="2.5" fill="#fff"/><circle cx="334" cy="100" r="2.5" fill="#fff"/>
    <rect x="0" y="78" width="7" height="44" fill="#fff"/><rect x="393" y="78" width="7" height="44" fill="#fff"/>
    <rect x="170" y="189" width="60" height="5" fill="#ffd400" opacity=".8"/>`;
}
/* coordenadas sempre em % no sentido horizontal; vertical transpõe na tela */
const toScreen=(x,y)=>court.vertical?[100-y,x]:[x,y];
const fromScreen=(x,y)=>court.vertical?[y,100-x]:[x,y];
function renderPosLegend(){
  const el=$('#posLegend');if(!el||el.dataset.done)return;el.dataset.done='1';
  el.innerHTML=['Goleiro','Fixo','Ala E','Ala D','Pivô','Universal'].map(pos=>
    `<span class="legendItem">${posIcon(pos)}${esc(posMeta(pos).label)}</span>`).join('');
}
function renderCourt(){
  const wrap=$('#courtWrap');if(!wrap)return;
  wrap.classList.toggle('vertical',court.vertical);
  wrap.style.width=(court.zoom*100)+'%';
  courtSvg();sizeCanvas();drawStrokes();renderPosLegend();
  const box=$('#tokens');box.innerHTML='';
  court.slots.forEach((s,i)=>{
    const p=playerById(s.player_id);if(!p)return;
    const [x,y]=toScreen(s.x,s.y);
    const c=callups.find(c=>c.player_id===s.player_id);
    const b=document.createElement('button');
    const rp=rolePos(s.role)||p.position||'';
    b.className='token '+posMeta(rp).cls+(court.armed&&court.armed.type==='slot'&&court.armed.index===i?' armed':'');
    b.style.left=x+'%';b.style.top=y+'%';
    b.innerHTML=`<span class="roleTag">${esc(s.role||'')}${c&&c.is_captain?' ★':''}</span>
      ${posIcon(rp,'tokenIcon')}
      <b>${esc(String((c&&c.shirt_number)||shirtNum(p.id)||initials(p.full_name)))}</b>
      <span class="tokenName">${esc(p.nickname||p.full_name.split(' ')[0])}</span>`;
    b.title=p.full_name+' ('+(posMeta(rp).label)+') — arraste ou toque para substituir/trocar';
    b.setAttribute('aria-label',p.full_name+', '+posMeta(rp).label);
    dragify(b,(nx,ny)=>{const[hx,hy]=fromScreen(nx,ny);s.x=hx;s.y=hy},
      ()=>tapSlot(i));
    box.appendChild(b);
  });
  if(court.opp)for(let i=0;i<5;i++){
    const pos=[[92,50],[70,30],[70,70],[55,18],[55,82]][i];
    court['opp'+i]=court['opp'+i]||{x:pos[0],y:pos[1]};
    const o=court['opp'+i],[x,y]=toScreen(o.x,o.y);
    const b=document.createElement('button');b.className='token opp';
    b.style.left=x+'%';b.style.top=y+'%';b.innerHTML='<b>'+(i+1)+'</b>';
    dragify(b,(nx,ny)=>{const[hx,hy]=fromScreen(nx,ny);o.x=hx;o.y=hy},null);
    box.appendChild(b);
  }
  if(court.ball){
    court.ballPos=court.ballPos||{x:50,y:50};
    const[x,y]=toScreen(court.ballPos.x,court.ballPos.y);
    const b=document.createElement('button');b.className='token ball';
    b.style.left=x+'%';b.style.top=y+'%';b.textContent='⚽';
    dragify(b,(nx,ny)=>{const[hx,hy]=fromScreen(nx,ny);court.ballPos={x:hx,y:hy}},null);
    box.appendChild(b);
  }
  renderObjects(box);renderSelectedPanel();renderBench();
}
function dragify(el,onMove,onTap){
  el.addEventListener('pointerdown',e=>{
    if(court.tool!=='move')return;
    e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch{}
    const wrap=$('#courtWrap'),r=wrap.getBoundingClientRect();
    let moved=false;
    const move=ev=>{
      const nx=Math.min(97,Math.max(3,(ev.clientX-r.left)/r.width*100));
      const ny=Math.min(94,Math.max(6,(ev.clientY-r.top)/r.height*100));
      if(Math.abs(nx-parseFloat(el.style.left))>1||Math.abs(ny-parseFloat(el.style.top))>1)moved=true;
      el.style.left=nx+'%';el.style.top=ny+'%';onMove(nx,ny);
    };
    const up=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);
      if(!moved&&onTap)onTap();else renderCourt()};
    el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);
  });
}
function tapSlot(i){
  if(court.armed&&court.armed.type==='bench'){substitute(i,court.armed.player_id);court.armed=null;return}
  if(court.armed&&court.armed.type==='slot'&&court.armed.index!==i){
    const a=court.slots[court.armed.index],b=court.slots[i];
    [a.player_id,b.player_id]=[b.player_id,a.player_id];court.armed=null;renderCourt();return}
  court.armed=court.armed&&court.armed.index===i?null:{type:'slot',index:i};
  renderCourt();
}
function renderBench(){
  const el=$('#bench');if(!el)return;
  const on=court.slots.map(s=>s.player_id);
  const bench=calledIds().filter(id=>!on.includes(id));
  el.innerHTML=bench.length?bench.map(id=>{const p=playerById(id);if(!p)return'';
    return `<button class="pick ${court.armed&&court.armed.type==='bench'&&court.armed.player_id===id?'armed':''}"
      data-action="tap-bench" data-id="${id}"><span class="dot">${esc(String(shirtNum(id)||initials(p.full_name)))}</span>
      <span>${esc(displayNick(p.nickname)||titleName(p.full_name))}<small>${posIcon(p.position||'','mini')} ${esc(p.position||'Sem posição')}</small></span></button>`}).join('')
    :'<p class="mut">Banco vazio — convoque mais jogadores ou todos estão em quadra.</p>';
}
window.tapBench=pid=>{
  if(court.armed&&court.armed.type==='slot'){substitute(court.armed.index,pid);court.armed=null;return}
  court.armed=court.armed&&court.armed.player_id===pid?null:{type:'bench',player_id:pid};
  renderCourt();
};
async function substitute(i,pidIn){
  const out=court.slots[i].player_id;
  court.slots[i].player_id=pidIn;
  const pIn=playerById(pidIn),pOut=playerById(out);
  if(live.running||events.length){
    closeMinutes(out);live.onSince[pidIn]=Date.now();
    await addEvent('substituicao',out,pidIn,
      'Sai '+(pOut?pOut.nickname||pOut.full_name:'')+', entra '+(pIn?pIn.nickname||pIn.full_name:''));
  }
  msg('Substituição: sai '+(pOut?pOut.nickname||pOut.full_name:'')+', entra '+(pIn?pIn.nickname||pIn.full_name:'')+'.');
  renderCourt();renderMinutes();
}
function autoLineup(){
  const ids=calledIds();
  if(ids.length<5)return msg('Convoque pelo menos 5 jogadores para escalar.',true);
  const form=FORMATIONS[$('#formation').value]||FORMATIONS['3-1'];
  const gks=ids.filter(id=>isGk(playerById(id)));
  const field=ids.filter(id=>!isGk(playerById(id)));
  const byPos=pos=>field.filter(id=>(playerById(id).position||'')===pos);
  const used=new Set();const pick=list=>{const id=list.find(x=>!used.has(x));if(id)used.add(id);return id};
  const gl=$('#formation').value==='goleiro-linha';
  court.slots=form.map(([role,x,y],i)=>{
    let id=null;
    if(i===0&&!gl)id=pick(gks);
    else if(role.startsWith('FIX'))id=pick(byPos('Fixo'))||pick(byPos('Universal'));
    else if(role.startsWith('ALA'))id=pick(byPos('Ala'))||pick(byPos('Universal'));
    else if(role.startsWith('PIV'))id=pick(byPos('Pivô'))||pick(byPos('Universal'));
    if(!id)id=pick(field)||pick(gks)||pick(ids);
    return{player_id:id,role,x,y};
  }).filter(s=>s.player_id);
  renderCourt();msg('Quinteto escalado no '+$('#formation').value+'. Arraste para ajustar.');
}
function applyFormation(){
  const form=FORMATIONS[$('#formation').value]||FORMATIONS['3-1'];
  if(court.slots.length===5)court.slots.forEach((s,i)=>{s.role=form[i][0];s.x=form[i][1];s.y=form[i][2]});
  renderCourt();
}
/* desenho */
function sizeCanvas(){
  const c=$('#drawLayer'),w=$('#courtWrap');if(!c||!w)return;
  const r=w.getBoundingClientRect();
  if(r.width&&Math.abs(c.width-r.width)>2){c.width=r.width;c.height=r.height}
}
function drawStrokes(){
  const c=$('#drawLayer');if(!c||!c.width)return;
  const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
  const all=court.current?[...court.strokes,court.current]:court.strokes;
  all.forEach(st=>{
    const kind=st.kind||(st.arrow?'run':'draw');
    ctx.strokeStyle=st.color;ctx.fillStyle=st.color;ctx.lineWidth=kind==='shot'?5:4;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.setLineDash(kind==='pass'?[10,8]:kind==='zone'?[6,6]:[]);
    let pts=st.points.map(pt=>{const[sx,sy]=toScreen(pt[0],pt[1]);return[sx/100*c.width,sy/100*c.height]});
    if(kind==='zone'&&pts.length>1){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
      ctx.globalAlpha=.18;ctx.fillRect(Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));ctx.globalAlpha=1;
      ctx.strokeRect(Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));ctx.setLineDash([]);return}
    if(kind==='dribble'&&pts.length>2){pts=pts.map((p,i)=>{const q=pts[Math.min(i+1,pts.length-1)],a=Math.atan2(q[1]-p[1],q[0]-p[0])+Math.PI/2;
      const off=Math.sin(i*1.4)*7;return[p[0]+Math.cos(a)*off,p[1]+Math.sin(a)*off]})}
    ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.setLineDash([]);
    if(['run','pass','dribble','shot'].includes(kind)&&pts.length>1){
      const a=pts[pts.length-2],b=pts[pts.length-1],ang=Math.atan2(b[1]-a[1],b[0]-a[0]),sz=kind==='shot'?20:16;
      ctx.beginPath();ctx.moveTo(b[0],b[1]);
      ctx.lineTo(b[0]-sz*Math.cos(ang-.45),b[1]-sz*Math.sin(ang-.45));
      ctx.lineTo(b[0]-sz*Math.cos(ang+.45),b[1]-sz*Math.sin(ang+.45));
      ctx.closePath();ctx.fill();
    }
  });
}
function initDrawing(){
  const c=$('#drawLayer');
  const pos=e=>{const r=c.getBoundingClientRect();
    return fromScreen((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100)};
  c.addEventListener('pointerdown',e=>{
    if(court.tool==='move')return;e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch{}
    court.current={color:$('#drawColor').value,kind:court.tool,arrow:['run','pass','dribble','shot'].includes(court.tool),points:[pos(e)]};
  });
  c.addEventListener('pointermove',e=>{if(court.current){court.current.points.push(pos(e));drawStrokes()}});
  c.addEventListener('pointerup',()=>{if(court.current){court.strokes.push(court.current);court.current=null;drawStrokes()}});
}
/* animação de jogada */
function snapshotFrame(){
  return{tokens:court.slots.map(s=>({player_id:s.player_id,role:s.role,x:s.x,y:s.y})),objects:JSON.parse(JSON.stringify(court.objects||[])),strokes:JSON.parse(JSON.stringify(court.strokes||[])),ball:court.ballPos?{...court.ballPos}:null};
}
function updateFramesInfo(){
  $('#framesInfo').textContent=court.frames.length?
    court.frames.length+' quadro(s) gravado(s) — grave o próximo movimento e simule.':'';
}
async function playFrames(){
  if(court.frames.length<2)return msg('Grave pelo menos 2 quadros para simular.',true);
  if(court.playing)return;court.playing=true;
  const frames=court.frames,seg=+($('#playSpeed')?.value||1100);
  for(let i=0;i<frames.length-1;i++){
    const a=frames[i],b=frames[i+1],t0=performance.now();
    await new Promise(res=>{
      const step=now=>{
        const t=Math.min(1,(now-t0)/seg),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
        court.slots=a.tokens.map((tk,j)=>{const to=b.tokens[j]||tk;
          return{...tk,x:tk.x+(to.x-tk.x)*e,y:tk.y+(to.y-tk.y)*e}});
        if(a.ball&&b.ball)court.ballPos={x:a.ball.x+(b.ball.x-a.ball.x)*e,y:a.ball.y+(b.ball.y-a.ball.y)*e};
        renderCourt();
        t<1?requestAnimationFrame(step):res()};
      requestAnimationFrame(step)});
  }
  court.playing=false;
}

/* ---------- jogo ao vivo ---------- */
function clockText(){const m=Math.floor(live.seconds/60),s=live.seconds%60;
  return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
function closeMinutes(pid){
  if(live.onSince[pid]){live.minutes[pid]=(live.minutes[pid]||0)+(Date.now()-live.onSince[pid])/1000;
    delete live.onSince[pid]}
}
function renderMinutes(){
  const rows=calledIds().map(id=>{
    let sec=live.minutes[id]||0;
    if(live.onSince[id])sec+=(Date.now()-live.onSince[id])/1000;
    const p=playerById(id);
    return{name:p?p.nickname||p.full_name:'',sec,on:!!live.onSince[id]};
  }).sort((a,b)=>b.sec-a.sec);
  $('#minutes').innerHTML=rows.length?rows.map(r=>
    `<div class="listItem"><span>${r.on?'🟢 ':''}${esc(r.name)}</span>
     <b>${Math.floor(r.sec/60)}:${String(Math.floor(r.sec%60)).padStart(2,'0')}</b></div>`).join('')
    :'<p class="mut">Sem convocados.</p>';
}
async function addEvent(kind,pid,pidIn,desc){
  const ev={match_id:cur.id,period:live.period,clock:clockText(),kind,
    player_id:pid||null,player_in_id:pidIn||null,description:desc||null};
  try{const[row]=await api('/rest/v1/match_events',{method:'POST',body:JSON.stringify(ev)});
    events.push(row)}catch(e){events.push({...ev,created_at:new Date().toISOString()})}
  renderEvents();
}
function renderEvents(){
  const labels={gol:'⚽ Gol',gol_contra:'Gol sofrido',falta:'Falta',amarelo:'🟨 Amarelo',
    vermelho:'🟥 Vermelho',substituicao:'🔁 Substituição',tempo:'⏱ Tempo técnico',lesao:'🩺 Lesão',observacao:'📝 Obs.'};
  $('#events').innerHTML=events.length?[...events].reverse().map(e=>{
    const p=e.player_id?playerById(e.player_id):null;
    return `<div class="listItem"><span><b>${e.period}º · ${esc(e.clock||'')}</b> ${labels[e.kind]||e.kind}
      ${p?' · '+esc(displayNick(p.nickname)||titleName(p.full_name)):''}${e.description?' — '+esc(e.description):''}</span></div>`}).join('')
    :'<p class="mut">Nenhum evento registrado.</p>';
}
function renderChecklist(){
  const state=(cur&&cur.checklist)||{};
  $('#checklist').innerHTML=CHECKS.map((c,i)=>
    `<label class="checkItem"><input type="checkbox" data-check="${i}" ${state[i]?'checked':''}> ${esc(c)}</label>`).join('');
  $$('#checklist input').forEach(inp=>inp.onchange=async()=>{
    cur.checklist={...(cur.checklist||{}),[inp.dataset.check]:inp.checked};
    try{await api('/rest/v1/tech_matches?id=eq.'+cur.id,{method:'PATCH',
      body:JSON.stringify({checklist:cur.checklist})})}catch(e){msg(e.message,true)}
  });
}
async function saveScore(){
  cur.score_for=+$('#scoreFor').textContent;cur.score_against=+$('#scoreAgainst').textContent;
  try{await api('/rest/v1/tech_matches?id=eq.'+cur.id,{method:'PATCH',
    body:JSON.stringify({score_for:cur.score_for,score_against:cur.score_against})})}catch{}
}

/* ---------- admin do presidente ---------- */
const ADMIN_SCREENS=[['tecnico_partida','Partida / convocação'],['tecnico_quadra','Quadra / jogadas / treino / jogo'],['tecnico_scout','Scout da partida'],['tecnico_analise','Análise IA'],
 ['tecnico_elenco','Elenco'],['tecnico_comissao','Comissão técnica'],
 ['tecnico_acordos','Acordos'],['tecnico_custos','Custos'],['tecnico_resumo','Resumo']];
async function loadAdmin(){
  if(!profile||profile.role!=='presidente')return;
  try{
    const[profiles,allPerms]=await Promise.all([
      api('/rest/v1/profiles?select=user_id,display_name,role,active&order=display_name'),
      api('/rest/v1/user_permissions?select=user_id,screen,can_view,can_edit')]);
    data.adminProfiles=profiles;
    $('#adminUsers').innerHTML=profiles.map(u=>{
      const mine=allPerms.filter(p=>p.user_id===u.user_id);
      const full=['presidente','admin','futebol'].includes(u.role);
      return `<div class="adminUser"><div class="cardHead">
        <div><b>${esc(titleName(u.display_name))}</b> <span class="badge ${u.active?'ok':'red'}">${u.active?'Ativo':'Inativo'}</span>
        ${full?'<span class="badge warn">Acesso operacional completo pelo papel</span>':''}</div>
        <div class="btnRow">
          <select id="role-${u.user_id}" ${u.role==='presidente'?'disabled':''}>
            ${['admin','futebol','comissao','consulta','presidente'].map(r=>
              `<option value="${r}" ${r===u.role?'selected':''}>${ROLE_LABEL[r]}</option>`).join('')}
          </select>
          <label class="check checkInline"><input type="checkbox" id="active-${u.user_id}"
            ${u.active?'checked':''} ${u.role==='presidente'?'disabled':''}> Ativo</label>
        </div></div>
        <div class="permGrid">${ADMIN_SCREENS.map(([screen,label])=>{
          const p=mine.find(x=>x.screen===screen)||{};
          return `<div class="perm"><b>${label}</b><br>
            <label><input type="checkbox" id="v-${u.user_id}-${screen}" ${p.can_view?'checked':''}> Ver</label>
            <label><input type="checkbox" id="e-${u.user_id}-${screen}" ${p.can_edit?'checked':''}> Editar</label>
          </div>`}).join('')}</div>
        ${u.role==='presidente'?'<p class="mut">Presidente: acesso total, não editável aqui.</p>'
          :`<button class="small mt10" data-action="save-admin" data-id="${u.user_id}">Salvar liberações</button>`}
      </div>`}).join('');
  }catch(e){$('#adminUsers').innerHTML='<div class="empty">Erro: '+esc(e.message)+'</div>'}
}
window.saveAdminUser=async uid=>{
  try{
    const role=$('#role-'+uid).value,active=$('#active-'+uid).checked;
    await api('/rest/v1/profiles?user_id=eq.'+uid,{method:'PATCH',body:JSON.stringify({role,active})});
    for(const[screen]of ADMIN_SCREENS){
      const can_view=$('#v-'+uid+'-'+screen).checked;
      const can_edit=$('#e-'+uid+'-'+screen).checked;
      await api('/rest/v1/user_permissions?on_conflict=user_id,screen',{method:'POST',
        headers:{Prefer:'resolution=merge-duplicates,return=representation'},
        body:JSON.stringify({user_id:uid,screen,can_view:can_view||can_edit,can_edit})});
    }
    msg('Liberações salvas. Valem no próximo acesso da pessoa.');
    loadAdmin();
  }catch(e){msg(e.message,true)}
};

/* ---------- formulários e ações ---------- */
const fd=f=>Object.fromEntries([...new FormData(f).entries()].map(([k,v])=>[k,v===''?null:v]));
function initActions(){
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');if(!el)return;
    const{id,action,goto,target,gk}=el.dataset;
    if(action==='open-match'){if(goto)showTab(goto);openMatch(id)}
    else if(action==='edit-staff')editStaff(id);
    else if(action==='delete-player')deletePlayer(id);
    else if(action==='delete-staff')deleteStaff(id);
    else if(action==='player-to-staff')playerToStaff(id);
    else if(action==='staff-to-player')staffToPlayer(id);
    else if(action==='edit-match')editMatch();
    else if(action==='delete-match')deleteMatch(id);
    else if(action==='toggle-callup')toggleCallup(id,gk===undefined?undefined:gk==='1');
    else if(action==='edit-player')editPlayer(id);
    else if(action==='clear-manual-rating')quickSetManualRating(id,'');
    else if(action==='captain')setCaptain(id);
    else if(action==='toggle-staff')toggleMatchStaff(id);
    else if(action==='tap-bench')tapBench(id);
    else if(action==='save-admin')saveAdminUser(id);
    else if(action==='quick-squad')quickToggleSquad(id,el.dataset.squad);
    else if(action==='goto-tab')showTab(el.dataset.tab);
    else if(el.dataset.gotoTab)showTab(el.dataset.gotoTab);
    else if(action==='open-details'){const d=document.getElementById(target);
      if(d){d.open=true;d.scrollIntoView({behavior:'smooth'})}}
  });
  document.addEventListener('change',e=>{
    const el=e.target.closest('[data-action]');
    if(!el)return;
    if(el.dataset.action==='player-status')setPlayerStatus(el.dataset.id,el.value);
    else if(el.dataset.action==='quick-position')quickSetPosition(el.dataset.id,el.value);
    else if(el.dataset.action==='quick-number')quickSetNumber(el.dataset.id,el.value);
    else if(el.dataset.action==='quick-manual-rating')quickSetManualRating(el.dataset.id,el.value);
  });
}
let inited=false;
function init(){
  if(inited)return;inited=true;
  initActions();
  if(localStorage.getItem('tecnico-tema')!=='light')document.body.classList.add('dark');
  const toggleTema=()=>{document.body.classList.toggle('dark');
    localStorage.setItem('tecnico-tema',document.body.classList.contains('dark')?'dark':'light')};
  $('#tema').onclick=toggleTema;const st=$('#sideTema');if(st)st.onclick=toggleTema;
  $('#formLogin').onsubmit=async e=>{
    e.preventDefault();$('#loginMsg').textContent='Entrando…';
    try{
      const s=await api('/auth/v1/token?grant_type=password',{method:'POST',
        body:JSON.stringify({email:$('#email').value.trim(),password:$('#password').value})});
      storeSession(s,$('#keepLogged').checked);
      $('#loginMsg').textContent='';await boot();
    }catch(err){$('#loginMsg').textContent=err.message}
  };
  const doLogout=async()=>{
    try{await api('/auth/v1/logout',{method:'POST'})}catch{}
    storeSession(null);location.reload();
  };
  $('#btnLogout').onclick=doLogout;const sl=$('#sideLogout');if(sl)sl.onclick=doLogout;
  $('#search').oninput=renderPlayers;$('#filterSquad').onchange=renderPlayers;
  ['filterPosition','filterStatus','sortPlayers'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.onchange=renderPlayers});
  const ssf=$('#staffStatusFilter');if(ssf)ssf.onchange=renderStaff;
  $$('#elencoChips .chip').forEach(b=>b.onclick=()=>{
    elencoFilter=b.dataset.elencoFilter;
    $$('#elencoChips .chip').forEach(x=>x.classList.toggle('on',x===b));
    renderPlayers()});
  const applyView=()=>{
    const list=localStorage.getItem('tecnico-elenco-view')==='lista';
    $('#players').classList.toggle('listMode',list);
    $('#btnViewMode').textContent=list?'▦ Cards':'☰ Lista'};
  $('#btnViewMode').onclick=()=>{
    const list=localStorage.getItem('tecnico-elenco-view')==='lista';
    localStorage.setItem('tecnico-elenco-view',list?'cards':'lista');applyView()};
  applyView();
  $$('#callupChips .chip').forEach(b=>b.onclick=()=>{
    callupFilter=b.dataset.callupFilter;
    $$('#callupChips .chip').forEach(x=>x.classList.toggle('on',x===b));
    renderCallup()});
  $('#staffCategory').innerHTML=Object.entries(STAFF_CATS)
    .map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
  staffDocFields('treinador');
  $('#staffCategory').onchange=e=>staffDocFields(e.target.value);

  // ===== pré-cadastro em lote (colar lista ou CSV) =====
  const norm=s=>(s||'').toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  let importRows=[];
  function parseImport(){
    const raw=$('#importText').value||'';
    const lines=raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
    const posMap={goleiro:'Goleiro',fixo:'Fixo',ala:'Ala',pivo:'Pivô',universal:'Universal'};
    const rows=[];
    lines.forEach((line,i)=>{
      const parts=line.split(/[;\t]/).length>1?line.split(/[;\t]/):line.split(',');
      const cells=parts.map(x=>x.trim());
      if(i===0&&norm(cells[0]).includes('nome'))return; // cabeçalho
      // linha simples "Nome - Ala - 7"
      let [name,nick,pos,squad,num,foot,fgfs,cbfs]=cells;
      if(cells.length===1&&line.includes(' - ')){
        const p=line.split(' - ').map(x=>x.trim());name=p[0];
        p.slice(1).forEach(x=>{if(posMap[norm(x)])pos=x;else if(/^\d{1,2}$/.test(x))num=x;else if(!nick)nick=x});
      }
      if(!name)return;
      rows.push({full_name:titleName(name),nickname:nick?displayNick(nick):null,
        position:posMap[norm(pos)]||null,
        squadName:squad||null,
        shirt_number:num&&/^\d{1,2}$/.test(num)?+num:null,
        dominant_foot:['direito','esquerdo','ambos'].includes(norm(foot))?norm(foot):null,
        fgfs_id:fgfs||null,cbfs_id:cbfs||null});
    });
    const existing=new Set(data.players.map(p=>norm(p.full_name)));
    const seen=new Set();
    rows.forEach(r=>{r.dup=existing.has(norm(r.full_name))||seen.has(norm(r.full_name));seen.add(norm(r.full_name))});
    return rows;
  }
  function showImportPreview(){
    importRows=parseImport();
    const ok=importRows.filter(r=>!r.dup),dup=importRows.filter(r=>r.dup);
    $('#btnImportRun').disabled=!ok.length;
    $('#importPreview').innerHTML=importRows.length?
      `<p><b>${ok.length}</b> para pré-cadastrar${dup.length?` · <span class="dup">${dup.length} já cadastrado(s)/repetido(s), serão pulados</span>`:''}</p>
       <ul>${importRows.map(r=>`<li class="${r.dup?'dup':''}">${esc(r.full_name)}${r.position?' · '+esc(r.position):''}${r.squadName?' · '+esc(r.squadName):''}${r.shirt_number?' · #'+r.shirt_number:''}${r.dup?' (pular)':''}</li>`).join('')}</ul>`
      :'<p class="mut">Nenhum nome encontrado. Cole a lista ou envie o arquivo.</p>';
  }
  $('#btnImportPreview').onclick=showImportPreview;
  $('#importText').oninput=()=>{$('#btnImportRun').disabled=true};
  $('#importFile').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    $('#importText').value=await f.text();showImportPreview();
  };
  $('#btnImportRun').onclick=async()=>{
    const todo=importRows.filter(r=>!r.dup);if(!todo.length)return;
    const btn=$('#btnImportRun');btn.disabled=true;btn.textContent='Pré-cadastrando…';
    let done=0;const fails=[];
    for(const r of todo){
      try{
        const[p]=await api('/rest/v1/players',{method:'POST',body:JSON.stringify({
          full_name:r.full_name,nickname:r.nickname,position:r.position,
          dominant_foot:r.dominant_foot,fgfs_id:r.fgfs_id,cbfs_id:r.cbfs_id})});
        const squad=data.squads.find(s=>norm(s.name)===norm(r.squadName))||
          data.squads.find(s=>s.id===$('#importSquad').value);
        if(squad&&data.season)await api('/rest/v1/player_squads',{method:'POST',body:JSON.stringify({
          player_id:p.id,squad_id:squad.id,season_id:data.season.id,shirt_number:r.shirt_number})});
        done++;
      }catch(err){fails.push(r.full_name+': '+err.message)}
    }
    btn.textContent='Pré-cadastrar agora';
    msg(done+' jogador(es) pré-cadastrado(s).'+(fails.length?' Falhas: '+fails.join(' | '):''),!!fails.length);
    await load();showImportPreview();
  };

  $('#btnCancelPlayer').onclick=resetPlayerForm;
  $('#callupSearch').oninput=renderCallup;
  $('#callupAll').onchange=renderCallup;
  $('#formPlayer').onsubmit=async e=>{
    e.preventDefault();const form=e.target;const f=fd(form);const id=f.id;
    const squadIds=[...form.querySelectorAll('input[name="squad_ids"]:checked')].map(x=>x.value);
    const manualRating=f.manual_rating?Number(f.manual_rating):null;
    if(manualRating!==null&&(!Number.isInteger(manualRating)||manualRating<40||manualRating>99))
      return msg('Nota manual deve ser um número inteiro de 40 a 99, ou ficar vazia para usar a automática.',true);
    const payload={full_name:titleName(f.full_name),nickname:f.nickname?displayNick(f.nickname):null,position:f.position,
      dominant_foot:f.dominant_foot,fgfs_id:f.fgfs_id,cbfs_id:f.cbfs_id,status:f.status||'ativo',manual_rating:manualRating};
    try{
      let p;
      if(id)[p]=await api('/rest/v1/players?id=eq.'+id,{method:'PATCH',body:JSON.stringify(payload)});
      else[p]=await api('/rest/v1/players',{method:'POST',body:JSON.stringify(payload)});
      if(data.season){
        await api('/rest/v1/player_squads?player_id=eq.'+p.id+'&season_id=eq.'+data.season.id,{method:'DELETE'});
        for(const sid of squadIds)
          await api('/rest/v1/player_squads',{method:'POST',body:JSON.stringify({
            player_id:p.id,squad_id:sid,season_id:data.season.id,
            shirt_number:f.shirt_number?+f.shirt_number:null,status:'ativo'})});
      }
      if(isPrivate())
        await api('/rest/v1/player_private?on_conflict=player_id',{method:'POST',
          headers:{Prefer:'resolution=merge-duplicates,return=representation'},
          body:JSON.stringify({player_id:p.id,birth_date:f.birth_date,cpf:f.cpf,rg:f.rg,
            parent_names:f.parent_names,whatsapp:f.whatsapp,pix_key:f.pix_key,
            photo_path:f.photo_path,image_authorization:!!f.image_authorization})});
      resetPlayerForm();msg(id?'Jogador atualizado ✓':'Jogador salvo ✓');await load();
      if(cur)renderCallup();
    }catch(err){msg(err.message,true)}
  };
  $('#formStaff').onsubmit=async e=>{
    e.preventDefault();const f=fd(e.target);const id=f.id;delete f.id;
    f.full_name=titleName(f.full_name);if(f.nickname)f.nickname=displayNick(f.nickname);
    const priv={cpf:f.cpf,rg:f.rg,address:f.address,pix_key:f.pix_key,
      contract_type:f.contract_type,monthly_amount:f.monthly_amount?+f.monthly_amount:null};
    ['cpf','rg','address','pix_key','contract_type','monthly_amount'].forEach(k=>delete f[k]);
    if(f.course_hours)f.course_hours=+f.course_hours;
    try{
      let row;
      if(id)[row]=await api('/rest/v1/staff_members?id=eq.'+id,{method:'PATCH',body:JSON.stringify(f)});
      else[row]=await api('/rest/v1/staff_members',{method:'POST',body:JSON.stringify(f)});
      if(isPrivate()&&Object.values(priv).some(v=>v!==null&&v!==undefined))
        await api('/rest/v1/staff_private?on_conflict=staff_id',{method:'POST',
          headers:{Prefer:'resolution=merge-duplicates,return=representation'},
          body:JSON.stringify({staff_id:row.id,...priv})});
      e.target.reset();staffDocFields($('#staffCategory').value);
      msg('Integrante salvo.');await load();
    }catch(err){msg(err.message,true)}
  };
  $('#formMatch').onsubmit=async e=>{
    e.preventDefault();const f=fd(e.target);const id=f.id;delete f.id;
    ['opponent','competition','venue','city'].forEach(k=>{if(f[k])f[k]=titleName(f[k])});
    f.season_id=data.season?data.season.id:null;
    ['match_at','concentration_at','departure_at'].forEach(k=>{if(f[k])f[k]=new Date(f[k]).toISOString()});
    try{
      let row;
      if(id)[row]=await api('/rest/v1/tech_matches?id=eq.'+id,{method:'PATCH',body:JSON.stringify(f)});
      else[row]=await api('/rest/v1/tech_matches',{method:'POST',body:JSON.stringify(f)});
      e.target.reset();msg('Partida salva.');await load();openMatch(row.id);
    }catch(err){msg(err.message,true)}
  };
  $('#formAgreement').onsubmit=async e=>{
    e.preventDefault();const f=fd(e.target);
    try{
      const[a]=await api('/rest/v1/player_agreements',{method:'POST',body:JSON.stringify({
        player_id:f.player_id,season_id:data.season.id,monthly_amount:f.monthly_amount,
        allowance_amount:f.allowance_amount,due_day:f.due_day,starts_on:f.starts_on,ends_on:f.ends_on})});
      const n=await api('/rest/v1/rpc/generate_player_installments',{method:'POST',
        body:JSON.stringify({p_agreement:a.id})});
      msg('Acordo salvo; '+n+' parcelas/previsões geradas no financeiro.');await load();
    }catch(err){msg(err.message,true)}
  };
  $('#formCost').onsubmit=async e=>{
    e.preventDefault();const f=fd(e.target);
    try{
      await api('/rest/v1/rpc/register_player_cost',{method:'POST',body:JSON.stringify({
        p_player:f.player_id,p_season:data.season.id,p_kind:f.kind,p_description:f.description,
        p_amount:f.amount,p_date:f.cost_date,p_paid:!!f.paid})});
      msg('Custo salvo e ligado ao financeiro.');await load();
    }catch(err){msg(err.message,true)}
  };

  /* convocação */
  $('#btnCloseCallup').onclick=async()=>{
    const st=callupStats();
    if(!st.ok)return msg('Convocação fora da regra: '+st.g+' goleiros, '+st.f+' de linha, '+st.total+'/14.',true);
    if(!startersValid()){
      msg('Selecione os 5 titulares (1 goleiro + 4 de linha) antes de fechar a convocação.',true);
      const b=$('#starterPick');if(b)b.scrollIntoView({behavior:'smooth'});return;
    }
    try{
      for(const l of lineups)if(l.is_starting){
        await api('/rest/v1/match_lineups?id=eq.'+l.id,{method:'PATCH',body:JSON.stringify({is_starting:false})});
        l.is_starting=false;
      }
      const [row]=await api('/rest/v1/match_lineups',{method:'POST',body:JSON.stringify({
        match_id:cur.id,name:'Titular',formation:'3-1',is_starting:true,slots:court.slots})});
      lineups.push(row);
      await api('/rest/v1/tech_matches?id=eq.'+cur.id,{method:'PATCH',
        body:JSON.stringify({status:'convocacao_fechada',formation:'3-1'})});
      cur.status='convocacao_fechada';cur.formation='3-1';renderMatches();renderStarters();
      msg('Convocação fechada ✓ Imprimindo o presskit…');
      printPresskit();
    }catch(e){msg(e.message,true)}
  };
  $('#btnCopyCallup').onclick=async()=>{
    try{await navigator.clipboard.writeText(callupText());msg('Lista copiada.')}
    catch{msg('Não consegui copiar neste navegador.',true)}
  };
  $('#btnShareCallup').onclick=()=>{
    window.open('https://wa.me/?text='+encodeURIComponent(callupText()),'_blank');
  };
  $('#btnPrint').onclick=()=>printPresskit();

  /* quadra */
  $('#formation').onchange=applyFormation;
  $('#btnAutoLineup').onclick=autoLineup;
  $('#btnRotate').onclick=()=>{court.vertical=!court.vertical;renderCourt()};
  $('#btnZoomIn').onclick=()=>{court.zoom=Math.min(2.2,court.zoom+.25);renderCourt()};
  $('#btnZoomOut').onclick=()=>{court.zoom=Math.max(.6,court.zoom-.25);renderCourt()};
  $('#btnFull').onclick=()=>{
    const el=$('#courtCard');
    if(document.fullscreenElement)document.exitFullscreen();
    else if(el.requestFullscreen)el.requestFullscreen().then(()=>setTimeout(renderCourt,300));
  };
  document.addEventListener('fullscreenchange',()=>setTimeout(renderCourt,200));
  $('#btnOpp').onclick=()=>{court.opp=!court.opp;renderCourt()};
  $('#btnBall').onclick=()=>{court.ball=!court.ball;renderCourt()};
  $('#btnSaveLineup').onclick=async()=>{
    if(court.slots.length!==5)return msg('Escale os 5 titulares antes de salvar.',true);
    const name=prompt('Nome do quinteto (ex.: Titular, Quarteto 2, Goleiro-linha):','Titular');
    if(!name)return;
    try{
      const[row]=await api('/rest/v1/match_lineups',{method:'POST',body:JSON.stringify({
        match_id:cur.id,name,formation:$('#formation').value,
        is_starting:name.toLowerCase().startsWith('titular'),slots:court.slots})});
      lineups.push(row);
      $('#savedLineups').innerHTML='<option value="">Quintetos salvos…</option>'+
        lineups.map(l=>`<option value="${l.id}">${esc(l.name)} (${esc(l.formation)})</option>`).join('');
      msg('Quinteto “'+name+'” salvo.');
    }catch(e){msg(e.message,true)}
  };
  $('#savedLineups').onchange=e=>{
    const l=lineups.find(x=>x.id===e.target.value);if(!l)return;
    court.slots=JSON.parse(JSON.stringify(l.slots||[]));
    if(FORMATIONS[l.formation])$('#formation').value=l.formation;
    renderCourt();msg('Quinteto “'+l.name+'” em quadra.');
  };
  $$('.tool').forEach(b=>b.onclick=()=>{
    court.tool=b.dataset.tool;
    $$('.tool').forEach(x=>x.classList.toggle('on',x===b));
    $('#courtWrap').classList.toggle('drawing',court.tool!=='move');
  });
  $('#btnUndoDraw').onclick=()=>{court.strokes.pop();drawStrokes()};
  $('#btnClearDraw').onclick=()=>{court.strokes=[];drawStrokes()};
  $('#btnFrame').onclick=()=>{court.frames.push(snapshotFrame());updateFramesInfo();
    msg('Quadro '+court.frames.length+' gravado. Mova as peças e grave o próximo.')};
  $('#btnPlay').onclick=playFrames;
  $('#btnSavePlay').onclick=async()=>{
    const name=$('#playName').value.trim();
    if(!name)return msg('Dê um nome à jogada.',true);
    try{
      const[row]=await api('/rest/v1/playbooks',{method:'POST',body:JSON.stringify({
        match_id:cur?cur.id:null,name,kind:$('#playKind').value,
        drawing:court.strokes,frames:court.frames.length?court.frames:[snapshotFrame()]})});
      plays.unshift(row);
      $('#savedPlays').innerHTML='<option value="">Jogadas salvas…</option>'+
        plays.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
      msg('Jogada “'+name+'” salva.');
    }catch(e){msg(e.message,true)}
  };
  $('#savedPlays').onchange=e=>{
    const p=plays.find(x=>x.id===e.target.value);if(!p)return;
    court.strokes=p.drawing||[];court.frames=p.frames||[];
    if(court.frames[0]){court.slots=JSON.parse(JSON.stringify(court.frames[0].tokens||[]));
      court.ballPos=court.frames[0].ball;court.ball=!!court.ballPos;court.objects=court.frames[0].objects||[];if(court.frames[0].strokes)court.strokes=court.frames[0].strokes}
    $('#playName').value=p.name;updateFramesInfo();renderCourt();
    msg('Jogada “'+p.name+'” carregada — toque em Simular.');
  };
  initDrawing();
  window.addEventListener('resize',()=>{sizeCanvas();drawStrokes()});

  /* jogo ao vivo */
  $('#btnClock').onclick=()=>{
    live.running=!live.running;
    $('#btnClock').textContent=live.running?'⏸ Pausar':'▶ Iniciar';
    if(live.running){
      court.slots.forEach(s=>{if(!live.onSince[s.player_id])live.onSince[s.player_id]=Date.now()});
      live.timer=setInterval(()=>{
        if(live.seconds>0)live.seconds--;
        $('#clock').textContent=clockText();renderMinutes();
        if(live.seconds===0){clearInterval(live.timer);live.running=false;
          $('#btnClock').textContent='▶ Iniciar';msg('Fim do '+live.period+'º tempo.')}
      },1000);
    }else{clearInterval(live.timer);
      Object.keys(live.onSince).forEach(closeMinutes);renderMinutes()}
  };
  $('#btnPeriod').onclick=()=>{
    live.period=2;live.seconds=1200;$('#clock').textContent=clockText();
    $('#periodLabel').textContent='2º tempo';msg('2º tempo pronto.');
  };
  $('#btnGoalFor').onclick=async()=>{
    $('#scoreFor').textContent=+$('#scoreFor').textContent+1;saveScore();
    await addEvent('gol',$('#evPlayer').value||null,null,$('#evDesc').value||null);
  };
  $('#btnGoalAgainst').onclick=async()=>{
    $('#scoreAgainst').textContent=+$('#scoreAgainst').textContent+1;saveScore();
    await addEvent('gol_contra',null,null,$('#evDesc').value||null);
  };
  $('#btnEvent').onclick=async()=>{
    await addEvent($('#evKind').value,$('#evPlayer').value||null,null,$('#evDesc').value||null);
    $('#evDesc').value='';msg('Evento registrado.');
  };

  $$('[data-goto-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.gotoTab));
  $$('[data-match-picker]').forEach(sel=>sel.onchange=async()=>{if(sel.value)await openMatch(sel.value)});
  $$('.presetBtn').forEach(b=>b.onclick=()=>applyPreset(b.dataset.preset));
  const cone=$('#btnCone');if(cone)cone.onclick=()=>addObject('cone');
  const goal=$('#btnGoalObj');if(goal)goal.onclick=()=>addObject('gol');
  const clearObj=$('#btnClearObjects');if(clearObj)clearObj.onclick=()=>{court.objects=[];renderCourt()};
  const wrap=$('#courtWrap');
  if(wrap)wrap.addEventListener('pointerdown',e=>{
    if(court.tool!=='move'||!court.armed||court.armed.type!=='slot')return;
    if(e.target.closest('.token'))return;
    const r=wrap.getBoundingClientRect();
    const sx=Math.min(97,Math.max(3,(e.clientX-r.left)/r.width*100));
    const sy=Math.min(94,Math.max(6,(e.clientY-r.top)/r.height*100));
    const[hx,hy]=fromScreen(sx,sy);const slot=court.slots[court.armed.index];
    if(slot){slot.x=hx;slot.y=hy;msg('Peça movida. Toque em outra peça ou grave o quadro.');renderCourt()}
  });
  const undoScout=$('#btnScoutUndo');if(undoScout)undoScout.onclick=undoScoutAction;
  const analyze=$('#btnAnalyze');if(analyze)analyze.onclick=()=>renderAnalysis(true);
  const copyA=$('#btnCopyAnalysis');if(copyA)copyA.onclick=async()=>{
    const a=lastAnalysis||buildAnalysis();try{await navigator.clipboard.writeText(a.text);msg('Relatório copiado.')}catch{msg('Não consegui copiar.',true)}};
  const saveA=$('#btnSaveAnalysis');if(saveA)saveA.onclick=saveAnalysis;
  boot().catch(e=>{$('#loginMsg').textContent=e.message});
}

/* ---------- v7: quadra acessível, treino, scout e análise ---------- */
function syncMatchPickers(){
  $$('[data-match-picker]').forEach(sel=>{
    const val=cur?cur.id:sel.value;
    sel.innerHTML='<option value="">Escolha a partida…</option>'+data.matches.map(m=>
      `<option value="${m.id}">Campo Bom × ${esc(titleName(m.opponent))} · ${dt(m.match_at)}</option>`).join('');
    sel.value=val||'';
  });
  const has=!!cur;
  ['quadraWork','scoutWork'].forEach(id=>{const e=document.getElementById(id);if(e)e.hidden=!has});
}
function renderSelectedPanel(){
  const el=$('#selectedPanel');if(!el)return;
  if(!court.armed||court.armed.type!=='slot'){el.innerHTML='<span class="mut">Toque numa peça para selecionar. Depois toque no destino ou use as setas grandes.</span>';return}
  const s=court.slots[court.armed.index],p=s&&playerById(s.player_id);
  el.innerHTML=`<b>Selecionado: ${esc(p?displayNick(p.nickname)||titleName(p.full_name):'')}</b>
    <span>Toque no lugar da quadra ou mova:</span>
    <span class="nudgeRow">
      <button class="nudge" data-nudge="-6,0" aria-label="Mover para esquerda">←</button>
      <button class="nudge" data-nudge="0,-8" aria-label="Mover para cima">↑</button>
      <button class="nudge" data-nudge="0,8" aria-label="Mover para baixo">↓</button>
      <button class="nudge" data-nudge="6,0" aria-label="Mover para direita">→</button>
      <button class="small ghost" data-nudge="cancel">Cancelar</button></span>`;
  el.querySelectorAll('[data-nudge]').forEach(b=>b.onclick=()=>{
    if(b.dataset.nudge==='cancel'){court.armed=null;renderCourt();return}
    const[dx,dy]=b.dataset.nudge.split(',').map(Number);
    s.x=Math.min(97,Math.max(3,s.x+dx));s.y=Math.min(94,Math.max(6,s.y+dy));renderCourt();
  });
}
function addObject(kind){
  court.objects=court.objects||[];
  court.objects.push({kind,x:30+((court.objects.length*13)%45),y:25+((court.objects.length*17)%50)});
  renderCourt();msg(kind==='cone'?'Cone adicionado — arraste para o lugar.':'Gol pequeno adicionado — arraste para o lugar.');
}
function renderObjects(box){
  (court.objects||[]).forEach((o,i)=>{
    const[x,y]=toScreen(o.x,o.y);const b=document.createElement('button');
    b.className='token objectToken '+(o.kind==='cone'?'cone':'goalObj');
    b.style.left=x+'%';b.style.top=y+'%';
    b.innerHTML=o.kind==='cone'?'<span>▲</span><small>Cone</small>':'<span>▭</span><small>Gol</small>';
    b.title='Arraste. Toque duas vezes para remover.';
    let last=0;
    dragify(b,(nx,ny)=>{const[hx,hy]=fromScreen(nx,ny);o.x=hx;o.y=hy},()=>{
      const now=Date.now();if(now-last<450){court.objects.splice(i,1);renderCourt()}last=now});
    box.appendChild(b);
  });
}
const PRESETS={
 saida:{name:'Saída de pressão',formation:'3-1',kind:'saida_pressao',info:'Objetivo: sair jogando sem rifar. Goleiro no fixo, fixo gira para o ala livre e o pivô oferece apoio. Repetir dos dois lados.',
  strokes:[{kind:'pass',color:'#ffd400',points:[[8,50],[30,50]]},{kind:'run',color:'#00e5ff',points:[[30,50],[48,18]]},{kind:'pass',color:'#ffd400',points:[[48,18],[76,50]]}]},
 rotacao:{name:'Rotação 3-1',formation:'3-1',kind:'treino',info:'Objetivo: rodar sem perder largura. Ala entra, pivô sai para o lado e o outro ala fecha no segundo poste.',
  strokes:[{kind:'run',color:'#00e5ff',points:[[48,18],[68,42]]},{kind:'run',color:'#ff5252',points:[[76,50],[62,82]]},{kind:'run',color:'#69f0ae',points:[[48,82],[82,66]]}]},
 escanteio:{name:'Escanteio',formation:'3-1',kind:'bola_parada',info:'Objetivo: bloqueio curto e chute de primeira. Um cobra, um bloqueia, um ataca a área e o fixo protege o contra-ataque.',
  strokes:[{kind:'pass',color:'#ffd400',points:[[94,8],[76,34]]},{kind:'shot',color:'#ff5252',points:[[76,34],[96,50]]},{kind:'run',color:'#00e5ff',points:[[48,82],[84,58]]}]},
 goleiroLinha:{name:'Goleiro-linha 5×4',formation:'goleiro-linha',kind:'goleiro_linha',info:'Objetivo: superioridade com paciência. Circular até abrir o ala do lado contrário; perder a bola = voltar correndo.',
  strokes:[{kind:'pass',color:'#ffd400',points:[[55,50],[62,12]]},{kind:'pass',color:'#ffd400',points:[[62,12],[82,50]]},{kind:'run',color:'#00e5ff',points:[[62,88],[86,66]]}]},
 defesa:{name:'Defesa 5×4',formation:'defesa',kind:'defesa',info:'Objetivo: fechar o meio e forçar chute de fora. Linha curta, sem sair no bote sozinho.',
  strokes:[{kind:'zone',color:'#00e5ff',points:[[18,22],[46,78]]},{kind:'run',color:'#69f0ae',points:[[40,22],[34,42]]},{kind:'run',color:'#69f0ae',points:[[40,78],[34,58]]}]},
 finalizacao:{name:'Finalização do pivô',formation:'1-2-1',kind:'treino',info:'Objetivo: pivô recebe de costas, protege, gira e finaliza; ala contrário ataca o rebote.',
  strokes:[{kind:'pass',color:'#ffd400',points:[[52,16],[80,50]]},{kind:'dribble',color:'#ff5252',points:[[80,50],[88,42],[94,50]]},{kind:'shot',color:'#ffd400',points:[[94,50],[98,50]]},{kind:'run',color:'#00e5ff',points:[[52,84],[86,62]]}]}
};
function applyPreset(key){
  const pr=PRESETS[key];if(!pr)return;
  if(!cur)return msg('Escolha uma partida/treino vinculado primeiro.',true);
  $('#formation').value=pr.formation;
  if(court.slots.length!==5)autoLineup();else applyFormation();
  court.strokes=JSON.parse(JSON.stringify(pr.strokes));
  court.frames=[snapshotFrame()];
  $('#playName').value=pr.name;$('#playKind').value=pr.kind;
  $('#presetInfo').innerHTML='<b>'+esc(pr.name)+'</b><br>'+esc(pr.info)+'<br><span class="mut">Mova as peças para a posição final e toque em “+ Gravar posição”; depois “Simular jogada”.</span>';
  updateFramesInfo();renderCourt();msg('Treino “'+pr.name+'” montado na quadra.');
}

/* scout */
const SCOUT_ACTIONS=[
 ['gol','⚽','Gol','good'],['assistencia','🎯','Assistência','good'],
 ['finalizacao','👟','Finalização',''],['finalizacao_alvo','◎','No alvo','good'],
 ['defesa','🧤','Defesa','good'],['desarme','🛡','Desarme','good'],
 ['interceptacao','✋','Interceptação','good'],['passe_certo','⇢','Passe certo',''],
 ['passe_errado','✕','Passe errado','bad'],['perda','↩','Perda de bola','bad'],
 ['falta_cometida','⚠','Falta cometida','bad'],['falta_sofrida','★','Falta sofrida','good'],
 ['amarelo','🟨','Amarelo','bad'],['vermelho','🟥','Vermelho','bad'],
 ['bloqueio','🧱','Bloqueio','good'],['drible','∿','Drible certo','good']];
const scoutLabel=a=>(SCOUT_ACTIONS.find(x=>x[0]===a)||[])[2]||a;
let scout=[],scoutPlayer=null,scoutRemote=true,lastAnalysis=null;
const scoutKey=()=>cur?'tecnico-scout-'+cur.id:'';
function saveScoutLocal(){if(cur)localStorage.setItem(scoutKey(),JSON.stringify(scout))}
async function loadScout(){
  scout=[];scoutPlayer=null;scoutRemote=true;
  if(!cur)return;
  try{scout=await api('/rest/v1/match_scout?select=*&match_id=eq.'+cur.id+'&order=created_at')}
  catch(e){scoutRemote=false;
    try{scout=JSON.parse(localStorage.getItem(scoutKey())||'[]')}catch{scout=[]}}
}
function scoutCounts(pid){
  const c={};scout.filter(x=>!pid||x.player_id===pid).forEach(x=>c[x.action]=(c[x.action]||0)+1);return c;
}
function renderScout(){
  const head=$('#scoutHead'),work=$('#scoutWork');if(!head)return;
  if(!cur){head.innerHTML='<p class="mut">Escolha uma partida acima.</p>';if(work)work.hidden=true;return}
  if(work)work.hidden=false;
  head.innerHTML=`<b>Campo Bom × ${esc(titleName(cur.opponent))}</b> <span class="badge">${scout.length} ações</span>
    ${scoutRemote?'<span class="badge ok">Salvando no servidor</span>':'<span class="badge warn">Salvando neste aparelho até aplicar a migração v3</span>'}`;
  const ids=calledIds().length?calledIds():data.players.filter(p=>!isInactive(p)).map(p=>p.id);
  if(!scoutPlayer||!ids.includes(scoutPlayer))scoutPlayer=ids[0]||null;
  $('#scoutPlayers').innerHTML=ids.length?ids.map(id=>{const p=playerById(id);if(!p)return'';
    const total=scout.filter(x=>x.player_id===id).length;
    return `<button class="scoutPlayer ${id===scoutPlayer?'on':''}" data-scout-player="${id}">
      ${posIcon(p.position||'')} <b>${esc(String(shirtNum(id)||''))}</b>
      <span>${esc(displayNick(p.nickname)||titleName(p.full_name))}<small>${esc(p.position||'Sem posição')} · ${total} ações</small></span></button>`}).join('')
    :'<div class="empty">Convoque jogadores na tela Partida para fazer o scout.</div>';
  $$('#scoutPlayers [data-scout-player]').forEach(b=>b.onclick=()=>{scoutPlayer=b.dataset.scoutPlayer;renderScout()});
  const counts=scoutCounts(scoutPlayer);
  $('#scoutActions').innerHTML=SCOUT_ACTIONS.map(([a,icon,label,cls])=>
    `<button class="scoutAction ${cls}" data-scout-action="${a}"><span>${icon}</span>${label}<b>${counts[a]||0}</b></button>`).join('');
  $$('#scoutActions [data-scout-action]').forEach(b=>b.onclick=()=>addScout(b.dataset.scoutAction));
  const rows=ids.map(id=>{const p=playerById(id),c=scoutCounts(id);
    return{id,p,c,total:Object.values(c).reduce((a,b)=>a+b,0)}}).filter(r=>r.p&&r.total)
    .sort((a,b)=>b.total-a.total);
  $('#scoutTotals').innerHTML=rows.length?`<div class="tableWrap"><table class="scoutTable"><thead><tr>
    <th>Jogador</th><th>Gol</th><th>Ass.</th><th>Fin.</th><th>Alvo</th><th>Def./Des.</th><th>Perdas</th><th>Faltas</th><th>Cartões</th><th>Nota</th></tr></thead>
    <tbody>${rows.map(r=>`<tr><td><b>${esc(displayNick(r.p.nickname)||titleName(r.p.full_name))}</b><small>${esc(r.p.position||'')}</small></td>
      <td>${r.c.gol||0}</td><td>${r.c.assistencia||0}</td><td>${(r.c.finalizacao||0)+(r.c.finalizacao_alvo||0)}</td>
      <td>${r.c.finalizacao_alvo||0}</td><td>${(r.c.defesa||0)+(r.c.desarme||0)+(r.c.interceptacao||0)+(r.c.bloqueio||0)}</td>
      <td>${(r.c.perda||0)+(r.c.passe_errado||0)}</td><td>${r.c.falta_cometida||0}</td>
      <td>${r.c.amarelo||0}🟨 ${r.c.vermelho||0}🟥</td><td><b>${playerRating(r.id).toFixed(1)}</b></td></tr>`).join('')}</tbody></table></div>`
    :'<p class="mut">Nenhuma ação ainda. Toque no jogador e na ação.</p>';
  $('#scoutLog').innerHTML=scout.length?[...scout].reverse().slice(0,20).map(x=>{const p=playerById(x.player_id);
    return `<div class="listItem"><span><b>${x.period||1}º · ${esc(x.clock||'')}</b> ${esc(scoutLabel(x.action))} — ${esc(p?displayNick(p.nickname)||titleName(p.full_name):'')}</span></div>`}).join('')
    :'<p class="mut">Sem ações registradas.</p>';
}
async function addScout(action){
  if(!cur||!scoutPlayer)return msg('Escolha partida e jogador.',true);
  if(!can('tecnico_scout',true))return msg('Sem permissão de edição no scout.',true);
  const row={match_id:cur.id,player_id:scoutPlayer,action,period:live.period,clock:clockText(),
    created_at:new Date().toISOString()};
  if(scoutRemote){
    try{const[saved]=await api('/rest/v1/match_scout',{method:'POST',body:JSON.stringify(
      {match_id:row.match_id,player_id:row.player_id,action,period:row.period,clock:row.clock})});
      scout.push(saved)}
    catch(e){scoutRemote=false;row.id='local-'+Date.now();scout.push(row);saveScoutLocal()}
  }else{row.id='local-'+Date.now();scout.push(row);saveScoutLocal()}
  const p=playerById(scoutPlayer);
  $('#scoutMsg').textContent='✓ '+scoutLabel(action)+' — '+(p?displayNick(p.nickname)||titleName(p.full_name):'');
  if(navigator.vibrate)navigator.vibrate(25);
  renderScout();
}
async function undoScoutAction(){
  const last=scout[scout.length-1];if(!last)return;
  if(scoutRemote&&last.id&&!String(last.id).startsWith('local-')){
    try{await api('/rest/v1/match_scout?id=eq.'+last.id,{method:'DELETE'})}catch(e){return msg(e.message,true)}}
  scout.pop();saveScoutLocal();renderScout();msg('Última ação do scout desfeita.');
}
function playerRating(pid){
  const c=scoutCounts(pid);let r=6;
  r+=(c.gol||0)*1.15+(c.assistencia||0)*.8+(c.finalizacao_alvo||0)*.18+(c.finalizacao||0)*.06;
  r+=(c.defesa||0)*.28+(c.desarme||0)*.14+(c.interceptacao||0)*.14+(c.bloqueio||0)*.12+(c.drible||0)*.1;
  r+=(c.passe_certo||0)*.025+(c.falta_sofrida||0)*.08;
  r-=(c.passe_errado||0)*.12+(c.perda||0)*.18+(c.falta_cometida||0)*.22+(c.amarelo||0)*.7+(c.vermelho||0)*2;
  return Math.max(0,Math.min(10,r));
}

/* análise inteligente local */
function renderAnalysisPlaceholder(){
  if(!cur)$('#analysisOut').innerHTML='<div class="card empty">Escolha uma partida acima.</div>';
  else if(!lastAnalysis||lastAnalysis.match_id!==cur.id)
    $('#analysisOut').innerHTML='<div class="card empty">Partida escolhida: Campo Bom × '+esc(titleName(cur.opponent))+'. Toque em “Gerar análise agora”.</div>';
}
function buildAnalysis(){
  if(!cur)return null;
  const gf=cur.score_for||events.filter(e=>e.kind==='gol').length;
  const ga=cur.score_against||events.filter(e=>e.kind==='gol_contra').length;
  const c=scoutCounts(null);
  const ev=k=>events.filter(e=>e.kind===k).length;
  const shots=(c.finalizacao||0)+(c.finalizacao_alvo||0)+(c.gol||0);
  const onTarget=(c.finalizacao_alvo||0)+(c.gol||0);
  const fouls=c.falta_cometida||ev('falta');
  const yellows=c.amarelo||ev('amarelo'),reds=c.vermelho||ev('vermelho');
  const defensive=(c.defesa||0)+(c.desarme||0)+(c.interceptacao||0)+(c.bloqueio||0);
  const losses=(c.perda||0)+(c.passe_errado||0);
  const conversion=shots?Math.round(gf/shots*100):0;
  const accuracy=shots?Math.round(onTarget/shots*100):0;
  let grade=6+(gf-ga)*.7+(gf?Math.min(.8,gf*.2):0)-(ga?Math.min(1,ga*.25):0);
  grade+=Math.min(.7,defensive*.05)-Math.min(.8,losses*.06)-Math.min(.8,Math.max(0,fouls-4)*.15);
  grade-=yellows*.25+reds*1;if(shots>=8&&accuracy>=50)grade+=.4;if(shots&&conversion>=25)grade+=.4;
  grade=Math.max(0,Math.min(10,grade));
  const result=gf>ga?'Vitória':gf<ga?'Derrota':'Empate';
  const strengths=[],weaknesses=[],recs=[];
  if(gf>=3)strengths.push('Ataque produtivo: '+gf+' gols marcados.');
  if(ga===0)strengths.push('Defesa sem sofrer gol.');
  if(defensive>=8)strengths.push('Volume defensivo alto: '+defensive+' ações entre defesas, desarmes, interceptações e bloqueios.');
  if(accuracy>=50&&shots)strengths.push('Boa pontaria: '+accuracy+'% das finalizações no alvo.');
  if((c.assistencia||0)>=2)strengths.push('Criação coletiva: '+c.assistencia+' assistências registradas.');
  if(ga>=3){weaknesses.push('Defesa vazou: '+ga+' gols sofridos.');recs.push('Treinar defesa 5×4 e retorno após perda de bola.')}
  if(shots&&conversion<15){weaknesses.push('Conversão baixa: '+conversion+'% das finalizações viraram gol.');recs.push('Treino de finalização do pivô e chegada no segundo poste.')}
  if(shots<6){weaknesses.push('Pouca finalização registrada ('+shots+').');recs.push('Aumentar volume de chute e presença do pivô na área.')}
  if(losses>=8){weaknesses.push('Muitas perdas/passes errados: '+losses+'.');recs.push('Saída de pressão com apoio curto e passe de segurança do fixo.')}
  if(fouls>=6){weaknesses.push('Faltas acumuladas em nível de risco: '+fouls+' (a partir da 6ª, tiro livre direto).');recs.push('Marcação sem bote: cercar, atrasar e proteger o meio.')}
  if(yellows||reds){weaknesses.push('Disciplina: '+yellows+' amarelo(s) e '+reds+' vermelho(s).');recs.push('Revisar lances dos cartões e controlar entradas por trás.')}
  if(!strengths.length)strengths.push('Equipe competiu e gerou dados para evolução; manter registro completo do scout.');
  if(!weaknesses.length)weaknesses.push('Sem alerta grave nos números registrados.');
  if(!recs.length)recs.push('Manter o padrão e evoluir rotação 3-1 e bola parada.');
  const ids=[...new Set(scout.map(x=>x.player_id))];
  const ranking=ids.map(id=>({id,p:playerById(id),rating:playerRating(id),c:scoutCounts(id)}))
    .filter(r=>r.p).sort((a,b)=>b.rating-a.rating);
  const mvp=ranking[0];
  const periods=[1,2].map(per=>({per,gf:events.filter(e=>e.kind==='gol'&&e.period===per).length,
    ga:events.filter(e=>e.kind==='gol_contra'&&e.period===per).length,
    fouls:scout.filter(x=>x.action==='falta_cometida'&&x.period===per).length}));
  const verdict=grade>=8?'Atuação forte, padrão de equipe que briga na parte de cima.':
    grade>=6.5?'Atuação positiva, com ajustes pontuais para subir de nível.':
    grade>=5?'Atuação equilibrada: o resultado e os números pedem correção de detalhes.':
    'Atuação abaixo do esperado: prioridade é corrigir defesa, disciplina e tomada de decisão.';
  const text=[`Análise — Campo Bom ${gf} × ${ga} ${titleName(cur.opponent)}`,
    `Nota da equipe: ${grade.toFixed(1)}/10 · ${result}`,verdict,'',
    `Finalizações: ${shots} (${onTarget} no alvo, ${accuracy}% de pontaria, ${conversion}% de conversão)`,
    `Faltas: ${fouls} · Cartões: ${yellows} amarelo(s), ${reds} vermelho(s)`,
    `Ações defensivas: ${defensive} · Perdas/passes errados: ${losses}`,
    mvp?`Destaque: ${displayNick(mvp.p.nickname)||titleName(mvp.p.full_name)} (nota ${mvp.rating.toFixed(1)})`:'',
    '','Pontos fortes:',...strengths.map(x=>'- '+x),'','Pontos de atenção:',...weaknesses.map(x=>'- '+x),
    '','Próximo treino:',...recs.map(x=>'- '+x)].filter(Boolean).join('\n');
  return{match_id:cur.id,gf,ga,grade,result,verdict,shots,onTarget,accuracy,conversion,fouls,
    yellows,reds,defensive,losses,strengths,weaknesses,recs,ranking,periods,text,generated_at:new Date().toISOString()};
}
function bar(label,value,max,suffix=''){
  const pct=max?Math.min(100,Math.round(value/max*100)):0;
  return `<div class="analysisBar"><span>${label}</span><div class="progressWrap"><div class="progressBar" style="width:${pct}%"></div></div><b>${value}${suffix}</b></div>`;
}
function renderAnalysis(generate){
  if(!cur)return msg('Escolha uma partida primeiro.',true);
  const a=buildAnalysis();lastAnalysis=a;
  localStorage.setItem('tecnico-analise-'+cur.id,JSON.stringify(a));
  $('#analysisOut').innerHTML=`
   <div class="card analysisHero"><div><span class="badge">Nota da equipe</span>
     <div class="analysisGrade">${a.grade.toFixed(1)}<small>/10</small></div>
     <h2>Campo Bom ${a.gf} × ${a.ga} ${esc(titleName(cur.opponent))}</h2>
     <p>${esc(a.verdict)}</p></div>
     <div class="analysisStats">
       ${bar('Finalizações',a.shots,Math.max(10,a.shots))}
       ${bar('Pontaria',a.accuracy,100,'%')}${bar('Conversão',a.conversion,100,'%')}
       ${bar('Ações defensivas',a.defensive,Math.max(12,a.defensive))}
       ${bar('Faltas',a.fouls,10)}${bar('Perdas',a.losses,Math.max(10,a.losses))}
     </div></div>
   <div class="grid analysisGrid">
     <div class="card"><h2>✅ Pontos fortes</h2><ul>${a.strengths.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></div>
     <div class="card"><h2>⚠ Pontos de atenção</h2><ul>${a.weaknesses.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>
       <p><b>Disciplina:</b> ${a.fouls} falta(s), ${a.yellows} amarelo(s), ${a.reds} vermelho(s).</p></div>
     <div class="card"><h2>🏋 Próximo treino</h2><ul>${a.recs.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>
       <button class="small" data-goto-tab="quadra">Abrir quadra de treino</button></div>
     <div class="card"><h2>Tempos</h2>${a.periods.map(p=>`<div class="listItem"><span>${p.per}º tempo</span><b>${p.gf} × ${p.ga} · ${p.fouls} falta(s)</b></div>`).join('')}</div>
   </div>
   <div class="card"><h2>Notas dos jogadores</h2>
     ${a.ranking.length?a.ranking.map((r,i)=>`<div class="listItem"><span>${i===0?'⭐ ':''}<b>${esc(displayNick(r.p.nickname)||titleName(r.p.full_name))}</b>
       <small> ${esc(r.p.position||'')} · ${r.c.gol||0} gol(s), ${r.c.assistencia||0} assistência(s), ${(r.c.defesa||0)+(r.c.desarme||0)} ação(ões) defensiva(s)</small></span>
       <b class="rating">${r.rating.toFixed(1)}</b></div>`).join(''):'<p class="mut">Sem scout registrado: notas individuais aparecem após lançar ações na aba Scout.</p>'}
   </div>`;
  $$('#analysisOut [data-goto-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.gotoTab));
  if(generate)msg('Análise gerada ✓');
}
async function saveAnalysis(){
  if(!cur)return msg('Escolha uma partida primeiro.',true);
  const a=lastAnalysis&&lastAnalysis.match_id===cur.id?lastAnalysis:buildAnalysis();lastAnalysis=a;
  localStorage.setItem('tecnico-analise-'+cur.id,JSON.stringify(a));
  try{
    await api('/rest/v1/match_analyses?on_conflict=match_id',{method:'POST',
      headers:{Prefer:'resolution=merge-duplicates,return=representation'},
      body:JSON.stringify({match_id:cur.id,grade:+a.grade.toFixed(2),summary:a,report:a.text})});
    msg('Análise salva no servidor ✓');
  }catch(e){msg('Análise salva neste aparelho. Para salvar no servidor, aplique a migração v3.',true)}
}

document.addEventListener('DOMContentLoaded',init);
