/**
 * Kennungen der geltenden Fassungen von AGB und AVV, deren Text diese
 * Website zeigt (AGB: src/legal/agb.de.js, AVV: src/pages/Landing/Avv.jsx).
 * Eigene kleine Datei: das Dashboard braucht nur die Kennungen, nicht den
 * ganzen AGB-Text im Haupt-Bundle.
 *
 * Muessen GENAU AGB_VERSION und AVV_VERSION im Backend entsprechen.
 * null = noch keine geltende Fassung (Entwurf). Solange eine null ist, zeigt
 * die Website weder die Haken der Selbst-Anmeldung noch den
 * Zustimmungs-Dialog, und /agb sagt "Entwurf" (lib/agb.js fassungenPassen).
 * Neue Fassung = neue Kennung hier UND im Backend, dann stimmen alle Laeden
 * neu zu.
 */

/** z. B. '2027-01-15'. null = Entwurf. */
export const AGB_FASSUNG = null

/** z. B. '2027-01-15'. null = Entwurf. */
export const AVV_FASSUNG = null
