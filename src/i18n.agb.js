/**
 * Texte zur AGB-Zustimmung (Dialog nach dem Login, Footer-Link). Eigene
 * Datei wie i18n.kette.js; in i18n.js je Sprache per Spread eingemischt.
 * Der i18n-Test prueft auch diese Schluessel. Die AGB selbst gibt es nur
 * auf Deutsch (src/legal/agb.de.js).
 */
export const agb = {
  de: {
    agb_dialog_titel: 'Unsere AGB',
    agb_dialog_text: 'Bevor es weitergeht: Bitte lies unsere Allgemeinen Geschäftsbedingungen und stimme ihnen zu. Sie gelten für deinen Laden.',
    agb_dialog_text_neu: 'Unsere AGB haben sich geändert. Bitte lies die neue Fassung und stimme ihr zu.',
    agb_dialog_link: 'AGB lesen (öffnet in neuem Tab)',
    agb_dialog_haken: 'Ich habe die AGB gelesen und stimme zu',
    agb_dialog_weiter: 'Weiter',
    agb_dialog_speichert: 'Wird gespeichert…',
    agb_dialog_fehler: 'Das hat nicht geklappt. Bitte versuch es noch einmal.',
    lp_foot_agb: 'AGB',
  },
  en: {
    agb_dialog_titel: 'Our terms and conditions',
    agb_dialog_text: 'Before you continue: please read our terms and conditions and accept them. They apply to your shop.',
    agb_dialog_text_neu: 'Our terms and conditions have changed. Please read the new version and accept it.',
    agb_dialog_link: 'Read the terms (opens in a new tab)',
    agb_dialog_haken: 'I have read the terms and conditions and agree to them',
    agb_dialog_weiter: 'Continue',
    agb_dialog_speichert: 'Saving…',
    agb_dialog_fehler: 'That did not work. Please try again.',
    lp_foot_agb: 'Terms',
  },
  ar: {
    agb_dialog_titel: 'الشروط والأحكام العامة',
    agb_dialog_text: 'قبل المتابعة: يرجى قراءة الشروط والأحكام العامة والموافقة عليها. فهي تسري على متجرك.',
    agb_dialog_text_neu: 'تغيّرت الشروط والأحكام العامة. يرجى قراءة النسخة الجديدة والموافقة عليها.',
    agb_dialog_link: 'قراءة الشروط (تُفتح في علامة تبويب جديدة)',
    agb_dialog_haken: 'لقد قرأت الشروط والأحكام العامة وأوافق عليها',
    agb_dialog_weiter: 'متابعة',
    agb_dialog_speichert: 'جارٍ الحفظ…',
    agb_dialog_fehler: 'لم ينجح ذلك. يرجى المحاولة مرة أخرى.',
    lp_foot_agb: 'الشروط والأحكام',
  },
  tr: {
    agb_dialog_titel: 'Genel İş Koşullarımız',
    agb_dialog_text: 'Devam etmeden önce: Lütfen Genel İş Koşullarımızı okuyup onaylayın. Bunlar işletmeniz için geçerlidir.',
    agb_dialog_text_neu: 'Genel İş Koşullarımız değişti. Lütfen yeni metni okuyup onaylayın.',
    agb_dialog_link: 'Koşulları oku (yeni sekmede açılır)',
    agb_dialog_haken: 'Genel İş Koşullarını okudum ve kabul ediyorum',
    agb_dialog_weiter: 'Devam',
    agb_dialog_speichert: 'Kaydediliyor…',
    agb_dialog_fehler: 'Bu işe yaramadı. Lütfen tekrar deneyin.',
    lp_foot_agb: 'Koşullar',
  },
}
