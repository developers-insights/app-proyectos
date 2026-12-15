import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../ui.jsx'
import { I2 } from '../ui/icons2.jsx'
import ProyectoAvatar from '../ui/ProyectoAvatar.jsx'
import { esSoloLectura } from '../lib/soloLectura.js'
import { puedeVerFase2, puedeEditarFase2, marcarBorrada, reunionesYSemillas, idNuevo } from '../lib/fase2.js'
import { logoDe } from '../lib/logos.js'
import { mvpDemoUrl } from '../lib/mvps.js'
import {
  RAIZ, RONDAS_PRESENTACION, presentaciones, normalizarPresentacion, borradorPresentacion, pasosPresentacion, sugerenciasPresentacion,
  agregarHijo, cambiarNodo, ordenarArbol, sePisan, borrarNodo, reordenar, hijosDe,
} from '../lib/presentaciones.js'
import Lienzo from './Lienzo.jsx'
import Presentador, { Vista } from './Presentador.jsx'
import { procesarImagen, subirImagen } from './imagenes.js'
import Estudio from './Estudio.jsx'
import { piezaNueva } from '../lib/piezas.js'
import { marcaDe, notaMarca, notaMarcaParaGuardar } from '../lib/marca.js'
import { huella } from '../lib/guardadoCondicional.js'

/*
 * Presentaciones (menú, debajo de Fase 2). La lista por cliente; el editor es un lienzo tipo Miro (Lienzo.jsx)
 * con un panel a la izquierda que trae lo que ya se habló con el cliente (lo que salió de cada call, lo que
 * propuso la IA, las ideas, las objeciones y las demos) para colgarlo del árbol con un clic o arrastrándolo.
 * El modelo y el guion viven en src/lib/presentaciones.js; el modo presentación, en Presentador.jsx.
 */

const AZUL = '#0A63E8'

const CSS = `
.pz{padding:30px clamp(16px,3vw,40px) 72px;min-height:100%}
.pz-top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:22px}
.pz-top h1{font-size:30px;letter-spacing:-.03em}
.pz-top p{margin:6px 0 0;color:var(--text-dim);font-size:14px;max-width:620px;line-height:1.5}
.pz-new{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px;border-radius:14px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.pz-new select{height:36px;border-radius:10px;padding:0 10px;background:var(--bg-elevated);border:1px solid var(--border);font-size:13px;max-width:240px}
.pz-btn{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:10px;font-size:13px;font-weight:650;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);transition:transform .16s var(--e),background .2s}
.pz-btn:hover:not(:disabled){background:var(--card)}
.pz-btn:active:not(:disabled){transform:scale(.97)}
.pz-btn:disabled{opacity:.5;cursor:default}
.pz-btn.pri{background:${AZUL};color:#fff;box-shadow:none}
.pz-btn.pri:hover:not(:disabled){background:#0857cc}
.pz-btn.dan{color:var(--red)}
.pz-btn svg{width:16px;height:16px}
.pz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.pz-card{position:relative;display:grid;gap:12px;padding:16px;border-radius:18px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);text-align:left;cursor:pointer;transition:transform .3s var(--e),box-shadow .3s}
.pz-card:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--border),0 16px 34px -22px rgba(0,0,0,.45)}
.pz-card-h{display:flex;align-items:center;gap:10px;min-width:0}
.pz-card-h b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pz-card-h small{display:block;font-size:12px;color:var(--text-dim)}
.pz-obj{margin:0;font-size:15px;font-weight:600;line-height:1.35;letter-spacing:-.01em}
.pz-meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.pz-pill{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:650;background:var(--bg-elevated);color:var(--text-dim)}
.pz-pill.az{background:color-mix(in srgb,${AZUL} 14%,transparent);color:${AZUL}}
.pz-mini{height:140px;border-radius:12px;overflow:hidden;position:relative;box-shadow:inset 0 0 0 1px var(--border)}
.pz-vacio{padding:40px;border-radius:18px;border:2px dashed var(--border);text-align:center;color:var(--text-dim);font-size:14px;line-height:1.6}

.pze{display:grid;grid-template-rows:auto minmax(0,1fr);height:calc(100dvh - 64px);padding:14px clamp(12px,2vw,24px) 16px;gap:12px}
.pze-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.pze-top .pz-back{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--text-dim)}
.pze-top .pz-back:hover{color:var(--text)}
.pze-top h1{font-size:20px;letter-spacing:-.02em;margin:0}
.pze-top .sp{flex:1}
.pze-g{font-size:12px;color:var(--text-faint)}
.pze-body{display:grid;grid-template-columns:330px minmax(0,1fr);gap:12px;min-height:0}
.pze-body.cerrado{grid-template-columns:0 minmax(0,1fr);gap:0}
.pze-izq{min-height:0;overflow:auto;display:grid;align-content:start;gap:10px;padding-right:4px}
.pze-body.cerrado .pze-izq{visibility:hidden}
.pze-sec{display:grid;gap:9px;padding:12px;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.pze-sec>h3,.pze-det>summary{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-dim)}
.pze-det{display:grid;gap:8px;padding:12px;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.pze-det>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center}
.pze-det>summary::-webkit-details-marker{display:none}
.pze-det>summary::after{content:"›";font-size:16px;transition:transform .2s}
.pze-det[open]>summary::after{transform:rotate(90deg)}
.pze-det[open]>summary{margin-bottom:4px}
.pz-f{display:grid;gap:5px}
.pz-f>span{font-size:12px;font-weight:600;color:var(--text-dim)}
.pz-f input,.pz-f textarea,.pz-f select{width:100%;border-radius:10px;padding:7px 10px;background:var(--bg-elevated);border:1px solid var(--border);font-size:13px;line-height:1.45}
.pz-f textarea{resize:vertical;min-height:54px}
.pze-cli{display:flex;align-items:center;gap:10px}
.pze-cli b{font-size:14px}
.pze-cli small{display:block;font-size:11.5px;color:var(--text-dim)}
.pze-dest{margin:0;font-size:12px;color:var(--text-dim);line-height:1.45;padding:9px 11px;border-radius:12px;background:color-mix(in srgb,${AZUL} 9%,transparent)}
.pze-dest b{color:var(--text)}
.pze-buscar{width:100%;height:34px;border-radius:10px;padding:0 11px;background:var(--bg-elevated);border:1px solid var(--border);font-size:13px}
.pze-grupo{display:grid;gap:6px}
.pze-grupo>small{font-size:11.5px;font-weight:650;color:var(--text-dim);display:flex;justify-content:space-between;gap:8px}
.pze-sug{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;padding:8px 8px 8px 11px;border-radius:11px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);cursor:grab;transition:box-shadow .2s,transform .15s}
.pze-sug:hover{box-shadow:inset 0 0 0 1px color-mix(in srgb,${AZUL} 55%,var(--border))}
.pze-sug:active{cursor:grabbing;transform:scale(.99)}
.pze-sug.usada{opacity:.55}
.pze-sug p{margin:0;font-size:12.5px;line-height:1.4;min-width:0}
.pze-sug p em{display:block;font-style:normal;font-size:11.5px;color:var(--text-faint);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pze-sug .gusto{color:#ff375f;margin-right:4px}
.pze-sug .ok{color:var(--green);margin-right:4px}
.pze-add{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:${AZUL};color:#fff;font-size:17px;font-weight:600;flex:none}
.pze-add:hover{background:#0857cc}
.pze-mini{font-size:11.5px;font-weight:650;color:${AZUL};justify-self:start}
.pze-nada{font-size:12px;color:var(--text-faint);line-height:1.5;margin:0}
.pze-aviso{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:10px 16px;border-radius:12px;background:#1d1d1f;color:#fff;font-size:13px;z-index:50;box-shadow:0 14px 34px -12px rgba(0,0,0,.5)}
@media (max-width:900px){.pze{height:auto}.pze-body{grid-template-columns:1fr}.pze-body .lz{height:70vh}}
`

const rondaLabel = (k) => (RONDAS_PRESENTACION.find((r) => r.key === k) || {}).label || ''
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

/* ───────────────────────── Panel de la izquierda ───────────────────────── */

function Sug({ s, usada, onAgregar, extra, off }) {
  return (
    <div className={`pze-sug${usada ? ' usada' : ''}`} draggable={!off}
      onDragStart={(e) => { e.dataTransfer.setData('application/x-pz', JSON.stringify(s)); e.dataTransfer.effectAllowed = 'copy' }}
      title="Arrastralo sobre un cuadro, o tocá + para colgarlo del elegido">
      <p>{usada ? <span className="ok">✓</span> : s.gusto ? <span className="gusto">♥</span> : null}{s.texto}{s.detalle || extra ? <em>{extra || s.detalle}</em> : null}</p>
      {off ? <span /> : <button type="button" className="pze-add" onClick={() => onAgregar(s)} aria-label={`Colgar "${s.texto}"`}>+</button>}
    </div>
  )
}

function Panel({ b, set, setValor, sug, usados, elegido, colgar, usarObjetivo, project, puede }) {
  const [q, setQ] = useState('')
  const filtra = (x) => !q || norm(x.texto + ' ' + (x.detalle || '')).includes(norm(q))
  const usada = (x) => usados.has(norm(x.texto))
  const grupos = [
    ...sug.calls.map((c) => ({ key: `c-${c.id}`, titulo: `De la call: ${c.titulo}`, items: c.items })),
    { key: 'vender', titulo: 'Lo que propuso la IA para vender', items: sug.vender },
    { key: 'ideas', titulo: 'Ideas', items: sug.ideas },
    { key: 'obj', titulo: 'Objeciones para responder', items: sug.objeciones },
  ].map((g) => ({ ...g, items: g.items.filter(filtra) })).filter((g) => g.items.length)
  const demos = sug.demos.filter(filtra)
  const off = !puede
  return (
    <aside className="pze-izq">
      <section className="pze-sec">
        <div className="pze-cli">
          <ProyectoAvatar project={project} texto={project ? project.client || project.name : ''} />
          <span><b>{project ? project.client || project.name : 'Proyecto'}</b><small>{rondaLabel(b.ronda)} · {b.nodos.length} cuadros</small></span>
        </div>
        <label className="pz-f"><span>Título</span><input value={b.titulo} onChange={(e) => set('titulo', e.target.value)} disabled={off} maxLength={90} /></label>
        <label className="pz-f"><span>Qué se presenta</span>
          <select value={b.ronda} onChange={(e) => set('ronda', e.target.value)} disabled={off}>
            {RONDAS_PRESENTACION.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
        </label>
      </section>

      <section className="pze-sec">
        <h3>Sugerencias</h3>
        <p className="pze-dest">Se cuelgan de <b>{elegido ? elegido.titulo : 'el objetivo'}</b>. Elegí otro cuadro en el lienzo o arrastrá la sugerencia encima del que quieras.</p>
        <input className="pze-buscar" placeholder="Buscar en lo que se habló…" value={q} onChange={(e) => setQ(e.target.value)} />
        {sug.objetivos.length ? (
          <div className="pze-grupo">
            <small><span>Para el objetivo (el deseo de fondo)</span></small>
            {sug.objetivos.map((o) => (
              <div key={o} className="pze-sug" style={{ cursor: 'default' }}>
                <p>{o}</p>
                {off ? <span /> : <button type="button" className="pze-mini" onClick={() => usarObjetivo(o)}>Usar</button>}
              </div>
            ))}
          </div>
        ) : null}
        {grupos.map((g) => (
          <div key={g.key} className="pze-grupo">
            <small><span>{g.titulo}</span><span>{g.items.length}</span></small>
            {g.items.map((s) => <Sug key={s.id} s={s} off={off} usada={usada(s)} onAgregar={colgar} extra={s.hijos && s.hijos.length ? `Incluye: ${s.hijos.map((h) => h.texto).join(', ')}` : ''} />)}
          </div>
        ))}
        {demos.length ? (
          <div className="pze-grupo">
            <small><span>Demos para mostrar en vivo</span><span>{demos.length}</span></small>
            {demos.map((d) => <Sug key={d.id} s={d} off={off} usada={usada(d)} onAgregar={colgar} extra={d.url.replace(/^https?:\/\//, '')} />)}
          </div>
        ) : null}
        {!grupos.length && !demos.length && !sug.objetivos.length
          ? <p className="pze-nada">{q ? 'Nada con esa búsqueda.' : 'Todavía no hay calls analizadas ni propuesta para este cliente. Cargá la call en Fase 2 y las sugerencias aparecen acá.'}</p>
          : null}
      </section>

      <details className="pze-det">
        <summary>Apertura y cierre</summary>
        <label className="pz-f"><span>Dónde está hoy (abre la presentación)</span><textarea value={b.hoy} onChange={(e) => set('hoy', e.target.value)} disabled={off} maxLength={280} placeholder={sug.hoy || 'Hoy todo pasa por WhatsApp y planillas…'} /></label>
        <label className="pz-f"><span>El resultado</span><input value={b.valor.resultado} onChange={(e) => setValor('resultado', e.target.value)} disabled={off} maxLength={160} placeholder={b.objetivo} /></label>
        <label className="pz-f"><span>Por qué es seguro que funciona</span><input value={b.valor.certeza} onChange={(e) => setValor('certeza', e.target.value)} disabled={off} maxLength={160} /></label>
        <label className="pz-f"><span>En cuánto tiempo</span><input value={b.valor.tiempo} onChange={(e) => setValor('tiempo', e.target.value)} disabled={off} maxLength={120} placeholder="6 semanas" /></label>
        <label className="pz-f"><span>Su esfuerzo</span><input value={b.valor.esfuerzo} onChange={(e) => setValor('esfuerzo', e.target.value)} disabled={off} maxLength={160} /></label>
        <label className="pz-f"><span>Frase final (cierra la presentación)</span><input value={b.cierre} onChange={(e) => set('cierre', e.target.value)} disabled={off} maxLength={160} placeholder={sug.siguientePaso} /></label>
      </details>
    </aside>
  )
}

/* ───────────────────────── Editor ───────────────────────── */

function Editor({ inicial, project, puede, store, myId, items, demos, onVolver, onPresentar, onBorrar }) {
  const { supabase } = useApp()
  const [b, setB] = useState(inicial)
  const [guardado, setGuardado] = useState('')
  const [seleccion, setSeleccion] = useState(RAIZ)
  const [panel, setPanel] = useState(true)
  const [aviso, setAviso] = useState('')
  const [estudio, setEstudio] = useState(null) // id del cuadro cuya pieza se está editando
  const [verPieza, setVerPieza] = useState(false) // se abrió tocando su cuadro: arranca mostrándola, no editándola
  // Sólo depende de lo que se edita (b). Si dependiera de `inicial`, cada guardado traía una lista nueva,
  // eso cambiaba `p` y volvía a guardar: el editor abierto escribía en la base sin parar.
  const base = useRef(inicial).current
  const p = useMemo(() => normalizarPresentacion(b) || base, [b, base])

  // Concurrencia: `version` es el updatedAt de la copia sobre la que se edita y `guardada` la huella de
  // lo último que está en la base. Sólo se guarda si el contenido cambió de verdad (mirar, hacer clic en
  // un cuadro o presentar no escribe nada) y sólo si la base sigue en `version`: si otra pestaña guardó
  // después, se recarga su versión en vez de pisarla.
  const version = useRef(inicial.updatedAt || null)
  const guardada = useRef(huella(p))
  const pRef = useRef(p)
  pRef.current = p
  const enCurso = useRef(null)
  const adoptar = useCallback((x, avisar) => {
    const n = normalizarPresentacion(x)
    if (!n) return
    version.current = x.updatedAt || null
    guardada.current = huella(n)
    setB(n)
    setGuardado('')
    if (avisar) setAviso('Esta presentación cambió en otra pestaña; se recargó.')
  }, [])
  const guardar = useCallback(() => {
    // Uno a la vez: si ya hay un guardado en curso, éste espera y guarda lo último.
    const correr = async () => {
      const q = pRef.current
      const h = huella(q)
      if (h === guardada.current) { setGuardado((g) => (g === 'Guardando…' ? 'Guardado' : g)); return }
      let r = null
      try {
        r = await store.patchIf(q.id, (x) => {
          const { ramas: _r, objetivoDetalle: _o, ...resto } = x
          return { ...resto, ...q, at: x.at || q.at, by: myId || null }
        }, version.current)
      } catch { r = null }
      if (r && r.item) { version.current = r.item.updatedAt; guardada.current = h; setGuardado(huella(pRef.current) === h ? 'Guardado' : 'Guardando…') }
      else if (r && r.conflicto) adoptar(r.conflicto, true)
      else if (r && r.borrada) { setGuardado(''); setAviso('Esta presentación se borró en otra pestaña.') }
      else setGuardado('Sin conexión: no se guardó')
    }
    enCurso.current = (enCurso.current || Promise.resolve()).then(correr, correr)
    return enCurso.current
  }, [store, myId, adoptar])

  useEffect(() => {
    if (!puede || huella(p) === guardada.current) return undefined
    setGuardado('Guardando…')
    const t = setTimeout(guardar, 700)
    return () => clearTimeout(t)
  }, [p]) // eslint-disable-line react-hooks/exhaustive-deps

  // Llegó por realtime una versión más nueva (otra pestaña guardó): si acá no hay cambios sin guardar, se
  // toma ésa. Si los hay, el próximo guardado choca con la condición y recarga igual, sin pisar.
  useEffect(() => {
    if ((inicial.updatedAt || '') <= (version.current || '')) return
    if (huella(pRef.current) === guardada.current) adoptar(inicial, true)
  }, [inicial, adoptar])

  // Al ocultar o cerrar la pestaña, o al volver a la lista, no esperar el debounce.
  useEffect(() => {
    if (!puede) return undefined
    const ya = () => { if (huella(pRef.current) !== guardada.current) guardar() }
    const onHide = () => { if (document.visibilityState === 'hidden') ya() }
    window.addEventListener('pagehide', ya)
    document.addEventListener('visibilitychange', onHide)
    return () => { window.removeEventListener('pagehide', ya); document.removeEventListener('visibilitychange', onHide); ya() }
  }, [puede, guardar])
  useEffect(() => { if (!aviso) return undefined; const t = setTimeout(() => setAviso(''), 3200); return () => clearTimeout(t) }, [aviso])

  const set = (k, v) => setB((x) => ({ ...x, [k]: v }))
  const setValor = (k, v) => setB((x) => ({ ...x, valor: { ...x.valor, [k]: v } }))
  const pid = project && project.id
  const ronda = b.ronda === 'fase3' ? 'fase3' : 'fase2'
  const sug = useMemo(() => sugerenciasPresentacion({ items, projectId: pid, reuniones: pid ? reunionesYSemillas(items, pid, ronda).reuniones : [], demos }), [items, pid, ronda, demos])
  const usados = useMemo(() => new Set(p.nodos.map((n) => norm(n.titulo))), [p.nodos])
  const logo = logoDe(project)
  const notaM = useMemo(() => notaMarca(items, pid, p.ronda), [items, pid, p.ronda])
  const marca = useMemo(() => marcaDe(items, pid, p.ronda, project), [items, pid, p.ronda, project])
  const guardarMarca = useCallback((m) => {
    if (!puede || !pid) return
    const nota = notaMarcaParaGuardar({ actual: notaM, projectId: pid, ronda: p.ronda, marca: m, by: myId || null, id: idNuevo() })
    if (notaM && nota.id === notaM.id) store.patch(notaM.id, () => nota)
    else store.create(nota)
  }, [puede, pid, notaM, p.ronda, myId, store])

  // Las acciones del lienzo: estables y siempre sobre el último árbol.
  const acciones = useMemo(() => {
    // Si cambió la forma del árbol (cuadros, ramas, orden, imágenes o piezas), se vuelve a ordenar solo.
    const firma = (ns) => ns.map((n) => `${n.id}:${n.padre}:${n.imagen ? 1 : 0}:${n.pieza ? 1 : 0}`).join('|')
    // También si un texto más largo hizo crecer un cuadro y ahora tapa a otro (arrastrar no reordena).
    const arbol = (f, moviendo = false) => setB((x) => {
      let r = f({ nodos: x.nodos })
      if (firma(r.nodos) !== firma(x.nodos) || (!moviendo && sePisan(r.nodos))) r = ordenarArbol(r)
      return { ...x, ...r }
    })
    return {
      cambiar: (id, c) => arbol((a) => cambiarNodo(a, id, c)),
      mover: (id, pos) => arbol((a) => cambiarNodo(a, id, { x: Math.round(pos.x), y: Math.round(pos.y) }), true),
      agregar: (padre) => { const id = idNuevo(); arbol((a) => agregarHijo(a, padre, { id, titulo: 'Nuevo cuadro' })); setSeleccion(id); return id },
      borrar: (id) => { arbol((a) => borrarNodo(a, id)); setSeleccion(RAIZ) },
      reordenar: (id, d) => arbol((a) => reordenar(a, id, d)),
      colgar: (s, padre, pos) => {
        const id = idNuevo()
        arbol((a) => {
          let r = agregarHijo(a, padre, { id, titulo: s.texto, detalle: s.detalle || '', demo: s.url || '', ...(pos || {}) })
          for (const h of s.hijos || []) r = agregarHijo(r, id, { titulo: h.texto })
          return r
        })
        return id
      },
      ordenar: () => setB((x) => ({ ...x, ...ordenarArbol({ nodos: x.nodos }) })),
      abrirPieza: (id, ver = false) => { setVerPieza(!!ver); setEstudio(id) },
      subirImagen: async (id, file) => {
        try {
          setAviso('Subiendo la imagen…')
          const ruta = await subirImagen(supabase, pid, await procesarImagen(file))
          arbol((a) => cambiarNodo(a, id, { imagen: ruta }))
          setAviso('Imagen lista')
        } catch (e) { setAviso(e.message || 'No se pudo subir la imagen.') }
      },
    }
  }, [supabase, pid])

  // Al abrir una presentación con cuadros encimados (o que crecieron al dejar de cortar el texto), se ordena una vez.
  const revisada = useRef(null)
  useEffect(() => {
    if (!puede || revisada.current === b.id) return
    revisada.current = b.id
    if (sePisan(p.nodos)) acciones.ordenar()
  }, [b.id, puede]) // eslint-disable-line react-hooks/exhaustive-deps

  const elegido = p.nodos.find((n) => n.id === seleccion) || null
  // Al abrir el Estudio en un cuadro sin pieza, arranca con una landing armada con su título y detalle.
  const nodoEstudio = estudio ? p.nodos.find((n) => n.id === estudio) || null : null
  const cerrarEstudio = useCallback(() => setEstudio(null), [])
  useEffect(() => {
    if (nodoEstudio && !nodoEstudio.pieza && puede) acciones.cambiar(nodoEstudio.id, { pieza: piezaNueva('landing', { titulo: nodoEstudio.titulo, detalle: nodoEstudio.detalle, nombre: marca.nombre }) })
  }, [estudio]) // eslint-disable-line react-hooks/exhaustive-deps
  const colgar = (s) => { if (!puede) return; const id = acciones.colgar(s, elegido ? elegido.id : RAIZ); setSeleccion(id); document.querySelector('.lz')?.focus({ preventScroll: true }) }
  const usarObjetivo = (o) => acciones.cambiar(RAIZ, { titulo: o })

  return (
    <div className="pze">
      <div className="pze-top">
        <button type="button" className="pz-back" onClick={onVolver}>← Presentaciones</button>
        <h1>{b.titulo || 'Presentación'}</h1>
        <span className="pze-g">{puede ? guardado : 'Sólo lectura'}</span>
        <span className="sp" />
        <button type="button" className="pz-btn" onClick={() => setPanel((v) => !v)}>{panel ? '⟨ Ocultar panel' : 'Sugerencias ⟩'}</button>
        {puede ? <button type="button" className="pz-btn dan" onClick={onBorrar}>Borrar</button> : null}
        <button type="button" className="pz-btn pri" onClick={() => onPresentar(p)}><I2.tree /> Presentar · {pasosPresentacion(p).length} pasos</button>
      </div>
      <div className={`pze-body${panel ? '' : ' cerrado'}`}>
        <Panel b={b} set={set} setValor={setValor} sug={sug} usados={usados} elegido={elegido} colgar={colgar} usarObjetivo={usarObjetivo} project={project} puede={puede} />
        <Lienzo p={p} acciones={acciones} seleccion={seleccion} setSeleccion={setSeleccion} puede={puede} logo={logo} marca={marca} />
      </div>
      {aviso ? <div className="pze-aviso" role="status">{aviso}</div> : null}
      {nodoEstudio ? (
        <Estudio key={nodoEstudio.id} nodo={nodoEstudio} marca={marca} ver={verPieza} guardada={!!notaM} cliente={project ? project.client || project.name : 'el cliente'} rondaLabel={rondaLabel(p.ronda)}
          logo={logo} puede={puede} onMarca={guardarMarca} onCerrar={cerrarEstudio}
          onPieza={(pz) => acciones.cambiar(nodoEstudio.id, { pieza: pz })}
          subir={async (file) => subirImagen(supabase, pid, await procesarImagen(file))} />
      ) : null}
    </div>
  )
}

/* ───────────────────────────── Pantalla ───────────────────────────── */

export default function Presentaciones() {
  const { data, myId, fase2Store } = useApp()
  const me = (data.team || []).find((u) => u.id === myId) || null
  const puede = !!fase2Store && !esSoloLectura() && (!me || puedeEditarFase2(me))
  const items = fase2Store?.items || []
  const lista = useMemo(() => presentaciones(items), [items])
  const proyectos = useMemo(() => (data.projects || []).filter((p) => p && !p.deletedAt && p.kind !== 'interno')
    .sort((a, b) => String(a.client || a.name).localeCompare(String(b.client || b.name))), [data.projects])
  const porId = useMemo(() => new Map((data.projects || []).map((p) => [p.id, p])), [data.projects])
  const [abierta, setAbierta] = useState(null)
  const [enVivo, setEnVivo] = useState(null)
  const [pid, setPid] = useState('')
  const [ronda, setRonda] = useState('fase2')
  const cerrar = useCallback(() => setEnVivo(null), [])

  const demosDe = useCallback((proj) => {
    if (!proj) return []
    const out = []
    if (proj.productionUrl) out.push({ titulo: `${proj.name} (en producción)`, url: proj.productionUrl })
    for (const m of data.mvps || []) if (m && m.projectId === proj.id && mvpDemoUrl(m)) out.push({ titulo: m.title || 'MVP', url: mvpDemoUrl(m) })
    return out
  }, [data.mvps])

  if (me && !puedeVerFase2(me)) {
    return <div className="pz"><style>{CSS}</style><p style={{ color: 'var(--text-dim)' }}>Esta sección es sólo para el equipo comercial.</p></div>
  }

  const nombre = (p) => (p ? p.client || p.name : 'Proyecto')
  const crear = async (conRamas) => {
    const project = porId.get(pid)
    if (!project || !puede) return
    const p = borradorPresentacion({ project, items, ronda, conRamas, by: myId || null })
    const r = await fase2Store.create(p)
    if (!(r && r.error)) setAbierta(p.id)
  }
  const actual = abierta ? lista.find((x) => x.id === abierta) : null
  const proyVivo = enVivo ? porId.get(enVivo.projectId) : null
  const escenario = enVivo ? createPortal(<Presentador p={enVivo} cliente={nombre(proyVivo)} logo={logoDe(proyVivo)} marca={marcaDe(items, enVivo.projectId, enVivo.ronda, proyVivo)} onSalir={cerrar} />, document.body) : null

  if (actual) {
    const project = porId.get(actual.projectId)
    return (
      <>
        <style>{CSS}</style>
        <Editor key={actual.id} inicial={actual} project={project} puede={puede} store={fase2Store} myId={myId} items={items} demos={demosDe(project)}
          onVolver={() => setAbierta(null)} onPresentar={setEnVivo}
          onBorrar={() => { if (window.confirm('¿Borrar esta presentación?')) { fase2Store.patch(actual.id, (x) => marcarBorrada(x)); setAbierta(null) } }} />
        {escenario}
      </>
    )
  }

  return (
    <div className="pz">
      <style>{CSS}</style>
      <div className="pz-top">
        <div>
          <h1>Presentaciones</h1>
          <p>Un árbol en vez de slides: en el centro lo que el cliente quiere lograr y, rama por rama, cómo lo hacemos nosotros. Lo armás como en Miro, con lo que ya se habló en las calls a mano.</p>
        </div>
        {puede ? (
          <div className="pz-new">
            <select value={pid} onChange={(e) => setPid(e.target.value)} aria-label="Cliente">
              <option value="">Elegí un cliente…</option>
              {proyectos.map((p) => <option key={p.id} value={p.id}>{p.client && p.client !== p.name ? `${p.client} · ${p.name}` : p.name}</option>)}
            </select>
            <select value={ronda} onChange={(e) => setRonda(e.target.value)} aria-label="Qué se presenta">
              {RONDAS_PRESENTACION.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
            <button type="button" className="pz-btn pri" onClick={() => crear(false)} disabled={!pid}><I2.tree /> Empezar con el objetivo</button>
            <button type="button" className="pz-btn" onClick={() => crear(true)} disabled={!pid} title="Cuelga de entrada lo que la IA propuso vender">Armada con la Fase 2</button>
          </div>
        ) : null}
      </div>
      {lista.length ? (
        <div className="pz-grid">
          {lista.map((p) => {
            const proj = porId.get(p.projectId)
            return (
              <div key={p.id} className="pz-card" role="button" tabIndex={0} onClick={() => setAbierta(p.id)} onKeyDown={(e) => { if (e.key === 'Enter') setAbierta(p.id) }}>
                <div className="pz-card-h">
                  <ProyectoAvatar project={proj} texto={nombre(proj)} />
                  <span style={{ minWidth: 0 }}><b>{p.titulo}</b><small>{nombre(proj)}</small></span>
                </div>
                <div className="pz-mini"><Vista p={p} margen={14} /></div>
                <p className="pz-obj">{p.objetivo}</p>
                <div className="pz-meta">
                  <span className="pz-pill az">{rondaLabel(p.ronda)}</span>
                  <span className="pz-pill">{hijosDe(p.nodos, RAIZ).length} ramas</span>
                  <span className="pz-pill">{pasosPresentacion(p).length} pasos</span>
                  <span style={{ flex: 1 }} />
                  <button type="button" className="pz-btn pri" onClick={(e) => { e.stopPropagation(); setEnVivo(p) }}>Presentar</button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="pz-vacio">Todavía no hay presentaciones.<br />Elegí un cliente arriba: arrancás con su objetivo en el centro y vas colgando ramas con lo que se habló en las calls.</div>
      )}
      {escenario}
    </div>
  )
}
