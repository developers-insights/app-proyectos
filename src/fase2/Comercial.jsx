import React, { useEffect, useMemo, useRef, useState } from 'react'
import { I2 } from '../ui/icons2.jsx'
import { fmtDay, agoText } from '../lib/stores.js'
import ProyectoAvatar from '../ui/ProyectoAvatar.jsx'
import { MOTIVOS_PERDIDA, usd } from '../lib/fase2.js'
import { COMERCIAL, comercialMeta, repasoDelDia, repartoComercial, DIAS_REPASO } from '../lib/fase2Tablero.js'

/*
 * Estado comercial de cada cliente (daily del 03/12): el chip que se cambia desde la tarjeta, el motivo
 * al perder, el repaso del día con la dona y el chat del grupo de WhatsApp en la ficha.
 */

export const CSS_COMERCIAL = `
.cm-chip{--c:var(--text-dim);position:relative;display:inline-flex;align-items:center;gap:6px;max-width:100%;height:24px;padding:0 9px;border-radius:999px;
  font-size:11.5px;font-weight:650;color:var(--text);white-space:nowrap;background:color-mix(in srgb,var(--c) 13%,var(--bg-elevated));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 46%,transparent);transition:background .2s var(--e),transform .16s var(--e)}
.cm-chip>i{width:7px;height:7px;border-radius:50%;background:var(--c);flex:none}
.cm-chip>span{overflow:hidden;text-overflow:ellipsis}
.cm-chip>svg{flex:none;color:var(--text-dim);margin-right:-3px}
.cm-chip select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;font-size:13px}
.cm-chip.edit:hover{background:color-mix(in srgb,var(--c) 22%,var(--bg-elevated))}
.cm-chip.edit:active{transform:scale(.97)}
.cm-chip.edit:focus-within{outline:2px solid var(--c);outline-offset:2px}
.cm-l{display:block;min-width:0;font-size:12px;line-height:1.4;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-l b{font-weight:650;color:var(--text)}
.cm-l.warn,.cm-l.warn b{color:var(--yellow)}
.cm-l.bad,.cm-l.bad b{color:var(--red)}
.cm-l.off{color:var(--text-faint)}
.cm-card-top{display:flex;align-items:center;gap:8px;min-width:0}
.cm-stage{min-width:0;font-size:11.5px;color:var(--text-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-flag{width:8px;height:8px;border-radius:50%;flex:none;background:var(--yellow);box-shadow:0 0 0 3px var(--yellow-soft)}
.cm-flag.bad{background:var(--red);box-shadow:0 0 0 3px color-mix(in srgb,var(--red) 16%,transparent)}

.cm-vista{display:inline-flex;gap:3px;padding:3px;border-radius:12px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.cm-vista button{height:32px;padding:0 13px;border:0;border-radius:9px;cursor:pointer;font-size:12.5px;font-weight:650;color:var(--text-dim);background:none;white-space:nowrap;
  transition:color .2s var(--e),background .2s var(--e),transform .16s var(--e)}
.cm-vista button:hover{color:var(--text)}
.cm-vista button:active{transform:scale(.97)}
.cm-vista button[aria-pressed="true"]{color:var(--text);background:var(--card);box-shadow:inset 0 0 0 1px var(--border),0 1px 2px rgba(0,0,0,.12)}
.cm-vista button em{font-style:normal;margin-left:7px;padding:1px 7px;border-radius:999px;font-size:11px;color:var(--text);background:var(--yellow-soft);box-shadow:inset 0 0 0 1px var(--yellow-line)}

.cm-hero{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:clamp(18px,3vw,38px);align-items:center;margin:0 0 16px;padding:18px clamp(16px,2.4vw,26px);border-radius:20px;
  background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.cm-dona{position:relative;width:148px;height:148px;flex:none}
.cm-dona svg{width:100%;height:100%;transform:rotate(-90deg)}
.cm-dona circle{fill:none;stroke-width:15;transition:stroke-dasharray .9s var(--e),opacity .25s var(--e)}
.cm-dona .mid{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.cm-dona .mid b{font-size:36px;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.cm-dona .mid span{margin-top:3px;font-size:11.5px;color:var(--text-dim)}
.cm-leg{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:4px 10px;min-width:0}
.cm-leg button{--c:var(--text-dim);display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:9px;align-items:center;height:32px;padding:0 10px;border:0;border-radius:10px;cursor:pointer;
  background:none;color:var(--text);font:inherit;font-size:12.5px;text-align:left;transition:background .18s var(--e),opacity .2s var(--e)}
.cm-leg button i{width:10px;height:10px;border-radius:3px;background:var(--c)}
.cm-leg button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-leg button b{font-variant-numeric:tabular-nums;font-weight:700}
.cm-leg button:hover{background:var(--bg-elevated)}
.cm-leg button[aria-pressed="true"]{background:var(--bg-elevated);box-shadow:inset 0 0 0 1.5px var(--c)}
.cm-leg button.cero{opacity:.45}
.cm-nums{display:grid;gap:14px;padding-left:clamp(18px,3vw,38px);border-left:1px solid var(--border)}
.cm-nums div{display:flex;flex-direction:column;gap:1px}
.cm-nums span{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint)}
.cm-nums b{font-size:26px;line-height:1.1;letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap}
.cm-nums b small{margin-left:6px;font-size:12px;font-weight:500;letter-spacing:0;color:var(--text-dim)}
.cm-nums .plata b{color:var(--accent)}

.cm-list{border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);overflow:hidden}
.cm-row,.cm-head{display:grid;grid-template-columns:8px minmax(150px,1.15fr) 172px minmax(150px,1.35fr) minmax(150px,1.35fr) 84px;gap:14px;align-items:center;padding:0 16px}
.cm-head{height:32px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint);border-bottom:1px solid var(--border)}
.cm-head span:last-child,.cm-row .usd{text-align:right}
.cm-row{min-height:42px;border-top:1px solid var(--border);transition:background .18s var(--e)}
.cm-head+div .cm-row{border-top:0}
.cm-row:hover{background:var(--bg-elevated)}
.cm-row.cerrado .cm-who b{color:var(--text-dim)}
.cm-who{display:flex;align-items:center;gap:10px;min-width:0;padding:5px 0;border:0;background:none;text-align:left;cursor:pointer;color:var(--text);font:inherit}
.cm-who .tf-ini{width:28px;height:28px;border-radius:8px;font-size:10.5px}
.cm-who b{display:block;font-size:13px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-who small{display:block;font-size:11px;color:var(--text-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-who>span{min-width:0}
.cm-who:hover b{text-decoration:underline;text-underline-offset:3px}
.cm-who:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:8px}
.cm-row .usd{font-size:12.5px;font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
.cm-row .usd.off{color:var(--text-faint);font-weight:500}
.cm-sep{padding:9px 16px 7px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint);border-top:1px solid var(--border);background:var(--bg-elevated)}
.cm-in{animation:cm-in .42s var(--e) both}
@keyframes cm-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

.cm-seg{display:flex;flex-wrap:wrap;gap:6px}
.cm-seg button{--c:var(--text-dim);display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 12px;border:0;border-radius:10px;cursor:pointer;font-size:12.5px;font-weight:600;color:var(--text-dim);
  background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);transition:color .18s var(--e),box-shadow .18s var(--e),background .18s var(--e),transform .16s var(--e)}
.cm-seg button i{width:7px;height:7px;border-radius:50%;background:var(--c)}
.cm-seg button:hover:not(:disabled){color:var(--text)}
.cm-seg button:active:not(:disabled){transform:scale(.97)}
.cm-seg button[aria-pressed="true"]{color:var(--text);background:color-mix(in srgb,var(--c) 14%,var(--bg-elevated));box-shadow:inset 0 0 0 1.5px var(--c)}
.cm-seg button:disabled{cursor:default;opacity:.6}
.cm-contacto{display:grid;grid-template-columns:170px minmax(0,1fr);gap:10px;align-items:end}
.cm-perdio{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;padding:10px 13px;border-radius:12px;font-size:13px;line-height:1.5;background:var(--bg-elevated);box-shadow:inset 3px 0 0 var(--red),inset 0 0 0 1px var(--border)}
.cm-perdio b{font-weight:650}
.cm-dlg textarea{width:100%;min-height:76px;resize:vertical}
.cm-dlg p{margin:0;font-size:13px;line-height:1.5;color:var(--text-dim)}

.cm-chat{display:flex;flex-direction:column;gap:10px;max-height:360px;overflow-y:auto;margin:0;padding:2px 4px 2px 0;list-style:none;scrollbar-width:thin}
.cm-msg{display:flex;flex-direction:column;gap:2px;max-width:min(560px,88%);padding:8px 12px;border-radius:14px 14px 14px 4px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.cm-msg.eq{align-self:flex-end;border-radius:14px 14px 4px 14px;background:color-mix(in srgb,var(--accent) 9%,var(--bg-elevated))}
.cm-msg small{font-size:11px;color:var(--text-faint)}
.cm-msg small b{font-weight:650;color:var(--text-dim)}
.cm-msg.eq small b{color:var(--accent)}
.cm-msg p{margin:0;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.cm-msg p.tipo{font-style:italic;color:var(--text-dim)}
.cm-sk{height:38px;border-radius:12px;background:linear-gradient(90deg,var(--bg-elevated) 0%,color-mix(in srgb,var(--text-dim) 12%,var(--bg-elevated)) 50%,var(--bg-elevated) 100%);background-size:220% 100%;animation:cm-sh 1.5s linear infinite}
@keyframes cm-sh{to{background-position:-220% 0}}
.cm-chat-h{display:flex;align-items:center;gap:8px;margin:0;font-size:12.5px;color:var(--text-dim)}
.cm-chat-h svg{color:var(--green);flex:none}

@media (max-width:900px){
  .cm-hero{grid-template-columns:1fr;justify-items:center}
  .cm-leg{width:100%}
  .cm-nums{width:100%;grid-template-columns:1fr 1fr;padding:14px 0 0;border-left:0;border-top:1px solid var(--border)}
  .cm-head{display:none}
  .cm-row{grid-template-columns:8px minmax(0,1fr) auto;gap:4px 10px;padding:9px 14px}
  .cm-row>.cm-l{grid-column:2/-1}
  .cm-row .usd{grid-column:2/-1;text-align:left}
  .cm-row .usd.off{display:none}
  .cm-contacto{grid-template-columns:1fr}
  .cm-vista button{height:40px}
  .cm-chip{height:30px}
}
@media (prefers-reduced-motion:reduce){.cm-in,.cm-sk{animation:none}.cm-dona circle,.cm-chip,.cm-vista button,.cm-seg button{transition:none}}
`

const FUENTE = { whatsapp: 'por WhatsApp', call: 'en una call', anotado: '' }
const MOTIVO_ATENCION = { sin_proximo: 'no tiene próximo paso', vencido: 'el próximo paso está vencido', sin_contacto: `más de ${DIAS_REPASO} días sin contacto` }
export const porQueRepasar = (f) => f.atencion.map((k) => MOTIVO_ATENCION[k]).join(' y ')

/* ─────────────────────────── Piezas de la tarjeta y la fila ─────────────────────────── */

export function EstadoChip({ f, puede, onEstado }) {
  const m = comercialMeta(f.comercial)
  return (
    <label className={`cm-chip${puede ? ' edit' : ''}`} style={{ '--c': `var(${m.colorVar})` }}>
      <i aria-hidden="true" /><span>{m.label}</span>
      {puede && (
        <>
          <I2.chevD width={11} height={11} aria-hidden="true" />
          <select value={f.comercial} aria-label={`Estado comercial de ${f.cliente || f.proyecto}`}
            onChange={(e) => onEstado(f, e.target.value)} draggable={false}>
            {COMERCIAL.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}
          </select>
        </>
      )}
    </label>
  )
}

export function LineaContacto({ f }) {
  const c = f.contacto
  if (c.dias == null) {
    return <span className="cm-l off" title={c.texto || undefined}>{c.texto ? <>Sin fecha · {c.texto}</> : 'Sin contacto registrado'}</span>
  }
  const viejo = f.abierto && c.dias > DIAS_REPASO
  const detalle = c.texto || FUENTE[c.fuente]
  return (
    <span className={`cm-l${viejo ? ' warn' : ''}`} title={c.texto || undefined}>
      <b>{agoText(c.dias).replace(/^./, (x) => x.toUpperCase())}</b>{detalle ? <> · {detalle}</> : null}
    </span>
  )
}

export function LineaProximo({ f }) {
  if (f.perdida) {
    const t = [f.perdida.label, f.perdida.texto].filter(Boolean).join(' · ')
    return <span className="cm-l" title={t || undefined}>{t ? <>Se perdió: {t}</> : 'Se perdió, sin motivo anotado'}</span>
  }
  const p = f.proximo
  if (!p) return <span className={`cm-l ${f.abierto ? 'bad' : 'off'}`}>{f.abierto ? 'Sin próximo paso' : '—'}</span>
  const cuando = p.fecha ? fmtDay(`${p.fecha}T12:00:00`) : ''
  return (
    <span className={`cm-l${p.vencido ? ' bad' : ''}`} title={p.texto || undefined}>
      {p.vencido ? <b>Vencido · </b> : null}{p.texto || 'Próximo paso'}{cuando ? <> · <b>{cuando}</b></> : null}{p.quien ? ` · ${p.quien}` : ''}
    </span>
  )
}

export function Bandera({ f }) {
  if (!f.atencion.length) return <span aria-hidden="true" style={{ width: 8 }} />
  const fuerte = f.atencion.includes('sin_proximo') || f.atencion.includes('vencido')
  const t = `Para repasar: ${porQueRepasar(f)}`
  return <span className={`cm-flag${fuerte ? ' bad' : ''}`} role="img" aria-label={t} title={t} />
}

/* ─────────────────────────── Por qué se perdió ─────────────────────────── */

export function DialogoPerdido({ f, onClose, onConfirmar }) {
  const [motivo, setMotivo] = useState('')
  const [texto, setTexto] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    if (!f) return undefined
    setMotivo(f.perdida?.motivo || ''); setTexto(f.perdida?.texto || '')
    const t = setTimeout(() => ref.current?.querySelector('button')?.focus(), 40)
    const k = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => { clearTimeout(t); window.removeEventListener('keydown', k) }
  }, [f?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return null
  return (
    <div className="tb-ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form className="tb-dlg cm-dlg" role="dialog" aria-modal="true" aria-label="Por qué se perdió" ref={ref}
        onSubmit={(e) => { e.preventDefault(); if (motivo) onConfirmar(f, motivo, texto.trim()) }}>
        <h2>¿Por qué se perdió {f.cliente || f.proyecto}?</h2>
        <p>Queda a la vista en la tarjeta, para entender en qué fallamos.</p>
        <div className="cm-seg" role="group" aria-label="Motivo">
          {MOTIVOS_PERDIDA.map((m) => (
            <button key={m.key} type="button" aria-pressed={motivo === m.key} style={{ '--c': 'var(--red)' }} onClick={() => setMotivo(m.key)}>{m.label}</button>
          ))}
        </div>
        <div>
          <label className="tf-lbl" htmlFor="cm-motivo">Qué pasó (opcional)</label>
          <textarea id="cm-motivo" className="input" value={texto} maxLength={400} onChange={(e) => setTexto(e.target.value)} placeholder="Con tus palabras, en una o dos líneas." />
        </div>
        <div className="tf-form"><div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="tf-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="tf-save" disabled={!motivo}>Marcar como perdido</button>
        </div></div>
      </form>
    </div>
  )
}

/* ─────────────────────────── Seguimiento en la ficha ─────────────────────────── */

const hoyIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export function SeguimientoFicha({ f, puede, onEstado, onContacto, onMotivo }) {
  const s = f.seguimiento
  const [fecha, setFecha] = useState(s?.contactoAt || '')
  const [hablado, setHablado] = useState(s?.hablado || '')
  useEffect(() => { setFecha(s?.contactoAt || ''); setHablado(s?.hablado || '') }, [s?.contactoAt, s?.hablado])
  const guardar = (campos = {}) => {
    const n = { contactoAt: fecha, hablado: hablado.trim(), ...campos }
    // Anotar qué se habló sin poner el día lo deja en hoy: es lo que pasa casi siempre.
    if (n.hablado && !n.contactoAt) n.contactoAt = hoyIso()
    if (n.contactoAt === (s?.contactoAt || '') && n.hablado === (s?.hablado || '')) return
    setFecha(n.contactoAt)
    onContacto(f, n)
  }
  const c = f.contacto
  return (
    <div className="tf-box">
      <div className="cm-seg" role="group" aria-label="Estado comercial">
        {COMERCIAL.map((e) => (
          <button key={e.key} type="button" aria-pressed={f.comercial === e.key} disabled={!puede} style={{ '--c': `var(${e.colorVar})` }}
            onClick={() => { if (f.comercial !== e.key) onEstado(f, e.key) }}><i aria-hidden="true" />{e.label}</button>
        ))}
      </div>
      {f.perdida && (
        <div className="cm-perdio">
          <span><b>Se perdió{f.perdida.label ? `: ${f.perdida.label}` : ''}</b>{f.perdida.texto ? ` · ${f.perdida.texto}` : !f.perdida.label ? ' y nadie anotó por qué.' : ''}</span>
          {puede && <button type="button" className="tf-link" style={{ color: 'var(--accent)' }} onClick={() => onMotivo(f)}>{f.perdida.label ? 'Cambiar el motivo' : 'Anotar el motivo'}</button>}
        </div>
      )}
      <div className="cm-contacto">
        <div>
          <label className="tf-lbl" htmlFor={`cm-f-${f.id}`}>Último contacto</label>
          <input id={`cm-f-${f.id}`} type="date" className="input" value={fecha} max={hoyIso()} disabled={!puede}
            onChange={(e) => { setFecha(e.target.value); guardar({ contactoAt: e.target.value }) }} />
        </div>
        <div>
          <label className="tf-lbl" htmlFor={`cm-h-${f.id}`}>Qué se habló, en una línea</label>
          <input id={`cm-h-${f.id}`} className="input" value={hablado} maxLength={300} disabled={!puede} placeholder="Ej.: le interesa sumar pagos, espera el precio"
            onChange={(e) => setHablado(e.target.value)} onBlur={() => guardar()} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
        </div>
      </div>
      <p className="cm-l" style={{ whiteSpace: 'normal' }}>
        {c.dias == null ? 'Todavía no hay ningún contacto registrado.' : <>Último movimiento con el cliente: {agoText(c.dias)}{FUENTE[c.fuente] ? ` ${FUENTE[c.fuente]}` : ''}.</>}
      </p>
    </div>
  )
}

/* ─────────────────────────── Grupo de WhatsApp ─────────────────────────── */

const gruposCache = { mapa: null }
const chatCache = new Map()

/** Grupo de WhatsApp de cada proyecto (el del último mensaje si hay varios) y cuándo se habló por última vez. */
export function useGruposWa(supabase, activo = true) {
  const [mapa, setMapa] = useState(() => gruposCache.mapa || {})
  useEffect(() => {
    if (!supabase || !activo) return undefined
    let vivo = true
    const cargar = async () => {
      const { data, error } = await supabase.from('wa_groups').select('project_id,group_jid,group_name,last_team_msg_at,last_client_msg_at').not('project_id', 'is', null)
      if (!vivo || error || !data) return
      const m = {}
      for (const g of data) {
        const at = [g.last_team_msg_at, g.last_client_msg_at].filter(Boolean).sort().pop() || null
        const cur = m[g.project_id]
        if (!cur || String(at || '') > String(cur.at || '')) m[g.project_id] = { jid: g.group_jid, nombre: g.group_name || '', at }
      }
      gruposCache.mapa = m
      setMapa(m)
    }
    cargar()
    const alVolver = () => { if (document.visibilityState === 'visible') cargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => { vivo = false; document.removeEventListener('visibilitychange', alVolver) }
  }, [supabase, activo])
  return mapa
}

const TIPO_MSG = { audio: 'Audio', ptt: 'Audio', image: 'Imagen', video: 'Video', document: 'Documento', sticker: 'Sticker', location: 'Ubicación', contact: 'Contacto' }
const horaMsg = (iso) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${fmtDay(iso)} · ${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`
}

export function ChatGrupo({ supabase, grupo }) {
  const jid = grupo?.jid || ''
  const [msgs, setMsgs] = useState(() => chatCache.get(jid) || null)
  const [error, setError] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    setMsgs(chatCache.get(jid) || null); setError(false)
    if (!supabase || !jid) return undefined
    let vivo = true
    Promise.resolve(supabase.from('wa_messages').select('id,sender_name,from_me,is_team,body,message_type,wa_timestamp')
      .eq('group_jid', jid).order('wa_timestamp', { ascending: false }).limit(30))
      .then(({ data, error: err }) => {
        if (!vivo) return
        if (err || !data) { setError(true); return }
        const orden = [...data].reverse()
        chatCache.set(jid, orden); setMsgs(orden)
      })
      .catch(() => { if (vivo) setError(true) })
    return () => { vivo = false }
  }, [supabase, jid])
  useEffect(() => { if (msgs && ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [msgs])

  if (!jid) return <div className="tf-box"><p className="tf-sub" style={{ margin: 0 }}>Este proyecto no tiene un grupo de WhatsApp vinculado. Se vincula desde la sección Bot.</p></div>
  return (
    <div className="tf-box">
      <p className="cm-chat-h"><I2.whatsapp width={15} height={15} aria-hidden="true" /><span>{grupo.nombre || 'Grupo del proyecto'}{msgs && msgs.length > 0 ? ` · últimos ${msgs.length} mensajes` : ''}</span></p>
      {error && !msgs && <p className="tf-sub" style={{ margin: 0 }}>No pudimos traer los mensajes del grupo. Probá de nuevo en un rato.</p>}
      {!msgs && !error && <div style={{ display: 'grid', gap: 8 }} aria-hidden="true"><div className="cm-sk" style={{ width: '62%' }} /><div className="cm-sk" style={{ width: '48%', justifySelf: 'end' }} /><div className="cm-sk" style={{ width: '70%' }} /></div>}
      {msgs && msgs.length === 0 && <p className="tf-sub" style={{ margin: 0 }}>Todavía no hay mensajes guardados de este grupo.</p>}
      {msgs && msgs.length > 0 && (
        <ul className="cm-chat" ref={ref} tabIndex={0} aria-label="Últimos mensajes del grupo">
          {msgs.map((m) => {
            const equipo = !!(m.is_team || m.from_me)
            const tipo = TIPO_MSG[m.message_type] || ''
            return (
              <li key={m.id} className={`cm-msg${equipo ? ' eq' : ''}`}>
                <small><b>{m.sender_name || (equipo ? 'Equipo' : 'Cliente')}</b> · {horaMsg(m.wa_timestamp)}{tipo && m.body ? ` · ${tipo}` : ''}</small>
                {m.body ? <p>{m.body}</p> : <p className="tipo">{tipo || 'Mensaje sin texto'}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/* ─────────────────────────── Repaso del día ─────────────────────────── */

function Dona({ reparto, filtro }) {
  const [listo, setListo] = useState(false)
  useEffect(() => { const t = requestAnimationFrame(() => setListo(true)); return () => cancelAnimationFrame(t) }, [])
  const R = 42
  const C = 2 * Math.PI * R
  const con = reparto.porEstado.filter((e) => e.n > 0)
  const hueco = con.length > 1 ? 2.5 : 0
  let acum = 0
  const total = Math.max(1, reparto.total)
  return (
    <div className="cm-dona" role="img" aria-label={`${reparto.total} proyectos: ${con.map((e) => `${e.n} ${e.label.toLowerCase()}`).join(', ')}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={R} stroke="var(--border)" opacity=".6" />
        {con.map((e) => {
          const largo = (e.n / total) * C
          const off = acum
          acum += largo
          return (
            <circle key={e.key} cx="50" cy="50" r={R} stroke={`var(${e.colorVar})`} strokeDashoffset={-off}
              strokeDasharray={`${listo ? Math.max(0.5, largo - hueco) : 0} ${C}`} opacity={filtro && filtro !== e.key ? 0.22 : 1} />
          )
        })}
      </svg>
      <div className="mid"><b>{reparto.total}</b><span>{reparto.total === 1 ? 'proyecto' : 'proyectos'}</span></div>
    </div>
  )
}

// Debajo del cliente: el proyecto (un cliente puede tener dos) y qué se le puede vender todavía.
const sub = (f) => [f.cliente && f.cliente !== f.proyecto ? f.proyecto : '', f.paraVender.length ? `Para venderle: ${f.paraVender.join(', ')}` : ''].filter(Boolean).join(' · ')

export function RepasoDelDia({ filas, q, puede, onAbrir, onEstado }) {
  const [filtro, setFiltro] = useState(null)
  const reparto = useMemo(() => repartoComercial(filas), [filas])
  const lista = useMemo(() => {
    const t = String(q || '').trim().toLowerCase()
    return repasoDelDia(filas).filter((f) => (!filtro || f.comercial === filtro) && (!t || `${f.proyecto} ${f.cliente}`.toLowerCase().includes(t)))
  }, [filas, filtro, q])
  const primerCerrado = lista.findIndex((f) => !f.abierto)
  return (
    <>
      <section className="cm-hero" aria-label="Cómo están los clientes">
        <Dona reparto={reparto} filtro={filtro} />
        <div className="cm-leg" role="group" aria-label="Filtrar por estado comercial">
          {reparto.porEstado.map((e) => (
            <button key={e.key} type="button" className={e.n ? '' : 'cero'} aria-pressed={filtro === e.key} style={{ '--c': `var(${e.colorVar})` }}
              onClick={() => setFiltro((x) => (x === e.key ? null : e.key))}>
              <i aria-hidden="true" /><span>{e.label}</span><b>{e.n}</b>
            </button>
          ))}
        </div>
        <div className="cm-nums">
          <div><span>Se les puede vender algo</span><b>{reparto.paraVender}<small>de {reparto.total}</small></b></div>
          <div className="plata"><span>Oportunidad abierta</span><b>{usd(reparto.abiertaUsd)}</b></div>
        </div>
      </section>

      {lista.length === 0
        ? <div className="tf-empty">{filtro ? `Ningún proyecto está en "${comercialMeta(filtro).label}".` : 'Ningún proyecto coincide.'}</div>
        : (
          <div className="cm-list" role="list" aria-label="Repaso del día">
            <div className="cm-head" aria-hidden="true"><span /><span>Cliente</span><span>Estado</span><span>Último contacto</span><span>Próximo paso</span><span>Abierta</span></div>
            {lista.map((f, i) => (
              <React.Fragment key={f.id}>
                {i === primerCerrado && i > 0 && <div className="cm-sep">Sin venta abierta</div>}
                <div role="listitem">
                  <div className={`cm-row cm-in${f.abierto ? '' : ' cerrado'}`} style={{ animationDelay: `${Math.min(i, 14) * 22}ms` }}>
                    <Bandera f={f} />
                    <button type="button" className="cm-who" onClick={() => onAbrir(f.id)} aria-label={`Ver la ficha de ${f.cliente || f.proyecto}`}>
                      <ProyectoAvatar project={f.project} texto={f.cliente || f.proyecto} className="tf-ini" />
                      <span><b>{f.cliente || f.proyecto}</b>{sub(f) && <small>{sub(f)}</small>}</span>
                    </button>
                    <span><EstadoChip f={f} puede={puede} onEstado={onEstado} /></span>
                    <LineaContacto f={f} />
                    <LineaProximo f={f} />
                    <span className={`usd${f.abiertaUsd > 0 ? '' : ' off'}`}>{f.abiertaUsd > 0 ? usd(f.abiertaUsd) : '—'}</span>
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        )}
    </>
  )
}
