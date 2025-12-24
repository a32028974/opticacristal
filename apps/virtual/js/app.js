// /js/app.js — v2025-10-08 (autoimprimir al escanear o Enter)
// Óptica Cristal — Ticket 200×120 con búsqueda por N° de trabajo + escaneo

'use strict';

// ======================= CONFIG =======================
const API_URL = 'https://script.google.com/macros/s/AKfycbzcOff6VsMbgE2oWf-_DWTTYG2y6tNBOR671BVLbjN1fIBXnCixVxVsbpKLr3RzIuvU/exec';

// ======================= HELPERS DOM =======================
const $ = (id) => document.getElementById(id);
const setVal = (id, v) => { const el = $(id); if (el) el.value = (v ?? '').toString(); };

// Overlay
function showOverlay(){ $('overlay')?.classList.remove('hidden'); }
function hideOverlay(){ $('overlay')?.classList.add('hidden'); }

// ====== Flag para auto-imprimir tras una búsqueda iniciada por escaneo/Enter ======
let AUTO_PRINT_ONCE = false;

// ======================= API =======================
async function fetchByJob(nro){
  const url = `${API_URL}?op=getByJob&nro=${encodeURIComponent(nro)}`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('HTTP '+res.status);
  return res.json();
}

// ======================= RENDER / CLEAR =======================
function render(item){
  setVal('t-fecha-encarga',      item.fechaEncarga);
  setVal('t-fecha-retira',       item.fechaRetira);
  setVal('t-tipo-cristal',       item.tipoCristal);

  setVal('t-od-esf', item.odEsf);
  setVal('t-od-cil', item.odCil);
  setVal('t-od-eje', item.odEje);
  setVal('t-oi-esf', item.oiEsf);
  setVal('t-oi-cil', item.oiCil);
  setVal('t-oi-eje', item.oiEje);

  setVal('t-narmazon',        item.nArmazon);
  setVal('t-detalle-armazon', item.detalleArmazon);
  setVal('t-apenom',          item.apellidoNombre);

  const elNro = $('t-nro');
  if (elNro) elNro.textContent = item.nroTrabajo || '';

  const btnImp = $('btnImprimir');
  if (btnImp) btnImp.disabled = false;
}

function clearUI(){
  [
    't-fecha-encarga','t-fecha-retira','t-tipo-cristal',
    't-od-esf','t-od-cil','t-od-eje',
    't-oi-esf','t-oi-cil','t-oi-eje',
    't-narmazon','t-detalle-armazon','t-apenom'
  ].forEach(id => setVal(id, ''));

  const elNro = $('t-nro'); if (elNro) elNro.textContent = '';

  const btnImp = $('btnImprimir');
  if (btnImp) btnImp.disabled = true;
}

function resetAll(){
  clearUI();
  const nro = $('nro');
  if (nro){
    nro.value = '';
    nro.focus();
  }
  const hint = $('scanHint');
  if (hint) hint.textContent = 'Apuntá al código hasta que se detecte automáticamente.';
}

// ======================= BÚSQUEDA =======================
async function buscarTrabajo(){
  clearUI();
  const nro = $('nro')?.value.trim();
  if(!nro){ alert('Ingresá un N° de trabajo (columna D).'); $('nro')?.focus(); return; }

  showOverlay();
  try{
    const json = await fetchByJob(nro);
    if(!json.ok || !json.item){
      alert('No se encontró el trabajo.');
      $('nro')?.focus();
      return;
    }
    render(json.item);

    // Si la búsqueda vino de escaneo/Enter, imprimimos automáticamente
    if (AUTO_PRINT_ONCE){
      // cerramos escáner si estaba abierto y aseguramos ocultar overlay antes de imprimir
      closeScanner();
      hideOverlay();
      // Forzamos a que el navegador trate esto como "interacción de usuario" (viene de Enter/click del scan)
      window.print();
      resetAll();
      AUTO_PRINT_ONCE = false;
    }
  }catch(err){
    console.error(err);
    alert('Error consultando la planilla.');
  }finally{
    hideOverlay();
  }
}

// ======================= ESCÁNER (CÁMARA) =======================
let mediaStream = null;
let detector = null;
let rafId = 0;

function supportsBarcodeDetector(){
  return 'BarcodeDetector' in window;
}

async function openScanner(){
  const modal = $('scanModal');
  const video = $('scanVideo');
  if (!modal || !video) return;

  modal.classList.add('open');

  try{
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false
    });
    video.srcObject = mediaStream;
    await video.play();

    if (supportsBarcodeDetector()){
      detector = new BarcodeDetector({
        formats: ['code_128','ean_13','ean_8','upc_a','upc_e','code_39','qr_code']
      });

      const tick = async () => {
        try{
          const codes = await detector.detect(video);
          if (codes && codes.length){
            const code = (codes[0].rawValue || '').trim();
            if (code){
              // marcar auto-impresión y lanzar búsqueda
              AUTO_PRINT_ONCE = true;
              stopScanner();
              const nro = $('nro');
              if (nro) nro.value = code;
              buscarTrabajo();
              return;
            }
          }
        }catch(e){ /* frame error; continuar */ }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } else {
      const hint = $('scanHint');
      if (hint) hint.textContent = 'Tu navegador no soporta escaneo directo. Usá “Abrir app de escaneo”.';
    }
  }catch(e){
    console.error(e);
    alert('No se pudo acceder a la cámara.');
    closeScanner();
  }
}

function stopScanner(){
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  if (mediaStream){
    mediaStream.getTracks().forEach(t=>t.stop());
    mediaStream = null;
  }
}

function closeScanner(){
  stopScanner();
  $('scanModal')?.classList.remove('open');
}

// ======================= APP EXTERNA ZXing =======================
function buildZxingLink(){
  const here = new URL(window.location.href);
  const ret  = new URL(here.href);
  ret.searchParams.set('via', 'scanapp');
  ret.searchParams.set('nro', '{CODE}');
  const params = new URLSearchParams({
    ret: ret.toString(),
    SCAN_FORMATS: 'CODE_128,EAN_13,EAN_8,UPC_A,UPC_E,QR_CODE'
  });
  return `zxing://scan/?${params.toString()}`;
}

// Prefill desde ?nro=... y borrar el query para que no quede pegado
function applyQueryPrefill(){
  const url = new URL(window.location.href);
  const nro = url.searchParams.get('nro');
  if (nro){
    const inNro = $('nro');
    if (inNro) inNro.value = nro.trim();

    // si venimos de app externa, auto-imprimir
    AUTO_PRINT_ONCE = true;
    buscarTrabajo();

    // limpiar la query para no reusar nro en la próxima recarga
    url.searchParams.delete('nro');
    url.searchParams.delete('via');
    history.replaceState({}, document.title, url.pathname + (url.searchParams.toString() ? `?${url.searchParams}` : '') + url.hash);
  }
}

// ======================= INIT =======================
document.addEventListener('DOMContentLoaded', ()=>{
  // Botones principales
  $('btnBuscar')?.addEventListener('click', ()=>{ 
    // clic manual NO autoimprime
    AUTO_PRINT_ONCE = false;
    buscarTrabajo();
  });

  // Imprimir y limpiar después (botón explicitamente)
  $('btnImprimir')?.addEventListener('click', ()=>{
    closeScanner();
    window.print();
    resetAll();
  });

  // Buscar con ENTER (ideal para escáner USB que manda Enter)
  $('nro')?.addEventListener('keydown', (ev)=>{
    if(ev.key === 'Enter'){
      ev.preventDefault();
      AUTO_PRINT_ONCE = true;   // viene desde Enter → autoimprimir
      buscarTrabajo();
    }
  });

  // Escáner
  $('btnScan')?.addEventListener('click', openScanner);
  $('scanClose')?.addEventListener('click', closeScanner);

  // Link a app externa
  const zxing = buildZxingLink();
  const scanApp = $('btnScanApp');
  if (scanApp) scanApp.setAttribute('href', zxing);

  // Prefill si volvemos de escáner externo
  applyQueryPrefill();

  // Autofocus al abrir la página (si no vino ?nro=...)
  const nroEl = $('nro');
  if (nroEl && !nroEl.value) nroEl.focus();
});

// Cerrar el modal tocando afuera del cuadro
document.addEventListener('click', (e)=>{
  const modal = $('scanModal');
  if (!modal || !modal.classList.contains('open')) return;
  const box = $('scanBox');
  if (e.target === modal) closeScanner();
});
