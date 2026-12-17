/**
 * Text der AGB fuer die Seite /agb. Nur Deutsch: die AGB gelten in
 * deutscher Fassung.
 *
 * Grundlage: Entwurf im Vault (Projects/Stampit/AGB-Entwurf.md, Stand
 * 04.12.2026), OHNE interne Notizen, Entscheidungsvermerke und offene
 * Fragen. Am 15.12.2026 nach der Rechtspruefung (Projects/Stampit/
 * Rechtspruefung.md, Aenderungsliste) ueberarbeitet, soweit der Code heute
 * dazu passt; der Vault-Entwurf hat diese Aenderungen nicht. Noch NICHT vom
 * Anwalt geprueft. Kommt die gepruefte Fassung, hier
 * den Text ersetzen, AGB_FASSUNG in src/legal/fassungen.js auf eine Kennung setzen (z. B.
 * '2027-01-15') und im Backend AGB_VERSION auf GENAU denselben Wert (dann
 * muessen alle Laeden neu zustimmen). Weichen beide ab, warnt /agb in der
 * Browser-Konsole.
 *
 * Aufbau, damit node --test den Text pruefen kann (agb.test.js):
 * - Abschnitt: { nr, titel, absaetze, liste? }  liste = Aufzaehlung statt Nummern
 * - Absatz: Text, oder { fett?, text, punkte?, tabelle? }
 */

/**
 * Kennung der Fassung, die in dieser Datei steht. Muss AGB_VERSION im
 * Backend entsprechen. null = noch keine gepruefte Fassung (Entwurf).
 * Steht in src/legal/fassungen.js (klein, fuers Dashboard), hier nur
 * weitergereicht.
 */
export { AGB_FASSUNG } from './fassungen.js'

/** Anzeige, solange die AGB nicht in Kraft sind (Schalter aus). */
export const AGB_ENTWURF_STAND = 'Entwurf, Stand 15. Dezember 2026'

export const AGB_ABSCHNITTE = [
  {
    nr: 1, titel: 'Anbieter und Geltungsbereich',
    absaetze: [
      { text: 'Anbieter ist:', anbieter: true },
      'Diese AGB gelten für alle Verträge über die Nutzung von Stampit zwischen Stampit und dem Kunden.',
      'Stampit schließt Verträge nur mit Unternehmern im Sinne von § 14 BGB, mit juristischen Personen des öffentlichen Rechts und mit öffentlich-rechtlichen Sondervermögen. Mit Verbrauchern (§ 13 BGB) schließt Stampit keine Verträge. Der Kunde bestätigt mit einem eigenen Häkchen, dass er in Ausübung seiner gewerblichen oder selbstständigen beruflichen Tätigkeit handelt (§ 5 Abs. 2). Stampit prüft das nicht gesondert.',
      'Stampit schließt Verträge über die Website nur mit Kunden, die ihren Sitz in Deutschland haben. Kunden mit Sitz in einem anderen Land können Stampit per E-Mail an info@stampit-app.de anfragen; dafür wird ein eigener Vertrag geschlossen.',
      'Allgemeine Geschäftsbedingungen des Kunden gelten nicht, auch dann nicht, wenn Stampit ihnen nicht ausdrücklich widerspricht.',
      'Einzelne Vereinbarungen mit dem Kunden, zum Beispiel ein Sonderpreis, gehen diesen AGB vor.',
    ],
  },
  {
    nr: 2, titel: 'Begriffe', liste: true,
    absaetze: [
      { fett: 'Kunde:', text: 'der Laden oder das Unternehmen, das Stampit nutzt.' },
      { fett: 'Endkunden:', text: 'die Kunden des Kunden, die sich eine Karte des Ladens holen.' },
      { fett: 'App:', text: 'die Web-Anwendung von Stampit für den Kunden und sein Personal (Dashboard, Scanner, Einstellungen).' },
      { fett: 'Abrechnungszeitraum:', text: 'der Zeitraum, für den im Voraus bezahlt wird: 1 Monat, 12 Monate oder 24 Monate, je nach Zahlweise.' },
    ],
  },
  {
    nr: 3, titel: 'Leistungen von Stampit',
    absaetze: [
      'Stampit ist eine Software, die über das Internet bereitgestellt wird (Software as a Service). Mit ihr gibt der Kunde digitale Kundenkarten für Apple Wallet und Google Wallet aus und verwaltet sie.',
      {
        text: 'Geschuldet ist die Nutzung der App mit den Funktionen, die in der App jeweils angeboten werden. Die folgende Übersicht beschreibt den Stand im Dezember 2026. Sie ist eine Beschreibung, keine Zusage, dass jede einzelne Funktion unverändert bleibt (siehe Abs. 7):',
        punkte: [
          'Kartenart: Stempelkarte',
          'Karten für Apple Wallet und Google Wallet, dazu eine Anmeldeseite für Endkunden auf Deutsch, Englisch, Arabisch und Türkisch',
          'Design-Editor mit Logo, Farben und eigenem Stempelbild, Willkommensgeschenk für neue Endkunden, Stufen für Stammkunden, QR-Aufkleber zum Ausdrucken',
          'Scanner auf Smartphones mit Kamera, Zugänge für Mitarbeiter und Aushilfen',
          'Kundenliste mit Stempel-Korrektur, Kundengruppen, Statistik, Erinnerung an die Google-Bewertung',
          'Mitteilungen über die Wallet-Karte: in der Nähe des Ladens, nach jedem Stempel und an Endkunden, die länger nicht da waren',
          'Push-Kampagnen mit Planung und Vorlagen, automatische Nachrichten (zum Beispiel zum Geburtstag), eigene Automationen, Tagesangebot auf der Karte',
          'Newsletter per E-Mail, nur an Endkunden mit Einwilligung',
          'Schnittstelle (API und Webhooks), wenn Stampit sie für den Kunden freischaltet',
          'Guthabenkarte und Gutscheine mit Guthabenstand, wenn Stampit sie für den Kunden einzeln freischaltet. Ein Anspruch auf die Freischaltung besteht nicht',
        ],
      },
      'Es gibt einen Tarif. Alle Funktionen sind im Preis enthalten. Stampit berechnet keinen Aufpreis nach der Zahl der Endkunden oder Karten. Eine feste Obergrenze gibt es nicht. Übersteigt die Nutzung des Kunden das übliche Maß deutlich (zum Beispiel bei sehr vielen Endkunden oder Mitteilungen), können Stampit und der Kunde einen angepassten Preis vereinbaren. Einigen sich beide nicht innerhalb von 4 Wochen, können beide Seiten mit einer Frist von 1 Monat kündigen.',
      {
        text: 'Stampit darf die Nutzung technisch begrenzen, wenn das dem Schutz der Endkunden oder dem stabilen Betrieb dient. Heute gilt zum Beispiel:',
        punkte: [
          'Mitteilungen erreichen nur Endkunden, die die Karte in Apple Wallet oder Google Wallet gespeichert haben. Ob und wie das Handy eine Mitteilung anzeigt, bestimmen der Endkunde und der Hersteller des Handys.',
          'Bei Kampagnen, Tagesangebot und automatischen Nachrichten bekommt ein Endkunde von einem Laden in der Regel höchstens eine Nachricht am Tag. Ausgenommen sind heute die Erinnerung an die Google-Bewertung und Mitteilungen zu einem Stempel. Diese Grenze kann sich ändern.',
          'Ist die Standort-Pflicht für den Laden aktiv, kann der Scanner nur innerhalb von 100 Metern um den hinterlegten Ladenstandort stempeln. Dafür muss das Gerät seinen Standort freigeben.',
          'Guthaben bucht der Scanner nur im Laden: Aufladen, Abbuchen, Zurücknehmen und das Verkaufen von Gutscheinen gehen nur innerhalb von 100 Metern um den hinterlegten Standort des Ladens oder einer Filiale, und nur, wenn das Gerät seinen Standort freigibt. Ohne hinterlegten Ladenstandort lässt sich am Scanner kein Guthaben buchen. Eine Ausnahme kann nur Stampit einrichten. Ein Tageslimit für den Verkauf von Guthaben gibt es nicht.',
        ],
      },
      'Apple Wallet und Google Wallet sind Dienste von Apple und Google. Stampit steht in keiner Verbindung zu diesen Unternehmen und hat keinen Einfluss auf ihre Verfügbarkeit, ihre Regeln oder die Anzeige auf den Geräten. Ändern Apple oder Google ihre Dienste, können einzelne Funktionen eingeschränkt sein.',
      'Der Kunde braucht für die Nutzung ein Smartphone oder Tablet mit Kamera, einen aktuellen Browser und eine Internetverbindung. Dafür sorgt er selbst.',
      'Stampit darf Funktionen ändern, wenn es dafür einen triftigen Grund gibt, zum Beispiel neue Vorgaben von Apple oder Google, neue Gesetze, Sicherheit oder technischer Fortschritt. Die Kernfunktionen Wallet-Karte, Scanner und Mitteilungen bleiben erhalten. Wesentliche Änderungen kündigt Stampit 4 Wochen vorher an. Verschlechtert sich die Leistung für den Kunden wesentlich, kann er zum Tag der Änderung kündigen und erhält Vorauszahlungen anteilig zurück.',
    ],
  },
  {
    nr: 4, titel: 'Verfügbarkeit',
    absaetze: [
      'Stampit bemüht sich, die App und die Karten ständig erreichbar zu halten. Eine bestimmte Verfügbarkeit sagt Stampit nicht zu.',
      'Für Wartung und Updates kann die App kurz nicht erreichbar sein. Geplante Wartung kündigt Stampit vorher per Mitteilung im Konto des Kunden (in der App) an.',
      'Stampit setzt Dienstleister ein, unter anderem: Render Services, Inc. (Server und Datenbank), Vercel Inc. (Website und App-Oberfläche), Cloudflare, Inc. (Netz vor dem Server), Brevo (Versand von E-Mails), Cloudinary Ltd. (Speichern und Zuschneiden von Bildern), Apple und Google (Wallet-Karten) und Stripe (Zahlung). Die vollständige Liste der Dienste, die Daten der Endkunden verarbeiten, steht im AVV.',
    ],
  },
  {
    nr: 5, titel: 'Vertragsschluss',
    absaetze: [
      'Die Darstellung von Stampit auf der Website ist kein bindendes Angebot.',
      'Der Kunde meldet sich selbst auf der Website an, soweit Stampit das dort anbietet, oder über das Kontaktformular; dann legt Stampit das Konto für ihn an. Mit dem Konto beginnt der kostenlose Testmonat (§ 6). Bei der Selbst-Anmeldung stimmt der Kunde diesen AGB und dem AVV (§ 14) per Häkchen zu und bestätigt mit einem eigenen Häkchen, dass er als Unternehmer handelt (§ 1 Abs. 3). Hat Stampit das Konto angelegt oder hatte der Kunde es schon, bevor diese AGB galten, gibt er beide Erklärungen auf dieselbe Weise nach dem ersten Anmelden in der App. Ab der Zustimmung gelten die AGB auch für den Gratismonat.',
      {
        text: 'Der kostenpflichtige Vertrag kommt so zustande:',
        punkte: [
          'Der Kunde wählt im Bereich „Dein Preis“ auf www.stampit-app.de eine Zahlweise und klickt auf „Zahlung einrichten“.',
          'Er kommt auf die Bezahlseite des Zahlungsdienstes Stripe. Dort gibt er seine Rechnungsanschrift und seine IBAN ein und erteilt das SEPA-Lastschriftmandat.',
          'Mit dem Abschluss der Bezahlseite ist der Vertrag geschlossen. Stampit bestätigt das per E-Mail („Deine Zahlung ist eingerichtet“).',
        ],
      },
      'Es gilt der Preis, den die Bezahlseite zeigt. Ändert Stampit den Preis des Kunden, während die Seite offen ist, wird sie ungültig, und der Kunde beginnt neu. Eine Bezahlseite ist höchstens 35 Minuten gültig, danach muss der Kunde ebenfalls neu beginnen.',
      'Vertragssprache ist Deutsch. Die AGB sind jederzeit auf der Website unter https://www.stampit-app.de/agb abrufbar.',
    ],
  },
  {
    nr: 6, titel: 'Gratismonat',
    absaetze: [
      'Neue Kunden nutzen Stampit 30 Tage ab Anlage des Kontos kostenlos, mit allen Funktionen.',
      'Vor dem Ende des Gratismonats erinnert Stampit den Kunden per E-Mail.',
      'Richtet der Kunde die Zahlung während des Gratismonats ein, wird in der Regel erst nach dessen Ende abgebucht. Ausnahme: Endet der Gratismonat in weniger als 49 Stunden, bucht Stripe sofort ab. Grund: Stripe verlangt für einen Gratiszeitraum mindestens 48 Stunden.',
      'Kündigt der Kunde während des Gratismonats, entstehen keine Kosten.',
      'Richtet der Kunde bis zum Ende des Gratismonats keine Zahlung ein, entsteht kein kostenpflichtiger Vertrag. Stampit läuft dann noch 7 Tage weiter. Danach ist gesperrt, was § 11 Abs. 3 nennt, bis die Zahlung eingerichtet ist.',
      'Den Gratismonat gibt es je Kunde nur einmal.',
    ],
  },
  {
    nr: 7, titel: 'Preise',
    absaetze: [
      'Alle Preise sind Nettopreise zuzüglich der gesetzlichen Umsatzsteuer, derzeit 19 %. Stripe schlägt die 19 % auf jede Rechnung auf.',
      {
        text: 'Listenpreise:',
        tabelle: {
          kopf: ['Zahlweise', 'Stampit, ein Standort', 'je weitere Filiale', 'Abbuchung'],
          zeilen: [
            ['Monatlich', '49 € im Monat', '29 € im Monat', 'jeden Monat im Voraus'],
            ['Jährlich', '44 € im Monat (528 € im Jahr)', '26 € im Monat (312 € im Jahr)', 'einmal im Jahr im Voraus'],
            ['2 Jahre', '42 € im Monat (1.008 € für 2 Jahre)', '25 € im Monat (600 € für 2 Jahre)', 'alle 2 Jahre im Voraus'],
          ],
        },
      },
      'Der Preis hängt nicht von der Zahl der Endkunden oder Karten ab.',
      'Ab 3 Standorten, den Hauptstandort mitgezählt (also ab 2 weiteren Filialen), und für Ketten gibt es keinen Listenpreis. Stampit macht dann ein eigenes Angebot. Diese Kunden können die Zahlung nicht selbst online einrichten, außer es ist ein Sonderpreis vereinbart (§ 8).',
      'Die Zahl der weiteren Filialen schaltet Stampit frei. Ändert sie sich während eines laufenden Abrechnungszeitraums, wird der Unterschied anteilig verrechnet und steht auf der nächsten Rechnung.',
    ],
  },
  {
    nr: 8, titel: 'Sonderpreise, Promo-Codes und Empfehlungen',
    absaetze: [
      { fett: 'Sonderpreis:', text: 'Stampit kann mit einem Kunden einen festen Monatspreis vereinbaren. Er gilt dauerhaft, bis Stampit und der Kunde etwas anderes vereinbaren, und deckt alle Standorte ab. Eine Änderung des Sonderpreises gilt ab der nächsten Abbuchung. Für den laufenden Abrechnungszeitraum wird nichts anteilig verrechnet. Bei jährlicher Zahlweise und alle 2 Jahre gilt dieselbe Rabatt-Regel wie beim Listenpreis. Einen vereinbarten Sonderpreis ändert Stampit nur mit Zustimmung des Kunden. Ist er befristet, gilt danach der Listenpreis. Darauf weist Stampit mindestens 6 Wochen vorher per E-Mail hin, und der Kunde kann zu diesem Tag kündigen.' },
      { fett: 'Sonderpreis 0 €:', text: 'Ist ein Preis von 0 € vereinbart, kann der Kunde keine Zahlung einrichten, denn es gibt nichts zu zahlen. Läuft schon ein Abo, läuft es bei Stripe mit 0 € weiter, bis Stampit oder der Kunde es kündigt.' },
      { fett: 'Promo-Codes:', text: 'Der Kunde kann auf der Bezahlseite einen Promo-Code eingeben. Höhe, Dauer und Bedingungen des Rabatts ergeben sich aus der jeweiligen Aktion. Ein Code lässt sich nicht bar auszahlen und nicht nachträglich auf schon bezahlte Zeiträume anrechnen.' },
      { fett: 'Empfehlungen („Laden wirbt Laden“):', text: 'Stampit kann Empfehlungsaktionen anbieten. Ob es eine gibt und was sie bringt, regeln eigene Aktionsbedingungen. Ein Anspruch besteht nur, solange die Aktion läuft und ihre Bedingungen erfüllt sind.' },
    ],
  },
  {
    nr: 9, titel: 'Preisänderungen',
    absaetze: [
      'Stampit kann die Listenpreise ändern. Stampit kündigt das mindestens 6 Wochen vorher per E-Mail an und nennt dabei den neuen Preis, den Tag, ab dem er gilt, und das Kündigungsrecht des Kunden. Der neue Preis gilt erst ab dem nächsten Abrechnungszeitraum nach Ablauf dieser Frist.',
      'Bei einer Preiserhöhung kann der Kunde den Vertrag zu dem Tag kündigen, an dem der neue Preis gilt. Darauf weist Stampit in der Ankündigung hin.',
      'Für einen schon bezahlten Abrechnungszeitraum (zum Beispiel ein Jahr im Voraus) bleibt der alte Preis.',
      'Ändert sich der gesetzliche Umsatzsteuersatz, ändert sich der Bruttobetrag entsprechend.',
    ],
  },
  {
    nr: 10, titel: 'Zahlung per SEPA-Lastschrift',
    absaetze: [
      'Der Kunde zahlt per SEPA-Basislastschrift über den Zahlungsdienst Stripe Payments Europe, Limited, Dublin, Irland. Die IBAN gibt der Kunde nur bei Stripe ein. Stampit sieht und speichert sie nicht.',
      'Der Kunde erteilt das SEPA-Lastschriftmandat auf der Bezahlseite von Stripe. Stripe speichert das Mandat.',
      { fett: 'Fälligkeit:', text: 'Das Entgelt für jeden Abrechnungszeitraum ist zu dessen Beginn im Voraus fällig. Die erste Abbuchung erfolgt nach dem Ende des Gratismonats (Ausnahme § 6 Abs. 3) oder nach dem Ende eines schon bezahlten Zeitraums, sonst sofort.' },
      { fett: 'Vorabankündigung (Pre-Notification):', text: 'Stampit kündigt jede Lastschrift mit Betrag und Datum spätestens 2 Kalendertage vor der Abbuchung per E-Mail an. Die E-Mail schickt der Zahlungsdienst Stripe. Der Kunde ist damit einverstanden, dass die übliche Frist von 14 Tagen so verkürzt wird. Bei gleichen Beträgen kann eine Ankündigung mehrere Termine umfassen.' },
      'Der Kunde sorgt dafür, dass sein Konto am Fälligkeitstag gedeckt ist. Ändert sich seine Bankverbindung, trägt er die neue IBAN im Kundenportal ein („Zahlung verwalten“ im Bereich „Dein Preis“ auf www.stampit-app.de).',
      { fett: 'Kosten für Rücklastschriften:', text: 'Schlägt eine Lastschrift fehl oder wird sie zurückgebucht und hat der Kunde das zu vertreten (zum Beispiel fehlende Deckung, falsche IBAN, Rückbuchung ohne Grund), erstattet er Stampit die tatsächlich entstandenen Kosten. Dazu gehören die Gebühren des Zahlungsdienstes und der Banken.' },
      { fett: 'Rechnungen:', text: 'Zu jeder Abbuchung bekommt der Kunde von Stripe per E-Mail eine Rechnung mit ausgewiesener Umsatzsteuer. Im Bereich „Dein Preis“ auf www.stampit-app.de stehen die letzten 24 Rechnungen als PDF. Der Kunde ist mit Rechnungen in elektronischer Form einverstanden.' },
    ],
  },
  {
    nr: 11, titel: 'Zahlungsverzug und Sperre',
    absaetze: [
      'Schlägt eine Abbuchung fehl, informiert Stampit den Kunden per E-Mail und mit einem Hinweis in der App. Die E-Mail geht beim ersten Fehlschlag raus. Läuft schon eine Frist, kommt bei weiteren Fehlschlägen keine neue E-Mail und die Frist verlängert sich nicht. Holt der Kunde eine Lastschrift bei seiner Bank zurück, schickt Stampit ebenfalls eine E-Mail.',
      'Danach läuft Stampit noch 7 Tage normal weiter.',
      {
        text: 'Ist die Zahlung nach 7 Tagen nicht da, sperrt Stampit in der App einige Funktionen. Die Pflicht zu zahlen bleibt während der Sperre bestehen. Gesperrt sind:',
        punkte: [
          'den Scanner (Stempel, Punkte, Aufladen, Willkommensgeschenk), auch Stempeln per NFC',
          'alle Nachrichten an Endkunden: Kampagnen, automatische Nachrichten, Geburtstagsgrüße, Automationen, Tagesangebot, Newsletter, Erinnerung an die Google-Bewertung und Mitteilungen an Endkunden, die länger nicht da waren',
          'das Anlegen neuer API-Schlüssel und das Einrichten von Webhooks',
        ],
      },
      'Auch während der Sperre funktionieren: Anmelden in der App, Dashboard, Kundenliste und das Einlösen von Prämien, damit Endkunden nicht leer ausgehen. Gibt der Kunde Guthabenkarten oder Gutscheine aus, kann er auch während der Sperre am Scanner Guthaben abbuchen, den Stand ansehen und Buchungen zurücknehmen, und Endkunden können schon verkaufte Gutscheine weiter einlösen. Guthaben aufladen und neue Gutscheine verkaufen kann er nicht. Die Wallet-Karten der Endkunden bleiben bestehen. Die Mitteilung in der Nähe des Ladens steckt in der Wallet-Karte selbst und erscheint deshalb weiter. Während der Sperre löscht Stampit keine Daten. Gelöscht wird erst nach dem Ende des Vertrags (§ 12 Abs. 7).',
      'Die Sperre nach einer fehlgeschlagenen Abbuchung endet von selbst, sobald die offene Rechnung bezahlt ist, zum Beispiel über „Nachzahlen“ im Kundenportal. Bei einer Lastschrift kann es einige Werktage dauern, bis die Zahlung bestätigt ist. Ein neu abgeschlossenes Abo allein hebt die Sperre nicht auf, nur die Zahlung.',
      { fett: 'Zurückgeholte Lastschrift:', text: 'Holt der Kunde eine Lastschrift zurück, läuft ab dann eine Frist von höchstens 7 Tagen. Eine schon laufende kürzere Frist bleibt. Die Rechnung bleibt bei Stripe als „bezahlt“ stehen, der Kunde kann sie im Kundenportal also nicht neu bezahlen. Die Frist fällt erst mit der nächsten bezahlten Rechnung weg oder wenn Stampit sie von Hand aufhebt. Der bezahlte Zeitraum („bezahlt bis“) wird dabei nicht zurückgesetzt. Will der Kunde die Sperre vermeiden, meldet er sich bei Stampit. Hat der Kunde den offenen Betrag gezahlt, hebt Stampit die Sperre in der Regel am nächsten Werktag auf, spätestens nach 3 Werktagen.' },
      'Nach einer fehlgeschlagenen Abbuchung versucht Stripe den Einzug einmal erneut. Scheitert auch dieser Versuch, gilt die Rechnung als nicht bezahlt.',
      'Weitere Rechte von Stampit, etwa Verzugszinsen oder eine Kündigung aus wichtigem Grund (§ 12 Abs. 6), bleiben unberührt.',
      { fett: 'Sperre aus anderen Gründen:', text: 'Stampit kann das Konto ganz oder teilweise sperren, wenn der Kunde gegen wesentliche Pflichten aus § 13 oder gegen Gesetze verstößt oder wenn eine Behörde oder ein Gericht es verlangt. Vorher informiert Stampit den Kunden per E-Mail über den Grund und gibt ihm eine angemessene Frist, den Verstoß abzustellen oder sich zu äußern. Ohne Vorwarnung sperrt Stampit nur auf Anordnung einer Behörde oder eines Gerichts oder wenn sonst ein erheblicher Schaden für Endkunden, Dritte oder Stampit droht. Dann informiert Stampit den Kunden unverzüglich danach. Stampit sperrt nur so weit und so lange wie nötig. Die Daten bleiben erhalten.' },
    ],
  },
  {
    nr: 12, titel: 'Laufzeit und Kündigung',
    absaetze: [
      'Der Vertrag läuft jeweils für den gewählten Abrechnungszeitraum (1, 12 oder 24 Monate). Er verlängert sich um denselben Zeitraum, wenn der Kunde nicht bis zum letzten Tag des laufenden Zeitraums kündigt.',
      'Der Kunde kann jederzeit kündigen. Die Kündigung wirkt zum Ende des laufenden, bezahlten Abrechnungszeitraums. Bei monatlicher Zahlweise ist Stampit damit monatlich kündbar. Bei jährlicher Zahlweise oder alle 2 Jahre läuft der Vertrag bis zum Ende der 12 oder 24 Monate.',
      'Der Kunde kündigt im Kundenportal („Zahlung verwalten“ im Bereich „Dein Preis“ auf www.stampit-app.de) oder per E-Mail an info@stampit-app.de.',
      'Bis zum Ende des bezahlten Zeitraums bleibt alles aktiv. Ab dem Folgetag, 0 Uhr (Berliner Zeit), ist gesperrt, was § 11 Abs. 3 nennt. Was mit den Daten geschieht, regelt Abs. 7.',
      'Kündigt der Kunde zum Ende des Zeitraums, erstattet Stampit schon gezahlte Entgelte nicht. Endet der Vertrag aus wichtigem Grund früher, erstattet Stampit gezahlte Entgelte für die Zeit danach anteilig. Bei einem Wechsel nach § 12a gilt § 12a Abs. 7.',
      {
        text: 'Kündigung durch Stampit:',
        punkte: [
          'Stampit kann mit einer Frist von 3 Monaten zum Monatsende kündigen. Bei Vorauszahlung erstattet Stampit den nicht genutzten Teil anteilig.',
          'Das Recht beider Seiten zur Kündigung aus wichtigem Grund bleibt. Ein wichtiger Grund für Stampit ist insbesondere ein Zahlungsrückstand in Höhe von mindestens zwei Monatsentgelten oder ein schwerer Verstoß gegen die Pflichten aus § 13.',
        ],
      },
      { fett: 'Daten nach Vertragsende:', text: 'Nach dem Ende des Vertrags kann der Kunde alle Daten seines Ladens (§ 12a Abs. 5) noch 30 Tage in der App herunterladen. Danach löscht Stampit innerhalb von 7 Tagen die Daten des Kunden und seiner Endkunden, soweit keine gesetzlichen Aufbewahrungspflichten entgegenstehen. 7 Tage vor der Löschung erinnert Stampit den Kunden per E-Mail. Mit der Löschung werden die Wallet-Karten der Endkunden ungültig. Damit die Karten auf iPhones als ungültig erscheinen, bewahrt Stampit wenige technische Angaben je Karte bis zu 90 Tage länger auf, wie im AVV (§ 8) beschrieben. Haben Endkunden beim Kunden noch Guthaben, auch abgelaufenes, oder gibt es nicht abgeholte Gutscheine, löscht Stampit die Daten nicht automatisch. Stampit löscht sie erst, wenn kein Guthaben mehr offen ist, oder von Hand, wenn der Kunde die Löschung trotzdem verlangt.' },
      { fett: 'Herausgabe der Daten:', text: 'Der Kunde lädt seine Daten selbst herunter (§ 12a Abs. 5). Auf Anfrage hilft Stampit dabei.' },
    ],
  },
  {
    nr: '12a', titel: 'Anbieterwechsel',
    absaetze: [
      'Abweichend von § 12 Abs. 2 kann der Kunde jederzeit in Textform verlangen, seine Daten zu einem anderen Anbieter oder in eigene Systeme mitzunehmen oder sie löschen zu lassen. Die Frist dafür beträgt höchstens 2 Monate.',
      'Danach folgt eine Übergangszeit von höchstens 30 Tagen. Der Kunde kann sie einmal verlängern. In dieser Zeit läuft Stampit weiter, und Stampit hilft beim Wechsel.',
      'Der Vertrag endet, wenn der Wechsel abgeschlossen ist. Will der Kunde seine Daten nur löschen lassen, endet er mit Ablauf der Frist nach Abs. 1.',
      'Nach dem Vertragsende kann der Kunde seine Daten noch mindestens 30 Tage herunterladen. Danach löscht Stampit sie vollständig, wie in § 12 Abs. 7 beschrieben.',
      'Mitnehmen kann der Kunde alles, was die ZIP-Datei von „Alle Daten herunterladen“ im Profil der App enthält: Kunden mit Stempel- und Punkteständen und Einwilligungen, den Verlauf von Stempeln, Punkten und Prämien, Karten mit ihren Einstellungen, Kampagnen, Automationen, Filialen, Team und die Einstellungen des Ladens, als CSV- und JSON-Dateien. Bilder stehen darin als Adresse. Nicht enthalten sind Passwörter, Zugangsschlüssel und Zahlungen an Stampit. Den Export startet der Kunde selbst, jederzeit, auch während einer Sperre nach § 11 Abs. 3 und bis zur Löschung. Zum Schutz des Betriebs kann Stampit die Zahl der Exporte je Stunde begrenzen. Ist das Konto nach § 11 Abs. 9 ganz gesperrt, ermöglicht Stampit den Export auf Anfrage.',
      'Der Wechsel kostet nichts.',
      'Endet ein im Voraus bezahlter Vertrag dadurch früher, erstattet Stampit den Betrag für die nicht genutzten vollen Monate. Davon zieht Stampit den Rabatt ab, den der Kunde für die genutzten Monate gegenüber dem Monatspreis bekommen hat.',
    ],
  },
  {
    nr: 13, titel: 'Pflichten des Kunden',
    absaetze: [
      { fett: 'Zugänge:', text: 'Der Kunde hält seine Zugangsdaten geheim. Er sichert die Zugänge seines Personals und sperrt sie, wenn Mitarbeitende ausscheiden.' },
      { fett: 'Inhalte:', text: 'Der Kunde ist für alle Inhalte verantwortlich, die er in Stampit einstellt oder über Stampit versendet: Ladenname, Logo, Bilder, Texte, Prämien, Angebote und Nachrichten. Die Inhalte dürfen nicht gegen geltendes Recht oder Rechte Dritter verstoßen.' },
      { fett: 'Rechte an Logos und Bildern:', text: 'Der Kunde versichert, dass er an allen hochgeladenen Logos, Bildern und Marken die nötigen Rechte hat. Er räumt Stampit das einfache Recht ein, diese Inhalte für die Dauer des Vertrags zu speichern, zuzuschneiden, auf den Karten anzuzeigen und an die Dienste weiterzugeben, die dafür nötig sind (Apple, Google, Cloudinary). Macht ein Dritter wegen dieser Inhalte Ansprüche gegen Stampit geltend, stellt der Kunde Stampit davon frei, soweit er die Rechtsverletzung zu vertreten hat. Stampit informiert den Kunden unverzüglich und erkennt ohne seine Zustimmung nichts an.' },
      {
        fett: 'Werbung an Endkunden:',
        text: 'Der Kunde ist dafür verantwortlich, dass seine Nachrichten an Endkunden rechtmäßig sind, insbesondere nach dem Gesetz gegen den unlauteren Wettbewerb (UWG) und der DSGVO. Das gilt für Push-Mitteilungen über die Wallet-Karte, Kampagnen, Tagesangebote, Geburtstagsgrüße, automatische Nachrichten und Newsletter. Wo eine Einwilligung der Endkunden nötig ist, holt der Kunde sie ein.',
        punkte: [
          'Den Newsletter per E-Mail verschickt Stampit nur an Endkunden, die eingewilligt und ihre E-Mail-Adresse bestätigt haben.',
          'Mitteilungen über die Wallet-Karte gehen technisch an alle Endkunden, die die Karte im Wallet haben, unabhängig von einer Werbe-Einwilligung.',
        ],
      },
      { fett: 'Datenschutz:', text: 'Für die Daten seiner Endkunden ist der Kunde Verantwortlicher im Sinne der DSGVO. Er informiert seine Endkunden nach Art. 13 DSGVO und fragt nur Daten ab, die er braucht. Geburtstag und Telefonnummer schaltet er nur ein, wenn er dafür einen Zweck hat.' },
      { fett: 'Prämien:', text: 'Die Prämien und Angebote auf seinen Karten gewährt der Kunde selbst. Stampit ist nicht Vertragspartner der Endkunden.' },
      { fett: 'Guthabenkarten und Gutscheine:', text: 'Gibt der Kunde Guthabenkarten oder Gutscheine an Endkunden aus, führt Stampit für ihn nur den Stand des Guthabens. Aussteller und Schuldner des Guthabens ist allein der Kunde. Stampit nimmt dafür kein Geld entgegen. Stampit ist kein Kassensystem; Kassenführung, Belege und Steuern sind Sache des Kunden.' },
      { fett: 'Ladenstandort:', text: 'Der Kunde hinterlegt den Standort seines Ladens richtig. Davon hängen die Standortprüfung beim Scannen und die Mitteilung in der Nähe des Ladens ab.' },
      { fett: 'E-Mail-Adresse:', text: 'Der Kunde hält seine E-Mail-Adresse aktuell. Vorabankündigungen, Rechnungen und Hinweise zur Zahlung gehen an diese Adresse.' },
      { fett: 'Missbrauch:', text: 'Der Kunde umgeht keine Schutzmaßnahmen (zum Beispiel die Standortprüfung), greift die Dienste nicht an und fragt sie nicht automatisiert ab, außer über die Schnittstelle (API).' },
    ],
  },
  {
    nr: 14, titel: 'Datenschutz und Auftragsverarbeitung',
    absaetze: [
      'Stampit verarbeitet die Daten der Endkunden im Auftrag des Kunden (Art. 28 DSGVO). Dafür gilt der Vertrag zur Auftragsverarbeitung (AVV), abrufbar unter https://www.stampit-app.de/avv. Er ist Teil jedes Vertrags über Stampit.',
      'Wie Stampit die Daten des Kunden selbst verarbeitet, steht in der Datenschutzerklärung unter https://www.stampit-app.de/datenschutz.',
    ],
  },
  {
    nr: 15, titel: 'Haftung',
    absaetze: [
      'Stampit haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit, bei Übernahme einer Garantie und nach dem Produkthaftungsgesetz.',
      'Bei leichter Fahrlässigkeit haftet Stampit nur, wenn eine wesentliche Vertragspflicht verletzt ist. Wesentlich ist eine Pflicht, deren Erfüllung den Vertrag erst möglich macht und auf die der Kunde regelmäßig vertrauen darf. Die Haftung ist dann auf den vertragstypischen, vorhersehbaren Schaden begrenzt.',
      'Stampit haftet nicht für Ausfälle oder Änderungen bei Apple, Google, Internet- und Mobilfunkanbietern oder auf den Geräten der Endkunden, soweit Stampit sie nicht zu vertreten hat. Für Dienstleister, die Stampit selbst einsetzt (zum Beispiel für Server und Datenbank), haftet Stampit wie für eigenes Verschulden.',
      'Der Kunde sichert die Daten seines Ladens regelmäßig über „Alle Daten herunterladen“ im Profil der App. Bei einem Verlust von Daten haftet Stampit nur für den Aufwand, der auch bei einer solchen Sicherung entstanden wäre.',
      'Diese Regeln gelten auch für die Haftung von Mitarbeitern, Vertretern und Erfüllungsgehilfen von Stampit.',
      'Ansprüche des Kunden auf Schadensersatz verjähren in einem Jahr ab dem gesetzlichen Verjährungsbeginn, außer in den Fällen von Abs. 1.',
    ],
  },
  {
    nr: 16, titel: 'Nutzungsrecht an der Software', ohneNummern: true,
    absaetze: [
      'Der Kunde erhält für die Dauer des Vertrags das einfache, nicht übertragbare Recht, die App für seinen Laden zu nutzen. Sein Personal darf die App im Rahmen der Zugänge nutzen, die der Kunde einrichtet. Ein Recht auf den Quellcode besteht nicht.',
    ],
  },
  {
    nr: 17, titel: 'Änderung dieser AGB',
    absaetze: [
      'Stampit ändert diese AGB nur, wenn ein Gesetz oder Gericht es verlangt, wenn Abläufe technisch angepasst werden, ohne dass sich die Rechte des Kunden verschlechtern, wenn neue Zusatzfunktionen beschrieben werden oder wenn eine unklare Regel klargestellt wird.',
      'Preise, Kern der Leistung, Laufzeit, Kündigung, Haftung und den AVV ändert Stampit nur mit ausdrücklicher Zustimmung des Kunden, zum Beispiel per Häkchen in der App.',
      'Stampit schickt die neue Fassung mit markierten Änderungen mindestens 6 Wochen vorher per E-Mail.',
      'Widerspricht der Kunde nicht bis zum Inkrafttreten, gilt die neue Fassung. Darauf weist Stampit in der E-Mail ausdrücklich hin.',
      'Widerspricht der Kunde, gilt die alte Fassung weiter. Beide Seiten können dann zum Inkrafttreten kündigen. Bezahlte Zeit erstattet Stampit anteilig.',
      'Jede neue Fassung zeigt die App nach dem Anmelden mit einem Häkchen zur Zustimmung an, bis der Kunde zugestimmt hat. Stimmt der Kunde per Häkchen zu, gilt die neue Fassung ab diesem Tag.',
    ],
  },
  {
    nr: 18, titel: 'Schlussbestimmungen',
    absaetze: [
      'Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des UN-Kaufrechts.',
      'Erklärungen zum Vertrag genügen in Textform, eine E-Mail reicht.',
      'Der Kunde darf nur mit Forderungen aufrechnen, die unbestritten oder rechtskräftig festgestellt sind.',
      'Ist eine Bestimmung dieser AGB unwirksam, bleiben die übrigen wirksam. An die Stelle der unwirksamen Bestimmung tritt die gesetzliche Regelung.',
    ],
  },
]

/** Der ganze Text als eine Zeichenkette (fuer Tests und Suche). */
export function agbVolltext(abschnitte = AGB_ABSCHNITTE) {
  const teile = []
  for (const a of abschnitte) {
    teile.push(`§ ${a.nr} ${a.titel}`)
    for (const x of a.absaetze) {
      if (typeof x === 'string') { teile.push(x); continue }
      if (x.fett) teile.push(x.fett)
      if (x.text) teile.push(x.text)
      for (const p of x.punkte || []) teile.push(p)
      if (x.tabelle) {
        teile.push(x.tabelle.kopf.join(' | '))
        for (const z of x.tabelle.zeilen) teile.push(z.join(' | '))
      }
    }
  }
  return teile.join('\n')
}
