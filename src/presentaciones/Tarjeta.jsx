import React from 'react'
import { useImagen } from './imagenes.js'

/*
 * El cuadro de la presentación, igual en el lienzo del editor y en el modo presentación: el tamaño lo da
 * tamano() en lib/presentaciones.js, que mide el texto para que nunca se corte (así la cámara y las líneas cuadran), imagen arriba si tiene, y dos caras:
 * al frente el título y el detalle, atrás el "reverso" (se da vuelta al presentar).
 */

export const SF = `-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',Arial,sans-serif`
export const AZUL = '#0A63E8'
export const NIEBLA = '#D6E6FF'
export const TINTA = '#1d1d1f'

export const CSS_TARJETA = `
.tj{position:relative;perspective:1400px;font-family:${SF};color:${TINTA};-webkit-font-smoothing:antialiased}
.tj-in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .9s cubic-bezier(.65,0,.35,1)}
.tj.girado .tj-in{transform:rotateY(180deg)}
.tj-cara{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;border-radius:22px;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.tj-atras{transform:rotateY(180deg);background:${AZUL};color:#fff;padding:20px 22px;justify-content:center;gap:8px;box-shadow:0 26px 60px -24px rgba(10,99,232,.6)}
.tj-atras .tj-lbl{color:rgba(255,255,255,.78)}
.tj-atras p{margin:0;font-size:19px;line-height:1.3;font-weight:600;letter-spacing:-.015em;white-space:pre-line;overflow-wrap:anywhere}
.tj-n0 .tj-atras p{font-size:24px}
.tj-img{flex:none;background:#EDEDF0 center/cover no-repeat}
.tj-txt{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:6px;padding:16px 18px}
.tj-lbl{font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${AZUL}}
.tj-t{margin:0;font-weight:650;letter-spacing:-.02em;line-height:1.15;overflow-wrap:anywhere}
.tj-d{margin:0;font-size:13px;line-height:1.4;color:#515156;white-space:pre-line;overflow-wrap:anywhere}
.tj-n0 .tj-frente{background:${NIEBLA};box-shadow:0 0 0 1.5px color-mix(in srgb,${AZUL} 40%,transparent),0 30px 80px -30px rgba(10,99,232,.55)}
.tj-n0 .tj-txt{align-items:center;text-align:center;padding:20px 26px}
.tj-n0 .tj-t{font-size:28px}
.tj-n0 .tj-d{font-size:14px;color:#3a3a3f}
.tj-n1 .tj-frente{background:#fff;box-shadow:0 0 0 1px #e4e4e9,0 22px 50px -30px rgba(0,0,0,.35)}
.tj-n1 .tj-t{font-size:20px}
.tj-n2 .tj-frente{background:#F5F5F7;box-shadow:0 0 0 1px #ececf0}
.tj-n2 .tj-txt{padding:13px 15px;gap:5px}
.tj-n2 .tj-t{font-size:16px;line-height:1.18}
.tj-n2 .tj-d{font-size:12.5px}
.tj.marca .tj-frente{box-shadow:0 0 0 2px ${AZUL},0 26px 60px -26px rgba(10,99,232,.5)}
.tj.destacado .tj-frente{background:linear-gradient(#fff,#fff) padding-box,linear-gradient(135deg,${AZUL},#6aa8ff,${AZUL}) border-box;border:2px solid transparent;box-shadow:0 24px 70px -24px rgba(10,99,232,.65)}
.tj-n0.destacado .tj-frente{background:linear-gradient(${NIEBLA},${NIEBLA}) padding-box,linear-gradient(135deg,${AZUL},#6aa8ff,${AZUL}) border-box}
.tj.suave .tj-frente{background:rgba(255,255,255,.6);background-image:none;box-shadow:inset 0 0 0 1.5px #d2d2d8;border:0}
.tj-num{font:700 12px/1 ${SF};color:${AZUL};letter-spacing:.06em}
.tj-pills{display:flex;gap:5px;flex-wrap:wrap}
.tj-pill{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 8px;border-radius:999px;background:${NIEBLA};color:${AZUL};font-size:11px;font-weight:650}
.tj-pista{position:absolute;top:8px;right:8px;display:flex;gap:4px;z-index:2}
.tj-pista span{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:rgba(255,255,255,.92);color:${AZUL};font-size:12px;font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,.12)}
`

export function Tarjeta({ nodo, num = 0, girado = false, marca = false, pista = false, titulo, detalle, atras, children }) {
  const url = useImagen(nodo.imagen)
  const nivel = Math.min(nodo.nivel ?? 2, 2)
  const altoImg = nodo.imagen ? (nodo.nivel === 0 ? 170 : nodo.nivel === 1 ? 150 : 130) : 0
  const T = nivel === 0 ? 'h2' : nivel === 1 ? 'h3' : 'h4'
  return (
    <div className={`tj tj-n${nivel} ${nodo.estilo !== 'normal' ? nodo.estilo : ''}${girado ? ' girado' : ''}${marca ? ' marca' : ''}`} style={{ width: nodo.w, height: nodo.h }}>
      <div className="tj-in">
        <div className="tj-cara tj-frente">
          {altoImg ? <div className="tj-img" style={{ height: altoImg, backgroundImage: url ? `url("${url}")` : 'none' }} /> : null}
          <div className="tj-txt">
            {nivel === 0 ? <span className="tj-lbl">Objetivo</span> : nivel === 1 ? <span className="tj-num">{String(num + 1).padStart(2, '0')}</span> : null}
            {titulo ?? <T className="tj-t">{nodo.titulo}</T>}
            {detalle ?? (nodo.detalle ? <p className="tj-d">{nodo.detalle}</p> : null)}
            {nodo.demo ? (
              <span className="tj-pills">
                {nodo.demo ? <span className="tj-pill">▶ Demo en vivo</span> : null}
              </span>
            ) : null}
          </div>
        </div>
        <div className="tj-cara tj-atras">
          <span className="tj-lbl">Lo que hay detrás</span>
          {atras ?? <p>{nodo.reverso}</p>}
        </div>
      </div>
      {pista && (nodo.reverso || nodo.demo || nodo.pieza) ? (
        <span className="tj-pista" aria-hidden="true">
          {nodo.reverso ? <span title="Se da vuelta">↻</span> : null}
          {nodo.pieza ? <span title="Tiene pieza en vivo">◆</span> : null}
          {nodo.demo ? <span title="Tiene demo">▶</span> : null}
        </span>
      ) : null}
      {children}
    </div>
  )
}
