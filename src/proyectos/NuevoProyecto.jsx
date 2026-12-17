import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { I2 } from '../ui/icons2.jsx'
import { buildNewProject } from '../lib/nuevoProyecto.js'

const EASE = [0.22, 1, 0.36, 1]

function Seg({ value, onChange, options, label }) {
  return (
    <div className="np-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.key} type="button" role="radio" aria-checked={value === o.key} onClick={() => onChange(o.key)}>
          {value === o.key && <motion.i layoutId={`np-seg-${label}`} className="on" transition={{ duration: 0.3, ease: EASE }} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export default function NuevoProyecto({ open, onClose, clients, team, myId, onCreate }) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState('cliente')
  const [stage, setStage] = useState('desarrollo')
  const [clientId, setClientId] = useState('')
  const [clientText, setClientText] = useState('')
  const [pmId, setPmId] = useState('')
  const [devId, setDevId] = useState('')
  const [touched, setTouched] = useState(false)
  const nameRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setName(''); setKind('cliente'); setStage('desarrollo'); setClientId(''); setClientText(''); setTouched(false)
    const me = team.find((u) => u.id === myId)
    setPmId(me?.role === 'pm' ? me.id : ''); setDevId(me?.role === 'dev' ? me.id : '')
    const t = setTimeout(() => nameRef.current?.focus(), 80)
    return () => clearTimeout(t)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])

  const picked = clients.find((c) => c.id === clientId) || null
  const q = clientText.trim().toLowerCase()
  const matches = useMemo(() => {
    if (picked || !q) return []
    return clients.filter((c) => `${c.company} ${c.name}`.toLowerCase().includes(q)).slice(0, 4)
  }, [clients, q, picked])
  const exact = clients.some((c) => (c.company || '').trim().toLowerCase() === q)
  const canCreate = name.trim().length > 0

  const submit = () => {
    if (!canCreate) { setTouched(true); nameRef.current?.focus(); return }
    const built = buildNewProject({ name, kind, stage, clientId: picked?.id || '', client: picked ? '' : clientText, pmId, devId, actorId: myId })
    if (built.error) return
    onCreate(built)
  }

  const pms = team.filter((u) => u.role === 'pm')
  const devs = team.filter((u) => u.role === 'dev')

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="np-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.16 } }} onMouseDown={onClose}>
          <motion.form
            className="np-sheet" role="dialog" aria-modal="true" aria-label="Nuevo proyecto"
            initial={{ opacity: 0.01, y: 18, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.99, transition: { duration: 0.14 } }}
            transition={{ duration: 0.34, ease: EASE }}
            onMouseDown={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); submit() }}>
            <div className="np-top">
              <span className="np-kicker">Nuevo proyecto</span>
              <button type="button" className="np-x" onClick={onClose} aria-label="Cerrar"><I2.x width={15} height={15} /></button>
            </div>

            <input ref={nameRef} className="np-name" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="¿Cómo se llama?" aria-label="Nombre del proyecto" aria-invalid={touched && !canCreate} maxLength={80} autoComplete="off" />
            <div className="np-line" data-bad={touched && !canCreate ? '1' : '0'} />

            <div className="np-rows">
              <div className="np-row">
                <span className="np-k">Para</span>
                <Seg label="Para" value={kind} onChange={setKind} options={[{ key: 'cliente', label: 'Un cliente' }, { key: 'interno', label: 'Insights' }]} />
              </div>

              <AnimatePresence initial={false}>
                {kind === 'cliente' && (
                  <motion.div key="cli" className="np-row np-row-col" initial={{ opacity: 0.01, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }} style={{ overflow: 'hidden' }}>
                    <span className="np-k">Cliente</span>
                    <div className="np-client">
                      {picked ? (
                        <span className="np-pill np-pill-on">
                          {picked.company || picked.name}
                          <button type="button" onClick={() => { setClientId(''); setClientText('') }} aria-label="Quitar cliente"><I2.x width={12} height={12} /></button>
                        </span>
                      ) : (
                        <input className="np-input" value={clientText} onChange={(e) => setClientText(e.target.value)} placeholder="Buscar o escribir uno nuevo" aria-label="Cliente" autoComplete="off" />
                      )}
                      {!picked && q && (
                        <div className="np-opts">
                          {matches.map((c) => (
                            <button type="button" key={c.id} className="np-pill" onClick={() => { setClientId(c.id); setClientText('') }}>{c.company || c.name}</button>
                          ))}
                          {!exact && <span className="np-new"><I2.plus width={12} height={12} /> Cliente nuevo: {clientText.trim()}</span>}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="np-row">
                <span className="np-k">Empieza en</span>
                <Seg label="Etapa" value={stage} onChange={setStage} options={[{ key: 'desarrollo', label: 'Desarrollo' }, { key: 'onboarding', label: 'Onboarding' }]} />
              </div>

              <div className="np-row">
                <span className="np-k">Equipo</span>
                <div className="np-team">
                  <label className="np-sel"><select value={pmId} onChange={(e) => setPmId(e.target.value)} aria-label="Project Manager" data-on={pmId ? '1' : '0'}>
                    <option value="">PM</option>{pms.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select><I2.chevD width={12} height={12} /></label>
                  <label className="np-sel"><select value={devId} onChange={(e) => setDevId(e.target.value)} aria-label="Developer" data-on={devId ? '1' : '0'}>
                    <option value="">Dev</option>{devs.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select><I2.chevD width={12} height={12} /></label>
                </div>
              </div>
            </div>

            <div className="np-foot">
              <span className="np-hint"><kbd>Enter</kbd> crea</span>
              <button type="submit" className="pj-cta np-go" data-ready={canCreate ? '1' : '0'}>
                Crear proyecto <i><I2.arrowRight width={15} height={15} /></i>
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/* Cartel de confirmación con Deshacer (misma regla que el resto de la app). */
export function CreatedToast({ toast, onUndo, onOpen, onDone }) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onDone, 7000)
    return () => clearTimeout(t)
  }, [toast, onDone])
  return createPortal(
    <div aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div key={toast.key} className="vault-toast" style={{ x: '-50%' }}
            initial={{ opacity: 0.01, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8, transition: { duration: 0.14 } }}
            transition={{ duration: 0.26, ease: EASE }}>
            <span>{toast.text}</span>
            <button type="button" onClick={onOpen}>Abrir</button>
            <button type="button" onClick={onUndo}>Deshacer</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
