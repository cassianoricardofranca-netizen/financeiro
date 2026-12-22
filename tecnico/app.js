const SB='https://ahvmbwxqckbhzclwjavg.supabase.co';
const KEY='sb_publishable_cv5226mn-CWTcOzi8ionSQ_ITruS0CR';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let session=JSON.parse(sessionStorage.getItem('tecnico-session')||'null'),profile=null,data={};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
async function api(path,opt={}){const r=await fetch(SB+path,{...opt,headers:{apikey:KEY,'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.access_token}:{}),Prefer:'return=representation',...(opt.headers||{})}});
 const t=await r.text();let j;try{j=t?JSON.parse(t):null}catch{j=t}
 if(!r.ok)throw new Error((j&&(j.message||j.msg||j.hint))||('HTTP '+r.status));return j}
async function login(){try{session=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('#email').value.trim(),password:$('#password').value})});
 sessionStorage.setItem('tecnico-session',JSON.stringify(session));await boot()}catch(e){$('#loginMsg').textContent=e.message}}
async function boot(){if(!session)return;const uid=session.user.id;
 const p=await api('/rest/v1/profiles?select=display_name,role,active&user_id=eq.'+uid);
 if(!p.length||!p[0].active)throw new Error('Perfil sem acesso ativo.');
 profile=p[0];
 if(!['presidente','admin','futebol','comissao','consulta'].includes(profile.role))throw new Error('Papel sem acesso.');
 $('#login').hidden=true;$('#app').hidden=false;document.body.classList.add('logado');$('#atualizado').textContent='Atualizado '+new Date().toLocaleString('pt-BR');
 $('#who').textContent=profile.display_name+' · '+profile.role;
 const staff=['presidente','admin','futebol'].includes(profile.role);
 $$('.staff').forEach(e=>e.hidden=!staff);
 $$('.private').forEach(e=>e.hidden=!['presidente','admin'].includes(profile.role));
 await load()}
async function load(){try{
 const [seasons,squads,players,links]=await Promise.all([
  api('/rest/v1/seasons?select=*&order=year.desc'),api('/rest/v1/squads?select=*&order=name'),
  api('/rest/v1/players?select=*&order=full_name'),api('/rest/v1/player_squads?select=*')]);
 data={seasons,squads,players,links,season:seasons.find(s=>s.active)||seasons[0]};
 $('#filterSquad').innerHTML='<option value="">Todas equipes</option>'+squads.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
 $('#playerSquad').innerHTML=squads.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
 $$('.playerSelect').forEach(e=>e.innerHTML=players.map(p=>`<option value="${p.id}">${esc(p.full_name)}</option>`).join(''));
 renderPlayers();
 if(['presidente','admin','futebol'].includes(profile.role)){
  data.agreements=await api('/rest/v1/player_agreements?select=*,players(full_name)&order=created_at.desc');
  data.installments=await api('/rest/v1/player_installments?select=*&order=due_date');
  data.costs=await api('/rest/v1/player_costs?select=*,players(full_name)&order=cost_date.desc');
  renderStaff()}
 data.summary=await api('/rest/v1/squad_cost_summary?select=*').catch(()=>[]);
 $('#summary').innerHTML=data.summary.length?data.summary.map(s=>`<div class="playerCard"><div class="avatar">🏆</div><div><h3>${esc(s.squad)} ${s.year}</h3><span class="mut">${s.players} jogadores</span><div class="tags"><span class="tag">🤝 ${money(s.agreements_total)}</span><span class="tag">🧾 ${money(s.costs_total)}</span></div></div></div>`).join(''):'<div class="empty">Sem resumo para este papel.</div>';
$('#kpiPlayers').textContent=data.players.length;$('#kpiSquads').textContent=data.squads.length;
 $('#heroTitle').textContent=data.players.length?data.players.length+' atletas no elenco':'Elenco Campo Bom';
 if(data.agreements){$('#kpiAgreements').textContent=data.agreements.filter(a=>a.status==='ativo').length;
  $('#kpiCosts').textContent=money(data.costs.reduce((t,c)=>t+ +c.amount,0))}
}catch(e){$('#msg').textContent='Erro: '+e.message+' (migração SQL aplicada?)'}}
function squadNames(pid){return data.links.filter(l=>l.player_id===pid).map(l=>{const s=data.squads.find(x=>x.id===l.squad_id);return s?s.name+(l.shirt_number?' #'+l.shirt_number:''):''}).join(', ')}
function initials(n){return n.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()}
function shirtNum(pid){const l=data.links.find(l=>l.player_id===pid&&l.shirt_number);return l?l.shirt_number:''}
function posIcon(pos){return {'Goleiro':'🧤','Fixo':'🛡️','Ala':'⚡','Pivô':'🎯','Universal':'🔄'}[pos]||'⚽'}
function renderPlayers(){const q=$('#search').value.toLowerCase(),sq=$('#filterSquad').value;
 const list=data.players.filter(p=>(!sq||data.links.some(l=>l.player_id===p.id&&l.squad_id===sq))&&
  (!q||(p.full_name+' '+(p.nickname||'')+' '+(p.position||'')).toLowerCase().includes(q)));
 $('#players').innerHTML=list.length?list.map(p=>`<div class="playerCard"><div class="avatar">${esc(initials(p.full_name))}${shirtNum(p.id)?'<span class="num">#'+shirtNum(p.id)+'</span>':''}</div>
 <div><h3>${esc(p.full_name)} ${p.nickname?'<span class="mut">“'+esc(p.nickname)+'”</span>':''}</h3>
 <span class="badge ${p.status==='ativo'?'ok':p.status==='lesionado'?'red':'warn'}">${esc(p.status)}</span>
 <div class="tags"><span class="tag">${posIcon(p.position)} ${esc(p.position||'Sem posição')}</span><span class="tag">👥 ${esc(squadNames(p.id)||'Sem equipe')}</span>
 ${p.dominant_foot?'<span class="tag">🦶 '+esc(p.dominant_foot)+'</span>':''}
 ${p.fgfs_id?'<span class="tag">FGFS '+esc(p.fgfs_id)+'</span>':''}${p.cbfs_id?'<span class="tag">CBFS '+esc(p.cbfs_id)+'</span>':''}</div></div></div>`).join('')
 :'<div class="empty">⚽ Nenhum jogador cadastrado ainda.<br>Use “Novo jogador” abaixo para montar o elenco.</div>'}
function renderStaff(){
 $('#agreements').innerHTML=data.agreements.length?data.agreements.map(a=>{const ins=data.installments.filter(i=>i.agreement_id===a.id);
  const open=ins.filter(i=>i.status==='aberto').sort((x,y)=>x.due_date.localeCompare(y.due_date))[0];
  return `<div class="playerCard"><div class="avatar">🤝</div><div><b>${esc(a.players?.full_name)}</b> · ${money(+a.monthly_amount+ +a.allowance_amount)}/mês
  <br>${a.starts_on} a ${a.ends_on} · vence dia ${a.due_day} · ${ins.filter(i=>i.status==='pago').length}/${ins.length} pagas
  ${open?'<br>Próxima: '+open.due_date+' · '+money(open.amount):''}</div></div>`}).join(''):'<div class="empty">Nenhum acordo.</div>';
 $('#costs').innerHTML=data.costs.length?data.costs.map(c=>`<div class="playerCard"><div class="avatar">🧾</div><div><b>${esc(c.players?.full_name)}</b> · ${esc(c.kind)} · ${money(c.amount)}<br>${esc(c.description)} · ${c.cost_date} · ${c.entry_id?'pago':'a pagar'}</div></div>`).join(''):'<div class="empty">Nenhum custo.</div>'}
$('#btnLogin').onclick=login;
$('#btnLogout').onclick=()=>{sessionStorage.removeItem('tecnico-session');location.reload()};
$$('nav button[data-tab]').forEach(b=>b.onclick=()=>{$$('.tab').forEach(t=>t.hidden=true);$('#tab-'+b.dataset.tab).hidden=false;$$('nav button[data-tab]').forEach(x=>x.classList.toggle('on',x===b))});
if(localStorage.getItem('tecnico-tema')==='dark')document.body.classList.add('dark');
$('#tema').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('tecnico-tema',document.body.classList.contains('dark')?'dark':'light')};
$('#search').oninput=renderPlayers;$('#filterSquad').onchange=renderPlayers;
$('#formPlayer').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{
 const body={full_name:f.get('full_name'),nickname:f.get('nickname')||null,position:f.get('position')||null,
 dominant_foot:f.get('dominant_foot')||null,fgfs_id:f.get('fgfs_id')||null,cbfs_id:f.get('cbfs_id')||null};
 const [p]=await api('/rest/v1/players',{method:'POST',body:JSON.stringify(body)});
 await api('/rest/v1/player_squads',{method:'POST',body:JSON.stringify({player_id:p.id,squad_id:f.get('squad_id'),season_id:data.season.id,shirt_number:f.get('shirt_number')||null})});
 if(['presidente','admin'].includes(profile.role)){
  await api('/rest/v1/player_private',{method:'POST',body:JSON.stringify({player_id:p.id,birth_date:f.get('birth_date')||null,cpf:f.get('cpf')||null,rg:f.get('rg')||null,parent_names:f.get('parent_names')||null,whatsapp:f.get('whatsapp')||null,pix_key:f.get('pix_key')||null,image_authorization:!!f.get('image_authorization')})})}
 e.target.reset();$('#msg').textContent='Jogador salvo.';await load()}catch(err){$('#msg').textContent=err.message}};
$('#formAgreement').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{
 const [a]=await api('/rest/v1/player_agreements',{method:'POST',body:JSON.stringify({player_id:f.get('player_id'),season_id:data.season.id,monthly_amount:f.get('monthly_amount'),allowance_amount:f.get('allowance_amount'),due_day:f.get('due_day'),starts_on:f.get('starts_on'),ends_on:f.get('ends_on')})});
 const n=await api('/rest/v1/rpc/generate_player_installments',{method:'POST',body:JSON.stringify({p_agreement:a.id})});
 $('#msg').textContent='Acordo salvo; '+n+' parcelas/previsões geradas.';await load()}catch(err){$('#msg').textContent=err.message}};
$('#formCost').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{
 await api('/rest/v1/rpc/register_player_cost',{method:'POST',body:JSON.stringify({p_player:f.get('player_id'),p_season:data.season.id,p_kind:f.get('kind'),p_description:f.get('description'),p_amount:f.get('amount'),p_date:f.get('cost_date'),p_paid:!!f.get('paid')})});
 $('#msg').textContent='Custo salvo e ligado ao financeiro.';await load()}catch(err){$('#msg').textContent=err.message}};
if(session)boot().catch(e=>{$('#loginMsg').textContent=e.message});
