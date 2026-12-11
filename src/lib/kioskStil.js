/** Gemeinsame Optik des Kundentablets (pages/Kiosk.jsx, components/KioskTafel.jsx). */
export const kioskStil = {
  seite: { minHeight: 'calc(100dvh - env(safe-area-inset-top))', boxSizing: 'border-box', background: '#1A1A2E', color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 16px 72px', position: 'relative' },
  kopf: { fontSize: 22, fontWeight: 700, opacity: .9, marginBottom: 16 },
  kamera: { width: '100%', maxWidth: 720, height: '55vh', borderRadius: 20, overflow: 'hidden', background: '#000' },
  prompt: { fontSize: 32, fontWeight: 800, textAlign: 'center', margin: '24px 0 0', lineHeight: 1.2 },
  box: { width: '100%', maxWidth: 720, minHeight: '55vh', boxSizing: 'border-box', borderRadius: 20, background: '#2A2A44', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12, textAlign: 'center' },
  symbol: { fontSize: 72, fontWeight: 800, lineHeight: 1 },
  titel: { fontSize: 34, fontWeight: 800, margin: 0 },
  text: { fontSize: 22, margin: 0, lineHeight: 1.35 },
  personal: { fontSize: 14, margin: '8px 0 0', lineHeight: 1.45, opacity: .75, maxWidth: 480 },
  btn: { marginTop: 16, background: '#3C3489', color: 'white', border: 0, borderRadius: 14, padding: '16px 28px', fontSize: 20, fontWeight: 700, cursor: 'pointer' },
  btnLeise: { marginTop: 12, background: 'transparent', color: 'inherit', border: '1px solid currentColor', borderRadius: 12, padding: '10px 18px', fontSize: 16, cursor: 'pointer', opacity: .7 },
}
