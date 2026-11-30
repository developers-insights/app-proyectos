import React, { useCallback, useEffect, useRef, useState } from 'react'
import { I2 } from '../ui/icons2.jsx'
import {
  mapaVisible, preguntasVisibles, guionProximaCall, guionComoTexto, listaParaOfertar, evaluacionVigente, usd, MAX_OFERTA,
} from '../lib/fase2.js'

/*
 * Pensar la oferta, dentro del tablero Fase 2 (spec de Nacho y call de Fede, 2026-11-30). Primero el
 * deseo, después la oferta: el deseo de fondo, la situación A/B/C, las preguntas que faltan, la
 * oferta que escribe el PM y la evaluación de la IA. Lo que hace el PM se guarda en la fila
 * 'tablero-<proyecto>' (`trabajo`), que rehacer la propuesta no toca.
 */

export const CSS_OFERTA = `
.po-sec{margin-top:34px}
.po-sec:first-child{margin-top:0}
.po-deseo{position:relative;padding:22px 24px 20px;border-radius:22px;background:color-mix(in srgb,var(--t) 9%,var(--card));box-shadow:inset 0 0 0 1px var(--t-line)}
.po-deseo .fondo{display:flex;align-items:flex-start;gap:10px}
.po-deseo .fondo p{flex:1;margin:0;font-family:'Bricolage Grotesque',Inter,sans-serif;font-size:clamp(21px,2.3vw,27px);font-weight:700;line-height:1.18;letter-spacing:-.02em;color:var(--text)}
.po-cad{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 14px;font-size:12.5px;color:var(--text-dim)}
.po-cad span.e{padding:4px 10px;border-radius:999px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);color:var(--text)}
.po-cad i{font-style:normal;font-size:12px;color:var(--text-faint)}
.po-para{display:block;margin:0 0 6px;font-size:12px;color:var(--text-faint)}
.po-cert{display:inline-flex;align-items:center;gap:6px;margin-top:12px;font-size:12px;color:var(--text-dim)}
.po-cert b{font-weight:600;color:var(--text)}
.po-cita{margin:10px 0 0;padding-left:11px;border-left:2px solid var(--t-line);font-size:13px;line-height:1.45;font-style:italic;color:var(--text-dim)}
.po-abc{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:stretch}
.po-arrow{display:grid;place-items:center;color:var(--text-faint)}
.po-blk{position:relative;display:flex;flex-direction:column;gap:6px;padding:15px 16px;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);min-width:0}
.po-blk.b{background:color-mix(in srgb,var(--t) 7%,var(--card));box-shadow:inset 0 0 0 1.5px var(--t-line)}
.po-blk.c{margin-top:10px;background:transparent;box-shadow:none;border:1.5px dashed var(--border)}
.po-blk.dudoso{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--orange) 55%,transparent)}
.po-blk.c.dudoso{box-shadow:none;border-color:color-mix(in srgb,var(--orange) 60%,transparent)}
.po-hd{display:flex;align-items:center;gap:8px;font-family:'JetBrains Mono',monospace;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--text-faint)}
.po-hd .tag{margin-left:auto;white-space:nowrap;font-family:Inter,sans-serif;letter-spacing:0;text-transform:none;font-size:11px;font-weight:600;color:color-mix(in srgb,var(--orange) 85%,var(--text));padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--orange) 13%,transparent)}
.po-blk p.tx{margin:0;font-size:14.5px;line-height:1.45;color:var(--text)}
.po-blk p.tx.vacio{color:var(--text-faint)}
.po-blk .po-cita{margin-top:2px}
.po-ed{position:absolute;top:9px;right:9px;display:grid;place-items:center;opacity:0;transition:opacity .2s;pointer-events:none}
.po-blk:hover .po-ed,.po-deseo:hover .po-ed,.po-hit:focus-visible ~ * .po-ed{opacity:1}
.po-hit{position:absolute;inset:0;z-index:1;width:100%;border:0;border-radius:inherit;background:transparent;cursor:text;transition:background .2s}
.po-hit:hover{background:color-mix(in srgb,var(--text) 4%,transparent)}
.po-hit:focus-visible{outline:2px solid var(--t);outline-offset:2px}
.po-cad span.e.toca{position:relative;z-index:2;cursor:text}
.po-hd .tag + .po-ed{position:static;opacity:1}
@media (hover:none){.po-ed{opacity:1}}
.po-edit{display:grid;gap:8px}
.po-in{width:100%;border:0;border-radius:12px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);padding:10px 12px;font:inherit;font-size:14px;line-height:1.5;color:var(--text);outline:none;resize:vertical;transition:box-shadow .2s}
.po-in:focus{box-shadow:inset 0 0 0 1.5px var(--t)}
.po-edit .row{display:flex;gap:8px;justify-content:flex-end}
.po-qs{display:grid;border-top:1px solid var(--border)}
.po-q{display:grid;grid-template-columns:8px 1fr;gap:4px 12px;padding:14px 2px;border-bottom:1px solid var(--border)}
.po-q .pr{width:8px;height:8px;margin-top:7px;border-radius:50%;background:var(--text-faint)}
.po-q .pr.alta{background:var(--t)}
.po-q .pr.media{background:color-mix(in srgb,var(--t) 45%,var(--text-faint))}
.po-q b{font-size:15px;font-weight:600;line-height:1.4;letter-spacing:-.01em}
.po-q .pq{grid-column:2;font-size:12.5px;line-height:1.45;color:var(--text-dim)}
.po-q .acts{grid-column:2;display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.po-q .resp{grid-column:2;margin-top:4px;font-size:13.5px;line-height:1.45;color:var(--text)}
.po-q .resp small{display:block;font-size:11.5px;color:var(--text-faint)}
.po-chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border-radius:999px;font-size:12px;font-weight:600;color:var(--text-dim);background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);transition:color .2s,box-shadow .2s,background .2s,transform .16s var(--e)}
.po-chip:hover{color:var(--text);box-shadow:inset 0 0 0 1px var(--t-line)}
.po-chip:active{transform:scale(.96)}
.po-chip[aria-pressed="true"]{color:var(--text);background:color-mix(in srgb,var(--t) 12%,var(--bg-elevated));box-shadow:inset 0 0 0 1.5px var(--t)}
.po-chip:focus-visible{outline:2px solid var(--t);outline-offset:2px}
.po-chip.ghost{background:transparent;box-shadow:none;color:var(--text-faint)}
.po-chip.ghost:hover{color:var(--text);background:var(--bg-elevated)}
.po-guion{margin-top:16px;padding:16px 18px;border-radius:16px;background:color-mix(in srgb,var(--t) 8%,transparent);box-shadow:inset 3px 0 0 var(--t)}
.po-guion .top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.po-guion .top b{flex:1;font-size:14px;font-weight:650}
.po-guion p{margin:8px 0 0;font-size:13.5px;line-height:1.5;color:var(--text-dim)}
.po-guion ol{margin:10px 0 0;padding-left:20px;display:grid;gap:6px;font-size:13.5px;line-height:1.45;color:var(--text)}
.po-mas{margin-top:12px}
.po-mas summary{cursor:pointer;list-style:none;font-size:12.5px;font-weight:600;color:var(--text-dim);padding:6px 0}
.po-mas summary::-webkit-details-marker{display:none}
.po-mas summary:hover{color:var(--text)}
.po-mas[open] summary{color:var(--text)}
.po-listo{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;margin:0 0 14px;padding:12px 14px;border-radius:14px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.po-listo .d{width:9px;height:9px;border-radius:50%;background:var(--red)}
.po-listo.casi .d{background:var(--orange)}
.po-listo.lista .d{background:var(--green)}
.po-listo b{font-size:13.5px;font-weight:650}
.po-listo .n{font-size:12px;color:var(--text-faint)}
.po-listo ul{grid-column:2/-1;margin:2px 0 0;padding:0;list-style:none;display:grid;gap:2px;font-size:12.5px;color:var(--text-dim)}
.po-recu{display:grid;gap:3px;margin:0 0 12px;padding:0;list-style:none;font-size:12.5px;line-height:1.45;color:var(--text-dim)}
.po-recu li{display:grid;grid-template-columns:62px 1fr;gap:8px;min-width:0}
.po-recu li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.po-recu b{color:var(--text-faint);font-weight:600}
.po-of textarea{min-height:150px;font-size:15px}
.po-of .campos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:10px}
.po-of label{display:grid;gap:5px;font-size:12px;color:var(--text-dim)}
.po-of .pie{position:relative;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px}
.po-of .f2t-go[aria-disabled="true"]{opacity:.5}
.po-of .f2t-go[aria-expanded="true"]{opacity:.8}
.po-porque{position:absolute;left:0;bottom:calc(100% + 12px);z-index:5;width:min(330px,100%);display:grid;grid-template-columns:34px 1fr;gap:4px 12px;padding:16px;border-radius:18px;background:var(--bg-elevated);border:1px solid var(--t-line);box-shadow:0 18px 44px rgba(0,0,0,.34);transform-origin:24px 100%;animation:po-sale .26s var(--e) both}
.po-porque::after{content:'';position:absolute;left:34px;bottom:-7px;width:12px;height:12px;background:var(--bg-elevated);border-right:1px solid var(--t-line);border-bottom:1px solid var(--t-line);transform:rotate(45deg)}
.po-porque .ic{grid-row:span 2;display:grid;place-items:center;width:34px;height:34px;border-radius:11px;color:var(--t);background:color-mix(in srgb,var(--t) 14%,transparent)}
.po-porque b{align-self:center;font-size:15px;font-weight:700;line-height:1.3;letter-spacing:-.01em;color:var(--text)}
.po-porque p{margin:0;font-size:13.5px;line-height:1.45;color:var(--text-dim)}
.po-porque .avance{grid-column:1/-1;display:flex;align-items:center;gap:10px;margin-top:10px;font-size:12px;color:var(--text-dim);font-variant-numeric:tabular-nums}
.po-porque .avance i{flex:1;height:6px;border-radius:3px;background:var(--border);overflow:hidden}
.po-porque .avance i::after{content:'';display:block;width:var(--p);height:100%;border-radius:3px;background:var(--t)}
.po-porque .ir{grid-column:1/-1;margin-top:10px;justify-content:center;height:38px}
@keyframes po-sale{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}
.po-ev{margin-top:20px;padding:20px 22px;border-radius:20px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.po-ver{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.po-ver .v{font-family:'Bricolage Grotesque',Inter,sans-serif;font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1}
.po-ver .v.irresistible{color:var(--green)}
.po-ver .v.casi{color:color-mix(in srgb,var(--orange) 85%,var(--text))}
.po-ver .v.todavia_no{color:var(--red)}
.po-ev .res{margin:8px 0 0;font-size:14.5px;line-height:1.5;color:var(--text)}
.po-fun{margin-top:14px;padding:12px 14px;border-radius:14px;background:var(--bg-elevated);font-size:13.5px;line-height:1.5;color:var(--text-dim)}
.po-fun b{color:var(--text)}
.po-ev details{border-top:1px solid var(--border);margin-top:14px}
.po-ev details + details{margin-top:0}
.po-ev summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;padding:13px 0 12px;font-size:13.5px;font-weight:600;color:var(--text)}
.po-ev summary::-webkit-details-marker{display:none}
.po-ev summary::after{content:'';margin-left:auto;width:7px;height:7px;border-right:1.5px solid var(--text-faint);border-bottom:1.5px solid var(--text-faint);transform:rotate(45deg);transition:transform .25s var(--e)}
.po-ev details[open] summary::after{transform:rotate(-135deg)}
.po-ev .cuerpo{padding:0 0 14px;display:grid;gap:10px;font-size:13.5px;line-height:1.5;color:var(--text-dim)}
.po-ev .cuerpo b{color:var(--text);font-weight:600}
.po-ec{display:grid;gap:10px}
.po-ec .fila{display:grid;grid-template-columns:150px 1fr;gap:4px 12px;align-items:center}
.po-ec .bar{display:grid;grid-template-columns:repeat(5,1fr);gap:3px}
.po-ec .bar i{height:6px;border-radius:3px;background:var(--border)}
.po-ec .bar i.on{background:var(--t)}
.po-ec small{grid-column:2;font-size:12px;color:var(--text-dim)}
.po-vers{display:grid;gap:6px}
.po-vers .vr{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)}
.po-vers .vr span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text)}
@media (max-width:640px){.po-abc{grid-template-columns:1fr}.po-arrow{transform:rotate(90deg);height:20px}.po-of .campos{grid-template-columns:1fr}.po-ec .fila{grid-template-columns:1fr}.po-ec small{grid-column:1}}
`

const VEREDICTO = { irresistible: 'Irresistible', casi: 'Casi', todavia_no: 'Todavía no' }
const FUNCIONA = { si: 'Sí', parcial: 'En parte', no: 'No' }
const CERTEZA = { alto: 'Lo dijo él', medio: 'Se deduce de lo que dijo', bajo: 'Es una suposición' }
const PALANCA = { resultado: 'Resultado soñado', probabilidad: 'Probabilidad', tiempo: 'Tiempo al resultado', esfuerzo: 'Esfuerzo que le pide' }
const LISTO = { falta_info: 'Falta información', casi: 'Casi', lista: 'Lista para ofertar' }

function Editable({ valor, onGuardar, puede, rows = 3, label, titulo, children }) {
  const [abierto, setAbierto] = useState(false)
  const [txt, setTxt] = useState(valor || '')
  const ref = useRef(null)
  useEffect(() => { if (abierto) { setTxt(valor || ''); setTimeout(() => ref.current?.focus(), 30) } }, [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!abierto) return children(puede ? () => setAbierto(true) : null)
  const guardar = () => { const t = txt.trim(); setAbierto(false); if (t !== (valor || '').trim()) onGuardar(t) }
  return (
    <div className="po-edit">
      {titulo && <div className="po-hd">{titulo}</div>}
      <textarea ref={ref} className="po-in" rows={rows} value={txt} aria-label={label} onChange={(e) => setTxt(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') setAbierto(false); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); guardar() } }} />
      <div className="row">
        <button type="button" className="f2t-sec" onClick={() => setAbierto(false)}>Cancelar</button>
        <button type="button" className="f2t-go" style={{ height: 36 }} onClick={guardar}>Guardar</button>
      </div>
    </div>
  )
}

/* El botón cubre la tarjeta y sólo existe mientras no se edita: un onClick en la tarjeta la
   reabriría con el mismo clic de Cancelar o Guardar. */
const TocarParaEditar = ({ onClick, label }) => (onClick
  ? <button type="button" className="po-hit" onClick={onClick} aria-label={label} />
  : null)

const Lapiz = ({ si }) => (si ? <span className="f2t-x po-ed" aria-hidden="true"><I2.pencil width={14} height={14} /></span> : null)

/* ── Lo que de verdad quiere (el deseo de fondo) ── */

export function Deseo({ propuesta, trabajo, puede, onEditar }) {
  const m = mapaVisible(propuesta, trabajo)
  const d = m.deseo
  return (
    <section className="po-sec" aria-label="Lo que de verdad quiere">
      <p className="f2t-lbl">Lo que de verdad quiere</p>
      <div className="po-deseo">
        {d.cadena.length > 0 && (
          <div className="po-cad">
            {d.cadena.map((c, i) => (
              <React.Fragment key={i}>
                {i > 0 && <i aria-label="para qué">→</i>}
                <span className={`e${puede ? ' toca' : ''}`} title={c.cita || 'Deducido'}>{c.texto}</span>
              </React.Fragment>
            ))}
          </div>
        )}
        {d.cadena.length > 0 && <span className="po-para">¿Para qué, en el fondo?</span>}
        <Editable valor={d.fondo.texto} puede={puede} label="Deseo de fondo" rows={2} onGuardar={(t) => onEditar('fondo', t)}>
          {(abrir) => (
            <>
              <TocarParaEditar onClick={abrir} label={d.fondo.texto ? 'Corregir el deseo de fondo' : 'Escribir el deseo de fondo'} />
              <div className="fondo">
                <p>{d.fondo.texto || 'Todavía no sabemos qué quiere de fondo.'}</p>
                <Lapiz si={!!abrir} />
              </div>
            </>
          )}
        </Editable>
        {d.fondo.cita && <p className="po-cita">“{d.fondo.cita}”</p>}
        {d.fondo.texto && <span className="po-cert"><b>{d.fondo.editado ? 'Confirmado por vos' : CERTEZA[d.certeza]}</b></span>}
      </div>
    </section>
  )
}

/* ── La situación: A (hoy) → B (ideal), y C (estancado) abajo ── */

function Bloque({ k, titulo, b, puede, onEditar, className = '' }) {
  const dudoso = b.estado !== 'ok'
  return (
    <div className={`po-blk ${className}${dudoso ? ' dudoso' : ''}`}>
      <Editable valor={b.texto} puede={puede} label={titulo} titulo={titulo} onGuardar={(t) => onEditar(k, t)}>
        {(abrir) => (
          <>
            <TocarParaEditar onClick={abrir} label={`${b.texto ? 'Corregir' : 'Escribir'} ${titulo}`} />
            <div className="po-hd">{titulo}{dudoso && <span className="tag">{b.estado === 'falta' ? 'Falta' : 'Falta confirmar'}</span>}<Lapiz si={!!abrir} /></div>
            <p className={`tx${b.texto ? '' : ' vacio'}`}>{b.texto || (abrir ? 'Tocá para escribir' : 'Sin datos todavía.')}</p>
            {b.cita && <p className="po-cita">“{b.cita}”</p>}
          </>
        )}
      </Editable>
    </div>
  )
}

export function Situacion({ propuesta, trabajo, puede, onEditar }) {
  const s = mapaVisible(propuesta, trabajo).situacion
  return (
    <section className="po-sec" aria-label="Dónde está y adónde quiere llegar">
      <p className="f2t-lbl">Dónde está y adónde quiere llegar</p>
      <div className="po-abc">
        <Bloque k="A" titulo="A · Hoy" b={s.A} puede={puede} onEditar={onEditar} />
        <span className="po-arrow" aria-hidden="true"><I2.chevR width={16} height={16} /></span>
        <Bloque k="B" titulo="B · Adónde quiere llegar" b={s.B} puede={puede} onEditar={onEditar} className="b" />
      </div>
      <Bloque k="C" titulo="C · Lo que evitamos: quedarse estancado" b={s.C} puede={puede} onEditar={onEditar} className="c" />
    </section>
  )
}

/* ── Preguntas para indagar y guion de la próxima call ── */

function Pregunta({ q, puede, onDecidir }) {
  const [respondiendo, setRespondiendo] = useState(false)
  const [resp, setResp] = useState('')
  const guardar = () => { const t = resp.trim(); if (!t) return; setRespondiendo(false); onDecidir(q, 'la_se', t) }
  return (
    <div className="po-q">
      <span className={`pr ${q.prioridad}`} title={`Prioridad ${q.prioridad}`} />
      <b>{q.pregunta}</b>
      {q.porQue && <span className="pq">{q.porQue}</span>}
      {(q.estado === 'respondida' || q.estado === 'la_se') && (
        <div className="resp">{q.respuesta}<small>{q.estado === 'respondida' ? `Respondida en una call${q.cita ? ` · “${q.cita}”` : ''}` : 'Lo sabías vos'}</small></div>
      )}
      {puede && q.estado !== 'respondida' && !respondiendo && (
        <div className="acts">
          <button type="button" className="po-chip" aria-pressed={q.estado === 'preguntar'} onClick={() => onDecidir(q, q.estado === 'preguntar' ? null : 'preguntar')}>
            {q.estado === 'preguntar' ? <><I2.check width={12} height={12} /> En la próxima call</> : 'Preguntarle'}
          </button>
          <button type="button" className={`po-chip${q.estado === 'la_se' ? '' : ' ghost'}`} aria-pressed={q.estado === 'la_se'} onClick={() => { setResp(q.estado === 'la_se' ? q.respuesta : ''); setRespondiendo(true) }}>
            {q.estado === 'la_se' ? 'Cambiar respuesta' : 'La sé'}
          </button>
          {q.estado !== 'la_se' && <button type="button" className="po-chip ghost" onClick={() => onDecidir(q, 'descartada')}>Descartar</button>}
        </div>
      )}
      {respondiendo && (
        <div className="po-edit" style={{ gridColumn: 2, marginTop: 6 }}>
          <textarea className="po-in" rows={2} value={resp} autoFocus aria-label="Respuesta" placeholder="Qué sabés de esto"
            onChange={(e) => setResp(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setRespondiendo(false); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); guardar() } }} />
          <div className="row">
            <button type="button" className="f2t-sec" onClick={() => setRespondiendo(false)}>Cancelar</button>
            <button type="button" className="f2t-go" style={{ height: 36 }} onClick={guardar} disabled={!resp.trim()}>Guardar</button>
          </div>
        </div>
      )}
    </div>
  )
}

export function Preguntas({ propuesta, trabajo, puede, nombre, onDecidir, onCopiar }) {
  const qs = preguntasVisibles(propuesta, trabajo)
  if (!qs.length) return null
  const abiertas = qs.filter((q) => q.estado === 'sugerida' || q.estado === 'preguntar')
  const cerradas = qs.filter((q) => q.estado === 'respondida' || q.estado === 'la_se')
  const descartadas = qs.filter((q) => q.estado === 'descartada')
  const g = guionProximaCall(propuesta, trabajo)
  return (
    <section className="po-sec" aria-label="Lo que falta saber">
      <p className="f2t-lbl">Lo que falta saber <span className="n">{abiertas.length || ''}</span></p>
      {abiertas.length > 0
        ? <div className="po-qs">{abiertas.map((q) => <Pregunta key={q.id} q={q} puede={puede} onDecidir={onDecidir} />)}</div>
        : <p style={{ margin: 0, fontSize: 14, color: 'var(--text-dim)' }}>No queda nada clave por preguntar.</p>}
      {g && (
        <div className="po-guion">
          <div className="top">
            <b>Próxima call · {g.preguntas.length} {g.preguntas.length === 1 ? 'pregunta' : 'preguntas'} · {g.duracionMin} min</b>
            <button type="button" className="f2t-sec" style={{ height: 32 }} onClick={() => onCopiar(guionComoTexto(g, nombre))}><I2.copy width={13} height={13} /> Copiar guion</button>
          </div>
          {g.objetivo && <p>{g.objetivo}</p>}
          <ol>{g.preguntas.map((q) => <li key={q.id}>{q.pregunta}</li>)}</ol>
        </div>
      )}
      {!g && propuesta.siguientePaso && <div className="f2t-next"><b>Próxima llamada:</b> {propuesta.siguientePaso}</div>}
      {cerradas.length > 0 && (
        <details className="po-mas">
          <summary>Ya respondidas · {cerradas.length}</summary>
          <div className="po-qs">{cerradas.map((q) => <Pregunta key={q.id} q={q} puede={puede} onDecidir={onDecidir} />)}</div>
        </details>
      )}
      {puede && descartadas.length > 0 && (
        <details className="po-mas">
          <summary>Descartadas · {descartadas.length}</summary>
          <div className="po-qs">
            {descartadas.map((q) => (
              <div key={q.id} className="po-q"><span className="pr" /><b style={{ color: 'var(--text-dim)', fontWeight: 500 }}>{q.pregunta}</b>
                <div className="acts"><button type="button" className="po-chip" onClick={() => onDecidir(q, null)}>Volver a sugerir</button></div>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}

/* ── Mi oferta (la escribe el PM) y su evaluación ── */

const MIN_OFERTA = 20

function motivoBloqueo(largo, puedeIA) {
  const faltan = MIN_OFERTA - largo
  if (!largo) return { titulo: 'Todavía no escribiste la oferta', texto: 'Contá qué le vas a ofrecer y qué resultado le da.', ir: 'Escribirla' }
  if (faltan > 0) return { titulo: 'La oferta está muy corta', texto: 'Sumá qué incluye y qué resultado le da al cliente.', ir: 'Seguir escribiendo', largo }
  if (!puedeIA) return { titulo: 'No hay conexión con la IA', texto: 'Entrá con tu cuenta y volvé a probar.' }
  return null
}

function PorQueNo({ motivo, onIr, onCerrar }) {
  const ref = useRef(null)
  useEffect(() => {
    const afuera = (e) => { if (!ref.current?.parentElement?.contains(e.target)) onCerrar() }
    const esc = (e) => { if (e.key === 'Escape') onCerrar() }
    document.addEventListener('pointerdown', afuera)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', afuera); document.removeEventListener('keydown', esc) }
  }, [onCerrar])
  return (
    <div ref={ref} id="po-porque" className="po-porque" role="alert">
      <span className="ic" aria-hidden="true"><I2.pencil width={16} height={16} /></span>
      <b>{motivo.titulo}</b>
      <p>{motivo.texto}</p>
      {motivo.largo != null && (
        <div className="avance">
          <i style={{ '--p': `${(motivo.largo / MIN_OFERTA) * 100}%` }} />
          {MIN_OFERTA - motivo.largo === 1 ? 'Falta 1 letra' : `Faltan ${MIN_OFERTA - motivo.largo} letras`}
        </div>
      )}
      {motivo.ir && <button type="button" className="f2t-go ir" onClick={onIr}>{motivo.ir}</button>}
    </div>
  )
}

function Evaluacion({ vig }) {
  const ev = vig.evaluacion
  return (
    <div className="po-ev" aria-live="polite">
      {vig.desactualizada && <div className="f2t-warn" style={{ marginBottom: 14 }}><I2.refresh width={15} height={15} /><span>La oferta o las calls cambiaron desde esta evaluación.</span></div>}
      <div className="po-ver"><span className={`v ${ev.veredicto}`}>{VEREDICTO[ev.veredicto]}</span></div>
      {ev.resumen && <p className="res">{ev.resumen}</p>}
      <div className="po-fun"><b>¿Le funcionaría? {FUNCIONA[ev.funcionaria.valor]}.</b> {ev.funcionaria.porque}</div>
      {ev.mejoras.length > 0 && (
        <details open>
          <summary>Cómo mejorarla</summary>
          <div className="cuerpo"><ul className="f2t-said">{ev.mejoras.map((s, i) => <li key={i}><span>{s}</span></li>)}</ul></div>
        </details>
      )}
      {ev.razones.length > 0 && (
        <details>
          <summary>Por qué le funcionaría</summary>
          <div className="cuerpo">{ev.razones.map((r, i) => <div key={i}><b>{r.texto}</b>{r.cita && <p className="po-cita" style={{ marginTop: 4 }}>“{r.cita}”</p>}</div>)}</div>
        </details>
      )}
      <details>
        <summary>Ecuación de valor</summary>
        <div className="cuerpo po-ec">
          {Object.entries(PALANCA).map(([k, nombre]) => {
            const p = ev.ecuacion[k]
            return (
              <div key={k} className="fila">
                <b>{nombre}</b>
                <span className="bar" role="img" aria-label={`${p.puntaje || 0} de 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={p.puntaje >= n ? 'on' : ''} />)}</span>
                {p.porque && <small>{p.porque}</small>}
              </div>
            )
          })}
        </div>
      </details>
      {ev.precioVsValor && (
        <details>
          <summary>Precio contra valor</summary>
          <div className="cuerpo">{ev.precioVsValor}</div>
        </details>
      )}
      {ev.objeciones.length > 0 && (
        <details>
          <summary>Objeciones probables · {ev.objeciones.length}</summary>
          <div className="cuerpo">{ev.objeciones.map((o, i) => <div key={i}><b>{o.objecion}</b><br />{o.respuesta}</div>)}</div>
        </details>
      )}
      {ev.preguntasAntes.length > 0 && (
        <details>
          <summary>Preguntale antes de presentarla</summary>
          <div className="cuerpo"><ul className="f2t-said">{ev.preguntasAntes.map((s, i) => <li key={i}><span>{s}</span></li>)}</ul></div>
        </details>
      )}
    </div>
  )
}

export function MiOferta({ propuesta, trabajo, calls, puede, puedeIA, evaluando, onCambiar, onEvaluar, onVolver }) {
  const o = trabajo.oferta
  const [texto, setTexto] = useState(o.texto)
  const [precio, setPrecio] = useState(o.precioUsd ? String(o.precioUsd) : '')
  const [pago, setPago] = useState(o.formaDePago)
  useEffect(() => { setTexto(o.texto); setPrecio(o.precioUsd ? String(o.precioUsd) : ''); setPago(o.formaDePago) }, [o.texto, o.precioUsd, o.formaDePago])
  const actual = () => {
    const n = Math.round(Number(String(precio).replace(/[^\d]/g, '')))
    return { texto: texto.trim(), precioUsd: n > 0 ? n : null, formaDePago: pago.trim() }
  }
  const guardar = () => {
    const a = actual()
    if (a.texto !== o.texto || a.precioUsd !== o.precioUsd || a.formaDePago !== o.formaDePago) onCambiar(a)
  }
  const motivo = motivoBloqueo(texto.trim().length, puedeIA)
  const [porQue, setPorQue] = useState(false)
  const cerrarPorQue = useCallback(() => setPorQue(false), [])
  const campo = useRef(null)
  const irAEscribir = () => {
    setPorQue(false)
    const el = campo.current
    el.focus({ preventScroll: true })
    el.setSelectionRange(el.value.length, el.value.length)
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  const lista = listaParaOfertar(propuesta, trabajo, calls)
  const m = mapaVisible(propuesta, trabajo)
  const vig = evaluacionVigente(trabajo, propuesta)
  const versiones = [...trabajo.versiones].reverse()
  const recordar = [['Quiere', m.deseo.fondo.texto], ['Llegar a', m.situacion.B.texto], ['Evitar', m.situacion.C.texto]].filter(([, t]) => t)
  return (
    <section className="po-sec po-of" aria-label="Mi oferta">
      <p className="f2t-lbl">Mi oferta</p>
      <div className={`po-listo ${lista.estado}`} role="status">
        <span className="d" /><b>{LISTO[lista.estado]}</b><span className="n">{calls} {calls === 1 ? 'call' : 'calls'}</span>
        {lista.faltantes.length > 0 && <ul>{lista.faltantes.map((f) => <li key={f}>{f}</li>)}</ul>}
      </div>
      {recordar.length > 0 && (
        <ul className="po-recu" aria-label="Tené en cuenta">{recordar.map(([k, t]) => <li key={k} title={t}><b>{k}</b><span>{t}</span></li>)}</ul>
      )}
      <textarea ref={campo} className="po-in" value={texto} maxLength={MAX_OFERTA} disabled={!puede} aria-label="Tu oferta"
        placeholder="Qué le ofrecés, con tus palabras: qué incluye, qué resultado le da y por qué ahora"
        onChange={(e) => setTexto(e.target.value)} onBlur={guardar} />
      <div className="campos">
        <label>Precio en USD
          <input className="po-in" inputMode="numeric" value={precio} disabled={!puede} placeholder="10.000" onChange={(e) => setPrecio(e.target.value)} onBlur={guardar} />
        </label>
        <label>Forma de pago
          <input className="po-in" value={pago} disabled={!puede} placeholder="3 cuotas" maxLength={80} onChange={(e) => setPago(e.target.value)} onBlur={guardar} />
        </label>
      </div>
      {puede && (
        <div className="pie">
          {porQue && motivo && <PorQueNo motivo={motivo} onIr={irAEscribir} onCerrar={cerrarPorQue} />}
          {/* Bloqueado va con aria-disabled: con disabled no llega el clic y no se puede explicar. */}
          <button type="button" className="f2t-go" disabled={evaluando} aria-disabled={!!motivo} aria-expanded={motivo ? porQue : undefined} aria-controls={motivo && porQue ? 'po-porque' : undefined}
            onClick={() => (motivo ? setPorQue((v) => !v) : onEvaluar(actual()))} aria-busy={evaluando}>
            {evaluando ? <><span className="f2t-dot on" style={{ background: 'currentColor' }} /> Evaluando la oferta…</> : <><I2.sparkle width={15} height={15} /> {vig ? 'Evaluar de nuevo' : 'Evaluar oferta'}</>}
          </button>
          {o.precioUsd ? <span style={{ fontSize: 13, color: 'var(--text-dim)' }}>{usd(o.precioUsd)}{o.formaDePago ? ` · ${o.formaDePago}` : ''}</span> : null}
        </div>
      )}
      {evaluando && !vig && (
        <div className="po-ev f2t-think" role="status"><div className="st"><span className="f2t-dot on" />Leyendo las calls y la oferta…</div><div className="f2t-sk" style={{ width: '60%' }} /><div className="f2t-sk" style={{ width: '90%' }} /><div className="f2t-sk" style={{ width: '75%' }} /></div>
      )}
      {vig && <Evaluacion vig={vig} />}
      {versiones.length > 1 && (
        <details className="po-mas">
          <summary>Versiones anteriores · {versiones.length - 1}</summary>
          <div className="po-vers">
            {versiones.slice(1).map((v) => (
              <div key={v.n} className="vr">
                <b style={{ fontSize: 12.5 }}>V{v.n}</b>
                <span title={v.texto}>{v.evaluacion ? `${VEREDICTO[v.evaluacion.veredicto]} · ` : ''}{v.texto}</span>
                {puede && <button type="button" className="po-chip" onClick={() => onVolver(v)}>Volver a esta</button>}
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
