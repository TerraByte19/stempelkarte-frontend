// Gemeinsame Styles von Anmelden.jsx und AnmeldungBestaetigen.jsx. Eigene
// Datei: eine Komponente, die auch Konstanten exportiert, bricht Fast Refresh.
export const s = {
  container: { minHeight: 'calc(100vh - env(safe-area-inset-top))', background: 'var(--sk-surface-2, #f5f5f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' },
  card: { background: 'white', borderRadius: '16px', padding: '36px 28px', width: '100%', maxWidth: '420px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)', textAlign: 'center' },
  logo: { display: 'flex', justifyContent: 'center', marginBottom: '14px' },
  title: { fontSize: '24px', fontWeight: '700', margin: '0 0 6px', color: 'var(--sk-ink, #1a1a1a)' },
  subtitle: { fontSize: '14px', color: 'var(--sk-muted, #777)', margin: '0 0 24px', lineHeight: 1.5 },
  text: { fontSize: '15px', color: '#333', lineHeight: 1.6, margin: '0 0 10px', overflowWrap: 'anywhere' },
  leise: { fontSize: '13px', color: 'var(--sk-muted, #777)', margin: '0 0 20px' },
  error: { background: '#fff0f0', color: '#b00', padding: '10px 14px', borderRadius: '8px', fontSize: '14px', marginBottom: '16px', textAlign: 'start', lineHeight: 1.5 },
  ok: { background: '#EEF7EE', color: '#255C2A', padding: '10px 14px', borderRadius: '8px', fontSize: '14px', marginBottom: '16px', textAlign: 'start' },
  field: { marginBottom: '16px', textAlign: 'start' },
  label: { display: 'block', fontSize: '13px', fontWeight: '500', color: '#444', marginBottom: '6px' },
  input: { width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1.5px solid #e0e0e0', fontSize: '16px', outline: 'none', boxSizing: 'border-box' },
  hinweis: { fontSize: '13px', color: 'var(--sk-muted, #777)', textAlign: 'start', margin: '0 0 12px', lineHeight: 1.5 },
  // Nicht mit left: -10000px verstecken: auf Arabisch (rechts nach links) laesst sich die Seite sonst 10000px zur Seite schieben.
  honig: { position: 'absolute', width: '1px', height: '1px', padding: 0, border: 0, margin: 0, opacity: 0, clipPath: 'inset(50%)', pointerEvents: 'none' },
  button: { width: '100%', padding: '13px', background: '#3C3489', color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' },
  btnZweit: { width: '100%', padding: '12px', background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' },
  link: { background: 'none', border: 'none', color: 'var(--sk-muted, #777)', fontSize: '13px', cursor: 'pointer', padding: '10px 8px', marginTop: '6px' },
  fuss: { fontSize: '14px', color: '#555', margin: '22px 0 6px' },
  fussLink: { color: '#3C3489', fontWeight: 600 },
  fussLeise: { fontSize: '12px', color: 'var(--sk-muted, #777)', margin: 0, lineHeight: 1.8 },
  fussLeiseLink: { color: 'var(--sk-muted, #777)' },
}
