/**
 * Texte der Laden-App (Dezember 2026): Konto loeschen, App-Modus, nativer
 * Scanner, Offline-Anzeige. Eigene Datei wie i18n.kette.js; in i18n.js je
 * Sprache per Spread eingemischt. Der i18n-Test prueft auch diese Schluessel.
 * Spaetere Aufgaben haengen hier an - nie zwei gleichzeitig (Konflikte).
 */
export const app = {
  de: {
    konto_loeschen_title: 'Konto löschen',
    konto_loeschen_text: 'Löscht deinen Laden bei Stampit. Der Laden wird sofort gesperrt: Scanner und Nachrichten gehen nicht mehr, deine Kunden können keine Stempel mehr sammeln und ihre Karten im Wallet funktionieren nicht mehr. Nach 30 Tagen löschen wir alle Daten endgültig: Karten, Kunden, Stempel und Mitarbeiter-Geräte.',
    konto_loeschen_abo: 'Dein Abo wird sofort gekündigt, es wird nichts mehr abgebucht.',
    konto_loeschen_satz_label: 'Zum Bestätigen tippe: {satz}',
    konto_loeschen_btn: 'Konto endgültig löschen',
    konto_loeschen_laeuft: 'Wird gelöscht…',
    konto_loeschen_fehler: 'Das hat nicht geklappt. Bitte versuch es noch einmal oder schreib an info@stampit-app.de.',
    konto_loeschen_ok: 'Dein Konto ist gesperrt und wird am {datum} gelöscht. Wir haben dir eine Bestätigung per Mail geschickt.',
    konto_loeschen_beantragt: 'Dein Konto wird am {datum} gelöscht. War das ein Versehen? Schreib bis dahin an info@stampit-app.de.',
    konto_loeschen_dash_title: 'Dein Konto wird gelöscht',
  },
  en: {
    konto_loeschen_title: 'Delete account',
    konto_loeschen_text: 'Deletes your shop from Stampit. The shop is locked immediately: the scanner and messages stop working, your customers can no longer collect stamps and their wallet cards stop working. After 30 days we delete all data for good: cards, customers, stamps and staff devices.',
    konto_loeschen_abo: 'Your subscription is cancelled immediately, nothing more will be charged.',
    konto_loeschen_satz_label: 'To confirm, type: {satz}',
    konto_loeschen_btn: 'Delete account for good',
    konto_loeschen_laeuft: 'Deleting…',
    konto_loeschen_fehler: 'That did not work. Please try again or write to info@stampit-app.de.',
    konto_loeschen_ok: 'Your account is locked and will be deleted on {datum}. We have sent you a confirmation by email.',
    konto_loeschen_beantragt: 'Your account will be deleted on {datum}. Was this a mistake? Write to info@stampit-app.de before then.',
    konto_loeschen_dash_title: 'Your account is being deleted',
  },
  ar: {
    konto_loeschen_title: 'حذف الحساب',
    konto_loeschen_text: 'يحذف متجرك من Stampit. يُقفل المتجر فورًا: لن يعمل الماسح ولا الرسائل، ولن يتمكن عملاؤك من جمع الأختام، ولن تعمل بطاقاتهم في المحفظة. بعد 30 يومًا نحذف كل البيانات نهائيًا: البطاقات والعملاء والأختام وأجهزة الموظفين.',
    konto_loeschen_abo: 'يُلغى اشتراكك فورًا ولن يُخصم أي مبلغ بعد ذلك.',
    konto_loeschen_satz_label: 'للتأكيد اكتب: {satz}',
    konto_loeschen_btn: 'حذف الحساب نهائيًا',
    konto_loeschen_laeuft: 'جارٍ الحذف…',
    konto_loeschen_fehler: 'لم ينجح ذلك. حاول مرة أخرى أو راسلنا على info@stampit-app.de.',
    konto_loeschen_ok: 'تم قفل حسابك وسيُحذف في {datum}. أرسلنا لك تأكيدًا بالبريد الإلكتروني.',
    konto_loeschen_beantragt: 'سيُحذف حسابك في {datum}. هل كان ذلك خطأ؟ راسلنا قبل ذلك على info@stampit-app.de.',
    konto_loeschen_dash_title: 'سيتم حذف حسابك',
  },
  tr: {
    konto_loeschen_title: 'Hesabı sil',
    konto_loeschen_text: 'Mağazanı Stampit\'ten siler. Mağaza hemen kilitlenir: tarayıcı ve mesajlar çalışmaz, müşterilerin damga toplayamaz ve Wallet\'taki kartları çalışmaz. 30 gün sonra tüm verileri kalıcı olarak sileriz: kartlar, müşteriler, damgalar ve çalışan cihazları.',
    konto_loeschen_abo: 'Aboneliğin hemen iptal edilir, artık hiçbir ödeme çekilmez.',
    konto_loeschen_satz_label: 'Onaylamak için yaz: {satz}',
    konto_loeschen_btn: 'Hesabı kalıcı olarak sil',
    konto_loeschen_laeuft: 'Siliniyor…',
    konto_loeschen_fehler: 'Olmadı. Lütfen tekrar dene veya info@stampit-app.de adresine yaz.',
    konto_loeschen_ok: 'Hesabın kilitlendi ve {datum} tarihinde silinecek. Sana e-posta ile onay gönderdik.',
    konto_loeschen_beantragt: 'Hesabın {datum} tarihinde silinecek. Yanlışlıkla mı oldu? O zamana kadar info@stampit-app.de adresine yaz.',
    konto_loeschen_dash_title: 'Hesabın siliniyor',
  },
}
