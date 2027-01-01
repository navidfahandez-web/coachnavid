// Languages a player can choose for the analysis (upload form, homepage, report, PDF).
// en = name used for the AI and for Navid, own = name the player sees.
import { REPORT_LABELS } from './report.js';

export const LANGUAGES = {
  en: { en: 'English', own: 'English', locale: 'en-GB' },
  es: { en: 'Spanish', own: 'Español', locale: 'es-ES' },
  ar: { en: 'Arabic', own: 'العربية', locale: 'ar-AE', rtl: true },
  lt: { en: 'Lithuanian', own: 'Lietuvių', locale: 'lt-LT' },
  fr: { en: 'French', own: 'Français', locale: 'fr-FR' },
  it: { en: 'Italian', own: 'Italiano', locale: 'it-IT' },
  pt: { en: 'Portuguese', own: 'Português', locale: 'pt-PT' },
  de: { en: 'German', own: 'Deutsch', locale: 'de-DE' },
  nl: { en: 'Dutch', own: 'Nederlands', locale: 'nl-NL' },
  sv: { en: 'Swedish', own: 'Svenska', locale: 'sv-SE' },
  pl: { en: 'Polish', own: 'Polski', locale: 'pl-PL' },
  ru: { en: 'Russian', own: 'Русский', locale: 'ru-RU' },
  tr: { en: 'Turkish', own: 'Türkçe', locale: 'tr-TR' },
  hi: { en: 'Hindi', own: 'हिन्दी', locale: 'hi-IN' },
};
export const isLanguage = (l) => Object.hasOwn(LANGUAGES, l ?? '');
export const languageName = (l) => (LANGUAGES[l] ?? LANGUAGES.en).en;
export const localeOf = (l) => (LANGUAGES[l] ?? LANGUAGES.en).locale;
export const dirOf = (l) => (LANGUAGES[l]?.rtl ? 'rtl' : 'ltr');

// Report headings, in this order. English and Lithuanian live in report.js; what is not listed here
// (scorecard, 3-week plan: Match Report only) stays in English for the other languages.
const KEYS = ['report', 'for', 'by', 'summary', 'strengths', 'errors', 'fix', 'drill', 'watch', 'whatHappens', 'voice', 'video', 'closing', 'pdf', 'history', 'book',
  'progress', 'progressCta', 'coach', 'coachIntro', 'moment', 'mistake', 'cue', 'send', 'share', 'copy', 'copied', 'phases', 'coachMsg', 'ready'];
const ROWS = {
  es: ['Análisis de vídeo', 'para', 'por Coach Navid Fahandezh · Director técnico, Padel Beast', 'Resumen', 'Lo que haces bien', 'Errores clave', 'La corrección', 'Ejercicio', 'Ver', 'Qué ocurre', 'Nota de voz de Navid', 'Tu vídeo', 'Mensaje final', 'Descargar PDF', 'Tus informes anteriores', 'Reservar una clase con Navid',
    'Sigue tu progreso en todos tus informes', 'Ver tu progreso →', 'Para tu entrenador', '¿Entrenas con alguien? Envíale este informe: aquí están tus prioridades de un vistazo.', 'Momento', 'Qué corregir', 'La clave', 'Enviar a mi entrenador por WhatsApp', 'Compartir informe', 'Copiar enlace', 'Enlace copiado ✓', 'Tu golpe, fase a fase',
    '¡Hola, coach! Aquí está mi análisis de vídeo de pádel de Coach Navid (Padel Beast): {url}\nMis prioridades: {list}', '¡Hola, {name}! 🎥 Tu análisis de vídeo {kind} está listo:\n{url}\n\nSi tienes alguna pregunta, responde aquí. Coach Navid'],
  ar: ['تحليل الفيديو', 'إلى', 'إعداد المدرب نافيد فهندژ · المدير الفني، Padel Beast', 'الملخص', 'نقاط قوتك', 'الأخطاء الرئيسية', 'التصحيح', 'التمرين', 'شاهد', 'ماذا يحدث', 'رسالة صوتية من نافيد', 'الفيديو الخاص بك', 'كلمة أخيرة', 'تحميل PDF', 'تقاريرك السابقة', 'احجز درسًا مع نافيد',
    'تابع تقدمك في جميع تقاريرك', 'شاهد تقدمك', 'إلى مدربك', 'هل تتدرب مع مدرب؟ أرسل له هذا التقرير، فهذه أولوياتك باختصار.', 'اللحظة', 'ما يجب تصحيحه', 'التوجيه', 'أرسل إلى مدربي عبر واتساب', 'مشاركة التقرير', 'نسخ الرابط', 'تم نسخ الرابط ✓', 'ضربتك مرحلة بمرحلة',
    'مرحبًا يا مدرب! هذا تحليل فيديو البادل الخاص بي من المدرب نافيد (Padel Beast): {url}\nأولوياتي: {list}', 'مرحبًا {name}! 🎥 تحليل الفيديو {kind} جاهز:\n{url}\n\nلأي سؤال، يمكنك الرد هنا. المدرب نافيد'],
  fr: ['Analyse vidéo', 'pour', 'par Coach Navid Fahandezh · Directeur technique, Padel Beast', 'Résumé', 'Vos points forts', 'Erreurs principales', 'La correction', 'Exercice', 'Voir', 'Ce qui se passe', 'Note vocale de Navid', 'Votre vidéo', 'Le mot de la fin', 'Télécharger le PDF', 'Vos rapports précédents', 'Réserver un cours avec Navid',
    'Suivez vos progrès dans tous vos rapports', 'Voir vos progrès →', 'Pour votre coach', 'Vous avez un coach ? Envoyez-lui ce rapport : voici vos priorités en un coup d’œil.', 'Moment', 'À corriger', 'La consigne', 'Envoyer à mon coach sur WhatsApp', 'Partager le rapport', 'Copier le lien', 'Lien copié ✓', 'Votre coup, phase par phase',
    'Bonjour coach ! Voici mon analyse vidéo de padel par Coach Navid (Padel Beast) : {url}\nMes priorités : {list}', 'Bonjour {name} ! 🎥 Votre analyse vidéo {kind} est prête :\n{url}\n\nPour toute question, répondez ici. Coach Navid'],
  it: ['Analisi video', 'per', 'di Coach Navid Fahandezh · Direttore tecnico, Padel Beast', 'Riepilogo', 'Cosa fai bene', 'Errori principali', 'La correzione', 'Esercizio', 'Guarda', 'Cosa succede', 'Nota vocale di Navid', 'Il tuo video', 'Messaggio finale', 'Scarica il PDF', 'I tuoi report precedenti', 'Prenota una lezione con Navid',
    'Segui i tuoi progressi in tutti i report', 'Vedi i tuoi progressi →', 'Per il tuo allenatore', 'Hai un allenatore? Mandagli questo report: ecco le tue priorità in breve.', 'Momento', 'Cosa correggere', 'L’indicazione', 'Invia al mio allenatore su WhatsApp', 'Condividi il report', 'Copia il link', 'Link copiato ✓', 'Il tuo colpo, fase per fase',
    'Ciao coach! Ecco la mia analisi video di padel di Coach Navid (Padel Beast): {url}\nLe mie priorità: {list}', 'Ciao {name}! 🎥 La tua analisi video {kind} è pronta:\n{url}\n\nPer qualsiasi domanda, rispondi qui. Coach Navid'],
  pt: ['Análise de vídeo', 'para', 'por Coach Navid Fahandezh · Diretor técnico, Padel Beast', 'Resumo', 'O que faz bem', 'Erros principais', 'A correção', 'Exercício', 'Ver', 'O que acontece', 'Nota de voz do Navid', 'O seu vídeo', 'Mensagem final', 'Descarregar PDF', 'Os seus relatórios anteriores', 'Marcar uma aula com o Navid',
    'Acompanhe o seu progresso em todos os relatórios', 'Ver o seu progresso →', 'Para o seu treinador', 'Treina com alguém? Envie-lhe este relatório: aqui estão as suas prioridades num relance.', 'Momento', 'O que corrigir', 'A dica', 'Enviar ao meu treinador por WhatsApp', 'Partilhar relatório', 'Copiar ligação', 'Ligação copiada ✓', 'A sua pancada, fase a fase',
    'Olá, treinador! Aqui está a minha análise de vídeo de padel do Coach Navid (Padel Beast): {url}\nAs minhas prioridades: {list}', 'Olá, {name}! 🎥 A sua análise de vídeo {kind} está pronta:\n{url}\n\nSe tiver alguma pergunta, responda aqui. Coach Navid'],
  de: ['Videoanalyse', 'für', 'von Coach Navid Fahandezh · Technischer Direktor, Padel Beast', 'Zusammenfassung', 'Das machst du gut', 'Wichtigste Fehler', 'Die Korrektur', 'Übung', 'Ansehen', 'Was passiert', 'Sprachnachricht von Navid', 'Dein Video', 'Schlusswort', 'PDF herunterladen', 'Deine früheren Berichte', 'Stunde bei Navid buchen',
    'Verfolge deinen Fortschritt über alle Berichte', 'Deinen Fortschritt ansehen →', 'Für deinen Trainer', 'Du trainierst mit einem Trainer? Schick ihm diesen Bericht: deine Prioritäten auf einen Blick.', 'Moment', 'Was zu korrigieren ist', 'Der Hinweis', 'Per WhatsApp an meinen Trainer senden', 'Bericht teilen', 'Link kopieren', 'Link kopiert ✓', 'Dein Schlag, Phase für Phase',
    'Hallo Coach! Hier ist meine Padel-Videoanalyse von Coach Navid (Padel Beast): {url}\nMeine Prioritäten: {list}', 'Hallo {name}! 🎥 Deine Videoanalyse {kind} ist fertig:\n{url}\n\nBei Fragen antworte einfach hier. Coach Navid'],
  nl: ['Videoanalyse', 'voor', 'door Coach Navid Fahandezh · Technisch directeur, Padel Beast', 'Samenvatting', 'Wat je goed doet', 'Belangrijkste fouten', 'De correctie', 'Oefening', 'Bekijk', 'Wat er gebeurt', 'Spraakbericht van Navid', 'Je video', 'Tot slot', 'PDF downloaden', 'Je eerdere rapporten', 'Boek een les met Navid',
    'Volg je vooruitgang in al je rapporten', 'Bekijk je vooruitgang →', 'Voor je coach', 'Train je met een coach? Stuur dit rapport door: hier zijn je prioriteiten in één oogopslag.', 'Moment', 'Wat te verbeteren', 'De aanwijzing', 'Stuur naar mijn coach via WhatsApp', 'Rapport delen', 'Link kopiëren', 'Link gekopieerd ✓', 'Je slag, fase voor fase',
    'Hoi coach! Hier is mijn padel-videoanalyse van Coach Navid (Padel Beast): {url}\nMijn prioriteiten: {list}', 'Hoi {name}! 🎥 Je videoanalyse {kind} is klaar:\n{url}\n\nVragen? Antwoord gewoon hier. Coach Navid'],
  sv: ['Videoanalys', 'för', 'av Coach Navid Fahandezh · Teknisk chef, Padel Beast', 'Sammanfattning', 'Det du gör bra', 'Viktigaste felen', 'Korrigeringen', 'Övning', 'Titta', 'Vad som händer', 'Röstmeddelande från Navid', 'Din video', 'Slutord', 'Ladda ner PDF', 'Dina tidigare rapporter', 'Boka en lektion med Navid',
    'Följ din utveckling i alla rapporter', 'Se din utveckling →', 'Till din tränare', 'Tränar du med en tränare? Skicka rapporten: här är dina prioriteringar i korthet.', 'Ögonblick', 'Att rätta till', 'Tipset', 'Skicka till min tränare på WhatsApp', 'Dela rapporten', 'Kopiera länk', 'Länken kopierad ✓', 'Ditt slag, fas för fas',
    'Hej tränaren! Här är min padelvideoanalys av Coach Navid (Padel Beast): {url}\nMina prioriteringar: {list}', 'Hej {name}! 🎥 Din videoanalys {kind} är klar:\n{url}\n\nHar du frågor? Svara här. Coach Navid'],
  pl: ['Analiza wideo', 'dla', 'Coach Navid Fahandezh · Dyrektor techniczny, Padel Beast', 'Podsumowanie', 'Co robisz dobrze', 'Główne błędy', 'Korekta', 'Ćwiczenie', 'Zobacz', 'Co się dzieje', 'Wiadomość głosowa od Navida', 'Twoje wideo', 'Na koniec', 'Pobierz PDF', 'Twoje wcześniejsze raporty', 'Zarezerwuj lekcję z Navidem',
    'Śledź swoje postępy we wszystkich raportach', 'Zobacz swoje postępy →', 'Dla Twojego trenera', 'Trenujesz z trenerem? Wyślij ten raport: oto Twoje priorytety w skrócie.', 'Moment', 'Co poprawić', 'Wskazówka', 'Wyślij trenerowi przez WhatsApp', 'Udostępnij raport', 'Kopiuj link', 'Link skopiowany ✓', 'Twoje uderzenie, faza po fazie',
    'Cześć, trenerze! Oto moja analiza wideo padla od Coacha Navida (Padel Beast): {url}\nMoje priorytety: {list}', 'Cześć, {name}! 🎥 Twoja analiza wideo {kind} jest gotowa:\n{url}\n\nMasz pytania? Odpowiedz tutaj. Coach Navid'],
  ru: ['Видеоанализ', 'для', 'Тренер Navid Fahandezh · технический директор Padel Beast', 'Итоги', 'Что у вас получается хорошо', 'Главные ошибки', 'Исправление', 'Упражнение', 'Смотреть', 'Что происходит', 'Голосовое сообщение от Navid', 'Ваше видео', 'В заключение', 'Скачать PDF', 'Ваши предыдущие отчёты', 'Записаться на занятие с Navid',
    'Следите за прогрессом во всех отчётах', 'Посмотреть прогресс →', 'Для вашего тренера', 'Занимаетесь с тренером? Отправьте ему этот отчёт: здесь кратко ваши приоритеты.', 'Момент', 'Что исправить', 'Подсказка', 'Отправить тренеру в WhatsApp', 'Поделиться отчётом', 'Скопировать ссылку', 'Ссылка скопирована ✓', 'Ваш удар по фазам',
    'Здравствуйте, тренер! Вот мой видеоанализ по паделу от тренера Navid (Padel Beast): {url}\nМои приоритеты: {list}', 'Здравствуйте, {name}! 🎥 Ваш видеоанализ {kind} готов:\n{url}\n\nЕсли есть вопросы, ответьте здесь. Тренер Navid'],
  tr: ['Video analizi', '', 'Coach Navid Fahandezh · Teknik Direktör, Padel Beast', 'Özet', 'İyi yaptıkların', 'Temel hatalar', 'Düzeltme', 'Alıştırma', 'İzle', 'Ne oluyor', 'Navid’den sesli not', 'Videon', 'Son söz', 'PDF indir', 'Önceki raporların', 'Navid ile ders ayırt',
    'Tüm raporlarında gelişimini takip et', 'Gelişimini gör →', 'Antrenörün için', 'Bir antrenörle mi çalışıyorsun? Bu raporu ona gönder: önceliklerin kısaca burada.', 'An', 'Düzeltilecek nokta', 'İpucu', 'WhatsApp’tan antrenörüme gönder', 'Raporu paylaş', 'Bağlantıyı kopyala', 'Bağlantı kopyalandı ✓', 'Vuruşun, aşama aşama',
    'Merhaba hocam! Coach Navid’in (Padel Beast) hazırladığı padel video analizim: {url}\nÖnceliklerim: {list}', 'Merhaba {name}! 🎥 {kind} video analizin hazır:\n{url}\n\nSoruların için buradan yanıt verebilirsin. Coach Navid'],
  hi: ['वीडियो विश्लेषण', '', 'कोच Navid Fahandezh · तकनीकी निदेशक, Padel Beast', 'सारांश', 'आप क्या अच्छा करते हैं', 'मुख्य गलतियाँ', 'सुधार', 'अभ्यास', 'देखें', 'क्या होता है', 'Navid का वॉइस नोट', 'आपका वीडियो', 'अंतिम बात', 'PDF डाउनलोड करें', 'आपकी पिछली रिपोर्ट', 'Navid के साथ लेसन बुक करें',
    'अपनी सभी रिपोर्ट में अपनी प्रगति देखें', 'अपनी प्रगति देखें →', 'आपके कोच के लिए', 'क्या आप किसी कोच के साथ अभ्यास करते हैं? उन्हें यह रिपोर्ट भेजें: आपकी प्राथमिकताएँ संक्षेप में यहाँ हैं।', 'पल', 'क्या सुधारना है', 'संकेत', 'WhatsApp पर मेरे कोच को भेजें', 'रिपोर्ट साझा करें', 'लिंक कॉपी करें', 'लिंक कॉपी हो गया ✓', 'आपका शॉट, चरण दर चरण',
    'नमस्ते कोच! यह Coach Navid (Padel Beast) द्वारा मेरा पैडल वीडियो विश्लेषण है: {url}\nमेरी प्राथमिकताएँ: {list}', 'नमस्ते {name}! 🎥 आपका {kind} वीडियो विश्लेषण तैयार है:\n{url}\n\nकोई सवाल हो तो यहीं जवाब दें। Coach Navid'],
};
const own = {
  en: { whatHappens: 'What happens', phases: 'Your shot, phase by phase', ready: 'Hi {name}! 🎥 Your {kind} video analysis is ready:\n{url}\n\nAny questions, just reply here. Coach Navid' },
  lt: { whatHappens: 'Kas vyksta', phases: 'Smūgis po fazę', ready: 'Labas, {name}! 🎥 Jūsų {kind} video analizė paruošta:\n{url}\n\nKlausimai? Tiesiog atsakykite čia. Treneris Navid' },
};
// The numbers from the video, and the line about the video in the "ready" email
const EXTRA = {
  en: { stats: 'Your stats', attached: 'Your analysis video is attached to this email. Save it on your phone: it is not on the website.' },
  es: { stats: 'Tus datos', attached: 'Tu video de análisis va adjunto en este email. Guárdalo en tu móvil: no está en la web.' },
  ar: { stats: 'إحصائياتك', attached: 'فيديو التحليل مرفق بهذه الرسالة. احفظه على هاتفك، فهو غير موجود على الموقع.' },
  lt: { stats: 'Jūsų statistika', attached: 'Analizės video pridėtas prie šio laiško. Išsaugokite jį telefone: svetainėje jo nėra.' },
  fr: { stats: 'Vos statistiques', attached: 'Votre vidéo d’analyse est jointe à cet e-mail. Enregistrez-la sur votre téléphone : elle n’est pas sur le site.' },
  it: { stats: 'Le tue statistiche', attached: 'Il video della tua analisi è allegato a questa email. Salvalo sul telefono: non è sul sito.' },
  pt: { stats: 'As suas estatísticas', attached: 'O vídeo da sua análise está anexado a este email. Guarde-o no telemóvel: não está no site.' },
  de: { stats: 'Deine Statistik', attached: 'Dein Analysevideo hängt an dieser E-Mail. Speichere es auf deinem Handy: Es ist nicht auf der Website.' },
  nl: { stats: 'Je statistieken', attached: 'Je analysevideo zit als bijlage bij deze e-mail. Bewaar hem op je telefoon: hij staat niet op de website.' },
  sv: { stats: 'Din statistik', attached: 'Din analysvideo är bifogad i det här mejlet. Spara den i telefonen: den finns inte på webbplatsen.' },
  pl: { stats: 'Twoje statystyki', attached: 'Wideo z analizą jest w załączniku do tego e-maila. Zapisz je w telefonie: nie ma go na stronie.' },
  ru: { stats: 'Ваша статистика', attached: 'Видео с анализом прикреплено к этому письму. Сохраните его на телефон: на сайте его нет.' },
  tr: { stats: 'İstatistiklerin', attached: 'Analiz videon bu e-postanın ekinde. Telefonuna kaydet: web sitesinde yer almıyor.' },
  hi: { stats: 'आपके आँकड़े', attached: 'आपका विश्लेषण वीडियो इस ईमेल के साथ जुड़ा है। इसे अपने फ़ोन में सेव करें: यह वेबसाइट पर नहीं है।' },
};
export function reportLabels(lang) {
  const en = { ...REPORT_LABELS.en, ...own.en, ...(EXTRA[lang] ?? EXTRA.en) };
  if (ROWS[lang]) return { ...en, ...Object.fromEntries(KEYS.map((k, i) => [k, ROWS[lang][i]])) };
  return lang === 'lt' ? { ...en, ...REPORT_LABELS.lt, ...own.lt } : en;
}
