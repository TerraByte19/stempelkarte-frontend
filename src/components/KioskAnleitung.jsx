import { useLang } from '../LangContext'

/**
 * Einrichten und Beenden des Kundentablets, dort wo man den Zugang anlegt
 * (Inhaber: TeamSection, Unterkonto: FilialeGeraete). Der Knopf zum Beenden
 * ist auf dem Tablet absichtlich unauffaellig - hier steht, wo er ist.
 */
export default function KioskAnleitung() {
  const { t } = useLang()
  return (
      <details style={{ margin: '0 0 12px', fontSize: 14, color: '#333', lineHeight: 1.5 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#3C3489' }}>{t('kiosk_anl_title')}</summary>
        <ol style={{ margin: '8px 0 0', paddingInlineStart: 20 }}>
          {['link', 'erlauben', 'beenden', 'wach', 'fest'].map(k => <li key={k} style={{ marginBottom: 6 }}>{t(`kiosk_anl_${k}`)}</li>)}
        </ol>
      </details>
  )
}
