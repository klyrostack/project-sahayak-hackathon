'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { CaseStore } = require('../src/caseStore');
const { OfficerStore } = require('../src/officerStore');
const { sanitizeAiExtraction, pcmToWavBase64 } = require('../src/optionalAi');
const { createAppServer } = require('../src/server');

async function withTempServer(fn) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sahayak-test-'));
  const caseStore = new CaseStore(path.join(tmpDir, 'cases.json'));
  const officerStore = new OfficerStore(path.join(tmpDir, 'officers.json'));
  const server = createAppServer({ caseStore, officerStore });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test('GET /, /api/health, /api/languages, /api/officers/meta boot cleanly without API keys', async () => {
  await withTempServer(async (baseUrl) => {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /Call Sahayak 1930 AI Agent/);
    assert.match(html, /Cybercrime Officer Portal/);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.languageCount, 23);

    const langsRes = await fetch(`${baseUrl}/api/languages`);
    assert.equal(langsRes.status, 200);
    const langsData = await langsRes.json();
    assert.equal(langsData.languages.length, 23);

    const metaRes = await fetch(`${baseUrl}/api/officers/meta`);
    assert.equal(metaRes.status, 200);
    const meta = await metaRes.json();
    assert.equal(meta.states.length, 36);
    assert.ok(meta.ranks.length >= 5);
    assert.ok(meta.departments.length >= 4);
  });
});

test('Officer Sign-Up, Sign-In, Citizen NCII Filing, and Officer Brief Update work end-to-end', async () => {
  await withTempServer(async (baseUrl) => {
    // 1. Register new Cybercrime Officer
    const signupRes = await fetch(`${baseUrl}/api/officers/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Vikramaditya Rao',
        badgeId: 'KA-CYB-7788',
        rank: 'Inspector / SHO Cyber Cell',
        state: 'Karnataka',
        department: 'State Cyber Crime Cell',
        station: 'CID Cyber Crime PS, Bengaluru',
        officialEmail: 'vikram.rao@cyber.gov.in',
        officialPhone: '9845099887',
        passcode: 'cyber2026',
      }),
    });
    assert.equal(signupRes.status, 201);
    const { officer } = await signupRes.json();
    assert.equal(officer.badgeId, 'KA-CYB-7788');
    assert.equal(officer.passcodeHash, undefined);

    // 2. Officer Login
    const loginRes = await fetch(`${baseUrl}/api/officers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'KA-CYB-7788', passcode: 'cyber2026' }),
    });
    assert.equal(loginRes.status, 200);

    // 3. Citizen files NCII photo circulation case
    const turnRes = await fetch(`${baseUrl}/api/intake/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: 'en-IN',
        utterance:
          'My name is Kavita Joshi. Someone posted my private photos without consent on Instagram from @abuser99 kal sham 7:30 baje, my callback number is 98111 00223.',
      }),
    });
    assert.equal(turnRes.status, 200);
    const turnData = await turnRes.json();
    assert.equal(turnData.state.stage, 'CONFIRMING');
    assert.equal(turnData.state.slots.victimPhone, '9811100223');

    const createRes = await fetch(`${baseUrl}/api/cases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: turnData.state }),
    });
    assert.equal(createRes.status, 201);
    const { caseRecord } = await createRes.json();
    assert.equal(caseRecord.brief.priority.tier, 'P0');

    // 4. Officer updates case with attribution
    const patchRes = await fetch(`${baseUrl}/api/cases/${caseRecord.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Takedown / Lien Requested',
        officerNotes: 'Escalated to Instagram grievance officer.',
        updatedBy: `${officer.rank} ${officer.fullName} (${officer.badgeId} · ${officer.state})`,
      }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.match(patched.caseRecord.updatedBy, /Vikramaditya Rao/);
  });
});

test('audio fallback & malformed JSON return clean responses without crashing', async () => {
  await withTempServer(async (baseUrl) => {
    const audioRes = await fetch(`${baseUrl}/api/intake/audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64: 'AAAA', callerLanguage: 'ks-IN' }),
    });
    assert.equal(audioRes.status, 200);
    const audioData = await audioRes.json();
    assert.equal(audioData.transcribed, false);

    const badRes = await fetch(`${baseUrl}/api/intake/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid',
    });
    assert.equal(badRes.status, 400);

    const voiceTurnRes = await fetch(`${baseUrl}/api/intake/voice-turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        utterance: 'Someone hacked my Instagram and posted photos without consent',
        language: 'en-IN',
      }),
    });
    assert.equal(voiceTurnRes.status, 200);
    const voiceData = await voiceTurnRes.json();
    assert.equal(voiceData.transcribed, true);
    assert.equal(voiceData.aiProvider, 'local');

    const ttsRes = await fetch(`${baseUrl}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello', language: 'en-IN' }),
    });
    assert.equal(ttsRes.status, 200);
    const ttsData = await ttsRes.json();
    assert.equal(ttsData.ttsAudio, null);
  });
});

test('anti-hallucination AI sanitizer rejects invalid numbers and PCM->WAV produces valid RIFF header', () => {
  const cleaned = sanitizeAiExtraction({
    victimName: 'Mir Mehran aur mera phone number hai',
    victimPhone: '12345', // invalid Indian mobile -> rejected
    suspectPhone: '+91 98111 22334',
    utrNumber: '123', // too short -> rejected
    amountLost: 45000,
  });
  assert.equal(cleaned.victimName, 'Mir Mehran');
  assert.equal(cleaned.victimPhone, undefined);
  assert.equal(cleaned.suspectPhone, '9811122334');
  assert.equal(cleaned.utrNumber, undefined);
  assert.equal(cleaned.amountLost, 45000);

  const wavBase64 = pcmToWavBase64(Buffer.from([0, 0, 1, 0]).toString('base64'));
  const wavBuf = Buffer.from(wavBase64, 'base64');
  assert.equal(wavBuf.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(wavBuf.subarray(8, 12).toString('ascii'), 'WAVE');
});
