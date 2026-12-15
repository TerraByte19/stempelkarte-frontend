/**
 * Aussehen der Guthaben-Ansichten im Scanner und auf der Seite Guthaben. Wie
 * die Masken in Scanner.jsx. Zustaende setzen immer border ganz: mit
 * borderColor allein laesst React beim Zurueckschalten einen schwarzen Rand stehen.
 */
export const g = {
  box: { background: 'white', borderRadius: 20, padding: '24px 20px', textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '2px solid #e0e0e0', marginBottom: 20 },
  titel: { fontSize: 22, fontWeight: 700, color: '#1a1a1a', margin: '0 0 6px', overflowWrap: 'anywhere' },
  unter: { fontSize: 14, color: '#555', margin: '0 0 16px', lineHeight: 1.5, overflowWrap: 'anywhere' },
  klein: { fontSize: 13, color: '#666', margin: '0 0 12px', lineHeight: 1.5 },
  stand: { background: '#f8f8ff', borderRadius: 14, padding: 16, marginBottom: 16 },
  standLabel: { fontSize: 13, fontWeight: 600, color: '#666' },
  standWert: { fontSize: 40, fontWeight: 900, color: '#3C3489', lineHeight: 1.15, margin: '4px 0', fontVariantNumeric: 'tabular-nums' },
  wahl: { display: 'flex', gap: 8, marginBottom: 16 },
  wahlKnopf: { flex: 1, minHeight: 48, padding: '10px 12px', borderRadius: 12, border: '1.5px solid #ddd', background: 'white', color: '#3C3489', fontSize: 16, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' },
  wahlAn: { background: '#f0eeff', border: '1.5px solid #3C3489' },
  feldLabel: { display: 'block', fontSize: 14, fontWeight: 600, color: '#444', marginBottom: 6, textAlign: 'start' },
  // Ab 16px zoomt iPhone-Safari beim Fokus nicht in die Seite.
  feld: { width: '100%', padding: 16, fontSize: 24, fontWeight: 700, textAlign: 'center', border: '1.5px solid #ccc', borderRadius: 12, marginBottom: 8, boxSizing: 'border-box', fontFamily: 'inherit', fontVariantNumeric: 'tabular-nums' },
  schnell: { display: 'flex', gap: 8, marginBottom: 10 },
  schnellKnopf: { flex: 1, minHeight: 52, borderRadius: 12, border: '1.5px solid #ddd', background: '#f7f7fb', color: '#1a1a1a', fontSize: 18, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' },
  schnellAn: { background: '#3C3489', border: '1.5px solid #3C3489', color: 'white' },
  warnung: { fontSize: 14, fontWeight: 600, color: '#8a4b00', background: '#FFF4E5', borderRadius: 10, padding: 10, marginBottom: 10 },
  vorschau: { fontSize: 14, fontWeight: 600, color: '#2C5F2E', background: '#F0FFF4', borderRadius: 10, padding: 10, marginBottom: 12 },
  fehler: { fontSize: 14, fontWeight: 600, color: '#b3261e', background: '#fff0f0', border: '1.5px solid #f5c6cb', borderRadius: 10, padding: 10, marginBottom: 12, overflowWrap: 'anywhere' },
  haupt: { width: '100%', minHeight: 52, padding: 14, background: '#3C3489', color: 'white', border: 'none', borderRadius: 12, fontSize: 17, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', marginBottom: 10 },
  neben: { width: '100%', minHeight: 46, padding: 12, background: 'transparent', color: '#3C3489', border: '1.5px solid #ddd', borderRadius: 12, fontSize: 15, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', marginBottom: 10 },
  still: { width: '100%', minHeight: 44, padding: 12, background: 'transparent', color: '#666', border: 'none', borderRadius: 12, fontSize: 15, fontFamily: 'inherit', cursor: 'pointer' },
  abschnitt: { borderTop: '1px solid #eee', paddingTop: 14, marginTop: 4 },
  unklar: { background: '#FFF8EC', border: '2px solid #B35309', borderRadius: 14, padding: 16, marginBottom: 14, textAlign: 'center' },
  unklarTitel: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 17, fontWeight: 700, color: '#8a4b00', marginBottom: 8 },
  unklarText: { fontSize: 15, color: '#1a1a1a', lineHeight: 1.5, margin: '0 0 8px' },
  verlauf: { background: 'white', borderRadius: 10, padding: '10px 12px', marginBottom: 12, textAlign: 'start' },
  verlaufTitel: { fontSize: 13, fontWeight: 600, color: '#666', marginBottom: 4 },
  verlaufZeile: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: '1px solid #f0f0f0', fontSize: 14, color: '#1a1a1a', lineHeight: 1.4, overflowWrap: 'anywhere' },
  kasse: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 15, fontWeight: 600, color: '#3C3489', background: '#f0eeff', borderRadius: 10, padding: 12, marginBottom: 14, textAlign: 'start' },
  erfolgIcon: { display: 'flex', justifyContent: 'center', color: '#2C5F2E', marginBottom: 8 },
  qrRahmen: { background: 'white', width: '100%', maxWidth: 320, margin: '0 auto 14px', padding: 8, boxSizing: 'border-box', borderRadius: 12, border: '1px solid #eee' },
}
