// Sustituto del runtime de artefactos: carga los datos de /api/datos, ejecuta los cálculos
// (dash.calc), pinta (dash.draw), guarda los filtros en el navegador y las marcas en Neon.
(() => {
  const calcs = {}, draws = {}, oyentes = [], datos = {};
  const LS = 'panel-params';
  let params = {};
  try { params = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch { params = {}; }
  const MARCAS = ['excl', 'fuera_est'];
  let listo = false, pendiente = false;

  const usd = new Intl.NumberFormat('es-ES', {style: 'currency', currency: 'USD'});
  const n1 = new Intl.NumberFormat('es-ES', {maximumFractionDigits: 1});
  const formato = (campo, v) => {
    if (v == null || Number.isNaN(v)) return '—';
    if (typeof v !== 'number') return String(v);
    if (/acierto|pct|porc/.test(campo)) return n1.format(v) + ' %';
    if (/pl|comision|importe|saldo/.test(campo)) return usd.format(v);
    return String(Math.round(v * 100) / 100).replace('.', ',');
  };

  // ---- marcas en Neon ----
  let tGuardar = null;
  const guardarMarcas = () => {
    clearTimeout(tGuardar);
    tGuardar = setTimeout(() => {
      const cuerpo = {niveles: {...window.hxNivel}, fuera_est: params.fuera_est || [], excl: params.excl || []};
      fetch('/api/marcas', {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(cuerpo)})
        .then((r) => { if (!r.ok) throw new Error(r.status); })
        .catch(() => aviso('No se pudieron guardar las marcas. Reintentaré con el próximo cambio.'));
    }, 500);
  };
  const nivelesBase = {};
  window.hxNivel = new Proxy(nivelesBase, {
    set(o, k, v) { o[k] = v; if (listo) guardarMarcas(); return true; },
    deleteProperty(o, k) { delete o[k]; if (listo) guardarMarcas(); return true; },
  });
  const aviso = (txt) => { let a = document.getElementById('panel-aviso'); if (!a) { a = document.createElement('div'); a.id = 'panel-aviso'; document.body.append(a); } a.textContent = txt; a.hidden = false; setTimeout(() => { a.hidden = true; }, 6000); };

  // ---- cálculo ----
  const orden = () => {
    const vistos = new Set(), out = [];
    const visitar = (n) => { if (vistos.has(n) || !calcs[n]) return; vistos.add(n); for (const i of calcs[n].inputs || []) visitar(i); out.push(n); };
    Object.keys(calcs).forEach(visitar);
    return out;
  };
  const calcular = () => {
    for (const n of orden()) {
      const ins = (calcs[n].inputs || []).map((i) => datos[i]);
      if (ins.some((x) => !x || x.status !== 'ok')) { datos[n] = {status: ins.some((x) => x && x.status === 'error') ? 'error' : 'loading'}; continue; }
      try { datos[n] = {status: 'ok', data: calcs[n].fn(...ins.map((x) => x.data))}; }
      catch (e) { console.error('Cálculo', n, e); datos[n] = {status: 'error', error: String(e)}; }
    }
  };
  const pintarUno = (nombre) => {
    const fn = draws[nombre];
    for (const el of document.querySelectorAll(`[data-draw="${nombre}"]`)) {
      if (fn && typeof fn === 'object') {
        try { if (!el.__m) el.__m = {v: fn.mount ? fn.mount(el) : null}; if (fn.update) fn.update(el, el.__m.v); } catch (e) { console.error('Dibujo', nombre, e); }
      } else if (fn) { try { fn(el); } catch (e) { console.error('Dibujo', nombre, e); } }
      else if (el.dataset.source && el.dataset.field) {
        const d = datos[el.dataset.source];
        if (d && d.status === 'ok') { const fila = (d.data || [])[+el.dataset.row || 0]; el.textContent = formato(el.dataset.field, fila ? fila[el.dataset.field] : null); }
        else if (d && d.status === 'error') el.textContent = '—';
        else continue;
      }
      if (!el.dataset.source || (datos[el.dataset.source] || {}).status !== 'loading') el.classList.remove('dash-skeleton');
    }
  };
  const pintar = () => {
    const nombres = new Set([...Object.keys(draws), ...[...document.querySelectorAll('[data-draw]')].map((e) => e.dataset.draw)]);
    nombres.forEach(pintarUno);
    for (const f of oyentes) { try { f(); } catch (e) { console.error(e); } }
  };
  const todo = () => { if (pendiente) return; pendiente = true; requestAnimationFrame(() => { pendiente = false; calcular(); pintar(); }); };

  window.dash = {
    calc(nombre, def) { calcs[nombre] = def; },
    draw(nombre, fn) { if (fn) { draws[nombre] = fn; if (listo) pintarUno(nombre); } else pintarUno(nombre); },
    data(nombre) { return datos[nombre] || {status: 'loading'}; },
    params() { return {...params}; },
    setParams(p) {
      const antes = JSON.stringify(MARCAS.map((k) => params[k] || null));
      params = {};
      for (const [k, v] of Object.entries(p || {})) if (v !== null && v !== undefined && v !== '') params[k] = v;
      const local = {...params}; for (const k of MARCAS) delete local[k];
      try { localStorage.setItem(LS, JSON.stringify(local)); } catch {}
      if (JSON.stringify(MARCAS.map((k) => params[k] || null)) !== antes) guardarMarcas();
      todo();
    },
    onData(fn) { oyentes.push(fn); },
  };

  const arrancar = async () => {
    datos.ibkr_archivo = {status: 'loading'}; datos.velas = {status: 'loading'};
    try {
      const [r1, r2] = await Promise.all([fetch('/api/datos', {cache: 'no-store'}), fetch('/api/marcas', {cache: 'no-store'})]);
      if (!r1.ok) throw new Error('datos ' + r1.status);
      const d = await r1.json();
      datos.ibkr_archivo = {status: 'ok', data: d.ibkr_archivo};
      datos.velas = {status: 'ok', data: d.velas};
      if (r2.ok) {
        const m = await r2.json();
        Object.assign(nivelesBase, m.niveles || {});
        if (m.excl && m.excl.length) params.excl = m.excl; else delete params.excl;
        if (m.fuera_est && m.fuera_est.length) params.fuera_est = m.fuera_est; else delete params.fuera_est;
      }
    } catch (e) {
      console.error(e);
      datos.ibkr_archivo = {status: 'error', error: String(e)}; datos.velas = {status: 'error', error: String(e)};
      aviso('No se pudieron cargar los datos de Neon.');
    }
    listo = true; calcular(); pintar();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else setTimeout(arrancar);
})();
