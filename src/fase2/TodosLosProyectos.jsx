import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../ui.jsx'
import { I2 } from '../ui/icons2.jsx'
import { fmtDay } from '../lib/stores.js'
import { projectProgress } from '../lib/progress.js'
import { stageMeta } from '../lib/stages.js'
import { esSoloLectura } from '../lib/soloLectura.js'
import {
  puedeVerFase2, puedeEditarFase2, nuevaPosible, marcarBorrada, nuevoProximo, nuevaOportunidad, nuevaOferta, nuevoSeguimiento, idSeguimiento, idOfertaRonda, normalizarCuotas, ESTADOS_OPORTUNIDAD, usd,
} from '../lib/fase2.js'
import {
  tableroFase2, filtrarTablero, tableroACsv, fichaProyecto, columnasConFase3, moverDeFase, totalesConFase3, mesesDisponibles, ofertaComoTexto, rellenarOferta, repartoComercial, comercialMeta, FASES,
} from '../lib/fase2Tablero.js'
import { Reuniones, CSS_SEMILLAS } from './Semillas.jsx'
import { CSS_COMERCIAL, EstadoChip, LineaContacto, LineaProximo, LineaDestino, DestinoFicha, Bandera, DialogoPerdido, TablaPerdidos, SeguimientoFicha, ChatGrupo, RepasoDelDia, useGruposWa } from './Comercial.jsx'
import { Fase2Section, llamarFase2 } from './Fase2.jsx'
import ProyectoAvatar from '../ui/ProyectoAvatar.jsx'

/*
 * Pantalla "Fase 2": TODOS los proyectos de clientes, sin sumarlos a mano (pedido de Fede, daily del 03/12:
 * "ver un status de todos, todos los días"). Dos vistas de lo mismo: el tablero por fase y el repaso del día.
 * Cada tarjeta dice en qué está la venta, cuándo fue el último contacto y cuál es el próximo paso.
 * Las filas `tablero` de project_fase2 ya no deciden qué se ve: quedan porque guardan el trabajo de la oferta.
 */

const CSS = `
.tf{max-width:1180px;margin:0 auto;padding:6px 0 40px}
.tf-hero{margin-bottom:18px}
.tf-hero h1{font-size:32px;line-height:1.05;letter-spacing:-.03em;margin:0}
.tf-hero p{margin:8px 0 0;font-size:13.5px;line-height:1.55;color:var(--text-dim);max-width:62ch}
.tf-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 16px}
.tf-card{--c:var(--accent);display:flex;flex-direction:column;gap:2px;text-align:left;padding:13px 15px;border-radius:14px;border:0;cursor:pointer;
  background:var(--card);box-shadow:inset 0 0 0 1px var(--border);color:var(--text);
  transition:box-shadow .2s var(--e),transform .16s var(--e)}
.tf-card:hover{box-shadow:inset 0 0 0 1px var(--c)}
.tf-card:active{transform:scale(.985)}
.tf-card[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px var(--c)}
.tf-card b{font-size:26px;letter-spacing:-.03em;line-height:1.1}
.tf-card span{font-size:12px;color:var(--text-dim);line-height:1.4}
.tf-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 14px}
.tf-bar .input{flex:1 1 220px;min-width:0;height:38px}
.tf-bar select.input{flex:0 1 190px}
.tf-dl{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 13px;border-radius:11px;border:0;cursor:pointer;white-space:nowrap;
  font-size:12.5px;font-weight:650;color:var(--text);background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);
  transition:box-shadow .2s var(--e),transform .16s var(--e)}
.tf-dl:hover{box-shadow:inset 0 0 0 1px var(--accent-line)}
.tf-dl:active{transform:scale(.97)}
.tf-dl:disabled{opacity:.5;cursor:default}
.tf-grp{margin:0 0 22px}
.tf-gh{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--text-dim)}
.tf-gh i{width:8px;height:8px;border-radius:50%;background:var(--gc);flex:none}
.tf-gh span{display:inline-grid;place-items:center;min-width:20px;height:18px;padding:0 6px;border-radius:999px;font-size:11px;letter-spacing:0;color:var(--text);background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.tf-list{margin:0;padding:0;list-style:none;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);overflow:hidden}
.tf-row{display:grid;grid-template-columns:minmax(190px,1.25fr) minmax(150px,1fr) minmax(130px,.8fr) minmax(170px,1.1fr) 28px;gap:14px;align-items:center;
  width:100%;padding:12px 15px;border:0;border-top:1px solid var(--border);background:none;text-align:left;color:var(--text);cursor:pointer;font:inherit;
  transition:background .18s var(--e)}
.tf-list li:first-child .tf-row{border-top:0}
.tf-row:hover{background:var(--bg-elevated)}
.tf-who{display:flex;align-items:center;gap:11px;min-width:0}
.tf-ini{width:34px;height:34px;border-radius:10px;flex:none;display:grid;place-items:center;font-size:12px;font-weight:700;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.tf-tx{display:flex;flex-direction:column;min-width:0}
.tf-tx b{font-size:13.5px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tf-tx span{font-size:12px;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tf-cell{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:12.5px;line-height:1.4}
.tf-cell small{font-size:11.5px;color:var(--text-dim)}
.tf-tag{--c:var(--text-dim);display:inline-flex;align-items:center;gap:6px;width:fit-content;height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:650;
  color:var(--text);background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--c)}
.tf-tag i{width:6px;height:6px;border-radius:50%;background:var(--c)}
.tf-bar2{height:5px;border-radius:99px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);overflow:hidden;width:100%;max-width:150px}
.tf-bar2 i{display:block;height:100%;background:var(--accent);border-radius:99px}
.tf-cold{color:var(--red);font-weight:650}
.tf-go{color:var(--text-faint);display:grid;place-items:center}
.tf-empty{padding:26px 18px;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);font-size:13px;line-height:1.55;color:var(--text-dim)}
.tf-note{margin:18px 0 0;font-size:12px;line-height:1.55;color:var(--text-faint);max-width:80ch}
.tf-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.tf-ofs{display:flex;flex-direction:column;gap:5px}
.tf-of{--c:var(--text-dim);display:inline-flex;align-items:center;gap:6px;width:fit-content;max-width:100%;height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;color:var(--text);
  background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--c);white-space:nowrap}
.tf-of i{width:6px;height:6px;border-radius:50%;background:var(--c);flex:none}
.tf-of b{font-weight:650}
.tf-back{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;margin:0 0 14px;border-radius:9px;border:0;cursor:pointer;font-size:12.5px;font-weight:600;
  color:var(--text-dim);background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.tf-back:hover{color:var(--text)}
.tf-back svg{transform:rotate(180deg)}
.tf-fh{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 18px}
.tf-fh .tf-ini{width:46px;height:46px;border-radius:13px;font-size:14px}
.tf-fh h1{font-size:26px;letter-spacing:-.025em;line-height:1.1;margin:0}
.tf-fh p{margin:4px 0 0;font-size:13px;color:var(--text-dim)}
.tf-fh .tf-dl{margin-left:auto}
.tf-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:0 0 6px}
.tf-offer{--c:var(--text-dim);padding:14px 16px;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);position:relative;overflow:hidden}
.tf-offer::before{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:var(--c)}
.tf-offer h4{margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--text-dim)}
.tf-offer b{display:block;font-size:19px;letter-spacing:-.02em;color:var(--text)}
.tf-offer p{margin:5px 0 0;font-size:12.5px;line-height:1.5;color:var(--text-dim)}
.tf-sum2{margin:0 0 16px;font-size:14px;font-weight:600;letter-spacing:-.01em}
.tf-sec{margin:0 0 24px}
.tf-sec>h3{margin:0 0 3px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--text-dim)}
.tf-sec>.tf-sub{margin:0 0 10px;font-size:12.5px;color:var(--text-faint);line-height:1.5;max-width:70ch}
.tf-box{padding:14px 16px;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);display:flex;flex-direction:column;gap:14px}
.tf-ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.tf-ul li{font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.tf-ul li q{display:block;margin-top:2px;font-size:12px;color:var(--text-dim);font-style:italic;quotes:'\\201C' '\\201D'}
.tf-ul.chk li{display:flex;gap:9px;align-items:flex-start}
.tf-ul.chk li::before{content:'';width:7px;height:7px;margin-top:6px;border-radius:50%;background:var(--accent);flex:none}
.tf-k{margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint)}
.tf-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
.tf-stats{display:flex;gap:18px;flex-wrap:wrap;font-size:12.5px;color:var(--text-dim)}
.tf-stats b{color:var(--text);font-size:15px}
.tf-pbar{height:8px;border-radius:99px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);overflow:hidden}
.tf-pbar i{display:block;height:100%;background:var(--accent);border-radius:99px}
.tf-proy{padding:10px 12px;border-radius:12px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);font-size:13px;line-height:1.5}
.tf-calls{margin:0;padding:0;list-style:none}
.tf-calls li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:9px 0;border-top:1px solid var(--border);font-size:13px}
.tf-calls li:first-child{border-top:0}
.tf-calls small{color:var(--text-dim);font-size:12px}
.tf-calls a{color:var(--accent);font-weight:650;font-size:12.5px;text-decoration:none;white-space:nowrap}
.tf-calls a:hover{text-decoration:underline}
.tf-seg{display:inline-flex;flex-wrap:wrap;gap:4px;margin-top:10px}
.tf-seg button{height:28px;padding:0 10px;border-radius:8px;border:0;cursor:pointer;font-size:12px;font-weight:600;color:var(--text-dim);
  background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);transition:color .18s var(--e),box-shadow .18s var(--e)}
.tf-seg button:hover:not(:disabled){color:var(--text)}
.tf-seg button[aria-pressed="true"]{color:var(--text);box-shadow:inset 0 0 0 1.5px var(--accent)}
.tf-seg button:disabled{opacity:.55;cursor:default}
.tf-offer .tf-why{width:100%;margin-top:9px;height:34px;font-size:12.5px}
.tf-offer small{display:block;margin-top:7px;font-size:11.5px;color:var(--text-faint);line-height:1.45}
.tf-form{display:flex;flex-direction:column;gap:8px}
.tf-form textarea{width:100%;min-height:84px;resize:vertical}
.tf-form .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tf-form .row small{margin-right:auto;font-size:11.5px;color:var(--text-faint)}
.tf-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.tf-lbl{display:block;margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint)}
.tf-save{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:10px;border:0;cursor:pointer;font-size:13px;font-weight:650;
  color:var(--accent-contrast);background:var(--accent);transition:filter .2s var(--e),transform .16s var(--e)}
.tf-save:hover:not(:disabled){filter:brightness(1.07)}
.tf-save:active:not(:disabled){transform:scale(.97)}
.tf-save:disabled{opacity:.5;cursor:default}
.tf-item{padding:12px 0;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:6px}
.tf-item:first-child{border-top:0;padding-top:0}
.tf-item p{margin:0;font-size:13.5px;line-height:1.55;overflow-wrap:anywhere;white-space:pre-wrap}
.tf-item .pain{font-size:12.5px;color:var(--text-dim)}
.tf-item .meta{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:11.5px;color:var(--text-faint)}
.tf-link{background:none;border:0;padding:0;color:var(--text-dim);font:inherit;font-size:12px;cursor:pointer}
.tf-link:hover{color:var(--red)}
.tf-ev{border-top:1px solid var(--border);padding-top:14px;display:flex;flex-direction:column;gap:12px}
.tf-ev details{border-radius:12px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);padding:10px 13px}
.tf-ev summary{cursor:pointer;font-size:12.5px;font-weight:650}
.tf-ev details[open] summary{margin-bottom:9px}
.tf-ev .score{display:grid;grid-template-columns:150px 44px 1fr;gap:10px;align-items:baseline;font-size:12.5px;padding:4px 0}
.tf-ev .score b{font-size:14px}
.tf-warn{padding:9px 12px;border-radius:11px;font-size:12.5px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--yellow)}
.tf-err{padding:9px 12px;border-radius:11px;font-size:12.5px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--red)}
.tf-ghost{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:10px;border:0;cursor:pointer;font-size:13px;font-weight:650;color:var(--text);
  background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.tf-ghost:hover:not(:disabled){box-shadow:inset 0 0 0 1px var(--accent-line)}
.tf-ghost:disabled{opacity:.5;cursor:default}
.tb-top{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 16px}
.tb-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 16px}
.tb-bar .input{flex:1 1 220px;min-width:0;height:38px}
.tb-add{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 15px;border-radius:11px;border:0;cursor:pointer;white-space:nowrap;font-size:13px;font-weight:650;
  color:var(--accent-contrast);background:var(--accent);transition:filter .2s var(--e),transform .16s var(--e)}
.tb-add:hover:not(:disabled){filter:brightness(1.07)}
.tb-add:active:not(:disabled){transform:scale(.97)}
.tb-add:disabled{opacity:.5;cursor:default}
.tf.tf-ancho{max-width:1640px}
.tb-board .tb-list{max-height:72vh;overflow:auto;padding-right:2px}
.tb-ver{margin-left:6px;padding:0;border:0;background:none;cursor:pointer;font-size:11.5px;font-weight:650;color:var(--accent);white-space:nowrap}
.tb-ver:hover{text-decoration:underline}
.tb-board{display:grid;grid-template-columns:repeat(8,minmax(176px,1fr));gap:14px;align-items:start;overflow-x:auto;padding:2px 2px 14px;scrollbar-width:thin}
.tb-col{--c:var(--text-dim);display:flex;flex-direction:column;gap:10px;min-width:0;padding:12px;border-radius:18px;background:color-mix(in srgb,var(--c) 5%,var(--card));
  box-shadow:inset 0 0 0 1px var(--border)}
.tb-col>header{display:flex;align-items:center;gap:8px;min-width:0}
.tb-col>header i{width:8px;height:8px;border-radius:50%;background:var(--c);flex:none}
.tb-col>header h2{margin:0;font-size:12.5px;font-weight:700;letter-spacing:-.005em;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-col>header span{margin-left:auto;display:inline-grid;place-items:center;min-width:22px;height:20px;padding:0 6px;border-radius:999px;font-size:11px;color:var(--text);background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.tb-hint{margin:-4px 0 0;font-size:11.5px;line-height:1.4;color:var(--text-faint)}
.tb-list{display:flex;flex-direction:column;gap:9px;margin:0;padding:0;list-style:none}
.tb-empty{margin:0;padding:14px 8px;border-radius:12px;border:1px dashed var(--border);text-align:center;font-size:12px;color:var(--text-faint)}
.tb-card{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:14px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);min-width:0}
.tb-card .tf-ini{width:32px;height:32px;border-radius:9px;font-size:11.5px}
.tb-tx{display:flex;flex-direction:column;min-width:0}
.tb-tx b{font-size:13px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-tx span{font-size:11.5px;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-state{display:flex;flex-direction:column;gap:5px;font-size:12px;line-height:1.35;color:var(--text-dim)}
.tb-next{font-size:12px;line-height:1.4;color:var(--text)}
.tb-next small{display:block;margin-top:1px;font-size:11.5px;color:var(--text-dim)}
.tb-col.over{box-shadow:inset 0 0 0 2px var(--c);background:color-mix(in srgb,var(--c) 12%,var(--card))}
.tb-card[draggable="true"]{cursor:grab}
.tb-card[draggable="true"]:active{cursor:grabbing}
.tb-card.dragging{opacity:.4}
.tb-meta{font-size:11.5px;color:var(--text-dim)}
.tf-dev{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
.tf-dev b{font-size:26px;letter-spacing:-.03em;line-height:1}
.tf-dev span{font-size:12.5px;color:var(--text-dim)}
.tf-det{margin:0 0 24px;border-radius:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);padding:13px 16px}
.tf-det>summary{cursor:pointer;font-size:12.5px;font-weight:650;color:var(--text-dim)}
.tf-det[open]>summary{margin-bottom:12px;color:var(--text)}
.tf-det .tf-box{padding:0;border-radius:0;background:none;box-shadow:none}
.tf-of-body{overflow:auto;display:flex;flex-direction:column;gap:12px}
.tf-of-body p{margin:0;font-size:13.5px;line-height:1.55;white-space:pre-wrap}
.tf-of-body .tf-k{margin-bottom:3px}
.tf-borrador{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:12px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--accent-line)}
.tf-borrador p{margin:0;font-size:12.5px;line-height:1.5}
.tf-borrador .tf-link{align-self:flex-start}
.tb-open{display:flex;align-items:center;gap:10px;min-width:0;padding:0;border:0;background:none;text-align:left;cursor:pointer;color:var(--text);font:inherit}
.tb-open:hover .tb-tx b{text-decoration:underline;text-underline-offset:3px}
.tf-prox2{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:22px;align-items:start}
.tf-fecha{margin:0;font-size:13px;color:var(--text-dim)}
.tf-fecha b{color:var(--text)}
.tf-fecha .tf-link{margin-left:10px}
.tf-cal{padding:12px;border-radius:14px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.tf-cal-h{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;font-size:13px}
.tf-cal-h button{width:28px;height:28px;border-radius:8px;border:0;cursor:pointer;font-size:16px;line-height:1;color:var(--text-dim);background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.tf-cal-h button:hover{color:var(--text)}
.tf-cal-g{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center}
.tf-cal-g .sem{font-size:10px;font-weight:700;color:var(--text-faint);padding:3px 0}
.tf-cal-g button{height:30px;border:0;border-radius:8px;cursor:pointer;font:inherit;font-size:12px;color:var(--text);background:none}
.tf-cal-g button:hover:not(:disabled){background:var(--card)}
.tf-cal-g button.hoy{box-shadow:inset 0 0 0 1px var(--accent-line)}
.tf-cal-g button.sel{background:var(--accent);color:var(--accent-contrast);font-weight:700}
.tf-cal-g button.venc{background:var(--red);color:#fff}
.tf-cal-g button:disabled{opacity:.5;cursor:default}
.tb-stage{--c:var(--text-dim);display:inline-flex;align-items:center;gap:6px;width:fit-content;max-width:100%;height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:650;color:var(--text);
  background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--c);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-stage i{width:6px;height:6px;border-radius:50%;background:var(--c);flex:none}
.tb-suma{margin:-4px 0 0;font-size:12.5px;font-weight:650;color:var(--text)}
.tb-suma span{font-weight:500;color:var(--text-faint)}
.tb-resumen{display:grid;grid-template-columns:minmax(200px,1.2fr) repeat(3,minmax(150px,1fr));gap:10px;margin:0 0 16px;align-items:stretch}
.tb-mes{display:flex;flex-direction:column;gap:5px;justify-content:center;padding:10px 14px;border-radius:14px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.tb-mes label{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint)}
.tb-mes select{height:36px}
.tb-tile{--c:var(--accent);display:flex;flex-direction:column;gap:2px;padding:11px 14px;border-radius:14px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border);min-width:0}
.tb-tile.abierta{--c:var(--accent)}
.tb-tile.ganada{--c:var(--green)}
.tb-tile.perdida{--c:var(--red)}
.tb-tile span{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint)}
.tb-tile b{font-size:20px;letter-spacing:-.02em;line-height:1.15;color:var(--c)}
.tb-tile small{font-size:11.5px;color:var(--text-dim)}
.tf-rondas{display:inline-flex;gap:4px;padding:3px;border-radius:12px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border);margin-left:auto}
.tf-rondas button{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 14px;border:0;border-radius:9px;cursor:pointer;font-size:13px;font-weight:650;color:var(--text-dim);background:transparent;transition:color .2s var(--e),background .2s var(--e)}
.tf-rondas button small{font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--green)}
.tf-rondas button:hover{color:var(--text)}
.tf-rondas button[aria-selected="true"]{color:var(--text);background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.tf-ronda-nota{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:11px 14px;border-radius:12px;font-size:13px;line-height:1.5;background:var(--bg-elevated);box-shadow:inset 3px 0 0 var(--text-faint),inset 0 0 0 1px var(--border)}
.tf-ronda-nota.ok{box-shadow:inset 3px 0 0 var(--green),inset 0 0 0 1px var(--border)}
.tf-ronda-conf{display:inline-flex;gap:8px}
.tf-opf{display:flex;align-items:stretch;justify-content:space-between;gap:16px;flex-wrap:wrap}
.tf-opf-izq{display:grid;gap:12px;align-content:center;min-width:0}
.tf-opf-t{display:flex;align-items:center;gap:10px;margin:0;font-size:22px;font-weight:700;letter-spacing:-.01em}
.tf-opf-t i{width:10px;height:10px;border-radius:50%;background:var(--fc)}
.tf-opf-est{display:inline-flex;gap:6px;flex-wrap:wrap}
.tf-opf-est button{height:30px;padding:0 13px;border:0;border-radius:999px;cursor:pointer;font-size:12.5px;font-weight:650;color:var(--text-dim);background:var(--card);box-shadow:inset 0 0 0 1px var(--border);transition:color .2s var(--e),background .2s var(--e),transform .16s var(--e)}
.tf-opf-est button:hover:not(:disabled){color:var(--text)}
.tf-opf-est button:active:not(:disabled){transform:scale(.96)}
.tf-opf-est button:disabled{cursor:default;opacity:.6}
.tf-opf-est .e-abierta[aria-pressed="true"]{color:var(--text);background:color-mix(in srgb,var(--blue) 16%,var(--card));box-shadow:inset 0 0 0 1.5px var(--blue)}
.tf-opf-est .e-ganada[aria-pressed="true"]{color:var(--text);background:color-mix(in srgb,var(--green) 16%,var(--card));box-shadow:inset 0 0 0 1.5px var(--green)}
.tf-opf-est .e-perdida[aria-pressed="true"]{color:var(--text);background:color-mix(in srgb,var(--red) 14%,var(--card));box-shadow:inset 0 0 0 1.5px var(--red)}
.tf-opf-tot{display:grid;gap:4px;align-content:center;min-width:190px;padding:14px 18px;border-radius:16px;background:color-mix(in srgb,var(--accent) 12%,var(--card));box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 55%,var(--border))}
.tf-opf-tot label{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent)}
.tf-opf-tot input{width:100%;min-width:0;border:0;outline:0;background:transparent;padding:0;font:inherit;font-size:30px;font-weight:700;letter-spacing:-.02em;color:var(--text);font-variant-numeric:tabular-nums}
.tf-opf-tot input:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:6px}
.tf-opf-tot input::placeholder{color:var(--text-faint)}
.tf-op{display:grid;grid-template-columns:130px minmax(120px,1fr) minmax(140px,1fr);gap:10px;align-items:end}
.tf-op+.tf-op{margin-top:10px}
.tf-cobro{display:grid;gap:10px;margin-top:14px;padding:14px 16px;border-radius:14px;background:var(--bg-elevated);box-shadow:inset 0 0 0 1px var(--border)}
.tf-cobro-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.tf-cobro-top>b{font-size:13.5px}
.tf-pagos{display:inline-flex;align-items:center;gap:6px}
.tf-pagos>span{margin-right:4px;font-size:12.5px;color:var(--text-dim)}
.tf-pagos button{min-width:34px;height:32px;padding:0 10px;border:0;border-radius:9px;cursor:pointer;font-size:13px;font-weight:650;color:var(--text-dim);background:var(--card);box-shadow:inset 0 0 0 1px var(--border);transition:color .2s var(--e),background .2s var(--e),transform .16s var(--e)}
.tf-pagos button:hover:not(:disabled){color:var(--text)}
.tf-pagos button:active:not(:disabled){transform:scale(.96)}
.tf-pagos button[aria-pressed="true"]{color:var(--text);background:color-mix(in srgb,var(--accent) 16%,var(--card));box-shadow:inset 0 0 0 1.5px var(--accent)}
.tf-pagos button:disabled{cursor:default;opacity:.6}
.tf-pago{display:grid;grid-template-columns:96px minmax(150px,1fr) minmax(120px,.8fr) minmax(130px,1fr);gap:10px;align-items:end;padding:12px;border-radius:12px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.tf-pago-n{font-size:13px;font-weight:700;padding-bottom:10px}
.tf-pago-d{font-size:12.5px;color:var(--text-dim);padding-bottom:10px;text-transform:capitalize}
.tf-cobro-tot{margin:0;font-size:12.5px;color:var(--text-dim)}
.tf-cobro-tot b{color:var(--text)}
.tf-cobro-tot.warn{color:var(--yellow)}
.tf-op>b{font-size:13px;padding-bottom:9px}
.tb-quit{align-self:flex-start;padding:0;border:0;background:none;cursor:pointer;font-size:11.5px;color:var(--text-faint)}
.tb-quit:hover{color:var(--red)}
.tb-aviso{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:14px;padding:10px 14px;border-radius:12px;font-size:12.5px;
  background:var(--card);box-shadow:inset 0 0 0 1px var(--border),0 12px 30px -12px rgba(0,0,0,.5)}
.tb-aviso button{border:0;background:none;color:var(--accent);font:inherit;font-weight:650;cursor:pointer}
.tb-ov{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.5)}
.tb-dlg{width:min(520px,100%);max-height:min(620px,86vh);display:flex;flex-direction:column;gap:12px;padding:18px;border-radius:18px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border),0 30px 60px -20px rgba(0,0,0,.6)}
.tb-dlg h2{margin:0;font-size:17px;letter-spacing:-.02em}
.tb-dlg ul{margin:0;padding:0;list-style:none;overflow:auto;display:flex;flex-direction:column;gap:2px}
.tb-pick{display:flex;align-items:center;gap:11px;width:100%;padding:9px 10px;border:0;border-radius:11px;background:none;text-align:left;color:var(--text);cursor:pointer;font:inherit}
.tb-pick:hover{background:var(--bg-elevated)}
.tb-pick .tb-tx{flex:1}
.tb-pick em{font-style:normal;font-size:11.5px;color:var(--text-faint);white-space:nowrap}
.tb-center{display:flex;flex-direction:column;align-items:center;gap:10px;padding:46px 20px;border-radius:20px;border:1.5px dashed var(--border);text-align:center}
.tb-center b{font-size:16px}
.tb-center p{margin:0;max-width:46ch;font-size:13px;line-height:1.55;color:var(--text-dim)}
@media (max-width:900px){
  .tf-prox2{grid-template-columns:1fr}
  .tb-resumen{grid-template-columns:1fr 1fr}
  .tf-op{grid-template-columns:1fr 1fr}
  .tf-pago{grid-template-columns:1fr 1fr}
  .tf-pago-n,.tf-pago-d{grid-column:1/-1;padding-bottom:0}
  .tf-ev .score{grid-template-columns:110px 40px 1fr}
  .tf-row{grid-template-columns:1fr 28px;gap:8px}
  .tf-row .tf-cell{grid-column:1}
  .tf-row .tf-go{grid-column:2;grid-row:1}
  .tf-bar .tf-dl{width:100%;justify-content:center;height:44px}
}
`

const mesTxt = (m) => {
  if (!m) return 'sin mes'
  const [y, n] = m.split('-').map(Number)
  return new Date(y, n - 1, 1).toLocaleDateString('es-AR', { month: 'short', year: 'numeric' }).replace('.', '')
}
const mesLargo = (m) => {
  if (m === 'todos') return 'Todos los meses'
  if (m === 'sin') return 'Sin mes'
  const [y, n] = m.split('-').map(Number)
  const t = new Date(y, n - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

function descargar(nombre, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url; a.download = nombre
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const hoy = () => new Date().toISOString().slice(0, 10)
const hace = (d) => (d == null ? '' : d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} d`)

const DIAS_SEM = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const isoDe = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

function MiniCalendario({ valor, onElegir, deshabilitado }) {
  const inicial = valor ? new Date(`${valor}T12:00:00`) : new Date()
  const [mes, setMes] = useState(new Date(inicial.getFullYear(), inicial.getMonth(), 1))
  useEffect(() => { if (valor) { const d = new Date(`${valor}T12:00:00`); setMes(new Date(d.getFullYear(), d.getMonth(), 1)) } }, [valor])
  const y = mes.getFullYear(), m = mes.getMonth()
  const hueco = (new Date(y, m, 1).getDay() + 6) % 7
  const dias = new Date(y, m + 1, 0).getDate()
  const hoy = new Date(); const hoyIso = isoDe(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const titulo = mes.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  return (
    <div className="tf-cal" role="group" aria-label="Calendario del próximo paso">
      <div className="tf-cal-h">
        <button type="button" onClick={() => setMes(new Date(y, m - 1, 1))} aria-label="Mes anterior">‹</button>
        <b>{titulo.charAt(0).toUpperCase() + titulo.slice(1)}</b>
        <button type="button" onClick={() => setMes(new Date(y, m + 1, 1))} aria-label="Mes siguiente">›</button>
      </div>
      <div className="tf-cal-g">
        {DIAS_SEM.map((d, i) => <span key={`h${i}`} className="sem">{d}</span>)}
        {Array.from({ length: hueco }, (_, i) => <span key={`v${i}`} />)}
        {Array.from({ length: dias }, (_, i) => {
          const iso = isoDe(y, m, i + 1)
          const sel = iso === valor
          return (
            <button key={iso} type="button" disabled={deshabilitado} aria-pressed={sel} aria-label={iso}
              className={`${sel ? 'sel' : ''}${iso === hoyIso ? ' hoy' : ''}${sel && iso < hoyIso ? ' venc' : ''}`}
              onClick={() => onElegir(sel ? '' : iso)}>{i + 1}</button>
          )
        })}
      </div>
    </div>
  )
}

function ProximoPaso({ proximo, puede, store, projectId, myId, equipo }) {
  const [c, setC] = useState({ texto: proximo?.text || '', fecha: proximo?.fecha || '', responsable: proximo?.responsable || '' })
  useEffect(() => { setC({ texto: proximo?.text || '', fecha: proximo?.fecha || '', responsable: proximo?.responsable || '' }) }, [proximo?.id, proximo?.updatedAt])
  const hayCambios = c.texto !== (proximo?.text || '') || c.fecha !== (proximo?.fecha || '') || c.responsable !== (proximo?.responsable || '')
  const quienDe = (id) => (equipo.find((u) => u.id === id) || {}).name || ''
  const existe = (store?.items || []).some((e) => e.id === `proximo-${projectId}`)
  const guardar = (vacio = false) => {
    if (!puede) return
    const campos = vacio ? { texto: '', fecha: '', responsable: null } : c
    const quien = campos.responsable ? quienDe(campos.responsable) : ''
    if (existe) {
      store.patch(`proximo-${projectId}`, (x) => ({
        ...x, kind: 'nota', tipo: 'proximo', projectId, text: campos.texto, fecha: campos.fecha, responsable: campos.responsable || null,
        quien, updatedAt: new Date().toISOString(), by: myId || null,
      }))
    } else {
      store.create(nuevoProximo({ projectId, texto: campos.texto, fecha: campos.fecha, responsable: campos.responsable, quien, by: myId || null }))
    }
    if (vacio) setC({ texto: '', fecha: '', responsable: '' })
  }
  const vacio = !c.texto.trim() && !c.fecha
  const vencido = !!proximo?.fecha && proximo.fecha < new Date().toISOString().slice(0, 10)
  return (
    <div className="tf-box">
      <div className="tf-prox2">
        <div className="tf-form">
          <div><label className="tf-lbl" htmlFor={`px-t-${projectId}`}>Qué sigue</label>
            <input id={`px-t-${projectId}`} className="input" value={c.texto} disabled={!puede} maxLength={300} onChange={(e) => setC((x) => ({ ...x, texto: e.target.value }))} placeholder="Ej.: presentar la oferta" /></div>
          <div><label className="tf-lbl" htmlFor={`px-r-${projectId}`}>Responsable</label>
            <select id={`px-r-${projectId}`} className="input" value={c.responsable} disabled={!puede} onChange={(e) => setC((x) => ({ ...x, responsable: e.target.value }))}>
              <option value="">Sin asignar</option>
              {equipo.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select></div>
          <p className="tf-fecha">{c.fecha
            ? <>Para el <b>{fmtDay(`${c.fecha}T12:00:00`)}</b>{puede && <button type="button" className="tf-link" onClick={() => setC((x) => ({ ...x, fecha: '' }))}>Sacar la fecha</button>}</>
            : 'Elegí el día en el calendario.'}</p>
          <div className="row">
            <small style={vencido ? { color: 'var(--red)' } : undefined}>{vencido ? 'El próximo paso está vencido' : proximo ? `Guardado el ${fmtDay(proximo.updatedAt || proximo.at)}` : 'Todavía no hay próximo paso cargado'}</small>
            {puede && proximo && <button type="button" className="tf-link" onClick={() => guardar(true)}>Quitar</button>}
            {puede && <button type="button" className="tf-save" onClick={() => guardar(false)} disabled={vacio || !hayCambios}>Guardar</button>}
          </div>
        </div>
        <MiniCalendario valor={c.fecha} deshabilitado={!puede} onElegir={(iso) => setC((x) => ({ ...x, fecha: iso }))} />
      </div>
    </div>
  )
}

function MiOferta({ oferta, f, puede, store, projectId, myId, supabase, ronda = 'fase2' }) {
  const ini = () => ({ necesita: oferta?.necesita || '', vision: oferta?.vision || '', oferta: oferta?.oferta || '', beneficios: oferta?.beneficios || '' })
  const [c, setC] = useState(ini)
  const [copiado, setCopiado] = useState(false)
  const [pensando, setPensando] = useState(false)
  const [errorIA, setErrorIA] = useState('')
  const [borrador, setBorrador] = useState(null) // { llenados, sugerencias } mientras no se guarde
  useEffect(() => { setC(ini()) }, [oferta?.id, oferta?.updatedAt]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setC((x) => ({ ...x, [k]: e.target.value }))
  const hayCambios = JSON.stringify(c) !== JSON.stringify(ini())
  // La IA arma un borrador: sólo llena lo que está vacío y no guarda nada. La persona lo revisa y lo guarda.
  const crear = async () => {
    if (!puede || !supabase || pensando) return
    setPensando(true); setErrorIA('')
    const r = await llamarFase2(supabase, { accion: 'sugerir_oferta', proyecto: projectId, oferta: c })
    setPensando(false)
    const sg = r.data && r.data.sugerencia
    if (r.error || !sg) { setErrorIA(r.error || 'La IA no devolvió nada. Probá de nuevo.'); return }
    const { campos, llenados } = rellenarOferta(c, sg)
    setC(campos)
    setBorrador({ llenados, sugerencias: Array.isArray(sg.sugerencias) ? sg.sugerencias : [] })
  }
  const vacia = !Object.values(c).some((v) => v.trim())
  const guardar = () => {
    if (!puede || vacia) return
    const id = idOfertaRonda(projectId, ronda)
    if ((store.items || []).some((e) => e.id === id)) {
      store.patch(id, (x) => ({ ...x, kind: 'nota', tipo: 'oferta', projectId, ronda, text: '', ...c, updatedAt: new Date().toISOString(), by: myId || null }))
    } else store.create(nuevaOferta({ projectId, ronda, campos: c, by: myId || null }))
  }
  const precios = FASES.filter((x) => f.asignadas.includes(x.key) && f.oportunidades[x.key]).map((x) => ({ fase: x.label, monto: f.oportunidades[x.key].monto, mes: f.oportunidades[x.key].mes ? mesTxt(f.oportunidades[x.key].mes) : '' }))
  const copiar = async () => {
    try { await navigator.clipboard.writeText(ofertaComoTexto({ ...c }, { cliente: f.cliente || f.proyecto, precios })); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { /* sin portapapeles */ }
  }
  const campo = (k, titulo, ayuda, alto) => (
    <div>
      <label className="tf-lbl" htmlFor={`of-${projectId}-${k}`}>{titulo}</label>
      <textarea id={`of-${projectId}-${k}`} className="input" style={{ minHeight: alto }} value={c[k]} disabled={!puede} maxLength={k === 'oferta' ? 3000 : 2000} onChange={set(k)} placeholder={ayuda} />
    </div>
  )
  return (
    <div className="tf-box">
      <div className="tf-form">
        {campo('vision', 'Visión del cliente', 'Qué quiere lograr con una Fase 2: adónde quiere llegar.', 70)}
        {campo('necesita', 'Su problema', 'Qué necesita y cuál es su problema (o sus problemas), con tus palabras.', 70)}
        {campo('oferta', 'La oferta que pensé', 'Qué le voy a presentar y cómo le resuelve el problema.', 90)}
        {campo('beneficios', 'Beneficios de la oferta', 'Uno por línea, en base a su problema.', 70)}
        <div className="row">
          <small>{oferta ? `Guardada el ${fmtDay(oferta.updatedAt)}` : 'Todavía no escribiste la oferta'}</small>
          {puede && <button type="button" className="tf-ghost" onClick={crear} disabled={!supabase || pensando} aria-busy={pensando}
            title={!supabase ? 'Crear la oferta con IA anda con la app en línea' : 'La IA arma un borrador con lo que dijo el cliente en las llamadas'}>
            {pensando ? 'Pensando…' : 'Crear oferta con IA'}</button>}
          <button type="button" className="tf-ghost" onClick={copiar} disabled={vacia}>{copiado ? 'Copiada' : 'Copiar oferta'}</button>
          {puede && <button type="button" className="tf-save" onClick={guardar} disabled={vacia || !hayCambios}>Guardar oferta</button>}
        </div>
        {errorIA && <div className="tf-err" role="alert">{errorIA}</div>}
        {borrador && (
          <div className="tf-borrador" role="status">
            <p><b>Borrador de la IA.</b> {borrador.llenados.length ? 'Llenó lo que estaba vacío; lo que ya escribiste no se tocó.' : 'Ya tenías todo escrito, así que no cambió nada.'} Revisalo y editalo: todavía no se guardó.</p>
            {borrador.sugerencias.length > 0 && (
              <>
                <p className="tf-k">Ideas para mejorarla</p>
                <ul className="tf-ul chk">{borrador.sugerencias.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </>
            )}
            <button type="button" className="tf-link" onClick={() => setBorrador(null)}>Cerrar</button>
          </div>
        )}
      </div>
    </div>
  )
}

const isoDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** El mismo día del mes siguiente (si el mes es más corto, el último día). */
const mesSiguiente = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  const tope = new Date(y, m + 1, 0).getDate()
  return isoDia(new Date(y, m, Math.min(d, tope)))
}
const aFilas = (cuotas) => cuotas.map((c) => ({ monto: String(c.monto), fecha: c.fecha }))
const PAGOS = [1, 2, 3, 4, 5, 6]
const diaLindo = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '') : '')
const enUsd = (n) => `USD ${Math.round(n).toLocaleString('es-AR')}`

/** Precio de una fase y cuándo se cobra: 1 pago o varios, cada uno con su día y su monto. */
function OportunidadFila({ fase, o, puede, store, projectId, myId }) {
  const crudas = (o && o.cuotas) || []
  const guardadas = crudas.length > 1 || (crudas.length === 1 && crudas[0].fecha) ? crudas : null
  const clave = JSON.stringify(guardadas)
  const [monto, setMonto] = useState(o && o.monto ? String(o.monto) : '')
  const [mes, setMes] = useState(o ? o.mes : '')
  const [estado, setEstado] = useState(o ? o.estado : 'abierta')
  const [filas, setFilas] = useState(guardadas ? aFilas(guardadas) : [{ monto: '', fecha: '' }])
  const [objetivo, setObjetivo] = useState(null)
  useEffect(() => {
    setMonto(o && o.monto ? String(o.monto) : ''); setMes(o ? o.mes : ''); setEstado(o ? o.estado : 'abierta')
  }, [o && o.monto, o && o.mes, o && o.estado]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setFilas(guardadas ? aFilas(guardadas) : [{ monto: '', fecha: '' }]) }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  const guardar = (campos) => {
    if (!puede) return
    const n = { monto, mes, estado, cuotas: guardadas || [], ...campos }
    const val = { monto: Math.max(0, Math.round(Number(n.monto) || 0)), mes: n.mes || '', estado: n.estado, cuotas: n.cuotas }
    const id = `oportunidad-${projectId}-${fase.key}`
    if ((store.items || []).some((e) => e.id === id)) {
      store.patch(id, (x) => ({ ...x, kind: 'nota', tipo: 'oportunidad', projectId, offer: fase.key, text: '', ...val, updatedAt: new Date().toISOString(), by: myId || null }))
    } else store.create(nuevaOportunidad({ projectId, offer: fase.key, ...val, by: myId || null }))
  }
  const n = filas.length
  const suma = filas.reduce((t, r) => t + Math.max(0, Math.round(Number(r.monto) || 0)), 0)
  // Con un solo pago el precio es el del campo; con varios, la suma de las cuotas. Varios sólo se guardan con todos los montos puestos.
  const persistir = (rs, precio = monto) => {
    if (rs.length === 1) {
      const total = Math.max(0, Math.round(Number(precio) || 0))
      const fecha = rs[0].fecha
      guardar({ monto: total, mes: fecha ? fecha.slice(0, 7) : mes, cuotas: fecha && total > 0 ? [{ monto: total, fecha }] : [] })
      return
    }
    const c = normalizarCuotas(rs.map((r) => ({ monto: Number(r.monto), fecha: r.fecha })))
    if (c.cuotas.length === rs.length) guardar({ monto: c.monto, mes: c.mes, cuotas: c.cuotas })
  }
  const cambiarPagos = (k) => {
    if (!puede || k === n) return
    const total = n === 1 ? Math.max(0, Math.round(Number(monto) || 0)) : suma
    const hoy = isoDia(new Date())
    if (k === 1) {
      const rs = [{ monto: '', fecha: filas[0].fecha }]
      setFilas(rs); setObjetivo(null); setMonto(total ? String(total) : '')
      persistir(rs, total)
      return
    }
    const base = filas[0].fecha || (mes ? (mes === hoy.slice(0, 7) ? hoy : `${mes}-01`) : hoy)
    const parte = Math.floor(total / k)
    const resto = total - parte * k
    const rs = []
    let f = base
    for (let i = 0; i < k; i++) { rs.push({ monto: total ? String(parte + (i < resto ? 1 : 0)) : '', fecha: f }); f = mesSiguiente(f) }
    setFilas(rs); setObjetivo(total || null)
    persistir(rs)
  }
  const cambiarFila = (i, campos, guardarYa) => {
    const rs = filas.map((r, j) => (j === i ? { ...r, ...campos } : r))
    setFilas(rs)
    if (guardarYa) persistir(rs)
  }
  const id = `op-${projectId}-${fase.key}`
  const sinMonto = filas.findIndex((r) => !(Number(r.monto) > 0))
  const falta = objetivo != null ? objetivo - suma : 0
  return (
    <div>
      <div className="tf-opf" style={{ '--fc': `var(${fase.colorVar})` }}>
        <div className="tf-opf-izq">
          <h4 className="tf-opf-t"><i aria-hidden="true" />{fase.label}</h4>
          <div className="tf-opf-est" role="group" aria-label={`Cómo va ${fase.label}`}>
            {ESTADOS_OPORTUNIDAD.map((k) => (
              <button key={k} type="button" className={`e-${k}`} aria-pressed={estado === k} disabled={!puede}
                onClick={() => { if (estado !== k) { setEstado(k); guardar({ estado: k }) } }}>
                {k === 'abierta' ? 'Abierta' : k === 'ganada' ? 'Vendida' : 'No se cerró'}
              </button>
            ))}
          </div>
        </div>
        <div className="tf-opf-tot">
          <label htmlFor={`${id}-m`}>{n === 1 ? 'Precio' : 'Total'} (USD)</label>
          {n === 1
            ? <input id={`${id}-m`} type="number" min="0" step="100" value={monto} disabled={!puede} placeholder="0"
              onChange={(e) => setMonto(e.target.value)} onBlur={() => persistir(filas, monto)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
            : <input id={`${id}-m`} value={suma.toLocaleString('es-AR')} readOnly />}
        </div>
      </div>
      <div className="tf-cobro" role="group" aria-label={`Cuándo se cobra ${fase.label}`}>
        <div className="tf-cobro-top">
          <b>Cuándo se cobra</b>
          <div className="tf-pagos" role="group" aria-label="¿En cuántos pagos?">
            <span>¿En cuántos pagos?</span>
            {PAGOS.map((k) => <button key={k} type="button" aria-pressed={n === k} disabled={!puede} onClick={() => cambiarPagos(k)}>{k}</button>)}
          </div>
        </div>
        {filas.map((r, i) => (
          <div className="tf-pago" key={i}>
            <span className="tf-pago-n">{n === 1 ? 'Pago único' : `Cuota ${i + 1}`}</span>
            <div><label className="tf-lbl" htmlFor={`${id}-d${i}`}>Se cobra el</label>
              <input id={`${id}-d${i}`} type="date" className="input" value={r.fecha} disabled={!puede}
                onChange={(e) => cambiarFila(i, { fecha: e.target.value }, true)} /></div>
            <div><label className="tf-lbl" htmlFor={`${id}-c${i}`}>Monto (USD)</label>
              {n === 1
                ? <input id={`${id}-c${i}`} className="input" value={monto ? Number(monto).toLocaleString('es-AR') : ''} readOnly placeholder="Se toma del precio" />
                : <input id={`${id}-c${i}`} type="number" min="0" step="100" className="input" value={r.monto} disabled={!puede} placeholder="0"
                  onChange={(e) => cambiarFila(i, { monto: e.target.value })} onBlur={() => persistir(filas)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />}</div>
            <span className="tf-pago-d">{diaLindo(r.fecha) || (n === 1 && mes ? `Hoy cuenta en ${mesTxt(mes)}: elegí el día` : 'Elegí el día')}</span>
          </div>
        ))}
        {n > 1 && (sinMonto >= 0 || falta !== 0) && (
          <p className="tf-cobro-tot warn">
            {sinMonto >= 0 ? `Falta el monto de la cuota ${sinMonto + 1}` : falta > 0 ? `Faltan ${enUsd(falta)} para llegar a ${enUsd(objetivo)}` : `Sobran ${enUsd(-falta)} sobre ${enUsd(objetivo)}`}
          </p>
        )}
      </div>
    </div>
  )
}

function Ficha({ f: fila, f3, onCerrar, onReabrir, onBack, onOpenProject, onEstado, onContacto, onMotivo, onDestino }) {
  const { data, myId, plans, fase2Store, supabase } = useApp()
  const project = fila.project
  const me = (data.team || []).find((u) => u.id === myId)
  const puedeBase = !!fase2Store && !esSoloLectura() && (!me || puedeEditarFase2(me))
  // Rondas: con la Fase 2 cerrada hay dos pestañas. La Fase 2 queda guardada y de lectura; la Fase 3 empieza limpia.
  const cierre = fila.cierre || ''
  const [ronda, setRonda] = useState(cierre ? 'fase3' : 'fase2')
  useEffect(() => { setRonda(cierre ? 'fase3' : 'fase2') }, [cierre, project.id])
  const [confirmando, setConfirmando] = useState(false)
  useEffect(() => { setConfirmando(false) }, [project.id, cierre])
  const f = ronda === 'fase3' && f3 ? f3 : fila
  const lectura = ronda === 'fase2' && !!cierre
  const puede = puedeBase && !lectura
  const plan = project.planId ? (plans || []).find((p) => p.id === project.planId) || null : null
  const [filas, setFilas] = useState([])

  useEffect(() => {
    let vivo = true
    setFilas([])
    if (!supabase) return undefined
    Promise.resolve(supabase.from('fathom_calls').select('id,title,call_date,share_url,type,asesor').eq('project_id', project.id)
      .order('call_date', { ascending: false }).limit(10))
      .then(({ data: rows }) => { if (vivo && rows) setFilas(rows) })
      .catch(() => {})
    return () => { vivo = false }
  }, [supabase, project.id])

  const llamadas = useMemo(() => {
    const out = []
    const urls = new Set()
    const sumar = (x) => { if (x.url) { if (urls.has(x.url)) return; urls.add(x.url) } out.push(x) }
    for (const r of filas) sumar({ id: `fa-${r.id}`, titulo: r.title || 'Call de Fathom', at: r.call_date, url: r.share_url || '', tipo: r.type || '', fuente: 'Fathom' })
    for (const c of data.calls || []) {
      if (c.projectId !== project.id) continue
      sumar({ id: `m-${c.id}`, titulo: c.summary ? String(c.summary).slice(0, 80) : 'Llamada', at: c.date, url: c.fathomUrl || '', tipo: c.type || '', fuente: 'Anotada' })
    }
    for (const e of fase2Store?.items || []) {
      if (e.projectId !== project.id || e.kind !== 'call' || e.deletedAt) continue
      sumar({ id: `f2-${e.id}`, titulo: e.titulo || 'Call de Fase 2', at: e.at, url: e.link || '', tipo: '', fuente: 'Fase 2' })
    }
    return out
  }, [filas, data.calls, fase2Store?.items, project.id])

  const ficha = useMemo(
    () => fichaProyecto({ project, plan, entradas: fase2Store?.items || [], llamadas, pct: f.pct, ronda: f.ronda || 'fase2' }),
    [project, plan, fase2Store?.items, llamadas, f.pct, f.ronda],
  )
  const d = ficha.desarrollo
  const pr = d.proyeccion

  return (
    <div className="tf">
      <style>{CSS}{CSS_COMERCIAL}{CSS_SEMILLAS}</style>
      <button type="button" className="tf-back" onClick={onBack}><I2.chevR width={12} height={12} /> Volver</button>

      <header className="tf-fh">
        <ProyectoAvatar project={project} texto={f.cliente || f.proyecto} className="tf-ini" />
        <div>
          <h1>{f.cliente || f.proyecto}</h1>
          <p>{f.cliente ? `${f.proyecto} · ` : ''}{ficha.stageLabel} · {d.pct}% de avance{d.diasDesarrollo != null && d.diasDesarrollo >= 0 ? ` · ${d.diasDesarrollo} días de desarrollo` : ''}</p>
        </div>
        {cierre && f3 && (
          <div className="tf-rondas" role="tablist" aria-label="Ronda del proyecto">
            <button type="button" role="tab" aria-selected={ronda === 'fase2'} onClick={() => setRonda('fase2')}>Fase 2 <small>Ganada</small></button>
            <button type="button" role="tab" aria-selected={ronda === 'fase3'} onClick={() => setRonda('fase3')}>Fase 3</button>
          </div>
        )}
        <button type="button" className="tf-dl" onClick={() => onOpenProject(project.id)}>Abrir el proyecto <I2.arrowRight width={13} height={13} /></button>
      </header>

      <section className="tf-sec" aria-label="En qué está">
        <h3>En qué está</h3>
        {lectura && (
          <div className="tf-ronda-nota" role="status">
            <span><b>Fase 2 cerrada</b> el {fmtDay(cierre)}. Quedó guardada como estaba: acá sólo se mira.</span>
            {puedeBase && <button type="button" className="tf-link" onClick={() => onReabrir(fila)}>Reabrir la Fase 2</button>}
          </div>
        )}
        {cierre && ronda === 'fase3' && (
          <div className="tf-ronda-nota" role="status">
            <span><b>Fase 2 cerrada</b> el {fmtDay(cierre)}. Esta es la ficha de la Fase 3.</span>
            {puedeBase && <button type="button" className="tf-link" onClick={() => onReabrir(fila)}>Reabrir la Fase 2</button>}
          </div>
        )}
        {!cierre && ronda === 'fase2' && puedeBase && f.comercial === 'ganado' && (
          <div className="tf-ronda-nota ok" role="status">
            <span><b>Esta Fase 2 ya está ganada.</b> Cerrala para guardarla como está y empezar la Fase 3 con una ficha nueva.</span>
            {confirmando
              ? (
                <span className="tf-ronda-conf">
                  <button type="button" className="tf-save" onClick={() => { setConfirmando(false); onCerrar(fila) }}>Sí, cerrar</button>
                  <button type="button" className="tf-ghost" onClick={() => setConfirmando(false)}>Cancelar</button>
                </span>
              )
              : <button type="button" className="tf-save" onClick={() => setConfirmando(true)}>Cerrar Fase 2 y empezar Fase 3</button>}
          </div>
        )}
        <SeguimientoFicha f={f} puede={puede} onEstado={onEstado} onContacto={onContacto} onMotivo={onMotivo} />
        {!f.asignadas.length && <DestinoFicha f={f} puede={puede} onDestino={onDestino} />}
        <Reuniones items={fase2Store?.items || []} projectId={project.id} puede={puede} store={fase2Store} myId={myId} f={f} ideas={ficha.ideas} ronda={f.ronda || 'fase2'} />
      </section>
      <section className="tf-sec" aria-label="Mi oferta">
        <h3>Mi oferta</h3>
        <MiOferta key={f.ronda || 'fase2'} oferta={ficha.oferta} f={f} puede={puede} store={fase2Store} projectId={project.id} myId={myId} supabase={supabase} ronda={f.ronda || 'fase2'} />
      </section>
      <section className="tf-sec" aria-label="Oportunidad">
        <h3>Oportunidad</h3>
        <div className="tf-box">
          {f.asignadas.length === 0
            ? <p className="tf-sub" style={{ margin: 0 }}>Metelo en una fase desde el tablero para ponerle el precio de la propuesta.</p>
            : FASES.filter((x) => f.asignadas.includes(x.key)).map((x) => (
              <OportunidadFila key={x.key} fase={x} o={f.oportunidades[x.key]} puede={puede} store={fase2Store} projectId={project.id} myId={myId} />
            ))}
        </div>
      </section>
      <section className="tf-sec" aria-label="Grupo de WhatsApp">
        <h3>Grupo de WhatsApp</h3>
        <ChatGrupo supabase={supabase} grupo={f.grupoWa} />
      </section>
      <section className="tf-sec" aria-label="Últimas llamadas">
        <h3>Últimas llamadas</h3>
        <div className="tf-box">
          {ficha.llamadas.length === 0
            ? <p className="tf-sub" style={{ margin: 0 }}>No hay llamadas registradas de este proyecto.</p>
            : (
              <ul className="tf-calls">
                {ficha.llamadas.slice(0, 8).map((c) => (
                  <li key={c.id}>
                    <span>{c.titulo}<br /><small>{c.at ? fmtDay(c.at) : 'sin fecha'} · {c.fuente}{c.tipo ? ` · ${c.tipo}` : ''}</small></span>
                    {c.url && /^https:\/\//.test(c.url) && <a href={c.url} target="_blank" rel="noopener noreferrer">Abrir</a>}
                  </li>
                ))}
              </ul>
            )}
        </div>
      </section>
      <section className="tf-sec" aria-label="Call analizada">
        <h3>Call analizada</h3>
        <p className="tf-sub">Pegá el link de Fathom o el texto de la llamada: la IA la analiza.</p>
        <Fase2Section project={project} compact soloCalls ronda={f.ronda || 'fase2'} soloLectura={lectura} />
      </section>
      <section className="tf-sec" aria-label="Cómo va el desarrollo">
        <h3>Cómo va el desarrollo</h3>
        <div className="tf-box">
          <div className="tf-dev"><b>{d.pct}%</b>
            <span>
              {d.tienePlan
                ? `${d.tareas.hechas} de ${d.tareas.total} tareas hechas${d.tareas.bloqueadas ? ` · ${d.tareas.bloqueadas} bloqueadas` : ''}${d.proximaFecha ? ` · próxima fecha ${fmtDay(d.proximaFecha)}` : ''}`
                : 'Sin roadmap cargado'}
            </span>
          </div>
          <div className="tf-pbar" role="img" aria-label={`Avance ${d.pct}%`}><i style={{ width: `${Math.max(0, Math.min(100, d.pct))}%` }} /></div>
          {(pr.estado === 'terminado' || pr.estado === 'estimado') && (
            <p className="tf-sub" style={{ margin: 0 }}>{pr.estado === 'terminado' ? 'La Fase 1 está terminada.' : `A este ritmo termina aproximadamente el ${fmtDay(pr.fecha)}.`}</p>
          )}
          {(d.bloqueos.length > 0 || d.pendientesCliente.length > 0) && (
            <ul className="tf-ul">
              {d.bloqueos.slice(0, 3).map((x, i) => <li key={`b${i}`}><b>Bloqueada:</b> {x.text}</li>)}
              {d.pendientesCliente.slice(0, 3).map((x, i) => <li key={`c${i}`}><b>Espera del cliente:</b> {x.text}</li>)}
            </ul>
          )}
        </div>
      </section>

    </div>
  )
}

function Tarjeta({ f, desde, puede, onAbrir, onEstado, varios = false }) {
  return (
    <article className="tb-card" draggable={puede && desde !== 'perdidos'}
      title={f.ronda === 'fase3' && puede ? 'Arrastrala a otra columna para reabrir su Fase 2' : undefined}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({ id: f.id, desde, ronda: f.ronda || 'fase2' }))
        e.dataTransfer.effectAllowed = 'copyMove'
        e.currentTarget.classList.add('dragging')
      }}
      onDragEnd={(e) => e.currentTarget.classList.remove('dragging')}>
      <div className="cm-card-top">
        <button type="button" className="tb-open" style={{ flex: 1 }} onClick={() => onAbrir(f.id)} aria-label={`Ver la ficha de ${f.proyecto}`}>
          <ProyectoAvatar project={f.project} texto={f.cliente || f.proyecto} className="tf-ini" />
          {/* Si el cliente tiene más de un proyecto, el título es el proyecto: si no, parecen la misma tarjeta repetida. */}
          <span className="tb-tx">{varios && f.cliente ? <><b>{f.proyecto}</b><span>{f.cliente}</span></> : <><b>{f.cliente || f.proyecto}</b><span>{f.cliente ? f.proyecto : ''}</span></>}</span>
        </button>
        <Bandera f={f} />
      </div>
      <div className="cm-card-top">
        <EstadoChip f={f} puede={puede} onEstado={onEstado} />
        <span className="cm-stage">{f.stageLabel}{f.grupo === 'depende' ? ` ${Math.round(f.pct)}%` : ''}</span>
      </div>
      {desde === 'sinAsignar' ? <LineaDestino f={f} /> : <LineaContacto f={f} />}
      <LineaProximo f={f} />
    </article>
  )
}

const leerVista = () => { try { return localStorage.getItem('f2_vista') === 'repaso' ? 'repaso' : 'tablero' } catch { return 'tablero' } }

export default function TodosLosProyectos({ onOpenProject }) {
  const { data, myId, plans, fase2Store, supabase } = useApp()
  const me = (data.team || []).find((u) => u.id === myId)
  const puedeVer = !me || puedeVerFase2(me)
  const puede = !!fase2Store && !esSoloLectura() && (!me || puedeEditarFase2(me))

  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const [vista, setVista] = useState(leerVista)
  const [aviso, setAviso] = useState(null)
  const [sobre, setSobre] = useState(null)
  const [mes, setMes] = useState('todos')
  const [perdiendo, setPerdiendo] = useState(null)
  const [verPerdidos, setVerPerdidos] = useState(false)
  useEffect(() => {
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(null), 7000)
    return () => clearTimeout(t)
  }, [aviso])
  useEffect(() => { try { localStorage.setItem('f2_vista', vista) } catch { /* sin storage */ } }, [vista])

  const items = fase2Store?.items || []
  // El Deshacer corre con el render de cuando se hizo el cambio: lo que ya existe se mira en vivo, no en ese render.
  const itemsVivos = useRef(items)
  itemsVivos.current = items
  const grupos = useGruposWa(supabase, puedeVer)

  const { filas } = useMemo(() => {
    const planPorId = new Map((plans || []).map((p) => [p.id, p]))
    return tableroFase2({
      proyectos: data.projects || [],
      clientes: data.clients || [],
      entradas: items,
      grupos,
      progresoDe: (p) => projectProgress(p, p.planId ? planPorId.get(p.planId) || null : null),
    })
  }, [data.projects, data.clients, items, plans, grupos])

  // Los proyectos que cerraron su Fase 2 tienen una segunda fila, la de la Fase 3: va en su columna y en la ficha.
  const filasFase3 = useMemo(() => {
    const cerrados = filas.filter((f) => f.cierre)
    if (!cerrados.length) return []
    const pct = new Map(cerrados.map((f) => [f.id, f.pct]))
    return tableroFase2({ proyectos: cerrados.map((f) => f.project), clientes: data.clients || [], entradas: items, grupos, ronda: 'fase3', progresoDe: (p) => pct.get(p.id) || 0 }).filas
  }, [filas, data.clients, items, grupos])
  const filaFase3 = sel ? filasFase3.find((x) => x.id === sel) || null : null

  const visibles = useMemo(() => filtrarTablero(filas, { q }), [filas, q])
  const visibles3 = useMemo(() => filtrarTablero(filasFase3, { q }), [filasFase3, q])
  const columnas = useMemo(() => columnasConFase3(visibles, visibles3, { mes }), [visibles, visibles3, mes])
  const meses = useMemo(() => mesesDisponibles([...filas, ...filasFase3]), [filas, filasFase3])
  const totales = useMemo(() => totalesConFase3(visibles, visibles3, { mes }), [visibles, visibles3, mes])
  const clientesConVarios = useMemo(() => {
    const n = new Map()
    for (const f of filas) if (f.cliente) n.set(f.cliente, (n.get(f.cliente) || 0) + 1)
    return new Set([...n].filter(([, c]) => c > 1).map(([k]) => k))
  }, [filas])
  const paraRepasar = useMemo(() => repartoComercial(filas).paraRepasar, [filas])

  if (!puedeVer) {
    return <div className="tf"><style>{CSS}</style><div className="tf-empty">La Fase 2 la ve sólo el equipo autorizado.</div></div>
  }

  const elegida = sel ? filas.find((x) => x.id === sel) || null : null
  const cargando = !!fase2Store && fase2Store.ready === false && filas.length === 0

  /* ── Seguimiento comercial: una nota por proyecto, optimista y con Deshacer ── */
  const guardarSeg = (projectId, campos, ronda = 'fase2') => {
    const id = idSeguimiento(projectId, ronda)
    if (itemsVivos.current.some((x) => x.id === id)) {
      fase2Store.patch(id, (x) => ({ ...x, kind: 'nota', tipo: 'seguimiento', projectId, ronda, text: '', deletedAt: null, ...campos, updatedAt: new Date().toISOString(), by: myId || null }))
    } else fase2Store.create(nuevoSeguimiento({ projectId, ronda, ...campos, by: myId || null }))
  }
  // Cerrar la Fase 2 (y empezar la Fase 3) es anotar el día en el seguimiento de la Fase 2; reabrirla lo borra.
  const fijarCierre = (projectId, valor) => {
    const id = idSeguimiento(projectId)
    if (itemsVivos.current.some((x) => x.id === id)) {
      fase2Store.patch(id, (x) => ({ ...x, kind: 'nota', tipo: 'seguimiento', projectId, ronda: 'fase2', text: '', deletedAt: null, cerradaAt: valor, updatedAt: new Date().toISOString(), by: myId || null }))
    } else fase2Store.create(nuevoSeguimiento({ projectId, estado: 'ganado', cerradaAt: valor, by: myId || null }))
  }
  const cerrarFase = (f) => {
    if (!puede || f.cierre) return
    fijarCierre(f.id, new Date().toISOString())
    avisar(`${f.cliente || f.proyecto}: Fase 2 cerrada, empezó la Fase 3`, () => fijarCierre(f.id, ''))
  }
  const reabrirFase = (f) => {
    if (!puede || !f.cierre) return
    const antes = f.cierre
    fijarCierre(f.id, '')
    avisar(`${f.cliente || f.proyecto}: Fase 2 reabierta`, () => fijarCierre(f.id, antes))
  }
  const avisar = (texto, deshacer) => setAviso({ texto, deshacer: deshacer ? () => { deshacer(); setAviso(null) } : null })
  const nombre = (f) => f.cliente || f.proyecto

  const aplicarEstado = (f, estado, motivo = '', motivoTexto = '', mejora = '') => {
    if (!puede) return
    const s = f.seguimiento
    const antes = { estado: (s && s.estado) || '', motivo: (s && s.motivo) || '', motivoTexto: (s && s.motivoTexto) || '', mejora: (s && s.mejora) || '' }
    guardarSeg(f.id, { estado, motivo, motivoTexto, mejora }, f.ronda)
    avisar(`${nombre(f)}: ${comercialMeta(estado).label.toLowerCase()}`, () => guardarSeg(f.id, antes, f.ronda))
  }
  // Perder un cliente pide el motivo antes de guardar: es lo que después se repasa para entender en qué fallamos.
  const cambiarEstado = (f, estado) => {
    if (!puede) return
    if (estado === 'perdido') { setPerdiendo(f); return }
    aplicarEstado(f, estado)
  }
  const confirmarPerdido = (f, motivo, texto, mejora) => { setPerdiendo(null); aplicarEstado(f, 'perdido', motivo, texto, mejora) }
  const cambiarContacto = (f, { contactoAt, hablado, historial }) => {
    if (!puede) return
    const s = f.seguimiento
    const antes = { contactoAt: (s && s.contactoAt) || '', hablado: (s && s.hablado) || '', historial: (s && s.historial) || [] }
    guardarSeg(f.id, { contactoAt, hablado, historial }, f.ronda)
    avisar('Contacto guardado', () => guardarSeg(f.id, antes, f.ronda))
  }

  const cambiarDestino = (f, { destino, destinoMotivo }) => {
    if (!puede) return
    const s = f.seguimiento
    const antes = { destino: (s && s.destino) || '', destinoMotivo: (s && s.destinoMotivo) || '' }
    guardarSeg(f.id, { destino, destinoMotivo }, f.ronda)
    avisar(`${nombre(f)}: ${destino ? `posible ${(FASES.find((x) => x.key === destino) || {}).corta}` : 'destino sin definir'}`, () => guardarSeg(f.id, antes, f.ronda))
  }

  const alternar = (f, clave, entra) => {
    if (!puede) return
    // Lo guardado ahora (no la fila de cuando se armó el aviso): así "Deshacer" encuentra la marca recién creada.
    const ex = itemsVivos.current.find((x) => x.projectId === f.id && !x.deletedAt && x.kind === 'nota' && x.tipo === 'posible' && x.offer === clave) || f.posibles[clave]
    const valor = entra ? 'si' : 'auto'
    if (ex) fase2Store.patch(ex.id, (x) => ({ ...x, valor, updatedAt: new Date().toISOString(), by: myId || null }))
    else if (entra) fase2Store.create(nuevaPosible({ projectId: f.id, offer: clave, valor, by: myId || null }))
  }

  const titulo = (k) => (k === 'sinAsignar' ? 'Sin asignar' : (FASES.find((x) => x.key === k) || {}).label)
  const mover = (f, desde, hacia, copiar = false) => {
    const { quitar, poner } = moverDeFase(desde, hacia, { copiar })
    if (!quitar && !poner) return
    if (quitar) alternar(f, quitar, false)
    if (poner) alternar(f, poner, true)
    avisar(`${nombre(f)} pasó a ${titulo(hacia)}`, () => {
      if (poner) alternar(f, poner, false)
      if (quitar) alternar(f, quitar, true)
    })
  }

  const soltar = (e, hacia) => {
    if (!puede) return
    let dato = null
    try { dato = JSON.parse(e.dataTransfer.getData('text/plain')) } catch { /* no era una tarjeta */ }
    const f = dato && filas.find((x) => x.id === dato.id)
    if (!f) return
    if (dato.ronda === 'fase3') {
      // Una tarjeta de Fase 3 es un proyecto con la Fase 2 cerrada: sacarla de ahí es reabrir la Fase 2 y moverla.
      if (hacia === 'fase3' || !f.cierre) return
      const antes = f.cierre
      // Queda sólo en la columna donde se soltó (o en "Sin asignar").
      const sacar = f.asignadas.filter((k) => k !== hacia)
      const poner = FASES.some((x) => x.key === hacia) && !f.asignadas.includes(hacia) ? hacia : null
      fijarCierre(f.id, '')
      for (const k of sacar) alternar(f, k, false)
      if (poner) alternar(f, poner, true)
      avisar(`${nombre(f)}: Fase 2 reabierta, pasó a ${titulo(hacia)}`, () => {
        if (poner) alternar(f, poner, false)
        for (const k of sacar) alternar(f, k, true)
        fijarCierre(f.id, antes)
      })
      return
    }
    mover(f, dato.desde, hacia, e.altKey)
  }

  const columna = (clave, tit, color, hint, lista) => (
    <section key={clave} className={`tb-col${sobre === clave ? ' over' : ''}`} style={{ '--c': `var(${color})` }} aria-label={tit}
      onDragOver={(e) => { if (!puede || clave === 'perdidos') return; e.preventDefault(); e.dataTransfer.dropEffect = e.altKey ? 'copy' : 'move' }}
      onDragEnter={() => { if (puede && clave !== 'perdidos') setSobre(clave) }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setSobre(null) }}
      onDrop={(e) => { e.preventDefault(); setSobre(null); if (clave !== 'perdidos') soltar(e, clave) }}>
      <header><i aria-hidden="true" /><h2>{tit}</h2><span>{lista.length}</span></header>
      {clave === 'perdidos'
        ? <p className="tb-suma">{usd(totales.perdida)} <span>no se cerró</span><button type="button" className="tb-ver" onClick={() => setVerPerdidos(true)}>Ver por qué y qué mejorar</button></p>
        : clave !== 'sinAsignar' && totales.porFase[clave] && totales.porFase[clave].abierta > 0
        ? <p className="tb-suma">{usd(totales.porFase[clave].abierta)} <span>abierta</span></p>
        : hint && <p className="tb-hint">{hint}</p>}
      {lista.length === 0
        ? <p className="tb-empty">{clave === 'sinAsignar' ? 'Todos los proyectos ya tienen una fase' : clave === 'perdidos' ? 'No se perdió ningún proyecto' : mes !== 'todos' ? 'Nada en este mes' : 'Ningún proyecto en esta fase'}</p>
        : <ul className="tb-list">{lista.map((f) => <li key={`${f.id}-${f.ronda || 'fase2'}`}><Tarjeta f={f} varios={clientesConVarios.has(f.cliente)} desde={clave} puede={puede} onAbrir={setSel} onEstado={cambiarEstado} /></li>)}</ul>}
    </section>
  )

  const extras = (
    <>
      <TablaPerdidos abierta={verPerdidos && !perdiendo} filas={columnas.perdidos} puede={puede} onClose={() => setVerPerdidos(false)}
        onEditar={setPerdiendo} onAbrir={(id) => { setVerPerdidos(false); setSel(id) }} />
      <DialogoPerdido f={perdiendo} onClose={() => setPerdiendo(null)} onConfirmar={confirmarPerdido} />
      {aviso && <div className="tb-aviso" role="status"><span>{aviso.texto}</span>{aviso.deshacer && <button type="button" onClick={aviso.deshacer}>Deshacer</button>}</div>}
    </>
  )

  if (elegida) {
    return (
      <>
        <Ficha f={elegida} f3={filaFase3} onCerrar={cerrarFase} onReabrir={reabrirFase} onBack={() => setSel(null)} onOpenProject={onOpenProject} onEstado={cambiarEstado} onContacto={cambiarContacto} onMotivo={setPerdiendo} onDestino={cambiarDestino} />
        {extras}
      </>
    )
  }

  return (
    <div className={`tf${vista === 'tablero' ? ' tf-ancho' : ''}`}>
      <style>{CSS}{CSS_COMERCIAL}</style>
      <header className="tb-top">
        <div className="tf-hero" style={{ margin: 0 }}>
          <h1>Fase 2</h1>
          <p>{vista === 'repaso'
            ? 'Todos los clientes, ordenados por lo que más urge: qué fue lo último que se habló y cuál es el próximo paso de cada uno.'
            : 'Todos los proyectos de clientes. Arrastrá cada uno a la fase que le querés vender y tocalo para ver su ficha.'}</p>
        </div>
        <div className="cm-vista" role="group" aria-label="Cómo ver los proyectos">
          <button type="button" aria-pressed={vista === 'tablero'} onClick={() => setVista('tablero')}>Tablero</button>
          <button type="button" aria-pressed={vista === 'repaso'} onClick={() => setVista('repaso')}>
            Repaso del día{paraRepasar > 0 && <em title={`${paraRepasar} para repasar`}>{paraRepasar}</em>}
          </button>
        </div>
      </header>

      {vista === 'tablero' && filas.length > 0 && (
        <div className="tb-resumen">
          <div className="tb-mes">
            <label htmlFor="tb-mes">Mes de las propuestas</label>
            <select id="tb-mes" className="input" value={mes} onChange={(e) => setMes(e.target.value)}>
              <option value="todos">Todos los meses</option>
              {meses.map((m) => <option key={m} value={m}>{mesLargo(m)}</option>)}
              <option value="sin">Sin mes todavía</option>
            </select>
          </div>
          <div className="tb-tile abierta"><span>Oportunidad abierta</span><b>{usd(totales.abierta)}</b><small>{mes === 'todos' ? 'en todos los meses' : mesLargo(mes).toLowerCase()}</small></div>
          <div className="tb-tile ganada"><span>Cerrado</span><b>{usd(totales.ganada)}</b><small>{totales.propuestas} {totales.propuestas === 1 ? 'propuesta' : 'propuestas'} con precio</small></div>
          <div className="tb-tile perdida"><span>Perdido</span><b>{usd(totales.perdida)}</b><small>no se cerró</small></div>
        </div>
      )}

      {filas.length > 0 && (
        <div className="tb-bar">
          <label className="tf-sr" htmlFor="tb-q">Buscar proyecto o cliente</label>
          <input id="tb-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar proyecto o cliente" />
          <button type="button" className="tf-dl" disabled={!visibles.length} onClick={() => descargar(`fase2-${hoy()}.csv`, tableroACsv(visibles))}
            title="Descarga todos los proyectos con su estado">
            <I2.download width={14} height={14} /> Descargar
          </button>
        </div>
      )}

      {cargando && <div className="tf-empty">Cargando…</div>}
      {!cargando && filas.length === 0 && (
        <div className="tb-center">
          <b>Todavía no hay proyectos de clientes</b>
          <p>Cuando se cargue un proyecto en la app aparece acá solo.</p>
        </div>
      )}

      {filas.length > 0 && vista === 'repaso' && <RepasoDelDia filas={filas} q={q} puede={puede} onAbrir={setSel} onEstado={cambiarEstado} />}

      {filas.length > 0 && vista === 'tablero' && (
        <>
          <div className="tb-board">
            {columna('sinAsignar', 'Sin asignar', '--text-dim', 'Todavía sin fase: arrastralos a una columna', columnas.sinAsignar)}
            {FASES.map((x) => columna(x.key, x.label, x.colorVar, x.hint, columnas[x.key]))}
            {columna('perdidos', 'Perdidos', '--red', '', columnas.perdidos)}
          </div>
          <p className="tf-note">
            Arrastrá una tarjeta a otra columna para cambiarla de fase (con la tecla Alt queda también en la de origen). El punto de color marca a los
            que hay que repasar: sin contacto hace más de dos semanas.
          </p>
        </>
      )}

      {extras}
    </div>
  )
}
