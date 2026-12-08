/**
 * Texte rund um das Konto des Ladens (Dezember 2026): CSV-Export der
 * Kundendaten und der Rahmen der Mitteilungen von Stampit (der Text selbst
 * kommt einsprachig vom Betreiber). Eigene Datei wie i18n.ausbau.js; in
 * i18n.js je Sprache per Spread eingemischt. Der i18n-Test prueft auch diese Schluessel.
 */
export const konto = {
  de: {
    kunden_export_title: 'Deine Kundendaten',
    kunden_export_text: 'Alle Kundenkarten als CSV-Datei für Excel oder dein Kassensystem. Bei einer Kette mit allen Filialen.',
    kunden_export_btn: 'Kundendaten exportieren (CSV)',
    kunden_export_laeuft: 'Export läuft...',
    kunden_export_hinweis: 'Die Datei enthält persönliche Daten deiner Kunden. Bewahre sie sicher auf. Werbung nur an Kunden mit „ja“ in der Spalte Werbe-Einwilligung.',
    kunden_export_fehler: 'Der Export hat nicht geklappt. Bitte versuch es noch einmal.',
    kunden_export_alt: 'Der Export ist gleich da. Der Server wird gerade aktualisiert, bitte versuch es in ein paar Minuten noch einmal.',
    mitteilung_wartung_title: 'Geplante Wartung',
    mitteilung_info_title: 'Mitteilung von Stampit',
    mitteilung_schliessen: 'Schließen',
  },
  en: {
    kunden_export_title: 'Your customer data',
    kunden_export_text: 'All customer cards as a CSV file for Excel or your POS system. For a chain, with all branches.',
    kunden_export_btn: 'Export customer data (CSV)',
    kunden_export_laeuft: 'Exporting...',
    kunden_export_hinweis: 'The file contains personal data of your customers. Keep it safe. Only send marketing to customers with "yes" in the marketing consent column.',
    kunden_export_fehler: 'The export did not work. Please try again.',
    kunden_export_alt: 'The export is almost ready. The server is being updated, please try again in a few minutes.',
    mitteilung_wartung_title: 'Scheduled maintenance',
    mitteilung_info_title: 'Message from Stampit',
    mitteilung_schliessen: 'Close',
  },
  ar: {
    kunden_export_title: 'بيانات عملائك',
    kunden_export_text: 'جميع بطاقات العملاء كملف CSV لبرنامج Excel أو نظام الكاشير. وللسلسلة مع جميع الفروع.',
    kunden_export_btn: 'تصدير بيانات العملاء (CSV)',
    kunden_export_laeuft: 'جارٍ التصدير...',
    kunden_export_hinweis: 'يحتوي الملف على بيانات شخصية لعملائك. احفظه بأمان. أرسل الإعلانات فقط للعملاء الذين لديهم «نعم» في عمود الموافقة على الإعلانات.',
    kunden_export_fehler: 'لم ينجح التصدير. يرجى المحاولة مرة أخرى.',
    kunden_export_alt: 'التصدير سيتوفر قريبًا. يتم تحديث الخادم الآن، يرجى المحاولة بعد بضع دقائق.',
    mitteilung_wartung_title: 'صيانة مجدولة',
    mitteilung_info_title: 'رسالة من Stampit',
    mitteilung_schliessen: 'إغلاق',
  },
  tr: {
    kunden_export_title: 'Müşteri verilerin',
    kunden_export_text: 'Tüm müşteri kartları Excel veya kasa sistemin için CSV dosyası olarak. Zincirde tüm şubelerle birlikte.',
    kunden_export_btn: 'Müşteri verilerini dışa aktar (CSV)',
    kunden_export_laeuft: 'Dışa aktarılıyor...',
    kunden_export_hinweis: 'Dosya müşterilerinin kişisel verilerini içerir. Güvenli sakla. Reklamı yalnızca pazarlama izni sütununda "evet" olan müşterilere gönder.',
    kunden_export_fehler: 'Dışa aktarma başarısız oldu. Lütfen tekrar dene.',
    kunden_export_alt: 'Dışa aktarma birazdan hazır. Sunucu şu anda güncelleniyor, lütfen birkaç dakika sonra tekrar dene.',
    mitteilung_wartung_title: 'Planlı bakım',
    mitteilung_info_title: "Stampit'ten mesaj",
    mitteilung_schliessen: 'Kapat',
  },
}
