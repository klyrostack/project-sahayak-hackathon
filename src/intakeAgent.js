/**
 * Sahayak — Universal Adaptive Cybercrime Intake Agent
 * Never-loop multi-turn dialogue state machine supporting:
 *   - All 22 scheduled Indian languages + English
 *   - Financial, Non-Financial (NCII/Hack/Bullying/CSAM), and Hybrid cybercrimes
 *   - Robust spoken phone/date/UTR recovery so callers are never asked repeatedly
 */

'use strict';

const { cleanText, cleanPersonName, extractSlotsFromUtterance } = require('./slotExtractor');
const {
  getPromptPack,
  getLanguageMeta,
  detectLanguageSwitchRequest,
  detectScriptLanguage,
} = require('./languages');

const DEMO_CALL_SCRIPTS = [
  {
    id: 'ncii_photo_circulation',
    title: 'Non-Consensual Photos / Blackmail',
    tag: 'P0 Urgent Takedown',
    transcript:
      'Someone hacked my Instagram and is circulating my private photos without consent on WhatsApp groups and from @fake_leak_99. They are threatening to post more unless I pay. It started yesterday evening 7:30 PM. My name is Priya Menon, callback 9845011223.',
  },
  {
    id: 'account_hack_impersonation',
    title: 'WhatsApp / Social Account Hacked',
    tag: 'Non-Financial Crime',
    transcript:
      'My WhatsApp and Gmail account were hacked 1 hour ago and someone created a fake profile on Facebook using my photos to ask my friends for money.',
  },
  {
    id: 'digital_arrest_sbi',
    title: 'Digital Arrest (Fake CBI · ₹1,20,000)',
    tag: 'P0 Financial Freeze',
    transcript:
      'Someone claiming to be from CBI called me from 9876501234 saying there is an illegal drugs parcel on my Aadhaar. They kept me on a WhatsApp video call and made me transfer 1,20,000 rupees from my SBI account via Google Pay 25 minutes ago. My name is Ramesh Nair, UTR is 432198765432, and my callback number is 9811122334.',
  },
  {
    id: 'upi_kyc_partial',
    title: 'Fake Bank KYC (Interactive Follow-Up)',
    tag: 'Follow-Up Test',
    transcript:
      'I got a call saying my HDFC bank KYC expired and my pension will be blocked. I shared an OTP and 45,000 rupees was debited via PhonePe 40 minutes ago.',
  },
];

function createEmptyIntakeState(language = 'en-IN') {
  return {
    stage: 'COLLECTING',
    turnCount: 0,
    language,
    fieldAttempts: {},
    transcriptHistory: [],
    slots: {
      victimName: null,
      victimPhone: null,
      crimeTrack: null,
      fraudCategory: null,
      portalCategory: 'Online Cyber Crime',
      portalSubCategory: 'Cyber Crime Report',
      amountLost: null,
      noMoneyInvolved: false,
      bankName: null,
      paymentApp: null,
      paymentMode: null,
      utrNumber: null,
      utrSkipped: false,
      platform: null,
      harmSummary: null,
      contentLiveStatus: null,
      suspectPhone: null,
      suspectUpi: null,
      suspectHandle: null,
      suspectUrl: null,
      suspectSkipped: false,
      incidentTimeLabel: null,
      minutesAgo: null,
      incidentTimestamp: null,
      damageFlags: {
        installedRemoteApp: false,
        sharedOtpOrCard: false,
        digitalArrestThreat: false,
        nciiMediaRisk: false,
        accountCompromised: false,
        childSafetyRisk: false,
      },
      awaitingField: null,
    },
  };
}

function getNextMissingField(slots) {
  if (!slots.fraudCategory) return 'fraudCategory';

  const track = slots.crimeTrack || 'FINANCIAL';

  if (track === 'NON_FINANCIAL') {
    if (!slots.platform) return 'platform';
    if (!slots.harmSummary) return 'harmSummary';
    if (!slots.incidentTimeLabel) return 'incidentTimeLabel';
    if (!slots.suspectPhone && !slots.suspectHandle && !slots.suspectUrl && !slots.suspectSkipped) {
      return 'suspectContact';
    }
  } else if (track === 'HYBRID') {
    if (!slots.platform && !slots.bankName && !slots.paymentApp) return 'platform';
    if (!slots.harmSummary) return 'harmSummary';
    if (slots.amountLost === null && !slots.noMoneyInvolved) return 'amountLost';
    if (slots.amountLost > 0 && !slots.bankName && !slots.paymentApp) return 'bankOrApp';
    if (slots.amountLost > 0 && !slots.utrNumber && !slots.utrSkipped) return 'utrNumber';
    if (!slots.incidentTimeLabel) return 'incidentTimeLabel';
    if (!slots.suspectPhone && !slots.suspectUpi && !slots.suspectHandle && !slots.suspectUrl && !slots.suspectSkipped) {
      return 'suspectContact';
    }
  } else {
    if (slots.amountLost === null && !slots.noMoneyInvolved) return 'amountLost';
    if (!slots.noMoneyInvolved && !slots.bankName && !slots.paymentApp) return 'bankOrApp';
    if (!slots.incidentTimeLabel) return 'incidentTimeLabel';
    if (!slots.noMoneyInvolved && !slots.utrNumber && !slots.utrSkipped) return 'utrNumber';
    if (!slots.suspectPhone && !slots.suspectUpi && !slots.suspectHandle && !slots.suspectUrl && !slots.suspectSkipped) {
      return 'suspectContact';
    }
  }

  if (!slots.victimName && !slots.victimPhone) return 'victimIdentity';
  if (!slots.victimPhone) return 'victimPhone';
  if (!slots.victimName) return 'victimName';
  return null;
}

function formatInr(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) {
    return 'Not specified';
  }
  if (Number(amount) === 0) return '₹0 (Non-financial crime)';
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

function buildImmediateAdvisories(slots) {
  const tips = [];
  if (slots.damageFlags?.nciiMediaRisk) {
    tips.push('Do NOT delete chats, profiles, or messages—take screenshots and copy profile URLs as legal evidence.');
    tips.push('Visit StopNCII.org immediately to generate a digital hash so intimate photos/videos are blocked across participating platforms.');
    tips.push('You can also contact 181 (Women Helpline) or 112 for urgent support.');
  }
  if (slots.damageFlags?.childSafetyRisk) {
    tips.push('URGENT CHILD SAFETY: Call 1098 (Childline India) or 112 immediately alongside filing on cybercrime.gov.in.');
  }
  if (slots.damageFlags?.accountCompromised) {
    tips.push('Log out of all unknown sessions, reset passwords from a clean device, enable 2-Step Verification, and warn contacts not to send money.');
  }
  if (slots.damageFlags?.installedRemoteApp) {
    tips.push('Turn off mobile data and Wi-Fi right now, and uninstall AnyDesk, TeamViewer, or unknown APK apps immediately.');
  }
  if (slots.damageFlags?.sharedOtpOrCard) {
    tips.push('Call your bank customer care number immediately to temporarily block your debit/credit card and UPI.');
  }
  if (slots.damageFlags?.digitalArrestThreat) {
    tips.push('Hang up any active video call immediately. No Indian police or CBI agency arrests citizens over WhatsApp or video calls.');
  }
  if (tips.length === 0) {
    tips.push('Preserve screenshots, URLs, call logs, and SMS alerts for the cybercrime officer callback.');
  }
  return tips;
}

function buildFormalNarrative(slots, transcriptHistory) {
  const categoryText = slots.fraudCategory || 'cyber crime';
  const timeText = slots.incidentTimeLabel || 'recently';
  const suspectParts = [];
  if (slots.suspectPhone) suspectParts.push(`phone ${slots.suspectPhone}`);
  if (slots.suspectUpi) suspectParts.push(`UPI ID ${slots.suspectUpi}`);
  if (slots.suspectHandle) suspectParts.push(`handle ${slots.suspectHandle}`);
  if (slots.suspectUrl) suspectParts.push(`URL ${slots.suspectUrl}`);
  const suspectText = suspectParts.length > 0 ? `Suspect identifiers: ${suspectParts.join(', ')}.` : 'Suspect identifier pending evidence review.';

  const details = [];
  if (slots.platform || slots.harmSummary) {
    details.push(
      `Platform/channel involved: ${slots.platform || 'Online platform'}. Harm reported: ${slots.harmSummary || categoryText}${slots.contentLiveStatus ? ` (${slots.contentLiveStatus})` : ''}.`
    );
  }
  if (slots.amountLost > 0) {
    const bankOrApp = [slots.bankName, slots.paymentApp].filter(Boolean).join(' via ') || 'bank/payment account';
    const utrText = slots.utrNumber ? `UTR/Transaction ID: ${slots.utrNumber}.` : 'UTR pending SMS/app check.';
    details.push(`Financial loss of ${formatInr(slots.amountLost)} occurred from ${bankOrApp}. ${utrText}`);
  }

  const rawSummary = transcriptHistory
    .filter((t) => t.role === 'caller')
    .map((t) => t.text)
    .join(' ')
    .slice(0, 340);

  return [
    `I, ${slots.victimName || 'the complainant'} (Callback: ${slots.victimPhone || 'pending'}), report a ${categoryText} incident occurring ${timeText}.`,
    ...details,
    suspectText,
    rawSummary ? `Complainant statement: "${rawSummary}"` : '',
    slots.crimeTrack === 'NON_FINANCIAL'
      ? 'I request urgent content takedown, suspect identification, and action under applicable IT Act & BNS provisions.'
      : 'I request urgent Golden-Hour action including bank lien freeze and cyber-cell investigation.',
  ]
    .filter(Boolean)
    .join(' ');
}

function buildMissingChecklist(slots) {
  const missing = [];
  const track = slots.crimeTrack || 'FINANCIAL';
  if (track !== 'NON_FINANCIAL' && slots.amountLost > 0 && !slots.utrNumber) {
    missing.push('12-digit UTR / Transaction ID (ask caller to check bank SMS or UPI app)');
  }
  if (track !== 'FINANCIAL' && !slots.platform && !slots.harmSummary) {
    missing.push('Platform name and offending profile/content URL');
  }
  if (!slots.suspectPhone && !slots.suspectUpi && !slots.suspectHandle && !slots.suspectUrl) {
    missing.push('Suspect phone, handle, UPI ID, or offending URL');
  }
  if (!slots.victimPhone || slots.victimPhone === 'Pending verification') missing.push('Verified callback phone number');
  if (!slots.victimName) missing.push('Victim full legal name');
  return missing;
}

function buildPortalFieldMapping(slots, transcriptHistory) {
  return {
    crimeTrack: slots.crimeTrack || 'FINANCIAL',
    incidentCategory: slots.portalCategory || 'Online Cyber Crime',
    incidentSubCategory: slots.portalSubCategory || slots.fraudCategory || 'Cyber Crime Report',
    incidentDateTime: slots.incidentTimeLabel
      ? slots.incidentTimeLabel
      : (slots.incidentTimestamp
          ? new Date(slots.incidentTimestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
          : 'Not specified'),
    victimName: slots.victimName || 'Pending',
    victimPhone: slots.victimPhone || 'Pending',
    platformOrChannel: slots.platform || 'Not applicable / Direct call',
    harmOrContentType: slots.harmSummary || slots.fraudCategory || 'Pending',
    contentLiveStatus: slots.contentLiveStatus || (slots.crimeTrack === 'FINANCIAL' ? 'N/A' : 'Needs confirmation'),
    bankOrWallet: [slots.bankName, slots.paymentApp].filter(Boolean).join(' / ') || (slots.crimeTrack === 'NON_FINANCIAL' ? 'None (Non-financial)' : 'Pending'),
    paymentMode: slots.paymentMode || (slots.crimeTrack === 'NON_FINANCIAL' ? 'None' : 'Electronic Transfer / UPI'),
    amountLost: formatInr(slots.amountLost),
    utrNumber: slots.utrNumber || (slots.crimeTrack === 'NON_FINANCIAL' ? 'Not applicable' : 'Pending (Ask victim / upload screenshot)'),
    suspectDetails:
      [slots.suspectPhone, slots.suspectUpi, slots.suspectHandle, slots.suspectUrl].filter(Boolean).join(' | ') || 'Not captured yet',
    formalNarrative: buildFormalNarrative(slots, transcriptHistory),
  };
}

function isSkipIntent(text) {
  return /\b(?:skip|don'?t\s*know|not\s*sure|don'?t\s*have|later|no\s*utr|cannot\s*find|pass)\b|छोड़ें|छोड़ू|छड्डो|বাদ দিন|தவிர்|వదిలేయండి|वगळा|چھوڑیں|છોડો|ಬಿಡಿ|ഒഴിവാക്കുക|ਛੱਡੋ|ଛାଡନ୍ତୁ|এৰক/i.test(text);
}

function isNoMoneyIntent(text) {
  return /\b(?:none|no\s*money|zero|not\s*lost|didn'?t\s*pay|no\s*payment|koi\s*paisa\s*nahi)\b|कोई\s*नहीं|नहीं|नेईं|இல்லை|లేదు|ना|নহয়/i.test(text);
}

function isConfirmIntent(text) {
  return /\b(?:confirm|yes|submit|correct|file\s*it|looks\s*good|proceed|go\s*ahead|okay|ok|haan)\b|कन्फर्म|কনফার্ম|உறுதி|కన్ఫర్మ్|کنفرم|કન્ફર્મ|ಕನ್ಫರ್ಮ್|കൺഫേം|ਕਨਫਰਮ|ନିଶ୍ଚିତ|कनफार्म/i.test(text);
}

function isEditIntent(text) {
  return /\b(?:change|edit|correct|update|wrong|actually)\b/i.test(text);
}

function buildQuestionPrompt(field, prompts) {
  const map = {
    fraudCategory: prompts.askCategory,
    amountLost: prompts.askAmount,
    bankOrApp: prompts.askBankOrApp,
    utrNumber: prompts.askUtr,
    platform: prompts.askPlatform,
    harmSummary: prompts.askEvidenceContent,
    incidentTimeLabel: prompts.askTime,
    suspectContact: prompts.askSuspect,
    victimIdentity: prompts.askIdentity,
    victimPhone: prompts.askPhone,
    victimName: prompts.askName,
  };
  return map[field] || prompts.askCategory;
}

/**
 * Fallback capture when a user responds directly to a specific question (prevents infinite loops).
 */
function applyDirectFieldFallback(field, text, slots, attemptsForField) {
  const digitsOnly = text.replace(/\D/g, '');
  const updated = {};
  const keys = [];

  if ((field === 'victimPhone' || field === 'victimIdentity') && !slots.victimPhone) {
    // Recover 10-digit number even if leading 0/91 or STT spacing occurred
    if (digitsOnly.length >= 10) {
      updated.victimPhone = digitsOnly.slice(-10);
      keys.push('victimPhone');
    } else if (attemptsForField >= 1 && digitsOnly.length >= 7) {
      updated.victimPhone = digitsOnly;
      keys.push('victimPhone');
    } else if (attemptsForField >= 2) {
      updated.victimPhone = 'Pending verification';
      keys.push('victimPhone');
    }
  }

  if ((field === 'victimName' || field === 'victimIdentity') && !slots.victimName) {
    const cleanedName = cleanPersonName(text);
    if (cleanedName && !isSkipIntent(cleanedName)) {
      updated.victimName = cleanedName;
      keys.push('victimName');
    } else if (attemptsForField >= 2) {
      updated.victimName = 'Citizen Caller';
      keys.push('victimName');
    }
  }

  if (field === 'incidentTimeLabel' && !slots.incidentTimeLabel && text.length >= 2) {
    updated.incidentTimeLabel = text.slice(0, 60);
    updated.minutesAgo = 180;
    keys.push('incidentTimeLabel');
  }

  if (field === 'bankOrApp' && !slots.bankName && !slots.paymentApp && text.length >= 2) {
    updated.bankName = text.slice(0, 45);
    keys.push('bankName');
  }

  if (field === 'amountLost' && slots.amountLost === null && attemptsForField >= 1) {
    if (digitsOnly.length >= 2) {
      updated.amountLost = Number(digitsOnly.slice(0, 8));
      keys.push('amountLost');
    } else {
      updated.noMoneyInvolved = true;
      updated.amountLost = 0;
      keys.push('amountLost');
    }
  }

  if (field === 'utrNumber' && !slots.utrNumber && attemptsForField >= 1) {
    if (digitsOnly.length >= 6) {
      updated.utrNumber = digitsOnly;
      keys.push('utrNumber');
    } else {
      updated.utrSkipped = true;
    }
  }

  if (field === 'suspectContact' && attemptsForField >= 1) {
    updated.suspectHandle = text.slice(0, 60);
    keys.push('suspectHandle');
  }

  if (field === 'fraudCategory' && !slots.fraudCategory && text.length >= 4) {
    updated.fraudCategory = text.slice(0, 90);
    if (!slots.crimeTrack) updated.crimeTrack = 'NON_FINANCIAL';
    keys.push('fraudCategory');
  }

  if (field === 'platform' && !slots.platform && text.length >= 2) {
    updated.platform = text.slice(0, 45);
    keys.push('platform');
  }

  if (field === 'harmSummary' && !slots.harmSummary && text.length >= 3) {
    updated.harmSummary = text.slice(0, 120);
    keys.push('harmSummary');
  }

  return { updated, keys };
}

function processIntakeTurn(currentState, rawInput, requestedLanguage, aiAssistance = null) {
  const state = structuredClone(currentState || createEmptyIntakeState(requestedLanguage || 'en-IN'));
  if (requestedLanguage) {
    state.language = requestedLanguage;
  }
  state.fieldAttempts = state.fieldAttempts || {};
  const text = cleanText(rawInput);

  // 1. Auto-detect native script, AI-detected language, OR explicit spoken language switch
  const switchLang = detectLanguageSwitchRequest(text);
  const scriptLang = !switchLang && state.language === 'en-IN' ? detectScriptLanguage(text) : null;
  const aiLang = aiAssistance?.detectedLanguageCode || null;
  let languageSwitched = false;

  if (switchLang) {
    state.language = switchLang;
    languageSwitched = true;
  } else if (aiLang && aiLang !== state.language) {
    state.language = aiLang;
    languageSwitched = true;
  } else if (scriptLang) {
    state.language = scriptLang;
    languageSwitched = true;
  }

  const langMeta = getLanguageMeta(state.language);
  const prompts = getPromptPack(state.language);
  const enPrompts = getPromptPack('en-IN');

  if (!text) {
    const field = state.slots.awaitingField || getNextMissingField(state.slots) || 'fraudCategory';
    return {
      state,
      language: langMeta.code,
      languageSwitched,
      replyText: buildQuestionPrompt(field, prompts),
      englishHint: buildQuestionPrompt(field, enPrompts),
      readyToSubmit: false,
      confirmedNow: false,
      extractedKeys: [],
      portalFields: buildPortalFieldMapping(state.slots, state.transcriptHistory),
      advisories: buildImmediateAdvisories(state.slots),
      missingChecklist: buildMissingChecklist(state.slots),
      awaitingField: field,
    };
  }

  state.turnCount += 1;
  state.transcriptHistory.push({
    role: 'caller',
    text,
    language: langMeta.code,
    timestamp: new Date().toISOString(),
  });

  // If caller ONLY asked to switch language, switch cleanly & respond in that language without recording it as a crime!
  if (switchLang) {
    const nextField = getNextMissingField(state.slots) || 'fraudCategory';
    state.slots.awaitingField = nextField;
    const replyText = `${prompts.ack}${buildQuestionPrompt(nextField, prompts)}`;
    const englishHint = `${enPrompts.ack}${buildQuestionPrompt(nextField, enPrompts)}`;
    state.transcriptHistory.push({ role: 'agent', text: replyText, language: langMeta.code, timestamp: new Date().toISOString() });
    return {
      state,
      language: langMeta.code,
      languageSwitched: true,
      replyText,
      englishHint,
      readyToSubmit: false,
      confirmedNow: false,
      extractedKeys: [],
      portalFields: buildPortalFieldMapping(state.slots, state.transcriptHistory),
      advisories: buildImmediateAdvisories(state.slots),
      missingChecklist: buildMissingChecklist(state.slots),
      awaitingField: nextField,
    };
  }

  if (state.stage === 'CONFIRMING' && isConfirmIntent(text) && !isEditIntent(text)) {
    state.stage = 'READY_TO_FILE';
    const replyText = prompts.filedReply;
    state.transcriptHistory.push({ role: 'agent', text: replyText, language: langMeta.code, timestamp: new Date().toISOString() });
    return {
      state,
      language: langMeta.code,
      replyText,
      englishHint: getPromptPack('en-IN').filedReply,
      readyToSubmit: true,
      confirmedNow: true,
      extractedKeys: [],
      portalFields: buildPortalFieldMapping(state.slots, state.transcriptHistory),
      advisories: buildImmediateAdvisories(state.slots),
      missingChecklist: buildMissingChecklist(state.slots),
      awaitingField: null,
    };
  }

  const awaitingField = state.slots.awaitingField;
  if (awaitingField) {
    state.fieldAttempts[awaitingField] = (state.fieldAttempts[awaitingField] || 0) + 1;
  }

  if (isSkipIntent(text) && awaitingField) {
    if (awaitingField === 'utrNumber') state.slots.utrSkipped = true;
    if (awaitingField === 'suspectContact') state.slots.suspectSkipped = true;
  }

  if (awaitingField === 'amountLost' && isNoMoneyIntent(text)) {
    state.slots.noMoneyInvolved = true;
    state.slots.amountLost = 0;
    if (!state.slots.crimeTrack || state.slots.crimeTrack === 'HYBRID') {
      state.slots.crimeTrack = 'NON_FINANCIAL';
    }
  }

  const { updated, extractedKeys } = extractSlotsFromUtterance(text, state.slots);

  // Merge sanitized zero-hallucination AI slots (deterministic digits/slots take precedence)
  if (aiAssistance?.extractedSlots && typeof aiAssistance.extractedSlots === 'object') {
    for (const [k, v] of Object.entries(aiAssistance.extractedSlots)) {
      if (v !== null && v !== undefined && (updated[k] === undefined || updated[k] === null)) {
        updated[k] = v;
        if (!extractedKeys.includes(k)) extractedKeys.push(k);
      }
    }
  }
  if (aiAssistance?.isSkip && awaitingField) {
    if (awaitingField === 'utrNumber') state.slots.utrSkipped = true;
    if (awaitingField === 'suspectContact') state.slots.suspectSkipped = true;
  }

  Object.assign(state.slots, updated);

  // Never-loop fallback for direct answers to the currently awaited question
  if (awaitingField) {
    const attempts = state.fieldAttempts[awaitingField] || 1;
    const fallback = applyDirectFieldFallback(awaitingField, text, state.slots, attempts);
    Object.assign(state.slots, fallback.updated);
    for (const k of fallback.keys) {
      if (!extractedKeys.includes(k)) extractedKeys.push(k);
    }
  }

  const nextMissing = getNextMissingField(state.slots);
  state.slots.awaitingField = nextMissing;

  let replyText = '';
  let englishHint = '';
  let readyToSubmit = false;

  if (nextMissing) {
    state.stage = 'COLLECTING';
    const prefix = extractedKeys.length > 0 ? prompts.ack : '';
    const enPrefix = extractedKeys.length > 0 ? enPrompts.ack : '';
    replyText = aiAssistance?.naturalReply || `${prefix}${buildQuestionPrompt(nextMissing, prompts)}`;
    englishHint = `${enPrefix}${buildQuestionPrompt(nextMissing, enPrompts)}`;
  } else {
    state.stage = 'CONFIRMING';
    readyToSubmit = true;
    const summaryEn = `${state.slots.victimName || 'Complainant'} (${state.slots.victimPhone || 'phone pending'}), ${state.slots.fraudCategory || 'Cyber crime'}, ${
      state.slots.amountLost > 0 ? formatInr(state.slots.amountLost) : state.slots.platform || 'digital evidence recorded'
    }.`;
    replyText = prompts.confirmSummary(summaryEn);
    englishHint = enPrompts.confirmSummary(summaryEn);
  }

  state.transcriptHistory.push({
    role: 'agent',
    text: replyText,
    language: langMeta.code,
    timestamp: new Date().toISOString(),
  });

  return {
    state,
    language: langMeta.code,
    languageSwitched,
    replyText,
    englishHint,
    readyToSubmit,
    confirmedNow: false,
    extractedKeys: [...new Set(extractedKeys)],
    portalFields: buildPortalFieldMapping(state.slots, state.transcriptHistory),
    advisories: buildImmediateAdvisories(state.slots),
    missingChecklist: buildMissingChecklist(state.slots),
    awaitingField: nextMissing,
  };
}

module.exports = {
  DEMO_CALL_SCRIPTS,
  createEmptyIntakeState,
  getNextMissingField,
  processIntakeTurn,
  buildPortalFieldMapping,
  buildImmediateAdvisories,
  buildMissingChecklist,
  formatInr,
};
