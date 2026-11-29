/**
 * Sahayak — Optional Neural Voice & Anti-Hallucination AI Bridge (Zero-Key Safe)
 *
 * Without API keys (Round 2 Docker clean-room boot):
 *   - Runs 100% deterministically offline with zero crashes.
 * With optional .env key (OPENAI_API_KEY, GEMINI_API_KEY, or SARVAM_API_KEY):
 *   - Audio-first multilingual STT (handles code-mixed Hindi+English, Punjabi, Bengali, Kashmiri, etc.)
 *   - Zero-hallucination structured extraction (temperature: 0 + strict digit/slot validators)
 *   - Natural human-sounding Neural TTS (OpenAI tts-1 / Gemini TTS / Sarvam Bulbul)
 */

'use strict';

const { cleanPersonName } = require('./slotExtractor');

function getAiStatus() {
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  const hasSarvam = Boolean(process.env.SARVAM_API_KEY && process.env.SARVAM_API_KEY.trim());

  if (hasOpenAi || hasGemini || hasSarvam) {
    const active = [
      hasOpenAi ? 'OpenAI' : null,
      hasGemini ? 'Gemini' : null,
      hasSarvam ? 'Sarvam' : null,
    ].filter(Boolean);
    return {
      configured: true,
      provider: active[0].toLowerCase(),
      providers: active,
      neuralVoiceAvailable: true,
      message: `Neural Voice AI active (${active.join(' + ')})`,
    };
  }

  return {
    configured: false,
    provider: 'local',
    providers: [],
    neuralVoiceAvailable: false,
    message: 'Local Zero-Key Engine active (add OPENAI_API_KEY or GEMINI_API_KEY in .env for neural voice)',
  };
}

/**
 * Wraps raw 16-bit signed little-endian mono PCM (24kHz) into a playable RIFF/WAV buffer.
 */
function pcmToWavBase64(pcmBase64, sampleRate = 24000) {
  const pcm = Buffer.from(pcmBase64, 'base64');
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // Mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // Byte rate
  header.writeUInt16LE(2, 32); // Block align
  header.writeUInt16LE(16, 34); // Bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]).toString('base64');
}

function buildStrictIntakeInstruction(existingSlots, missingFieldHint) {
  return [
    'You are Sahayak, India’s calm, compassionate 1930 cybercrime helpline AI agent.',
    'STRICT ANTI-HALLUCINATION RULES:',
    '1. Extract ONLY facts explicitly stated by the caller in this turn. NEVER guess, invent, or autofill a phone number, UTR, bank name, amount, or handle.',
    '2. Auto-detect the caller’s language (any of India’s 22 scheduled languages or English, including code-mixed Hinglish like Hindi+English or Punjabi+English).',
    '3. Set "detectedLanguageCode" to the BCP-47 code (e.g. "hi-IN", "pa-IN", "bn-IN", "ta-IN", "te-IN", "mr-IN", "ur-IN", "ks-IN", "gu-IN", "kn-IN", "ml-IN", "or-IN", "as-IN", "en-IN").',
    '4. Write "naturalReply" in the EXACT same language/mix the caller spoke (1-2 clear, empathetic sentences asking only for the next missing detail). If caller used Hindi+English, reply in natural conversational Hindi with clear English terms where natural.',
    `Already collected slots: ${JSON.stringify(existingSlots || {})}`,
    `Next missing field if not supplied in this turn: ${missingFieldHint || 'confirm details'}`,
    'Return ONLY valid JSON with keys:',
    '{',
    '  "transcript": "exact transcription of what caller said",',
    '  "detectedLanguageCode": "hi-IN | pa-IN | en-IN | ...",',
    '  "crimeTrack": "FINANCIAL | NON_FINANCIAL | HYBRID | null",',
    '  "fraudCategory": "string or null",',
    '  "platform": "Instagram | WhatsApp | Facebook | Telegram | ... or null",',
    '  "harmSummary": "short description or null",',
    '  "amountLost": "number or null",',
    '  "bankName": "string or null",',
    '  "paymentApp": "string or null",',
    '  "utrNumber": "string or null",',
    '  "suspectPhone": "10-digit string or null",',
    '  "suspectUpi": "string or null",',
    '  "suspectHandle": "@handle or null",',
    '  "incidentTimeLabel": "string or null",',
    '  "victimName": "person name only or null",',
    '  "victimPhone": "10-digit string or null",',
    '  "isConfirm": false,',
    '  "isSkip": false,',
    '  "naturalReply": "short clear spoken reply in caller language"',
    '}',
  ].join('\n');
}

/**
 * Deterministic anti-hallucination sanitizer over LLM-extracted fields.
 */
function sanitizeAiExtraction(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const clean = {};

  if (typeof raw.victimName === 'string') {
    const name = cleanPersonName(raw.victimName);
    if (name) clean.victimName = name;
  }
  if (typeof raw.victimPhone === 'string') {
    const digits = raw.victimPhone.replace(/\D/g, '').slice(-10);
    if (/^[6-9]\d{9}$/.test(digits)) clean.victimPhone = digits;
  }
  if (typeof raw.suspectPhone === 'string') {
    const digits = raw.suspectPhone.replace(/\D/g, '').slice(-10);
    if (/^[6-9]\d{9}$/.test(digits)) clean.suspectPhone = digits;
  }
  if (raw.amountLost !== null && raw.amountLost !== undefined && Number.isFinite(Number(raw.amountLost))) {
    const amt = Math.round(Number(raw.amountLost));
    if (amt >= 0 && amt <= 100000000) clean.amountLost = amt;
  }
  if (typeof raw.utrNumber === 'string') {
    const utr = raw.utrNumber.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (utr.length >= 10 && utr.length <= 18) clean.utrNumber = utr;
  }
  for (const key of ['crimeTrack', 'fraudCategory', 'platform', 'harmSummary', 'bankName', 'paymentApp', 'suspectUpi', 'suspectHandle', 'incidentTimeLabel']) {
    if (typeof raw[key] === 'string' && raw[key].trim() && raw[key].trim().toLowerCase() !== 'null') {
      clean[key] = raw[key].trim().slice(0, 140);
    }
  }
  return clean;
}

async function runOpenAiPipeline({ audioBase64, mimeType, utterance, existingSlots, missingFieldHint }) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    let spokenText = utterance || '';

    // 1. Transcribe raw audio via Whisper if audio blob provided
    if (audioBase64 && !spokenText) {
      const ext = (mimeType || '').includes('mp4') ? 'm4a' : (mimeType || '').includes('wav') ? 'wav' : 'webm';
      const form = new FormData();
      form.append('model', 'whisper-1');
      form.append('file', new Blob([Buffer.from(audioBase64, 'base64')], { type: mimeType || 'audio/webm' }), `caller.${ext}`);

      const sttRes = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: controller.signal,
        body: form,
      });
      if (sttRes.ok) {
        const sttJson = await sttRes.json();
        if (sttJson?.text) spokenText = sttJson.text.trim();
      }
    }

    if (!spokenText) return null;

    // 2. Zero-hallucination structured extraction + natural reply
    const llmRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildStrictIntakeInstruction(existingSlots, missingFieldHint) },
          { role: 'user', content: spokenText },
        ],
      }),
    });

    if (!llmRes.ok) return null;
    const llmData = await llmRes.json();
    const content = llmData?.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content);
    return {
      provider: 'openai',
      transcript: parsed.transcript || spokenText,
      detectedLanguageCode: parsed.detectedLanguageCode || null,
      extractedSlots: sanitizeAiExtraction(parsed),
      isConfirm: Boolean(parsed.isConfirm),
      isSkip: Boolean(parsed.isSkip),
      naturalReply: typeof parsed.naturalReply === 'string' ? parsed.naturalReply.trim() : null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function runGeminiPipeline({ audioBase64, mimeType, utterance, existingSlots, missingFieldHint }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    const parts = [{ text: buildStrictIntakeInstruction(existingSlots, missingFieldHint) }];
    if (audioBase64) {
      parts.push({ inlineData: { mimeType: mimeType || 'audio/webm', data: audioBase64 } });
    }
    if (utterance) {
      parts.push({ text: `Caller said: ${utterance}` });
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const parsed = JSON.parse(text);
    return {
      provider: 'gemini',
      transcript: parsed.transcript || utterance || '',
      detectedLanguageCode: parsed.detectedLanguageCode || null,
      extractedSlots: sanitizeAiExtraction(parsed),
      isConfirm: Boolean(parsed.isConfirm),
      isSkip: Boolean(parsed.isSkip),
      naturalReply: typeof parsed.naturalReply === 'string' ? parsed.naturalReply.trim() : null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates ChatGPT/Gemini-quality Neural TTS audio when an API key is set in .env.
 * Returns null cleanly when zero keys are set.
 */
async function synthesizeSpeechWithAi(text, langCode = 'en-IN') {
  if (!text || typeof text !== 'string') return null;

  // 1. Sarvam AI Bulbul (best-in-class natural Indian voices if SARVAM_API_KEY set)
  const sarvamKey = process.env.SARVAM_API_KEY?.trim();
  const sarvamSupported = new Set(['hi-IN', 'bn-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'or-IN', 'pa-IN', 'ta-IN', 'te-IN', 'gu-IN', 'en-IN']);
  if (sarvamKey && sarvamSupported.has(langCode)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': sarvamKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          inputs: [text.slice(0, 480)],
          target_language_code: langCode,
          speaker: 'meera',
          model: 'bulbul:v2',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const audio = data?.audios?.[0];
        if (audio) {
          return { audioBase64: audio, mimeType: 'audio/wav', provider: 'sarvam' };
        }
      }
    } catch {
      // fall through
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. OpenAI Neural TTS (natural human pronunciation across Hindi, Punjabi, Urdu, Bengali, English, etc.)
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (openAiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'tts-1',
          voice: 'nova',
          input: text.slice(0, 600),
          response_format: 'mp3',
        }),
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        return { audioBase64: buf.toString('base64'), mimeType: 'audio/mpeg', provider: 'openai' };
      }
    } catch {
      // fall through
    } finally {
      clearTimeout(timer);
    }
  }

  // 3. Gemini Native Neural TTS
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: text.slice(0, 600) }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
              },
            },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const inlineData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inlineData?.data) {
          const mime = inlineData.mimeType || 'audio/pcm';
          const audioBase64 = mime.includes('pcm') || mime.includes('L16')
            ? pcmToWavBase64(inlineData.data, 24000)
            : inlineData.data;
          return {
            audioBase64,
            mimeType: mime.includes('pcm') || mime.includes('L16') ? 'audio/wav' : mime,
            provider: 'gemini',
          };
        }
      }
    } catch {
      // fall through
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function runNeuralIntakeTurn(params) {
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  if (!hasOpenAi && !hasGemini) return null;

  if (hasGemini) {
    const g = await runGeminiPipeline(params);
    if (g) return g;
  }
  if (hasOpenAi) {
    const o = await runOpenAiPipeline(params);
    if (o) return o;
  }
  return null;
}

async function maybeTranscribeAudio(audioBase64, mimeType, callerLanguage = 'en-IN') {
  const res = await runNeuralIntakeTurn({
    audioBase64,
    mimeType,
    utterance: '',
    existingSlots: {},
    missingFieldHint: callerLanguage,
  });
  if (res?.transcript) {
    return { transcribed: true, provider: res.provider, transcript: res.transcript };
  }
  return { transcribed: false, provider: 'local', reason: 'no_api_key', transcript: '' };
}

module.exports = {
  getAiStatus,
  runNeuralIntakeTurn,
  synthesizeSpeechWithAi,
  sanitizeAiExtraction,
  pcmToWavBase64,
  maybeTranscribeAudio,
};
