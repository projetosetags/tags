/*=========================================================
410 QUEIMADAS • SINCRONIZAÇÃO DOCUMENTAL GLOBAL V1
Fonte única: vw_queimadas_municipios_resposta + movimentações.
Atualiza cards, filtros, gráfico, tabela-resumo, cores e faixas em todas as abas.
=========================================================*/
(function(){
let QS_BASE=[],QS_MOV=[],QS_ESTADO=[],QS_TIMER=null,QS_CHART=null
const QS_ABAS=['abaExecutivo','abaExecutivoMunicipal','abaEstado','abaPlanejamento','abaMapa','abaSituacao','abaMonitoramento','abaTempoReal','abaTempoRealMunicipio','abaRioMadeira','abaAnalise','abaAuditor']
const QS_CORES={VERDE:'#16a34a',AMARELO:'#facc15',AZUL:'#0284c7',VERMELHO:'#dc2626'}
function qsEsc(v){return String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[s]))}
function qsData(v){if(!v)return'—';let p=String(v).slice(0,10).split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:qsEsc(v)}
function qsNorm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`´]/g,"'").toUpperCase().trim()}
function qsStatus(c){return c==='VERDE'?'PLANO RECEBIDO':c==='AMARELO'?'DILAÇÃO DE PRAZO':c==='AZUL'?'RESPOSTA RECEBIDA / PLANO PENDENTE':'SEM RESPOSTA'}
function qsMovLocal(){return window.QUEIMADAS_DOCUMENTOS_OFICIAIS_2026?.movimentacoes||[]}
function qsMunicipiosLocal(){return window.QUEIMADAS_DOCUMENTOS_OFICIAIS_2026?.municipios||[]}
function qsChaveMov(x){return [qsNorm(x.municipio),String(x.numero_documento||''),String(x.tipo_evento||''),String(x.data_recebimento||x.data_documento||x.data_envio||'').slice(0,10)].join('|')}
function qsMergeMov(lista){
 let map=new Map()
 ;[...(lista||[]),...qsMovLocal()].forEach(x=>{let k=qsChaveMov(x);if(!map.has(k)||x.fonte_local)map.set(k,x)})
 return [...map.values()]
}
function qsAplicarMunicipiosLocais(lista){
 let out=(lista||[]).map(x=>({...x}))
 qsMunicipiosLocal().forEach(l=>{
  let i=out.findIndex(x=>qsNorm(x.municipio)===qsNorm(l.municipio))
  if(i<0){out.push({...l});return}
  let atual=out[i],dAtual=String(atual.ultimo_documento_data||'').slice(0,10),dLocal=String(l.ultimo_documento_data||'').slice(0,10)
  if(!dAtual||dLocal>=dAtual)out[i]={...atual,...l}
 })
 return out
}
function qsRecontarMovimentos(lista){
 return (lista||[]).map(x=>{
  let mov=QS_MOV.filter(m=>qsNorm(m.municipio)===qsNorm(x.municipio))
  return {...x,
   total_reiteracoes:mov.filter(m=>m.tipo_evento==='REITERACAO_TCE').length,
   total_respostas_planos:mov.filter(m=>['RESPOSTA','PLANO_ENVIADO'].includes(m.tipo_evento)).length,
   total_complementacoes:mov.filter(m=>m.tipo_evento==='COMPLEMENTACAO').length
  }
 })
}
function qsStats(){let s={total:QS_BASE.length,verde:0,amarelo:0,azul:0,vermelho:0,reiterados:0,complementados:0,movimentos:QS_MOV.length,ultima:null};QS_BASE.forEach(x=>{let c=String(x.classificacao_cor||'VERMELHO').toLowerCase();if(c==='verde')s.verde++;else if(c==='amarelo')s.amarelo++;else if(c==='azul')s.azul++;else s.vermelho++});s.reiterados=new Set(QS_MOV.filter(x=>x.tipo_evento==='REITERACAO_TCE').map(x=>qsNorm(x.municipio))).size;s.complementados=new Set(QS_MOV.filter(x=>x.tipo_evento==='COMPLEMENTACAO').map(x=>qsNorm(x.municipio))).size;let ds=QS_MOV.map(x=>x.data_recebimento||x.data_envio||x.data_documento).filter(Boolean).sort();s.ultima=ds.at(-1)||null;return s}
function qsCss(){if(document.getElementById('qsGlobalStyle'))return;let s=document.createElement('style');s.id='qsGlobalStyle';s.textContent=`
.qsFaixa{margin:10px 0 14px;border:1px solid #dbe3ef;border-radius:13px;background:#fff;padding:10px 12px;box-shadow:0 5px 16px rgba(15,23,42,.05)}.qsTopo{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:8px}.qsTopo b{font-size:10px;color:#0f2f55}.qsTopo span{font-size:8px;color:#64748b}.qsGrid{display:grid;grid-template-columns:repeat(7,minmax(90px,1fr));gap:7px}.qsK{border:1px solid #e2e8f0;border-radius:9px;padding:7px 8px;background:#f8fafc}.qsK b{display:block;font-size:16px;line-height:1.05;color:#0f172a}.qsK span{font-size:6.7px;font-weight:900;color:#64748b;text-transform:uppercase}.qsBlue{background:#eff6ff!important;border-color:#7dd3fc!important}.qsEstadoNota{margin-top:7px;font-size:8px;color:#475569}.qsResumoTable{width:100%;border-collapse:collapse;font-size:9px}.qsResumoTable th,.qsResumoTable td{border-bottom:1px solid #e2e8f0;padding:7px 8px;text-align:left;vertical-align:top}.qsResumoTable th{background:#f8fafc;color:#334155;position:sticky;top:0}.qsStatus{display:inline-block;border-radius:999px;padding:3px 7px;font-size:7px;font-weight:900}.qsStatus.VERDE{background:#dcfce7;color:#166534}.qsStatus.AMARELO{background:#fef3c7;color:#92400e}.qsStatus.AZUL{background:#e0f2fe;color:#075985}.qsStatus.VERMELHO{background:#fee2e2;color:#991b1b}
/* Timeline: DATA primeiro; MÊS mínimo apenas JAN/FEV/MAR... */
.lt8Grid{grid-template-columns:76px 34px 1.05fr .9fr 1.35fr 1.05fr 1.05fr!important;min-width:1080px!important}.lt8Mes{font-size:7.5px!important;padding:0 2px!important}.lt8Head:nth-child(2){font-size:7px!important;padding:4px 1px!important}
@media(max-width:1100px){.qsGrid{grid-template-columns:repeat(4,1fr)}}@media(max-width:700px){.qsGrid{grid-template-columns:repeat(2,1fr)}}`;document.head.appendChild(s)}
window.corPlanoMunicipio=function(c){return QS_CORES[c]||'#94a3b8'}
function qsFaixa(aba){let st=qsStats(),id=`qs-${aba.id}`,box=document.getElementById(id);if(!box){box=document.createElement('div');box.id=id;box.className='qsFaixa';let t=aba.querySelector('.painelTitulo');if(t)t.insertAdjacentElement('afterend',box);else aba.prepend(box)}let cbm=QS_ESTADO.find(x=>String(x.estado||'').toUpperCase()==='CBMRO'),cbmTxt=cbm?` • CBMRO: ${qsEsc(cbm.iinumerodocenviado||cbm.inumerodocenviado||'documentação registrada')}`:'';box.innerHTML=`<div class="qsTopo"><b>🔄 BASE DOCUMENTAL SINCRONIZADA • MUNICÍPIOS / ESTADO</b><span>Última movimentação municipal: ${qsData(st.ultima)}${cbmTxt}</span></div><div class="qsGrid"><div class="qsK"><b>${st.total}</b><span>Municípios</span></div><div class="qsK"><b>${st.verde}</b><span>Planos recebidos</span></div><div class="qsK"><b>${st.amarelo}</b><span>Dilação</span></div><div class="qsK qsBlue"><b>${st.azul}</b><span>Resposta / plano pendente</span></div><div class="qsK"><b>${st.vermelho}</b><span>Sem resposta</span></div><div class="qsK"><b>${st.reiterados}</b><span>Reiterados</span></div><div class="qsK"><b>${st.movimentos}</b><span>Movimentações documentais</span></div></div>`}
function qsFaixasTodas(){QS_ABAS.forEach(id=>{let a=document.getElementById(id);if(a)qsFaixa(a)})}
function qsFiltrosMunicipais(){let sel=document.getElementById('filtroMunicipioSituacao');if(sel&&!sel.querySelector('option[value="AZUL"]')){let o=document.createElement('option');o.value='AZUL';o.textContent='🔵 RESPOSTA RECEBIDA / PLANO PENDENTE';sel.insertBefore(o,sel.querySelector('option[value="VERMELHO"]'))}let fm=document.querySelector('.filtroMapaMunicipal');if(fm&&!fm.querySelector('[data-qs-azul]')){let b=document.createElement('button');b.className='btnMapaMunicipal';b.dataset.qsAzul='1';b.textContent='🔵 RESPOSTA / PLANO PENDENTE';b.onclick=()=>window.renderMapaPlanosMunicipais?.('AZUL');let vr=[...fm.children].find(x=>(x.textContent||'').includes('SEM RESPOSTA'));fm.insertBefore(b,vr||null)}let leg=document.querySelector('.exec-legenda-municipal');if(leg&&!leg.querySelector('.leg-azul')){let d=document.createElement('div');d.className='leg-azul';d.textContent='🔵 Resposta recebida / Plano pendente';d.style.cssText='color:#075985;font-weight:800';let r=leg.querySelector('.leg-vermelho');leg.insertBefore(d,r||null)}}
function qsKPIsMunicipais(){let b=document.getElementById('painelKPIsMunicipais');if(!b)return;let s=qsStats();b.innerHTML=`<div class="chap-grid"><div class="chap-card"><div class="chap-num">${s.total}</div><div class="chap-label">MUNICÍPIOS</div></div><div class="chap-card"><div class="chap-num" style="color:#16a34a">${s.verde}</div><div class="chap-label">PLANOS RECEBIDOS</div></div><div class="chap-card"><div class="chap-num" style="color:#d97706">${s.amarelo}</div><div class="chap-label">DILAÇÃO</div></div><div class="chap-card"><div class="chap-num" style="color:#0284c7">${s.azul}</div><div class="chap-label">RESPOSTA / PLANO PENDENTE</div></div><div class="chap-card"><div class="chap-num" style="color:#dc2626">${s.vermelho}</div><div class="chap-label">SEM RESPOSTA</div></div><div class="chap-card"><div class="chap-num">${s.reiterados}</div><div class="chap-label">REITERADOS</div></div></div>`}
window.renderTabelaMunicipios=function(){let box=document.getElementById('painelTabelaMunicipios');if(!box)return;let sit=document.getElementById('filtroMunicipioSituacao')?.value||'',q=qsNorm(document.getElementById('buscaMunicipio')?.value||'');let rows=QS_BASE.filter(x=>(!sit||x.classificacao_cor===sit)&&(!q||qsNorm(x.municipio).includes(q)));box.innerHTML=`<div style="max-height:560px;overflow:auto"><table class="qsResumoTable"><thead><tr><th>Município</th><th>Situação atual</th><th>Último documento</th><th>Data</th><th>Reiterações</th><th>Respostas/Planos</th><th>Complementações</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${qsEsc(x.municipio)}</b></td><td><span class="qsStatus ${qsEsc(x.classificacao_cor)}">${qsStatus(x.classificacao_cor)}</span></td><td>${qsEsc(x.ultimo_documento||'—')}${x.ultimo_documento_pagina?`<br><small>pág. ${qsEsc(x.ultimo_documento_pagina)}</small>`:''}</td><td>${qsData(x.ultimo_documento_data)}</td><td>${Number(x.total_reiteracoes||0)||'—'}</td><td>${Number(x.total_respostas_planos||0)||'—'}</td><td>${Number(x.total_complementacoes||0)||'—'}</td></tr>`).join('')}</tbody></table></div>`}
function qsGrafico(){let cv=document.getElementById('graficoMunicipiosResposta');if(!cv||typeof Chart==='undefined')return;let s=qsStats();try{if(QS_CHART)QS_CHART.destroy();let old=Chart.getChart?.(cv);if(old)old.destroy()}catch(_){ }QS_CHART=new Chart(cv,{type:'doughnut',data:{labels:['Planos recebidos','Dilação','Resposta/Plano pendente','Sem resposta'],datasets:[{data:[s.verde,s.amarelo,s.azul,s.vermelho],backgroundColor:[QS_CORES.VERDE,QS_CORES.AMARELO,QS_CORES.AZUL,QS_CORES.VERMELHO],borderColor:'#fff',borderWidth:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'},datalabels:{color:'#111',font:{weight:'bold'},formatter:v=>v||''}}}})}
function qsEstatisticas(){let b=document.getElementById('painelEstatisticasMunicipais');if(!b)return;let s=qsStats();b.innerHTML=`<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px"><div class="qsK"><b>${s.verde+s.azul+s.amarelo}</b><span>Municípios com manifestação</span></div><div class="qsK"><b>${Math.round(((s.verde+s.azul+s.amarelo)/Math.max(1,s.total))*100)}%</b><span>Taxa de manifestação</span></div><div class="qsK"><b>${s.complementados}</b><span>Municípios complementados</span></div><div class="qsK"><b>${s.ultima?qsData(s.ultima):'—'}</b><span>Última movimentação</span></div></div>`}

let qsSipamBusy=false;
async function qsSIPAM(){
 if(qsSipamBusy)return;qsSipamBusy=true;
 try{
 let c=window.clientPublic||window.clientQueimadas||window.client;
 if(!c?.functions?.invoke)throw Error('Cliente de dados indisponível');
 let {data,error}=await c.functions.invoke('sipam-focos-ro',{body:{days:7}});
 if(error||!data?.ok)throw Error(data?.reason||data?.error||error?.message||'Fonte indisponível');
 if(!['LIVE','LIVE_FALLBACK'].includes(data.status)||data.count_period==null)throw Error('Cobertura recente não confirmada pelo serviço');
 window.QS_SIPAM_BETA={...data,consultado_em:new Date().toISOString()};
 try{localStorage.setItem('qsSipamUltimaValida',JSON.stringify(window.QS_SIPAM_BETA))}catch(_){}
 }catch(e){
 let cached=null;try{cached=JSON.parse(localStorage.getItem('qsSipamUltimaValida')||'null')}catch(_){}
 window.QS_SIPAM_BETA={ok:false,status:'INDISPONIVEL',error:String(e.message||e),cache:cached,consultado_em:new Date().toISOString()};
 }finally{qsSipamBusy=false;qsSIPAMCards()}
}
window.atualizarSipamQueimadas=qsSIPAM;
function qsSIPAMCards(){
 let d=window.QS_SIPAM_BETA;if(!d)return;
 let v=d.ok?d:d.cache,events=v?.product==='EVENTOS_DE_FOGO',status=d.ok?(events?'EVENTOS · ALTERNATIVO':'DADOS RECEBIDOS'):(v?'ÚLTIMA CONSULTA VÁLIDA':'INDISPONÍVEL');
 let alvos=['abaMonitoramento','abaSituacao','abaTempoReal','abaExecutivo'];
 alvos.forEach(id=>{let a=document.getElementById(id);if(!a)return;let box=a.querySelector('.qsSipamBeta');if(!box){box=document.createElement('div');box.className='cardExecutivo qsSipamBeta';let t=a.querySelector('.painelTitulo');if(t)t.insertAdjacentElement('afterend',box);else a.prepend(box)}
 const fmt=x=>x==null?'Não disponível':Number(x).toLocaleString('pt-BR');
 const date=x=>x?new Date(x).toLocaleString('pt-BR',{timeZone:'America/Porto_Velho'}):'Não disponível';
 box.innerHTML=`<h2>🛰️ CENSIPAM/SIPAM • ${events?'EVENTOS DE FOGO':'FOCOS DE CALOR DE BAIXA LATÊNCIA (BETA)'}</h2><div class="qsGrid" style="grid-template-columns:repeat(auto-fit,minmax(125px,1fr))"><div class="qsK"><b>${fmt(v?.count_period)}</b><span>${events?'Eventos de fogo':'Focos'} • ${v?.period?.start?qsData(v.period.start)+' a '+qsData(v.period.end):'últimos 7 dias'}</span></div><div class="qsK"><b style="font-size:13px">${qsEsc(date(v?.latest_detection))}</b><span>Última detecção</span></div><div class="qsK"><b style="font-size:13px">${qsEsc(events?'Produto multissensor':(v?.satellites||[]).join(' / ')||'Não informado')}</b><span>Satélites identificados</span></div><div class="qsK"><b style="font-size:13px;color:${d.ok?'#166534':'#92400e'}">${status}</b><span>Status</span></div></div><p style="font-size:12px;line-height:1.5;color:#475569">${d.ok?'Resposta recebida do serviço; cobertura sujeita às limitações do produto.':'Consulta atual indisponível. '+(v?'Dados anteriores, não representam os últimos sete dias atuais.':'Não há dados válidos armazenados neste navegador.')}${events?' Eventos consolidados não equivalem a focos.':''}<br>Consulta: ${qsEsc(date(d.consultado_em))}${v&&!d.ok?'<br>Consulta anterior: '+qsEsc(date(v.consultado_em)):''}</p><button type="button" onclick="atualizarSipamQueimadas()" style="padding:9px 13px;border-radius:8px;border:1px solid #64748b;background:#fff;color:#0f172a;font-weight:bold">↻ Atualizar CENSIPAM</button><div class="fonte-card">Fonte: <a href="https://panorama.sipam.gov.br/geoserver/painel_do_fogo/wfs?service=WFS&amp;request=GetCapabilities" target="_blank" rel="noopener noreferrer">CENSIPAM • Painel do Fogo / WFS</a>. Não substitui a série INPE.</div>`;
 });
}
async function qsCarregar(){let c=window.clientQueimadas||window.client;if(!c)return;try{let p1=c.from('vw_queimadas_municipios_resposta').select('*').order('municipio'),p2=c.from('queimadas_municipios_movimentacoes').select('*').order('municipio').order('ordem'),p3=c.from('queimadas_estado_oficio').select('*').order('id');let[{data:b,error:e1},{data:m,error:e2},{data:est,error:e3}]=await Promise.all([p1,p2,p3]);if(e1)throw e1;if(e2)throw e2;if(e3)console.warn('Estado:',e3);QS_MOV=qsMergeMov(m||[]);QS_BASE=qsRecontarMovimentos(qsAplicarMunicipiosLocais(b||[]));QS_ESTADO=est||[];window.QUEIMADAS_BASE_MUNICIPAL_ATUAL={municipios:QS_BASE,movimentacoes:QS_MOV,estado:QS_ESTADO,atualizado_em:new Date().toISOString()};qsFaixasTodas();qsFiltrosMunicipais();qsKPIsMunicipais();window.renderTabelaMunicipios?.();qsGrafico();qsEstatisticas();if(typeof window.renderMapaPlanosMunicipais==='function'){let aba=document.getElementById('abaExecutivoMunicipal');if(aba&&!aba.classList.contains('hidden'))setTimeout(()=>window.renderMapaPlanosMunicipais('TODOS'),180)}if(typeof window.renderLinhaTempoMunicipalVertical==='function')setTimeout(()=>window.renderLinhaTempoMunicipalVertical(),240);document.dispatchEvent(new CustomEvent('queimadas:documentos-sincronizados',{detail:window.QUEIMADAS_BASE_MUNICIPAL_ATUAL}))}catch(e){console.warn('Sincronização documental global:',e)}}
function qsAgendar(){[200,900,2200].forEach(t=>setTimeout(qsCarregar,t));setTimeout(qsSIPAM,2600);if(QS_TIMER)clearInterval(QS_TIMER);QS_TIMER=setInterval(()=>{qsCarregar();qsSIPAM()},300000)}
qsCss();document.addEventListener('click',e=>{if(e.target?.classList?.contains('btnAbaQueimadas')||String(e.target?.id||'').startsWith('btnAba'))setTimeout(()=>{qsFaixasTodas();qsFiltrosMunicipais();qsKPIsMunicipais();qsGrafico();qsEstatisticas();qsSIPAMCards()},450)});window.addEventListener('load',qsAgendar);setTimeout(qsAgendar,1500);window.atualizarTudoQueimadas=async function(){await qsCarregar();await qsSIPAM();return window.QUEIMADAS_BASE_MUNICIPAL_ATUAL}
})();