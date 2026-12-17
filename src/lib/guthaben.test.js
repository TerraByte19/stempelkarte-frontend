import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KUNDEN_NAME_MAX, kundenName, nameFehler, verkaufBereit, artText, artenZurWahl, auffaelligeGeraete, buchungsModus, codeAbgelaufen, darfMehrAlsAbbuchen, ereignisText, ersetzenAusgang, gemerkterGutschein, guthabenSichtbar, gutscheinEnde, istAuffaellig, istZahlcode, kartenFuerAutomation, listenSeite, merkeGutschein, naechsteSeite, neuAusstellbar, nochOffen, nurInhaber, scanStateAus, statusText, stornoAusgang, stornoMoeglich, standortAbsage, vergissGutschein, warVergeben } from './guthaben.js'
import { guthaben } from '../i18n.guthaben.js'

test('spaete Antwort: ein Aufladebetrag wird nie zur Abbuchung', () => {
  assert.equal(buchungsModus('abbuchen', 0, 100), 'abbuchen')
  assert.equal(buchungsModus('abbuchen', 5000, 100), 'abbuchen')
  assert.equal(buchungsModus('aufladen', 5000, 100), 'aufladen')
  assert.equal(buchungsModus('aufladen', 100, 100), 'aufladen')
  // Waehrend des Tippens kommt: Aufladen aus, oder kaum noch Platz auf der Karte.
  for (const platz of [0, 99, undefined, null, NaN]) assert.equal(buchungsModus('aufladen', platz, 100), null, String(platz))
})

test('Zahlcode erkennen, und er steht nicht im Zustand der Maske', () => {
  assert.equal(istZahlcode('SG:abc'), true)
  assert.equal(istZahlcode('sg:abc'), true)
  for (const x of ['SK:CC-1', ' SG:abc', 'https://x/SG:abc', '', null, undefined]) assert.equal(istZahlcode(x), false, String(x))
  assert.deepEqual(scanStateAus({ customerCardId: 'CC-1', customerName: 'Mia', standCents: 2500, zahlcode: 'SG:geheim' }),
    { type: 'BALANCE', customerCardId: 'CC-1', customerName: 'Mia', standCents: 2500 })
})

test('Aufladen, Verkauf, Storno und Kartenlink nicht fuer Aushilfe und Tablet', () => {
  assert.equal(darfMehrAlsAbbuchen('MITARBEITER'), true)
  assert.equal(darfMehrAlsAbbuchen('AUSHILFE'), false)
  assert.equal(darfMehrAlsAbbuchen('KIOSK'), false)
  assert.equal(darfMehrAlsAbbuchen('ANZEIGE'), false)
  const letzte = { id: 'B1', stornierbar: true }
  assert.equal(stornoMoeglich(letzte, 'MITARBEITER'), true)
  assert.equal(stornoMoeglich(letzte, 'AUSHILFE'), false)
  assert.equal(stornoMoeglich({ ...letzte, stornierbar: false }, 'MITARBEITER'), false)
  assert.equal(stornoMoeglich(null, 'MITARBEITER'), false)
})

test('Uebersicht: aus und leer unsichtbar, Geld der Kunden bleibt sichtbar', () => {
  for (const u of [null, undefined, '', 'x', {}, { aktiv: false, offenCents: 0, karten: 0, gutscheineOffen: 0 }]) {
    assert.equal(guthabenSichtbar(u), false)
  }
  assert.equal(guthabenSichtbar({ aktiv: true }), true)
  assert.equal(guthabenSichtbar({ aktiv: false, offenCents: 100 }), true)
  assert.equal(guthabenSichtbar({ aktiv: false, gutscheineOffen: 1 }), true)
})

test('Gutschein: QR nur solange OFFEN, neu ausstellen bis er abgeholt ist', () => {
  assert.equal(nochOffen('OFFEN'), true)
  for (const s of ['VERSCHENKT', 'EINGELOEST', 'GESPERRT', 'STORNIERT', 'NEU', undefined]) assert.equal(nochOffen(s), false)
  for (const s of ['OFFEN', 'VERSCHENKT', 'GESPERRT']) assert.equal(neuAusstellbar(s), true)
  for (const s of ['EINGELOEST', 'STORNIERT', 'NEU', undefined]) assert.equal(neuAusstellbar(s), false)
})

test('Status und Art: jeder Wert hat einen Text, auch unbekannte', () => {
  for (const s of ['OFFEN', 'VERSCHENKT', 'EINGELOEST', 'GESPERRT', 'STORNIERT', 'NEU', 'constructor', null, undefined]) {
    assert.ok(guthaben.de[statusText(s)], String(s))
    assert.ok(guthaben.de[`guth_gs_${gutscheinEnde(s)}`] && guthaben.de[`guth_gs_${gutscheinEnde(s)}_text`], String(s))
  }
  for (const a of ['AUFLADUNG', 'ABBUCHUNG', 'STORNO', 'GUTSCHEIN', 'NEU', undefined]) assert.ok(guthaben.de[artText(a)], String(a))
  assert.equal(statusText('NEU'), 'guth_gs_status_unbekannt')
  // Nur wer das Geld wirklich hat, gilt als abgeholt.
  assert.equal(gutscheinEnde('EINGELOEST'), 'abgeholt')
  assert.equal(gutscheinEnde('STORNIERT'), 'storniert')
  for (const s of ['NEU', 'constructor', undefined]) assert.equal(gutscheinEnde(s), 'unbekannt')
})

test('Gutschein-Storno: was die Antwort heisst', () => {
  assert.equal(stornoAusgang({ status: 200, data: { id: 'G1', status: 'STORNIERT', betragCents: 2000 } }), 'storniert')
  for (const code of ['VERSCHENKT', 'GESPERRT', 'EINGELOEST', 'NEU']) assert.equal(stornoAusgang({ status: 409, data: { code } }), 'vergeben')
  for (const status of [0, 408, 500, 502]) assert.equal(stornoAusgang({ status, data: null }), 'unklar')
  // 200 ohne lesbares STORNIERT beweist nichts.
  assert.equal(stornoAusgang({ status: 200, data: null }), 'unklar')
  // 404 = aelteres Backend, 400 = aelter als 24 Stunden, 403 = Rolle oder Ort, -1 = nicht gesendet.
  for (const status of [-1, 400, 403, 404, 409]) assert.equal(stornoAusgang({ status, data: {} }), 'abgelehnt')
})

test('Kassen-Code abgelaufen', () => {
  const jetzt = Date.parse('2026-12-15T12:00:00Z')
  assert.equal(codeAbgelaufen('2026-12-15T11:59:59Z', jetzt), true)
  assert.equal(codeAbgelaufen('2026-12-16T11:00:00Z', jetzt), false)
  assert.equal(codeAbgelaufen(null, jetzt), false)
  assert.equal(codeAbgelaufen('quatsch', jetzt), false)
})

test('gemerkter Gutschein: ohne Link, nur fuer dieselbe Karte', () => {
  const m = new Map()
  const sp = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
  merkeGutschein({ id: 'G1', betragCents: 2000, url: 'https://geheim' }, 'CARD-1', sp)
  assert.doesNotMatch([...m.values()].join(), /geheim/)
  assert.equal(gemerkterGutschein('CARD-1', sp).id, 'G1')
  assert.equal(gemerkterGutschein('CARD-2', sp), null)
  vergissGutschein(sp)
  assert.equal(gemerkterGutschein('CARD-1', sp), null)
})

test('Liste ohne Felder ergibt eine leere Seite', () => {
  assert.deepEqual(listenSeite(undefined), { items: [], page: 0, totalPages: 1 })
  assert.deepEqual(listenSeite({ items: [1], page: 2, totalPages: 5 }), { items: [1], page: 2, totalPages: 5 })
})

test('Gutschein suchen: weiter nach hinten, nach der letzten Seite von vorn', () => {
  assert.equal(naechsteSeite(0, 3), 1)
  assert.equal(naechsteSeite(2, 3), 0)
  assert.equal(naechsteSeite(0, 1), 0)
  assert.equal(naechsteSeite(4, 0), 0)
})

test('Automation: Guthabenkarte nur, wenn sie schon gespeichert ist', () => {
  const karten = [{ id: 'S', type: 'STAMP' }, { id: 'B', type: 'BALANCE' }, { id: 'ALT' }]
  const ids = gespeichert => kartenFuerAutomation(karten, gespeichert).map(k => k.id)
  assert.deepEqual(ids(undefined), ['S', 'ALT'])
  assert.deepEqual(ids(''), ['S', 'ALT'])
  assert.deepEqual(ids('S'), ['S', 'ALT'])
  assert.deepEqual(ids('B'), ['S', 'B', 'ALT'])
  assert.deepEqual(kartenFuerAutomation(null, 'B'), [])
})

test('Guthabenkarte nur freigeschaltet und nur einmal waehlbar', () => {
  assert.deepEqual(artenZurWahl(['STAMP'], {}, []), ['STAMP'])
  assert.deepEqual(artenZurWahl(['STAMP'], null, []), ['STAMP'])
  assert.deepEqual(artenZurWahl(['STAMP'], { guthabenAktiv: true }, [{ type: 'STAMP' }]), ['STAMP', 'BALANCE'])
  assert.deepEqual(artenZurWahl(['STAMP'], { guthabenAktiv: true }, [{ type: 'BALANCE' }]), ['STAMP'])
})

test('Standort: nur 403 mit bekanntem code, Entfernung nur wenn lesbar', () => {
  assert.deepEqual(standortAbsage({ status: 403, data: { code: 'KEIN_STANDORT' } }), { key: 'guth_ort_fehlt', werte: {} })
  assert.deepEqual(standortAbsage({ status: 403, data: { code: 'KEIN_LADENSTANDORT' } }), { key: 'guth_ort_laden_fehlt', werte: {} })
  assert.deepEqual(standortAbsage({ status: 403, data: { code: 'ZU_WEIT_WEG', entfernungMeter: 480 } }), { key: 'guth_ort_weit', werte: { meter: 480 } })
  // Ohne lesbare Entfernung: lieber der Text des Servers als "rund ? m".
  for (const m of [undefined, null, -3, 0, 1.5, '480']) {
    assert.equal(standortAbsage({ status: 403, data: { code: 'ZU_WEIT_WEG', entfernungMeter: m } }), null)
  }
  // Rolle, Filiale aus, alte Tagesgrenze (409) und alles andere: nicht der Standort.
  for (const a of [{ status: 403, data: { error: 'Filiale aus' } }, { status: 409, data: { code: 'TAGESGRENZE' } },
    { status: 400, data: { code: 'KEIN_STANDORT' } }, { status: 403, data: { code: 'toString' } }, { status: 0, data: null }, undefined]) {
    assert.equal(standortAbsage(a), null)
  }
})

test('Karte ersetzen: ohne Adresse oder Antwort ist der Ausgang unklar', () => {
  assert.equal(ersetzenAusgang({ status: 200, data: { url: 'https://x/g/karte/a' } }), 'ersetzt')
  for (const a of [{ status: 200, data: {} }, { status: 0 }, { status: 408 }, { status: 502 }]) assert.equal(ersetzenAusgang(a), 'unklar', a.status)
  for (const status of [400, 404, 409, 429]) assert.equal(ersetzenAusgang({ status, data: {} }), 'abgelehnt', status)
})

test('neuer Code nur beim Inhaber: am code erkannt, nicht am Status', () => {
  assert.equal(nurInhaber({ status: 409, data: { code: 'NUR_INHABER', error: 'x' } }), true)
  for (const a of [{ status: 409, data: { code: 'VERSCHENKT' } }, { status: 403, data: { code: 'NUR_INHABER' } }, { status: 0, data: null }, undefined]) assert.equal(nurInhaber(a), false)
  assert.equal(warVergeben('VERSCHENKT'), true)
  assert.equal(warVergeben('GESPERRT'), true)
  for (const x of ['OFFEN', null, undefined]) assert.equal(warVergeben(x), false)
})

test('Auffaelliges: nur was vorkam, aelteres Backend ohne Felder leer', () => {
  const stand = { auffaelligAb: '2026-12-09', auffaellig: [
    { geraet: 'Theke', ruecknahmen: 2, ruecknahmenCents: 1500, neueCodes: 0, neueCodesCents: 0, kartenlinks: 1 },
    { geraet: 'Dashboard', ruecknahmen: 0, ruecknahmenCents: 0, neueCodes: 1, neueCodesCents: 5000, kartenlinks: 0, ersetzteKarten: 2, ersetzteKartenCents: 4200, abmeldungen: 1 },
    { geraet: 'Leer', ruecknahmen: 0, ruecknahmenCents: 0, neueCodes: 0, neueCodesCents: 0, kartenlinks: 0 },
  ] }
  assert.deepEqual(auffaelligeGeraete(stand), [
    { geraet: 'Theke', teile: [['ruecknahmen', 2, 1500], ['kartenlinks', 1, 0]] },
    { geraet: 'Dashboard', teile: [['neueCodes', 1, 5000], ['ersetzteKarten', 2, 4200], ['abmeldungen', 1, 0]] },
  ])
  for (const x of [null, undefined, {}, { auffaellig: [] }, { ...stand, auffaelligAb: undefined }]) assert.deepEqual(auffaelligeGeraete(x), [])
  assert.equal(istAuffaellig({ auffaellig: ['RUECKNAHME'] }, 'RUECKNAHME'), true)
  assert.equal(istAuffaellig({ auffaellig: ['RUECKNAHME'] }, 'NEUER_CODE'), false)
  for (const x of [{}, null, { auffaellig: null }]) assert.equal(istAuffaellig(x, 'RUECKNAHME'), false)
})

test('Verlauf: jede Art des Servers hat in allen Sprachen einen Text', () => {
  for (const art of ['NEUER_CODE', 'KARTENLINK', 'KARTE_ERSETZT', 'GRENZE_GERAET', 'GRENZE_LADEN', 'GERAETE_ABGEMELDET', 'SPAETER_NEU']) {
    for (const lang of ['de', 'en', 'ar', 'tr']) assert.ok(guthaben[lang][ereignisText(art)], `${lang} ${art}`)
  }
  assert.equal(ereignisText('KARTE_ERSETZT'), 'guth_verlauf_KARTE_ERSETZT')
  assert.equal(ereignisText('SPAETER_NEU'), 'guth_verlauf_unbekannt')
})

test('Gutschein verkaufen: Name ist Pflicht, Knopf erst mit Betrag und Name', () => {
  assert.equal(verkaufBereit(2500, ''), false)
  assert.equal(verkaufBereit(2500, '   '), false)
  assert.equal(verkaufBereit(null, 'Anna'), false)
  assert.equal(verkaufBereit(2500, 'Anna'), true)
  assert.equal(verkaufBereit(2500, 'آنا شميت'), true)
  assert.equal(kundenName('  Anna   Schmidt \n'), 'Anna Schmidt')
  assert.equal(kundenName('x'.repeat(KUNDEN_NAME_MAX)), 'x'.repeat(40))
  assert.equal(kundenName('x'.repeat(KUNDEN_NAME_MAX + 1)), null)
  assert.equal(kundenName(undefined), null)
})

test('Gutschein verkaufen: Absage wegen des Namens in jeder Sprache', () => {
  for (const code of ['NAME_FEHLT', 'NAME_ZU_LANG', 'NAME_UNGUELTIG']) {
    const schluessel = nameFehler({ status: 400, data: { code } })
    assert.ok(schluessel, code)
    for (const lang of ['de', 'en', 'ar', 'tr']) assert.ok(guthaben[lang][schluessel], `${lang} ${code}`)
  }
  assert.equal(nameFehler({ status: 400, data: { code: 'ANDERS' } }), null)
  assert.equal(nameFehler({ status: 409, data: { code: 'NAME_FEHLT' } }), null)
  for (const lang of ['de', 'en', 'ar', 'tr']) {
    for (const k of ['guth_gs_name', 'guth_gs_name_ph', 'guth_gs_name_hinweis']) assert.ok(guthaben[lang][k], `${lang} ${k}`)
  }
})
