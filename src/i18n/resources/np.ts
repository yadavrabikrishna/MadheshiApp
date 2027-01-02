import type { Translations } from './en';

/** Nepali strings. Typed against the English keys: a missing key fails to compile. */
export const np: Translations = {
  'tabs.home': 'गृह',
  'tabs.news': 'समाचार',
  'tabs.tools': 'टुल',
  'tabs.settings': 'सेटिङ',

  'screens.home.headerTitle': 'मधेशी',
  'home.greeting.title': 'नमस्कार!',
  'home.greeting.subtitle': 'आजका समाचार र उपयोगी सेवाहरू',
  'home.announcements.title': 'मधेशीमा छिट्टै आउँदैछ',
  'home.announcements.calculator': 'क्यालकुलेटर',
  'home.announcements.tool': 'उपकरण',
  'home.announcements.planned': 'योजनामा',
  'home.announcements.upcoming': 'छिट्टै आउँदैछ',
  'home.announcements.position': 'सूचना {current} / {total}',
  'announcements.bsAdConverter.title': 'वि.सं. ↔ ई.सं. मिति परिवर्तक',
  'announcements.bsAdConverter.description':
    'विक्रम संवत् र अंग्रेजी पात्रो बीच मिति परिवर्तन गर्नुहोस्',
  'announcements.unitConverter.title': 'एकाइ परिवर्तक',
  'announcements.unitConverter.description':
    'लम्बाइ, तौल, क्षेत्रफल, आयतन आदि परिवर्तन गर्नुहोस्',
  'announcements.traditionalMeasurements.title': 'परम्परागत नेपाली नाप',
  'announcements.traditionalMeasurements.description':
    'मुरी, पाथी, माना जस्ता नाप प्रयोग गर्नुहोस्',
  'announcements.emi.title': 'ईएमआई क्यालकुलेटर',
  'announcements.emi.description': 'ऋणको किस्ता र कुल ब्याजको योजना बनाउनुहोस्',
  'announcements.loanManager.title': 'ऋण व्यवस्थापक',
  'announcements.loanManager.description':
    'दिएका वा लिएका ऋण, बाँकी र भुक्तानी ट्र्याक गर्नुहोस्',
  'announcements.shareManager.title': 'सेयर व्यवस्थापक',
  'announcements.shareManager.description':
    'आफ्ना सेयर होल्डिङ र अभिलेख राख्नुहोस्',
  'announcements.groupSaving.title': 'समूह बचत',
  'announcements.groupSaving.description':
    'समूहसँग मिलेर बचत व्यवस्थापन गर्नुहोस्',
  'home.sections.featuredNews': 'विशेष समाचार',
  'home.sections.quickTools': 'छिटो औजारहरू',
  'home.sections.latestNews': 'ताजा समाचार',
  'home.news.empty.description': 'अहिले देखाउन प्रकाशित लेखहरू छैनन्।',
  'home.latestNews.seeAll': 'सबै हेर्नुहोस्',
  'home.latestNews.seeAllHint': 'समाचार सूची खोल्छ',
  'home.quickTools.interest': 'ब्याज गणना',
  'home.quickTools.age': 'उमेर गणना',
  'home.quickTools.land': 'जग्गा नाप',
  'home.quickTools.saved': 'सेभ गरिएका',
  'news.list.title': 'समाचार',
  'news.article.title': 'लेख',
  'news.article.openInBrowser': 'ब्राउजरमा खोल्नुहोस्',

  'news.article.loading': 'लेख लोड हुँदैछ…',
  'news.article.error.title': 'लेख लोड गर्न सकिएन',
  'news.article.error.network':
    'इन्टरनेट जडान जाँच्नुहोस् र फेरि प्रयास गर्नुहोस्।',
  'news.article.error.server':
    'समाचार सेवाले अहिले प्रतिक्रिया दिइरहेको छैन। कृपया फेरि प्रयास गर्नुहोस्।',
  'news.article.notFound.title': 'लेख उपलब्ध छैन',
  'news.article.notFound.description':
    'यो लेख हटाइएको हुन सक्छ वा सार्वजनिक छैन।',
  'news.article.noContent': 'यस लेखको पाठ उपलब्ध छैन।',
  'news.article.protected': 'यो लेख पासवर्डले सुरक्षित छ।',
  'news.article.byAuthor': 'लेखक: {author}',
  'news.article.sourceHint': 'मूल लेख तपाईंको ब्राउजरमा खुल्छ',
  'news.article.openEmbed': 'जडान गरिएको सामग्री खोल्नुहोस्',
  'news.share.action': 'सेयर',
  'news.share.label': 'लेख सेयर गर्नुहोस्',
  'news.share.dialogTitle': 'लेख सेयर गर्नुहोस्',
  'news.share.error': 'लेख सेयर गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'news.bookmark.save': 'सुरक्षित गर्नुहोस्',
  'news.bookmark.saved': 'सुरक्षित',
  'news.bookmark.saveLabel': 'लेख सुरक्षित गर्नुहोस्',
  'news.bookmark.removeLabel': 'सुरक्षित लेखहरूबाट हटाउनुहोस्',
  'news.bookmark.error.save':
    'यो लेख सुरक्षित गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'news.bookmark.error.remove':
    'यो लेख सुरक्षित लेखहरूबाट हटाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'news.saved.title': 'सुरक्षित लेखहरू',
  'news.saved.entryLabel': 'सुरक्षित लेखहरू',
  'news.saved.loading': 'सुरक्षित लेखहरू लोड हुँदैछन्…',
  'news.saved.empty.title': 'कुनै सुरक्षित लेख छैन',
  'news.saved.empty.description':
    'तपाईंले सुरक्षित गरेका लेखहरू यो उपकरणमा राखिन्छन् र इन्टरनेट बिना पढ्न सकिन्छ।',
  'news.saved.error.title': 'सुरक्षित लेखहरू लोड गर्न सकिएन',
  'news.saved.error.description':
    'तपाईंका सुरक्षित लेखहरू यो उपकरणबाट पढ्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'news.saved.openHint': 'सुरक्षित लेख खोल्छ',
  'news.saved.removeLabel': '{title} सुरक्षित लेखहरूबाट हटाउनुहोस्',
  'news.saved.unreadableTitle': 'सुरक्षित लेख',
  'news.saved.unreadableNote':
    'यो सुरक्षित प्रति बिग्रिएको छ र खोल्न सकिँदैन। यसलाई हटाएर लेख फेरि सुरक्षित गर्नुहोस्।',
  'news.saved.unavailable.title': 'सुरक्षित लेख उपलब्ध छैन',
  'news.saved.unavailable.description':
    'यो सुरक्षित प्रति खोल्न सकिएन। यो हटाइएको वा बिग्रिएको हुन सक्छ।',
  'news.feed.loading': 'समाचार लोड हुँदैछ…',
  'news.feed.error.title': 'समाचार लोड गर्न सकिएन',
  'news.feed.error.network':
    'इन्टरनेट जडान जाँच्नुहोस् र फेरि प्रयास गर्नुहोस्।',
  'news.feed.error.server':
    'समाचार सेवाले अहिले प्रतिक्रिया दिइरहेको छैन। कृपया फेरि प्रयास गर्नुहोस्।',
  'news.feed.cachedNotice':
    'ताजा गर्न सकिएन। यस उपकरणमा सुरक्षित गरिएका समाचार देखाइँदै छ; यो पुरानो हुन सक्छ।',
  'news.feed.retry': 'फेरि प्रयास गर्नुहोस्',
  'news.feed.empty.title': 'अहिलेसम्म कुनै समाचार छैन',
  'news.feed.empty.description':
    'अहिले देखाउन प्रकाशित लेखहरू छैनन्। रिफ्रेस गर्न तल तान्नुहोस्।',
  'news.feed.loadingMore': 'थप समाचार लोड हुँदैछ…',
  'news.feed.loadMoreFailed': 'थप समाचार लोड गर्न सकिएन।',
  'news.feed.endOfFeed': 'तपाईं अन्त्यमा पुग्नुभयो।',
  'news.feed.openArticleHint': 'लेख खोल्छ',
  'news.search.label': 'समाचार खोज्नुहोस्',
  'news.search.placeholder': 'समाचार खोज्नुहोस्',
  'news.search.clear': 'खोज मेटाउनुहोस्',
  'news.search.empty.title': 'कुनै समाचार भेटिएन',
  'news.search.empty.description': 'अर्को शब्द वा श्रेणी प्रयास गर्नुहोस्।',
  'news.search.offlineNotice':
    'अफलाइन। यस उपकरणमा सुरक्षित गरिएका समाचारबाट मात्र नतिजा देखाइँदै छ।',
  'news.search.offlineEmpty.title': 'सुरक्षित समाचारमा कुनै मिलेन',
  'news.search.offlineEmpty.description':
    'अफलाइनमा यस उपकरणमा पहिले नै सुरक्षित भएका समाचार मात्र खोज्न सकिन्छ।',
  'news.categories.label': 'समाचार श्रेणी',
  'news.categories.all': 'सबै',
  'news.categories.error': 'श्रेणीहरू लोड गर्न सकिएन।',
  'news.categories.retry': 'श्रेणी फेरि लोड गर्नुहोस्',
  'news.feed.untitled': '(शीर्षक छैन)',
  'calculator.tabs.label': 'क्यालकुलेटरको प्रकार',
  'calculator.tabs.interest': 'ब्याज',
  'calculator.tabs.age': 'उमेर',
  'calculator.tabs.land': 'जमिन',
  'calculator.interest.type.label': 'ब्याजको प्रकार',
  'calculator.interest.type.simple': 'घरेलु ब्याज',
  'calculator.interest.type.compound': 'साहु ब्याज',
  'calculator.interest.compound.description':
    'साहु ब्याज क्यालकुलेटर पछिको कार्यमा तयार गरिनेछ।',
  'calculator.age.system.label': 'मिति प्रणाली',
  'calculator.age.system.ad': 'इस्वी संवत',
  'calculator.age.system.bs': 'विक्रम संवत',
  'calculator.age.ad.description':
    'इस्वी संवत उमेर क्यालकुलेटर पछिको कार्यमा तयार गरिनेछ।',
  'age.bs.startDate': 'सुरु मिति',
  'age.bs.endDate': 'अन्तिम मिति',
  'age.field.year': 'वर्ष',
  'age.field.month': 'महिना',
  'age.field.day': 'दिन',
  'age.field.placeholder': 'छान्नुहोस्',
  'age.dropdown.close': 'बन्द गर्नुहोस्',
  'age.calculate': 'हिसाब गर्नुहोस्',
  'age.result.title': 'उमेर (बि.सं.)',
  'age.result.years': 'वर्ष',
  'age.result.months': 'महिना',
  'age.result.days': 'दिन',
  'age.notice.title': 'अनुमानित नतिजा',
  'age.notice.body':
    'वास्तविक बि.सं. महिनाका दिन फरक-फरक हुन्छन्, त्यसैले यो नतिजा अनुमानित हो। यो सरल तरिकाले निकालिएको हो: हरेक महिना ३० दिन र हरेक वर्ष १२ महिना मानिएको छ।',
  'age.error.startDateInvalid': 'सुरु मितिको वर्ष, महिना र दिन छान्नुहोस्।',
  'age.error.endDateInvalid': 'अन्तिम मितिको वर्ष, महिना र दिन छान्नुहोस्।',
  'age.error.endBeforeStart': 'अन्तिम मिति सुरु मितिभन्दा अगाडि हुन सक्दैन।',
  'age.ad.notice.body':
    'यो नतिजा अनुमानित हो। यो सरल तरिकाले निकालिएको हो: हरेक महिना ३० दिन र हरेक वर्ष १२ महिना मानिएको छ, वास्तविक पात्रो अनुसार होइन।',
  'age.ad.month.1': 'जनवरी',
  'age.ad.month.2': 'फेब्रुअरी',
  'age.ad.month.3': 'मार्च',
  'age.ad.month.4': 'अप्रिल',
  'age.ad.month.5': 'मे',
  'age.ad.month.6': 'जुन',
  'age.ad.month.7': 'जुलाई',
  'age.ad.month.8': 'अगस्ट',
  'age.ad.month.9': 'सेप्टेम्बर',
  'age.ad.month.10': 'अक्टोबर',
  'age.ad.month.11': 'नोभेम्बर',
  'age.ad.month.12': 'डिसेम्बर',
  'age.month.1': 'वैशाख',
  'age.month.2': 'जेठ',
  'age.month.3': 'असार',
  'age.month.4': 'साउन',
  'age.month.5': 'भदौ',
  'age.month.6': 'असोज',
  'age.month.7': 'कात्तिक',
  'age.month.8': 'मंसिर',
  'age.month.9': 'पुस',
  'age.month.10': 'माघ',
  'age.month.11': 'फागुन',
  'age.month.12': 'चैत',
  'calculator.title.age.ad': 'उमेर (इस्वी संवत)',
  'calculator.title.age.bs': 'उमेर (विक्रम संवत)',
  'calculator.title.land.terai': 'जमिन (तराई)',
  'calculator.title.land.hillMountain': 'जमिन (पहाड / हिमाल)',
  'calculator.land.type.label': 'जमिनको प्रकार',
  'calculator.land.type.terai': 'तराई',
  'calculator.land.type.hillMountain': 'पहाड / हिमाल',
  'calculator.land.terai.description':
    'तराई जमिन क्यालकुलेटर पछिको कार्यमा तयार गरिनेछ।',
  'land.terai.input.label': 'जग्गाको क्षेत्रफल',
  'land.terai.input.hint': 'सङ्ख्या राख्नुहोस्, जस्तै 1 वा 2.5।',
  'land.terai.input.placeholder': '2.5',
  'land.terai.unit.label': 'एकाइ',
  'land.mode.label': 'इनपुट मोड',
  'land.mode.single': 'एकल एकाइ',
  'land.mode.mixed': 'मिश्रित एकाइ',
  'land.mixed.hint':
    'कुनै पनि खाना भर्नुहोस्, जस्तै 1 बिघा, 4 कठ्ठा, 10 धुर। खाली खानालाई शून्य मानिन्छ।',
  'land.mixed.placeholder': '0',
  'history.title': 'इतिहास',
  'history.empty':
    'अहिलेसम्म कुनै हिसाब सुरक्षित छैन। तपाईंले गरेको प्रत्येक हिसाब यहाँ सुरक्षित हुन्छ।',
  'history.pinnedHeading': 'पिन गरिएका',
  'history.recentHeading': 'हालैका',
  'history.pin': 'पिन गर्नुहोस्',
  'history.unpin': 'पिन हटाउनुहोस्',
  'history.pinLabel': 'यो हिसाब पिन गर्नुहोस्',
  'history.unpinLabel': 'यो हिसाबको पिन हटाउनुहोस्',
  'history.deleteLabel': 'यो हिसाब मेटाउनुहोस्',
  'history.clearAll': 'सबै हटाउनुहोस्',
  'history.clearConfirm': 'पिन नगरिएका सबै हिसाब हटाउने? पिन गरिएका रहनेछन्।',
  'history.clearConfirmYes': 'हटाउनुहोस्',
  'history.clearConfirmNo': 'रद्द गर्नुहोस्',
  'history.unreadable': 'यो सुरक्षित हिसाब देखाउन सकिएन।',
  'history.loadError': 'इतिहास लोड गर्न सकिएन।',
  'history.actionError':
    'इतिहास अद्यावधिक गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'land.terai.calculate': 'हिसाब गर्नुहोस्',
  'land.unit.bigha': 'बिघा',
  'land.unit.kattha': 'कठ्ठा',
  'land.unit.dhur': 'धुर',
  'land.unit.ropani': 'रोपनी',
  'land.unit.aana': 'आना',
  'land.unit.paisa': 'पैसा',
  'land.unit.daam': 'दाम',
  'land.unit.squareFeet': 'वर्ग फिट',
  'land.unit.squareMetres': 'वर्ग मिटर',
  'land.unit.hectare': 'हेक्टर',
  'land.unit.acre': 'एकड',
  'land.group.hilly': 'पहाडी · रोपनी',
  'land.group.terai': 'तराई · बिघा',
  'land.group.other': 'अन्य एकाइ',
  'land.result.input': 'इनपुट',
  'land.quickRef.title': 'तराई एकाइ सन्दर्भ',
  'land.quickRef.body': '1 बिघा = 20 कठ्ठा = 400 धुर',
  'land.hill.unit.label': 'एकाइ',
  'land.hill.input.label': 'जग्गाको क्षेत्रफल',
  'land.hill.input.hint': 'सङ्ख्या राख्नुहोस्, जस्तै 1 वा 2.5।',
  'land.hill.input.placeholder': '2.5',
  'land.hill.mixed.hint':
    'कुनै पनि खाना भर्नुहोस्, जस्तै 2 रोपनी, 3 आना। खाली खानालाई शून्य मानिन्छ।',
  'land.hill.quickRef.title': 'पहाडी / हिमाली एकाइ सन्दर्भ',
  'land.hill.quickRef.body': '1 रोपनी = 16 आना = 64 पैसा = 256 दाम',
  'land.error.empty': 'जग्गाको क्षेत्रफल राख्नुहोस्।',
  'land.error.malformed': 'मान्य सङ्ख्या राख्नुहोस्, जस्तै 1 वा 2.5।',
  'land.error.mixedEmpty': 'कम्तीमा एउटा मान राख्नुहोस्।',
  'land.error.negative': 'जग्गाको क्षेत्रफल ऋणात्मक हुन सक्दैन।',

  'calculator.basic.title': 'सामान्य क्यालकुलेटर',
  'calculator.basic.display.label': 'क्यालकुलेटर प्रदर्शन',
  'calculator.basic.expression.label': 'अभिव्यक्ति',
  'calculator.basic.result.label': 'नतिजा',
  'calculator.basic.keypad.label': 'क्यालकुलेटरका कुञ्जीहरू',
  'calculator.basic.key.clear': 'सबै खाली गर्नुहोस्',
  'calculator.basic.key.delete': 'मेट्नुहोस्',
  'calculator.basic.key.decimal': 'दशमलव बिन्दु',
  'calculator.basic.key.plus': 'जोड',
  'calculator.basic.key.minus': 'घटाउ',
  'calculator.basic.key.multiply': 'गुणन',
  'calculator.basic.key.divide': 'भाग',
  'calculator.basic.key.mod': 'शेष (मोड)',
  'calculator.basic.key.percent': 'प्रतिशत',
  'calculator.basic.key.equals': 'बराबर',
  'calculator.basic.error.divisionByZero': 'शून्यले भाग गर्न सकिँदैन',
  'calculator.basic.error.invalid': 'अमान्य अभिव्यक्ति',

  'simpleInterest.currency': 'रु.',
  'simpleInterest.principal.label': 'मूलधन रकम',
  'simpleInterest.principal.hint': 'ऋण दिएको वा लिएको रकम, रुपैयाँमा।',
  'simpleInterest.principal.placeholder': '100000',
  'simpleInterest.rate.label': 'ब्याज दर',
  'simpleInterest.rate.placeholder': '2',
  'simpleInterest.startDate.label': 'सुरु मिति',
  'simpleInterest.endDate.label': 'अन्तिम मिति',
  'simpleInterest.date.hint':
    '८ अङ्क टाइप गर्नुहोस् (YYYYMMDD)। स्ल्याश आफैँ थपिन्छ।',
  'simpleInterest.date.placeholder': 'YYYY/MM/DD',
  'simpleInterest.duration.mode.label': 'अवधि प्रविष्टि',
  'simpleInterest.duration.mode.dateRange': 'मिति दायरा',
  'simpleInterest.duration.mode.direct': 'सिधा अवधि',
  'simpleInterest.duration.placeholder': '0',
  'simpleInterest.duration.hint':
    'पूर्ण संख्या लेख्नुहोस्। महिना र दिन जतिसुकै हुन सक्छन्; ती आफैं रूपान्तरण हुन्छन् (१ वर्ष = ३६० दिन, १ महिना = ३० दिन)।',
  'simpleInterest.duration.normalized': 'अवधि',
  'simpleInterest.calculate': 'हिसाब गर्नुहोस्',

  'simpleInterest.error.prefix': 'त्रुटि',
  'simpleInterest.error.summary': 'तल चिन्ह लगाइएका क्षेत्रहरू सच्याउनुहोस्।',
  'simpleInterest.error.principalInvalid':
    'मूलधन सङ्ख्यामा राख्नुहोस्, जस्तै 100000 वा 2500.50।',
  'simpleInterest.error.principalNotPositive': 'मूलधन शून्यभन्दा बढी हुनुपर्छ।',
  'simpleInterest.error.rateInvalid':
    'दर सङ्ख्यामा राख्नुहोस्, जस्तै 2 वा 1.5। शून्य मान्य छ।',
  'simpleInterest.error.rateNegative': 'दर ऋणात्मक हुन सक्दैन।',
  'simpleInterest.error.rateConfigInvalid':
    'सुरक्षित गरिएको दर सेटिङ प्रयोग गर्न मिल्दैन। क्याल्कुलेटर सेटिङमा ब्याजदर राख्ने तरिका जाँच्नुहोस्।',
  'simpleInterest.error.rateModeInvalid': 'दर कसरी राख्ने भनेर छान्नुहोस्।',
  'simpleInterest.error.startDateInvalid':
    'सुरु मिति पूरा YYYY/MM/DD मा राख्नुहोस्; महिना 01 देखि 12 र गते 01 देखि 32।',
  'simpleInterest.error.endDateInvalid':
    'अन्तिम मिति पूरा YYYY/MM/DD मा राख्नुहोस्; महिना 01 देखि 12 र गते 01 देखि 32।',
  'simpleInterest.error.durationInvalid':
    'वर्ष, महिना र दिन पूर्ण संख्यामा लेख्नुहोस्, जस्तै १५ वा ०।',
  'simpleInterest.error.durationZero':
    'अवधि शून्यभन्दा बढी हुनुपर्छ। कम्तीमा एक वर्ष, महिना वा दिन लेख्नुहोस्।',
  'simpleInterest.error.durationTooLong':
    'अवधि धेरै लामो छ। १०,००० वर्षभन्दा कम लेख्नुहोस्।',
  'simpleInterest.error.endBeforeStart':
    'अन्तिम मिति सुरु मितिभन्दा अगाडि हुन सक्दैन।',

  'simpleInterest.result.title': 'घरेलु ब्याजको नतिजा',
  'simpleInterest.result.principal': 'मूलधन',
  'simpleInterest.result.interestRate': 'ब्याज दर',
  'simpleInterest.result.duration': 'अवधि',
  'simpleInterest.result.interest': 'घरेलु ब्याज',
  'simpleInterest.result.total': 'जम्मा रकम',
  'simpleInterest.rateText.percent': '{rate}% {unit}',
  'simpleInterest.rateText.rupees': 'रु. {rate} प्रति रु. {amount} {unit}',
  'compoundInterest.result.title': 'साहु ब्याजको नतिजा',
  'compoundInterest.result.interest': 'जम्मा ब्याज',
  'simpleInterest.unit.years': 'वर्ष',
  'simpleInterest.unit.months': 'महिना',
  'simpleInterest.unit.days': 'दिन',

  'resultActions.copy': 'कपी गर्नुहोस्',
  'resultActions.share': 'सेयर गर्नुहोस्',
  'resultActions.saveImage': 'तस्बिर सुरक्षित गर्नुहोस्',
  'resultActions.copied': 'क्लिपबोर्डमा कपी गरियो',
  'resultActions.copyFailed': 'कपी गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'resultActions.shareTitle': 'नतिजा सेयर गर्नुहोस्',
  'resultActions.shareFailed': 'सेयर गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'resultActions.saved': 'तस्बिर ग्यालरीमा सुरक्षित गरियो',
  'resultActions.saveFailed':
    'तस्बिर सुरक्षित गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
  'resultActions.savePermissionDenied':
    'तस्बिर सुरक्षित गर्न भण्डारण पहुँचको अनुमति दिनुहोस्।',

  'settings.section.calculator': 'क्यालकुलेटर',
  'calculatorSettings.title': 'क्यालकुलेटर सेटिङ',
  'calculatorSettings.entry.description':
    'कुन क्यालकुलेटरहरू उपलब्ध हुने छनौट गर्नुहोस्',
  'calculatorSettings.intro':
    'क्यालकुलेटरहरू खोल्नुहोस् वा बन्द गर्नुहोस्। परिवर्तनहरू सुरक्षित गर्नुहोस् थिचेपछि लागू हुन्छन्।',
  'calculatorSettings.specialist': 'विशेष क्यालकुलेटरहरू',
  'calculatorSettings.selectAll': 'सबै छनौट गर्नुहोस्',
  'calculatorSettings.deselectAll': 'सबै हटाउनुहोस्',
  'calculatorSettings.save': 'सुरक्षित गर्नुहोस्',
  'calculatorSettings.cancel': 'रद्द गर्नुहोस्',
  'interestRate.title': 'ब्याजदर राख्ने तरिका',
  'interestRate.intro':
    'हरेक ब्याज क्याल्कुलेटरमा दर कसरी राख्ने भनी छान्नुहोस्। यहाँका परिवर्तन तुरुन्तै लागू भई सुरक्षित हुन्छन्; रद्द गर्नुले तिनलाई फर्काउँदैन।',
  'interestRate.mode.label': 'दर राख्ने तरिका',
  'interestRate.mode.percentage': 'प्रतिशत',
  'interestRate.mode.rupees': 'रकम अनुसार रुपैयाँ',
  'interestRate.period.label.percentage': 'प्रतिशतको अवधि',
  'interestRate.period.label.rupees': 'रुपैयाँको अवधि',
  'interestRate.period.yearly': 'वार्षिक',
  'interestRate.period.halfYearly': 'अर्धवार्षिक',
  'interestRate.period.quarterly': 'त्रैमासिक',
  'interestRate.period.monthly': 'मासिक',
  'interestRate.period.weekly': 'साप्ताहिक',
  'interestRate.period.daily': 'दैनिक',
  'interestRate.unit.yearly': 'प्रति वर्ष',
  'interestRate.unit.halfYearly': 'प्रति ६ महिना',
  'interestRate.unit.quarterly': 'प्रति ३ महिना',
  'interestRate.unit.monthly': 'प्रति महिना',
  'interestRate.unit.weekly': 'प्रति हप्ता',
  'interestRate.unit.daily': 'प्रति दिन',
  'interestRate.helper.percentage':
    'दर प्रतिशतमा {unit} राखिन्छ। जस्तै, २ को अर्थ {unit} २% हो।',
  'interestRate.helper.rupees':
    'दर हरेक रु. {amount} मा {unit} रुपैयाँमा राखिन्छ। जस्तै, २ को अर्थ हरेक रु. {amount} मा {unit} रु. २ हो।',
  'interestRate.helper.customPending':
    'रकम अनुसार रुपैयाँ प्रयोग गर्न तल अनुकूल रकम राख्नुहोस्।',
  'interestRate.denominator.label': 'रुपैयाँ प्रति',
  'interestRate.denominator.per100': 'प्रति १००',
  'interestRate.denominator.per1000': 'प्रति १,०००',
  'interestRate.denominator.custom': 'अनुकूल',
  'interestRate.custom.label': 'अनुकूल रकम',
  'interestRate.custom.placeholder': '250',
  'interestRate.custom.hint':
    'रुपैयाँ गणना गरिने रकम। जस्तै, 250 को अर्थ हरेक रु. 250 मा रुपैयाँ हो।',
  'interestRate.error.empty': 'अनुकूल रकम राख्नुहोस्।',
  'interestRate.error.notNumber': 'सङ्ख्या राख्नुहोस्, जस्तै 250 वा 12.5।',
  'interestRate.error.notPositive': 'रकम शून्यभन्दा बढी हुनुपर्छ।',
  'interestRate.field.hint.percentage.yearly':
    'वार्षिक ब्याज दर (%) राख्नुहोस्।',
  'interestRate.field.hint.percentage.halfYearly':
    'अर्धवार्षिक ब्याज दर (%) राख्नुहोस्।',
  'interestRate.field.hint.percentage.quarterly':
    'त्रैमासिक ब्याज दर (%) राख्नुहोस्।',
  'interestRate.field.hint.percentage.monthly':
    'मासिक ब्याज दर (%) राख्नुहोस्।',
  'interestRate.field.hint.percentage.weekly':
    'साप्ताहिक ब्याज दर (%) राख्नुहोस्।',
  'interestRate.field.hint.percentage.daily': 'दैनिक ब्याज दर (%) राख्नुहोस्।',
  'interestRate.field.hint.rupees':
    'रु. {amount} मा {unit} रुपैयाँ राख्नुहोस्।',
  'interestRate.dropdown.close': 'बन्द गर्नुहोस्',
  'interestRate.compounding.label': 'पुँजीकरणको अवधि',
  'interestRate.compounding.sameAsRate': 'दरको अवधि जस्तै',
  'interestRate.compounding.helper.sameAsRate':
    'ब्याज प्रत्येक दर अवधि ({period}) को अन्त्यमा रकममा थपिन्छ।',
  'interestRate.compounding.helper.custom':
    'ब्याज प्रत्येक पुँजीकरण अवधि ({period}) को अन्त्यमा रकममा थपिन्छ। माथिको दरको अर्थ फेरिँदैन।',
  'calculatorSettings.atLeastOne':
    'कम्तीमा एउटा क्यालकुलेटर सक्रिय रहनुपर्छ, त्यसैले सामान्य क्यालकुलेटर स्वतः सक्रिय गरिएको छ।',

  'settings.appearance': 'देखावट',
  'settings.theme': 'थिम',
  'settings.theme.light': 'उज्यालो',
  'settings.theme.dark': 'अँध्यारो',
  'settings.language': 'भाषा',
  'settings.startupScreen': 'सुरुवाती स्क्रिन',
  'settings.startupScreen.description': 'एप सुरु गर्दा पहिले खुल्ने ट्याब।',
  'settings.headerShortcuts': 'हेडर सर्टकट',
  'settings.showThemeShortcut': 'हेडरमा थिम बटन देखाउनुहोस्',
  'settings.showLanguageShortcut': 'हेडरमा भाषा बटन देखाउनुहोस्',
  'settings.showBookmarksShortcut': 'समाचार हेडरमा बुकमार्क आइकन देखाउनुहोस्',
  'settings.savedNews.section': 'समाचार',
  'settings.savedNews.title': 'सुरक्षित समाचार',
  'settings.savedNews.description':
    'तपाईंले सुरक्षित गरेका लेखहरू अफलाइन पनि पढ्नुहोस्',
  'settings.support.section': 'परिचय र सहयोग',
  'settings.support.about': 'मधेशीको बारेमा',
  'settings.support.about.description':
    'एप र Madheshi.com को बारेमा जान्नुहोस्',
  'settings.support.help': 'सहयोग र प्रश्नोत्तर',
  'settings.support.help.description': 'सामान्य प्रश्नहरूका उत्तर',
  'settings.support.privacy': 'गोपनीयता नीति',
  'settings.support.privacy.description':
    'Madheshi.com मा आधिकारिक नीति पढ्नुहोस्',
  'settings.support.privacy.hint':
    'नीति तपाईंको ब्राउजरमा खुल्छ। इन्टरनेट चाहिन्छ।',
  'settings.support.privacy.copied':
    'गोपनीयता नीति यहाँबाट खोल्न सकिएन। यसको लिङ्क कपी गरिएको छ, ब्राउजरमा पेस्ट गरेर खोल्न सक्नुहुन्छ।',
  'settings.support.privacy.failed':
    'गोपनीयता नीति खोल्न सकिएन। कृपया पछि फेरि प्रयास गर्नुहोस्।',
  'settings.support.contact': 'हामीलाई सम्पर्क गर्नुहोस्',
  'settings.support.contact.description':
    'इमेलमार्फत हामीसँग सम्पर्क गर्नुहोस्',
  'settings.support.rate': 'गुगल प्लेमा मधेशीलाई रेट गर्नुहोस्',
  'settings.support.rate.description': 'गुगल प्ले स्टोर पेज खोल्नुहोस्',
  'settings.support.share': 'एप साझा गर्नुहोस्',
  'settings.support.share.description':
    'साथीभाइ र परिवारलाई मधेशीमा निम्त्याउनुहोस्',
  'settings.support.share.message':
    'मधेशी पत्ता लगाउनुहोस्!\n\nनेपाली समाचार पढ्नुहोस् र ब्याज, उमेर तथा जग्गा नापका उपयोगी क्यालकुलेटरहरू प्रयोग गर्नुहोस् — सबै एउटै एपमा।\n\nगुगल प्लेबाट मधेशी डाउनलोड गर्नुहोस्:',
  'settings.support.comingSoon': 'छिट्टै आउँदैछ',
  'contact.title': 'हामीलाई सम्पर्क गर्नुहोस्',
  'contact.email.label': 'इमेल',
  'contact.email.hint': 'तपाईंको इमेल एप खुल्छ',
  'contact.email.copied':
    'कुनै इमेल एप खोल्न सकिएन। ठेगाना कपी गरिएको छ, तपाईं यसलाई आफ्नो इमेल एपमा पेस्ट गर्न सक्नुहुन्छ।',
  'contact.email.failed':
    'इमेल एप खोल्न सकिएन। कृपया पछि फेरि प्रयास गर्नुहोस्।',
  'about.title': 'मधेशीको बारेमा',
  'about.links.title': 'वेबसाइट र सामाजिक सञ्जाल',
  'about.links.hint': 'लिङ्क खोल्न इन्टरनेट चाहिन्छ।',
  'about.links.openHint': 'एप वा ब्राउजरमा खुल्छ',
  'about.link.copied':
    'यो लिङ्क यहाँबाट खोल्न सकिएन। लिङ्क कपी गरिएको छ, ब्राउजरमा पेस्ट गरेर खोल्न सक्नुहुन्छ।',
  'about.link.failed': 'यो लिङ्क खोल्न सकिएन। कृपया पछि फेरि प्रयास गर्नुहोस्।',
  'about.site.title': 'Madheshi.com को बारेमा',
  'about.site.p1':
    'मधेशी नेपाल र नेपाली समाजसँग सम्बन्धित समाचार तथा सूचनामा केन्द्रित डिजिटल समाचार पोर्टल हो। यसले समाचार, सूचना र समसामयिक विषयका सामग्री प्रकाशित गर्छ।',
  'about.site.p2':
    'यसको उद्देश्य देश र समाज, राजनीति, अर्थतन्त्र, शिक्षा, स्वास्थ्य, प्रविधि, खेलकुद, मनोरञ्जन तथा अन्य समसामयिक विषयमा उपयोगी, सान्दर्भिक र समयानुकूल जानकारी स्पष्ट र सरल भाषामा सबैको पहुँचमा पुर्‍याउनु हो।',
  'about.site.p3':
    'सामग्री सार्वजनिक रूपमा उपलब्ध स्रोत तथा जानकारी र पोर्टलमा प्राप्त सामग्रीका आधारमा तयार र सम्पादन गरिन्छ। प्रत्येक सामग्रीको प्रकृति र स्रोतअनुसार प्रस्तुति र सम्पादन फरक हुन सक्छ।',
  'about.site.p4':
    'विश्वसनीयता र शुद्धतालाई प्राथमिकता दिइन्छ। तथ्यगत त्रुटि भेटिएमा समीक्षा गरी, पुष्टि गर्ने जानकारी उपलब्ध भएमा सच्याइन्छ वा अद्यावधिक गरिन्छ।',
  'about.commitments.title': 'हाम्रा प्रतिबद्धता',
  'about.commitments.1': 'तथ्यपरक र सान्दर्भिक सामग्री प्रकाशित गर्ने।',
  'about.commitments.2': 'उपयुक्त ठाउँमा स्रोत र सन्दर्भ स्पष्ट पार्ने।',
  'about.commitments.3': 'तथ्यगत त्रुटि सच्याउने।',
  'about.commitments.4': 'जानकारी स्पष्ट रूपमा प्रस्तुत गर्ने।',
  'about.commitments.5': 'सार्वजनिक चासोका विषयलाई प्राथमिकता दिने।',
  'about.app.title': 'मधेशी एपको बारेमा',
  'about.app.intro':
    'मधेशी एपले Madheshi.com का समाचार र उपयोगी क्यालकुलेटरहरू एकै ठाउँमा ल्याउँछ। क्यालकुलेटरहरू पूर्ण रूपमा तपाईंको फोनमै चल्छन्, इन्टरनेट चाहिँदैन।',
  'about.app.news.title': 'समाचार',
  'about.app.news.body':
    'Madheshi.com का ताजा समाचार हेर्नुहोस्, लेख खोलेर पढ्नुहोस् र लेखको Madheshi.com लिङ्कमार्फत सेयर गर्नुहोस्। पछि पढ्नका लागि लेख सेभ गर्न सकिन्छ। हालै लोड भएका समाचार र तपाईंले सेभ गरेका लेख फोनमै रहन्छन्, त्यसैले इन्टरनेट नभए पनि पढ्न सकिन्छ।',
  'about.app.interest.title': 'ब्याज गणना',
  'about.app.interest.body':
    'मूलधन, ब्याजदर र अवधिबाट घरेलु ब्याज वा साहु ब्याज गणना गर्नुहोस्। दर प्रतिशतमा वा रकम अनुसार रुपैयाँ (प्रति १००, प्रति १,००० वा आफ्नै रकम) मा राख्न सकिन्छ, र यो वार्षिक, अर्धवार्षिक, त्रैमासिक, मासिक, साप्ताहिक वा दैनिक हो भन्ने क्यालकुलेटर सेटिङमा छान्न सकिन्छ। अवधि सुरु र अन्तिम मितिबाट वा सिधै वर्ष, महिना र दिनमा दिन सकिन्छ।',
  'about.app.interest.simple':
    'घरेलु ब्याज सधैँ सुरुको मूलधनमै गणना हुन्छ; नतिरेको ब्याज मूलधनमा जोडिँदैन।',
  'about.app.interest.compound':
    'साहु ब्याजमा प्रत्येक पूरा भएको पुँजीकरण अवधिपछि ब्याज रकममा जोडिन्छ (पुँजीकरण हुन्छ)। सुरुमा यो दर अवधि नै हुन्छ, र क्यालकुलेटर सेटिङमा दरको अर्थ नफेरिकन अर्को पुँजीकरण अवधि छान्न सकिन्छ। अन्तिम पूरा अवधिपछि बाँकी समयको ब्याज हालको रकममा साधारण ब्याजका रूपमा गणना हुन्छ र त्यो अवधि पूरा नभएसम्म जोडिँदैन।',
  'about.app.interest.time':
    'समय सरल तरिकाले गणना गरिन्छ: हरेक महिना ३० दिन र हरेक वर्ष १२ महिना (३६० दिन) मानिन्छ।',
  'about.app.age.title': 'उमेर गणना',
  'about.app.age.body':
    'दुई मितिबीचको समय वर्ष, महिना र दिनमा निकाल्नुहोस्, ईस्वी (AD) वा विक्रम संवत् (BS) दुवै मितिमा। नतिजा अनुमानित हुन्छ: यो वास्तविक पात्रोबाट होइन, सरल तरिकाले गणना गरिन्छ, जसमा हरेक महिना ३० दिन र हरेक वर्ष १२ महिना मानिन्छ।',
  'about.app.land.title': 'जग्गा नाप',
  'about.app.land.body':
    'जग्गाको क्षेत्रफल एक इकाइबाट अर्को इकाइमा बदल्नुहोस्। तराईका इकाइ: बिघा, कठ्ठा र धुर; पहाड / हिमालका इकाइ: रोपनी, आना, पैसा र दाम। एउटै इकाइमा वा धेरै इकाइ मिलाएर (जस्तै बिघा, कठ्ठा र धुर) लेख्न सकिन्छ। नतिजामा वर्ग फिट, वर्ग मिटर, हेक्टर र एकड जस्ता अन्य इकाइमा पनि क्षेत्रफल देखिन्छ।',
  'about.app.basic':
    'क्यालकुलेटर सेटिङबाट साधारण क्यालकुलेटर पनि खोल्न सकिन्छ।',
  'about.info.title': 'एपको जानकारी',
  'about.info.version': 'संस्करण',
  'help.title': 'सहयोग र प्रश्नोत्तर',
  'help.intro':
    'एपका उत्तर र चरणबद्ध मार्गदर्शन। यहाँका सबै कुरा एपमै राखिएका छन् र इन्टरनेट बिना काम गर्छन्।',
  'help.kind.formula': 'सूत्र',
  'help.kind.example': 'उदाहरण',
  'help.kind.steps': 'चरणहरू',
  'help.hint.show': 'प्रश्नहरू देखाउँछ',
  'help.hint.hide': 'प्रश्नहरू लुकाउँछ',
  'help.hint.showAnswer': 'उत्तर देखाउँछ',
  'help.hint.hideAnswer': 'उत्तर लुकाउँछ',
  'help.cat.news': 'समाचार',
  'help.cat.interest': 'ब्याज क्यालकुलेटर',
  'help.cat.age': 'उमेर क्यालकुलेटर',
  'help.cat.land': 'जमिन क्यालकुलेटर',
  'help.cat.basic': 'सामान्य क्यालकुलेटर',
  'help.cat.general': 'एपबारे सामान्य प्रश्न',
  'help.news.read.q': 'लेख कसरी पढ्ने?',
  'help.news.read.1':
    'समाचार ट्याब खोल्नुहोस्, वा गृह ट्याबको समाचार झलकमा रहेको लेखमा थिच्नुहोस्। लेख एपभित्रै पूरा खुल्छ। यसको Madheshi.com लिंक पठाउन सेयर बटन प्रयोग गर्नुहोस्।',
  'help.news.save.q': 'लेख कसरी सुरक्षित गर्ने र फेरि कसरी भेट्टाउने?',
  'help.news.save.1':
    '१. लेख खोल्नुहोस्।\n२. सुरक्षित गर्नुहोस् थिच्नुहोस्। बटन सुरक्षित बन्छ।\n३. हटाउन फेरि सुरक्षित थिच्नुहोस्।\n४. सुरक्षित लेखहरू भेट्टाउन सेटिङ > सुरक्षित समाचार खोल्नुहोस्, गृहको द्रुत औजारमा सेभ गरिएका थिच्नुहोस्, वा समाचार हेडरको बुकमार्क आइकन प्रयोग गर्नुहोस् (सेटिङमा खोलिएको भए)।',
  'help.news.save.2':
    'सुरक्षित लेखहरू यही उपकरणमा राखिन्छन् र इन्टरनेट बिना पनि खुल्छन्।',
  'help.news.refresh.q': 'समाचार कसरी रिफ्रेस गर्ने वा थप कसरी लोड गर्ने?',
  'help.news.refresh.1':
    'समाचार सूची रिफ्रेस गर्न तल तान्नुहोस्। पुराना लेखहरू आफैं लोड गर्न सूचीको अन्त्यसम्म स्क्रोल गर्नुहोस्। थप नभएपछि "तपाईं अन्त्यमा पुग्नुभयो।" देखिन्छ।',
  'help.news.offline.q': 'इन्टरनेट बिना के पढ्न सकिन्छ?',
  'help.news.offline.1':
    'सुरक्षित लेखहरू सधैं अफलाइन खुल्छन्। हालै लोड गरेको समाचार पनि उपकरणमै राखिन्छ: एपले रिफ्रेस गर्न नसके त्यही प्रति देखाउँछ र यो पुरानो हुन सक्छ भन्ने सूचना देखाउँछ।',
  'help.news.offline.2':
    'नयाँ समाचार लोड गर्न इन्टरनेट चाहिन्छ। लोड नभए इन्टरनेट जाँच गरेर फेरि प्रयास गर्नुहोस् थिच्नुहोस्।',
  'help.interest.steps.q': 'चरणबद्ध: ब्याज कसरी हिसाब गर्ने?',
  'help.interest.steps.1':
    '१. टुल ट्याब खोलेर घरेलु ब्याज वा साहु ब्याज थिच्नुहोस्।\n२. ब्याजको प्रकार छान्नुहोस्: घरेलु ब्याज वा साहु ब्याज।\n३. सेटिङ > क्यालकुलेटर सेटिङ > ब्याजदर राख्ने तरिका मा दर राख्ने तरिका (प्रतिशत वा रकम अनुसार रुपैयाँ) र अवधि जाँच्नुहोस्। साहु ब्याजका लागि त्यहीँ पुँजीकरणको अवधि पनि जाँच्नुहोस्।\n४. मूलधन रकम र ब्याज दर हाल्नुहोस्।\n५. मिति दायरा वा सिधा अवधि छानेर समय हाल्नुहोस्।\n६. हिसाब गर्नुहोस् थिच्नुहोस्। नतिजामा ब्याज र जम्मा रकम देखिन्छ।',
  'help.interest.types.q': 'घरेलु ब्याज र साहु ब्याजमा के फरक छ?',
  'help.interest.types.1':
    'घरेलु ब्याज सधैं सुरुको मूलधनमा मात्र हिसाब हुन्छ। यो रकममा थपिँदैन, त्यसैले ब्याजमा ब्याज लाग्दैन।',
  'help.interest.types.2':
    'साहु ब्याजमा प्रत्येक पुँजीकरण अवधिको अन्त्यमा (सुरुमा दर अवधि नै हुन्छ, जस्तै वार्षिक दरमा हरेक वर्ष) ब्याज रकममा थपिन्छ। अर्को अवधिमा ठूलो रकममा ब्याज लाग्छ।',
  'help.interest.rate.q': 'ब्याज दर कसरी राख्ने?',
  'help.interest.rate.1':
    'सेटिङ > क्यालकुलेटर सेटिङ > ब्याजदर राख्ने तरिका मा घरेलु र साहु ब्याजका लागि दर कसरी राख्ने छान्नुहोस्, अनि ब्याज दर महलमा संख्या लेख्नुहोस्।',
  'help.interest.rate.2':
    'प्रतिशत: दर प्रतिशतमा लेख्नुहोस्। जस्तै मासिक सँग २ भनेको प्रति महिना २%।',
  'help.interest.rate.3':
    'रकम अनुसार रुपैयाँ: प्रति १००, प्रति १,००० वा अनुकूल रकमका लागि रुपैयाँ लेख्नुहोस्। जस्तै प्रति १०० सँग २ भनेको प्रत्येक रु. १०० मा रु. २, जुन २% बराबर हो।',
  'help.interest.rate.4':
    'अवधिले दर कति पटक लाग्छ भन्ने बताउँछ: वार्षिक, अर्धवार्षिक, त्रैमासिक, मासिक, साप्ताहिक वा दैनिक।',
  'help.interest.duration.q': 'समय अवधि कसरी राख्ने र गणना हुन्छ?',
  'help.interest.duration.1':
    'मिति दायरा: सुरु मिति र अन्तिम मिति ८ अंक (YYYYMMDD) मा लेख्नुहोस्; स्ल्यास आफैं थपिन्छ। अन्तिम मिति सुरु मितिकै बराबर हुन सक्छ (त्यसबेला अवधि र ब्याज शून्य हुन्छ), तर सुरु मितिभन्दा अघि हुनुहुँदैन। मिति वास्तविक पात्रोसँग जाँचिँदैन: महिना ०१ देखि १२ र दिन ०१ देखि ३२ हुनुपर्छ। दुई मितिबीचको समय उमेर क्यालकुलेटरमा जसरी नै निकालिन्छ।',
  'help.interest.duration.2':
    'सिधा अवधि: वर्ष, महिना र दिन पूर्ण संख्यामा लेख्नुहोस्। खाली महल शून्य मानिन्छ। महिना र दिन जति पनि हुन सक्छ; आफैं रूपान्तरण हुन्छ। कुल अवधि शून्यभन्दा बढी हुनुपर्छ।',
  'help.interest.duration.3':
    'दुवै तरिकाले एउटै सरल गणना प्रयोग गर्छन्: १ महिना = ३० दिन र १ वर्ष = १२ महिना = ३६० दिन। वास्तविक महिनाको लम्बाइ र लिप वर्ष प्रयोग हुँदैन, त्यसैले नतिजा बैंकको भन्दा केही फरक हुन सक्छ। सिधा अवधि १०,००० वर्षभन्दा कम हुनुपर्छ।',
  'help.interest.simple.q': 'घरेलु ब्याज कसरी हिसाब हुन्छ?',
  'help.interest.simple.1':
    'घरेलु ब्याज = P × (r ÷ १००) × t\nजम्मा रकम = P + घरेलु ब्याज',
  'help.interest.simple.2':
    'P = रुपैयाँमा मूलधन रकम।\nr = प्रति महिनाको दर, प्रतिशतमा। वार्षिक दरलाई १२ ले, अर्धवार्षिकलाई ६ ले र त्रैमासिकलाई ३ ले भाग गरिन्छ; मासिक दर जस्ताको तस्तै लिइन्छ; साप्ताहिक दरलाई ३० ÷ ७ ले र दैनिक दरलाई ३० ले गुणा गरिन्छ। रकम अनुसार रुपैयाँको दरलाई पहिले प्रतिशतमा बदलिन्छ (रुपैयाँ ÷ रकम × १००)।\nt = महिनामा समय = वर्ष × १२ + महिना + दिन ÷ ३०।',
  'help.interest.simple.3':
    'रु. १००,००० मा प्रति महिना २% ले १ वर्ष ६ महिना १५ दिन।\nt = १२ + ६ + १५ ÷ ३० = १८.५ महिना।\nघरेलु ब्याज = १००,००० × ०.०२ × १८.५ = रु. ३७,०००।\nजम्मा रकम = रु. १३७,०००।',
  'help.interest.simple.4':
    'वार्षिक १२% दर प्रति महिना १% हो। रु. ५०,००० को २७ महिनाको: ५०,००० × ०.०१ × २७ = रु. १३,५००।',
  'help.interest.compound.q': 'साहु ब्याज कसरी हिसाब हुन्छ?',
  'help.interest.compound.1':
    'पूरा भएको प्रत्येक पुँजीकरण अवधिमा एक पटक दर लाग्छ र हरेक पटक ब्याज रकममा थपिन्छ। सुरुमा पुँजीकरण अवधि दर अवधि नै हुन्छ। सेटिङ > क्यालकुलेटर सेटिङ > पुँजीकरणको अवधिमा अर्को छान्न सकिन्छ; त्यसले तपाईंले राख्ने दरको अर्थ फेर्दैन। अवधि दिनमा गणना हुन्छ: वार्षिक ३६०, अर्धवार्षिक १८०, त्रैमासिक ९०, मासिक ३०, साप्ताहिक ७, दैनिक १। अवधि पूरा नहुने बाँकी दिनहरूले हालको रकममा घरेलु ब्याज कमाउँछन्; त्यो भाग रकममा थपिँदैन।',
  'help.interest.compound.2':
    'रकम = P × (१ + i)^n\nबाँकी दिनको ब्याज = रकम × i × d ÷ D\nसाहु ब्याज = (रकम − P) + बाँकी दिनको ब्याज\nजम्मा रकम = P + साहु ब्याज',
  'help.interest.compound.3':
    'P = मूलधन रकम।\ni = एक पुँजीकरण अवधिको दर, दशमलवमा (वार्षिक पुँजीकरणमा वार्षिक १२% = ०.१२)।\nn = पूरा भएका पुँजीकरण अवधिको संख्या।\nd = अवधि पूरा नगर्ने बाँकी दिन।\nD = एक पुँजीकरण अवधिका दिन (जस्तै वार्षिकका ३६०)।',
  'help.interest.compound.4':
    'रु. १००,००० मा वार्षिक १२% ले २ वर्ष ६ महिना।\nn = २ पूरा वर्ष, d = १८० दिन, D = ३६०।\nरकम = १००,००० × १.१२ × १.१२ = रु. १२५,४४०।\nबाँकी दिनको ब्याज = १२५,४४० × ०.१२ × १८० ÷ ३६० = रु. ७,५२६.४०।\nसाहु ब्याज = २५,४४० + ७,५२६.४० = रु. ३२,९६६.४०।\nजम्मा रकम = रु. १३२,९६६.४०।',
  'help.interest.compound.5':
    'रु. १०,००० मा मासिक २% ले ३ महिना: १०,००० × १.०२ × १.०२ × १.०२ = रु. १०,६१२.०८, त्यसैले साहु ब्याज रु. ६१२.०८।',
  'help.interest.compound.6':
    'रु. १००,००० मा प्रति महिना हरेक रु. १०० मा रु. ३ ले १ वर्ष, फरक पुँजीकरण अवधिसहित। दरको अर्थ फेरिँदैन; पुँजीकरण मात्र फेरिन्छ, र एक अवधिको दर दिनका आधारमा मिलाइन्छ (३० दिनमा ३%)।\nमासिक पुँजीकरण: i = ०.०३, n = १२, त्यसैले साहु ब्याज रु. ४२,५७६.०९।\nवार्षिक पुँजीकरण: i = ०.०३ × १२ = ०.३६, n = १, त्यसैले साहु ब्याज रु. ३६,०००।',
  'help.age.steps.q': 'चरणबद्ध: उमेर वा दुई मितिबीचको समय कसरी निकाल्ने?',
  'help.age.steps.1':
    '१. टुल ट्याब खोलेर उमेर क्यालकुलेटर थिच्नुहोस्।\n२. मिति प्रणाली छान्नुहोस्: इस्वी संवत वा विक्रम संवत।\n३. सुरु मितिको वर्ष, महिना र दिन छान्नुहोस्, जस्तै जन्ममिति।\n४. अन्तिम मितिको वर्ष, महिना र दिन छान्नुहोस्।\n५. हिसाब गर्नुहोस् थिच्नुहोस्। नतिजामा वर्ष, महिना र दिन देखिन्छ।',
  'help.age.systems.q': 'इस्वी संवत र विक्रम संवतमा के फरक छ?',
  'help.age.systems.1':
    'तपाईंका दुवै मिति जुन प्रणालीका छन् त्यही छान्नुहोस्। इस्वी संवतका महिना जनवरीदेखि डिसेम्बर र विक्रम संवतका महिना बैशाखदेखि चैत्रसम्म देखिन्छन्। वर्षको सूची १९०० देखि २१०० सम्म हुन्छ।',
  'help.age.systems.2':
    'एपले इस्वी र विक्रम संवतबीच रूपान्तरण गर्दैन। दुवै मिति एउटै प्रणालीमा राख्नुहोस्। दुवै प्रणाली ठ्याक्कै एउटै सरल तरिकाले हिसाब हुन्छन्।',
  'help.age.systems.3':
    'दिनका विकल्प: इस्वी संवतमा हरेक महिना ०१ देखि ३१ र विक्रम संवतमा ०१ देखि ३२ सम्म दिन देखिन्छन्। कुनै महिनामा साँच्चै त्यति दिन छन् कि छैनन् (वा वर्ष लिप वर्ष हो कि होइन) एपले जाँच्दैन, त्यसैले त्यस्तो मिति स्वीकार हुन्छ र ३० दिनको सरल नियमले गणना हुन्छ।',
  'help.age.rules.q': 'नतिजा कसरी निकालिन्छ?',
  'help.age.rules.1':
    'दिन = अन्तिम दिन − सुरु दिन\nमहिना = अन्तिम महिना − सुरु महिना\nवर्ष = अन्तिम वर्ष − सुरु वर्ष',
  'help.age.rules.2':
    'प्रत्येक महिना ३० दिन र प्रत्येक वर्ष १२ महिना मानिन्छ। दिन ऋणात्मक आएमा एक महिना सापट लिइन्छ: ३० दिन थपेर महिनाबाट १ घटाइन्छ। त्यसपछि महिना ऋणात्मक आएमा एक वर्ष सापट लिइन्छ: १२ महिना थपेर वर्षबाट १ घटाइन्छ।',
  'help.age.rules.3':
    '२०५०/०५/२० देखि २०८२/०८/१५ सम्म।\nदिन: १५ − २० = −५, त्यसैले एक महिना सापट: २५ दिन।\nमहिना: ८ − ५ − १ = २।\nवर्ष: २०८२ − २०५० = ३२।\nनतिजा: ३२ वर्ष २ महिना २५ दिन।',
  'help.age.rules.4':
    '२०००/१०/१० देखि २०२६/०३/०५ सम्म।\nदिन: ५ − १० = −५, त्यसैले एक महिना सापट: २५ दिन।\nमहिना: ३ − १० − १ = −८, त्यसैले एक वर्ष सापट: ४ महिना।\nवर्ष: २०२६ − २००० − १ = २५।\nनतिजा: २५ वर्ष ४ महिना २५ दिन।',
  'help.age.approx.q': 'नतिजा किन अनुमानित मात्र हो?',
  'help.age.approx.1':
    'वास्तविक महिनाको लम्बाइ फरक-फरक हुन्छ र इस्वी संवतमा लिप वर्ष हुन्छ। एपले ३० दिनको महिना र १२ महिनाको वर्ष तोकेर प्रयोग गर्छ र वास्तविक पात्रो हेर्दैन, त्यसैले नतिजा वास्तविक पात्रोको फरकभन्दा केही दिन फरक हुन सक्छ।',
  'help.age.approx.2':
    'अन्तिम मिति सुरु मितिभन्दा अघि हुनुहुँदैन। ब्याज क्यालकुलेटरको मिति दायरामा पनि यही उमेर गणना प्रयोग हुन्छ।',
  'help.land.steps.q': 'चरणबद्ध: जमिनको क्षेत्रफल कसरी रूपान्तरण गर्ने?',
  'help.land.steps.1':
    '१. टुल ट्याब खोलेर जमिन एकाइ रूपान्तरण थिच्नुहोस्।\n२. जमिनको प्रकार छान्नुहोस्: तराई वा पहाड / हिमाल।\n३. इनपुट मोड छान्नुहोस्: एकल एकाइ वा मिश्रित एकाइ।\n४. एकल एकाइ: क्षेत्रफल लेख्नुहोस्, जस्तै २.५, र एकाइ छान्नुहोस्। मिश्रित एकाइ: कुनै पनि महल भर्नुहोस्; खाली महल शून्य मानिन्छ, तर कम्तीमा एउटा भर्नैपर्छ।\n५. हिसाब गर्नुहोस् थिच्नुहोस्। नतिजामा पहाडी, तराई र अन्य एकाइ समूहमा क्षेत्रफल देखिन्छ।',
  'help.land.steps.2':
    '१ वा २.५ जस्ता सादा संख्या लेख्नुहोस्। ऋणात्मक संख्या, अल्पविराम र अक्षर स्वीकार हुँदैन।',
  'help.land.units.q': 'कुन एकाइ समर्थित छन् र ती कसरी सम्बन्धित छन्?',
  'help.land.units.1':
    'तराई: बिघा, कठ्ठा र धुर। पहाड / हिमाल: रोपनी, आना, पैसा र दाम। नतिजामा वर्ग फिट, वर्ग मिटर, हेक्टर र एकड पनि देखिन्छ।',
  'help.land.units.2':
    '१ बिघा = २० कठ्ठा = ४०० धुर = ७२,९०० वर्ग फिट\n१ रोपनी = १६ आना = ६४ पैसा = २५६ दाम = ५,४७६ वर्ग फिट\n१ वर्ग फिट = ०.०९२९०३०४ वर्ग मिटर\n१ हेक्टर = १०,००० वर्ग मिटर\n१ एकड = ४,०४६.८५६४२२४ वर्ग मिटर',
  'help.land.how.q': 'रूपान्तरण कसरी हिसाब हुन्छ?',
  'help.land.how.1':
    'प्रत्येक क्षेत्रफललाई पहिले वर्ग फिटमा बदलिन्छ र सबै नतिजा त्यही जम्माबाट निकालिन्छ।',
  'help.land.how.2':
    'क्षेत्रफल (वर्ग फिट) = (मान × प्रति एकाइ वर्ग फिट) को जोड\nकुनै एकाइमा नतिजा = क्षेत्रफल (वर्ग फिट) ÷ प्रति एकाइ वर्ग फिट',
  'help.land.how.3':
    'प्रति एकाइ वर्ग फिट: बिघा ७२,९००; कठ्ठा ३,६४५; धुर १८२.२५; रोपनी ५,४७६; आना ३४२.२५; पैसा ८५.५६२५; दाम २१.३९०६२५।',
  'help.land.how.4':
    'पहाडी र तराई नतिजा पूरा ठूला एकाइ र सबैभन्दा सानो एकाइ (दाम वा धुर) मा बाँकी भागका रूपमा देखिन्छ। वर्ग फिट, वर्ग मिटर, हेक्टर र एकड सहित देखाइने सबै जमिन नतिजा बढीमा ४ दशमलव स्थानसम्म राउन्ड गरिन्छ, र अन्त्यका शून्य हटाइन्छ।',
  'help.land.examples.q': 'एकल एकाइ र मिश्रित एकाइ मोडले के गर्छन्?',
  'help.land.examples.1':
    'एकल एकाइले एउटै एकाइमा लेखिएको क्षेत्रफल रूपान्तरण गर्छ। मिश्रित एकाइले पहिले धेरै एकाइ जोड्छ, जस्तै १ बिघा, ४ कठ्ठा र १० धुर।',
  'help.land.examples.2':
    'एकल एकाइ, तराई: २.५ बिघा।\n२.५ × ७२,९०० = १८२,२५० वर्ग फिट।\nयो १,००० धुर हो, २ बिघा १० कठ्ठा ० धुर देखिन्छ।',
  'help.land.examples.3':
    'मिश्रित एकाइ, तराई: १ बिघा, ४ कठ्ठा, १० धुर।\n१ × ४०० + ४ × २० + १० = ४९० धुर।\n४९० × १८२.२५ = ८९,३०२.५ वर्ग फिट।',
  'help.land.examples.4':
    'मिश्रित एकाइ, पहाड / हिमाल: २ रोपनी, ३ आना।\n२ × ५,४७६ + ३ × ३४२.२५ = ११,९७८.७५ वर्ग फिट।',
  'help.basic.steps.q': 'चरणबद्ध: सामान्य क्यालकुलेटर कसरी प्रयोग गर्ने?',
  'help.basic.steps.1':
    '१. सेटिङ > क्यालकुलेटर सेटिङ खोलेर सामान्य क्यालकुलेटर खोल्नुहोस् र सुरक्षित गर्नुहोस् थिच्नुहोस्। एप पहिलो पटक राख्दा यो बन्द हुन्छ।\n२. टुल ट्याब खोलेर साधारण क्यालकुलेटर थिच्नुहोस्।\n३. अंकका कुञ्जी, दशमलव बिन्दु र चिन्हको कुञ्जी थिच्नुहोस्। तपाईंले बनाएको अभिव्यक्ति माथि देखिन्छ।\n४. अभिव्यक्ति पूरा भएपछि नतिजा त्यसको मुनि देखिन्छ। हिसाब टुंग्याउन = थिच्नुहोस्।\n५. सबै खाली गर्न C थिच्नुहोस्, वा अन्तिम अंक वा चिन्ह हटाउन DEL थिच्नुहोस्।',
  'help.basic.keys.q': 'कुञ्जीहरूले के गर्छन्?',
  'help.basic.keys.1':
    '० देखि ९ र दशमलव बिन्दु (.) ले संख्या बनाउँछन्। एउटा संख्यामा एउटा मात्र दशमलव बिन्दु हुन सक्छ र अनावश्यक अगाडिका शून्य हुँदैनन्; सुरुमा बिन्दु थिच्दा ० बन्छ।',
  'help.basic.keys.2':
    '+ ले जोड्छ, − ले घटाउँछ, × ले गुणन गर्छ र ÷ ले भाग गर्छ। mod ले भागको शेष दिन्छ। % प्रतिशत चिन्ह हो। = ले हिसाब टुंग्याउँछ। C ले सबै खाली गर्छ र DEL ले अन्तिम अंक वा चिन्ह मेट्छ।',
  'help.basic.keys.3':
    'चिन्हपछि तुरुन्तै अर्को चिन्ह थिचेमा नयाँले अघिल्लोलाई बदल्छ। सुरुमा वा ×, ÷ वा mod पछि − थिचेमा अर्को संख्या ऋणात्मक बन्छ, जस्तै ५ × −२।',
  'help.basic.order.q': 'कार्यहरू कुन क्रममा हुन्छन्?',
  'help.basic.order.1':
    '×, ÷ र mod + र − भन्दा पहिले हुन्छन्। एउटै तहका कार्य देब्रेबाट दायाँतिर हुन्छन्। कोष्ठक छैनन्।',
  'help.basic.order.2':
    '२ + ३ × ४ = १४ (पहिले ३ × ४)।\n१० ÷ ५ × २ = ४ (देब्रेबाट दायाँ)।\n१० − ५ − २ = ३।',
  'help.basic.percent.q': '% र mod कसरी काम गर्छन्?',
  'help.basic.percent.1':
    '% को अर्थ "१०० ले भाग" हो। % सिधै + वा − पछि आएमा त्यो देब्रेतिरको चलिरहेको जोडको प्रतिशत हुन्छ। अन्य ठाउँमा यो केवल भिन्न हो।',
  'help.basic.percent.2':
    '२०० + १०% = २२०।\n२०० − १०% = १८०।\n२०० × १०% = २०।\nएक्लै १०% = ०.१।',
  'help.basic.percent.3':
    'mod शेष हो, प्रतिशत होइन। नतिजाको चिन्ह देब्रे संख्याको जस्तै हुन्छ। % पछि संख्या आउन मिल्दैन, त्यसैले ५%३ मिल्दैन।',
  'help.basic.percent.4': '१० mod ३ = १।\n−१० mod ३ = −१।\n५.५ mod २ = १.५।',
  'help.basic.results.q': 'नतिजा र त्रुटि कसरी देखिन्छन्?',
  'help.basic.results.1':
    'अभिव्यक्ति पूरा हुनेबित्तिकै नतिजा त्यसको मुनि देखिन्छ, र = थिचेपछि ठूलो अक्षरमा देखिन्छ। नतिजा बढीमा १० दशमलव स्थानसम्म राउन्ड गरिन्छ र अन्त्यका शून्य हटाइन्छन्, त्यसैले १ ÷ ३ ले ०.३३३३३३३३३३ देखाउँछ।',
  'help.basic.results.2':
    '= पछि अंक वा दशमलव बिन्दु थिचेमा नयाँ हिसाब सुरु हुन्छ, अनि चिन्ह वा % थिचेमा नतिजाबाटै अघि बढ्छ। DEL ले टुंगिएको नतिजाबाट निस्किएर अन्तिम वस्तु मेट्छ।',
  'help.basic.results.3':
    'शून्यले भाग गर्दा, वा शून्यको mod लिँदा "शून्यले भाग गर्न सकिँदैन" देखिन्छ। मान्य हुनै नसक्ने अभिव्यक्तिमा "अमान्य अभिव्यक्ति" देखिन्छ। हिसाब सुरक्षित गरिँदैन।',
  'help.basic.offline.q': 'सामान्य क्यालकुलेटरलाई इन्टरनेट चाहिन्छ?',
  'help.basic.offline.1':
    'चाहिँदैन। यसले उपकरणमै हिसाब गर्छ र अफलाइन काम गर्छ। यो एपकै आफ्नै क्यालकुलेटर हो, फोनको क्यालकुलेटर एप होइन।',
  'help.general.language.q': 'भाषा वा थिम कसरी परिवर्तन गर्ने?',
  'help.general.language.1':
    'सेटिङ खोलेर भाषा (English वा नेपाली) र थिम (उज्यालो वा अँध्यारो) छान्नुहोस्। सेटिङ > हेडर सर्टकट मा हेडरमा तिनका सर्टकट बटन पनि देखाउन सकिन्छ।',
  'help.general.language.2':
    'तपाईंको छनोट यही उपकरणमा सुरक्षित हुन्छ र सधैं मान्य हुन्छ। थिम नछानेसम्म एपले फोनको उज्यालो वा अँध्यारो सेटिङ पछ्याउँछ।',
  'help.general.startup.q': 'सुरुमा खुल्ने स्क्रिन कसरी छान्ने?',
  'help.general.startup.1':
    'सेटिङ > सुरुवाती स्क्रिन खोलेर गृह, समाचार वा टुल छान्नुहोस्। परिवर्तन अर्को पटक एप सुरु गर्दा लागू हुन्छ।',
  'help.general.offline.q': 'इन्टरनेट बिना के काम गर्छ?',
  'help.general.offline.1':
    'यो सहयोग स्क्रिन, परिचय स्क्रिन, ब्याज, उमेर, जमिन र सामान्य क्यालकुलेटर (ती उपकरणमै हिसाब गर्छन्; सामान्य क्यालकुलेटर क्यालकुलेटर सेटिङबाट खोल्न सकिन्छ), सुरक्षित लेखहरू र हालै लोड गरेको समाचार अफलाइन काम गर्छन्।',
  'help.general.offline.2':
    'नयाँ समाचार लोड गर्न र वेबसाइट वा सामाजिक लिंक खोल्न इन्टरनेट चाहिन्छ।',
  'help.general.links.q': 'Madheshi.com वेबसाइट र सामाजिक लिंक कहाँ छन्?',
  'help.general.links.1': 'सेटिङ > परिचय र सहयोग > मधेशीको बारेमा खोल्नुहोस्।',

  'settings.app.section': 'एप',
  'settings.app.version': 'संस्करण {version}',
  'update.row.title': 'अपडेट जाँच गर्नुहोस्',
  'update.row.restart': 'अपडेट पूरा गर्न पुनः सुरु गर्नुहोस्',
  'update.row.hint': 'नयाँ संस्करण उपलब्ध छ कि छैन भनी गुगल प्लेलाई सोध्छ',
  'update.status.idle': 'नयाँ संस्करणका लागि गुगल प्ले जाँच्नुहोस्।',
  'update.status.checking': 'गुगल प्ले जाँच गर्दै…',
  'update.status.upToDate': 'तपाईंसँग पछिल्लो संस्करण छ।',
  'update.status.available': 'नयाँ संस्करण उपलब्ध छ।',
  'update.status.starting': 'अपडेट सुरु गर्दै…',
  'update.status.downloading': 'अपडेट डाउनलोड हुँदैछ… {percent}%',
  'update.status.downloadingUnknown': 'अपडेट डाउनलोड हुँदैछ…',
  'update.status.downloaded':
    'अपडेट डाउनलोड भयो। पूरा गर्न पुनः सुरु गर्नुहोस्।',
  'update.status.installing': 'अपडेट इन्स्टल गर्दै…',
  'update.status.installed': 'अपडेट इन्स्टल भयो।',
  'update.status.inProgress': 'गुगल प्लेले पहिल्यै अपडेट इन्स्टल गर्दैछ।',
  'update.status.notAllowed':
    'अपडेट छ, तर गुगल प्लेले अहिले यसलाई इन्स्टल गर्न सक्दैन। कृपया पछि फेरि प्रयास गर्नुहोस्।',
  'update.status.cancelled': 'अपडेट रद्द गरियो।',
  'update.status.failed': 'अपडेट पूरा हुन सकेन। कृपया फेरि प्रयास गर्नुहोस्।',
  'update.status.notEligible':
    'यो इन्स्टलका लागि गुगल प्ले मार्फत अपडेट उपलब्ध छैन। एप गुगल प्लेबाट इन्स्टल गरिएको बेला मात्र यो काम गर्छ।',
  'update.status.unsupported': 'यो उपकरणमा एपभित्रै अपडेट गर्न मिल्दैन।',
  'update.status.error':
    'अपडेट जाँच गर्न सकिएन। इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्।',
  'update.prompt.title': 'अपडेट उपलब्ध छ',
  'update.prompt.body':
    'गुगल प्लेमा नयाँ संस्करण तयार छ। डाउनलोड हुँदा पनि तपाईं एप चलाइरहन सक्नुहुन्छ।',
  'update.prompt.bodyImmediate':
    'गुगल प्लेमा नयाँ संस्करण तयार छ। यो महत्त्वपूर्ण अपडेट हो: गुगल प्लेले यसलाई इन्स्टल गरी एप पुनः सुरु गर्नेछ।',
  'update.prompt.updateNow': 'अहिले अपडेट गर्नुहोस्',
  'update.prompt.later': 'पछि',
  'update.restart.title': 'अपडेट तयार छ',
  'update.restart.body':
    'अपडेट डाउनलोड भइसकेको छ। इन्स्टल पूरा गर्न एप पुनः सुरु गर्नुहोस्।',
  'update.restart.now': 'अहिले पुनः सुरु गर्नुहोस्',
  'update.progress.label': 'अपडेट डाउनलोड हुँदैछ {percent}%',

  'settings.saveError':
    'यो सेटिङ यो उपकरणमा सुरक्षित गर्न सकिएन। एप बन्द गर्दा यो रिसेट हुन सक्छ।',
  'settings.loadError':
    'तपाईंका सुरक्षित सेटिङ लोड गर्न सकिएन। पूर्वनिर्धारित सेटिङ प्रयोग गरिँदैछ।',

  'header.switchToLight': 'उज्यालो थिममा बदल्नुहोस्',
  'header.switchToDark': 'अँध्यारो थिममा बदल्नुहोस्',
  'header.changeLanguage': 'भाषा परिवर्तन गर्नुहोस्',

  'tools.layout.label': 'देखाउने तरिका',
  'tools.layout.list': 'सूची दृश्य',
  'tools.layout.grid': 'ग्रिड दृश्य',
  'tools.search.label': 'टुल खोज्नुहोस्',
  'tools.search.placeholder': 'टुल खोज्नुहोस्',
  'tools.search.clear': 'खोजी मेटाउनुहोस्',
  'tools.search.empty': 'तपाईंको खोजीसँग मिल्ने कुनै टुल छैन।',
  'tools.count.one': '{count} टुल',
  'tools.count.other': '{count} टुल',
  'tools.status.available': 'उपलब्ध',
  'tools.status.comingSoon': 'चाँडै आउँदैछ',
  'tools.off': 'क्यालकुलेटर सेटिङमा बन्द छ',
  'tools.enable.title': 'यो क्यालकुलेटर खोल्ने?',
  'tools.enable.message': 'यो क्यालकुलेटर सेटिङमा बन्द छ।',
  'tools.enable.cancel': 'रद्द गर्नुहोस्',
  'tools.enable.confirm': 'खोलेर अगाडि बढ्नुहोस्',
  'tools.category.date': 'मिति क्यालकुलेटर',
  'tools.category.interest': 'ब्याज क्यालकुलेटर',
  'tools.category.land': 'जमिन क्यालकुलेटर',
  'tools.category.general': 'सामान्य क्यालकुलेटर',
  'tools.category.management': 'व्यवस्थापन टुल',
  'tools.category.freePlay': 'खेल र मनोरञ्जन',
  'tools.dateConverter.name': 'मिति रूपान्तरण (वि.सं./ई.सं.)',
  'tools.dateConverter.description':
    'विक्रम संवत र इस्वी संवत बीच मिति बदल्नुहोस्',
  'tools.dateDifference.name': 'मितिको अन्तर (वि.सं./ई.सं.)',
  'tools.dateDifference.description':
    'दुई मिति बीचको अवधि, अन्तिम मिति पूर्वनिर्धारित रूपमा आज',
  'tools.ageCalculator.name': 'उमेर क्यालकुलेटर (वि.सं./ई.सं.)',
  'tools.ageCalculator.description':
    'वि.सं. वा ई.सं. मितिबाट वर्ष, महिना र दिनमा उमेर',
  'tools.simpleInterest.name': 'घरेलु ब्याज',
  'tools.simpleInterest.description': 'साँवामा मात्र लाग्ने ब्याज',
  'tools.compoundInterest.name': 'साहु ब्याज',
  'tools.compoundInterest.description': 'हरेक अवधिमा साँवामा जोडिने ब्याज',
  'tools.emiCalculator.name': 'ईएमआई क्यालकुलेटर',
  'tools.emiCalculator.description': 'ऋणको मासिक किस्ता र कुल ब्याज',
  'tools.landUnitConverter.name': 'जमिन एकाइ रूपान्तरण',
  'tools.landUnitConverter.description':
    'तराई र पहाड / हिमालका क्षेत्रफल एकाइ बदल्नुहोस्',
  'tools.landValuation.name': 'जमिन मूल्य अनुमान',
  'tools.landValuation.description':
    'क्षेत्रफल र दरबाट जमिनको मूल्य अनुमान गर्नुहोस्',
  'tools.boundaryCalculator.name': 'सिमाना क्यालकुलेटर (POB)',
  'tools.boundaryCalculator.description':
    'सिमानाको साधारण नाप र सर्भे हिसाब: बिन्दु, निर्देशांक, बेयरिङ, दूरी, परिमिति, क्षेत्रफल र क्लोजर; तराई, पहाड र हिमाली एकाइमा',
  'tools.simpleCalculator.name': 'साधारण क्यालकुलेटर',
  'tools.simpleCalculator.description': 'जोड, घटाउ, गुणन र भाग',
  'tools.weightConverter.name': 'तौल रूपान्तरण',
  'tools.weightConverter.description': 'तौलका एकाइहरू बदल्नुहोस्',
  'tools.lengthConverter.name': 'लम्बाइ रूपान्तरण',
  'tools.lengthConverter.description': 'लम्बाइका एकाइहरू बदल्नुहोस्',
  'tools.volumeConverter.name': 'आयतन रूपान्तरण',
  'tools.volumeConverter.description': 'आयतनका एकाइहरू बदल्नुहोस्',
  'tools.temperatureConverter.name': 'तापक्रम रूपान्तरण',
  'tools.temperatureConverter.description':
    'सेल्सियस, फरेनहाइट र केल्भिन बीच बदल्नुहोस्',
  'tools.traditionalMeasurements.name': 'परम्परागत नेपाली नापतौल',
  'tools.traditionalMeasurements.description':
    'मुरी, पाथी र माना जस्ता परम्परागत एकाइ',
  'tools.loanManager.name': 'ऋण व्यवस्थापन',
  'tools.loanManager.description': 'ऋण र भुक्तानीको हिसाब राख्नुहोस्',
  'tools.shareManager.name': 'सेयर व्यवस्थापन',
  'tools.shareManager.description': 'आफ्नो सेयरको हिसाब राख्नुहोस्',
  'tools.groupSaving.name': 'सामूहिक बचत',
  'tools.groupSaving.description': 'समूहमा गरिने बचतको अभिलेख राख्नुहोस्',
  'tools.quiz.name': 'हाजिरीजवाफ',
  'tools.quiz.description': 'आफ्नो सामान्य ज्ञान जाँच्नुहोस्',
  'tools.ticTacToe.name': 'टिक-ट्याक-टो',
  'tools.ticTacToe.description': 'तीनवटा एकै लहरमा मिलाउने खेल',
  'tools.ludo.name': 'लुडो',
  'tools.ludo.description': 'पासा खेलिने लोकप्रिय खेल',
};
