// ============================
// Tablero semáforo + Auto-Refresh + Recientes + Pendientes arriba
// ============================

// <<< CAMBIAR SOLO ESTA LÍNEA SI TENÉS OTRO /exec >>>
const API_URL = 'https://opticacristalsanmiguel.com.ar/apps/pendientes/proxy_pendientes.php';

const REFRESH_MS = 15000;
const REFRESH_MAX_MS = 60000;

const $ = (id) => document.getElementById(id);
const logUI = (msg) => { const el = $('hint'); if (el) el.textContent = msg; };
const safe = (v) => (v ?? '').toString().trim();

function todayLocal(){ const d=new Date(); d.setHours(0,0,0,0); return d; }
function fmtDMY(d){ const dd=String(d.getDate()).padStart(2,'0'); const mm=String(d.getMonth()+1).padStart(2,'0'); return `${dd}/${mm}/${d.getFullYear()}`; }

function parseAnyToDate(s){
  if (s instanceof Date && !isNaN(s)) { const d=new Date(s.getTime()); d.setHours(0,0,0,0); return d; }
  if (typeof s === 'number'){ const d=new Date(s); if(!isNaN(d)) { d.setHours(0,0,0,0); return d; } }
  const str=safe(s); if(!str) return null;

  const m=str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if(m){
    let[,dd,mm,yy]=m;
    if(yy.length===2) yy='20'+yy;
    const d=new Date(+yy,+mm-1,+dd);
    d.setHours(0,0,0,0);
    return isNaN(d)?null:d;
  }
  const d=new Date(str);
  if(!isNaN(d)){ d.setHours(0,0,0,0); return d; }
  return null;
}
function toDMY(s){ const d=parseAnyToDate(s); return d?fmtDMY(d):''; }
function daysUntil(s){ const d=parseAnyToDate(s); if(!d) return Infinity; return Math.floor((d - todayLocal())/86400000); }

function cleanInvisible(s){
  return safe(s)
    .replace(/[\u00A0\u200B-\u200D\uFEFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const norm = (s)=> cleanInvisible(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();

function isListo(estadoRaw){
  const e = norm(estadoRaw);
  return e.includes('LISTO') || e.includes('ENTREGADO');
}

let state = {
  items: [],
  total: 0,
  page: 1000,
  timer: null,
  backoff: REFRESH_MS,
  lastHash: ''
};

function normalizeRecord(r){
  const C  = toDMY(r.retira   ?? r.C  ?? r.c  ?? r.fechaRetira ?? r['Fecha retira'] ?? '');
  const B  = toDMY(r.fecha    ?? r.B  ?? r.b  ?? r.fechaEncargo ?? r['Fecha encargo'] ?? '');
  const D  = safe(r.numero    ?? r.D  ?? r.d  ?? r['N° Trabajo'] ?? r.num ?? r.numeroTrabajo ?? '');
  const F  = safe(r.nombre    ?? r.F  ?? r.f  ?? r['Apellido y Nombre'] ?? r.apellidoNombre ?? '');
  const G  = safe(r.cristal   ?? r.G  ?? r.g  ?? r['Cristal'] ?? '');
  const K  = safe(r.armazon   ?? r.K  ?? r.k  ?? r.detalle ?? r['Armazón'] ?? '');
  const AF = safe(r.vendedor  ?? r.AF ?? r.af ?? r['Vendedor'] ?? '');
  const AG = safe(r.telefono  ?? r.AG ?? r.ag ?? r.tel ?? r['Teléfono'] ?? '');

  const estadoRaw = r.estado ?? r.Estado ?? r.status ?? r.STATUS ??
                    r.A ?? r.a ?? r.E ?? r.e ?? r['Estado'] ?? '';
  const A = cleanInvisible(estadoRaw);

  return { A,B,C,D,F,G,K,AF,AG, _dLeft: daysUntil(C) };
}

function cmpDateStr(a,b){
  const A = parseAnyToDate(a)?.getTime() ?? 9e15;
  const B = parseAnyToDate(b)?.getTime() ?? 9e15;
  return A-B;
}

function urgencyRank(it){
  if (isListo(it.A))        return 5;
  if (!isFinite(it._dLeft)) return 4;
  if (it._dLeft <= 0)       return 0; // ROJO
  if (it._dLeft <= 2)       return 1; // AMARILLO
  return 2;                 // CELESTE
}

function sortItems(){
  const mode = $('sort')?.value || 'pendientes';

  const by = {
    pendientes:     (a,b)=> urgencyRank(a)-urgencyRank(b) || (a._dLeft-b._dLeft) || ((b._row||0)-(a._row||0)),
    recientes_desc: (a,b)=> (b._row||0) - (a._row||0),
    recientes_asc:  (a,b)=> (a._row||0) - (b._row||0),
    retira_asc:     (a,b)=> cmpDateStr(a.C,b.C),
    retira_desc:    (a,b)=> cmpDateStr(b.C,a.C),
    encargo_asc:    (a,b)=> cmpDateStr(a.B,b.B),
    encargo_desc:   (a,b)=> cmpDateStr(b.B,a.B),
  }[mode] || ((a,b)=> urgencyRank(a)-urgencyRank(b) || (a._dLeft-b._dLeft) || ((b._row||0)-(a._row||0)));

  state.items.sort(by);
}

function rowClass(it){
  const dLeft  = it._dLeft;
  const estado = it.A;
  if (!isFinite(dLeft)) return 'gris';
  if (isListo(estado))  return 'verde';
  if (dLeft <= 0)       return 'rojo';
  if (dLeft <= 2)       return 'amarillo';
  return 'celeste';
}

function computeHash(arr){
  let s = arr.map(x => `${x.C}|${x.B}|${x.D}|${x.F}|${x.G}|${x.K}|${x.AF}|${x.AG}|${x.A}|${x._row||''}`).join('||');
  let h = 5381;
  for (let i=0;i<s.length;i++) h = ((h<<5)+h) ^ s.charCodeAt(i);
  return (h>>>0).toString(36);
}

function getFiltered(){
  const q = $('q')?.value.trim().toUpperCase() || '';
  return q
    ? state.items.filter(x => (`${x.D} ${x.F} ${x.G} ${x.K} ${x.AF} ${x.AG}`).toUpperCase().includes(q))
    : state.items;
}

function render(){
  const tbody = $('tbody'); if(!tbody) return;
  const filtered = getFiltered();

  tbody.innerHTML = filtered.map(it => `
    <tr class="${rowClass(it)}">
      <td class="mono">${it.C}</td>
      <td class="mono">${it.B}</td>
      <td class="mono"><strong>${it.D}</strong></td>
      <td>${it.F}</td>
      <td>${it.G}</td>
      <td>${it.K}</td>
      <td>${it.AF}</td>
      <td class="mono">${it.AG}</td>
    </tr>
  `).join('') || `<tr><td colspan="8" class="empty">Sin resultados</td></tr>`;

  $('count') && ($('count').textContent = String(filtered.length));
  $('total') && ($('total').textContent = String(state.items.length));
  $('pageInfo') && ($('pageInfo').textContent = `Cargados: ${state.page}`);

  const btn = $('exportCsv'); if (btn) btn.disabled = filtered.length === 0;
}

async function fetchHistorial(limit, query){
  const ts = Date.now();
  const url = `${API_URL}?action=tablero&_ts=${ts}`;

  logUI('Cargando… (tablero)');
  const r = await fetch(url, { cache:'no-store' });

  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${text.slice(0,140)}…`);

  let json;
  try { json = JSON.parse(text); }
  catch { throw new Error(`Respuesta no JSON: ${text.slice(0,140)}…`); }

  const arr = Array.isArray(json) ? json : (Array.isArray(json.items) ? json.items : []);
  const total = arr.length;

  let list = arr;
  let base = 0;

  const q = (query || '').trim();
  if (q) {
    const Q = q.toUpperCase();
    list = arr.filter(o => (
      `${o.numero ?? o.D ?? ''} ${o.nombre ?? o.F ?? ''} ${o.cristal ?? o.G ?? ''} ${o.armazon ?? o.K ?? ''} ${o.vendedor ?? o.AF ?? ''} ${o.telefono ?? o.AG ?? ''}`
    ).toUpperCase().includes(Q));
  } else {
    list = arr.slice(-Number(limit || 100));
    base = total - list.length;
  }

  return { list, base, total };
}

function updateFrom(list, base, total){
  const items = list.map((r, i) => {
    const it = normalizeRecord(r);
    it._row = base + i + 1;
    return it;
  });

  const hash = computeHash(items);
  if (hash === state.lastHash) {
    logUI(`Sin cambios. Reg: ${state.items.length}`);
    return;
  }

  state.items = items;
  state.total = total;
  state.lastHash = hash;

  sortItems();
  render();
  logUI(`OK. Registros: ${state.items.length} / Total hoja: ${total}`);
}

async function cargar(){
  try{
    $('progress')?.classList.add('show');
    const q = $('q')?.value.trim() || '';
    const res = await fetchHistorial(state.page, q);
    updateFrom(res.list, res.base, res.total);
  }catch(err){
    logUI(`Error: ${err.message}`);
    console.error(err);
  }finally{
    $('progress')?.classList.remove('show');
  }
}

function scheduleNextRefresh(ok){
  state.backoff = ok ? REFRESH_MS : Math.min(REFRESH_MAX_MS, state.backoff * 2);
  clearTimeout(state.timer);
  state.timer = setTimeout(tick, state.backoff);
}

async function tick(){
  if (document.hidden) { scheduleNextRefresh(true); return; }
  try{
    const q = $('q')?.value.trim() || '';
    const res = await fetchHistorial(state.page, q);
    updateFrom(res.list, res.base, res.total);
    scheduleNextRefresh(true);
  }catch(err){
    console.error('Auto-refresh error:', err);
    logUI(`Reintentando en ${Math.round(state.backoff/1000)}s…`);
    scheduleNextRefresh(false);
  }
}

function startAutoRefresh(){
  clearTimeout(state.timer);
  state.backoff = REFRESH_MS;
  scheduleNextRefresh(true);
}

document.addEventListener('visibilitychange', ()=>{
  if (document.hidden) clearTimeout(state.timer);
  else startAutoRefresh();
});

$('exportCsv')?.addEventListener('click', () => {
  const rows = getFiltered();
  if (!rows.length) return;

  const header = ['Fecha retira','Fecha encargo','N° Trabajo','Apellido y Nombre','Cristal','Armazón','Vendedor','Teléfono'];
  const csvRows = [
    header.join(','),
    ...rows.map(r => [r.C,r.B,r.D,r.F,r.G,r.K,r.AF,r.AG].map(v => `"${String(v??'').replace(/"/g,'""')}"`).join(','))
  ];
  const blob = new Blob([csvRows.join('\r\n')], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trabajos_${Date.now()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

$('btnLoad')  ?.addEventListener('click', cargar);
$('btnClear') ?.addEventListener('click', ()=>{ const iq=$('q'); if(iq) iq.value=''; cargar(); });
$('sort')     ?.addEventListener('change', ()=>{ sortItems(); render(); });
$('limit')    ?.addEventListener('change', (e)=>{ state.page = Number(e.target.value||100); cargar(); });
$('q')        ?.addEventListener('keyup', (e)=>{ if(e.key==='Enter') cargar(); });

window.addEventListener('DOMContentLoaded', ()=>{
  state.page = Number($('limit')?.value || 1000);
  logUI('Listo. Clic en Cargar o esperá la sincronización…');
  cargar();
  startAutoRefresh();
});