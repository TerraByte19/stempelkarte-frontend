/**
 * Lesbarkeit der Kartenfarben nach WCAG 2: Kontrast zwischen Hintergrund
 * und Schrift. Reine Logik, damit node --test sie prueft.
 *
 * Schwelle 3:1 = WCAG fuer grosse Schrift; die Felder im Wallet sind kurz
 * und eher gross. Darunter ist die Karte auf dem Handy schwer zu lesen.
 */

export const MIN_KONTRAST = 3

/** '#RRGGBB' oder '#RGB' -> [r, g, b], sonst null. */
function rgb(hex) {
  const s = String(hex || '').trim()
  let m = /^#?([0-9a-f]{6})$/i.exec(s)
  if (!m) {
    const k = /^#?([0-9a-f]{3})$/i.exec(s)
    if (!k) return null
    m = [null, k[1].split('').map(c => c + c).join('')]
  }
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Relative Helligkeit nach WCAG 2 (0 = schwarz, 1 = weiss), sonst null. */
export function helligkeit(hex) {
  const f = rgb(hex)
  if (!f) return null
  const kanal = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * kanal(f[0]) + 0.7152 * kanal(f[1]) + 0.0722 * kanal(f[2])
}

/** Kontrastverhaeltnis 1 bis 21; null, wenn eine Farbe kein Hex ist. */
export function kontrast(a, b) {
  const la = helligkeit(a)
  const lb = helligkeit(b)
  if (la == null || lb == null) return null
  const hell = Math.max(la, lb)
  const dunkel = Math.min(la, lb)
  return (hell + 0.05) / (dunkel + 0.05)
}

/** Schwarz oder Weiss, je nachdem was auf diesem Hintergrund besser lesbar ist. */
export function passendeSchrift(hintergrund) {
  const l = helligkeit(hintergrund)
  if (l == null) return '#FFFFFF'
  return kontrast(hintergrund, '#000000') >= kontrast(hintergrund, '#FFFFFF') ? '#000000' : '#FFFFFF'
}

/**
 * Welche Schriftfarben sind auf dem Hintergrund schwer lesbar?
 * Liefert die Schluessel ('colorForeground', 'colorLabel'); leer = alles gut
 * oder eine Farbe ist (noch) kein gueltiger Hex-Wert.
 */
export function schwerLesbar(design = {}) {
  const bg = design.colorBackground
  return ['colorForeground', 'colorLabel'].filter(k => {
    const v = kontrast(bg, design[k])
    return v != null && v < MIN_KONTRAST
  })
}

/** Das Design mit lesbarer Schrift fuer die betroffenen Felder. Aendert nichts sonst. */
export function mitPassenderSchrift(design = {}) {
  const felder = schwerLesbar(design)
  if (!felder.length) return design
  const farbe = passendeSchrift(design.colorBackground)
  const neu = { ...design }
  for (const k of felder) neu[k] = farbe
  return neu
}
