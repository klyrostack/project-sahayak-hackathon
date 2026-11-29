/**
 * Sahayak — Universal Multi-Slot Cybercrime Extractor
 * Handles spoken phone numbers (spaced/hyphenated/spoken words), 12-digit UTRs,
 * Indian dates/times ("kal sham 7:30 baje", "aaj subah", "yesterday 8 PM"),
 * Indic digits, and all financial + non-financial cybercrime categories.
 */

'use strict';

const BANK_AND_APP_CATALOG = [
  { canonical: 'State Bank of India (SBI)', rx: /\b(?:sbi|state\s*bank(?:\s*of\s*india)?)\b|एसबीआई|स्टेट\s*बैंक/i },
  { canonical: 'HDFC Bank', rx: /\b(?:hdfc(?:\s*bank)?)\b|एचडीएफसी/i },
  { canonical: 'ICICI Bank', rx: /\b(?:icici(?:\s*bank)?)\b|आईसीआईसीआई/i },
  { canonical: 'Axis Bank', rx: /\b(?:axis(?:\s*bank)?)\b|एक्सिस\s*बैंक/i },
  { canonical: 'Punjab National Bank (PNB)', rx: /\b(?:pnb|punjab\s*national\s*bank)\b|पीएनबी|पंजाब\s*नेशनल/i },
  { canonical: 'Kotak Mahindra Bank', rx: /\b(?:kotak(?:\s*mahindra)?)\b|कोटक/i },
  { canonical: 'Bank of Baroda (BOB)', rx: /\b(?:bank\s*of\s*baroda|bob)\b|बैंक\s*ऑफ\s*बड़ौदा/i },
  { canonical: 'Canara Bank', rx: /\bcanara\s*bank\b|केनरा\s*बैंक/i },
  { canonical: 'Union Bank of India', rx: /\bunion\s*bank\b|यूनियन\s*बैंक/i },
  { canonical: 'Bank of India (BOI)', rx: /\b(?:bank\s*of\s*india|boi)\b/i },
  { canonical: 'IndusInd Bank', rx: /\bindusind\b/i },
  { canonical: 'Yes Bank', rx: /\byes\s*bank\b/i },
  { canonical: 'IDFC First Bank', rx: /\bidfc\b/i },
  { canonical: 'Federal Bank', rx: /\bfederal\s*bank\b/i },
  { canonical: 'India Post Payments Bank', rx: /\b(?:ippb|post\s*office\s*bank|india\s*post)\b/i },
];

const PAYMENT_APP_CATALOG = [
  { canonical: 'PhonePe', rx: /\bphone\s*pe\b|फोनपे/i },
  { canonical: 'Google Pay (GPay)', rx: /\b(?:google\s*pay|gpay|g-pay)\b|गूगल\s*पे/i },
  { canonical: 'Paytm', rx: /\bpaytm\b|पेटीएम/i },
  { canonical: 'BHIM UPI', rx: /\bbhim\b|भीम/i },
  { canonical: 'Amazon Pay', rx: /\bamazon\s*pay\b/i },
  { canonical: 'WhatsApp Pay', rx: /\bwhatsapp\s*pay\b/i },
  { canonical: 'CRED', rx: /\bcred\b/i },
];

const PLATFORM_CATALOG = [
  { canonical: 'Instagram', rx: /\b(?:instagram|insta|ig)\b|इंस्टाग्राम|ইনস্টাগ্রাম|ఇన్‌స్టాగ్రామ్|ইনস্টা/i },
  { canonical: 'WhatsApp', rx: /\bwhatsapp\b|व्हाट्सएप|व्हाट्सऐप|হোয়াটসঅ্যাপ|வாட்ஸ்அப்|واٹس ایپ/i },
  { canonical: 'Facebook', rx: /\b(?:facebook|fb|meta)\b|फेसबुक|ফেসবুক|فیس بک/i },
  { canonical: 'Telegram', rx: /\btelegram\b|टेलीग्राम|টেলিগ্রাম/i },
  { canonical: 'YouTube', rx: /\byoutube\b|यूट्यूब/i },
  { canonical: 'X (Twitter)', rx: /\b(?:twitter|x\.com)\b|ट्विटर/i },
  { canonical: 'Snapchat', rx: /\bsnapchat\b|स्नैपचैट/i },
  { canonical: 'Gmail / Email', rx: /\b(?:gmail|email|e-mail|outlook|yahoo\s*mail)\b|जीमेल|ईमेल/i },
  { canonical: 'LinkedIn', rx: /\blinkedin\b/i },
  { canonical: 'Website / Web Portal', rx: /\b(?:website|web\s*site|portal|blog|forum)\b|वेबसाइट/i },
];

const CRIME_CATEGORY_RULES = [
  {
    category: 'Child Sexual Abuse / Online Grooming (CSAM)',
    track: 'NON_FINANCIAL',
    portalCategory: 'Report Cyber Crime Related to Women/Child',
    portalSubCategory: 'Child Pornography / Child Sexual Abuse Material (CSAM)',
    rx: /\b(?:csam|child\s*(?:abuse|porn|exploitation|grooming)|minor.*(?:photo|video|blackmail)|underage)\b/i,
  },
  {
    category: 'Non-Consensual Intimate Photos / Videos (NCII / Deepfake)',
    track: 'NON_FINANCIAL',
    portalCategory: 'Report Cyber Crime Related to Women/Child',
    portalSubCategory: 'Publishing/Transmitting Obscene / Non-Consensual Intimate Content',
    rx: /(?:without\s*(?:my\s*)?consent|non[- ]?consensual|revenge\s*porn|morphed|deepfake|nude|intimate|(?:photo|photos|pic|pics|picture|pictures|image|images|video|videos).*(?:circulat|leak|shar|post|upload|spread|viral)|(?:circulat|leak|shar|post|upload|spread|viral).*(?:photo|photos|pic|pics|picture|pictures|image|images|video|videos)|बिना\s*(?:अनुमति|पूछे).*(?:फोटो|वीडियो)|(?:फोटो|वीडियो).*(?:वायरल|फैला|लीक|शेयर)|ছবি.*(?:ছড়|ভাইরাল)|வீடியோ.*பகிர்|ఫోటో.*వైరల్|تصویر.*وائرل|ویڈیو.*وائرل)/i,
  },
  {
    category: 'Sextortion / Video-Call Blackmail',
    track: 'HYBRID',
    portalCategory: 'Report Cyber Crime Related to Women/Child',
    portalSubCategory: 'Online Blackmail / Sextortion / Extortion',
    rx: /\b(?:sextortion|blackmail|extort|threaten\w*\s*to\s*(?:leak|post|send|share).*(?:video|photo)|nude\s*video\s*call)\b|ब्लैकमेल|بلیک میل/i,
  },
  {
    category: 'Social Media / WhatsApp / Email Account Hacked',
    track: 'NON_FINANCIAL',
    portalCategory: 'Report Other Cyber Crime',
    portalSubCategory: 'Hacking / Unauthorized Access to Social Media or Email',
    rx: /\b(?:hack|hacked|hijack|compromised|locked\s*out\s*of\s*(?:my\s*)?(?:account|instagram|whatsapp|facebook|gmail)|changed\s*my\s*password|sim\s*swap)\b|हैक|হ্যাক|ஹேக்|اکاؤنٹ ہیک/i,
  },
  {
    category: 'Fake Profile / Identity Impersonation',
    track: 'NON_FINANCIAL',
    portalCategory: 'Report Other Cyber Crime',
    portalSubCategory: 'Impersonation / Fake Social Media Profile',
    rx: /\b(?:fake\s*(?:profile|account|id)|impersonat(?:ing|ed)\s*me|using\s*my\s*(?:photo|name)\s*(?:on|to))\b|नकली\s*(?:प्रोफ़ाइल|अकाउंट)/i,
  },
  {
    category: 'Cyberbullying, Online Stalking & Criminal Threats',
    track: 'NON_FINANCIAL',
    portalCategory: 'Report Other Cyber Crime',
    portalSubCategory: 'Cyber Bullying / Stalking / Online Harassment & Intimidation',
    rx: /\b(?:cyber\s*bully|bully|stalk|stalking|harass|harassing|harassment|doxx|defam|death\s*threat|abusive\s*messages|threaten)\b|धमकी|دھمکی/i,
  },
  {
    category: 'Ransomware, Malware & Device / Data Theft',
    track: 'HYBRID',
    portalCategory: 'Report Other Cyber Crime',
    portalSubCategory: 'Ransomware / Malware Attack / Data Breach',
    rx: /\b(?:ransomware|malware|spyware|trojan|files?\s*encrypted|data\s*(?:stolen|theft|breach)|ransom)\b/i,
  },
  {
    category: 'Identity / Aadhaar / PAN Document Misuse',
    track: 'NON_FINANCIAL',
    portalCategory: 'Report Other Cyber Crime',
    portalSubCategory: 'Identity Theft / Misuse of KYC Documents',
    rx: /\b(?:aadhaar\s*misuse|pan\s*misuse|identity\s*theft|forged\s*loan\s*on\s*my\s*(?:pan|aadhaar))\b/i,
  },
  {
    category: 'Digital Arrest / Fake Police Impersonation',
    track: 'FINANCIAL',
    portalCategory: 'Online Financial Fraud',
    portalSubCategory: 'Impersonation / Digital Arrest Scam',
    rx: /\b(?:digital\s*arrest|cbi|cyber\s*crime|crime\s*branch|customs|fedex|drugs?\s*parcel|trai|ncb|ed\b|warrant)\b|सीबीआई|डिजिटल\s*अरेस्ट|पुलिस/i,
  },
  {
    category: 'Remote Access / Utility Disconnect Scam',
    track: 'FINANCIAL',
    portalCategory: 'Online Financial Fraud',
    portalSubCategory: 'Remote Access App (AnyDesk / TeamViewer) Fraud',
    rx: /\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|electricity|bijli|power\s*cut|apk)\b|बिजली|एनीडेस्क/i,
  },
  {
    category: 'Fake Bank KYC / Card / OTP Fraud',
    track: 'FINANCIAL',
    portalCategory: 'Online Financial Fraud',
    portalSubCategory: 'Debit/Credit Card, SIM Swap or KYC OTP Fraud',
    rx: /\b(?:kyc|otp|cvv|pin|card\s*block|pension\s*block|account\s*suspend|netbanking)\b|केवाईसी|ओटीपी/i,
  },
  {
    category: 'Fake Investment / Task / Job / Loan App Scam',
    track: 'FINANCIAL',
    portalCategory: 'Online Financial Fraud',
    portalSubCategory: 'Fake Job / Investment / Trading / Loan App Scam',
    rx: /\b(?:task\s*scam|trading|crypto|stock\s*tip|part\s*time\s*job|investment|double\s*money|loan\s*app|olx|matrimonial)\b/i,
  },
  {
    category: 'UPI / QR / Payment Link Fraud',
    track: 'FINANCIAL',
    portalCategory: 'Online Financial Fraud',
    portalSubCategory: 'UPI Related Frauds',
    rx: /\b(?:upi|qr\s*code|collect\s*request|cashback|refund\s*link|wrong\s*transfer|phonepe|gpay|paytm|paise\s*kat|paisa\s*kat|money\s*debited)\b|यूपीआई|पैसे\s*(?:कट|चले|निकल)|ठगी|फ्रॉड/i,
  },
];

const DIGIT_WORDS = {
  zero: '0', oh: '0', shunya: '0',
  one: '1', ek: '1',
  two: '2', do: '2',
  three: '3', teen: '3',
  four: '4', char: '4', chaar: '4',
  five: '5', paanch: '5', panch: '5',
  six: '6', chhah: '6', che: '6', chhe: '6',
  seven: '7', saat: '7',
  eight: '8', aath: '8',
  nine: '9', nau: '9',
};

function normalizeIndicDigits(raw) {
  if (typeof raw !== 'string') return '';
  const digitBlocks = [
    0x0966, // Devanagari
    0x09e6, // Bengali/Assamese
    0x0a66, // Gurmukhi
    0x0ae6, // Gujarati
    0x0b66, // Odia
    0x0be6, // Tamil
    0x0c66, // Telugu
    0x0ce6, // Kannada
    0x0d66, // Malayalam
    0x0660, // Arabic-Indic
    0x06f0, // Extended Arabic-Indic
  ];
  return raw.replace(/[^\u0000-\u007F]/g, (ch) => {
    const code = ch.charCodeAt(0);
    for (const base of digitBlocks) {
      if (code >= base && code <= base + 9) {
        return String(code - base);
      }
    }
    return ch;
  });
}

function cleanText(raw) {
  if (typeof raw !== 'string') return '';
  return normalizeIndicDigits(raw).replace(/\s+/g, ' ').trim();
}

/**
 * Converts spoken single-digit words ("nine eight double one...") into digit characters
 * without corrupting normal prose words.
 */
function spokenWordsToDigitString(text) {
  if (!text) return '';
  let out = text.toLowerCase();
  out = out.replace(/\bdouble\s+(zero|oh|shunya|one|ek|two|do|three|teen|four|char|chaar|five|paanch|panch|six|chhah|che|chhe|seven|saat|eight|aath|nine|nau|\d)\b/g, (_, w) => {
    const d = DIGIT_WORDS[w] || w;
    return `${d}${d}`;
  });
  out = out.replace(/\btriple\s+(zero|oh|shunya|one|ek|two|do|three|teen|four|char|chaar|five|paanch|panch|six|chhah|che|chhe|seven|saat|eight|aath|nine|nau|\d)\b/g, (_, w) => {
    const d = DIGIT_WORDS[w] || w;
    return `${d}${d}${d}`;
  });
  // Only replace isolated digit words when at least 4 digit-words/digits appear in the text
  const tokens = out.split(/\s+/);
  const digitLikeCount = tokens.filter((t) => /^\d+$/.test(t) || Object.hasOwn(DIGIT_WORDS, t)).length;
  if (digitLikeCount >= 4) {
    return tokens.map((t) => (Object.hasOwn(DIGIT_WORDS, t) ? DIGIT_WORDS[t] : t)).join(' ');
  }
  return out;
}

/**
 * Finds contiguous digit runs even when separated by spaces or hyphens (e.g. "98111 22334" or "9 8 1 1 1 2 2 3 3 4").
 */
function extractDigitSequences(text) {
  const withWords = spokenWordsToDigitString(text);
  const sequences = [];
  const rx = /(?:\+?\d[\d\s-]{6,22}\d)/g;
  let m;
  while ((m = rx.exec(withWords)) !== null) {
    const raw = m[0];
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly.length >= 10) {
      sequences.push({ raw, digits: digitsOnly, index: m.index });
    }
  }
  return sequences;
}

function extractPhoneMentions(text) {
  if (!text) return [];
  const sequences = extractDigitSequences(text);
  const mentions = [];
  const seen = new Set();

  for (const seq of sequences) {
    const d = seq.digits;
    let phone = null;
    if (d.length === 10 && /^[6-9]/.test(d)) {
      phone = d;
    } else if (d.length === 11 && /^0[6-9]/.test(d)) {
      phone = d.slice(1);
    } else if (d.length === 12 && /^91[6-9]/.test(d) && /^\+?91[\s-]/.test(seq.raw.trim())) {
      phone = d.slice(2);
    } else if (d.length === 12 && seq.raw.trim().startsWith('+91')) {
      phone = d.slice(2);
    }
    if (phone && !seen.has(phone)) {
      seen.add(phone);
      mentions.push({ phone, index: seq.index });
    }
  }
  return mentions;
}

function extractPhoneNumbers(text) {
  return extractPhoneMentions(text).map((m) => m.phone);
}

function extractUtrNumber(text) {
  if (!text) return null;
  const normalized = spokenWordsToDigitString(text);
  const explicitMatch = normalized.match(/(?:utr|rrn|ref(?:erence)?(?:\s*(?:id|no|number))?|transaction(?:\s*(?:id|no|number))?)\s*(?:is|:|#|-)?\s*([a-z0-9][a-z0-9\s-]{8,20}[a-z0-9])/i);
  if (explicitMatch && explicitMatch[1]) {
    const compact = explicitMatch[1].replace(/[\s-]/g, '').toUpperCase();
    if (compact.length >= 10 && compact.length <= 18) {
      return compact;
    }
  }

  const sequences = extractDigitSequences(text);
  for (const seq of sequences) {
    if (seq.digits.length === 12 && !seq.raw.trim().startsWith('+91')) {
      return seq.digits;
    }
  }
  return null;
}

function extractAmount(text, awaitingField = null) {
  if (!text) return null;

  const lakhMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|lakhs|lacs|लाख|লক্ষ)\b/i);
  if (lakhMatch) {
    return Math.round(Number(lakhMatch[1]) * 100000);
  }

  const thousandMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:k\b|thousand|hazaar|hajar|हज़ार|हजार)/i);
  if (thousandMatch) {
    return Math.round(Number(thousandMatch[1]) * 1000);
  }

  const currencyPatterns = [
    /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:rupees|rs\.?|inr|rupaye|bucks|transfer|payment|रुपये|रुपए|টাকা)/i,
    /\b(?:lost|debited|deducted|transferred|paid|sent|took|forced|demanding|demanded|extorting|cheated(?:\s*of)?|scammed(?:\s*of)?|charged|worth|amount(?:\s*is)?)\s*(?:of\s*)?(?:₹|rs\.?|inr)?\s*([\d,]{2,9})\b/i,
  ];

  for (const rx of currencyPatterns) {
    const m = text.match(rx);
    if (m && m[1]) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val >= 10 && val <= 100000000) {
        return Math.round(val);
      }
    }
  }

  // If specifically asking for amount, accept a bare number like "45000" or "45,000"
  if (awaitingField === 'amountLost') {
    const bare = text.match(/\b([\d,]{2,9})\b/);
    if (bare) {
      const val = Number(bare[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val >= 10 && val <= 100000000) {
        return Math.round(val);
      }
    }
  }
  return null;
}

function extractUpiId(text) {
  if (!text) return null;
  const m = text.match(/\b([a-zA-Z0-9._-]{2,40}@[a-zA-Z0-9.-]{2,30})\b/);
  if (!m) return null;
  const candidate = m[1].toLowerCase();
  if (/\.(?:com|in|org|net|co|io|edu|gov)/i.test(candidate.split('@')[1] || '')) {
    return null;
  }
  return candidate;
}

function extractSuspectHandle(text) {
  if (!text) return null;
  // 1. Direct @handle in text (e.g. "@fake_leak_99")
  const directMatch = text.match(/(?:^|\s)(@[a-zA-Z0-9._]{2,35})\b/);
  if (directMatch) return directMatch[1];

  // 2. Spoken "at the rate" (e.g. "fake at the rate 123")
  const spokenAt = text.replace(/\b(?:at\s+the\s+rate(?:\s+of)?)\b/gi, '@').replace(/([a-zA-Z0-9._])\s*@\s*([a-zA-Z0-9._])/g, '$1@$2');
  const inlineAtMatch = spokenAt.match(/\b([a-zA-Z0-9._]{2,25}@[a-zA-Z0-9._]{2,20})\b/);
  if (inlineAtMatch) {
    const val = inlineAtMatch[1];
    if (!/\.(?:com|in|org|net|co|io|edu|gov)$/i.test(val)) {
      return `@${val.replace('@', '')}`;
    }
    return val;
  }

  // 3. Spoken "username is fake123" / "username uska hai fake123"
  const spokenUserMatch = spokenAt.match(/(?:username|user\s*id|handle|id)\s*(?:uska|unki|his|her|is|hai)?\s*(?:is|hai)?\s*([a-zA-Z0-9._-]{3,30})/i);
  if (spokenUserMatch && spokenUserMatch[1]) {
    return `@${spokenUserMatch[1].replace(/^@/, '')}`;
  }
  return null;
}

function extractUrl(text) {
  if (!text) return null;
  const m = text.match(/https?:\/\/[^\s,]+/i);
  return m ? m[0] : null;
}

function extractBankAndApp(text) {
  let bankName = null;
  let paymentApp = null;
  for (const b of BANK_AND_APP_CATALOG) {
    if (b.rx.test(text)) { bankName = b.canonical; break; }
  }
  for (const app of PAYMENT_APP_CATALOG) {
    if (app.rx.test(text)) { paymentApp = app.canonical; break; }
  }
  return { bankName, paymentApp };
}

function extractPlatform(text) {
  for (const p of PLATFORM_CATALOG) {
    if (p.rx.test(text)) return p.canonical;
  }
  return null;
}

function extractPaymentMode(text, paymentApp) {
  if (/\b(?:credit\s*card|debit\s*card|atm\s*card|card)\b/i.test(text)) return 'Debit / Credit Card';
  if (/\b(?:imps|neft|rtgs|bank\s*transfer|net\s*banking)\b/i.test(text)) return 'Bank Transfer (IMPS / NEFT / NetBanking)';
  if (/\bupi\b/i.test(text) || paymentApp) return 'UPI';
  if (/\bwallet\b/i.test(text)) return 'Digital Wallet';
  return null;
}

function extractContentLiveStatus(text) {
  if (/\b(?:still\s*(?:online|live|posted|up|public|circulating)|viral|publicly\s*visible|friends?\s*saw|group)\b|अभी\s*(?:भी\s*)?ऑनलाइन|वायरल/i.test(text)) {
    return 'Live / Actively Circulating';
  }
  if (/\b(?:threatening\s*to\s*(?:post|upload|leak|share)|not\s*(?:posted|uploaded)\s*yet|demanding)\b/i.test(text)) {
    return 'Threatened / Not Yet Public';
  }
  return null;
}

function extractHarmSummary(text) {
  if (/deepfake|morph/i.test(text)) return 'Morphed / AI Deepfake Media';
  if (/photo|pic|image|video|nude|intimate|फोटो|वीडियो|تصویر|ویڈیو|ছবি/i.test(text)) {
    return 'Non-Consensual Intimate Photos / Videos';
  }
  if (/hack|locked\s*out|password\s*changed|हैक|হ্যাক/i.test(text)) return 'Unauthorized Account Takeover / Hack';
  if (/fake\s*(?:profile|account|id)|impersonat|नकली/i.test(text)) return 'Fake Impersonation Profile';
  if (/ransomware|malware|encrypt/i.test(text)) return 'Ransomware / Malware Compromise';
  if (/bully|stalk|harass|threat|धमकी|دھمکی/i.test(text)) return 'Online Harassment / Stalking / Threats';
  return null;
}

/**
 * Understands English, Hinglish, and Indian regional date/time expressions
 * e.g. "kal sham 7:30 baje", "aaj subah 10", "parso raat", "25 minutes ago", "7:30 pm", "15 Nov".
 */
function extractIncidentTiming(text, awaitingField = null, now = new Date()) {
  const minMatch = text.match(/(\d+)\s*(?:min|minute|minutes|mins)\s*ago|(\d+)\s*मिनट\s*पहले/i);
  if (minMatch) {
    const mins = Math.min(Number(minMatch[1] || minMatch[2]), 1440);
    return { label: `${mins} minutes ago`, minutesAgo: mins, isoTimestamp: new Date(now.getTime() - mins * 60000).toISOString() };
  }

  const hrMatch = text.match(/(\d+)\s*(?:hr|hrs|hour|hours)\s*ago|(\d+)\s*घंटे\s*पहले/i);
  if (hrMatch) {
    const hrs = Math.min(Number(hrMatch[1] || hrMatch[2]), 720);
    return { label: `${hrs} hour${hrs > 1 ? 's' : ''} ago`, minutesAgo: hrs * 60, isoTimestamp: new Date(now.getTime() - hrs * 3600000).toISOString() };
  }

  if (/\b(?:just\s*now|right\s*now|moments?\s*ago|abhi)\b|अभी/i.test(text)) {
    return { label: 'Just now', minutesAgo: 5, isoTimestamp: new Date(now.getTime() - 5 * 60000).toISOString() };
  }

  const timeClockMatch = text.match(/\b(\d{1,2})[:.](\d{2})\s*(am|pm|baje|बजे)?\b|\b(\d{1,2})\s*(am|pm|baje|बजे)\b/i);
  const timeStr = timeClockMatch
    ? (timeClockMatch[1]
        ? `${timeClockMatch[1]}:${timeClockMatch[2]}${timeClockMatch[3] ? ` ${timeClockMatch[3]}` : ''}`
        : `${timeClockMatch[4]} ${timeClockMatch[5]}`)
    : '';

  const isYesterday = /\b(?:yesterday|last\s*night|kal)\b|कल|কাল|நேற்று|నిన్న|کل/i.test(text);
  const isDayBefore = /\b(?:parso|day\s*before\s*yesterday)\b|परसों/i.test(text);
  const isToday = /\b(?:today|tonight|aaj)\b|आज|আজ|இன்று|ఈరోజు|آج/i.test(text);

  const partOfDay = /\b(?:morning|subah)\b|सुबह/i.test(text)
    ? 'Morning'
    : /\b(?:afternoon|dopahar)\b|दोपहर/i.test(text)
      ? 'Afternoon'
      : /\b(?:evening|shaam|sham)\b|शाम/i.test(text)
        ? 'Evening'
        : /\b(?:night|raat)\b|रात/i.test(text)
          ? 'Night'
          : '';

  if (isDayBefore) {
    const lbl = ['2 days ago', partOfDay, timeStr].filter(Boolean).join(' · ');
    return { label: lbl, minutesAgo: 2880, isoTimestamp: new Date(now.getTime() - 2880 * 60000).toISOString() };
  }
  if (isYesterday) {
    const lbl = ['Yesterday', partOfDay, timeStr].filter(Boolean).join(' · ');
    return { label: lbl, minutesAgo: 960, isoTimestamp: new Date(now.getTime() - 960 * 60000).toISOString() };
  }
  if (isToday) {
    const lbl = ['Today', partOfDay, timeStr].filter(Boolean).join(' · ');
    return { label: lbl, minutesAgo: 120, isoTimestamp: new Date(now.getTime() - 120 * 60000).toISOString() };
  }

  // Standalone clock or part-of-day or DD/MM date (especially when asking for time)
  const explicitDateMatch = text.match(/\b(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b/i);
  if (explicitDateMatch || timeStr || (awaitingField === 'incidentTimeLabel' && (partOfDay || /\d/.test(text)))) {
    const lbl = [explicitDateMatch?.[0], partOfDay, timeStr].filter(Boolean).join(' · ') || text.slice(0, 40);
    return { label: lbl, minutesAgo: 180, isoTimestamp: new Date(now.getTime() - 180 * 60000).toISOString() };
  }

  return null;
}

function extractCrimeCategory(text) {
  for (const rule of CRIME_CATEGORY_RULES) {
    if (rule.rx.test(text)) {
      return {
        category: rule.category,
        track: rule.track,
        portalCategory: rule.portalCategory,
        portalSubCategory: rule.portalSubCategory,
      };
    }
  }
  return null;
}

function cleanPersonName(raw) {
  if (!raw) return null;
  let cleaned = String(raw)
    .replace(/[\d+\-()]/g, ' ')
    .replace(/\b(?:aur\s*mera|and\s*my|mera|my|callback|phone\s*number|mobile\s*number|number|hai|is)\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 2 || cleaned.length > 36) return null;
  return /^[A-Za-z\s]+$/.test(cleaned)
    ? cleaned.replace(/\b\w/g, (c) => c.toUpperCase())
    : cleaned;
}

function extractVictimName(text) {
  const patterns = [
    /(?:my\s*name\s*is|i\s*am|this\s*is|myself|mera\s*naam)\s+([^.,;!\n\d]{2,36}?)(?=\s*(?:[.,;!\n]|\band\b|\baur\b|\bfrom\b|\bcalling\b|\bmy\b|\bmera\b|\blost\b|\bphone\b|\bcallback\b|\bhai\b|$))/i,
    /मेरा\s*नाम\s+([^.,;!\n\d]{2,32}?)(?=\s*(?:है|और|[.,;!\n]|$))/u,
  ];
  for (const rx of patterns) {
    const m = text.match(rx);
    if (m && m[1]) {
      const name = cleanPersonName(m[1]);
      const stopWords = new Set(['calling', 'scared', 'panicked', 'speaking', 'reporting', 'victim', 'elderly', 'being']);
      if (name && !stopWords.has(name.toLowerCase())) {
        return name;
      }
    }
  }
  return null;
}

function extractDamageControlFlags(text) {
  return {
    installedRemoteApp: /\b(?:anydesk|teamviewer|quicksupport|rustdesk|apk|screen\s*share)\b|एनीडेस्क/i.test(text),
    sharedOtpOrCard: /\b(?:otp|pin|cvv|card|password)\b|ओटीपी/i.test(text),
    digitalArrestThreat: /\b(?:digital\s*arrest|cbi|police|warrant|video\s*call)\b|सीबीआई|पुलिस/i.test(text),
    nciiMediaRisk: /\b(?:photo|photos|video|videos|nude|intimate|morphed|deepfake|sextortion|leak|circulat)\b|फोटो|वीडियो|ছবি|تصویر/i.test(text),
    accountCompromised: /\b(?:hack|hacked|password\s*changed|locked\s*out|sim\s*swap)\b|हैक|হ্যাক/i.test(text),
    childSafetyRisk: /\b(?:csam|child|minor|underage)\b/i.test(text),
  };
}

function extractSlotsFromUtterance(rawText, existingSlots = {}) {
  const text = cleanText(rawText);
  if (!text) return { updated: {}, extractedKeys: [] };

  const awaitingField = existingSlots.awaitingField || null;
  const updated = {};
  const extractedKeys = [];

  const name = extractVictimName(text);
  if (name) { updated.victimName = name; extractedKeys.push('victimName'); }

  const amount = extractAmount(text, awaitingField);
  if (amount !== null) {
    updated.amountLost = amount;
    extractedKeys.push('amountLost');
  }

  const utr = extractUtrNumber(text);
  if (utr) { updated.utrNumber = utr; extractedKeys.push('utrNumber'); }

  const upiId = extractUpiId(text);
  if (upiId) { updated.suspectUpi = upiId; extractedKeys.push('suspectUpi'); }

  const suspectHandle = extractSuspectHandle(text);
  if (suspectHandle) { updated.suspectHandle = suspectHandle; extractedKeys.push('suspectHandle'); }

  const url = extractUrl(text);
  if (url) { updated.suspectUrl = url; extractedKeys.push('suspectUrl'); }

  const { bankName, paymentApp } = extractBankAndApp(text);
  if (bankName) { updated.bankName = bankName; extractedKeys.push('bankName'); }
  if (paymentApp) { updated.paymentApp = paymentApp; extractedKeys.push('paymentApp'); }

  const platform = extractPlatform(text);
  if (platform) { updated.platform = platform; extractedKeys.push('platform'); }

  const harmSummary = extractHarmSummary(text);
  if (harmSummary) { updated.harmSummary = harmSummary; extractedKeys.push('harmSummary'); }

  const contentLiveStatus = extractContentLiveStatus(text);
  if (contentLiveStatus) { updated.contentLiveStatus = contentLiveStatus; extractedKeys.push('contentLiveStatus'); }

  const mode = extractPaymentMode(text, paymentApp || existingSlots.paymentApp);
  if (mode) { updated.paymentMode = mode; extractedKeys.push('paymentMode'); }

  const timing = extractIncidentTiming(text, awaitingField);
  if (timing) {
    updated.incidentTimeLabel = timing.label;
    updated.minutesAgo = timing.minutesAgo;
    updated.incidentTimestamp = timing.isoTimestamp;
    extractedKeys.push('incidentTimeLabel');
  }

  const crime = extractCrimeCategory(text);
  if (crime) {
    updated.fraudCategory = crime.category;
    updated.portalCategory = crime.portalCategory;
    updated.portalSubCategory = crime.portalSubCategory;
    if ((existingSlots.amountLost > 0 || updated.amountLost > 0) && crime.track === 'NON_FINANCIAL') {
      updated.crimeTrack = 'HYBRID';
    } else if (existingSlots.crimeTrack === 'NON_FINANCIAL' && crime.track === 'FINANCIAL') {
      updated.crimeTrack = 'HYBRID';
    } else {
      updated.crimeTrack = crime.track;
    }
    extractedKeys.push('fraudCategory');
  } else if (updated.amountLost > 0 && existingSlots.crimeTrack === 'NON_FINANCIAL') {
    updated.crimeTrack = 'HYBRID';
  } else if (updated.amountLost > 0 && !existingSlots.crimeTrack) {
    updated.crimeTrack = 'FINANCIAL';
  }

  const phoneMentions = extractPhoneMentions(text);
  if (phoneMentions.length > 0) {
    for (const { phone, index: idx } of phoneMentions) {
      const before = idx >= 0 ? text.slice(Math.max(0, idx - 45), idx).toLowerCase() : '';
      if (/(?:my|callback|call\s*me|reach\s*me|victim|mobile\s*(?:is|number)|मेरा)/i.test(before)) {
        updated.victimPhone = phone;
        extractedKeys.push('victimPhone');
      } else if (/(?:scammer|suspect|caller|blackmail|fraudster|he\s*called|she\s*called|from\s*number|unknown)/i.test(before)) {
        updated.suspectPhone = phone;
        extractedKeys.push('suspectPhone');
      } else if (
        !existingSlots.victimPhone &&
        !updated.victimPhone &&
        (awaitingField === 'victimPhone' || awaitingField === 'victimIdentity')
      ) {
        updated.victimPhone = phone;
        extractedKeys.push('victimPhone');
      } else if (!existingSlots.suspectPhone && !updated.suspectPhone) {
        updated.suspectPhone = phone;
        extractedKeys.push('suspectPhone');
      }
    }
  }

  const flags = extractDamageControlFlags(text);
  updated.damageFlags = {
    installedRemoteApp: Boolean(existingSlots.damageFlags?.installedRemoteApp || flags.installedRemoteApp),
    sharedOtpOrCard: Boolean(existingSlots.damageFlags?.sharedOtpOrCard || flags.sharedOtpOrCard),
    digitalArrestThreat: Boolean(existingSlots.damageFlags?.digitalArrestThreat || flags.digitalArrestThreat),
    nciiMediaRisk: Boolean(existingSlots.damageFlags?.nciiMediaRisk || flags.nciiMediaRisk),
    accountCompromised: Boolean(existingSlots.damageFlags?.accountCompromised || flags.accountCompromised),
    childSafetyRisk: Boolean(existingSlots.damageFlags?.childSafetyRisk || flags.childSafetyRisk),
  };

  return {
    updated,
    extractedKeys: [...new Set(extractedKeys)],
  };
}

module.exports = {
  BANK_AND_APP_CATALOG,
  PAYMENT_APP_CATALOG,
  PLATFORM_CATALOG,
  CRIME_CATEGORY_RULES,
  cleanText,
  extractAmount,
  extractUtrNumber,
  extractPhoneNumbers,
  extractUpiId,
  extractSuspectHandle,
  extractBankAndApp,
  extractPlatform,
  extractIncidentTiming,
  extractCrimeCategory,
  extractVictimName,
  cleanPersonName,
  extractSlotsFromUtterance,
};
