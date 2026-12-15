import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { translations } from '../i18n.js'
import { hakenText } from './anmeldung.js'
import {
  FASSUNGEN, fassungenPassen, agbDialogNoetig, agbAngabenNoetig, agbZustimmungBody, agbSeiteInKraft,
  agbNeueFassung, avvLadenZeilen, zustimmungScharf,
} from './agb.js'

/**
 * Zustimmung zu AGB und AVV (Rechtspruefung Frage 3, 4, 27).
 *
 * Das Backend speichert als Nachweis den Haken-Text, den der Laden gesehen
 * hat (ZustimmungTexte.java). Die Saetze stehen hier ausgeschrieben, genau
 * wie in ZustimmungTexteTest im Backend - aendert jemand nur eine Seite,
 * stuende im Nachweis ein anderer Text als auf dem Bildschirm.
 */

const BACKEND = {
  anmeldung: {
    de: 'Ich stimme den AGB und dem Vertrag zur Auftragsverarbeitung (AVV) zu. Vertragssprache ist Deutsch, beide Texte gibt es nur auf Deutsch.',
    en: 'I agree to the terms and conditions and the data processing agreement (AVV). The contract language is German, both texts are only available in German.',
    ar: 'أوافق على الشروط والأحكام العامة واتفاقية معالجة البيانات (AVV). لغة العقد هي الألمانية، والنصّان متوفران بالألمانية فقط.',
    tr: 'Genel İş Koşulları ile Veri İşleme Sözleşmesi (AVV) metnini kabul ediyorum. Sözleşme dili Almancadır, iki metin de yalnızca Almanca olarak mevcuttur.',
  },
  unternehmer: {
    de: 'Ich melde meinen Laden als Unternehmer an, nicht als Privatperson.',
    en: 'I am registering my shop as a business, not as a private individual.',
    ar: 'أسجّل متجري بصفتي تاجرًا، وليس بصفتي شخصًا عاديًا.',
    tr: 'İşletmemi özel kişi olarak değil, girişimci olarak kaydediyorum.',
  },
  dialog: {
    de: 'Ich stimme den AGB und dem Vertrag zur Auftragsverarbeitung (AVV) zu. Sie gelten ab heute für meinen Laden.',
    en: 'I agree to the terms and conditions and the data processing agreement (AVV). They apply to my shop from today.',
    ar: 'أوافق على الشروط والأحكام العامة واتفاقية معالجة البيانات (AVV). وتسري على متجري اعتبارًا من اليوم.',
    tr: 'Genel İş Koşulları ile Veri İşleme Sözleşmesi (AVV) metnini kabul ediyorum. Bugünden itibaren işletmem için geçerlidir.',
  },
}

const angezeigt = (lang, key) => hakenText(translations[lang][key], l => translations[lang][`anm_zustimmung_${l}`])

test('Haken-Saetze: angezeigt genau wie im Nachweis des Backends, alle vier Sprachen', () => {
  for (const lang of ['de', 'en', 'ar', 'tr']) {
    assert.equal(angezeigt(lang, 'anm_zustimmung'), BACKEND.anmeldung[lang], `${lang} Anmeldung`)
    assert.equal(translations[lang].zust_unternehmer, BACKEND.unternehmer[lang], `${lang} Unternehmer`)
    assert.equal(angezeigt(lang, 'agb_dialog_haken'), BACKEND.dialog[lang], `${lang} Dialog`)
  }
})

test('Sichtbar "Nur für Unternehmen" (Frage 27)', () => {
  assert.equal(translations.de.zust_nur_unternehmen, 'Nur für Unternehmen')
})

const F = { agb: '2027-01', avv: '2027-01-avv' }

test('Fassungen passen nur, wenn beide gesetzt und gleich sind', () => {
  assert.equal(fassungenPassen({ agbVersion: '2027-01', avvVersion: '2027-01-avv' }, F), true)
  // me.agb nennt die AGB-Fassung "version"
  assert.equal(fassungenPassen({ version: '2027-01', avvVersion: '2027-01-avv' }, F), true)
  assert.equal(fassungenPassen({ agbVersion: '2027-01', avvVersion: '2026-12' }, F), false)
  assert.equal(fassungenPassen({ agbVersion: '2027-01' }, F), false)
  assert.equal(fassungenPassen(null, F), false)
  // Entwurf auf der Website: nie, auch wenn das Backend leere Kennungen schickt.
  assert.equal(fassungenPassen({ agbVersion: null, avvVersion: null }, { agb: null, avv: null }), false)
  assert.equal(fassungenPassen({ agbVersion: '', avvVersion: '' }, { agb: '', avv: '' }), false)
})

/**
 * Punkt 4 der Aufgabe: solange AGB_FASSUNG oder AVV_FASSUNG null ist
 * (Entwurf), gibt es keinen Haken und keinen Dialog - egal was das Backend
 * meldet. Wird eine Fassung gesetzt, faellt dieser Test weg (if).
 */
test('Solange eine Fassung Entwurf ist, kein Dialog und keine Zustimmung', () => {
  if (FASSUNGEN.agb != null && FASSUNGEN.avv != null) return
  const me = { agb: { zustimmungNoetig: true, version: '2027-01', avvVersion: '2027-01-avv' } }
  assert.equal(agbDialogNoetig(me), false)
  assert.equal(fassungenPassen({ agbVersion: FASSUNGEN.agb, avvVersion: FASSUNGEN.avv }), false)
})

test('Profil-Abschnitt "Angaben für den Vertrag" erst, wenn beide Fassungen gesetzt sind', () => {
  assert.equal(zustimmungScharf({ agb: null, avv: null }), false)
  assert.equal(zustimmungScharf({ agb: '2027-01', avv: null }), false)
  assert.equal(zustimmungScharf({ agb: '2027-01', avv: '2027-01-avv' }), true)
  // Heute (beide null): Bestandslaeden sehen nichts Neues.
  if (FASSUNGEN.agb == null || FASSUNGEN.avv == null) assert.equal(zustimmungScharf(), false)
  const profil = readFileSync(new URL('../pages/Profil.jsx', import.meta.url), 'utf8')
  assert.match(profil, /zustimmungScharf\(\) && 'inhaber' in shop && <Vertragsangaben /)
})

test('Dialog: falsche AVV-Fassung oder aelteres Backend ohne AVV = kein Dialog', () => {
  const me = avv => ({ agb: { zustimmungNoetig: true, version: '2027-01', avvVersion: avv } })
  assert.equal(agbDialogNoetig(me('2027-01-avv'), { fassungen: F }), true)
  assert.equal(agbDialogNoetig(me('2026-12'), { fassungen: F }), false)
  assert.equal(agbDialogNoetig(me(undefined), { fassungen: F }), false)
})

test('Dialog fragt Inhaber und Anschrift nur, wenn sie fehlen', () => {
  assert.equal(agbAngabenNoetig({ agb: { angabenFehlen: true } }), true)
  assert.equal(agbAngabenNoetig({ agb: { angabenFehlen: false } }), false)
  assert.equal(agbAngabenNoetig({ agb: {} }), false)
})

test('Dialog-Body: beide Fassungen und Sprache, Angaben nur wenn abgefragt', () => {
  const me = { agb: { version: '2027-01', avvVersion: '2027-01-avv' } }
  assert.deepEqual(agbZustimmungBody(me, 'tr', null, true),
    { version: '2027-01', avvVersion: '2027-01-avv', language: 'tr', unternehmer: true })
  assert.deepEqual(agbZustimmungBody(me, 'de', { inhaber: ' Ali Yilmaz ', strasse: 'Weg 1 ', plz: '10115', ort: 'Berlin' }, true), {
    version: '2027-01', avvVersion: '2027-01-avv', language: 'de', unternehmer: true,
    inhaber: 'Ali Yilmaz', strasse: 'Weg 1', plz: '10115', ort: 'Berlin',
  })
  // Ohne Haken (oder alter Aufruf): unternehmer false, das Backend sagt dann 400.
  assert.equal(agbZustimmungBody(me, 'de', null).unternehmer, false)
})

test('Neue Fassung: auch eine geaenderte AVV-Fassung zaehlt', () => {
  assert.equal(agbNeueFassung({ agb: { version: '2027-01', akzeptierteVersion: '2027-01',
    avvVersion: '2027-07-avv', akzeptierteAvvVersion: '2027-01-avv' } }), true)
  assert.equal(agbNeueFassung({ agb: { version: '2027-01', akzeptierteVersion: '2027-01',
    avvVersion: '2027-01-avv', akzeptierteAvvVersion: null } }), false)
})

test('/agb in Kraft nur mit Backend-Fassung UND Fassung im Text', () => {
  assert.equal(agbSeiteInKraft({ inKraft: true, version: '2027-01' }, '2027-01'), true)
  assert.equal(agbSeiteInKraft({ inKraft: true, version: '2027-01' }, null), false)
  assert.equal(agbSeiteInKraft({ inKraft: false }, '2027-01'), false)
})

test('AVV-Seite: eingeloggt die Angaben des Ladens, sonst Platzhalter', () => {
  assert.deepEqual(avvLadenZeilen(null), { name: '[Name des Ladens]', inhaber: '[Inhaber]', adresse: '[Anschrift]' })
  assert.deepEqual(avvLadenZeilen({ name: 'Café Sonne', inhaber: 'Ali Yilmaz', adresse: 'Weg 1, 10115 Berlin' }),
    { name: 'Café Sonne', inhaber: 'Ali Yilmaz', adresse: 'Weg 1, 10115 Berlin' })
  assert.deepEqual(avvLadenZeilen({ name: 'Café Sonne', inhaber: null, adresse: ' ' }),
    { name: 'Café Sonne', inhaber: '[Inhaber]', adresse: '[Anschrift]' })
})

test('Dialog nach dem Login: eigener Pflicht-Haken "als Unternehmer" (Frage 27)', () => {
  const dialog = readFileSync(new URL('../components/AgbDialog.jsx', import.meta.url), 'utf8')
  assert.match(dialog, /<UnternehmerHaken id="agb-unternehmer" checked=\{unternehmer\} onChange=\{setUnternehmer\} \/>/)
  // Weiter erst mit beiden Haken, und beide gehen ans Backend.
  assert.match(dialog, /const bereit = haken && unternehmer/)
  assert.match(dialog, /disabled=\{!bereit \|\| sendet\}/)
  assert.match(dialog, /agbZustimmungBody\(me, lang, mitAngaben \? angaben : null, unternehmer\)/)
  // Der Dialog zeigt denselben Satz wie die Anmeldung, das Backend speichert ihn mit.
  assert.match(readFileSync(new URL('../components/ZustimmungHaken.jsx', import.meta.url), 'utf8'), /t\('zust_unternehmer'\)/)
})
