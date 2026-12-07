import { translations } from '../i18n.js'

/**
 * Druckvorlagen (Aufkleber, Aufsteller): reine Logik ohne React, damit
 * node --test sie pruefen kann. Die Seite selbst liegt in pages/Drucken.jsx.
 *
 * Alle Masse in Millimetern. Gedruckt wird immer auf A4 - das hat jeder
 * Drucker im Laden. A5- und A6-Aufsteller liegen deshalb zu zweit bzw. zu
 * viert auf einem A4-Blatt und werden ausgeschnitten.
 */

export const SPRACHEN = ['de', 'en', 'tr', 'ar']

/**
 * Formate. blatt = Ausrichtung des A4-Blatts (fuer @page).
 * qr = Kantenlaenge des QR-Codes in mm; nie unter 30 mm, sonst scannt
 * nicht jedes Handy sicher.
 */
export const FORMATE = {
  aufkleber8: { blatt: 'portrait', groesse: 80, spalten: 2, zeilen: 3, abstand: 12 },
  aufkleber12: { blatt: 'portrait', groesse: 120, spalten: 1, zeilen: 2, abstand: 16 },
  a5: { blatt: 'landscape', breite: 148.5, hoehe: 210, spalten: 2, zeilen: 1 },
  a6: { blatt: 'portrait', breite: 105, hoehe: 148.5, spalten: 2, zeilen: 2 },
  zelt: { blatt: 'portrait', breite: 210, hoehe: 148.5 },
}

/** Mindestgroesse des gedruckten QR-Codes in mm. */
export const QR_MIN_MM = 30

/**
 * Kantenlaenge des QR-Codes je Format. Rund kleiner als eckig: der Code
 * muss samt Kopf und Satz in den Kreis passen.
 */
export function qrGroesse(format, rund = false) {
  const f = FORMATE[format]
  if (!f) return QR_MIN_MM
  let mm
  if (f.groesse) mm = f.groesse * (rund ? 0.46 : 0.52)
  else if (format === 'zelt') mm = 88
  else mm = f.breite * 0.56
  return Math.max(QR_MIN_MM, Math.round(mm * 10) / 10)
}

/** @page-Regel fuer das gewaehlte Format. Rand 0: der Bogen bringt seine eigenen Raender mit. */
export function seitenRegel(format) {
  const blatt = FORMATE[format]?.blatt === 'landscape' ? 'landscape' : 'portrait'
  return `@page { size: A4 ${blatt}; margin: 0; }`
}

/**
 * Faktor fuer die Schriftgroesse des Ladennamens. Lange Namen ("Friseursalon
 * Bella Capelli am Marktplatz") werden kleiner, statt aus dem Aufkleber zu
 * laufen. Gezaehlt werden Zeichen, nicht Bytes (Arabisch, Umlaute).
 */
export function namenFaktor(name) {
  const n = Array.from(String(name ?? '').trim()).length
  if (n <= 14) return 1
  if (n <= 22) return 0.82
  if (n <= 32) return 0.68
  return 0.56
}

/**
 * Geschaetzte Zeilenzahl eines Texts, hoechstens max (so viele zeigt die
 * Vorlage, Rest wird mit "…" abgeschnitten). 0,6 em je Zeichen ist fuer die
 * fette Display-Schrift eher zu breit gerechnet: lieber eine Zeile zu viel
 * einplanen als unten aus dem Blatt laufen.
 */
export function zeilen(text, schriftMm, breiteMm, max = 2) {
  const n = Array.from(String(text ?? '').trim()).length
  if (!n) return 0
  return Math.min(max, Math.max(1, Math.ceil((n * 0.6 * schriftMm) / breiteMm)))
}

/**
 * QR-Groesse fuer den A5-/A6-Aufsteller. Ladenname (2 Zeilen), Belohnung
 * (2 Zeilen) und Wallet-Satz koennen zusammen mehr Hoehe brauchen, als der
 * Aufsteller hat (.druck-bogen schneidet ab). Dann gibt der QR-Code nach,
 * aber nie unter QR_MIN_MM. Masse wie in Aufsteller() in Drucken.jsx.
 */
export function aufstellerQr(format, { name, logo, texte } = {}) {
  const f = FORMATE[format]
  const voll = qrGroesse(format)
  if (!f?.breite || !f?.hoehe) return voll
  const b = f.breite
  const pad = b * 0.08
  const innen = b - 2 * pad
  const t = texte || {}
  let rest = f.hoehe - 2 * pad
  // Kopf: Logo, Name
  if (logo) rest -= b * 0.14
  if (name) {
    const fs = b * 0.07 * namenFaktor(name)
    rest -= zeilen(name, fs, innen) * fs * 1.15
    if (logo) rest -= b * 0.025
  }
  // Mitte: Titel, Satz, QR, Belohnung
  rest -= zeilen(t.titel, b * 0.095, innen) * b * 0.095 * 1.05
  rest -= b * 0.01 + zeilen(t.cta, b * 0.05, innen) * b * 0.05 * 1.15
  rest -= b * 0.03
  if (t.belohnung) {
    const fs = b * 0.045
    rest -= b * 0.03 + zeilen(t.belohnung, fs, innen - 2 * b * 0.04) * fs * 1.25 + 2 * b * 0.015
  }
  // Fuss: Wallet-Satz
  rest -= zeilen(t.wallet, b * 0.032, innen) * b * 0.032 * 1.15
  // Luft fuer Schrift-Metriken (Arabisch, Ersatzschrift)
  rest -= b * 0.04
  // Der weisse Rahmen um den QR ist 2 % je Seite.
  const q = Math.floor((rest / 1.04) * 10) / 10
  return Math.max(QR_MIN_MM, Math.min(voll, q))
}

/** Text in einer bestimmten Sprache, unabhaengig von der Sprache des Panels. */
export function textIn(lang, key, vars) {
  let str = translations[lang]?.[key] ?? translations.de[key] ?? key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v))
  }
  return str
}

/**
 * Sprache fuer den Druck: die des Ladens, wenn der Server sie liefert
 * (/api/shop/me hat das Feld derzeit nicht), sonst die des Panels.
 */
export function startSprache(ladenSprache, panelSprache) {
  if (SPRACHEN.includes(ladenSprache)) return ladenSprache
  if (SPRACHEN.includes(panelSprache)) return panelSprache
  return 'de'
}

const CTA_JE_TYP = {
  STAMP: 'druck_p_cta_stamp',
  POINTS: 'druck_p_cta_points',
  MEMBER: 'druck_p_cta_member',
  PACKAGE: 'druck_p_cta_package',
}

/**
 * Alle Texte auf dem Druck in der gewaehlten Sprache. Den Hinweis auf die
 * Belohnung gibt es nur bei der Stempelkarte, und nur wenn Ziel und Text
 * gesetzt sind - sonst stuende "Nach 0 Stempeln:" auf dem Aufsteller.
 */
export function druckTexte(lang, karte) {
  const typ = CTA_JE_TYP[karte?.type] ? karte.type : 'STAMP'
  const n = Number(karte?.rewardThreshold)
  const reward = typeof karte?.rewardText === 'string' ? karte.rewardText.trim() : ''
  const belohnung = typ === 'STAMP' && Number.isInteger(n) && n > 0 && reward
    ? textIn(lang, 'druck_p_belohnung', { n, reward })
    : null
  return {
    titel: textIn(lang, 'druck_p_titel'),
    cta: textIn(lang, CTA_JE_TYP[typ]),
    belohnung,
    wallet: textIn(lang, 'druck_p_wallet'),
    dir: lang === 'ar' ? 'rtl' : 'ltr',
  }
}

const HEX = /^#[0-9a-fA-F]{6}$/

/**
 * Farben fuer den Druck. "sparen" = weisser Hintergrund, Kartenfarbe nur
 * fuer Schrift und Rahmen (Tintenstrahler, Schwarzweiss-Laser).
 */
export function druckFarben(karte, laden, sparen) {
  const bg = [karte?.colorBackground, laden?.colorBackground].find(c => HEX.test(c ?? '')) || '#3C3489'
  const fg = [karte?.colorForeground, laden?.colorForeground].find(c => HEX.test(c ?? '')) || '#FFFFFF'
  if (sparen) return { hintergrund: '#FFFFFF', schrift: '#1A1A1A', akzent: dunkelGenug(bg) ? bg : '#1A1A1A' }
  return { hintergrund: bg, schrift: fg, akzent: fg }
}

/**
 * Taugt die Kartenfarbe als Schrift auf Weiss? Helles Gelb auf weissem
 * Papier liest niemand. Grenze: relative Helligkeit nach WCAG.
 */
export function dunkelGenug(hex) {
  if (!HEX.test(hex ?? '')) return false
  const kanal = i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const l = 0.2126 * kanal(1) + 0.7152 * kanal(3) + 0.0722 * kanal(5)
  // Kontrast zu Weiss mindestens 4,5:1
  return (1.05 / (l + 0.05)) >= 4.5
}
