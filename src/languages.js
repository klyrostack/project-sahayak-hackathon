/**
 * Sahayak — All 22 Scheduled Indian Languages + English (India)
 * Every constitutional Indian language has its own dedicated prompt pack
 * plus BCP-47 locale metadata for Web Speech API recognition and synthesis.
 */

'use strict';

const INDIAN_LANGUAGES = [
  { code: 'en-IN', name: 'English (India)', nativeName: 'English', script: 'Latin', speechFallback: 'en-IN' },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', speechFallback: 'hi-IN' },
  { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', script: 'Bengali', speechFallback: 'bn-IN' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', speechFallback: 'te-IN' },
  { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', script: 'Devanagari', speechFallback: 'mr-IN' },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', speechFallback: 'ta-IN' },
  { code: 'ur-IN', name: 'Urdu', nativeName: 'اردو', script: 'Arabic', speechFallback: 'ur-IN' },
  { code: 'gu-IN', name: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati', speechFallback: 'gu-IN' },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', speechFallback: 'kn-IN' },
  { code: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam', speechFallback: 'ml-IN' },
  { code: 'or-IN', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia', speechFallback: 'or-IN' },
  { code: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', speechFallback: 'pa-IN' },
  { code: 'as-IN', name: 'Assamese', nativeName: 'অসমীয়া', script: 'Bengali', speechFallback: 'bn-IN' },
  { code: 'mai-IN', name: 'Maithili', nativeName: 'मैथिली', script: 'Devanagari', speechFallback: 'hi-IN' },
  { code: 'sat-IN', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ / संताली', script: 'OlChiki', speechFallback: 'hi-IN' },
  { code: 'ks-IN', name: 'Kashmiri', nativeName: 'کٲشُر / कॉशुर', script: 'Arabic', speechFallback: 'ur-IN' },
  { code: 'ne-IN', name: 'Nepali', nativeName: 'नेपाली', script: 'Devanagari', speechFallback: 'ne-NP' },
  { code: 'kok-IN', name: 'Konkani', nativeName: 'कोंकणी', script: 'Devanagari', speechFallback: 'mr-IN' },
  { code: 'sd-IN', name: 'Sindhi', nativeName: 'سنڌي / सिन्धी', script: 'Arabic', speechFallback: 'ur-IN' },
  { code: 'doi-IN', name: 'Dogri', nativeName: 'डोगरी', script: 'Devanagari', speechFallback: 'hi-IN' },
  { code: 'mni-IN', name: 'Manipuri (Meitei)', nativeName: 'মৈতৈলোন্', script: 'Bengali', speechFallback: 'bn-IN' },
  { code: 'brx-IN', name: 'Bodo', nativeName: 'बड़ो', script: 'Devanagari', speechFallback: 'hi-IN' },
  { code: 'sa-IN', name: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Devanagari', speechFallback: 'hi-IN' },
];

const PROMPTS_BY_LANG = {
  'en-IN': {
    greeting:
      'Hello, you have reached Sahayak Cybercrime Assistance. Speak calmly in your own words—whether it is financial fraud, non-consensual photos or videos, account hacking, blackmail, or online harassment.',
    ack: 'Understood, I have noted that. ',
    askCategory: 'What cybercrime happened—money fraud, private photos or videos shared without consent, account hack, blackmail, or online threats?',
    askAmount: 'How much money was lost or demanded in rupees? Say "none" if no money was involved.',
    askBankOrApp: 'Which bank or payment app was used—such as SBI, HDFC, PhonePe, or Google Pay?',
    askUtr: 'Do you have the 12-digit UTR or Transaction ID in your bank SMS? Read it out, or say "skip".',
    askPlatform: 'Which app, website, or social media platform is involved—such as Instagram, WhatsApp, Telegram, Facebook, or Gmail?',
    askEvidenceContent: 'Briefly describe what happened—private photos/videos shared, fake profile, account hacked, or blackmail—and whether it is still online.',
    askTime: 'When did this incident happen—for example, yesterday evening at 7:30 PM, 20 minutes ago, or today morning?',
    askSuspect: 'Do you have the suspect phone number, UPI ID, username, or profile link? Share it now, or say "skip".',
    askIdentity: 'Almost done. Please say your full name and 10-digit mobile number for the cybercrime officer callback.',
    askPhone: 'Please say your 10-digit mobile number digit by digit so the officer can call you back.',
    askName: 'What is your full name for the official report?',
    confirmSummary: (summaryEn) =>
      `Please confirm your report: ${summaryEn} Say "confirm" to file immediately, or tell me any correction.`,
    filedReply: 'Confirmed. Your report is filed and prioritized on the Cyber-Cell Officer Dashboard.',
  },
  'hi-IN': {
    greeting:
      'नमस्ते, आप सहायक साइबरक्राइम सहायता से जुड़ गए हैं। कृपया शांति से बताएं क्या हुआ—पैसे की ठगी, बिना अनुमति फोटो/वीडियो फैलाना, अकाउंट हैक, ब्लैकमेल या ऑनलाइन धमकी।',
    ack: 'जी, मैंने यह लिख लिया है। ',
    askCategory: 'किस तरह का साइबर अपराध हुआ—पैसे की ठगी, बिना अनुमति फोटो/वीडियो, ब्लैकमेल, अकाउंट हैक या ऑनलाइन धमकी?',
    askAmount: 'कितने रुपये का नुकसान हुआ या माँगे गए? अगर पैसे की बात नहीं है तो "कोई नहीं" बोलें।',
    askBankOrApp: 'किस बैंक या पेमेंट ऐप से पैसे गए—जैसे SBI, HDFC, PhonePe या Google Pay?',
    askUtr: 'क्या आपके पास 12 अंकों का UTR नंबर है? बोलकर बताएं या "छोड़ें" कहें।',
    askPlatform: 'यह घटना किस ऐप या वेबसाइट पर हुई—जैसे Instagram, WhatsApp, Telegram, Facebook या Gmail?',
    askEvidenceContent: 'क्या हुआ संक्षेप में बताएं—बिना अनुमति फोटो/वीडियो, नकली प्रोफ़ाइल, अकाउंट हैक या ब्लैकमेल—और क्या यह अभी ऑनलाइन है?',
    askTime: 'यह घटना कब हुई—जैसे कल शाम 7:30 बजे, 20 मिनट पहले, या आज सुबह?',
    askSuspect: 'संदिग्ध का फोन नंबर, UPI ID, यूज़रनेम या लिंक बताएं, या "छोड़ें" कहें।',
    askIdentity: 'लगभग पूरा हो गया। आपका पूरा नाम और 10 अंकों का मोबाइल नंबर बताएं।',
    askPhone: 'कृपया अपना 10 अंकों का मोबाइल नंबर धीरे-धीरे बोलें।',
    askName: 'रिपोर्ट के लिए आपका पूरा नाम क्या है?',
    confirmSummary: () => 'कृपया स्क्रीन पर जानकारी जांच लें। सही है तो "कन्फर्म" बोलें, या बदलाव बताएं।',
    filedReply: 'पुष्टि हो गई। आपकी शिकायत दर्ज कर ली गई है और साइबर अधिकारी डैशबोर्ड पर भेज दी गई है।',
  },
  'bn-IN': {
    greeting:
      'নমস্কার, আপনি সহায়ক সাইবারক্রাইম সহায়তায় যুক্ত হয়েছেন। শান্ত হয়ে বলুন কী হয়েছে—টাকা প্রতারণা, অনুমতি ছাড়া ছবি/ভিডিও, অ্যাকাউন্ট হ্যাক বা ব্ল্যাকমেল।',
    ack: 'বুঝেছি, নোট করেছি। ',
    askCategory: 'কী ধরনের সাইবার অপরাধ হয়েছে বলুন?',
    askAmount: 'কত টাকা ক্ষতি হয়েছে বা দাবি করা হয়েছে? টাকা না হলে "না" বলুন।',
    askBankOrApp: 'কোন ব্যাংক বা পেমেন্ট অ্যাপ ব্যবহার হয়েছে?',
    askUtr: '১২ সংখ্যার UTR নম্বর থাকলে বলুন, নাহলে "বাদ দিন" বলুন।',
    askPlatform: 'কোন অ্যাপ বা প্ল্যাটফর্মে ঘটনাটি ঘটেছে (Instagram, WhatsApp, Facebook)?',
    askEvidenceContent: 'কী ধরনের ক্ষতি হয়েছে বলুন—ছবি/ভিডিও অপব্যবহার, ভুয়া প্রোফাইল বা ব্ল্যাকমেল?',
    askTime: 'ঘটনাটি কখন ঘটেছে—যেমন গতকাল সন্ধ্যা ৭:৩০ বা ২০ মিনিট আগে?',
    askSuspect: 'অভিযুক্তের ফোন নম্বর, UPI ID বা লিংক থাকলে বলুন, নাহলে "বাদ দিন" বলুন।',
    askIdentity: 'আপনার পুরো নাম ও ১০ সংখ্যার মোবাইল নম্বর বলুন।',
    askPhone: 'আপনার ১০ সংখ্যার মোবাইল নম্বরটি ধীরে ধীরে বলুন।',
    askName: 'আপনার পুরো নাম কী?',
    confirmSummary: () => 'তথ্যগুলো সঠিক থাকলে "কনফার্ম" বলুন।',
    filedReply: 'নিশ্চিত হয়েছে। আপনার অভিযোগ অফিসারের ড্যাশবোর্ডে পাঠানো হয়েছে।',
  },
  'te-IN': {
    greeting:
      'నమస్కారం, మీరు సహాయక్ సైబర్ క్రైమ్ సహాయానికి కనెక్ట్ అయ్యారు. డబ్బు మోసం, అనుమతి లేని ఫోటోలు/వీడియోలు, అకౌంట్ హ్యాక్ లేదా బ్లాక్‌మెయిల్ ఏదైనా ప్రశాంతంగా చెప్పండి.',
    ack: 'అర్థమైంది, నమోదు చేశాను. ',
    askCategory: 'ఏ రకమైన సైబర్ నేరం జరిగిందో చెప్పండి?',
    askAmount: 'ఎంత డబ్బు నష్టం జరిగింది లేదా అడిగారు? డబ్బు లేకపోతే "లేదు" అనండి.',
    askBankOrApp: 'ఏ బ్యాంకు లేదా పేమెంట్ యాప్ ద్వారా జరిగింది?',
    askUtr: '12 అంకెల UTR నంబర్ ఉంటే చెప్పండి లేదా "వదిలేయండి" అనండి.',
    askPlatform: 'ఏ యాప్ లేదా ప్లాట్‌ఫామ్‌లో జరిగింది?',
    askEvidenceContent: 'ఏమి జరిగిందో చెప్పండి—ఫోటోలు/వీడియోలు, నకిలీ ప్రొఫైల్ లేదా బెదిరింపు?',
    askTime: 'ఈ సంఘటన ఎప్పుడు జరిగింది?',
    askSuspect: 'నిందితుడి ఫోన్ నంబర్, UPI ID లేదా లింక్ ఉంటే చెప్పండి, లేకుంటే "వదిలేయండి" అనండి.',
    askIdentity: 'మీ పూర్తి పేరు మరియు 10 అంకెల మొబైల్ నంబర్ చెప్పండి.',
    askPhone: 'మీ 10 అంకెల మొబైల్ నంబర్ స్పష్టంగా చెప్పండి.',
    askName: 'మీ పూర్తి పేరు ఏమిటి?',
    confirmSummary: () => 'వివరాలు సరిగ్గా ఉంటే "కన్ఫర్మ్" అని చెప్పండి.',
    filedReply: 'ధృవీకరించబడింది. మీ ఫిర్యాదు అధికారికి పంపబడింది.',
  },
  'mr-IN': {
    greeting:
      'नमस्कार, तुम्ही सहाय्यक सायबरक्राइम मदतीशी जोडले आहात. आर्थिक फसवणूक, परवानगीशिवाय फोटो/व्हिडिओ, अकाउंट हॅक किंवा ब्लॅकमेल—शांतपणे सांगा.',
    ack: 'समजले, नोंद घेतली आहे. ',
    askCategory: 'कोणत्या प्रकारचा सायबर गुन्हा घडला ते सांगा.',
    askAmount: 'किती रुपयांचे नुकसान झाले? पैसे नसतील तर "नाही" म्हणा.',
    askBankOrApp: 'कोणती बँक किंवा पेमेंट अ‍ॅप वापरले गेले?',
    askUtr: '१२ अंकी UTR नंबर असल्यास सांगा, नाहीतर "वगळा" म्हणा.',
    askPlatform: 'कोणत्या अ‍ॅप किंवा वेबसाइटवर हे घडले?',
    askEvidenceContent: 'काय घडले ते थोडक्यात सांगा—फोटो/व्हिडिओ प्रसार, बनावट खाते किंवा धमकी?',
    askTime: 'ही घटना कधी घडली—उदा. काल संध्याकाळी ७:३० वाजता?',
    askSuspect: 'संशयिताचा फोन नंबर, UPI ID किंवा लिंक सांगा, नाहीतर "वगळा" म्हणा.',
    askIdentity: 'तुमचे पूर्ण नाव आणि १० अंकी मोबाईल नंबर सांगा.',
    askPhone: 'कृपया तुमचा १० अंकी मोबाईल नंबर स्पष्ट सांगा.',
    askName: 'तुमचे पूर्ण नाव काय आहे?',
    confirmSummary: () => 'माहिती बरोबर असल्यास "कन्फर्म" बोला.',
    filedReply: 'निश्चित झाले. तुमची तक्रार अधिकाऱ्याकडे पाठवली आहे.',
  },
  'ta-IN': {
    greeting:
      'வணக்கம், சகாயக் சைபர் கிரைம் உதவியில் இணைந்துள்ளீர்கள். பண மோசடி, அனுமதியின்றி புகைப்படம்/வீடியோ பகிர்வு, கணக்கு ஹேக், மிரட்டல் எதுவானாலும் கூறுங்கள்.',
    ack: 'புரிந்தது, குறித்துக் கொண்டேன். ',
    askCategory: 'என்ன வகையான சைபர் குற்றம் நடந்தது?',
    askAmount: 'எவ்வளவு ரூபாய் இழப்பு ஏற்பட்டது? பணம் இல்லை என்றால் "இல்லை" எனக் கூறுங்கள்.',
    askBankOrApp: 'எந்த வங்கி அல்லது செயலி பயன்படுத்தப்பட்டது?',
    askUtr: '12 இலக்க UTR எண் உள்ளதா? கூறுங்கள் அல்லது "தவிர்" எனக் கூறுங்கள்.',
    askPlatform: 'எந்த தளம் அல்லது செயலி சம்பந்தப்பட்டது?',
    askEvidenceContent: 'என்ன நடந்தது என்பதை சுருக்கமாகக் கூறுங்கள்.',
    askTime: 'இந்த சம்பவம் எப்போது நடந்தது?',
    askSuspect: 'சந்தேக நபரின் எண், UPI ID அல்லது இணைப்பு உள்ளதா? இல்லையெனில் "தவிர்" கூறுங்கள்.',
    askIdentity: 'உங்கள் முழுப் பெயர் மற்றும் 10 இலக்க கைபேசி எண்ணைக் கூறுங்கள்.',
    askPhone: 'உங்கள் 10 இலக்க கைபேசி எண்ணை தெளிவாகக் கூறுங்கள்.',
    askName: 'உங்கள் முழுப் பெயர் என்ன?',
    confirmSummary: () => 'விவரங்கள் சரியானால் "உறுதி" (Confirm) எனக் கூறுங்கள்.',
    filedReply: 'உறுதி செய்யப்பட்டது. உங்கள் புகார் அதிகாரிக்கு அனுப்பப்பட்டது.',
  },
  'ur-IN': {
    greeting:
      'آداب، آپ سہایک سائبر کرائم مدد سے جڑ گئے ہیں۔ بے فکر ہو کر بتائیں کیا ہوا—مالی دھوکہ دہی، بغیر اجازت تصویر/ویڈیو، اکاؤنٹ ہیک یا بلیک میل۔',
    ack: 'جی، میں نے یہ تفصیل نوٹ کر لی ہے۔ ',
    askCategory: 'براہ کرم بتائیں کس قسم کا سائبر جرم پیش آیا؟',
    askAmount: 'کتنے روپے کا نقصان ہوا؟ اگر پیسے نہیں گئے تو "نہیں" کہیں۔',
    askBankOrApp: 'کون سا بینک یا پیمنٹ ایپ استعمال ہوا؟',
    askUtr: 'کیا 12 ہندسوں کا UTR نمبر ہے؟ بتائیں یا "چھوڑیں" کہیں۔',
    askPlatform: 'کون سا ایپ یا سوشل میڈیا پلیٹ فارم شامل ہے؟',
    askEvidenceContent: 'مختصراً بتائیں کیا ہوا—تصویر/ویڈیو شیئر ہونا، جعلی پروفائل یا دھمکی؟',
    askTime: 'یہ واقعہ کب پیش آیا—مثلاً کل شام 7:30 بجے؟',
    askSuspect: 'ملزم کا فون نمبر، UPI ID یا لنک بتائیں، یا "چھوڑیں" کہیں۔',
    askIdentity: 'آپ کا پورا نام اور 10 ہندسوں کا موبائل نمبر بتائیں۔',
    askPhone: 'براہ کرم اپنا 10 ہندسوں کا موبائل نمبر واضح طور پر بتائیں۔',
    askName: 'رپورٹ کے لیے آپ کا پورا نام کیا ہے؟',
    confirmSummary: () => 'اگر تمام تفصیلات درست ہیں تو "کنفرم" بولیں۔',
    filedReply: 'تصدیق ہو گئی۔ آپ کی شکایت سائبر افسر کو بھیج دی گئی ہے۔',
  },
  'gu-IN': {
    greeting:
      'નમસ્તે, તમે સહાયક સાયબર ક્રાઇમ મદદ સાથે જોડાયા છો. નાણાકીય છેતરપિંડી, મંજૂરી વગર ફોટો/વીડિયો, એકાઉન્ટ હેક કે ધમકી—શાંતિથી જણાવો.',
    ack: 'સમજાયું, નોંધી લીધું છે. ',
    askCategory: 'કયા પ્રકારનો સાયબર ગુનો બન્યો તે જણાવો.',
    askAmount: 'કેટલા રૂપિયાનું નુકસાન થયું? પૈસા ન હોય તો "ના" કહો.',
    askBankOrApp: 'કઈ બેંક અથવા પેમેન્ટ એપ દ્વારા વ્યવહાર થયો?',
    askUtr: '૧૨ અંકનો UTR નંબર હોય તો જણાવો, નહીંતર "છોડો" કહો.',
    askPlatform: 'કઈ એપ કે પ્લેટફોર્મ સામેલ છે?',
    askEvidenceContent: 'શું નુકસાન થયું—ફોટો/વીડિયો પ્રસાર, નકલી પ્રોફાઇલ કે બ્લેકમેઇલ?',
    askTime: 'આ ઘટના ક્યારે બની?',
    askSuspect: 'શંકાસ્પદ ફોન નંબર, UPI ID અથવા લિંક હોય તો જણાવો.',
    askIdentity: 'તમારું પૂરું નામ અને ૧૦ અંકનો મોબાઇલ નંબર જણાવો.',
    askPhone: 'તમારો ૧૦ અંકનો મોબાઇલ નંબર સ્પષ્ટ જણાવો.',
    askName: 'તમારું પૂરું નામ શું છે?',
    confirmSummary: () => 'બધી વિગતો સાચી હોય તો "કન્ફર્મ" બોલો.',
    filedReply: 'પુષ્ટિ થઈ. તમારી ફરિયાદ અધિકારીને મોકલાઈ છે.',
  },
  'kn-IN': {
    greeting:
      'ನಮಸ್ಕಾರ, ನೀವು ಸಹಾಯಕ್ ಸೈಬರ್ ಕ್ರೈಮ್ ಸಹಾಯಕ್ಕೆ ಸಂಪರ್ಕಿಸಿದ್ದೀರಿ. ಹಣದ ವಂಚನೆ, ಅನುಮತಿಯಿಲ್ಲದೆ ಫೋಟೋ/ವಿಡಿಯೋ ಹಂಚಿಕೆ, ಖಾತೆ ಹ್ಯಾಕ್ ಅಥವಾ ಬೆದರಿಕೆ ತಿಳಿಸಿ.',
    ack: 'ಅರ್ಥವಾಯಿತು, ದಾಖಲಿಸಿಕೊಂಡಿದ್ದೇನೆ. ',
    askCategory: 'ಯಾವ ರೀತಿಯ ಸೈಬರ್ ಅಪರಾಧ ನಡೆದಿದೆ?',
    askAmount: 'ಎಷ್ಟು ಹಣ ನಷ್ಟವಾಗಿದೆ? ಹಣ ಇಲ್ಲದಿದ್ದರೆ "ಇಲ್ಲ" ಎನ್ನಿ.',
    askBankOrApp: 'ಯಾವ ಬ್ಯಾಂಕ್ ಅಥವಾ ಪೇಮೆಂಟ್ ಆ್ಯಪ್ ಬಳಸಲಾಗಿದೆ?',
    askUtr: '12 ಅಂಕಿಯ UTR ಸಂಖ್ಯೆ ಇದ್ದರೆ ತಿಳಿಸಿ ಅಥವಾ "ಬಿಡಿ" ಎನ್ನಿ.',
    askPlatform: 'ಯಾವ ಆ್ಯಪ್ ಅಥವಾ ವೇದಿಕೆ ಒಳಗೊಂಡಿದೆ?',
    askEvidenceContent: 'ಏನು ತೊಂದರೆಯಾಗಿದೆ ಎಂಬುದನ್ನು ಸಂಕ್ಷಿಪ್ತವಾಗಿ ತಿಳಿಸಿ.',
    askTime: 'ಈ ಘಟನೆ ಯಾವಾಗ ನಡೆಯಿತು?',
    askSuspect: 'ಶಂಕಿತರ ಫೋನ್ ಸಂಖ್ಯೆ, UPI ID ಅಥವಾ ಲಿಂಕ್ ಇದ್ದರೆ ತಿಳಿಸಿ.',
    askIdentity: 'ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು ಮತ್ತು 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ತಿಳಿಸಿ.',
    askPhone: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ.',
    askName: 'ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು ಏನು?',
    confirmSummary: () => 'ವಿವರಗಳು ಸರಿಯಾಗಿದ್ದರೆ "ಕನ್ಫರ್ಮ್" ಎಂದು ಹೇಳಿ.',
    filedReply: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ದೂರು ಅಧಿಕಾರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.',
  },
  'ml-IN': {
    greeting:
      'നമസ്കാരം, നിങ്ങൾ സഹായക് സൈബർ ക്രൈം സഹായവുമായി ബന്ധപ്പെട്ടിരിക്കുന്നു. പണത്തട്ടിപ്പ്, അനുവാദമില്ലാതെ ഫോട്ടോ/വീഡിയോ, അക്കൗണ്ട് ഹാക്ക്, ഭീഷണി എന്തുതന്നെയായാലും പറയൂ.',
    ack: 'മനസ്സിലായി, രേഖപ്പെടുത്തി. ',
    askCategory: 'ഏത് തരത്തിലുള്ള സൈബർ കുറ്റകൃത്യമാണ് നടന്നത്?',
    askAmount: 'എത്ര രൂപ നഷ്ടപ്പെട്ടു? പണമില്ലെങ്കിൽ "ഇല്ല" എന്ന് പറയുക.',
    askBankOrApp: 'ഏത് ബാങ്ക് അല്ലെങ്കിൽ പേയ്‌മെന്റ് ആപ്പ് ആണ് ഉപയോഗിച്ചത്?',
    askUtr: '12 അക്ക UTR നമ്പർ ഉണ്ടെങ്കിൽ പറയുക അല്ലെങ്കിൽ "ഒഴിവാക്കുക" പറയുക.',
    askPlatform: 'ഏത് ആപ്പ് അല്ലെങ്കിൽ പ്ലാറ്റ്‌ഫോം ആണ് ഉൾപ്പെട്ടിരിക്കുന്നത്?',
    askEvidenceContent: 'എന്താണ് സംഭവിച്ചതെന്ന് ചുരുക്കത്തിൽ പറയൂ.',
    askTime: 'ഈ സംഭവം എപ്പോഴാണ് നടന്നത്?',
    askSuspect: 'സംശയിക്കുന്ന ആളുടെ നമ്പർ, UPI ID അല്ലെങ്കിൽ ലിങ്ക് ഉണ്ടെങ്കിൽ പറയുക.',
    askIdentity: 'നിങ്ങളുടെ മുഴുവൻ പേരും 10 അക്ക മൊബൈൽ നമ്പറും പറയൂ.',
    askPhone: 'നിങ്ങളുടെ 10 അക്ക മൊബൈൽ നമ്പർ വ്യക്തമായി പറയൂ.',
    askName: 'നിങ്ങളുടെ മുഴുവൻ പേര് എന്താണ്?',
    confirmSummary: () => 'വിവരങ്ങൾ ശരിയാണെങ്കിൽ "കൺഫേം" എന്ന് പറയൂ.',
    filedReply: 'സ്ഥിരീകരിച്ചു. നിങ്ങളുടെ പരാതി ഉദ്യോഗസ്ഥർക്ക് അയച്ചിട്ടുണ്ട്.',
  },
  'or-IN': {
    greeting:
      'ନମସ୍କାର, ଆପଣ ସହାୟକ ସାଇବର କ୍ରାଇମ୍ ସହାୟତାରେ ଯୋଡ଼ି ହୋଇଛନ୍ତି। ଟଙ୍କା ଠକେଇ, ବିନା ଅନୁମତିରେ ଫଟୋ/ଭିଡିଓ, ଆକାଉଣ୍ଟ ହ୍ୟାକ୍ କିମ୍ବା ଧମକ—ଶାନ୍ତ ଭାବରେ କୁହନ୍ତୁ।',
    ack: 'ବୁଝିଲି, ନୋଟ୍ କରିଛି। ',
    askCategory: 'କେଉଁ ପ୍ରକାର ସାଇବର ଅପରାଧ ଘଟିଛି କୁହନ୍ତୁ।',
    askAmount: 'କେତେ ଟଙ୍କା କ୍ଷତି ହୋଇଛି? ଟଙ୍କା ନଥିଲେ "ନା" କୁହନ୍ତୁ।',
    askBankOrApp: 'କେଉଁ ବ୍ୟାଙ୍କ କିମ୍ବା ପେମେଣ୍ଟ ଆପ୍ ବ୍ୟବହାର ହୋଇଛି?',
    askUtr: '୧୨ ଅଙ୍କର UTR ନମ୍ବର ଥିଲେ କୁହନ୍ତୁ କିମ୍ବା "ଛାଡନ୍ତୁ" କୁହନ୍ତୁ।',
    askPlatform: 'କେଉଁ ଆପ୍ କିମ୍ବା ପ୍ଲାଟଫର୍ମ ଜଡ଼ିତ ଅଛି?',
    askEvidenceContent: 'କଣ ଘଟିଛି ସଂକ୍ଷେପରେ କୁହନ୍ତୁ।',
    askTime: 'ଏହି ଘଟଣା କେବେ ଘଟିଲା?',
    askSuspect: 'ସନ୍ଦେହଜନକ ନମ୍ବର, UPI ID କିମ୍ବା ଲିଙ୍କ୍ ଥିଲେ କୁହନ୍ତୁ।',
    askIdentity: 'ଆପଣଙ୍କ ପୂରା ନାମ ଏବଂ ୧୦ ଅଙ୍କର ମୋବାଇଲ୍ ନମ୍ବର କୁହନ୍ତୁ।',
    askPhone: 'ଆପଣଙ୍କ ୧୦ ଅଙ୍କର ମୋବାଇଲ୍ ନମ୍ବର ସ୍ପଷ୍ଟ ଭାବରେ କୁହନ୍ତୁ।',
    askName: 'ଆପଣଙ୍କ ପୂରା ନାମ କଣ?',
    confirmSummary: () => 'ସବୁ ତଥ୍ୟ ଠିକ୍ ଥିଲେ "କନଫର୍ମ" କୁହନ୍ତୁ।',
    filedReply: 'ନିଶ୍ଚିତ ହେଲା। ଆପଣଙ୍କ ଅଭିଯୋଗ ଅଧିକାରୀଙ୍କ ନିକଟକୁ ପଠାଯାଇଛି।',
  },
  'pa-IN': {
    greeting:
      'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਤੁਸੀਂ ਸਹਾਇਕ ਸਾਈਬਰ ਕ੍ਰਾਈਮ ਮਦਦ ਨਾਲ ਜੁੜੇ ਹੋ। ਪੈਸੇ ਦੀ ਠੱਗੀ, ਬਿਨਾਂ ਇਜਾਜ਼ਤ ਫੋਟੋ/ਵੀਡੀਓ, ਖਾਤਾ ਹੈਕ ਜਾਂ ਧਮਕੀ—ਸ਼ਾਂਤੀ ਨਾਲ ਦੱਸੋ।',
    ack: 'ਸਮਝ ਗਿਆ, ਨੋਟ ਕਰ ਲਿਆ ਹੈ। ',
    askCategory: 'ਕਿਸ ਤਰ੍ਹਾਂ ਦਾ ਸਾਈਬਰ ਅਪਰਾਧ ਹੋਇਆ ਹੈ, ਦੱਸੋ।',
    askAmount: 'ਕਿੰਨੇ ਰੁਪਏ ਦਾ ਨੁਕਸਾਨ ਹੋਇਆ? ਪੈਸੇ ਨਹੀਂ ਤਾਂ "ਨਹੀਂ" ਕਹੋ।',
    askBankOrApp: 'ਕਿਹੜਾ ਬੈਂਕ ਜਾਂ ਪੇਮੈਂਟ ਐਪ ਵਰਤਿਆ ਗਿਆ?',
    askUtr: '12 ਅੰਕਾਂ ਦਾ UTR ਨੰਬਰ ਦੱਸੋ ਜਾਂ "ਛੱਡੋ" ਕਹੋ।',
    askPlatform: 'ਕਿਹੜਾ ਐਪ ਜਾਂ ਪਲੇਟਫਾਰਮ ਸ਼ਾਮਲ ਹੈ?',
    askEvidenceContent: 'ਦੱਸੋ ਕੀ ਨੁਕਸਾਨ ਹੋਇਆ—ਫੋਟੋ/ਵੀਡੀਓ, ਨਕਲੀ ਖਾਤਾ ਜਾਂ ਬਲੈਕਮੇਲ?',
    askTime: 'ਇਹ ਘਟਨਾ ਕਦੋਂ ਵਾਪਰੀ?',
    askSuspect: 'ਸ਼ੱਕੀ ਦਾ ਫੋਨ ਨੰਬਰ, UPI ID ਜਾਂ ਲਿੰਕ ਦੱਸੋ।',
    askIdentity: 'ਤੁਹਾਡਾ ਪੂਰਾ ਨਾਮ ਅਤੇ 10 ਅੰਕਾਂ ਦਾ ਮੋਬਾਈਲ ਨੰਬਰ ਦੱਸੋ।',
    askPhone: 'ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ 10 ਅੰਕਾਂ ਦਾ ਮੋਬਾਈਲ ਨੰਬਰ ਸਾਫ਼ ਬੋਲੋ।',
    askName: 'ਤੁਹਾਡਾ ਪੂਰਾ ਨਾਮ ਕੀ ਹੈ?',
    confirmSummary: () => 'ਜੇ ਸਾਰੀ ਜਾਣਕਾਰੀ ਸਹੀ ਹੈ ਤਾਂ "ਕਨਫਰਮ" ਬੋਲੋ।',
    filedReply: 'ਪੁਸ਼ਟੀ ਹੋ ਗਈ। ਤੁਹਾਡੀ ਸ਼ਿਕਾਇਤ ਅਧਿਕਾਰੀ ਨੂੰ ਭੇਜ ਦਿੱਤੀ ਗਈ ਹੈ।',
  },
  'as-IN': {
    greeting:
      'নমস্কাৰ, আপুনি সহায়ক চাইবাৰ ক্ৰাইম সহায়ত সংযুক্ত হৈছে। টকা প্ৰতাৰণা, অনুমতি অবিহনে ফটো/ভিডিঅ’, একাউণ্ট হেক বা ভাবুকি—শান্ত হৈ কওক।',
    ack: 'বুজিছোঁ, টুকি লৈছোঁ। ',
    askCategory: 'কি ধৰণৰ চাইবাৰ অপৰাধ হৈছে কওক।',
    askAmount: 'কিমান টকা ক্ষতি হৈছে? টকা নহ’লে "নহয়" কওক।',
    askBankOrApp: 'কোন বেংক বা পেমেণ্ট এপ ব্যৱহাৰ হৈছিল?',
    askUtr: '১২টা সংখ্যাৰ UTR নম্বৰ থাকিলে কওক বা "এৰক" কওক।',
    askPlatform: 'কোন এপ বা প্লেটফৰ্ম জড়িত আছে?',
    askEvidenceContent: 'কি ঘটিছে চমুকৈ কওক।',
    askTime: 'ঘটনাটো কেতিয়া ঘটিছিল?',
    askSuspect: 'সন্দেহজনক ফোন নম্বৰ, UPI ID বা লিংক থাকিলে কওক।',
    askIdentity: 'আপোনাৰ সম্পূৰ্ণ নাম আৰু ১০টা সংখ্যাৰ মোবাইল নম্বৰ কওক।',
    askPhone: 'অনুগ্ৰহ কৰি আপোনাৰ ১০টা সংখ্যাৰ মোবাইল নম্বৰ স্পষ্টকৈ কওক।',
    askName: 'আপোনাৰ সম্পূৰ্ণ নাম কি?',
    confirmSummary: () => 'সকলো তথ্য শুদ্ধ হ’লে "কনফাৰ্ম" বুলি কওক।',
    filedReply: 'নিশ্চিত হ’ল। আপোনাৰ অভিযোগ বিষয়াৰ ড্যাশব’ৰ্ডলৈ পঠিওৱা হৈছে।',
  },
  'mai-IN': {
    greeting:
      'प्रणाम, अहाँ सहायक साइबरक्राइम सहायता सँ जुड़ल छी। शांति सँ बताउ की भेल—पइसाक ठगी, बिना अनुमति फोटो/वीडियो, खाता हैक वा धमकी।',
    ack: 'ठीक छै, हम लिख लेलहुँ। ',
    askCategory: 'कोन तरहक साइबर अपराध भेल अछि से बताउ।',
    askAmount: 'कतेक टाका के नुकसान भेल? पइसा नहि तँ "नहि" कहू।',
    askBankOrApp: 'कोन बैंक वा पेमेंट ऐप सँ पइसा गेल?',
    askUtr: '12 अंकक UTR नंबर अछि तँ बताउ, नहि तँ "छोड़ू" कहू।',
    askPlatform: 'कोन ऐप वा वेबसाइट पर ई घटना भेल?',
    askEvidenceContent: 'संक्षेप मे बताउ की नुकसान भेल अछि।',
    askTime: 'ई घटना कहिया भेल?',
    askSuspect: 'संदिग्धक फोन नंबर, UPI ID वा लिंक अछि तँ बताउ।',
    askIdentity: 'अहाँ अपन पूरा नाम आ 10 अंकक मोबाइल नंबर बताउ।',
    askPhone: 'अपन 10 अंकक मोबाइल नंबर साफ-साफ बोलू।',
    askName: 'अहाँक पूरा नाम की अछि?',
    confirmSummary: () => 'सब जानकारी सही अछि तँ "कन्फर्म" बोलू।',
    filedReply: 'पुष्टि भऽ गेल। अहाँक शिकायत साइबर अधिकारी लग पठा देल गेल अछि।',
  },
  'sat-IN': {
    greeting:
      'ᱡᱚᱦᱟᱨ, ᱥᱟᱦᱟᱭᱚᱠ ᱥᱟᱭᱵᱚᱨ ᱠᱨᱟᱭᱤᱢ ᱜᱚᱲᱚ ᱨᱮ ᱥᱟᱹᱜᱩᱱ ᱫᱟᱨᱟᱢ। ᱴᱟᱠᱟ ᱴᱷᱚᱠᱟᱣ, ᱵᱟᱝ ᱵᱟᱰᱟᱭ ᱛᱮ ᱯᱷᱚᱴᱚ/ᱵᱤᱰᱤᱭᱳ ᱯᱟᱥᱱᱟᱣ, ᱟᱨ ᱵᱟᱝᱠᱷᱟᱱ ᱮᱠᱟᱣᱩᱱᱴ ᱦᱮᱠ—ᱥᱟᱱᱛᱤ ᱛᱮ ᱞᱟᱹᱭ ᱢᱮ।',
    ack: 'ᱵᱩᱡᱷᱟᱹᱣ ᱠᱮᱫᱟᱹᱧ, ᱚᱞ ᱠᱮᱫᱟᱹᱧ। ',
    askCategory: 'ᱪᱮᱫ ᱞᱮᱠᱟᱱ ᱥᱟᱭᱵᱚᱨ ᱠᱟᱹᱢᱤ ᱦᱩᱭ ᱟᱠᱟᱱᱟ ᱞᱟᱹᱭ ᱢᱮ?',
    askAmount: 'ᱛᱤᱱᱟᱹᱜ ᱴᱟᱠᱟ ᱠᱷᱚᱛᱤ ᱦᱩᱭ ᱟᱠᱟᱱᱟ? ᱴᱟᱠᱟ ᱵᱟᱝ ᱠᱷᱟᱱ "ᱵᱟᱝ" ᱢᱮᱱ ᱢᱮ।',
    askBankOrApp: 'ᱚᱠᱟ ᱵ্যাᱸᱠ ᱟᱨ ᱵᱟᱝ ᱯᱮᱢᱮᱱᱴ ᱮᱯ ᱛᱮ ᱴᱟᱠᱟ ᱪᱟᱞᱟᱣ ᱟᱠᱟᱱᱟ?',
    askUtr: '᱑᱒ ᱟᱸᱠ ᱨᱮᱭᱟᱜ UTR ᱱᱚᱢᱵᱚᱨ ᱢᱮᱱᱟᱜ ᱠᱷᱟᱱ ᱞᱟᱹᱭ ᱢᱮ ᱟᱨ ᱵᱟᱝᱠᱷᱟᱱ "ᱤᱠᱟᱹ ᱠᱟᱜ ᱢᱮ" (skip) ᱢᱮᱱ ᱢᱮ।',
    askPlatform: 'ᱚᱠᱟ ᱮᱯ ᱟᱨ ᱵᱟᱝ ᱣᱮᱵᱽᱥᱟᱭᱤᱴ ᱨᱮ ᱦᱩᱭ ᱟᱠᱟᱱᱟ?',
    askEvidenceContent: 'ᱪᱮᱫ ᱦᱩᱭ ᱟᱠᱟᱱᱟ ᱠᱷᱟᱴᱚ ᱛᱮ ᱞᱟᱹᱭ ᱢᱮ।',
    askTime: 'ᱱᱚᱣᱟ ᱜᱷᱚᱴᱱᱟ ᱛᱤᱥ ᱦᱩᱭ ᱟᱠᱟᱱᱟ?',
    askSuspect: 'ᱥᱚᱱᱫᱮᱦᱚ ᱦᱚᱲᱟᱜ ᱯᱷᱚᱱ ᱱᱚᱢᱵᱚᱨ, UPI ID ᱟᱨ ᱵᱟᱝ ᱞᱤᱝᱠ ᱞᱟᱹᱭ ᱢᱮ।',
    askIdentity: 'ᱟᱢᱟᱜ ᱯᱩᱨᱟᱹ ᱧᱩᱛᱩᱢ ᱟᱨ ᱑᱐ ᱟᱸᱠ ᱨᱮᱭᱟᱜ ᱢᱚᱵᱟᱭᱤᱞ ᱱᱚᱢᱵᱚᱨ ᱞᱟᱹᱭ ᱢᱮ।',
    askPhone: 'ᱟᱢᱟᱜ ᱑᱐ ᱟᱸᱠ ᱨᱮᱭᱟᱜ ᱢᱚᱵᱟᱭᱤᱞ ᱱᱚᱢᱵᱚᱨ ᱥᱟᱯᱷᱟ ᱛᱮ ᱞᱟᱹᱭ ᱢᱮ।',
    askName: 'ᱟᱢᱟᱜ ᱯᱩᱨᱟᱹ ᱧᱩᱛᱩᱢ ᱪᱮᱫ ᱠᱟᱱᱟ?',
    confirmSummary: () => 'ᱡᱚᱛᱚ ᱠᱟᱛᱷᱟ ᱴᱷᱤᱠ ᱜᱮᱭᱟ ᱠᱷᱟᱱ "ᱠᱚᱱᱯᱷᱚᱨᱢ" (Confirm) ᱢᱮᱱ ᱢᱮ।',
    filedReply: 'ᱯᱩᱨᱟᱹᱣ ᱮᱱᱟ। ᱟᱢᱟᱜ ᱚᱵᱷᱤᱡᱚᱜᱽ ᱥᱟᱭᱵᱚᱨ ᱚᱯᱷᱤᱥᱟᱨ ᱴᱷᱮᱱ ᱠᱩᱞ ᱮᱱᱟ।',
  },
  'ks-IN': {
    greeting:
      'آداب، تُہؠ چِھو سہایک سائبر کرائم مدَتَس سۭتؠ جُڑمٕتؠ۔ مہربٲنی کٔرِتھ ؤنِو کیا گوٚو—پونٛسَن ہُنٛد دھوکہ، بِنا اجازت فوٹو یا ویڈیو، اکاؤنٹ ہیک یا دھمکی۔',
    ack: 'اچھا، مےٚ کوٚر یہِ نوٹ۔ ',
    askCategory: 'کُس قٕسمُک سائبر جُرم گوٚو، مہربٲنی کٔرِتھ ؤنِو؟',
    askAmount: 'کۭتؠ روپیہ گٔؠ نقصان؟ اگر پونٛسہٕ چھِنہٕ شامل تیلہِ ؤنِو "نہ"۔',
    askBankOrApp: 'کُس بینک یا پیمنٹ ایپ اوس اِستعمال گومُت؟',
    askUtr: 'کیٛا تُہؠ نش چھا 12 ہندسَن ہُنٛد UTR نمبر؟ ؤنِو یا "ترٲوِو" (skip) ؤنِو۔',
    askPlatform: 'کُس ایپ یا سوشل میڈیا چُھ شامل (Instagram, WhatsApp)؟',
    askEvidenceContent: 'مختصر ؤنِو کیا نقصان گوٚو—فوٹو/ویڈیو، جعلی پروفائل یا بلیک میل؟',
    askTime: 'یہِ واقعہ کَر گوٚو—مثلاً راتھ شامَس 7:30 بجے؟',
    askSuspect: 'ملزمُک فون نمبر، UPI ID یا لنک ؤنِو۔',
    askIdentity: 'تُہُنٛد پُورٕ ناو تہٕ 10 ہندسَن ہُنٛد موبائل نمبر ؤنِو۔',
    askPhone: 'پنُن 10 ہندسَن ہُنٛد موبائل نمبر ؤنِو صاف صاف۔',
    askName: 'تُہُنٛد پُورٕ ناو کیا چُھ؟',
    confirmSummary: () => 'اگر تمام تفصیلات ٹھیک چِھ تیلہِ ؤنِو "کنفرم"۔',
    filedReply: 'تصدیق گٔؠ۔ تُہُنٛز شکایت آیہ سائبر افسرَس کُن سوزنہٕ۔',
  },
  'ne-IN': {
    greeting:
      'नमस्ते, तपाईं सहायक साइबरक्राइम सहायतामा जोडिनुभएको छ। कृपया शान्त भएर भन्नुहोस् के भयो—रकम ठगी, अनुमति बिना फोटो/भिडियो, खाता ह्याक वा ब्ल्याकमेल।',
    ack: 'बुझें, मैले टिपेको छु। ',
    askCategory: 'कस्तो प्रकारको साइबर अपराध भयो बताउनुहोस्।',
    askAmount: 'कति रुपैयाँ नोक्सान भयो? पैसा होइन भने "छैन" भन्नुहोस्।',
    askBankOrApp: 'कुन बैंक वा पेमेन्ट एप प्रयोग भयो?',
    askUtr: '१२ अंकको UTR नम्बर छ भने भन्नुहोस्, नत्र "छोड्नुहोस्" भन्नुहोस्।',
    askPlatform: 'कुन एप वा वेबसाइटमा यो घटना भयो?',
    askEvidenceContent: 'के भयो छोटकरीमा बताउनुहोस्—फोटो/भिडियो, नक्कली प्रोफाइल वा धम्की?',
    askTime: 'यो घटना कहिले भयो—जस्तै हिजो बेलुका ७:३० बजे?',
    askSuspect: 'संदिग्धको फोन नम्बर, UPI ID वा लिङ्क छ भने भन्नुहोस्।',
    askIdentity: 'तपाईंको पूरा नाम र १० अंकको मोबाइल नम्बर भन्नुहोस्।',
    askPhone: 'तपाईंको १० अंकको मोबाइल नम्बर स्पष्ट भन्नुहोस्।',
    askName: 'तपाईंको पूरा नाम के हो?',
    confirmSummary: () => 'सबै विवरण ठीक छ भने "कन्फर्म" भन्नुहोस्।',
    filedReply: 'पुष्टि भयो। तपाईंको उजुरी साइबर अधिकृतको ड्यासबोर्डमा पठाइएको छ।',
  },
  'kok-IN': {
    greeting:
      'नमस्कार, तुमी सहाय्यक सायबरक्राइम मदतीकडेन जोडिल्ले आसात. पयशांची फसवणूक, परवानगे बगर फोटो/व्हिडिओ, अकाउंट हॅक वा ब्लॅकमेल—शांतपणान सांगात.',
    ack: 'समजले, हांवें नोंद केली. ',
    askCategory: 'कसल्या प्रकारचो सायबर गुन्यांव घडलो तें सांगात।',
    askAmount: 'कितले रुपयांचे नुकसान जालें? पयशे ना जाल्यार "ना" म्हणात।',
    askBankOrApp: 'खंयची बँक वा पेमेंट अ‍ॅप वापरलें?',
    askUtr: '१२ अंकी UTR नंबर आसा जाल्यार सांगात, ना जाल्यार "सोडात" (skip) म्हणात।',
    askPlatform: 'खंयच्या अ‍ॅप वा वेबसाइटार ही घडणूक घडली?',
    askEvidenceContent: 'कितें घडलें तें थोडक्यांत सांगात।',
    askTime: 'ही घडणूक केन्ना घडली?',
    askSuspect: 'दुबाविताचो फोन नंबर, UPI ID वा लिंक सांगात।',
    askIdentity: 'तुमचें पुराय नांव आनी १० अंकी मोबाईल नंबर सांगात।',
    askPhone: 'तुमचो १० अंकी मोबाईल नंबर स्पष्ट सांगात।',
    askName: 'तुमचें पुराय नांव कितें?',
    confirmSummary: () => 'सगळी म्हायती बरोबर आसा जाल्यार "कन्फर्म" म्हणात।',
    filedReply: 'निश्चित जालें. तुमची कागाळ अधिकाऱ्याकडेन धाडल्या।',
  },
  'sd-IN': {
    greeting:
      'سلام، توهان سهائڪ سائبر ڪرائم مدد سان جڙيل آهيو. مهرباني ڪري آرام سان ٻڌايو ڇا ٿيو—پئسن جي ٺڳي، اجازت کان سواءِ فوٽو/وڊيو، اڪائونٽ هيڪ يا ڌمڪي.',
    ack: 'سمجهي ويس، نوٽ ڪيو اٿم. ',
    askCategory: 'ڪهڙي قسم جو سائبر جرم ٿيو آهي ٻڌايو.',
    askAmount: 'ڪيترا رپيا نقصان ٿيو؟ پئسا نه هجن ته "نه" چئو.',
    askBankOrApp: 'ڪهڙي بئنڪ يا پيمينٽ ايپ استعمال ٿي؟',
    askUtr: '12 انگن جو UTR نمبر آهي ته ٻڌايو يا "ڇڏيو" (skip) چئو.',
    askPlatform: 'ڪهڙو ايپ يا سوشل ميڊيا شامل آهي؟',
    askEvidenceContent: 'مختصر ٻڌايو ڇا ٿيو—فوٽو/وڊيو، جعلي پروفائيل يا بليڪ ميل؟',
    askTime: 'هي واقعو ڪڏهن ٿيو؟',
    askSuspect: 'شڪي ماڻهوءَ جو فون نمبر، UPI ID يا لنڪ ٻڌايو.',
    askIdentity: 'توهان جو پورو نالو ۽ 10 انگن جو موبائل نمبر ٻڌايو.',
    askPhone: 'مهرباني ڪري پنهنجو 10 انگن جو موبائل نمبر صاف ٻڌايو.',
    askName: 'توهان جو پورو نالو ڇا آهي؟',
    confirmSummary: () => 'جيڪڏهن سڀ تفصيل صحيح آهن ته "ڪنفرم" چئو.',
    filedReply: 'تصديق ٿي وئي. توهان جي شڪايت آفيسر ڏانهن موڪلي وئي آهي.',
  },
  'doi-IN': {
    greeting:
      'नमस्कार, तुस सहायक साइबरक्राइम मदद कन्नै जुड़े ओ। शांति कन्नै दस्सो केह होया—पैसे दी ठगी, बिना इजाज़त फोटो/वीडियो, खाता हैक जां धमकी।',
    ack: 'समझ आई गेई, मैं लिखी लैता ऐ। ',
    askCategory: 'किस किस्मै दा साइबर अपराध होया ऐ दस्सो।',
    askAmount: 'किन्ने रपे दा नुकसान होया? पैसे नेईं तां "नेईं" बोलो।',
    askBankOrApp: 'केहड़ा बैंक जां पेमेंट ऐप इस्तेमाल होया?',
    askUtr: '12 अंकें दा UTR नंबर ऐ तां दस्सो, नेईं तां "छड्डो" बोलो।',
    askPlatform: 'केहड़े ऐप जां वेबसाइट पर एह होया?',
    askEvidenceContent: 'संक्षेप च दस्सो केह होया ऐ।',
    askTime: 'एह घटना कदूं होई?',
    askSuspect: 'शक्की दा फोन नंबर, UPI ID जां लिंक दस्सो।',
    askIdentity: 'अपना पूरा नांऽ ते 10 अंकें दा मोबाइल नंबर दस्सो।',
    askPhone: 'अपना 10 अंकें दा मोबाइल नंबर साफ-साफ बोलो।',
    askName: 'तुंदा पूरा नांऽ केह ऐ?',
    confirmSummary: () => 'सब जानकारी ठीक ऐ तां "कन्फर्म" बोलो।',
    filedReply: 'पक्का होई गेआ। तुंदी शिकायत साइबर अफसर गी भेजी दित्ती गेई ऐ।',
  },
  'mni-IN': {
    greeting:
      'খুরুমজরি, নহাক সহায়ক সাইবরক্রাইম মতেংগা শম্নরে। নুংঙাইতনা হায়বীয়ু করি থোকখি—শেলগী মীনম্বা, অয়াবা লৈতনা ফোটো/ভিদিও শন্দোকপা, একাউন্ত হেক নত্ত্রগা কিহনবা।',
    ack: 'খঙলে, ইশিল্লে। ',
    askCategory: 'করিগুম্বা সাইবর অরানবা থোকখিবগে হায়বীয়ু।',
    askAmount: 'লুপা কয়া মাংখিবগে? শেল নত্ত্রবদি "নত্তে" হায়বীয়ু।',
    askBankOrApp: 'করি বেঙ্ক নত্ত্রগা পেমেন্ত এপ শিজিন্নখিবগে?',
    askUtr: '১২ মশীংগী UTR নম্বর লৈরবদি হায়বীয়ু নত্ত্রগা "থাগৎলো" (skip) হায়বীয়ু।',
    askPlatform: 'করি এপ নত্ত্রগা ৱেবসাইত য়াওরিবগে?',
    askEvidenceContent: 'করি থোকখিবগে হায়বদু তেন্না হায়বীয়ু।',
    askTime: 'থৌদোক অসি করম্বা মতমদা থোকখিবগে?',
    askSuspect: 'চিংনবা মীওইগী ফোন নম্বর, UPI ID নত্ত্রগা লিঙ্ক হায়বীয়ু।',
    askIdentity: 'নহাক্কী মপুং ওইবা মিং অমসুং ১০ মশীংগী মোবাইল নম্বর হায়বীয়ু।',
    askPhone: 'নহাক্কী ১০ মশীংগী মোবাইল নম্বর অদু চপ চানা হায়বীয়ু।',
    askName: 'নহাক্কী মপুং ওইবা মিং করি কৌই?',
    confirmSummary: () => 'মরম পুম্নমক চুম্লবদি "কনফর্ম" হায়বীয়ু।',
    filedReply: 'অচুম্বা ওইরে। নহাক্কী ৱাকৎ ওফিসারগী দ্যাশবোর্দতা থাখ্রে।',
  },
  'brx-IN': {
    greeting:
      'खुलुमबाय, नोंथाङा सहायख साइबारक्राइम हेफाजाबाव नांजाबबाय। गोजोनै बुं मा जाखो—रां थगायनाय, गनायथि गैयाजासे फट’/भिडिअ’ बाहायनाय, एकाउन्ट हेक एबा गिखांहोनाय।',
    ack: 'बुजिबाय, आं लिरनानै लाबाय। ',
    askCategory: 'मा रोखोमनि साइबार दाय जाखो बुं।',
    askAmount: 'बबेसे रां खहा जाखो? रां नङाब्ला "नङा" बुं।',
    askBankOrApp: 'बबे बेंक एबा पेमेन्ट एप बाहायदोंमोन?',
    askUtr: '12 अनजिमानि UTR नम्बर दङब्ला बुं एबा "गार" (skip) बुं।',
    askPlatform: 'बबे एप एबा वेबसाइटआव बे जाथाया जाखो?',
    askEvidenceContent: 'मा जाखो सुंद’यै बुं।',
    askTime: 'बे जाथाया माला जाखो?',
    askSuspect: 'सन्देह थानाय मानसिनि फन नम्बर, UPI ID एबा लिंक दङब्ला बुं।',
    askIdentity: 'नोंथांनि आबुं मुं आरो 10 अनजिमानि मबाइल नम्बर बुं।',
    askPhone: 'नोंथांनि 10 अनजिमानि मबाइल नम्बरखौ रोखायै बुं।',
    askName: 'नोंथांनि आबुं मुङा मा?',
    confirmSummary: () => 'गासै खौराङा थारब्ला "कनफार्म" बुं।',
    filedReply: 'थार जाबाय। नोंथांनि अजदखौ अफिसारनि देसबर्डआव हरबाय।',
  },
  'sa-IN': {
    greeting:
      'नमस्ते, भवान् सहायक-साइबर-अपराध-सहाय्यकेन सह युक्तः अस्ति। कृपया शान्त्या वदतु किं जातम्—धनवञ्चना, अनुमतिं विना छायाचित्र-चलचित्रप्रसारः, खाताहरणं वा तर्जनम्।',
    ack: 'अवगतम्, मया लिखितम्। ',
    askCategory: 'कीदृशः साइबर-अपराधः जातः इति वदतु।',
    askAmount: 'कति रूप्यकाणां हानिः जाता? धनं नास्ति चेत् "न" इति वदतु।',
    askBankOrApp: 'कः वित्तकोषः (Bank) अथवा भुगतान-अनुप्रयोगः (App) प्रयुक्तः?',
    askUtr: 'द्वादश-अङ्कीयः UTR क्रमाङ्कः अस्ति चेत् वदतु, अन्यथा "त्यजतु" (skip) इति वदतु।',
    askPlatform: 'कः अनुप्रयोगः अथवा जालपुटं संलग्नम् अस्ति?',
    askEvidenceContent: 'संक्षेपेण वदतु किं जातम्।',
    askTime: 'एषा घटना कदा अभवत्?',
    askSuspect: 'सन्दिग्धस्य दूरभाषसङ्ख्या, UPI ID अथवा सूत्रं वदतु।',
    askIdentity: 'भवतः पूर्णं नाम दश-अङ्कीया चलभाषसङ्ख्या च वदतु।',
    askPhone: 'कृपया स्वकीयां दश-अङ्कीयां चलभाषसङ्ख्यां स्पष्टं वदतु।',
    askName: 'भवतः पूर्णं नाम किम्?',
    confirmSummary: () => 'सर्वाणि विवरणानि सम्यक् सन्ति चेत् "कन्फर्म" (Confirm) इति वदतु।',
    filedReply: 'निश्चितम्। भवतः अभियोगः साइबर-अधिकारिणः समक्षं प्रेषितः।',
  },
};

function getLanguageMeta(code) {
  return INDIAN_LANGUAGES.find((l) => l.code === code) || INDIAN_LANGUAGES[0];
}

function getPromptPack(langCode) {
  return PROMPTS_BY_LANG[langCode] || PROMPTS_BY_LANG['en-IN'];
}

const LANGUAGE_ALIASES = [
  { code: 'hi-IN', rx: /\b(?:hindi|hindee)\b|हिन्दी|हिंदी/i },
  { code: 'pa-IN', rx: /\b(?:punjabi|panjabi)\b|ਪੰਜਾਬੀ|पंजाबी/i },
  { code: 'bn-IN', rx: /\b(?:bengali|bangla)\b|বাংলা|बंगाली/i },
  { code: 'ta-IN', rx: /\b(?:tamil)\b|தமிழ்|तमिल/i },
  { code: 'te-IN', rx: /\b(?:telugu)\b|తెలుగు|तेलुगु/i },
  { code: 'mr-IN', rx: /\b(?:marathi)\b|मराठी/i },
  { code: 'ur-IN', rx: /\b(?:urdu)\b|اردو|उर्दू/i },
  { code: 'gu-IN', rx: /\b(?:gujarati)\b|ગુજરાતી|गुजराती/i },
  { code: 'kn-IN', rx: /\b(?:kannada)\b|ಕನ್ನಡ|कन्नड़/i },
  { code: 'ml-IN', rx: /\b(?:malayalam)\b|മലയാളം|मलयालम/i },
  { code: 'or-IN', rx: /\b(?:odia|oriya)\b|ଓଡ଼ିଆ|उड़िया/i },
  { code: 'as-IN', rx: /\b(?:assamese|asamiya)\b|অসমীয়া/i },
  { code: 'ks-IN', rx: /\b(?:kashmiri)\b|کٲشُر|कश्मीरी/i },
  { code: 'mai-IN', rx: /\b(?:maithili)\b|मैथिली/i },
  { code: 'sat-IN', rx: /\b(?:santali|santhali)\b|संताली/i },
  { code: 'ne-IN', rx: /\b(?:nepali)\b|नेपाली/i },
  { code: 'kok-IN', rx: /\b(?:konkani)\b|कोंकणी/i },
  { code: 'sd-IN', rx: /\b(?:sindhi)\b|सिन्धी/i },
  { code: 'doi-IN', rx: /\b(?:dogri)\b|डोगरी/i },
  { code: 'mni-IN', rx: /\b(?:manipuri|meitei)\b|মৈতৈলোন্/i },
  { code: 'brx-IN', rx: /\b(?:bodo)\b|बड़ो/i },
  { code: 'sa-IN', rx: /\b(?:sanskrit)\b|संस्कृत/i },
  { code: 'en-IN', rx: /\b(?:english|angrezi)\b|अंग्रेज़ी/i },
];

/**
 * Detects an explicit request by the caller to switch the spoken language
 * e.g. "can you talk in Hindi", "speak in Punjabi", "Hindi mein baat karo".
 */
function detectLanguageSwitchRequest(text) {
  if (!text || typeof text !== 'string') return null;
  const clean = text.trim();
  const isSwitchIntent =
    /\b(?:talk|speak|reply|answer|switch|change|use|chat|communicate|bolo|baat|bol|kaho|language)\b|बात\s*कर|बोलो|बोलें|में\s*बोल|ਗੱਲ\s*ਕਰ|बदलो/i.test(clean) ||
    /^(?:in\s+)?(?:hindi|punjabi|bengali|tamil|telugu|marathi|urdu|gujarati|kannada|malayalam|odia|assamese|kashmiri|nepali|konkani|sindhi|dogri|manipuri|bodo|sanskrit|english)(?:\s+please)?[.?!]?$/i.test(clean);

  if (!isSwitchIntent) return null;

  for (const entry of LANGUAGE_ALIASES) {
    if (entry.rx.test(clean)) {
      return entry.code;
    }
  }
  return null;
}

/**
 * Auto-detects non-English Indian script when caller speaks/types directly in a native script.
 */
function detectScriptLanguage(text) {
  if (!text) return null;
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN'; // Gurmukhi
  if (/[\u0980-\u09FF]/.test(text)) {
    if (/[ৰৱ]/.test(text)) return 'as-IN'; // Assamese distinctive letters
    return 'bn-IN'; // Bengali
  }
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN'; // Tamil
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN'; // Telugu
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN'; // Gujarati
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN'; // Kannada
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN'; // Malayalam
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or-IN'; // Odia
  if (/[\u0600-\u06FF]/.test(text)) {
    // Kashmiri Perso-Arabic distinctive letters/words (ٹ ڈ ڑ کٲ چُھ گٔؠ تُہؠ)
    if (/[ؠٲٳۄۅۆۇۈۉۊۋیۍێ]|تُہؠ|مےٚ|چُھ|گوٚو|پونٛسہ/.test(text)) return 'ks-IN';
    return 'ur-IN';
  }
  if (/[\u0900-\u097F]/.test(text)) {
    if (/माझं|माझे|मला|आहे|झाले|सांगा|तुम्ही/.test(text)) return 'mr-IN';
    if (/मेरो|तपाईं|छैन|भयो|गर्नुहोस्/.test(text)) return 'ne-IN';
    return 'hi-IN'; // Devanagari default
  }

  // Romanized Indian speech detection (when Chrome en-IN transcribes Indian languages into Latin text)
  const lower = text.toLowerCase();
  const countMatches = (rx) => (lower.match(rx) || []).length;

  if (countMatches(/\b(?:tuhada|tuhadda|sadda|mainu|tusi|vich|gall|kiven|kidaan|paaji|veerji|karna\s*si|sat\s*sri\s*akal)\b/g) >= 2) {
    return 'pa-IN';
  }
  if (countMatches(/\b(?:amar|tomar|taka|koto|koreche|hoyeche|ami|bolun|nomoshkar)\b/g) >= 2) {
    return 'bn-IN';
  }
  if (countMatches(/\b(?:enaku|ennoda|panam|pochu|sollunga|vanakkam|eppo)\b/g) >= 2) {
    return 'ta-IN';
  }
  if (countMatches(/\b(?:nenu|naaku|dabbulu|poyayi|cheppandi|namaskaram|eppudu)\b/g) >= 2) {
    return 'te-IN';
  }
  if (countMatches(/\b(?:mazha|maza|mala|aahe|zhala|namaskar|tumhi)\b/g) >= 2) {
    return 'mr-IN';
  }
  if (countMatches(/\b(?:meon|tshe|gov|ponsa|panun|woniw)\b/g) >= 2) {
    return 'ks-IN';
  }
  if (countMatches(/\b(?:mera|meri|mere|aur|hai|hain|kal|sham|shaam|subah|baje|uska|uski|kya|kaise|paise|paisa|rupaye|gaya|gaye|batao|bolo|baat|karo|mujhe|maine|nahi|haan)\b/g) >= 2) {
    return 'hi-IN';
  }

  return null;
}

module.exports = {
  INDIAN_LANGUAGES,
  PROMPTS_BY_LANG,
  getLanguageMeta,
  getPromptPack,
  detectLanguageSwitchRequest,
  detectScriptLanguage,
};
