import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Pieza, { scrollDentro } from './Pieza.jsx'
import { useImagen } from './imagenes.js'
import { FUENTES, RADIOS, normalizarMarca, paletaDePixeles, marcaDesdePaleta, colorValido } from '../lib/marca.js'
import {
  TIPOS_PIEZA, tipoPieza, seccionesDe, labelSeccion, piezaNueva, cambiarPieza, cambiarSeccion, cambiarItem,
  agregarSeccion, duplicarSeccion, borrarSeccion, moverSeccion, agregarItem, borrarItem, MAX_SECCIONES,
} from '../lib/piezas.js'

/*
 * El Estudio: la vista previa grande de la pieza de un cuadro (landing, app, dashboard, mail o WhatsApp),
 * editable con un clic. A la izquierda, la marca del cliente (se guarda para todo el proyecto en esa fase,
 * así lo próximo que se cree ya sale igual) y la lista de secciones. "Probar" la muestra como al presentar,
 * para usarla en vivo sin salir.
 */

const AZUL = '#0A63E8'

const CSS = `
.est{position:fixed;inset:0;z-index:9000;display:grid;grid-template-rows:auto minmax(0,1fr);background:var(--bg,#f5f5f7);color:var(--text,#1d1d1f)}
.est-top{display:flex;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid var(--border,#e4e4e9);background:var(--card,#fff);flex-wrap:wrap}
.est-top h1{margin:0;font-size:17px;letter-spacing:-.02em;display:flex;align-items:center;gap:8px;min-width:0}
.est-top h1 small{font-size:13px;font-weight:500;color:var(--text-dim,#6e6e73);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:340px}
.est-top .sp{flex:1}
.est-ayuda{font-size:12.5px;color:var(--text-dim,#6e6e73)}
.est-btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:10px;font-size:13px;font-weight:650;background:var(--bg-elevated,#f5f5f7);box-shadow:inset 0 0 0 1px var(--border,#e4e4e9);color:inherit;cursor:pointer;border:0}
.est-btn:hover{filter:brightness(.97)}
.est-btn.pri{background:${AZUL};color:#fff;box-shadow:none}
.est-btn.dan{color:var(--red,#d93025)}
.est-seguro{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600}
.est-body{display:grid;grid-template-columns:300px minmax(0,1fr);min-height:0}
.est-izq{overflow-y:auto;overflow-x:hidden;padding:14px;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:12px;border-right:1px solid var(--border,#e4e4e9);background:var(--card,#fff)}
.est-sec{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:10px;padding:12px;border-radius:14px;background:var(--bg-elevated,#f5f5f7)}
.est-sec>h3{margin:0;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-dim,#6e6e73);display:flex;justify-content:space-between;align-items:center;gap:6px}
.est-sec>p{margin:0;font-size:12px;color:var(--text-dim,#6e6e73);line-height:1.45}
.est-tipos{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.est-tipo{display:flex;align-items:center;gap:7px;height:36px;padding:0 10px;border-radius:10px;background:var(--card,#fff);box-shadow:inset 0 0 0 1px var(--border,#e4e4e9);font-size:12.5px;font-weight:600;cursor:pointer;border:0;color:inherit;text-align:left}
.est-tipo.on{box-shadow:inset 0 0 0 2px ${AZUL};color:${AZUL}}
.est-logo{display:flex;align-items:center;gap:10px}
.est-logo img,.est-logo .vacio{width:44px;height:44px;border-radius:11px;object-fit:contain;background:#fff;box-shadow:inset 0 0 0 1px var(--border,#e4e4e9);display:grid;place-items:center;font-size:11px;color:var(--text-faint,#aeaeb2);flex:none}
.est-color{display:grid;grid-template-columns:auto 1fr 82px;align-items:center;gap:8px;font-size:12.5px;font-weight:600}
.est-color input[type=color]{width:30px;height:30px;padding:0;border:0;border-radius:8px;background:none;cursor:pointer}
.est-color input[type=color]::-webkit-color-swatch-wrapper{padding:0}
.est-color input[type=color]::-webkit-color-swatch{border:1px solid rgba(0,0,0,.12);border-radius:8px}
.est-color input[type=text]{height:30px;border-radius:8px;padding:0 8px;border:1px solid var(--border,#e4e4e9);background:var(--card,#fff);font:500 12px ui-monospace,Menlo,monospace;color:inherit}
.est-f{display:grid;gap:5px;font-size:12px;font-weight:600;color:var(--text-dim,#6e6e73)}
.est-f select,.est-f input{height:32px;border-radius:9px;padding:0 9px;border:1px solid var(--border,#e4e4e9);background:var(--card,#fff);font-size:13px;color:var(--text,#1d1d1f)}
.est-seg{display:flex;gap:4px;padding:3px;border-radius:10px;background:var(--card,#fff);box-shadow:inset 0 0 0 1px var(--border,#e4e4e9)}
.est-seg button{flex:1;height:28px;border-radius:8px;border:0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;color:inherit}
.est-seg button.on{background:${AZUL};color:#fff}
.est-lista{display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.est-fila{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:9px;background:var(--card,#fff);box-shadow:inset 0 0 0 1px var(--border,#e4e4e9);font-size:12.5px;cursor:pointer;border:0;text-align:left;color:inherit;width:100%;min-width:0}
.est-fila.on{box-shadow:inset 0 0 0 2px ${AZUL}}
.est-fila b{font-weight:650;white-space:nowrap}
.est-fila span{color:var(--text-dim,#6e6e73);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.est-vista{min-height:0;min-width:0;padding:22px clamp(14px,2.5vw,36px);display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);background:var(--bg,#ececf0)}
.est-aviso{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:10px 16px;border-radius:12px;background:#1d1d1f;color:#fff;font-size:13px;z-index:9100}
@media (max-width:900px){.est-body{grid-template-columns:1fr;grid-template-rows:auto minmax(560px,1fr);overflow:auto}.est-izq{border-right:0;border-bottom:1px solid var(--border,#e4e4e9)}}
`

/** Saca los colores más usados del logo (necesita que la imagen se pueda leer: CORS). */
async function coloresDelLogo(url) {
  const img = await new Promise((ok, mal) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = mal; i.src = url })
  const c = document.createElement('canvas')
  const k = Math.min(1, 96 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
  c.width = Math.max(1, Math.round((img.naturalWidth || 96) * k))
  c.height = Math.max(1, Math.round((img.naturalHeight || 96) * k))
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(img, 0, 0, c.width, c.height)
  return paletaDePixeles(x.getImageData(0, 0, c.width, c.height).data)
}

function Color({ label, valor, onCambiar, off }) {
  const [txt, setTxt] = useState(valor)
  useEffect(() => setTxt(valor), [valor])
  return (
    <label className="est-color">
      <input type="color" value={valor} onChange={(e) => onCambiar(e.target.value)} aria-label={label} disabled={off} />
      <span>{label}</span>
      <input type="text" value={txt} maxLength={7} disabled={off} onChange={(e) => { setTxt(e.target.value); const c = colorValido(e.target.value); if (c) onCambiar(c) }} onBlur={() => setTxt(valor)} />
    </label>
  )
}

export default function Estudio({ nodo, marca, ver = false, guardada, cliente, rondaLabel, logo, puede, onPieza, onMarca, subir, onCerrar }) {
  const pieza = nodo.pieza
  const [sel, setSel] = useState(null)
  const [probar, setProbar] = useState(!puede || (ver && !!nodo.pieza))
  const [m, setM] = useState(() => normalizarMarca(marca))
  const [aviso, setAviso] = useState('')
  const [seguro, setSeguro] = useState(false) // confirmar sacar la pieza, en la misma pantalla (sin diálogo del navegador)
  const [vuelta, setVuelta] = useState(0) // reinicia la pieza en vivo al volver a "Probar"
  const logoUrl = useImagen(logo)
  const primera = useRef(true)
  const marcaVista = useMemo(() => ({ ...m, nombre: m.nombre || marca.nombre }), [m, marca.nombre])

  // La marca se guarda sola, un rato después del último cambio.
  useEffect(() => {
    if (primera.current) { primera.current = false; return undefined }
    if (!puede) return undefined
    const t = setTimeout(() => onMarca(m), 600)
    return () => clearTimeout(t)
  }, [m]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!aviso) return undefined; const t = setTimeout(() => setAviso(''), 3200); return () => clearTimeout(t) }, [aviso])
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape' && !e.target.closest('[contenteditable],input,select,textarea')) onCerrar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])

  const setMarca = (k, v) => setM((x) => ({ ...x, [k]: v }))
  const ctxCuadro = { titulo: nodo.titulo, detalle: nodo.detalle, nombre: marcaVista.nombre }
  const cambiar = (f) => { if (puede && pieza) onPieza(f(pieza)) }

  const edicion = useMemo(() => (probar || !puede || !pieza ? null : {
    sel, setSel,
    pieza: (c) => cambiar((p) => cambiarPieza(p, c)),
    seccion: (id, c) => cambiar((p) => cambiarSeccion(p, id, c)),
    item: (sid, iid, c) => cambiar((p) => cambiarItem(p, sid, iid, c)),
    agregarItem: (sid) => cambiar((p) => agregarItem(p, sid)),
    borrarItem: (sid, iid) => cambiar((p) => borrarItem(p, sid, iid)),
    mover: (id, d) => cambiar((p) => moverSeccion(p, id, d)),
    duplicar: (id) => cambiar((p) => duplicarSeccion(p, id)),
    borrar: (id) => { if (pieza.secciones.length <= 1) { setAviso('La pieza necesita al menos una sección.'); return } cambiar((p) => borrarSeccion(p, id)); setSel(null) },
    subirImagen: async (sid, file, iid) => {
      try {
        setAviso('Subiendo la imagen…')
        const ruta = await subir(file)
        cambiar((p) => (iid === 'fondo' ? cambiarSeccion(p, sid, { fondo: ruta }) : iid ? cambiarItem(p, sid, iid, { imagen: ruta }) : cambiarSeccion(p, sid, { imagen: ruta })))
        setAviso('Imagen lista')
      } catch (e) { setAviso(e.message || 'No se pudo subir la imagen.') }
    },
  }), [probar, puede, pieza, sel]) // eslint-disable-line react-hooks/exhaustive-deps

  const elegirTipo = (tipo) => {
    if (!puede || (pieza && pieza.tipo === tipo)) return
    if (pieza && !window.confirm(`¿Cambiar a ${tipoPieza(tipo).label}? Lo que escribiste en esta pieza se reemplaza.`)) return
    onPieza(piezaNueva(tipo, ctxCuadro))
    setSel(null)
  }
  const sumarSeccion = (tipo) => {
    if (!tipo) return
    cambiar((p) => agregarSeccion(p, tipo, sel, ctxCuadro))
  }
  const irA = (id) => {
    setSel(id)
    setTimeout(() => scrollDentro(document.querySelector(`.est-vista [data-sec="${id}"]`), 12), 30)
  }
  const sacarColores = async () => {
    if (!logoUrl) { setAviso('Este cliente no tiene logo cargado. Subilo en el proyecto o elegí los colores a mano.'); return }
    try {
      const pal = await coloresDelLogo(logoUrl)
      if (!pal.length) { setAviso('El logo no tiene colores claros para sacar. Elegilos a mano.'); return }
      setM((x) => marcaDesdePaleta(pal, x))
      setAviso(`Listo: ${pal.length} colores del logo`)
    } catch { setAviso('No se pudo leer el logo. Elegí los colores a mano.') }
  }

  const t = pieza ? tipoPieza(pieza.tipo) : null
  return createPortal(
    <div className="est" role="dialog" aria-label="Editar la pieza">
      <style>{CSS}</style>
      <div className="est-top">
        <button type="button" className="est-btn" onClick={onCerrar}>← Lienzo</button>
        <h1>{t ? `${t.icono} ${t.label}` : 'Pieza visual'}<small>{nodo.titulo}</small></h1>
        <span className="sp" />
        {pieza && puede ? <span className="est-ayuda">{probar ? 'Así se ve al presentar: tocá, scrolleá, probá los botones' : 'Clic en cualquier texto o imagen para cambiarlo'}</span> : null}
        {pieza && puede ? (
          <div className="est-seg" style={{ width: 210 }}>
            <button type="button" className={probar ? '' : 'on'} onClick={() => setProbar(false)}>✎ Editar</button>
            <button type="button" className={probar ? 'on' : ''} onClick={() => { setProbar(true); setVuelta((v) => v + 1) }}>▶ Probar</button>
          </div>
        ) : null}
        <button type="button" className="est-btn pri" onClick={onCerrar}>Listo</button>
      </div>

      <div className="est-body">
        <aside className="est-izq">
          <section className="est-sec">
            <h3>Qué se muestra</h3>
            <div className="est-tipos">
              {TIPOS_PIEZA.map((x) => (
                <button type="button" key={x.key} className={`est-tipo${pieza && pieza.tipo === x.key ? ' on' : ''}`} onClick={() => elegirTipo(x.key)} disabled={!puede}>
                  <span>{x.icono}</span>{x.label}
                </button>
              ))}
            </div>
          </section>

          <section className="est-sec">
            <h3><span>Marca de {cliente}</span><span>{rondaLabel}</span></h3>
            <p>{guardada ? 'Es la marca del proyecto en esta fase: todo lo que se cree para este cliente sale con estos colores y fuentes.' : 'Este cliente todavía no tiene marca cargada. Elegila una vez y se usa en todo lo que se cree para él.'}</p>
            <div className="est-logo">
              {logoUrl ? <img src={logoUrl} alt="" /> : <span className="vacio">Sin logo</span>}
              <button type="button" className="est-btn" onClick={sacarColores} disabled={!puede}>✦ Sacar colores del logo</button>
            </div>
            <Color label="Principal" valor={m.primario} onCambiar={(v) => setMarca('primario', v)} off={!puede} />
            <Color label="Acento" valor={m.acento} onCambiar={(v) => setMarca('acento', v)} off={!puede} />
            <Color label="Fondo" valor={m.fondo} onCambiar={(v) => setMarca('fondo', v)} off={!puede} />
            <Color label="Texto" valor={m.texto} onCambiar={(v) => setMarca('texto', v)} off={!puede} />
            <label className="est-f">Fuente de los títulos
              <select value={m.fuenteTitulos} onChange={(e) => setMarca('fuenteTitulos', e.target.value)} disabled={!puede}>{FUENTES.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select>
            </label>
            <label className="est-f">Fuente del texto
              <select value={m.fuente} onChange={(e) => setMarca('fuente', e.target.value)} disabled={!puede}>{FUENTES.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select>
            </label>
            <div className="est-f">Esquinas
              <div className="est-seg">{RADIOS.map((r) => <button type="button" key={r.key} className={m.radio === r.key ? 'on' : ''} onClick={() => setMarca('radio', r.key)} disabled={!puede}>{r.label}</button>)}</div>
            </div>
            <label className="est-f">Nombre de la marca
              <input value={m.nombre} maxLength={60} placeholder={cliente} onChange={(e) => setMarca('nombre', e.target.value)} disabled={!puede} />
            </label>
          </section>

          {pieza ? (
            <section className="est-sec">
              <h3><span>{pieza.tipo === 'app' ? 'Pantallas' : pieza.tipo === 'whatsapp' ? 'Mensajes' : 'Secciones'}</span><span>{pieza.secciones.length}</span></h3>
              <div className="est-lista">
                {pieza.secciones.map((s) => (
                  <button type="button" key={s.id} className={`est-fila${sel === s.id ? ' on' : ''}`} onClick={() => irA(s.id)}>
                    <b>{labelSeccion(pieza.tipo, s.tipo)}</b><span>{s.titulo || s.texto || s.boton}</span>
                  </button>
                ))}
              </div>
              {puede && pieza.secciones.length < MAX_SECCIONES ? (
                <label className="est-f">Agregar {sel ? 'después de la elegida' : 'al final'}
                  <select value="" onChange={(e) => sumarSeccion(e.target.value)}>
                    <option value="">＋ Elegí qué agregar…</option>
                    {seccionesDe(pieza.tipo).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                </label>
              ) : null}
              {puede ? (
                seguro
                  ? <span className="est-seguro">¿Sacarla? <button type="button" className="est-btn dan" onClick={() => { onPieza(null); onCerrar() }}>Sí, sacarla</button><button type="button" className="est-btn" onClick={() => setSeguro(false)}>No</button></span>
                  : <button type="button" className="est-btn dan" onClick={() => setSeguro(true)}>Sacar la pieza del cuadro</button>
              ) : null}
            </section>
          ) : null}
        </aside>

        <div className="est-vista">
          {pieza
            ? <Pieza key={probar ? `vivo-${vuelta}` : 'editar'} pieza={pieza} marca={marcaVista} logo={logo} edicion={edicion} />
            : <p style={{ alignSelf: 'center', justifySelf: 'center', color: 'var(--text-dim)' }}>Elegí a la izquierda qué querés mostrar en este cuadro.</p>}
        </div>
      </div>
      {aviso ? <div className="est-aviso" role="status">{aviso}</div> : null}
    </div>,
    document.body,
  )
}
