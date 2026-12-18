// Mosqueteiro dentro do app — assistente de comandos do Financeiro CECB.
// Segurança: nenhuma chave de IA no front. Comandos conhecidos são interpretados
// localmente; texto livre tenta a Edge Function `mosqueteiro-assistente` no
// Supabase (chave só no servidor). Toda ação de escrita exige confirmação do
// usuário na tela e salva pelo fluxo normal do app (RLS + auditoria por trigger).
(function(){
'use strict';
var EDGE='/functions/v1/mosqueteiro-assistente';

function pronto(){try{return typeof usuario!=='undefined'&&usuario&&typeof dados!=='undefined'&&dados&&typeof admin==='function'&&admin();}catch(e){return false;}}
function nrm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function dinheiro(v){return (typeof brl==='function')?brl(v):('R$ '+Number(v||0).toFixed(2));}
function dataBR(d){return d?d.split('-').reverse().join('/'):'—';}
function hojeISO(){return (typeof hoje==='function')?hoje():new Date().toISOString().slice(0,10);}

function parseValor(t){
  var m=t.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
  if(!m)return null;
  var v=m[1];
  if(v.indexOf(',')>=0)v=v.replace(/\./g,'').replace(',','.');
  var n=parseFloat(v);
  return isFinite(n)&&n>0?n:null;
}
function parseData(t){
  var h=hojeISO();
  if(/\bamanha\b/.test(t)){var d=new Date(h+'T12:00:00');d.setDate(d.getDate()+1);return d.toISOString().slice(0,10);}
  if(/\bhoje\b/.test(t))return h;
  var m=t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if(m){var ano=m[3]?(m[3].length===2?'20'+m[3]:m[3]):h.slice(0,4);
    var iso2=ano+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0');
    if(!m[3]&&iso2<h)iso2=(+ano+1)+iso2.slice(4); // sem ano e já passou: próximo ano
    return iso2;}
  var iso=t.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  return iso?iso[1]:null;
}
function acharCentro(t,tipo){
  if(typeof dados==='undefined'||!dados||!dados.centros)return null;
  var lista=dados.centros.filter(function(c){return c.ativo!==false&&(!tipo||c.tipo===tipo);});
  for(var i=0;i<lista.length;i++){if(t.indexOf(nrm(lista[i].nome))>=0)return lista[i].nome;}
  var apelidos={'uber':'Uber','transporte':'Transporte','almoco':'Almoço','janta':'Janta','lanche':'Lanche',
    'taxa':'Taxas','federacao':'Federação','rifa':'Rifa','ingresso':'Ingressos','doacao':'Doação',
    'material':'Venda de material','patrocinio':'Patrocínio','socio':'Plano de sócios'};
  for(var k in apelidos){if(t.indexOf(k)>=0&&lista.some(function(c){return c.nome===apelidos[k];}))return apelidos[k];}
  return null;
}
function limparDescricao(original,t){
  var d=original
    .replace(/^(por favor\s+)?(mosqueteiro[,!]?\s*)?/i,'')
    .replace(/\b(lanca|lança|registra|cria|criar|adiciona|agenda|programa)\b/i,'')
    .replace(/\b(uma?\s+)?(entrada|saida|saída|despesa|receita|previsao|previsão|conta|tarefa)\b/i,'')
    .replace(/\b(a|de|para)\s+(pagar|receber)\b/i,'')
    .replace(/\b(dia\s+)?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/i,'')
    .replace(/r\$\s*[\d.,]+/i,'').replace(/\b\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\b/,'')
    .replace(/\b(hoje|amanha|amanhã)\b/i,'')
    .replace(/\s+/g,' ').replace(/^[\s:,-]+|[\s:,-]+$/g,'').trim();
  d=d.replace(/^de\s+/i,'');return d?d.charAt(0).toUpperCase()+d.slice(1):'';
}

// Retorna {tipo:'resposta',texto} ou {tipo:'acao',acao:{...},resumo} ou null.
function interpretar(texto){
  var t=nrm(texto);
  if(!t)return null;
  var ehAcao=/\b(lanca|registra|cria|criar|adiciona|agenda|programa|paga|recebe)\b/.test(t);
  if(ehAcao&&/\btarefa\b/.test(t)){
    var descT=limparDescricao(texto,t);
    if(!descT)return{tipo:'resposta',texto:'Qual é a tarefa? Ex.: “cria tarefa cobrar Secullum amanhã”.'};
    return{tipo:'acao',resumo:'Criar tarefa: “'+descT+'”'+(parseData(t)?' · prazo '+dataBR(parseData(t)):''),
      acao:{kind:'tarefa',texto:descT,prazo:parseData(t)}};
  }
  if(ehAcao){
    var valor=parseValor(t);
    var previsao=/\b(previsao|conta|vence|vencimento|programa|agenda)\b/.test(t)||/\ba (pagar|receber)\b/.test(t);
    var entrada=/\b(entrada|receita|receber|recebi)\b/.test(t);
    var saida=/\b(saida|despesa|pagar|paguei|gasto)\b/.test(t);
    if(valor&&(entrada||saida)){
      var tipoLanc=entrada?'entrada':'saida';
      var centro=acharCentro(t,tipoLanc==='entrada'?'receita':'despesa')||
        (tipoLanc==='entrada'?'Outras receitas':'Outras despesas');
      var desc=limparDescricao(texto,t)||centro;
      var data=parseData(t)||hojeISO();
      if(previsao){
        return{tipo:'acao',resumo:'Criar previsão a '+(tipoLanc==='entrada'?'receber':'pagar')+': '+dinheiro(valor)+
          ' · '+desc+' · centro '+centro+' · vencimento '+dataBR(data),
          acao:{kind:'previsao',tipo:tipoLanc==='entrada'?'receber':'pagar',valor:valor,descricao:desc,centro:centro,vencimento:data}};
      }
      return{tipo:'acao',resumo:'Lançar '+tipoLanc+': '+dinheiro(valor)+' · '+desc+' · centro '+centro+' · '+dataBR(data),
        acao:{kind:'lancamento',tipo:tipoLanc,valor:valor,descricao:desc,centro:centro,data:data}};
    }
    if(!valor)return{tipo:'resposta',texto:'Não achei o valor. Ex.: “lança saída de R$ 150 uber hoje” ou “cria conta a pagar R$ 500 federação dia 10/01”.'};
  }
  return null; // leitura/resumo e texto livre: tratados em responder()
}

function responderLeitura(texto){
  var t=nrm(texto),h=hojeISO();
  var E=dados.lancamentos.filter(function(l){return l.tipo==='entrada';});
  var S=dados.lancamentos.filter(function(l){return l.tipo==='saida';});
  var totE=E.reduce(function(a,l){return a+(+l.valor||0);},0);
  var totS=S.reduce(function(a,l){return a+(+l.valor||0);},0);
  if(/\b(saldo|resumo|como (estamos|esta)|situacao)\b/.test(t)){
    var rec=dados.previsao.filter(function(p){return p.status!=='pago'&&p.tipo==='receber';}).reduce(function(a,p){return a+(+p.valor||0);},0);
    var pag=dados.previsao.filter(function(p){return p.status!=='pago'&&p.tipo==='pagar'&&p.valor;}).reduce(function(a,p){return a+(+p.valor||0);},0);
    return 'Saldo dos registros: '+dinheiro(totE-totS)+' (entradas '+dinheiro(totE)+' · saídas '+dinheiro(totS)+'). '+
      'A receber em aberto: '+dinheiro(rec)+' · a pagar (com valor): '+dinheiro(pag)+'.';
  }
  if(/\b(alerta|vencid|vencimento|vence|atrasad)\b/.test(t)){
    var lista=(typeof alertas==='function')?alertas():[];
    if(!lista.length)return 'Nenhum alerta no momento. ✅';
    return lista.slice(0,8).map(function(a){return (a.nivel==='vermelho'?'🔴 ':'🟡 ')+a.texto;}).join('\n')+
      (lista.length>8?'\n…e mais '+(lista.length-8)+' alerta(s) na aba Alertas.':'');
  }
  if(/\bsocio/.test(t)){
    var pagantes=dados.socios.filter(function(s){return (s.pagamentos||[]).length;}).length;
    var mensal=dados.socios.reduce(function(a,s){return a+(+s.mensalidade||0);},0);
    return dados.socios.length+' sócio(s) cadastrado(s), '+pagantes+' com mensalidade registrada. '+
      'Base mensal potencial: '+dinheiro(mensal)+'.';
  }
  if(/\b(patrocin|meta|captacao)\b/.test(t)){
    var contratado=dados.patrocinadores.reduce(function(a,p){return a+(+p.valor||0);},0);
    var meta=dados.metaCaptacao||186000;
    return 'Patrocínio contratado: '+dinheiro(contratado)+' de '+dinheiro(meta)+
      ' ('+(meta?Math.round(contratado/meta*1000)/10:0)+'%) · faltam '+dinheiro(Math.max(0,meta-contratado))+
      ' · '+dados.patrocinadores.length+' patrocinador(es).';
  }
  if(/\btarefa/.test(t)){
    var abertas=dados.tarefas.filter(function(x){return !x.feita;});
    if(!abertas.length)return 'Nenhuma tarefa aberta. ✅';
    return abertas.slice(0,8).map(function(x){return '• '+x.texto+(x.prazo?' ('+dataBR(x.prazo)+')':'');}).join('\n');
  }
  if(/\b(ajuda|comando|o que voce faz|menu)\b/.test(t))return AJUDA;
  return null;
}
var AJUDA='Posso ajudar dentro do app. Exemplos:\n'+
  '• “qual o saldo?” · “alertas” · “sócios” · “meta de patrocínio” · “tarefas”\n'+
  '• “lança saída de R$ 150 uber hoje”\n'+
  '• “lança entrada de R$ 500 doação”\n'+
  '• “cria conta a pagar R$ 1.000 federação dia 10/01”\n'+
  '• “cria tarefa cobrar a Secullum amanhã”\n'+
  'Toda ação pede sua confirmação antes de salvar e fica no histórico do presidente.';

function executar(acao){
  if(acao.kind==='lancamento'){
    dados.lancamentos.push({id:uuid(),tipo:acao.tipo,data:acao.data,descricao:acao.descricao,
      valor:acao.valor,centro:acao.centro,origem:'Assistente Mosqueteiro',destino:'lanc',criadoPor:usuario.id});
  }else if(acao.kind==='previsao'){
    dados.previsao.push({id:uuid(),tipo:acao.tipo,vencimento:acao.vencimento,descricao:acao.descricao,
      valor:acao.valor,centro:acao.centro,origem:'Assistente Mosqueteiro',status:'aberto',criadoPor:usuario.id});
  }else if(acao.kind==='tarefa'){
    dados.tarefas.push({id:uuid(),texto:acao.texto,responsavel:usuario.name,prazo:acao.prazo||'',feita:false});
  }else{throw new Error('ação não permitida');}
  salvar('Assistente Mosqueteiro: ação confirmada.');
}

function registrarPedido(texto,resultado){
  // Auditoria do pedido (tabela assistant_requests). Se ainda não existir, ignora:
  // a ação em si já fica no audit_log pelo trigger do servidor.
  try{sbFetch('/rest/v1/assistant_requests',{method:'POST',headers:{Prefer:'return=minimal'},
    body:JSON.stringify({user_id:usuario.id,actor_name:usuario.name,actor_role:usuario.papel,
      pedido:String(texto).slice(0,500),resultado:String(resultado).slice(0,500)})}).catch(function(){});}catch(e){}
}

async function viaEdgeFunction(texto){
  // IA de verdade roda no servidor (Edge Function); a chave nunca vem ao front.
  // A função só PROPÕE resposta/ação — quem executa é esta tela, após confirmação.
  var r=await sbFetch(EDGE,{method:'POST',body:JSON.stringify({pedido:texto})});
  if(r&&r.acao&&['lancamento','previsao','tarefa'].indexOf(r.acao.kind)>=0)
    return{tipo:'acao',resumo:r.resumo||'Ação proposta pelo assistente',acao:r.acao};
  if(r&&r.resposta)return{tipo:'resposta',texto:r.resposta};
  throw new Error('sem resposta');
}

// ---------- UI ----------
var painel,logEl,inputEl,pendente=null;
function bolha(texto,quem){
  var d=document.createElement('div');d.className='assistBolha '+(quem==='eu'?'eu':'bot');
  d.textContent=texto;logEl.appendChild(d);logEl.scrollTop=logEl.scrollHeight;return d;
}
function pedirConfirmacao(resultado,textoOriginal){
  pendente={acao:resultado.acao,texto:textoOriginal};
  var d=bolha('Confirma? '+resultado.resumo,'bot');
  var botoes=document.createElement('div');botoes.className='assistBotoes';
  var ok=document.createElement('button');ok.textContent='✅ Confirmar';
  var nao=document.createElement('button');nao.className='ghost';nao.textContent='Cancelar';
  ok.onclick=function(){
    botoes.remove();
    try{executar(pendente.acao);bolha('Feito e salvo no servidor. Ficou registrado no histórico. ✅','bot');
      registrarPedido(pendente.texto,'confirmado: '+resultado.resumo);}
    catch(e){bolha('Não consegui executar: '+e.message,'bot');}
    pendente=null;
  };
  nao.onclick=function(){botoes.remove();bolha('Cancelado, nada foi salvo.','bot');
    registrarPedido(textoOriginal,'cancelado pelo usuário');pendente=null;};
  botoes.appendChild(ok);botoes.appendChild(nao);d.appendChild(botoes);
  logEl.scrollTop=logEl.scrollHeight;
}
async function enviar(texto){
  texto=String(texto||'').trim();if(!texto)return;
  bolha(texto,'eu');inputEl.value='';
  var r=interpretar(texto);
  if(r&&r.tipo==='acao')return pedirConfirmacao(r,texto);
  if(r&&r.tipo==='resposta'){bolha(r.texto,'bot');registrarPedido(texto,'orientação');return;}
  var leitura=responderLeitura(texto);
  if(leitura){bolha(leitura,'bot');registrarPedido(texto,'consulta respondida');return;}
  var espera=bolha('Pensando…','bot');
  try{
    var re=await viaEdgeFunction(texto);espera.remove();
    if(re.tipo==='acao')pedirConfirmacao(re,texto);
    else{bolha(re.texto,'bot');registrarPedido(texto,'respondido via Edge Function');}
  }catch(e){
    espera.remove();
    bolha('Ainda não entendi esse pedido aqui dentro. '+AJUDA,'bot');
    registrarPedido(texto,'não compreendido (IA do servidor ainda não ativada)');
  }
}
function montar(){
  if(document.getElementById('assistFab'))return;
  var fab=document.createElement('button');fab.id='assistFab';fab.type='button';
  fab.textContent='🤖 Mosqueteiro';fab.setAttribute('aria-label','Abrir assistente Mosqueteiro');
  painel=document.createElement('section');painel.id='assistPainel';painel.className='hide';
  painel.setAttribute('aria-label','Assistente Mosqueteiro');
  painel.innerHTML='<div class="assistTopo"><b>🤖 Mosqueteiro</b>'+
    '<button type="button" class="ghost small" id="assistFechar" aria-label="Fechar assistente">✕</button></div>'+
    '<div id="assistLog" aria-live="polite"></div>'+
    '<div class="assistChips">'+
    ['Qual o saldo?','Alertas','Meta de patrocínio','Ajuda'].map(function(c){
      return '<button type="button" class="ghost small" data-chip="'+c+'">'+c+'</button>';}).join('')+'</div>'+
    '<form id="assistForm"><input id="assistInput" autocomplete="off" maxlength="300" '+
    'placeholder="Peça algo: lança saída de R$ 150 uber hoje" aria-label="Pedido ao assistente">'+
    '<button type="submit">Enviar</button></form>'+
    '<p class="mut assistNota">Ações só salvam após sua confirmação e ficam no histórico do presidente.</p>';
  document.body.appendChild(fab);document.body.appendChild(painel);
  logEl=painel.querySelector('#assistLog');inputEl=painel.querySelector('#assistInput');
  fab.onclick=function(){
    painel.classList.toggle('hide');
    if(!painel.classList.contains('hide')){
      if(!logEl.children.length)bolha('Fala, '+String(usuario.name||'').split(' ')[0]+'! Peça um resumo ou uma ação. Digite “ajuda” para ver exemplos.','bot');
      inputEl.focus();
    }
  };
  painel.querySelector('#assistFechar').onclick=function(){painel.classList.add('hide');};
  painel.querySelector('#assistForm').onsubmit=function(ev){ev.preventDefault();enviar(inputEl.value);};
  painel.querySelectorAll('[data-chip]').forEach(function(b){b.onclick=function(){enviar(b.dataset.chip);};});
}
function vigiar(){
  var visivel=pronto();
  var fab=document.getElementById('assistFab');
  if(visivel&&!fab)montar();
  if(fab)fab.style.display=visivel?'':'none';
  if(painel&&!visivel)painel.classList.add('hide');
}
setInterval(vigiar,800);vigiar();

if(typeof window!=='undefined')window.__assistenteMosqueteiro={interpretar:interpretar,parseValor:parseValor,parseData:parseData};
})();
