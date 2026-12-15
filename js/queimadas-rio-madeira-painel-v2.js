/*=========================================================
RIO MADEIRA • PAINEL V3 • 06/10/2026
Carregamento autônomo e sincronizado com Supabase
=========================================================*/
(function(){
'use strict';

const RM3={
  dados:[],ciclos:[],cheias:[],secas:[],curva:[],chuvas:[],
  carregado:false,carregando:false,
  graficoHistorico:null,graficoExtremos:null,graficoChuva:null,graficoBacias:null,
  arquivoDados:null,periodoChuva:'30',timer:null
};

const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
const num=v=>{if(v==null||v==='')return null;const n=Number(v);return Number.isFinite(n)?n:null};
const br=v=>{if(!v)return'—';const p=String(v).slice(0,10).split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:String(v)};
const fmt=(v,d=2)=>{const n=num(v);return n===null?'—':n.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})};
const client=()=>window.clientPublic||window.client||window.supabaseClient||null;

function css(){
  if(document.getElementById('rm3-css'))return;
  const s=document.createElement('style');s.id='rm3-css';s.textContent=`
  #abaRioMadeira .rm3-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px 0 14px;padding:12px 14px;border:1px solid #bae6fd;background:#f0f9ff;border-radius:12px;color:#0c4a6e;font-size:11px}
  #abaRioMadeira .rm3-toolbar button{border:0;border-radius:9px;padding:9px 13px;background:#0369a1;color:#fff;font-weight:900;cursor:pointer}
  #abaRioMadeira .rm3-status{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
  #abaRioMadeira .rm3-pill{display:inline-flex;padding:5px 9px;border-radius:999px;background:#e0f2fe;color:#075985;font-weight:900;font-size:9px}
  #abaRioMadeira .rm3-loading{padding:14px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;font-weight:900}
  #abaRioMadeira .rm3-erro{padding:14px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-weight:900}
  #abaRioMadeira .rm3-chuva-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px;margin:12px 0}
  #abaRioMadeira .rm3-chuva-card{min-width:0;background:linear-gradient(145deg,#fff,#f4faff);border:1px solid #dbeafe;border-radius:13px;padding:12px;box-shadow:0 3px 12px rgba(15,23,42,.04)}
  #abaRioMadeira .rm3-chuva-card span{display:block;font-size:9px;font-weight:900;color:#64748b;text-transform:uppercase;letter-spacing:.04em}
  #abaRioMadeira .rm3-chuva-card b{display:block;font-size:18px;margin-top:5px;color:#0f172a;line-height:1.2}
  #abaRioMadeira .rm3-chuva-card small{display:block;color:#64748b;font-size:10px;margin-top:4px}
  #abaRioMadeira .rm3-chuva-intro{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:11px 13px;border:1px solid #bae6fd;background:#f0f9ff;border-radius:11px;color:#0c4a6e;font-size:11px;line-height:1.45}
  #abaRioMadeira .rm3-chuva-intro select{border:1px solid #bae6fd;border-radius:8px;padding:8px;background:#fff;color:#0c4a6e;font-weight:800}
  #abaRioMadeira .rm3-chart-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(260px,1fr);gap:12px;margin:12px 0}
  #abaRioMadeira .rm3-chart-card{min-width:0;border:1px solid #e2e8f0;border-radius:12px;background:#fff;padding:10px}
  #abaRioMadeira .rm3-chart-title{font-size:11px;font-weight:900;color:#334155;margin:0 0 4px}
  #abaRioMadeira .rm3-chart{height:250px;margin:6px 0}
  #abaRioMadeira .rm3-chart-short{height:250px;margin:6px 0}
  #abaRioMadeira .rm3-wrap{overflow:auto;max-height:430px;border:1px solid #e2e8f0;border-radius:10px}
  #abaRioMadeira .rm3-table{width:100%;border-collapse:collapse;font-size:11px}
  #abaRioMadeira .rm3-table th{position:sticky;top:0;background:#0f172a;color:#fff;padding:8px;text-align:center}
  #abaRioMadeira .rm3-table td{padding:7px 8px;border-bottom:1px solid #e2e8f0;text-align:right}
  #abaRioMadeira .rm3-table td:first-child{text-align:left;font-weight:800}
  #abaRioMadeira .rm3-neg{color:#b91c1c}.rm3-pos{color:#047857}
  #abaRioMadeira .rm3-aviso{padding:10px 12px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:10px;font-weight:800;margin-top:10px}
  @media(max-width:900px){#abaRioMadeira .rm3-chuva-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#abaRioMadeira .rm3-chart-grid{grid-template-columns:1fr}#abaRioMadeira .rm3-toolbar{align-items:flex-start;flex-direction:column}}
  @media(max-width:480px){#abaRioMadeira .rm3-chuva-grid{grid-template-columns:1fr 1fr}#abaRioMadeira .rm3-chuva-card b{font-size:16px}#abaRioMadeira .rm3-chart{height:220px}}
  `;document.head.appendChild(s);
}

async function todos(tabela,colunas,ordem){
  const c=client(); if(!c)throw new Error('Cliente Supabase não encontrado');
  const out=[];
  for(let ini=0;ini<100000;ini+=1000){
    let q=c.from(tabela).select(colunas);
    if(ordem)q=q.order(ordem,{ascending:true});
    const{data,error}=await q.range(ini,ini+999);
    if(error)throw error;
    const lote=data||[];out.push(...lote);
    if(lote.length<1000)break;
  }
  return out;
}

function cicloMaisRecente(){
  return [...new Set(RM3.ciclos.map(x=>x.ciclo_hidrologico).filter(Boolean))]
    .sort((a,b)=>String(b).localeCompare(String(a)))[0]||'';
}

function dataDoDiaCiclo(d,ciclo){
  const ano=Number(String(ciclo||'').slice(0,4));
  if(!ano||!Number.isFinite(Number(d)))return String(d??'');
  const dt=new Date(Date.UTC(ano,9,1));dt.setUTCDate(dt.getUTCDate()+Number(d)-1);
  return`${String(dt.getUTCDate()).padStart(2,'0')}/${String(dt.getUTCMonth()+1).padStart(2,'0')}`;
}

function sincronizarGlobais(){
  window.RM_DADOS=RM3.dados;
  window.RM_CICLOS=RM3.ciclos;
  window.RM_CHEIAS=RM3.cheias;
  window.RM_SECAS=RM3.secas;
  window.RM_CURVA=RM3.curva;
  window.RM_CHUVAS=RM3.chuvas;
  window.RM_CARREGADO=RM3.carregado;
}

function preencherFiltros(){
  const ciclos=[...new Set(RM3.ciclos.map(x=>x.ciclo_hidrologico).filter(Boolean))].sort((a,b)=>String(b).localeCompare(String(a)));
  const atual=document.getElementById('rmCicloAtual'),comp=document.getElementById('rmCicloComparacao'),tab=document.getElementById('rmFiltroCicloTabela');
  let sel=atual?.value;if(!ciclos.includes(sel))sel=ciclos[0]||'';
  if(atual)atual.innerHTML=ciclos.map(c=>`<option value="${esc(c)}"${c===sel?' selected':''}>CICLO ${esc(c)}</option>`).join('');
  if(comp){const anterior=comp.value;comp.innerHTML='<option value="">COMPARAR COM...</option>'+ciclos.filter(c=>c!==sel).map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');if(ciclos.includes(anterior)&&anterior!==sel)comp.value=anterior}
  if(tab){const anterior=tab.value;tab.innerHTML=ciclos.map(c=>`<option value="${esc(c)}"${c===(anterior||sel)?' selected':''}>${esc(c)}</option>`).join('')}
}

function renderToolbar(){
  const aba=document.getElementById('abaRioMadeira');if(!aba)return;
  let bar=document.getElementById('rm3Toolbar');if(!bar){bar=document.createElement('div');bar.id='rm3Toolbar';bar.className='rm3-toolbar';(aba.querySelector('.painelTitulo')||aba.firstElementChild)?.insertAdjacentElement('afterend',bar);if(!bar.isConnected)aba.prepend(bar)}
  const u=[...RM3.dados].filter(x=>x.data).sort((a,b)=>String(b.data).localeCompare(String(a.data)))[0];
  const ch=[...RM3.chuvas].sort((a,b)=>String(b.data).localeCompare(String(a.data)))[0];
  bar.innerHTML=`<div><b>🌊 BASE HIDROLÓGICA SINCRONIZADA</b><div class="rm3-status"><span class="rm3-pill">Nível: ${br(u?.data)} • ${fmt(u?.nivel_m,2)} m</span><span class="rm3-pill">Chuva GPM2: até ${br(ch?.data)}</span><span class="rm3-pill">${RM3.ciclos.length} ciclos históricos</span><span class="rm3-pill">${RM3.dados.length.toLocaleString('pt-BR')} registros</span></div></div><button type="button" onclick="carregarRioMadeira(true)">↻ ATUALIZAR PAINEL</button>`;
}

function renderKPIs(){
  const d=[...RM3.dados].filter(x=>x.data).sort((a,b)=>String(a.data).localeCompare(String(b.data))),u=d.at(-1),ant=d.at(-2);
  const nv=num(u?.nivel_m),na=num(ant?.nivel_m),v=nv!==null&&na!==null?nv-na:null,cheia=RM3.cheias[0],seca=RM3.secas[0];
  let e=document.getElementById('rmNivelAtual');if(e)e.innerHTML=`${nv===null?'—':fmt(nv,2)+' m'}<small class="rmKpiData">${br(u?.data)}</small>`;
  e=document.getElementById('rmVariacao24h');if(e)e.innerHTML=v===null?'—':`<span class="${v<0?'rm3-neg':v>0?'rm3-pos':''}">${v>0?'+':''}${fmt(v,2)} m</span><small class="rmKpiData">último intervalo disponível</small>`;
  e=document.getElementById('rmCheiaHistorica');if(e)e.innerHTML=`${cheia?.nivel_m==null?'—':fmt(cheia.nivel_m,2)+' m'}<small class="rmKpiData">${br(cheia?.data)}</small>`;
  e=document.getElementById('rmSecaHistorica');if(e)e.innerHTML=`${seca?.nivel_m==null?'—':fmt(seca.nivel_m,3)+' m'}<small class="rmKpiData">${br(seca?.data)}</small>`;
  e=document.getElementById('rmCiclosHistoricos');if(e)e.textContent=RM3.ciclos.length;
}

function renderRanking(){
  const monta=lista=>`<div class="tabelaMunicipiosWrap"><table class="tabelaMunicipios"><thead><tr><th>#</th><th>CICLO</th><th>DATA</th><th>NÍVEL</th></tr></thead><tbody>${lista.slice(0,10).map((x,i)=>`<tr><td><b>${i+1}</b></td><td>${esc(x.ciclo_hidrologico||'—')}</td><td>${br(x.data)}</td><td><b>${fmt(x.nivel_m,3)} m</b></td></tr>`).join('')||'<tr><td colspan="4">Sem dados.</td></tr>'}</tbody></table></div>`;
  const a=document.getElementById('painelRioMadeiraCheias'),b=document.getElementById('painelRioMadeiraSecas');if(a)a.innerHTML=monta(RM3.cheias);if(b)b.innerHTML=monta(RM3.secas);
}

function renderSituacao(){
  const box=document.getElementById('painelRioMadeiraSituacao');if(!box)return;
  const ciclo=document.getElementById('rmCicloAtual')?.value||cicloMaisRecente();
  const dados=RM3.dados.filter(x=>x.ciclo_hidrologico===ciclo).sort((a,b)=>String(a.data).localeCompare(String(b.data))),u=dados.at(-1);
  if(!u){box.innerHTML='<div class="rm3-erro">Sem dados para o ciclo selecionado.</div>';return}
  const h=RM3.curva.find(x=>Number(x.dia_ciclo)===Number(u.dia_ciclo));
  const n=num(u.nivel_cm),m=num(h?.media_cm),p10=num(h?.p10_cm),p90=num(h?.p90_cm);
  let texto='SEM REFERÊNCIA HISTÓRICA',classe='rmNeutro';
  if(n!==null&&p10!==null&&n<=p10){texto='MUITO ABAIXO DO PADRÃO HISTÓRICO';classe='rmSeca'}
  else if(n!==null&&p90!==null&&n>=p90){texto='MUITO ACIMA DO PADRÃO HISTÓRICO';classe='rmCheia'}
  else if(n!==null&&m!==null&&n<m){texto='ABAIXO DA MÉDIA HISTÓRICA';classe='rmAtencao'}
  else if(n!==null&&m!==null){texto='DENTRO/ACIMA DA MÉDIA HISTÓRICA';classe='rmNormal'}
  const dif=n!==null&&m!==null?(n-m)/100:null;
  box.innerHTML=`<div style="margin-bottom:10px;padding:9px 12px;border:1px solid #bfdbfe;border-radius:9px;background:#eff6ff;font-size:11px;font-weight:800">Série de nível: <b>ANA/CPRM-REPO</b> • análise/gráficos: <b>CENSIPAM/NUHIDRO CR-PV</b> • base até <b>${br(u.data)}</b></div><div class="rmSituacao ${classe}"><div class="rmSituacaoTitulo">${texto}</div><div class="rmSituacaoNivel">${fmt(u.nivel_m,2)} m</div><div class="rmSituacaoData">${br(u.data)} • ciclo ${esc(ciclo)}</div></div><div class="rmResumoGrid"><div><span>Média histórica do dia</span><b>${m===null?'—':fmt(m/100,2)+' m'}</b></div><div><span>P10 histórico</span><b>${p10===null?'—':fmt(p10/100,2)+' m'}</b></div><div><span>P90 histórico</span><b>${p90===null?'—':fmt(p90/100,2)+' m'}</b></div><div><span>Diferença da média</span><b>${dif===null?'—':(dif>0?'+':'')+fmt(dif,2)+' m'}</b></div></div>`;
}

function renderExtremos(){
  const box=document.getElementById('painelRioMadeiraExtremos');if(!box)return;
  const d=[...RM3.dados].sort((a,b)=>String(a.data).localeCompare(String(b.data))),c=RM3.cheias[0],s=RM3.secas[0];
  box.innerHTML=`<div class="rmExtremosGrid"><div class="rmExtremoCard"><span>🌊 CHEIA RECORDE</span><strong>${c?.nivel_m==null?'—':fmt(c.nivel_m,2)+' m'}</strong><small>${br(c?.data)}</small></div><div class="rmExtremoCard"><span>🏜️ SECA RECORDE</span><strong>${s?.nivel_m==null?'—':fmt(s.nivel_m,3)+' m'}</strong><small>${br(s?.data)}</small></div><div class="rmExtremoCard"><span>📚 SÉRIE HISTÓRICA</span><strong>${RM3.ciclos.length} ciclos</strong><small>${br(d[0]?.data)} a ${br(d.at(-1)?.data)}</small></div><div class="rmExtremoCard"><span>📍 ESTAÇÃO</span><strong>15400000</strong><small>Porto Velho • Rio Madeira</small></div></div>`;
}

function renderGraficoHistorico(){
  const canvas=document.getElementById('graficoRioMadeiraHistorico');if(!canvas||typeof Chart==='undefined')return;
  const ciclo=document.getElementById('rmCicloAtual')?.value||cicloMaisRecente(),comp=document.getElementById('rmCicloComparacao')?.value||'';
  const atual=RM3.dados.filter(x=>x.ciclo_hidrologico===ciclo),compar=RM3.dados.filter(x=>x.ciclo_hidrologico===comp);
  const dias=[...new Set([...RM3.curva.map(x=>Number(x.dia_ciclo)),...atual.map(x=>Number(x.dia_ciclo)),...compar.map(x=>Number(x.dia_ciclo))])].filter(Number.isFinite).sort((a,b)=>a-b);
  const m1=new Map(atual.map(x=>[Number(x.dia_ciclo),num(x.nivel_m)])),m2=new Map(compar.map(x=>[Number(x.dia_ciclo),num(x.nivel_m)])),hist=new Map(RM3.curva.map(x=>[Number(x.dia_ciclo),x]));
  const ds=[{label:`Ciclo ${ciclo}`,data:dias.map(d=>m1.get(d)??null),borderWidth:3,pointRadius:0,tension:.15}];
  if(comp)ds.push({label:`Ciclo ${comp}`,data:dias.map(d=>m2.get(d)??null),borderWidth:2,pointRadius:0,tension:.15});
  ds.push({label:'Mediana histórica',data:dias.map(d=>{const x=hist.get(d);return x?.mediana_cm==null?null:Number(x.mediana_cm)/100}),borderWidth:2,pointRadius:0},{label:'P10 histórico',data:dias.map(d=>{const x=hist.get(d);return x?.p10_cm==null?null:Number(x.p10_cm)/100}),borderWidth:1,pointRadius:0,borderDash:[5,5]},{label:'P90 histórico',data:dias.map(d=>{const x=hist.get(d);return x?.p90_cm==null?null:Number(x.p90_cm)/100}),borderWidth:1,pointRadius:0,borderDash:[5,5]});
  if(RM3.graficoHistorico)RM3.graficoHistorico.destroy();
  RM3.graficoHistorico=new Chart(canvas,{type:'line',data:{labels:dias.map(d=>dataDoDiaCiclo(d,ciclo)),datasets:ds},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{datalabels:{display:false},legend:{position:'top'}},scales:{x:{title:{display:true,text:'Data (dia/mês)'},ticks:{maxTicksLimit:22,maxRotation:0}},y:{title:{display:true,text:'Nível (m)'}}}}});
}

function renderGraficoExtremos(){
  const canvas=document.getElementById('graficoRioMadeiraExtremos');if(!canvas||typeof Chart==='undefined')return;
  const l=[...RM3.ciclos].filter(x=>x.ciclo_hidrologico).sort((a,b)=>String(a.ciclo_hidrologico).localeCompare(String(b.ciclo_hidrologico)));
  if(RM3.graficoExtremos)RM3.graficoExtremos.destroy();
  RM3.graficoExtremos=new Chart(canvas,{type:'line',data:{labels:l.map(x=>x.ciclo_hidrologico),datasets:[{label:'Máxima do ciclo',data:l.map(x=>num(x.maximo_cm)==null?null:Number(x.maximo_cm)/100),borderWidth:2,pointRadius:2},{label:'Mínima do ciclo',data:l.map(x=>num(x.minimo_cm)==null?null:Number(x.minimo_cm)/100),borderWidth:2,pointRadius:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{datalabels:{display:false}},scales:{y:{title:{display:true,text:'Nível (m)'}}}}});
}

function renderTabela(){
  const box=document.getElementById('painelTabelaRioMadeira');if(!box)return;
  const ciclo=document.getElementById('rmFiltroCicloTabela')?.value||document.getElementById('rmCicloAtual')?.value||cicloMaisRecente();
  const busca=(document.getElementById('rmBuscaTabela')?.value||'').trim().toLowerCase();
  let lista=RM3.dados.filter(x=>x.ciclo_hidrologico===ciclo).sort((a,b)=>String(b.data).localeCompare(String(a.data)));
  if(busca)lista=lista.filter(x=>br(x.data).toLowerCase().includes(busca)||String(x.data||'').includes(busca)||String(x.nivel_m||'').replace('.',',').includes(busca));
  box.innerHTML=`<div class="tabelaMunicipiosWrap"><table class="tabelaMunicipios"><thead><tr><th>DATA</th><th>CICLO</th><th>DIA DO CICLO</th><th>NÍVEL CM</th><th>NÍVEL M</th></tr></thead><tbody>${lista.map(x=>`<tr><td>${br(x.data)}</td><td>${esc(x.ciclo_hidrologico||'—')}</td><td>${x.dia_ciclo??'—'}</td><td>${fmt(x.nivel_cm,0)} cm</td><td><b>${fmt(x.nivel_m,3)} m</b></td></tr>`).join('')||'<tr><td colspan="5">Nenhum registro encontrado.</td></tr>'}</tbody></table></div>`;
}

function dataUtc(v){const p=String(v||'').slice(0,10).split('-').map(Number);return p.length===3&&p.every(Number.isFinite)?Date.UTC(p[0],p[1]-1,p[2]):NaN}
function janelaChuva(rows,dias){const fim=dataUtc(rows.at(-1)?.data);if(!Number.isFinite(fim))return[];const inicio=fim-(dias-1)*86400000;return rows.filter(x=>dataUtc(x.data)>=inicio&&dataUtc(x.data)<=fim)}
function renderPrecipitacao(){
  const box=document.getElementById('painelRioMadeiraPrecipitacao');if(!box)return;
  const rows=[...RM3.chuvas].filter(x=>Number.isFinite(dataUtc(x.data))).sort((a,b)=>String(a.data).localeCompare(String(b.data)));
  if(!rows.length){box.innerHTML='<div class="rm3-aviso">Não há registros de precipitação disponíveis.</div>';return}
  const u=rows.at(-1),ult7=janelaChuva(rows,7),ult30=janelaChuva(rows,30),soma=(arr,k)=>arr.reduce((a,x)=>a+(num(x[k])||0),0),chuva30=ult30.filter(x=>(num(x.total_bacia)||0)>=0.1).length;
  const max=[...rows].sort((a,b)=>(num(b.total_bacia)||0)-(num(a.total_bacia)||0))[0];
  const periodo=RM3.periodoChuva||'30',diasPeriodo=periodo==='ciclo'?null:Number(periodo),graficoRows=periodo==='ciclo'?rows.filter(x=>x.ciclo_hidrologico===u.ciclo_hidrologico):janelaChuva(rows,diasPeriodo||30);
  const cicloTxt=esc(u.ciclo_hidrologico||'2026-2027');
  box.innerHTML=`<div class="rm3-chuva-intro"><div><b>🌧️ Chuva diária por sub-bacia</b><br>GPM/NASA • valores convertidos para mm por área • ciclo hidrológico ${cicloTxt}.</div><label for="rm3PeriodoChuva">Período do gráfico <select id="rm3PeriodoChuva" onchange="window.RM_CHUVA_PERIODO=this.value;window.renderPrecipitacaoRioMadeira()"><option value="14"${periodo==='14'?' selected':''}>14 dias</option><option value="30"${periodo==='30'?' selected':''}>30 dias</option><option value="60"${periodo==='60'?' selected':''}>60 dias</option><option value="ciclo"${periodo==='ciclo'?' selected':''}>Ciclo atual</option></select></label></div>
  <div class="rm3-chuva-grid"><div class="rm3-chuva-card"><span>Última chuva diária · bacia</span><b>${fmt(u.total_bacia,2)} mm</b><small>${br(u.data)}</small></div><div class="rm3-chuva-card"><span>Acumulado · 7 dias</span><b>${fmt(soma(ult7,'total_bacia'),2)} mm</b><small>${br(ult7[0]?.data)} a ${br(u.data)} · ${ult7.length} dias com dado</small></div><div class="rm3-chuva-card"><span>Acumulado · 30 dias</span><b>${fmt(soma(ult30,'total_bacia'),2)} mm</b><small>${br(ult30[0]?.data)} a ${br(u.data)} · ${ult30.length} dias com dado</small></div><div class="rm3-chuva-card"><span>Dias com chuva · 30 dias</span><b>${chuva30} de ${ult30.length}</b><small>limiar ≥ 0,1 mm/dia</small></div><div class="rm3-chuva-card"><span>Maior chuva diária disponível</span><b>${fmt(max.total_bacia,2)} mm</b><small>${br(max.data)} · nesta série</small></div></div>
  <div class="rm3-chart-grid"><div class="rm3-chart-card"><div class="rm3-chart-title">Precipitação média diária na bacia · mm</div><div class="rm3-chart"><canvas id="rm3GraficoChuva"></canvas></div></div><div class="rm3-chart-card"><div class="rm3-chart-title">Acumulado por sub-bacia · últimos 30 dias · mm</div><div class="rm3-chart-short"><canvas id="rm3GraficoBacias"></canvas></div></div></div>
  <div class="rm3-wrap"><table class="rm3-table"><caption style="text-align:left;padding:8px;color:#475569;font-weight:800">Últimos ${Math.min(60,rows.length)} registros diários disponíveis • unidade: mm/dia</caption><thead><tr><th>DATA</th><th>BENI</th><th>MAMORÉ</th><th>GUAPORÉ</th><th>ABUNÃ</th><th>OUTROS</th><th>MÉDIA BACIA</th></tr></thead><tbody>${rows.slice(-60).reverse().map(x=>`<tr><td>${br(x.data)}</td><td>${fmt(x.beni,2)}</td><td>${fmt(x.mamore,2)}</td><td>${fmt(x.guapore,2)}</td><td>${fmt(x.abuna,2)}</td><td>${fmt(x.outros,2)}</td><td><b>${fmt(x.total_bacia,2)}</b></td></tr>`).join('')}</tbody></table></div>
  <div class="rm3-aviso">Série GPM2 disponível até ${br(u.data)}. Dias sem registro não foram extrapolados. O acumulado usa dias corridos distintos, e não contagem de linhas.</div>`;
  const cv=document.getElementById('rm3GraficoChuva');if(cv&&typeof Chart!=='undefined'){if(RM3.graficoChuva)RM3.graficoChuva.destroy();RM3.graficoChuva=new Chart(cv,{type:'bar',data:{labels:graficoRows.map(x=>br(x.data).slice(0,5)),datasets:[{label:'Chuva média na bacia (mm/dia)',data:graficoRows.map(x=>num(x.total_bacia)),backgroundColor:'rgba(2,132,199,.62)',borderColor:'#0369a1',borderWidth:1,borderRadius:4}]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{datalabels:{display:false},legend:{display:false},tooltip:{callbacks:{title:items=>{const x=graficoRows[items[0]?.dataIndex];return x?br(x.data):''},label:ctx=>`${fmt(ctx.parsed.y,2)} mm/dia`}}},scales:{x:{ticks:{maxTicksLimit:16,maxRotation:0}},y:{beginAtZero:true,title:{display:true,text:'mm/dia'}}}}})}
  const cb=document.getElementById('rm3GraficoBacias');if(cb&&typeof Chart!=='undefined'){if(RM3.graficoBacias)RM3.graficoBacias.destroy();const b=ult30,keys=['beni','mamore','guapore','abuna','outros'],names=['Beni','Mamoré','Guaporé','Abunã','Outras áreas'];RM3.graficoBacias=new Chart(cb,{type:'bar',data:{labels:names,datasets:[{label:'Acumulado (mm)',data:keys.map(k=>soma(b,k)),backgroundColor:['#0284c7','#14b8a6','#6366f1','#f59e0b','#64748b'],borderRadius:6}]},options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{datalabels:{display:false},legend:{display:false},tooltip:{callbacks:{label:ctx=>`${fmt(ctx.parsed.x,2)} mm`}}},scales:{x:{beginAtZero:true,title:{display:true,text:'mm acumulados'}},y:{ticks:{font:{size:10}}}}}})}
}

async function renderIntegracao(){
  const box=document.getElementById('painelRioMadeiraIntegracao');if(!box)return;
  const d=[...RM3.dados].sort((a,b)=>String(a.data).localeCompare(String(b.data))),u=d.at(-1),a=d.at(-2),ch=[...RM3.chuvas].sort((a,b)=>String(a.data).localeCompare(String(b.data))).at(-1);
  const v=u&&a?Number(u.nivel_m)-Number(a.nivel_m):null;
  let focos='—';try{if(window.clientQueimadas){const{count,error}=await window.clientQueimadas.schema('queimadas').from('queimadas_focos_inpe').select('id',{count:'exact',head:true}).in('satelite',focosSateliteVariantes()).eq('uf','RO').gte('data_foco','2026-01-01');if(!error&&Number.isFinite(count))focos=Number(count).toLocaleString('pt-BR')}}catch(_){ }
  const tendencia=v===null?'SEM COMPARAÇÃO':v<0?`QUEDA ${fmt(Math.abs(v),2)} m`:v>0?`ALTA ${fmt(v,2)} m`:'ESTÁVEL';
  box.innerHTML=`<div class="rioMadeiraIntegracaoFluxo"><div><strong>PRECIPITAÇÃO</strong><span>🌧️</span><b>${fmt(ch?.total_bacia,2)} mm</b><small>${br(ch?.data)} • média da bacia</small></div><div class="rioMadeiraSeta">→</div><div><strong>RIO MADEIRA</strong><span>🌊</span><b>${fmt(u?.nivel_m,2)} m</b><small>${br(u?.data)} • Estação 15400000</small></div><div class="rioMadeiraSeta">→</div><div><strong>TENDÊNCIA</strong><span>☀️</span><b>${tendencia}</b><small>último intervalo</small></div><div class="rioMadeiraSeta">→</div><div><strong>QUEIMADAS · ${(typeof focosSateliteRotulo==='function'?focosSateliteRotulo():'satélite de referência')}</strong><span>🔥</span><b>${focos} focos</b><small>Rondônia • 2026</small></div><div class="rioMadeiraSeta">→</div><div><strong>RISCO</strong><span>🚨</span><b>MONITORAMENTO INTEGRADO</b><small>hidrologia + focos</small></div></div>`;
}

function renderFontes(){
  const aba=document.getElementById('abaRioMadeira');if(!aba)return;
  let aviso=document.getElementById('rmAvisoFonteSIPAM');const u=[...RM3.dados].sort((a,b)=>String(a.data).localeCompare(String(b.data))).at(-1),ch=[...RM3.chuvas].sort((a,b)=>String(a.data).localeCompare(String(b.data))).at(-1);
  const html=`🌊 <b>RIO MADEIRA • BASE ATUALIZADA</b><br>Último nível observado: <b>${br(u?.data)} • ${fmt(u?.nivel_m,2)} m</b>. Chuva GPM2 disponível até <b>${br(ch?.data)}</b>. Série da estação 15400000: <b>ANA/CPRM-REPO</b>. Precipitação: <b>GPM/NASA</b>. Organização e gráficos: <b>CENSIPAM/NUHIDRO CR-PV</b>. Ciclo atual: <b>2026–2027</b>.`;
  if(!aviso){aviso=document.createElement('div');aviso.id='rmAvisoFonteSIPAM';aviso.style.cssText='margin:12px 0;padding:12px 14px;border-radius:10px;background:#eff6ff;border:1px solid #93c5fd;color:#1e3a8a;font-size:12px;font-weight:800;line-height:1.5';aba.querySelector('.painelTitulo')?.insertAdjacentElement('afterend',aviso)}
  aviso.innerHTML=html;
}

async function carregarArquivoFonteLocal(){
  try{const r=await fetch('../dados/rio_madeira_2026-27_20261215.json?v=1',{cache:'no-store'});if(!r.ok)throw new Error(`HTTP ${r.status}`);const j=await r.json();if(!j?.levels?.data||!j?.precipitation?.data)return null;return j}catch(e){console.warn('Arquivo local Rio Madeira não carregado:',e);return null}
}
function mesclarNivelFonte(base,fonte,arquivo){const m=new Map((base||[]).map(x=>[`${x.estacao_id||1}|${String(x.data).slice(0,10)}`,x]));(fonte||[]).forEach(x=>m.set(`1|${x.data}`,{...(m.get(`1|${x.data}`)||{}),...x,estacao_id:1,fonte:'ANA/CPRM-REPO',arquivo_origem:arquivo||'CENSIPAM/NUHIDRO CR-PV'}));return[...m.values()].sort((a,b)=>String(a.data).localeCompare(String(b.data)))}
function mesclarChuvaFonte(base,fonte,arquivo){const m=new Map((base||[]).map(x=>[String(x.data).slice(0,10),x]));(fonte||[]).forEach(x=>m.set(x.data,{...(m.get(x.data)||{}),data:x.data,ciclo_hidrologico:x.ciclo_hidrologico,beni:x.beni_mm,mamore:x.mamore_mm,guapore:x.guapore_mm,abuna:x.abuna_mm,outros:x.outros_mm,total_bacia:x.total_bacia_mm,unidade:'mm',fonte:'GPM/NASA',observacao:'CENSIPAM/NUHIDRO CR-PV • '+(arquivo||'GPM/NASA')}));return[...m.values()].sort((a,b)=>String(a.data).localeCompare(String(b.data)))}


function renderInundacaoPVH(){
 const aba=document.getElementById('abaRioMadeira');if(!aba)return;
 let box=document.getElementById('rm3InundacaoPVH');
 if(!box){box=document.createElement('section');box.id='rm3InundacaoPVH';box.style.cssText='margin:16px 0;padding:16px;border:1px solid #93c5fd;border-radius:14px;background:#f0f9ff;color:#0f172a';
 const anchor=document.getElementById('painelRioMadeiraSituacao');if(anchor){const group=anchor.closest('.exec-duplo')||anchor.closest('.cardExecutivo')||anchor;group.insertAdjacentElement('afterend',box)}else aba.appendChild(box);
 box.innerHTML='<h3 style="margin:0 0 8px">🌊 Inundação urbana — Porto Velho</h3><p id="rm3InundacaoNivel"></p><p>Consulte uma rua ou coordenada. As manchas oficiais do SGB abrangem 16 a 19,50 m.</p><div class="rm3-inundacao-controles"><label>Modo <select id="rm3Modo"><option value="oficial">Oficial</option><option value="livre">Cota livre</option></select></label><label id="rm3LivreLabel" hidden>Cota desejada (m) <input id="rm3Livre" type="number" step="0.01" min="0" value="22"></label><button id="rm3Aplicar" type="button">Aplicar cenário</button></div><p id="rm3Cenario" role="status"></p><div class="rm3-inundacao-controles"><label>Cota de simulação <select id="rm3InundacaoCota"><option value="1">16 m</option><option value="2">17 m</option><option value="3">18 m</option><option value="4">19 m</option><option value="5">19,50 m</option></select></label><label>Pesquisar rua / endereço <input id="rm3InundacaoRua" type="search" placeholder="Ex.: Rua da Beira" style="max-width:100%"></label><button type="button" id="rm3InundacaoBuscar">Buscar rua</button></div><button id="rm3ListarRuas" type="button">Listar ruas na mancha de referência</button> <button id="rm3ExportarRuas" type="button" disabled>Exportar CSV</button><div id="rm3ListaRuas" aria-live="polite"></div><p id="rm3InundacaoResultado" role="status">Selecione um cenário e clique no mapa ou pesquise uma rua.</p><div id="rm3InundacaoMapa" style="height:390px;border-radius:10px;background:#e2e8f0"></div><p style="font-size:12px">Fonte das manchas: Serviço Geológico do Brasil (SGB/CPRM). Busca de endereços: OpenStreetMap/Nominatim. Cenários discretos, não previsão de inundação atual. Fora da mancha não significa ausência de risco; confirme com a Defesa Civil.</p><div style="display:flex;gap:12px;flex-wrap:wrap"><a href="https://hidro.sipam.gov.br/" target="_blank" rel="noopener noreferrer">Censipam • SipamHidro</a><a href="https://geoportal.sgb.gov.br/server/rest/services/hidrologia/mancha_porto_velho/MapServer" target="_blank" rel="noopener noreferrer">SGB • Manchas oficiais</a><a href="https://geoportal.portovelho.ro.gov.br/mapas_municipais.html" target="_blank" rel="noopener noreferrer">Geoportal municipal</a></div>';
 const status=box.querySelector('#rm3InundacaoResultado'),sel=box.querySelector('#rm3InundacaoCota'),input=box.querySelector('#rm3InundacaoRua'),service='https://geoportal.sgb.gov.br/server/rest/services/hidrologia/mancha_porto_velho/MapServer';
 if(typeof L==='undefined'){status.textContent='Mapa indisponível. Use os links oficiais abaixo.';}else{
 const map=L.map('rm3InundacaoMapa').setView([-8.755,-63.904],13);const ruas=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'});const satelite=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Imagery © Esri and its imagery providers'}).addTo(map);L.control.layers({'Imagem aérea / satélite':satelite,'Mapa de ruas':ruas},null,{collapsed:false}).addTo(map);let overlay,marker,point,request=0;const modo=box.querySelector('#rm3Modo'),livre=box.querySelector('#rm3Livre'),cenario=box.querySelector('#rm3Cenario'),lista=box.querySelector('#rm3ListaRuas'),exportar=box.querySelector('#rm3ExportarRuas');const cotas=[16,17,18,19,19.5];let referencia=16,alvo=16,exato=true,ruasResultado=[],geracao=0;const formatCota=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2})+' m';function aplicar(){geracao++;request++;if(viaLayer){map.removeLayer(viaLayer);viaLayer=null}ruasResultado=[];lista.textContent='';exportar.disabled=true;alvo=modo.value==='oficial'?cotas[Number(sel.value)-1]:Number(livre.value);if(modo.value==='livre'&&(livre.value.trim()===''||!Number.isFinite(alvo)||alvo<0)){referencia=null;exato=false;cenario.textContent='Informe uma cota numérica válida.';show();return}referencia=cotas.filter(x=>x<=alvo).at(-1)??null;exato=referencia===alvo;if(referencia!==null)sel.value=String(cotas.indexOf(referencia)+1);cenario.textContent=exato?'Cenário oficial SGB: '+formatCota(alvo):referencia===null?'Cota solicitada: '+formatCota(alvo)+'. Não há mancha oficial inferior disponível. Sem estimativa territorial.':'Cota solicitada: '+formatCota(alvo)+'. Referência exibida: '+formatCota(referencia)+' (SGB). Não é mancha da cota solicitada; a extensão adicional é desconhecida sem modelo altimétrico calibrado.';status.textContent='Selecione um ponto ou liste as ruas da referência.';show();if(point)check(point)};const show=()=>{if(overlay){map.removeLayer(overlay);overlay=null}if(referencia===null)return;// Camada de inundação via REST export
 const b=map.getBounds(),size=map.getSize();const q=new URLSearchParams({bbox:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(','),bboxSR:'4326',imageSR:'4326',size:size.x+','+size.y,format:'png32',transparent:'true',layers:'show:'+sel.value,f:'image'});overlay=L.imageOverlay(service+'/export?'+q,b,{opacity:.65});overlay.on('error',()=>{status.textContent='Camada oficial indisponível. Consulte o link SGB.'});overlay.addTo(map)};
 async function check(p){point=p;if(referencia===null){status.textContent='Sem mancha de referência para esta cota.';return}if(marker)marker.remove();marker=L.marker(p).addTo(map);const token=++request,cota=formatCota(referencia);status.textContent='Consultando cenário '+cota+'…';try{const q=new URLSearchParams({geometry:JSON.stringify({x:p.lng,y:p.lat,spatialReference:{wkid:4326}}),geometryType:'esriGeometryPoint',inSR:'4326',spatialRel:'esriSpatialRelIntersects',returnCountOnly:'true',f:'json'});const r=await fetch(service+'/'+sel.value+'/query?'+q);const j=await r.json();if(token!==request)return;if(!r.ok||j.error||typeof j.count!=='number')throw Error('consulta');status.textContent=j.count>0?'Ponto dentro da mancha oficial de referência de '+cota+'. '+(exato?'Consulte a Defesa Civil.':'A cota solicitada não foi modelada.'):'Sem interseção na mancha consultada para '+cota+'. Não comprova ausência de risco.'}catch(e){if(token===request)status.textContent='Não foi possível consultar a camada oficial. Confira no portal SGB.'}}
 map.on('moveend resize',show);map.on('click',e=>check(e.latlng));sel.onchange=aplicar;modo.onchange=()=>{box.querySelector('#rm3LivreLabel').hidden=modo.value!=='livre';sel.disabled=modo.value==='livre';aplicar()};box.querySelector('#rm3Aplicar').onclick=aplicar;livre.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();aplicar()}};box.querySelector('#rm3InundacaoBuscar').onclick=async()=>{const v=input.value.trim();if(!v)return;status.textContent='Buscando endereço…';try{const q=new URLSearchParams({q:v+', Porto Velho, Rondônia, Brasil',format:'jsonv2',limit:'1',countrycodes:'br',viewbox:'-64.05,-8.65,-63.8,-8.9',bounded:'1'});const r=await fetch('https://nominatim.openstreetmap.org/search?'+q);const j=await r.json();if(!r.ok||!j.length)throw Error('endereço');const p=L.latLng(Number(j[0].lat),Number(j[0].lon));map.setView(p,16);check(p)}catch(e){status.textContent='Endereço não localizado. Tente outro nome ou clique no mapa.'}};input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();box.querySelector('#rm3InundacaoBuscar').click()}});
 const turfLoad=()=>window.turf?Promise.resolve(window.turf):new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@turf/turf@7.2.0/turf.min.js';s.onload=()=>window.turf?resolve(window.turf):reject(Error('Turf indisponível'));s.onerror=reject;document.head.appendChild(s)});
 const polyCache=new Map(),viasCache=new Map();let viaLayer;
 async function getPoly(id){if(polyCache.has(id))return polyCache.get(id);const q=new URLSearchParams({where:'1=1',outFields:'FID',returnGeometry:'true',outSR:'4326',returnZ:'false',returnM:'false',f:'geojson'});const r=await fetch(service+'/'+id+'/query?'+q),j=await r.json();if(!r.ok||j.error||j.exceededTransferLimit||!Array.isArray(j.features)||!j.features.length)throw Error('Mancha oficial indisponível ou incompleta');polyCache.set(id,j);return j}
 box.querySelector('#rm3ListarRuas').onclick=async()=>{if(referencia===null){lista.textContent='Não há mancha disponível para cruzamento.';return}const g=++geracao,id=sel.value,ref=referencia;const bot=box.querySelector('#rm3ListarRuas');bot.disabled=true;lista.textContent='Consultando polígonos oficiais e vias públicas mapeadas…';exportar.disabled=true;ruasResultado=[];if(viaLayer){map.removeLayer(viaLayer);viaLayer=null}try{const [t,poly]=await Promise.all([turfLoad(),getPoly(id)]);const b=t.bbox(poly);const bbox=[b[1],b[0],b[3],b[2]].join(',');let vias=viasCache.get(bbox);if(!vias){const query='[out:json][timeout:45];way["highway"]["name"]('+bbox+');out geom;';const r=await fetch('https://overpass-api.de/api/interpreter?'+new URLSearchParams({data:query}));if(!r.ok)throw Error('Malha de ruas temporariamente indisponível');vias=await r.json();if(vias.remark||!Array.isArray(vias.elements))throw Error('Consulta de vias incompleta');viasCache.set(bbox,vias)}if(g!==geracao)return;const names=new Map(),features=[];const polys=poly.features.filter(x=>['Polygon','MultiPolygon'].includes(x.geometry?.type));for(const w of vias.elements){if(!w.tags?.name||!Array.isArray(w.geometry)||w.geometry.length<2)continue;const line=t.lineString(w.geometry.map(p=>[p.lon,p.lat]));if(polys.some(p=>t.booleanIntersects(line,p))){names.set(w.tags.name,(names.get(w.tags.name)||0)+1);features.push({...line,properties:{name:w.tags.name}})}}ruasResultado=[...names].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR'));viaLayer=L.geoJSON({type:'FeatureCollection',features},{style:{color:'#facc15',weight:3,opacity:.85},onEachFeature:(f,l)=>l.bindTooltip(esc(f.properties.name))}).addTo(map);lista.innerHTML='<h4>'+ruasResultado.length+' nomes de vias com interseção na mancha oficial de '+formatCota(ref)+'</h4><p>Traçado das vias em amarelo. A linha inteira é destacada, não apenas o trecho intersectado. Cadastro OpenStreetMap pode estar incompleto. '+(exato?'':'Não corresponde à extensão da cota solicitada.')+'</p><div style="max-height:360px;overflow:auto"><table class="rm3-table"><thead><tr><th>Rua / avenida</th><th>Segmentos mapeados com interseção</th></tr></thead><tbody>'+ruasResultado.map(([n,q])=>'<tr><td>'+esc(n)+'</td><td>'+q+'</td></tr>').join('')+'</tbody></table></div>';exportar.disabled=!ruasResultado.length}catch(e){if(g===geracao)lista.textContent='Não foi possível completar a consulta: '+e.message+'. Nenhuma lista foi estimada.'}finally{bot.disabled=false}};
 exportar.onclick=()=>{if(!ruasResultado.length)return;const quote=x=>'"'+String(x).replace(/^[=+@-]/,"'box._rmMap=map;setTimeout(()=>{map.invalidateSize();show()},350);").replace(/"/g,'""')+'"';const csv=['Rua;Segmentos;Cota oficial de referencia (m);Cota solicitada (m)',...ruasResultado.map(([n,q])=>[quote(n),q,referencia,alvo].join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='ruas-mancha-referencia.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
box._rmMap=map;setTimeout(()=>{map.invalidateSize();aplicar()},350);
 }}
 const u=[...RM3.dados].sort((a,b)=>String(a.data).localeCompare(String(b.data))).at(-1);box.querySelector('#rm3InundacaoNivel').innerHTML='<span>Última cota observada • estação 15400000</span><strong>'+fmt(u?.nivel_m,2)+' m</strong><span>'+br(u?.data)+' • Simulação independente da cota observada.</span>';if(box._rmMap)setTimeout(()=>box._rmMap.invalidateSize(),150);
}

async function renderTudo(){
  RM3.periodoChuva=window.RM_CHUVA_PERIODO||RM3.periodoChuva;
  const erros=[];for(const fn of [preencherFiltros,renderToolbar,renderKPIs,renderRanking,renderSituacao,renderExtremos,renderGraficoHistorico,renderGraficoExtremos,renderTabela,renderPrecipitacao,renderFontes,renderInundacaoPVH]){try{fn()}catch(e){erros.push(fn.name);console.error(fn.name,e)}}try{if(typeof window.rmInteligencia==='function')await window.rmInteligencia(RM3.dados,RM3.chuvas)}catch(e){console.error('IAH',e);erros.push('IAH')}try{await renderIntegracao()}catch(e){console.error(e);erros.push('integração')}if(erros.length)console.warn('Componentes parciais',erros);
}

async function carregar(forcar=false){
  css();const c=client(),box=document.getElementById('painelRioMadeiraSituacao');
  
  if(RM3.carregando)return;
  if(RM3.carregado&&!forcar){await renderTudo();return}
  RM3.carregando=true;if(box)box.innerHTML='<div class="rm3-loading">🌊 Atualizando níveis, ciclos, extremos, precipitação e referências históricas...</div>';
  try{
    const fonteLocalPromise=carregarArquivoFonteLocal();
    const resultados=await Promise.allSettled([
      todos('rio_madeira_niveis','estacao_id,data,ciclo_hidrologico,ano_inicio_ciclo,mes,dia,dia_ciclo,nivel_cm,nivel_m,fonte,arquivo_origem','data'),
      todos('vw_rio_madeira_ciclos','*','data_inicio'),
      todos('vw_rio_madeira_ranking_cheias','*','data'),
      todos('vw_rio_madeira_ranking_secas','*','data'),
      todos('vw_rio_madeira_curva_historica','*','dia_ciclo'),
      todos('rio_madeira_precipitacao','data,ciclo_hidrologico,beni,mamore,guapore,abuna,outros,total_bacia,unidade,fonte,observacao','data'),
      fonteLocalPromise
    ]);
    const [r1,r2,r3,r4,r5,r6,fonteLocal]=resultados.map((x,i)=>x.status==='fulfilled'?x.value:(i===6?null:[]));
    resultados.forEach((x,i)=>{if(x.status==='rejected')console.warn('Fonte Rio Madeira '+i,x.reason)});
    const niveisDaEstacao=r1.filter(x=>x.estacao_id==null||Number(x.estacao_id)===1);
    RM3.dados=mesclarNivelFonte(niveisDaEstacao,fonteLocal?.levels?.data||[],fonteLocal?.source_file);RM3.ciclos=r2;RM3.cheias=[...r3].sort((a,b)=>Number(b.nivel_cm||0)-Number(a.nivel_cm||0));RM3.secas=[...r4].sort((a,b)=>Number(a.nivel_cm||0)-Number(b.nivel_cm||0));RM3.curva=[...r5].sort((a,b)=>Number(a.dia_ciclo||0)-Number(b.dia_ciclo||0));RM3.chuvas=mesclarChuvaFonte(r6,fonteLocal?.precipitation?.data||[],fonteLocal?.source_file);RM3.arquivoDados=fonteLocal;if(!RM3.dados.length)throw new Error('Nenhum nível disponível nas fontes; tente atualizar.');if(!RM3.ciclos.length){const groups=new Map();for(const x of RM3.dados){if(num(x.nivel_cm)==null)continue;let a=groups.get(x.ciclo_hidrologico)||[];a.push(x);groups.set(x.ciclo_hidrologico,a)}RM3.ciclos=[...groups].map(([c,a])=>({ciclo_hidrologico:c,data_inicio:a[0].data,minimo_cm:Math.min(...a.map(x=>Number(x.nivel_cm))),maximo_cm:Math.max(...a.map(x=>Number(x.nivel_cm)))}))}else if(!RM3.ciclos.some(x=>x.ciclo_hidrologico===RM3.dados.at(-1).ciclo_hidrologico))RM3.ciclos.push({ciclo_hidrologico:RM3.dados.at(-1).ciclo_hidrologico});RM3.carregado=true;sincronizarGlobais();await renderTudo();
  }catch(e){console.error('Rio Madeira V3:',e);RM3.carregado=false;sincronizarGlobais();if(box)box.innerHTML=`<div class="rm3-erro"><b>Rio Madeira indisponível.</b><br>${esc(e?.message||e)}</div>`}
  finally{RM3.carregando=false}
}

window.carregarRioMadeira=carregar;
window.alterarCicloRioMadeira=()=>{for(const fn of [renderSituacao,renderGraficoHistorico,renderTabela])try{fn()}catch(e){console.error(e)}};
window.renderGraficoRioMadeiraComparacao=renderGraficoHistorico;
window.renderTabelaRioMadeira=renderTabela;
window.renderKPIsRioMadeira=renderKPIs;
window.renderRankingRioMadeira=renderRanking;
window.renderSituacaoRioMadeira=renderSituacao;
window.renderExtremosRioMadeira=renderExtremos;
window.renderGraficoRioMadeiraHistorico=renderGraficoHistorico;
window.renderGraficoRioMadeiraExtremos=renderGraficoExtremos;
window.rmCicloMaisRecente=cicloMaisRecente;
window.renderPrecipitacaoRioMadeira=renderPrecipitacao;

function ligar(){
  css();
  document.addEventListener('click',e=>{if(e.target?.id==='btnAbaRioMadeira')setTimeout(()=>carregar(true),250)});
  const aba=document.getElementById('abaRioMadeira');if(aba&&!aba.classList.contains('hidden'))setTimeout(()=>carregar(true),250);
  if(RM3.timer)clearInterval(RM3.timer);RM3.timer=setInterval(()=>{const a=document.getElementById('abaRioMadeira');if(a&&!a.classList.contains('hidden'))carregar(true)},300000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ligar,{once:true});else ligar();
})();
