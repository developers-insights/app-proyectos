import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { I2 } from '../ui/icons2.jsx'
import { fmtDay } from '../lib/stores.js'
import { MAX_NOTA, nuevaNota, marcarBorrada } from '../lib/fase2.js'

export const CSS_NOTAS = `
.f2t-nts{display:grid}
.f2t-nt-new{border-radius:13px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);transition:box-shadow .2s}
.f2t-nt-new:focus-within{box-shadow:inset 0 0 0 1.5px var(--t)}
.f2t-nts textarea{display:block;width:100%;border:0;outline:none;background:none;resize:none;overflow:hidden;font:inherit;font-size:14px;line-height:1.55;color:var(--text)}
.f2t-nt-new textarea{min-height:46px;padding:12px 13px}
.f2t-nt-new textarea::placeholder{color:var(--text-faint)}
.f2t-nt-pie{display:flex;justify-content:flex-end;padding:0 8px 8px}
.f2t-nt-pie .f2t-go{height:34px;padding:0 14px;border-radius:10px;font-size:12.5px}
.f2t-nt{overflow:hidden}
.f2t-nt-in{position:relative;margin-top:8px;padding:11px 38px 10px 13px;border-radius:4px 13px 13px 4px;background:color-mix(in srgb,var(--t) 8%,transparent);box-shadow:inset 3px 0 0 var(--t);transition:background .2s}
.f2t-nt-in:hover,.f2t-nt-in:focus-within{background:color-mix(in srgb,var(--t) 13%,transparent)}
.f2t-nt-tx{display:block;width:100%;text-align:left;font-size:14px;line-height:1.55;color:var(--text);white-space:pre-wrap;overflow-wrap:anywhere;padding:0;border-radius:4px;cursor:text}
.f2t-nt-tx:disabled{cursor:default;opacity:1}
.f2t-nt-tx:focus-visible{outline:2px solid var(--t);outline-offset:3px}
.f2t-nt-in small{display:block;margin-top:4px;font-size:11.5px;color:var(--text-dim)}
.f2t-nt-in .f2t-x{position:absolute;top:6px;right:5px;opacity:0;transition:opacity .2s,color .2s,background .2s}
.f2t-nt-in:hover .f2t-x,.f2t-nt-in .f2t-x:focus-visible{opacity:1}
@media (hover:none){.f2t-nt-in .f2t-x{opacity:1}}
@media (max-width:640px){.f2t-nts textarea,.f2t-nt-tx{font-size:16px}.f2t-nt-pie .f2t-go{height:44px}.f2t-nt-in{padding-right:48px}.f2t-nt-in .f2t-x{width:44px;height:44px;top:0;right:0}}
`

function Texto({ value, ...props }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return <textarea ref={ref} rows={1} value={value} maxLength={MAX_NOTA} {...props} />
}

const claveBorrador = (pid) => `f2t_nota_${pid}`
const leerBorrador = (pid) => { try { return localStorage.getItem(claveBorrador(pid)) || '' } catch { return '' } }

function Nota({ n, autor, puede, onEditar, onBorrar }) {
  const [editando, setEditando] = useState(null)
  const cancelado = useRef(false)
  const cerrar = () => {
    const t = (editando || '').trim()
    setEditando(null)
    if (!cancelado.current && t && t !== n.text) onEditar(n, t)
    cancelado.current = false
  }
  return (
    <div className="f2t-nt-in">
      {editando === null
        ? <button type="button" className="f2t-nt-tx" disabled={!puede} onClick={() => setEditando(n.text)} title={puede ? 'Editar' : undefined}>{n.text}</button>
        : <Texto value={editando} autoFocus aria-label="Editar nota"
            onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
            onChange={(e) => setEditando(e.target.value)} onBlur={cerrar}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { cancelado.current = true; e.currentTarget.blur() }
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.blur()
            }} />}
      <small>{[autor, n.at ? fmtDay(n.at) : ''].filter(Boolean).join(' · ')}</small>
      {puede && <button type="button" className="f2t-x" onClick={() => onBorrar(n)} aria-label="Borrar nota"><I2.x width={14} height={14} /></button>}
    </div>
  )
}

export default function Notas({ projectId, notas, puede, store, myId, autorDe, toast }) {
  const reduce = useReducedMotion()
  const [texto, setTexto] = useState(() => leerBorrador(projectId))

  // El borrador queda guardado: cambiar de proyecto o cerrar la pestaña no pierde lo escrito.
  useEffect(() => {
    try {
      if (texto) localStorage.setItem(claveBorrador(projectId), texto)
      else localStorage.removeItem(claveBorrador(projectId))
    } catch { /* sin storage */ }
  }, [projectId, texto])

  const guardar = () => {
    if (!texto.trim()) return
    store.create(nuevaNota({ projectId, text: texto, by: myId || null }))
    setTexto('')
  }
  const editar = (n, nuevo) => {
    store.patch(n.id, (x) => ({ ...x, text: nuevo }))
    toast('Nota editada', () => store.patch(n.id, (x) => ({ ...x, text: n.text })))
  }
  const borrar = (n) => {
    store.patch(n.id, (x) => marcarBorrada(x))
    toast('Nota borrada', () => store.patch(n.id, (x) => ({ ...x, deletedAt: null })))
  }

  if (!puede && !notas.length) return null
  return (
    <div className="f2t-box">
      <p className="f2t-lbl">Notas <span className="n">{notas.length || ''}</span></p>
      <div className="f2t-nts">
        {puede && (
          <div className="f2t-nt-new">
            <Texto value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Nueva nota" placeholder="Anotá algo de este cliente"
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); guardar() } }} />
            {texto.trim() && (
              <div className="f2t-nt-pie"><button type="button" className="f2t-go" onClick={guardar}>Guardar nota</button></div>
            )}
          </div>
        )}
        <AnimatePresence initial={false}>
          {notas.map((n) => (
            <motion.div key={n.id} className="f2t-nt" layout={reduce ? false : 'position'}
              initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
              <Nota n={n} autor={autorDe(n.by)} puede={puede} onEditar={editar} onBorrar={borrar} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}
