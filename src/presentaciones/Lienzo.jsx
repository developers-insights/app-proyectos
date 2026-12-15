import React, { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Panel, Handle, Position, BaseEdge, useInternalNode, useReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/base.css'
import { RAIZ, EFECTOS, MAX_NODOS, MAX_NIVEL, layoutArbol, piezasArbol, hijosDe, curva, demoValida, imagenValida } from '../lib/presentaciones.js'
import { CuadroPieza } from './Pieza.jsx'
import { Tarjeta, CSS_TARJETA, AZUL, SF } from './Tarjeta.jsx'

/*
 * El árbol se edita en el lienzo, como en Miro: arrastrás los cuadros, doble clic para escribir, el "+" del
 * costado cuelga un cuadro nuevo, y la barra de arriba del cuadro elegido le pone imagen (o el logo del
 * cliente), reverso para darlo vuelta, demo en vivo, efecto de entrada y estilo. Las sugerencias del panel
 * de la izquierda se arrastran sobre un cuadro para colgarlas de él. Teclas con un cuadro elegido: Tab suma
 * un hijo, Enter edita, Supr lo borra.
 */

export const LienzoCtx = createContext(null)

export const CSS_LIENZO = `
.lz:focus,.lz:focus-visible{outline:none!important;box-shadow:inset 0 0 0 1px var(--border)}
.lz{position:relative;height:100%;min-height:520px;border-radius:20px;overflow:hidden;background:#fbfbfd;box-shadow:inset 0 0 0 1px var(--border);outline:none}
.lz .react-flow{background:transparent}
.lz .react-flow__pane{cursor:grab}
.lz .react-flow__pane.dragging{cursor:grabbing}
.lz .react-flow__node{cursor:grab}
.lz .react-flow__node.dragging{cursor:grabbing}
.lz .react-flow__handle{opacity:0;pointer-events:none;width:1px;height:1px;min-width:0;min-height:0;border:0}
.lz .react-flow__edges{pointer-events:none}
.lz-nodo{position:relative}
.lz-nodo.sel .tj-frente{box-shadow:0 0 0 2.5px ${AZUL},0 26px 60px -26px rgba(10,99,232,.5)!important}
.lz-nodo.cae .tj-frente{box-shadow:0 0 0 3px #28c840,0 0 0 9px rgba(40,200,64,.18)!important}
.lz-mas{position:absolute;top:50%;right:-17px;transform:translateY(-50%) scale(.7);width:32px;height:32px;border-radius:50%;border:0;display:grid;place-items:center;
  background:${AZUL};color:#fff;font:600 20px/1 ${SF};cursor:pointer;opacity:0;transition:opacity .18s,transform .18s;box-shadow:0 6px 16px -6px rgba(10,99,232,.7);z-index:3}
.lz-nodo:hover .lz-mas,.lz-nodo.sel .lz-mas{opacity:1;transform:translateY(-50%) scale(1)}
.lz-mas:hover{transform:translateY(-50%) scale(1.12)!important}
.lz-barra{position:absolute;left:50%;bottom:calc(100% + 12px);transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:5px;border-radius:14px;background:#1d1d1f;color:#fff;
  box-shadow:0 14px 34px -12px rgba(0,0,0,.5);white-space:nowrap;z-index:5;font-family:${SF};cursor:default}
.lz-barra button,.lz-barra label,.lz-barra select{height:30px;padding:0 9px;border-radius:9px;border:0;background:transparent;color:#fff;font:600 12px/1 ${SF};cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.lz-barra button:hover,.lz-barra label:hover,.lz-barra select:hover{background:rgba(255,255,255,.12)}
.lz-barra button[aria-pressed="true"]{background:${AZUL}}
.lz-barra button:disabled{opacity:.35;cursor:default;background:transparent}
.lz-barra select{appearance:none;-webkit-appearance:none;padding-right:9px}
.lz-barra select option{color:#1d1d1f}
.lz-barra .sep{width:1px;height:18px;background:rgba(255,255,255,.18);margin:0 3px}
.lz-barra .dan:hover{background:rgba(255,69,58,.3)}
.lz-pop{position:absolute;left:50%;top:calc(100% + 12px);transform:translateX(-50%);display:flex;gap:6px;padding:8px;border-radius:14px;background:#fff;box-shadow:0 0 0 1px #e4e4e9,0 18px 40px -16px rgba(0,0,0,.35);z-index:5;width:360px;font-family:${SF}}
.lz-pop input{flex:1;min-width:0;height:32px;border-radius:9px;border:1px solid #d9d9e0;padding:0 10px;font:400 13px/1 ${SF};color:#1d1d1f;background:#fff}
.lz-pop button{height:32px;padding:0 12px;border-radius:9px;border:0;background:${AZUL};color:#fff;font:600 12.5px/1 ${SF};cursor:pointer}
.lz-pop button.sec{background:#F5F5F7;color:#1d1d1f}
.lz-ed{width:100%;border:0;outline:0;resize:none;background:rgba(255,255,255,.75);border-radius:8px;padding:4px 6px;margin:0 -6px;font:inherit;color:inherit;line-height:1.2}
.lz-ed.t{font-weight:650;letter-spacing:-.02em}
.tj-n0 .lz-ed.t{font-size:26px;text-align:center}
.tj-n1 .lz-ed.t{font-size:19px}
.tj-n2 .lz-ed.t{font-size:15px}
.lz-ed.d{font-size:12.5px;color:#3a3a3f;line-height:1.4}
.tj-atras .lz-ed{background:rgba(255,255,255,.14);color:#fff;font-size:17px;font-weight:600;height:100%}
.tj-atras .lz-ed::placeholder{color:rgba(255,255,255,.6)}
.lz-ctl{display:flex;gap:6px}
.lz-ctl button{height:34px;min-width:34px;padding:0 10px;border-radius:10px;border:0;background:#fff;color:#1d1d1f;font:600 13px/1 ${SF};cursor:pointer;box-shadow:0 0 0 1px #e4e4e9,0 4px 12px -6px rgba(0,0,0,.2)}
.lz-ctl button:hover{background:#F5F5F7}
.lz-ayuda{font:500 12px/1.4 ${SF};color:#8e8e93;background:rgba(255,255,255,.85);padding:6px 10px;border-radius:10px}
@media (max-width:1400px){.lz-ayuda{display:none}}
.lz-ayuda kbd{font:600 11px/1 ${SF};padding:2px 5px;border-radius:5px;background:#EDEDF0;color:#1d1d1f}
`

/* ───────────────────────── Línea padre → hijo, de centro a centro ───────────────────────── */

const Rama = memo(function Rama({ id, source, target, data }) {
  const a = useInternalNode(source)
  const b = useInternalNode(target)
  if (!a || !b) return null
  const c = (n) => ({ x: n.internals.positionAbsolute.x + (n.measured?.width || 0) / 2, y: n.internals.positionAbsolute.y + (n.measured?.height || 0) / 2 })
  const fuerte = data?.nivel === 1
  if (data?.pieza) return <BaseEdge id={id} path={curva(c(a), c(b))} style={{ stroke: '#8fb3f0', strokeWidth: 2, strokeDasharray: '2 8', strokeLinecap: 'round' }} />
  return <BaseEdge id={id} path={curva(c(a), c(b))} style={{ stroke: fuerte ? AZUL : '#b9cff5', strokeWidth: fuerte ? 3 : 2, strokeLinecap: 'round' }} />
})

/* ───────────────────────── El cuadro editable ───────────────────────── */

function Editable({ valor, onListo, clase, placeholder, max }) {
  const [v, setV] = useState(valor || '')
  const ref = useRef(null)
  useEffect(() => { ref.current?.focus(); ref.current?.select() }, [])
  return (
    <textarea ref={ref} className={`lz-ed nodrag nowheel ${clase}`} value={v} maxLength={max} placeholder={placeholder} rows={clase === 't' ? 2 : 3}
      onChange={(e) => setV(e.target.value)} onBlur={() => onListo(v)}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && clase === 't')) {
          // Vuelve el foco al lienzo para que Tab / Supr sigan andando sobre el cuadro.
          const lz = e.currentTarget.closest('.lz')
          e.preventDefault(); e.currentTarget.blur(); lz?.focus({ preventScroll: true })
        }
      }} />
  )
}

function Pop({ valor, placeholder, onGuardar, onCerrar, onQuitar }) {
  const [v, setV] = useState(valor || '')
  return (
    <div className="lz-pop nodrag nowheel" onMouseDown={(e) => e.stopPropagation()}>
      <input autoFocus value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') onGuardar(v); if (e.key === 'Escape') onCerrar() }} />
      {onQuitar && valor ? <button type="button" className="sec" onClick={onQuitar}>Quitar</button> : null}
      <button type="button" onClick={() => onGuardar(v)}>Listo</button>
    </div>
  )
}

const ESTILOS = ['normal', 'destacado', 'suave']
const NOMBRE_ESTILO = { normal: 'Normal', destacado: 'Destacado', suave: 'Suave' }

const NodoTarjeta = memo(function NodoTarjeta({ id, data, selected }) {
  const x = useContext(LienzoCtx)
  const n = data.nodo
  const [editando, setEditando] = useState(null) // 'titulo' | 'detalle' | 'reverso'
  const [pop, setPop] = useState(null) // 'demo' | 'url'
  const [volteado, setVolteado] = useState(false)
  useEffect(() => { if (!selected) { setPop(null); setVolteado(false); setEditando(null) } }, [selected])
  useEffect(() => { if (x.editar === id) { setEditando(volteado ? 'reverso' : 'titulo'); x.setEditar(null) } }, [x.editar]) // eslint-disable-line react-hooks/exhaustive-deps
  const cambiar = (c) => x.cambiar(id, c)
  const puedeHijo = x.puede && x.total < MAX_NODOS && n.nivel < MAX_NIVEL
  return (
    <div className={`lz-nodo${selected ? ' sel' : ''}${x.cae === id ? ' cae' : ''}`}
      onDoubleClick={(e) => { if (!x.puede) return; e.stopPropagation(); setEditando(volteado ? 'reverso' : e.target.closest('.tj-d') ? 'detalle' : 'titulo') }}>
      <Handle type="target" position={Position.Top} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} isConnectable={false} />
      <Tarjeta nodo={n} num={data.num} girado={volteado} pista
        titulo={editando === 'titulo' ? <Editable clase="t" valor={n.titulo} max={120} placeholder="Título" onListo={(v) => { cambiar({ titulo: v.trim() || n.titulo }); setEditando(null) }} /> : undefined}
        detalle={editando === 'detalle' ? <Editable clase="d" valor={n.detalle} max={400} placeholder="Detalle (opcional)" onListo={(v) => { cambiar({ detalle: v }); setEditando(null) }} /> : undefined}
        atras={editando === 'reverso' || (volteado && !n.reverso && x.puede)
          ? <Editable clase="d" valor={n.reverso} max={280} placeholder="Lo que se revela al darlo vuelta…" onListo={(v) => { cambiar({ reverso: v }); setEditando(null) }} />
          : undefined} />
      {selected && x.puede ? (
        <div className="lz-barra nodrag" onMouseDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => x.agregar(id)} disabled={!puedeHijo} title="Colgar un cuadro nuevo (Tab)">＋ Cuadro</button>
          <span className="sep" />
          <button type="button" onClick={() => setEditando('titulo')} title="Editar (Enter)">✎ Texto</button>
          <button type="button" onClick={() => setEditando('detalle')}>¶ Detalle</button>
          <label title="Subir una imagen">▣ Imagen<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) x.subirImagen(id, f) }} /></label>
          {x.logo ? <button type="button" onClick={() => cambiar({ imagen: n.imagen === x.logo ? '' : x.logo })} aria-pressed={n.imagen === x.logo} title="Usar el logo del cliente">◎ Logo</button> : null}
          <button type="button" onClick={() => setPop(pop === 'url' ? null : 'url')} title="Imagen desde un link">🔗</button>
          {n.imagen ? <button type="button" onClick={() => cambiar({ imagen: '' })} title="Sacar la imagen">✕</button> : null}
          <span className="sep" />
          <button type="button" aria-pressed={volteado} onClick={() => setVolteado((v) => !v)} title="Ver y escribir el reverso">↻ Reverso</button>
          <button type="button" aria-pressed={!!n.pieza} onClick={() => x.abrirPieza(id)} title="Armar la landing, la app, el dashboard, el mail o el WhatsApp para mostrar en vivo, con la marca del cliente">◆ Pieza</button>
          <button type="button" aria-pressed={!!n.demo} onClick={() => setPop(pop === 'demo' ? null : 'demo')} title="Mostrar una página en vivo al presentar">▶ Demo</button>
          <select value={n.efecto} onChange={(e) => cambiar({ efecto: e.target.value })} title="Cómo entra al presentar">
            {EFECTOS.map((e) => <option key={e.key} value={e.key}>✦ {e.label}</option>)}
          </select>
          <button type="button" onClick={() => cambiar({ estilo: ESTILOS[(ESTILOS.indexOf(n.estilo) + 1) % ESTILOS.length] })} title="Cambiar el estilo">◐ {NOMBRE_ESTILO[n.estilo]}</button>
          {id !== RAIZ ? (
            <>
              <span className="sep" />
              <button type="button" onClick={() => x.reordenar(id, -1)} disabled={data.pos === 0} title="Que aparezca antes">↑</button>
              <button type="button" onClick={() => x.reordenar(id, 1)} disabled={data.pos === data.hermanos - 1} title="Que aparezca después">↓</button>
              <button type="button" className="dan" onClick={() => x.borrar(id)} title={data.hijos ? `Borrar con sus ${data.hijos} cuadros (Supr)` : 'Borrar (Supr)'}>🗑</button>
            </>
          ) : null}
        </div>
      ) : null}
      {pop === 'demo' ? (
        <Pop valor={n.demo} placeholder="https://la-landing-o-el-mvp.com" onCerrar={() => setPop(null)}
          onQuitar={() => { cambiar({ demo: '' }); setPop(null) }}
          onGuardar={(v) => { const u = v.trim() ? demoValida(v.includes('://') ? v : `https://${v}`) : ''; if (u || !v.trim()) { cambiar({ demo: u }); setPop(null) } }} />
      ) : pop === 'url' ? (
        <Pop valor={/^https:/.test(n.imagen) ? n.imagen : ''} placeholder="https://… link de una imagen" onCerrar={() => setPop(null)}
          onGuardar={(v) => { const u = imagenValida(v.trim()); if (u && /^https:/.test(u)) { cambiar({ imagen: u }); setPop(null) } }} />
      ) : null}
      {puedeHijo ? <button type="button" className="lz-mas nodrag" onClick={(e) => { e.stopPropagation(); x.agregar(id) }} aria-label="Colgar un cuadro nuevo">+</button> : null}
    </div>
  )
})

/* La pieza del cuadro, como cuadro propio con su miniatura en vivo. */
const NodoPieza = memo(function NodoPieza({ data }) {
  const x = useContext(LienzoCtx)
  return (
    <div className="lz-pz">
      <Handle type="target" position={Position.Top} isConnectable={false} />
      <CuadroPieza pieza={data.sat.pieza} titulo={data.sat.titulo} marca={x.marca} logo={x.logo} />
    </div>
  )
})

const nodeTypes = { tarjeta: NodoTarjeta, pieza: NodoPieza }
const edgeTypes = { rama: Rama }

/* ───────────────────────── El lienzo ───────────────────────── */

function Interior({ p, acciones, seleccion, setSeleccion, puede, logo, marca }) {
  const rf = useReactFlow()
  const [editar, setEditar] = useState(null)
  const [cae, setCae] = useState(null)
  // Editando no se reordena solo mientras arrastrás: Presentaciones.jsx ya lo ordena al abrir y al cambiar textos.
  const layout = useMemo(() => layoutArbol(p, { sinPisar: !puede }), [p, puede])
  const nodes = useMemo(() => layout.map((n) => {
    const hermanos = n.padre ? hijosDe(p.nodos, n.padre) : [n]
    const pos = hermanos.findIndex((h) => h.id === n.id)
    return {
      id: n.id, type: 'tarjeta', position: { x: n.x, y: n.y }, selected: seleccion === n.id, draggable: puede,
      width: n.w, height: n.h, zIndex: seleccion === n.id ? 10 : n.nivel === 0 ? 2 : 1,
      data: { nodo: n, num: pos, pos, hermanos: hermanos.length, hijos: hijosDe(p.nodos, n.id).length },
    }
  }).concat(piezasArbol(layout).map((s) => ({
    id: s.id, type: 'pieza', position: { x: s.x, y: s.y }, draggable: puede, selectable: false, focusable: false, width: s.w, height: s.h, zIndex: 1, data: { sat: s },
  }))), [layout, p.nodos, seleccion, puede])
  const edges = useMemo(() => layout.filter((n) => n.padre).map((n) => ({ id: `e-${n.id}`, source: n.padre, target: n.id, type: 'rama', data: { nivel: n.nivel }, selectable: false, focusable: false }))
    .concat(piezasArbol(layout).map((s) => ({ id: `e-${s.id}`, source: s.de, target: s.id, type: 'rama', data: { pieza: true }, selectable: false, focusable: false }))), [layout])

  const onNodesChange = useCallback((cambios) => {
    for (const c of cambios) {
      if (c.type === 'position' && c.position && c.id.startsWith('pz-')) acciones.cambiar(c.id.slice(3), { px: Math.round(c.position.x), py: Math.round(c.position.y) })
      else if (c.type === 'position' && c.position) acciones.mover(c.id, c.position)
      if (c.type === 'select' && c.selected) setSeleccion(c.id)
    }
  }, [acciones, setSeleccion])

  // Una sugerencia soltada sobre un cuadro cuelga de él; en el vacío, del elegido (o de la raíz) donde cayó.
  const bajo = (pt) => [...layout].reverse().find((n) => pt.x >= n.x && pt.x <= n.x + n.w && pt.y >= n.y && pt.y <= n.y + n.h)
  const onDragOver = (e) => {
    if (!puede || !e.dataTransfer.types.includes('application/x-pz')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    const n = bajo(rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }))
    setCae(n ? n.id : null)
  }
  const onDrop = (e) => {
    const raw = e.dataTransfer.getData('application/x-pz')
    setCae(null)
    if (!raw || !puede) return
    e.preventDefault()
    let s = null
    try { s = JSON.parse(raw) } catch { return }
    const pt = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY })
    const n = bajo(pt)
    const nuevo = n ? acciones.colgar(s, n.id) : acciones.colgar(s, seleccion || RAIZ, { x: pt.x - 125, y: pt.y - 50 })
    if (nuevo) setSeleccion(nuevo)
  }

  const onKeyDown = (e) => {
    if (!puede || !seleccion || e.target.closest('textarea,input,select')) return
    if (e.key === 'Tab') { e.preventDefault(); const nuevo = acciones.agregar(seleccion); if (nuevo) setSeleccion(nuevo) }
    else if (e.key === 'Enter') { e.preventDefault(); setEditar(seleccion) }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && seleccion !== RAIZ) { e.preventDefault(); acciones.borrar(seleccion) }
    else if (e.key === 'Escape') setSeleccion(null)
  }

  const ctx = useMemo(() => ({ ...acciones, puede, logo, marca, editar, setEditar, cae, total: p.nodos.length }), [acciones, puede, logo, marca, editar, cae, p.nodos.length])

  return (
    <LienzoCtx.Provider value={ctx}>
      <div className="lz" tabIndex={0} onKeyDown={onKeyDown} onDragOver={onDragOver} onDragLeave={() => setCae(null)} onDrop={onDrop}>
        <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange}
          onNodeClick={(e, n) => { if (n.type === 'pieza') acciones.abrirPieza(n.data.sat.de, true) }}
          onPaneClick={() => setSeleccion(null)} fitView fitViewOptions={{ padding: 0.25, maxZoom: 0.9 }} minZoom={0.12} maxZoom={1.6}
          nodesConnectable={false} deleteKeyCode={null} selectionKeyCode={null} multiSelectionKeyCode={null} zoomOnDoubleClick={false}
          elementsSelectable proOptions={{ hideAttribution: true }}>
          <Background variant={BackgroundVariant.Dots} gap={26} size={1.4} color="#d2d2da" />
          <Panel position="bottom-right">
            <div className="lz-ctl">
              <button type="button" onClick={() => rf.zoomOut()} aria-label="Alejar">−</button>
              <button type="button" onClick={() => rf.zoomIn()} aria-label="Acercar">+</button>
              {puede ? <button type="button" onClick={() => { acciones.ordenar(); setTimeout(() => rf.fitView({ padding: 0.2, maxZoom: 0.9, duration: 600 }), 80) }} title="Ordenar el árbol: el objetivo al centro y las ramas hacia los costados, sin que nada se pise">✦ Ordenar</button> : null}
              <button type="button" onClick={() => rf.fitView({ padding: 0.25, maxZoom: 0.9, duration: 500 })}>Ver todo</button>
            </div>
          </Panel>
          {puede ? (
            <Panel position="bottom-left">
              <span className="lz-ayuda">Doble clic edita · <kbd>Tab</kbd> suma un cuadro · arrastrá sugerencias sobre un cuadro</span>
            </Panel>
          ) : null}
        </ReactFlow>
      </div>
    </LienzoCtx.Provider>
  )
}

export default function Lienzo(props) {
  return (
    <ReactFlowProvider>
      <style>{CSS_TARJETA + CSS_LIENZO}</style>
      <Interior {...props} />
    </ReactFlowProvider>
  )
}
