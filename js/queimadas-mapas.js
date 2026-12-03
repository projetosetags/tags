let mapaPlanosMunicipais=null
let camadaPlanosMunicipais=null

function corPlanoMunicipio(status){
switch(status){
case 'VERDE':
return '#16a34a'
case 'AMARELO':
return '#facc15'
case 'VERMELHO':
return '#dc2626'
default:
return '#d1d5db'
}
}

/*=========================================================
200 QUEIMADAS FUNCTION CARREGARUCSRO
=========================================================*/
async function carregarUCsRO(mapa,tipo='executivo'){
try{
let resp=await fetch('./assets/geojson/ucs-ro.geojson')
if(!resp.ok){
throw new Error('Erro ao localizar assets/geojson/ucs-ro.geojson')
}
let geo=await resp.json()

let estaduais={
type:'FeatureCollection',
features:(geo.features||[]).filter(f=>
String(f.properties?.esfera||'')
.toUpperCase()
.trim()==='ESTADUAL'
)
}

let federais={
type:'FeatureCollection',
features:(geo.features||[]).filter(f=>
String(f.properties?.esfera||'')
.toUpperCase()
.trim()==='FEDERAL'
)
}

let municipais={
type:'FeatureCollection',
features:(geo.features||[]).filter(f=>
String(f.properties?.esfera||'')
.toUpperCase()
.trim()==='MUNICIPAL'
)
}

let totalEstadual=estaduais.features.length
let totalFederal=federais.features.length
let totalMunicipal=municipais.features.length

// Corrige texto UTF-8 interpretado como Latin-1, sem alterar coordenadas nem dados numéricos.
function textoUC(v){
 let s=String(v??'-');
 for(let i=0;i<2;i++){
  if(!/[\u00c2\u00c3][\u0080-\u00bf]/.test(s))break;
  try{
   if([...s].some(ch=>ch.codePointAt(0)>255))break;
   let t=decodeURIComponent([...s].map(ch=>'%'+ch.charCodeAt(0).toString(16).padStart(2,'0')).join(''));
   if(t===s)break;s=t;
  }catch(_){break}
 }
 s=s.replace(/ARIE PARQUE DAS .GUAS MARECHAL RONDOM\.?/i,'ARIE PARQUE DAS ÁGUAS MARECHAL RONDON');
 return s.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
}
let fichaMunicipalAberta=null;
function popupUC(f,l,municipal=false){
 let p=f.properties||{};
 let area=p.ha_total==null||p.ha_total===''?null:Number(p.ha_total);
 let html='<div style="font-size:12px;line-height:1.4;white-space:normal;overflow-wrap:anywhere"><b style="color:#92400e">'+textoUC(p.nome_uc)+'</b><br>'+
 '<b>Esfera:</b> '+textoUC(p.esfera)+'<br>'+
 '<b>Categoria:</b> '+textoUC(p.categoria)+'<br>'+
 '<b>Grupo:</b> '+textoUC(p.grupo)+'<br>'+
 '<b>Município(s):</b> '+textoUC(p.municipio)+'<br>'+
 '<b>Gestor:</b> '+textoUC(p.org_gestor)+'<br>'+
 '<b>Situação:</b> '+textoUC(p.status||p.situacao)+'<br>'+
 '<b>Área:</b> '+(area!==null&&Number.isFinite(area)?area.toLocaleString('pt-BR')+' ha':'Não informada')+'</div>';
 if(!municipal){l.bindPopup(html);return;}

 // No mapa ficam só rótulos compactos; os detalhes abrem após tocar na UC.
 l.bindTooltip(textoUC(p.nome_uc),{
  permanent:true,
  direction:'center',
  className:'ucMunicipalNomeMapa',
  interactive:false,
  opacity:1
 });
 let ficha=L.popup({
  autoClose:true,
  closeOnClick:false,
  autoPan:true,
  closeButton:true,
  maxWidth:270,
  minWidth:180,
  maxHeight:320,
  className:'ucMunicipalFicha'
 }).setContent(html);
 l._ucFicha=ficha;
 l.on('click',e=>{
  if(e.originalEvent)L.DomEvent.stopPropagation(e.originalEvent);
  if(fichaMunicipalAberta===ficha&&mapa.hasLayer(ficha)){
   mapa.removeLayer(ficha);
   fichaMunicipalAberta=null;
   return;
  }
  if(fichaMunicipalAberta&&mapa.hasLayer(fichaMunicipalAberta))mapa.removeLayer(fichaMunicipalAberta);
  fichaMunicipalAberta=ficha.setLatLng(l.getBounds().getCenter()).addTo(mapa);
 });
}
let layerUCEstadual=L.geoJSON(estaduais,{
style:{
color:'#dc2626',
weight:1.5,
fillColor:'#dc2626',
fillOpacity:.45
},
onEachFeature:(f,l)=>popupUC(f,l,false)
})

let layerUCFederal=L.geoJSON(federais,{
style:{
color:'#2563eb',
weight:1.5,
fillColor:'#2563eb',
fillOpacity:.45
},
onEachFeature:(f,l)=>popupUC(f,l,false)
})

let layerUCMunicipal=L.geoJSON(municipais,{
style:{
color:'#f59e0b',
weight:1.5,
fillColor:'#f59e0b',
fillOpacity:.45
},
onEachFeature:(f,l)=>popupUC(f,l,true)
})

layerUCMunicipal.on('remove',()=>{
 if(fichaMunicipalAberta&&mapa.hasLayer(fichaMunicipalAberta))mapa.removeLayer(fichaMunicipalAberta);
 fichaMunicipalAberta=null;
});


if(tipo==='executivo'){
window.layerUCEstadualExecutivo=layerUCEstadual
window.layerUCFederalExecutivo=layerUCFederal
window.layerUCMunicipalExecutivo=layerUCMunicipal

layerUCEstadual.addTo(mapa)

if(window.camadasControleExecutivo){
window.camadasControleExecutivo.addOverlay(layerUCEstadual,`🔴 UCs Estaduais (${totalEstadual})`)
window.camadasControleExecutivo.addOverlay(layerUCFederal,`🔵 UCs Federais (${totalFederal})`)
window.camadasControleExecutivo.addOverlay(layerUCMunicipal,`🟠 UCs Municipais (${totalMunicipal})`)
}
}

if(tipo==='estadual'){
window.layerUCEstadual=layerUCEstadual
window.layerUCFederal=layerUCFederal
window.layerUCMunicipal=layerUCMunicipal

layerUCEstadual.addTo(mapa)

if(window.camadasControleEstadual){
window.camadasControleEstadual.addOverlay(layerUCEstadual,`🔴 UCs Estaduais (${totalEstadual})`)
window.camadasControleEstadual.addOverlay(layerUCFederal,`🔵 UCs Federais (${totalFederal})`)
window.camadasControleEstadual.addOverlay(layerUCMunicipal,`🟠 UCs Municipais (${totalMunicipal})`)
}
}

let painel=document.getElementById('painelUCsMapa')

if(painel){
painel.innerHTML=`
<b>UNIDADES DE CONSERVAÇÃO</b><br><br>
🔴 Estaduais: <b>${totalEstadual}</b><br>
🔵 Federais: <b>${totalFederal}</b><br>
🟠 Municipais: <b>${totalMunicipal}</b><br><br>
<b>Total:</b> ${geo.features.length}<br><br>
Fonte:
<a href="https://app.tcgeo.tc.br/" target="_blank">
TCGeo / CNUC
</a>
`
}
}catch(e){
console.error('Erro ao carregar UCs:',e)
}
}

/*=========================================================
202 QUEIMADAS FUNCTION RENDERMAPAESTADUAL
=========================================================*/
async function renderMapaEstadual(){
let div=document.getElementById('mapaROEstadual')
if(!div)return
if(window.mapaEstadualRO){
try{window.mapaEstadualRO.remove()}catch(e){}
}
window.mapaEstadualRO=null
window.layerUCEstadual=null
window.layerUCFederal=null
window.layerUCMunicipal=null
window.layerTIsEstadual=null
window.camadasControleEstadual=null
if(div._leaflet_id){
delete div._leaflet_id
}
let mapa=L.map(div,{preferCanvas:true,zoomControl:true}).setView([-10.9,-63.3],7)
window.mapaEstadualRO=mapa
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'OpenStreetMap'}).addTo(mapa)
window.camadasControleEstadual=L.control.layers({},{},{collapsed:false}).addTo(mapa)
if(typeof carregarUCsRO==='function'){
await carregarUCsRO(mapa,'estadual')
}
if(typeof carregarTIsRO==='function'){
await carregarTIsRO(mapa,'estadual')
}
mapa.whenReady(()=>{
setTimeout(()=>{
try{
mapa.invalidateSize(true)
let layers=[]
if(window.layerUCEstadual)layers.push(window.layerUCEstadual)
if(window.layerUCFederal)layers.push(window.layerUCFederal)
if(window.layerUCMunicipal)layers.push(window.layerUCMunicipal)
if(window.layerTIsEstadual)layers.push(window.layerTIsEstadual)
if(layers.length){
let grupo=L.featureGroup(layers)
if(grupo.getBounds().isValid()){
mapa.fitBounds(grupo.getBounds(),{padding:[30,30],maxZoom:8})
}
}
}catch(e){
console.log(e)
}
},1000)
})
setTimeout(()=>mapa.invalidateSize(true),500)
setTimeout(()=>mapa.invalidateSize(true),1500)
setTimeout(()=>mapa.invalidateSize(true),3000)
}
/*=========================================================
203 QUEIMADAS FUNCTION CARREGARTISRO
=========================================================*/
async function carregarTIsRO(mapa,tipo='estadual'){
try{
let resp=await fetch('./assets/geojson/terras-indigenas-ro.geojson')
if(!resp.ok){
throw new Error('Erro ao localizar assets/geojson/terras-indigenas-ro.geojson')
}
let geo=await resp.json()
let layerTI=L.geoJSON(geo,{
style:{
color:'#7c3aed',
weight:2,
fillColor:'#a855f7',
fillOpacity:.35
},
onEachFeature:(f,l)=>{
let p=f.properties||{}
let nome=p.terrai_nome||p.terrai_nom||p.terra_indigena||p.nome||p.NOME||'Terra Indígena'
let etnia=p.etnia_nome||p.etnia_nom||p.etnia||'-'
let fase=p.fase_ti||p.fase||'-'
let municipio=p.municipio_nome||p.municipio||'-'
let modalidade=p.modalidade_ti||'-'
let area=Number(p.superficie_perimetro_ha||p.superficie||p.area_ha||0)
let areaTexto=area>0?area.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' ha':'-'
l.bindPopup(`
<b>${nome}</b><br>
<b>Etnia:</b> ${etnia}<br>
<b>Municípios:</b> ${municipio}<br>
<b>Modalidade:</b> ${modalidade}<br>
<b>Fase:</b> ${fase}<br>
<b>Área:</b> ${areaTexto}
`)
}
})
if(tipo==='executivo'){
window.layerTIsExecutivo=layerTI
layerTI.addTo(mapa)
if(window.camadasControleExecutivo){
window.camadasControleExecutivo.addOverlay(layerTI,'🛖 Terras Indígenas')
}
}
if(tipo==='estadual'){
window.layerTIsEstadual=layerTI
layerTI.addTo(mapa)
if(window.camadasControleEstadual){
window.camadasControleEstadual.addOverlay(layerTI,'🛖 Terras Indígenas')
}
}
let painel=document.getElementById('painelTIMapa')
if(painel){
let totalTI=(geo.features||[]).length
painel.innerHTML=`
<b>${totalTI} Terras Indígenas de Rondônia</b><br>
Áreas oficialmente reconhecidas pela FUNAI.<br>
Fonte:
<a href="https://www.gov.br/funai" target="_blank">FUNAI</a>
`
}
}catch(e){
console.error(e)
}
}
/*=========================================================
204 QUEIMADAS FUNCTION RENDERPAINELRELATORIOSAUDITORIA
=========================================================*/
async function renderPainelRelatoriosAuditoria(){
let painel=document.getElementById('painelAuditoria')
if(!painel)return
painel.innerHTML=`
<div class="chap-grid">
<div class="chap-card">
<div class="chap-num">🔥</div>
<div class="chap-label">
RELATÓRIO TÉCNICO COMPLETO
</div>
<button onclick="gerarPDFTecnico0501()">
📄 PDF TÉCNICO
</button>
<button onclick="pdfCompletoQueimadas()">
📚 PDF COMPLETO
</button>
<button onclick="gerarWordTecnico0501()">
📝 WORD TÉCNICO
</button>
<div class="fonte-card">
IRIQ • IPT • Heatmap • Matriz 5x5 • Evidências • Mapas
</div>
</div>
<div class="chap-card">
<div class="chap-num">🏛️</div>
<div class="chap-label">
RELATÓRIO MUNICIPAL COMPLETO
</div>
<button onclick="gerarPDFMunicipios0501()">
📄 PDF MUNICÍPIOS
</button>
<button onclick="gerarWordMunicipios0501()">
📝 WORD MUNICÍPIOS
</button>
<div class="fonte-card">
52 Municípios • Planos • Dilação • Sem Resposta • Estatísticas • Mapas
</div>
</div>
<div class="chap-card">
<div class="chap-num">📊</div>
<div class="chap-label">
EXPORTAÇÕES
</div>
<button onclick="window.print()">
🖨 IMPRIMIR PAINEL
</button>
<button onclick="imprimirAbaAtualQueimadas()">
📄 IMPRIMIR ABA
</button>
<div class="fonte-card">
Executivo • Municípios • Estado • Monitoramento • Sala de Situação
</div>
</div>
</div>
`
}

function normalizarMunicipio(nome){
let n=String(nome||'')
.normalize('NFD')
.replace(/[\u0300-\u036f]/g,'')
.replace(/['’`´]/g,"'")
.toUpperCase()
.trim()

const alias={
"MACHADINHO":"MACHADINHO D'OESTE",
"ESPIGAO":"ESPIGAO D'OESTE",
"SANTA LUZIA":"SANTA LUZIA D'OESTE",
"SAO FELIPE":"SAO FELIPE D'OESTE",
"MACHADINHO DO OESTE":"MACHADINHO D'OESTE",
"ESPIGAO DO OESTE":"ESPIGAO D'OESTE",
"SANTA LUZIA DO OESTE":"SANTA LUZIA D'OESTE",
"SAO FELIPE DO OESTE":"SAO FELIPE D'OESTE"
}

return alias[n]||n
}

           
async function renderMapaPlanosMunicipais(filtro='TODOS'){
const box=document.getElementById('mapaMunicipalPlanos')
if(!box)return
if(!mapaPlanosMunicipais){
mapaPlanosMunicipais=L.map('mapaMunicipalPlanos',{
zoomControl:true,
preferCanvas:false
}).setView([-10.9,-63.3],7)
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'OpenStreetMap'}).addTo(mapaPlanosMunicipais)
}
if(camadaPlanosMunicipais){
mapaPlanosMunicipais.removeLayer(camadaPlanosMunicipais)
}
const {data,error}=await client.from('vw_queimadas_municipios_resposta').select('*')
if(error){
console.log(error)
return
}
const dadosMunicipais=window.aplicarDocumentosOficiaisMunicipios?.(data||[])||data||[]
const indice={}
dadosMunicipais.forEach(i=>{
indice[normalizarMunicipio(i.municipio)]=i
})
const geo=await fetch('./assets/geojson/municipios-ro.geojson')
const municipiosRO=await geo.json()
camadaPlanosMunicipais=L.geoJSON(municipiosRO,{
style:function(feature){
const nome=normalizarMunicipio(feature.properties.nome||feature.properties.NM_MUN)
const reg=indice[nome]
if(!reg){
console.log('SEM CORRESPONDÊNCIA:',nome)
return{
fillColor:'#d1d5db',
weight:1,
color:'#666',
fillOpacity:.35
}
}
if(filtro!=='TODOS'&&reg.classificacao_cor!==filtro){
return{
fillColor:'#d1d5db',
weight:1,
color:'#999',
fillOpacity:.20
}
}
return{
fillColor:corPlanoMunicipio(reg.classificacao_cor),
fill:true,
fillOpacity:.85,
color:'#444',
weight:2,
opacity:1,
interactive:true,
bubblingMouseEvents:false
}
},
onEachFeature:function(feature,layer){
const nome=normalizarMunicipio(feature.properties.nome||feature.properties.NM_MUN)
const reg=indice[nome]
if(!reg){
console.log('SEM CORRESPONDÊNCIA:',nome)
return
}
let situacao='Sem informação'
if(reg.classificacao_cor==='VERDE')situacao='🟢 Plano apresentado'
if(reg.classificacao_cor==='AMARELO')situacao='🟡 Dilação de prazo'
if(reg.classificacao_cor==='VERMELHO')situacao='🔴 Sem resposta'
layer.bindPopup(`
<b>${reg.municipio}</b>
<hr>
<b>Situação:</b><br>
${situacao}
<br><br>
<b>Documento:</b><br>
${reg.lnumerodocenviado||'-'}
<br><br>
<b>Recebimento:</b><br>
${formatarDataBR(reg.ldatarecebimentodoc)}
<br><br>
${reg.observacao||''}
`)
layer.on({
mouseover:function(e){
this.bringToFront()
this.setStyle({
weight:4,
color:'#2563eb',
fillOpacity:1,
opacity:1
})
},
mouseout:function(e){
camadaPlanosMunicipais.resetStyle(this)
},
click:function(e){
this.openPopup()
}
})
}
}).addTo(mapaPlanosMunicipais)
camadaPlanosMunicipais.eachLayer(layer=>{
layer.options.interactive=true
if(layer.setStyle){
layer.setStyle({
fill:true,
fillOpacity:.85,
color:'#444',
weight:2,
opacity:1
})
}
if(layer.bringToFront){
layer.bringToFront()
}
})
if(camadaPlanosMunicipais&&camadaPlanosMunicipais.getBounds){
let bounds=camadaPlanosMunicipais.getBounds()
if(bounds&&bounds.isValid()){
mapaPlanosMunicipais.invalidateSize(true)
mapaPlanosMunicipais.fitBounds(bounds,{
padding:[18,18],
maxZoom:7
})
}
}
window.mapaPlanosMunicipais=mapaPlanosMunicipais
window.camadaPlanosMunicipais=camadaPlanosMunicipais
setTimeout(()=>{
try{
mapaPlanosMunicipais.invalidateSize(true)
let bounds=camadaPlanosMunicipais?.getBounds()
if(bounds&&bounds.isValid()){
mapaPlanosMunicipais.fitBounds(bounds,{
padding:[18,18],
maxZoom:7
})
}
}catch(e){
console.log('Erro ao ajustar mapa municipal:',e)
}
},500)
}
