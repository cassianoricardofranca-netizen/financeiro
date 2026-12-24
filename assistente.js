// Mosqueteiro dentro do app — assistente de comandos do Financeiro CECB.
// Segurança: nenhuma chave de IA no front. Comandos conhecidos são interpretados
// localmente; texto livre tenta a Edge Function `mosqueteiro-assistente` no
// Supabase (chave só no servidor). Toda ação de escrita exige confirmação do
// usuário na tela e salva pelo fluxo normal do app (RLS + auditoria por trigger).
(function(){
'use strict';
var EDGE='/functions/v1/mosqueteiro-assistente';

function pronto(){try{return typeof usuario!=='undefined'&&usuario&&(usuario.papel==='presidente'||usuario.papel==='admin')&&typeof dados!=='undefined'&&dados;}catch(e){return false;}}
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
function parseValorExtenso(t){
  var nums={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,duzentas:200,trezentos:300,trezentas:300,quatrocentos:400,quatrocentas:400,quinhentos:500,quinhentas:500,seiscentos:600,seiscentas:600,setecentos:700,setecentas:700,oitocentos:800,oitocentas:800,novecentos:900,novecentas:900};
  var m=t.match(/\b((?:[a-z]+\s+e\s+|[a-z]+\s+){0,8}?)(reais|real)\b/); if(!m)return null;
  var palavras=m[1].trim().split(/\s+/).filter(function(x){return x!=='e';});
  var total=0,atual=0,achou=false;
  for(var i=0;i<palavras.length;i++){var w=palavras[i];
    if(w==='mil'){atual=(atual||1)*1000;total+=atual;atual=0;achou=true;}
    else if(nums[w]!==undefined){atual+=nums[w];achou=true;}
    else if(achou)break;
  }
  total+=atual;
  var cents=t.match(/\be\s+([a-z ]+?)\s+centavos?\b/);
  if(cents){var cp=cents[1].split(/\s+/).filter(function(x){return x!=='e';}),cv=0;
    cp.forEach(function(w){if(nums[w]!==undefined)cv+=nums[w];}); if(cv>0&&cv<100)total+=cv/100;}
  return achou&&total>0?Math.round(total*100)/100:null;
}
function parseData(t){
  var h=hojeISO();
  var rel=t.match(/\b(anteontem|ontem|amanha|depois de amanha)\b/);
  if(rel){var dd=new Date(h+'T12:00:00');dd.setDate(dd.getDate()+({'anteontem':-2,'ontem':-1,'amanha':1,'depois de amanha':2}[rel[1]]));return dd.toISOString().slice(0,10);}
  if(/\bhoje\b/.test(t))return h;
  var m=t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if(m){var ano=m[3]?(m[3].length===2?'20'+m[3]:m[3]):h.slice(0,4);
    var iso2=ano+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0');
    if(!m[3]&&iso2<h)iso2=(+ano+1)+iso2.slice(4); // sem ano e já passou: próximo ano
    return iso2;}
  var iso=t.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if(iso)return iso[1];
  var dia=t.match(/\bdia\s+(\d{1,2})\b/);
  if(dia){var base=new Date(h+'T12:00:00');var alvo=new Date(base.getFullYear(),base.getMonth(),Math.min(31,+dia[1]));
    if(alvo<base)alvo.setMonth(alvo.getMonth()+1);return alvo.toISOString().slice(0,10);}
  return null;
}
function acharCentro(t,tipo){
  if(typeof dados==='undefined'||!dados||!dados.centros)return null;
  var lista=dados.centros.filter(function(c){return c.ativo!==false&&(!tipo||c.tipo===tipo);});
  for(var i=0;i<lista.length;i++){if(t.indexOf(nrm(lista[i].nome))>=0)return lista[i].nome;}
  var apelidos={'uber':'Uber','transporte':'Transporte','almoco':'Almoço','janta':'Janta','lanche':'Lanche',
    'taxa':'Taxas','federacao':'Federação','rifa':'Rifa','ingresso':'Ingressos','doacao':'Doação',
    'material':'Venda de material','camisa':'Venda de material','patrocinio':'Patrocínio','socio':'Plano de sócios','mensalidade':'Plano de sócios','combustivel':'Transporte','gasolina':'Transporte','onibus':'Transporte','arbitragem':'Despesas de jogo','ginasio':'Despesas de jogo','uniforme':'Uniformes/material','bola':'Uniformes/material'};
  for(var k in apelidos){if(t.indexOf(k)>=0&&lista.some(function(c){return c.nome===apelidos[k];}))return apelidos[k];}
  return null;
}
function limparDescricao(original,t){
  var d=original
    .replace(/^(por favor\s+)?(mosqueteiro[,!]?\s*)?/i,'')
    .replace(/\b(lanca|lança|registra|cria|criar|adiciona|agenda|programa|paguei|recebi|gastei|comprei|vendi)\b/i,'')
    .replace(/\b(uma?\s+)?(entrada|saida|saída|despesa|receita|previsao|previsão|conta|tarefa)\b/i,'')
    .replace(/\b(a|de|para)\s+(pagar|receber)\b/i,'')
    .replace(/\b(dia\s+)?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/i,'')
    .replace(/r\$\s*[\d.,]+/i,'').replace(/\b\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\b/,'')
    .replace(/\b(hoje|ontem|anteontem|amanha|amanhã|depois de amanhã)\b/gi,'')
    .replace(/\b(?:[a-záéíóúâêôãõç]+\s+e\s+|[a-záéíóúâêôãõç]+\s+){0,8}?(reais|real)(\s+e\s+[a-záéíóúâêôãõç ]+?\s+centavos?)?\b/i,'')
    .replace(/\b(no|via|por)\s+(pix|cart[aã]o|dinheiro|boleto|transfer[eê]ncia)\b/i,'')
    .replace(/\b(dia\s+\d{1,2})\b/i,'')
    .replace(/\s+/g,' ').replace(/^[\s:,-]+|[\s:,-]+$/g,'').trim();
  d=d.replace(/^de\s+/i,'');return d?d.charAt(0).toUpperCase()+d.slice(1):'';
}

// Retorna {tipo:'resposta',texto} ou {tipo:'acao',acao:{...},resumo} ou null.
function interpretar(texto){
  var t=nrm(texto);
  if(!t)return null;
  var ehAcao=/\b(lanca|registra|cria|criar|adiciona|agenda|programa|paga|recebe|paguei|recebi|gastei|comprei|vendi)\b/.test(t);
  if(ehAcao&&/\btarefa\b/.test(t)){
    var descT=limparDescricao(texto,t);
    if(!descT)return{tipo:'resposta',texto:'Qual é a tarefa? Ex.: “cria tarefa cobrar Secullum amanhã”.'};
    return{tipo:'acao',resumo:'Criar tarefa: “'+descT+'”'+(parseData(t)?' · prazo '+dataBR(parseData(t)):''),
      acao:{kind:'tarefa',texto:descT,prazo:parseData(t)}};
  }
  if(ehAcao){
    var valor=parseValor(t)||parseValorExtenso(t);
    var previsao=/\b(previsao|conta|vence|vencimento|programa|agenda)\b/.test(t)||/\ba (pagar|receber)\b/.test(t);
    var entrada=/\b(entrada|receita|receber|recebi|vendi)\b/.test(t);
    var saida=/\b(saida|despesa|pagar|paguei|gasto|gastei|comprei)\b/.test(t);
    if(valor&&(entrada||saida)){
      var tipoLanc=entrada?'entrada':'saida';
      var centro=acharCentro(t,tipoLanc==='entrada'?'receita':'despesa')||
        (tipoLanc==='entrada'?'Outras receitas':'Outras despesas');
      var desc=limparDescricao(texto,t)||centro;
      var data=parseData(t)||hojeISO();
      var forma=(t.match(/\b(pix|cartao|dinheiro|boleto|transferencia)\b/)||[])[1]||'';
      forma=forma?({pix:'Pix',cartao:'Cartão',dinheiro:'Dinheiro',boleto:'Boleto',transferencia:'Transferência'}[forma]):'';
      if(previsao){
        return{tipo:'acao',resumo:'Criar previsão a '+(tipoLanc==='entrada'?'receber':'pagar')+': '+dinheiro(valor)+
          ' · '+desc+' · centro '+centro+' · vencimento '+dataBR(data),
          acao:{kind:'previsao',tipo:tipoLanc==='entrada'?'receber':'pagar',valor:valor,descricao:desc,centro:centro,vencimento:data,forma:forma}};
      }
      return{tipo:'acao',resumo:'Lançar '+tipoLanc+': '+dinheiro(valor)+' · '+desc+' · centro '+centro+' · '+dataBR(data),
        acao:{kind:'lancamento',tipo:tipoLanc,valor:valor,descricao:desc,centro:centro,data:data,forma:forma}};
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
  '• Por voz: toque no 🎙️, fale “paguei cento e cinquenta reais de uber ontem no Pix”, confira o texto e envie.\n'+
  'Toda ação pede sua confirmação antes de salvar e fica no histórico do presidente.';

function executar(acao){
  if(!pronto())throw new Error('somente presidente/admin pode lançar pelo Mosqueteiro');
  if(acao.kind==='lancamento'){
    dados.lancamentos.push({id:uuid(),tipo:acao.tipo,data:acao.data,descricao:acao.descricao,
      valor:acao.valor,centro:acao.centro,origem:'Assistente Mosqueteiro'+(acao.forma?' · '+acao.forma:''),destino:'lanc',criadoPor:usuario.id});
  }else if(acao.kind==='previsao'){
    dados.previsao.push({id:uuid(),tipo:acao.tipo,vencimento:acao.vencimento,descricao:acao.descricao,
      valor:acao.valor,centro:acao.centro,origem:'Assistente Mosqueteiro'+(acao.forma?' · '+acao.forma:''),status:'aberto',criadoPor:usuario.id});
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
  var a=resultado.acao;
  var d=bolha('Confira antes de salvar: '+resultado.resumo,'bot');
  if(a.kind==='lancamento'||a.kind==='previsao'){
    var dup=(dados.lancamentos||[]).some(function(l){return a.kind==='lancamento'&&l.tipo===a.tipo&&Math.abs((+l.valor||0)-a.valor)<0.005&&l.data===a.data&&nrm(l.descricao)===nrm(a.descricao);});
    if(dup)bolha('⚠️ Já existe lançamento igual (tipo, valor, data e descrição). Confirme só se não for duplicidade.','bot');
    var form=document.createElement('div');form.className='assistEditar';
    var centros=(dados.centros||[]).filter(function(c){return c.ativo!==false;});
    form.innerHTML=
      '<label>Tipo<select data-f="tipo">'+
        (a.kind==='lancamento'
          ?'<option value="entrada">Entrada</option><option value="saida">Saída</option>'
          :'<option value="receber">A receber</option><option value="pagar">A pagar</option>')+'</select></label>'+
      '<label>Valor (R$)<input data-f="valor" inputmode="decimal"></label>'+
      '<label>'+(a.kind==='lancamento'?'Data':'Vencimento')+'<input data-f="data" type="date"></label>'+
      '<label>Centro<select data-f="centro">'+centros.map(function(c){
        var o=document.createElement('option');o.value=c.nome;o.textContent=c.nome+' ('+c.tipo+')';return o.outerHTML;}).join('')+'</select></label>'+
      '<label>Descrição<input data-f="descricao" maxlength="180"></label>'+
      '<label>Forma<select data-f="forma"><option value="">Não informada</option><option>Pix</option><option>Cartão</option><option>Dinheiro</option><option>Boleto</option><option>Transferência</option></select></label>';
    form.querySelector('[data-f=tipo]').value=a.tipo;
    form.querySelector('[data-f=valor]').value=String(a.valor).replace('.',',');
    form.querySelector('[data-f=data]').value=a.kind==='lancamento'?a.data:a.vencimento;
    form.querySelector('[data-f=centro]').value=a.centro;
    form.querySelector('[data-f=descricao]').value=a.descricao;
    form.querySelector('[data-f=forma]').value=a.forma||'';
    d.appendChild(form);pendente.form=form;
  }
  var botoes=document.createElement('div');botoes.className='assistBotoes';
  var ok=document.createElement('button');ok.textContent='✅ Confirmar lançamento';
  var nao=document.createElement('button');nao.className='ghost';nao.textContent='Cancelar';
  ok.onclick=function(){
    try{
      if(pendente.form){
        var f=pendente.form,valor=parseValor(f.querySelector('[data-f=valor]').value);
        if(!valor)throw new Error('informe um valor maior que zero');
        var desc=f.querySelector('[data-f=descricao]').value.trim();
        if(!desc)throw new Error('informe a descrição');
        var data=f.querySelector('[data-f=data]').value;
        if(!data)throw new Error('informe a data');
        pendente.acao.tipo=f.querySelector('[data-f=tipo]').value;
        pendente.acao.valor=valor;pendente.acao.descricao=desc;
        pendente.acao.centro=f.querySelector('[data-f=centro]').value;
        pendente.acao.forma=f.querySelector('[data-f=forma]').value;
        if(pendente.acao.kind==='lancamento')pendente.acao.data=data;else pendente.acao.vencimento=data;
      }
      botoes.remove();executar(pendente.acao);
      bolha('Feito e salvo no servidor. Ficou registrado no histórico. ✅','bot');
      registrarPedido(pendente.texto,'confirmado: '+resultado.resumo);
    }catch(e){bolha('Não consegui executar: '+e.message,'bot');}
    pendente=null;
  };
  nao.onclick=function(){botoes.remove();if(pendente&&pendente.form)pendente.form.remove();
    bolha('Cancelado, nada foi salvo.','bot');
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
     '<form id="assistForm"><textarea id="assistInput" rows="2" autocomplete="off" maxlength="500" '+
    'placeholder="Digite ou fale: paguei R$ 150 de uber ontem no Pix" aria-label="Pedido ao assistente"></textarea>'+
    '<button type="button" class="ghost" id="assistVoz" aria-label="Falar com o Mosqueteiro" title="Mensagem de voz">🎙️</button>'+
    '<button type="submit">Enviar</button></form>'+
    '<p class="mut assistNota" id="assistVozStatus" aria-live="polite"></p>'+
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
  var vozBtn=painel.querySelector('#assistVoz'),vozStatus=painel.querySelector('#assistVozStatus');
  var Reconhecimento=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Reconhecimento){
    vozBtn.disabled=true;vozBtn.title='Voz não suportada neste navegador';
    vozStatus.textContent='🎙️ Voz não suportada aqui: use o microfone do teclado do celular ou digite o pedido.';
  }else{
    var rec=null,ouvindo=false;
    vozBtn.onclick=function(){
      if(ouvindo&&rec){rec.stop();return;}
      rec=new Reconhecimento();rec.lang='pt-BR';rec.interimResults=true;rec.continuous=false;
      var base=inputEl.value.trim();
      rec.onstart=function(){ouvindo=true;vozBtn.textContent='⏹️';vozBtn.classList.add('ouvindo');
        vozStatus.textContent='🎙️ Ouvindo… fale o lançamento. Ao terminar, confira o texto e toque em Enviar.';};
      rec.onresult=function(ev){
        var txt='';for(var i=0;i<ev.results.length;i++)txt+=ev.results[i][0].transcript;
        inputEl.value=(base?base+' ':'')+txt.trim();inputEl.focus();
      };
      rec.onerror=function(ev){
        vozStatus.textContent=ev.error==='not-allowed'
          ?'Microfone bloqueado: permita o microfone para este site ou use o microfone do teclado.'
          :'Não consegui ouvir ('+ev.error+'). Tente de novo ou digite.';
      };
      rec.onend=function(){ouvindo=false;vozBtn.textContent='🎙️';vozBtn.classList.remove('ouvindo');
        if(inputEl.value.trim())vozStatus.textContent='Texto da voz pronto para conferir. Nada é lançado até você enviar e confirmar.';};
      try{rec.start();}catch(e){vozStatus.textContent='Não consegui abrir o microfone. Tente de novo ou digite.';}
    };
  }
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

if(typeof window!=='undefined')window.__assistenteMosqueteiro={interpretar:interpretar,parseValor:parseValor,parseValorExtenso:parseValorExtenso,parseData:parseData};
})();
