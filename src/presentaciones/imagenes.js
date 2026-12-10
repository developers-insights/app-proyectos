import { useEffect, useState } from 'react'
import { useApp } from '../ui.jsx'
import { LOGO_BUCKET, FIRMA_DIAS } from '../lib/logos.js'
import { urlFirmada, escucharFirma, pedirFirma, primarFirma } from '../lib/logoImagen.js'

/*
 * Imágenes de los cuadros de una presentación. Van al mismo bucket privado que los logos (project-logos,
 * hasta 1 MB, webp) en la carpeta del proyecto, y se leen con las mismas URLs firmadas. Un https se usa tal
 * cual; sin base (modo demo) queda como data: chica.
 */

const LADO = 1400
const TIPOS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

const cargar = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la imagen.')); i.src = src })
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

/** true si es una WebP con animación (trae el bloque ANIM en la cabecera). */
export async function esWebpAnimada(file) {
  if (!file || file.type !== 'image/webp') return false
  const b = new Uint8Array(await file.slice(0, 64).arrayBuffer())
  const t = String.fromCharCode(...b)
  return t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP' && t.slice(12, 16) === 'VP8X' && (b[20] & 0x02) !== 0
}

/** La achica a 1400 px de lado como mucho y la pasa a webp de menos de 1 MB (las WebP animadas pasan tal cual). */
export async function procesarImagen(file) {
  if (!file || !TIPOS.includes(file.type)) throw new Error('Tiene que ser PNG, JPG, WebP o GIF.')
  if (file.size > 15 * 1024 * 1024) throw new Error('La imagen pesa más de 15 MB.')
  if (await esWebpAnimada(file)) {
    // Una WebP animada (ej. una persona remando) se sube tal cual: pasarla por el canvas la dejaría quieta.
    if (file.size > 950 * 1024) throw new Error('La animación pesa más de 950 KB. Achicala o acortala.')
    const buf = await file.arrayBuffer()
    const dataUrl = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file) })
    return { blob: new Blob([buf], { type: 'image/webp' }), hash: hex(await crypto.subtle.digest('SHA-256', buf)), dataUrl }
  }
  const src = URL.createObjectURL(file)
  try {
    const img = await cargar(src)
    const k = Math.min(1, LADO / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round((img.naturalWidth || 800) * k))
    c.height = Math.max(1, Math.round((img.naturalHeight || 600) * k))
    const x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(img, 0, 0, c.width, c.height)
    let blob = null
    for (const q of [0.86, 0.74, 0.6, 0.45]) {
      blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', q))
      if (blob && blob.size < 950 * 1024) break
    }
    if (!blob || blob.type !== 'image/webp') throw new Error('Este navegador no pudo preparar la imagen.')
    return { blob, hash: hex(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), dataUrl: c.toDataURL('image/webp', 0.6) }
  } finally {
    URL.revokeObjectURL(src)
  }
}

/** Sube la imagen y devuelve lo que se guarda en el cuadro (la ruta del bucket, o la data: sin base). */
export async function subirImagen(supabase, projectId, { blob, hash, dataUrl }) {
  if (!supabase) return dataUrl
  const ruta = `${projectId}/pres-${String(hash).slice(0, 20)}.webp`
  const { error } = await supabase.storage.from(LOGO_BUCKET).upload(ruta, blob, { contentType: 'image/webp', cacheControl: '31536000', upsert: false })
  if (error && !/exist|duplicate/i.test(error.message || '') && String(error.statusCode) !== '409') throw new Error('No se pudo subir la imagen. Probá de nuevo.')
  const { data } = await supabase.storage.from(LOGO_BUCKET).createSignedUrl(ruta, FIRMA_DIAS * 86400)
  if (data?.signedUrl) primarFirma(ruta, data.signedUrl)
  return ruta
}

/** La URL para mostrar una imagen guardada (ruta del bucket, https o data:). */
export function useImagen(v) {
  const { supabase } = useApp() || {}
  const [, tic] = useState(0)
  const esRuta = !!v && !/^(https:|data:)/.test(v)
  useEffect(() => {
    if (!esRuta) return undefined
    const off = escucharFirma(v, () => tic((n) => n + 1))
    pedirFirma(supabase, v)
    return off
  }, [v, esRuta, supabase])
  if (!v) return null
  return esRuta ? urlFirmada(v) : v
}
