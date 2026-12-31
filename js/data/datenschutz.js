// Datenschutz in der App (Baris 27.10.2026: Verantwortlicher als Platzhalter bis zur Firma).
// Entwurf, nicht anwaltlich geprüft – Grundlage: Code-Prüfung main (keine Server-Abrufe, kein Tracking), Doc „GastroCash Datenschutz-Entwurf“.
// Quelle Hosting: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages (Abruf 27.10.2026).
// Fehlt eine Sprache, zeigt die App Englisch. Seit Lauf 4 auch Türkisch und Arabisch.
const VERANTWORTLICH = { de: "Verantwortlich: wird vor dem Pilotstart ergänzt (Name und Anschrift).", en: "Controller: will be added before the pilot starts (name and address).",
  tr: "Sorumlu: pilot başlamadan önce eklenecek (ad ve adres).", ar: "المسؤول: يُضاف قبل بدء التجربة (الاسم والعنوان)." };
export const DATENSCHUTZ = {
  de: { titel: "Datenschutz", stand: "Entwurf, Stand 31.12.2026", abschnitte: [
    ["Kurz gesagt", "Deine Daten bleiben auf diesem Handy. GastroCash hat keinen eigenen Server und sieht deine Zahlen nicht."],
    ["Was gespeichert wird", "Laden-Name, Gerichte, Preise, Rezepte, Einkäufe, Umsätze, Müll, Kühl- und Putzlisten, Namen von Mitarbeitern (wenn du sie einträgst) und Fotos von Karte und Belegen – nur im Speicher dieses Handys. Schütze das Büro mit einem Büro-Code."],
    ["Zeki und deine Fragen", "Was du Zeki fragst und wie du in der Führung antwortest, speichert die App auf diesem Handy (höchstens 1.000 Einträge), damit Zeki später besser helfen kann. Nichts wird verschickt. Du kannst den Verlauf hier löschen."],
    ["Face ID / Fingerabdruck", "Die App nutzt die Entsperrung deines Handys. Gesicht oder Finger bleiben im Handy, die App bekommt nur ein „Ja“."],
    ["Fotos", "Karte und Belege werden auf dem Handy gelesen, nicht hochgeladen. Vom Beleg bleiben nur Artikel, Mengen, Preise, Händler und Datum."],
    ["Wenn du etwas verschickst", "Sicherungen, Listen für Amt, Steuerberater und Buchhalter und E-Mails verschickst du selbst – über dein Handy oder dein Mail-Programm. Dann gelten die Regeln des Dienstes, den du wählst. Sicherungen kannst du mit Passwort verschlüsseln."],
    ["Hosting", "Die App kommt über GitHub Pages (GitHub, Inc., USA). Beim Laden speichert GitHub laut eigener Angabe die IP-Adresse aus Sicherheitsgründen. Danach läuft die App offline. Ein Umzug auf einen Anbieter in Deutschland (Uberspace) ist vorbereitet, aber noch nicht aktiv."],
    ["Keine Cookies, kein Tracking", "Die App setzt keine Werbe- oder Analyse-Cookies."],
    ["Deine Rechte", "Du kannst jederzeit alles löschen: Einstellungen → „Alles löschen“. Beschweren kannst du dich bei einer Datenschutz-Aufsichtsbehörde, in Baden-Württemberg beim LfDI (baden-wuerttemberg.datenschutz.de)."],
  ], verantwortlich: VERANTWORTLICH.de, zekiLoeschen: "Zeki-Verlauf löschen", zekiGeloescht: "Zeki-Verlauf gelöscht", zekiLeer: "Kein Zeki-Verlauf gespeichert" },
  en: { titel: "Privacy", stand: "Draft, as of 31 Dec 2026", abschnitte: [
    ["In short", "Your data stays on this phone. GastroCash has no server of its own and does not see your numbers."],
    ["What is stored", "Shop name, dishes, prices, recipes, purchases, sales, waste, cooling and cleaning lists, staff names (if you enter them) and photos of menu and receipts – only in this phone's storage. Protect the office with an office code."],
    ["Zeki and your questions", "What you ask Zeki and how you answer in the tour is stored on this phone (at most 1,000 entries) so Zeki can help you better later. Nothing is sent. You can delete the history here."],
    ["Face ID / fingerprint", "The app uses your phone's unlock. Face or finger stay in the phone; the app only gets a “yes”."],
    ["Photos", "Menu and receipts are read on the phone, not uploaded. From a receipt only items, quantities, prices, supplier and date are kept."],
    ["When you send something", "Backups, lists for authorities, tax adviser and bookkeeper, and emails are sent by you – via your phone or your mail app. The rules of the service you choose then apply. Backups can be encrypted with a password."],
    ["Hosting", "The app is delivered via GitHub Pages (GitHub, Inc., USA). According to GitHub, the IP address is logged for security purposes when loading. After that the app runs offline. A move to a provider in Germany (Uberspace) is prepared but not active yet."],
    ["No cookies, no tracking", "The app sets no advertising or analytics cookies."],
    ["Your rights", "You can delete everything at any time: Settings → “Delete everything”. You can complain to a data protection authority; in Baden-Württemberg the LfDI (baden-wuerttemberg.datenschutz.de)."],
  ], verantwortlich: VERANTWORTLICH.en, zekiLoeschen: "Delete Zeki history", zekiGeloescht: "Zeki history deleted", zekiLeer: "No Zeki history stored" },
  // Lauf 4 (11.11.2026), P1 C3: Türkisch und Arabisch statt Englisch – KI-Übersetzung, ein Muttersprachler prüft gegen (wie bei den Rechtstexten).
  tr: { titel: "Gizlilik", stand: "Taslak, 31.12.2026 itibarıyla", abschnitte: [
    ["Kısaca", "Verilerin bu telefonda kalır. GastroCash'in kendi sunucusu yok ve rakamlarını görmez."],
    ["Ne kaydedilir", "Dükkan adı, yemekler, fiyatlar, tarifler, alışlar, ciro, çöp, soğutma ve temizlik listeleri, çalışan adları (girersen) ve menü ile fiş fotoğrafları – sadece bu telefonun hafızasında. Büroyu bir büro koduyla koru."],
    ["Zeki ve soruların", "Zeki'ye sorduklarını ve turdaki cevaplarını uygulama bu telefonda saklar (en fazla 1.000 kayıt), Zeki sonra daha iyi yardım etsin diye. Hiçbir şey gönderilmez. Geçmişi burada silebilirsin."],
    ["Face ID / parmak izi", "Uygulama telefonunun kilit açmasını kullanır. Yüz veya parmak telefonda kalır, uygulama sadece bir „evet“ alır."],
    ["Fotoğraflar", "Menü ve fişler telefonda okunur, yüklenmez. Fişten sadece ürün, miktar, fiyat, satıcı ve tarih kalır."],
    ["Bir şey gönderirsen", "Yedekleri, daire, mali müşavir ve muhasebeci listelerini ve e-postaları sen gönderirsin – telefonunla veya e-posta programınla. O zaman seçtiğin hizmetin kuralları geçerlidir. Yedekleri şifreyle koruyabilirsin."],
    ["Barındırma", "Uygulama GitHub Pages (GitHub, Inc., ABD) üzerinden gelir. GitHub kendi açıklamasına göre yüklemede güvenlik için IP adresini kaydeder. Sonra uygulama çevrimdışı çalışır. Almanya’daki bir sağlayıcıya (Uberspace) taşınma hazır, ama henüz etkin değil."],
    ["Çerez yok, takip yok", "Uygulama reklam veya analiz çerezi kullanmaz."],
    ["Hakların", "Her şeyi istediğin zaman silebilirsin: Ayarlar → „Her şeyi sil“. Bir veri koruma denetim makamına şikâyet edebilirsin; Baden-Württemberg'de LfDI (baden-wuerttemberg.datenschutz.de)."],
  ], verantwortlich: VERANTWORTLICH.tr, zekiLoeschen: "Zeki geçmişini sil", zekiGeloescht: "Zeki geçmişi silindi", zekiLeer: "Kayıtlı Zeki geçmişi yok" },
  ar: { titel: "الخصوصية", stand: "مسودة، بتاريخ 31.12.2026", abschnitte: [
    ["باختصار", "بياناتك تبقى على هذا الهاتف. ليس لـ GastroCash خادم خاص ولا يرى أرقامك."],
    ["ما الذي يُحفظ", "اسم المحل والأطباق والأسعار والوصفات والمشتريات والمبيعات والهدر وقوائم التبريد والتنظيف وأسماء الموظفين (إن أدخلتها) وصور القائمة والفواتير – فقط في ذاكرة هذا الهاتف. احمِ المكتب برمز المكتب."],
    ["زكي وأسئلتك", "ما تسأله لزكي وإجاباتك في الجولة يحفظها التطبيق على هذا الهاتف (1.000 إدخال كحد أقصى) ليساعدك زكي لاحقًا بشكل أفضل. لا يُرسل شيء. يمكنك حذف السجل هنا."],
    ["Face ID / البصمة", "يستخدم التطبيق فتح قفل هاتفك. الوجه أو الإصبع يبقيان في الهاتف، والتطبيق يحصل فقط على „نعم“."],
    ["الصور", "تُقرأ القائمة والفواتير على الهاتف ولا تُرفع. من الفاتورة يبقى فقط الصنف والكمية والسعر والمورد والتاريخ."],
    ["عندما ترسل شيئًا", "النسخ الاحتياطية وقوائم الدائرة والمستشار الضريبي والمحاسب والرسائل ترسلها أنت – عبر هاتفك أو برنامج البريد. عندها تسري قواعد الخدمة التي تختارها. يمكنك تشفير النسخ الاحتياطية بكلمة مرور."],
    ["الاستضافة", "يأتي التطبيق عبر GitHub Pages (GitHub, Inc.، الولايات المتحدة). بحسب GitHub يُسجَّل عنوان IP عند التحميل لأسباب أمنية. بعد ذلك يعمل التطبيق دون إنترنت. الانتقال إلى مزوّد في ألمانيا (Uberspace) جاهز لكنه غير مفعّل بعد."],
    ["لا ملفات تعريف ارتباط، لا تتبّع", "لا يضع التطبيق ملفات تعريف ارتباط إعلانية أو تحليلية."],
    ["حقوقك", "يمكنك حذف كل شيء في أي وقت: الإعدادات ← „احذف كل شيء“. يمكنك الشكوى لدى جهة رقابة حماية البيانات؛ في بادن-فورتمبيرغ لدى LfDI (baden-wuerttemberg.datenschutz.de)."],
  ], verantwortlich: VERANTWORTLICH.ar, zekiLoeschen: "احذف سجل زكي", zekiGeloescht: "تم حذف سجل زكي", zekiLeer: "لا يوجد سجل لزكي" },
};
export const datenschutzText = (sprache) => DATENSCHUTZ[sprache] || DATENSCHUTZ.en;

// Impressum (31.12.2026, Baris: Platzhalter, die App wird noch nicht öffentlich beworben). Anbieterangaben trägt Baris vor dem Pilotstart ein –
// im öffentlichen Repo stehen bis dahin weder Name noch Anschrift. Entwurf, nicht anwaltlich geprüft. Fehlt eine Sprache, zeigt die App Englisch.
export const IMPRESSUM = {
  de: { titel: "Impressum", stand: "Platzhalter, Stand 31.12.2026", zeilen: ["Anbieter: wird vor dem Pilotstart ergänzt (Name, Anschrift, Kontakt).", "GastroCash ist noch im Test und wird nicht öffentlich angeboten.", "Die App gibt allgemeine Hinweise. Sie ersetzt keinen Steuerberater und keinen Anwalt."] },
  en: { titel: "Legal notice", stand: "Placeholder, as of 31 Dec 2026", zeilen: ["Provider: will be added before the pilot starts (name, address, contact).", "GastroCash is still in testing and is not offered to the public.", "The app gives general hints. It does not replace a tax adviser or a lawyer."] },
  tr: { titel: "Künye", stand: "Yer tutucu, 31.12.2026 itibarıyla", zeilen: ["Sağlayıcı: pilot başlamadan önce eklenecek (ad, adres, iletişim).", "GastroCash hâlâ test aşamasında ve herkese açık sunulmuyor.", "Uygulama genel bilgiler verir. Mali müşavirin ya da avukatın yerini tutmaz."] },
  ar: { titel: "بيانات الناشر", stand: "نص مؤقت، بتاريخ 31.12.2026", zeilen: ["المزوّد: يُضاف قبل بدء التجربة (الاسم والعنوان ووسيلة الاتصال).", "GastroCash ما زال قيد الاختبار وغير معروض للعموم.", "التطبيق يعطي ملاحظات عامة. لا يغني عن مستشار الضرائب ولا عن المحامي."] },
};
export const impressumText = (sprache) => IMPRESSUM[sprache] || IMPRESSUM.en;
