/**
 * Text der Rueckfrage vor "Karte zuruecksetzen" (Scanner): was passiert,
 * mit Namen und Stand, wenn der Server sie geliefert hat. Ein aelteres
 * Backend liefert keinen scanState - dann der Satz ohne Namen.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann.
 */
export function resetText(t, scanState) {
  const name = typeof scanState?.customerName === 'string' ? scanState.customerName.trim() : ''
  const haupt = name ? t('scan_reset_text_name', { name }) : t('scan_reset_text')
  const n = scanState?.stamps
  const total = scanState?.rewardThreshold
  if (!Number.isInteger(n) || !Number.isInteger(total)) return haupt
  return `${t('scan_reset_stand', { n: Math.min(n, total), total })} ${haupt}`
}
