/**
 * Sahayak HTTP Server
 * Zero external dependencies — boots cleanly on port 3000 with zero .env or API keys.
 */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Load optional .env file if present (never required to boot)
(function loadOptionalEnvFile() {
  try {
    const envPath = path.resolve(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // ignore missing or unreadable .env
  }
})();
const { INDIAN_LANGUAGES, getPromptPack } = require('./languages');
const {
  DEMO_CALL_SCRIPTS,
  createEmptyIntakeState,
  getNextMissingField,
  processIntakeTurn,
} = require('./intakeAgent');
const { CaseStore } = require('./caseStore');
const {
  OfficerStore,
  INDIAN_STATES_UTS,
  OFFICER_RANKS,
  OFFICER_DEPARTMENTS,
} = require('./officerStore');
const {
  getAiStatus,
  runNeuralIntakeTurn,
  synthesizeSpeechWithAi,
  maybeTranscribeAudio,
} = require('./optionalAi');

const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 2097152) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function serveStaticFile(reqPath, res) {
  const cleanUrlPath = reqPath === '/' ? '/index.html' : reqPath;
  const resolved = path.resolve(PUBLIC_DIR, `.${cleanUrlPath}`);

  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        sendJson(res, 404, { error: 'Not found' });
        return;
      }
      sendJson(res, 500, { error: 'Failed to read static asset' });
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Content-Length': content.length,
    });
    res.end(content);
  });
}

function createAppServer(options = {}) {
  const caseStore = options.caseStore || new CaseStore();
  const officerStore = options.officerStore || new OfficerStore();

  return http.createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url || '/', 'http://localhost');
      const pathname = parsedUrl.pathname;

      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          app: 'Sahayak — All-Crime 22-Language Cybercrime Intake & Officer Handoff',
          ai: getAiStatus(),
          languageCount: INDIAN_LANGUAGES.length,
          caseCount: caseStore.listCases().length,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/languages') {
        sendJson(res, 200, { languages: INDIAN_LANGUAGES });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/greeting') {
        const lang = parsedUrl.searchParams.get('lang') || 'en-IN';
        const prompts = getPromptPack(lang);
        const enPrompts = getPromptPack('en-IN');
        sendJson(res, 200, {
          language: lang,
          greeting: prompts.greeting,
          englishHint: lang === 'en-IN' ? '' : enPrompts.greeting,
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/demos') {
        sendJson(res, 200, { demos: DEMO_CALL_SCRIPTS });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/officers/meta') {
        sendJson(res, 200, {
          states: INDIAN_STATES_UTS,
          ranks: OFFICER_RANKS,
          departments: OFFICER_DEPARTMENTS,
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/officers/signup') {
        const body = await readJsonBody(req);
        const result = officerStore.signup(body);
        if (!result.ok) {
          sendJson(res, 400, result);
          return;
        }
        sendJson(res, 201, result);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/officers/login') {
        const body = await readJsonBody(req);
        const result = officerStore.login(body);
        if (!result.ok) {
          sendJson(res, 401, result);
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/intake/turn') {
        const body = await readJsonBody(req);
        const language = typeof body.language === 'string' ? body.language : 'en-IN';
        const currentState =
          body.state && typeof body.state === 'object' ? body.state : createEmptyIntakeState(language);
        const utterance = typeof body.utterance === 'string' ? body.utterance : '';

        const aiStatus = getAiStatus();
        let aiResult = null;
        if (aiStatus.configured && utterance) {
          aiResult = await runNeuralIntakeTurn({
            audioBase64: '',
            mimeType: '',
            utterance,
            existingSlots: currentState.slots,
            missingFieldHint: getNextMissingField(currentState.slots),
          });
        }

        const effectiveUtterance = aiResult?.transcript || utterance;
        const turnResult = processIntakeTurn(currentState, effectiveUtterance, language, aiResult);
        const ttsAudio = aiStatus.configured ? await synthesizeSpeechWithAi(turnResult.replyText, turnResult.language) : null;

        sendJson(res, 200, {
          ...turnResult,
          callerTranscript: effectiveUtterance,
          ttsAudio,
          aiProvider: aiResult?.provider || (ttsAudio?.provider || 'local'),
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/intake/voice-turn') {
        const body = await readJsonBody(req, 10485760);
        const language = typeof body.language === 'string' ? body.language : 'en-IN';
        const currentState =
          body.state && typeof body.state === 'object' ? body.state : createEmptyIntakeState(language);
        const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
        const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';
        const utterance = typeof body.utterance === 'string' ? body.utterance : '';

        const aiStatus = getAiStatus();
        let aiResult = null;
        if (aiStatus.configured && (audioBase64 || utterance)) {
          aiResult = await runNeuralIntakeTurn({
            audioBase64,
            mimeType,
            utterance,
            existingSlots: currentState.slots,
            missingFieldHint: getNextMissingField(currentState.slots),
          });
        }

        const effectiveUtterance = aiResult?.transcript || utterance;
        if (!effectiveUtterance) {
          sendJson(res, 200, {
            transcribed: false,
            state: currentState,
            aiProvider: 'local',
            message: 'Could not transcribe audio automatically without an API key.',
          });
          return;
        }

        const turnResult = processIntakeTurn(currentState, effectiveUtterance, language, aiResult);
        const ttsAudio = aiStatus.configured ? await synthesizeSpeechWithAi(turnResult.replyText, turnResult.language) : null;

        sendJson(res, 200, {
          transcribed: true,
          callerTranscript: effectiveUtterance,
          ...turnResult,
          ttsAudio,
          aiProvider: aiResult?.provider || (ttsAudio?.provider || 'local'),
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/tts') {
        const body = await readJsonBody(req);
        const text = typeof body.text === 'string' ? body.text : '';
        const language = typeof body.language === 'string' ? body.language : 'en-IN';
        const ttsAudio = await synthesizeSpeechWithAi(text, language);
        sendJson(res, 200, { ttsAudio });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/intake/audio') {
        const body = await readJsonBody(req, 10485760);
        const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
        const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';
        const callerLanguage = typeof body.callerLanguage === 'string' ? body.callerLanguage : 'en-IN';
        const transcription = await maybeTranscribeAudio(audioBase64, mimeType, callerLanguage);
        sendJson(res, 200, transcription);
        return;
      }

      if (req.method === 'GET' && pathname === '/api/cases') {
        sendJson(res, 200, { cases: caseStore.listCases() });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/cases') {
        const body = await readJsonBody(req);
        const intakeState = body.state && typeof body.state === 'object' ? body.state : createEmptyIntakeState();
        const created = caseStore.createCase({
          slots: intakeState.slots || {},
          transcriptHistory: intakeState.transcriptHistory || [],
        });
        sendJson(res, 201, { caseRecord: created });
        return;
      }

      const patchMatch = pathname.match(/^\/api\/cases\/([A-Za-z0-9-]+)$/);
      if (req.method === 'PATCH' && patchMatch) {
        const body = await readJsonBody(req);
        const updated = caseStore.updateCase(patchMatch[1], {
          status: typeof body.status === 'string' ? body.status : undefined,
          officerNotes: typeof body.officerNotes === 'string' ? body.officerNotes : undefined,
          updatedBy: typeof body.updatedBy === 'string' ? body.updatedBy : undefined,
        });
        if (!updated) {
          sendJson(res, 404, { error: 'Case not found' });
          return;
        }
        sendJson(res, 200, { caseRecord: updated });
        return;
      }

      if (req.method === 'GET') {
        serveStaticFile(pathname, res);
        return;
      }

      sendJson(res, 405, { error: 'Method not allowed' });
    } catch (err) {
      const code = err && err.statusCode ? err.statusCode : 500;
      sendJson(res, code, { error: err?.message || 'Internal server error' });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST ? process.env.HOST.trim() : '';
  const server = createAppServer();
  const onListen = () => {
    console.log(`Sahayak listening on http://localhost:${port} (and http://127.0.0.1:${port})`);
    console.log(getAiStatus().message);
  };
  if (host) {
    server.listen(port, host, onListen);
  } else {
    server.listen(port, onListen);
  }
}

module.exports = { createAppServer };
