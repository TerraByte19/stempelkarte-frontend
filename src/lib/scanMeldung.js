/**
 * Text im Scanner nach einem Stempel. Der Server schickt in message einen
 * deutschen Satz; angezeigt wird, wo es geht, ein eigener Text in der
 * Sprache des Geraets, gebaut aus den Feldern der Antwort. Unbekannte
 * Aktionen (oder ein aelteres Backend ohne die Felder) zeigen weiter die
 * Meldung des Servers.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann.
 */
export function scanMeldung(t, d) {
  if (!d) return ''
  if (d.action === 'stamped' && Number.isInteger(d.stamps)
      && Number.isInteger(d.rewardThreshold) && d.rewardThreshold > 0) {
    return t('scan_msg_stamped', { n: d.stamps, total: d.rewardThreshold })
  }
  if (d.action === 'visited') return t('scan_visited_title')
  return typeof d.message === 'string' ? d.message : ''
}

/**
 * Name der Praemie fuer "... eingeloest" und "noch 2 bis ...". rewardText
 * schickt der Server nur, wenn in diesem Scan eine verdient wurde; praemie
 * (neu) immer bei Stempelkarten.
 */
export function scanPraemie(d) {
  return d?.rewardText || d?.praemie || ''
}
