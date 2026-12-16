document.addEventListener('DOMContentLoaded',async()=>{
 const box=document.getElementById('serieRO')
 const years=[2024,2025,2026], north=['11','12','13','14','15','16','17']
 const ufs='11 RO 12 AC 13 AM 14 RR 15 PA 16 AP 17 TO 21 MA 22 PI 23 CE 24 RN 25 PB 26 PE 27 AL 28 SE 29 BA 31 MG 32 ES 33 RJ 35 SP 41 PR 42 SC 43 RS 50 MS 51 MT 52 GO 53 DF'.match(/\d+ \w+/g).map(x=>x.split(' '))
 const fmt=n=>n.toLocaleString('pt-BR')
 let chart,raw
 try{
 raw=await fetch('./serie-inpe.json',{cache:'no-cache'}).then(r=>r.json())
 if(Object.keys(raw).length!==36)throw Error()
 }catch{box.textContent='Série do INPE indisponível. Recarregue para consultar novamente.';return}
 function render(){
 chart?.destroy()
 const sat=focosSatelite()
 if(!['NOAA20','NOAA21','AQUA'].includes(sat)){
 box.textContent='Para comparar os três anos, selecione NOAA-20, NOAA-21 ou AQUA no topo do painel.';return}
 const series=years.map(y=>Array.from({length:12},(_,i)=>raw[y*100+i+1]))
 if(series.flat().some(m=>!m||!Object.keys(m).some(k=>k.startsWith(sat+'-')))){
 box.textContent='Série incompleta para este satélite. Comparação suspensa.';return}
 const rows=ufs.map(([id,name])=>({id,name,totals:series.map(ms=>ms.reduce((s,m)=>s+(m[sat+'-'+id]||0),0))}))
 const ro=rows[0].totals
 const rank=(i,regional)=>1+rows.filter(r=>(!regional||north.includes(r.id))&&r.totals[i]>ro[i]).length
 function delta(i){
 if(!ro[i])return 'Sem base percentual'
 const v=100*(ro[2]/ro[i]-1)
 return '<strong style="color:'+(v>0?'#b42318':v<0?'#087355':'#475569')+'">'+v.toLocaleString('pt-BR',{signDisplay:'exceptZero',minimumFractionDigits:2,maximumFractionDigits:2})+'% em relação a '+years[i]+'</strong>'
 }
 const colors=['#92500d','#5263bc','#007461']
 box.innerHTML='<p>01 de janeiro a 15 de dezembro de cada ano · '+focosSateliteRotulo()+' · UTC</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px">'+years.map((y,i)=>'<div style="padding:16px;background:#f3f7fb;border-radius:12px;border-top:4px solid '+colors[i]+'"><b>'+y+'</b><div style="font-size:26px;font-weight:800;color:'+colors[i]+'">'+fmt(ro[i])+' focos</div>'+rank(i,false)+'º no Brasil · '+rank(i,true)+'º no Norte</div>').join('')+'</div><p style="display:flex;gap:18px;flex-wrap:wrap">2026 '+delta(0)+delta(1)+'</p><div style="height:285px;position:relative"><canvas aria-label="Focos mensais em Rondônia"></canvas></div><details><summary style="cursor:pointer">Comparar os sete estados do Norte</summary><div style="overflow:auto"><table style="width:100%;text-align:right"><thead><tr><th>UF</th><th>2024</th><th>2025</th><th>2026</th></tr></thead><tbody>'+rows.slice(0,7).sort((a,b)=>b.totals[2]-a.totals[2]).map(r=>'<tr style="'+(r.name==='RO'?'background:#def6ee;font-weight:bold':'')+'"><th>'+r.name+'</th>'+r.totals.map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details><p style="font-size:13px">Posições por número de focos, do maior para o menor. Dezembro parcial. Área queimada (ha) · sem série equivalente validada. <a href="https://brasil.mapbiomas.org/iniciativas-e-produtos/fogo/monitor-do-fogo/" target="_blank" rel="noopener">Consultar Monitor do Fogo</a>. Fonte · <a href="https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/mensal/Brasil/">INPE, arquivos mensais do Brasil</a>.</p>'
 chart=new Chart(box.querySelector('canvas'),{type:'line',data:{labels:'Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' '),datasets:years.map((y,i)=>({label:String(y),data:series[i].map(m=>m[sat+'-11']||0),borderColor:colors[i],backgroundColor:colors[i],borderWidth:i===2?4:2,pointRadius:3}))},options:{maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{datalabels:{display:false}},scales:{y:{beginAtZero:true}}}})
 }
 document.getElementById('filtroSateliteFocos').addEventListener('change',render)
 render()
})