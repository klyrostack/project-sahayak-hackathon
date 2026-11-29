'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { INDIAN_LANGUAGES, PROMPTS_BY_LANG, getPromptPack } = require('../src/languages');
const { createEmptyIntakeState, processIntakeTurn } = require('../src/intakeAgent');

test('includes English plus dedicated prompt packs for all 22 scheduled Indian languages', () => {
  assert.equal(INDIAN_LANGUAGES.length, 23);
  for (const lang of INDIAN_LANGUAGES) {
    assert.ok(PROMPTS_BY_LANG[lang.code], `Missing dedicated prompt pack for ${lang.code}`);
    assert.ok(getPromptPack(lang.code).greeting.length > 20);
  }
});

test('never loops repeatedly when caller speaks spaced phone number or Hinglish time', () => {
  let state = createEmptyIntakeState('en-IN');

  const t1 = processIntakeTurn(state, 'Fake bank KYC call debited 45000 from HDFC via PhonePe');
  state = t1.state;
  assert.equal(t1.awaitingField, 'incidentTimeLabel');

  const t2 = processIntakeTurn(state, 'kal sham 7:30 baje');
  state = t2.state;
  assert.notEqual(t2.awaitingField, 'incidentTimeLabel');
  assert.equal(t2.awaitingField, 'utrNumber');

  const t3 = processIntakeTurn(state, 'skip');
  state = t3.state;
  const t4 = processIntakeTurn(state, 'skip');
  state = t4.state;
  assert.equal(t4.awaitingField, 'victimIdentity');

  const t5 = processIntakeTurn(state, 'Rahul Verma');
  state = t5.state;
  assert.equal(t5.awaitingField, 'victimPhone');

  const t6 = processIntakeTurn(state, '9 8 1 1 1 2 2 3 3 4');
  assert.equal(t6.state.slots.victimPhone, '9811122334');
  assert.equal(t6.state.stage, 'CONFIRMING');
});

test('non-financial NCII photo circulation flow skips UTR/bank and reaches confirmation cleanly', () => {
  let state = createEmptyIntakeState('en-IN');

  const t1 = processIntakeTurn(
    state,
    'Someone is circulating my private photos without consent on Instagram from @leak_acc 20 minutes ago'
  );
  state = t1.state;
  assert.equal(state.slots.crimeTrack, 'NON_FINANCIAL');
  assert.equal(t1.awaitingField, 'victimIdentity');
  assert.ok(t1.advisories.some((a) => /StopNCII/i.test(a)));

  const t2 = processIntakeTurn(state, 'Neha Verma 9811223344');
  assert.equal(t2.state.stage, 'CONFIRMING');
  assert.equal(t2.readyToSubmit, true);

  const t3 = processIntakeTurn(t2.state, 'confirm');
  assert.equal(t3.confirmedNow, true);
});

test('responds in Hindi when caller selects hi-IN language', () => {
  const state = createEmptyIntakeState('hi-IN');
  const t1 = processIntakeTurn(
    state,
    'मेरा नाम राज है, किसी ने मेरा Instagram हैक कर लिया है और बिना अनुमति फोटो वायरल कर रहा है',
    'hi-IN'
  );
  assert.equal(t1.language, 'hi-IN');
  assert.match(t1.replyText, /कब हुई|नाम|मोबाइल|संदिग्ध/);
});

test('financial multi-turn flow asks only missing fields and supports skipping UTR', () => {
  let state = createEmptyIntakeState('en-IN');

  const turn1 = processIntakeTurn(
    state,
    'Someone took 45,000 rupees from my HDFC account via PhonePe 30 minutes ago after a fake bank KYC call'
  );
  state = turn1.state;
  assert.equal(turn1.awaitingField, 'utrNumber');

  const turn2 = processIntakeTurn(state, 'skip');
  state = turn2.state;
  assert.equal(turn2.awaitingField, 'suspectContact');

  const turn3 = processIntakeTurn(state, 'fraud@ybl');
  state = turn3.state;
  assert.equal(turn3.awaitingField, 'victimIdentity');

  const turn4 = processIntakeTurn(state, 'Asha Sharma 9822011223');
  assert.equal(turn4.state.stage, 'CONFIRMING');
});

test('switches language mid-call on spoken request ("can you talk in Hindi" / "speak in Punjabi") without polluting crime category', () => {
  let state = createEmptyIntakeState('en-IN');

  const t1 = processIntakeTurn(state, 'can you talk in Hindi', 'en-IN');
  state = t1.state;
  assert.equal(t1.language, 'hi-IN');
  assert.equal(t1.languageSwitched, true);
  assert.equal(state.slots.fraudCategory, null);
  assert.match(t1.replyText, /किस तरह का साइबर अपराध/);

  const t2 = processIntakeTurn(state, 'speak in Punjabi', 'hi-IN');
  state = t2.state;
  assert.equal(t2.language, 'pa-IN');
  assert.equal(t2.languageSwitched, true);
  assert.match(t2.replyText, /ਕਿਸ ਤਰ੍ਹਾਂ ਦਾ/);

  // And test clean name extraction when caller says "Mir Mehran aur mera phone number hai 8825 097324"
  state.slots.fraudCategory = 'Non-Consensual Intimate Photos / Videos (NCII / Deepfake)';
  state.slots.crimeTrack = 'NON_FINANCIAL';
  state.slots.platform = 'Instagram';
  state.slots.harmSummary = 'Non-Consensual Intimate Photos / Videos';
  state.slots.incidentTimeLabel = 'Evening · 7:30';
  state.slots.suspectHandle = '@fake123';
  state.slots.awaitingField = 'victimIdentity';

  const t3 = processIntakeTurn(state, 'Mir Mehran aur mera phone number hai 8825 097324', 'hi-IN');
  assert.equal(t3.state.slots.victimName, 'Mir Mehran');
  assert.equal(t3.state.slots.victimPhone, '8825097324');
  assert.equal(t3.state.stage, 'CONFIRMING');
});

test('auto-detects Romanized Hindi, Romanized Punjabi, and Kashmiri without manual dropdown selection', () => {
  const hiTurn = processIntakeTurn(
    createEmptyIntakeState('en-IN'),
    'kal sham 7:30 baje mere 45000 rupaye PhonePe se kat gaye aur mera naam Amit hai',
    'en-IN'
  );
  assert.equal(hiTurn.language, 'hi-IN');
  assert.equal(hiTurn.languageSwitched, true);
  assert.match(hiTurn.replyText, /बैंक|UTR|संदिग्ध/);

  const paTurn = processIntakeTurn(
    createEmptyIntakeState('en-IN'),
    'sat sri akal paaji mainu Instagram te blackmail kar rahe hain',
    'en-IN'
  );
  assert.equal(paTurn.language, 'pa-IN');
  assert.equal(paTurn.languageSwitched, true);
  assert.match(paTurn.replyText, /ਫੋਟੋ|ਬਲੈਕਮੇਲ|ਘਟਨਾ|ਸ਼ੱਕੀ/);

  const ksTurn = processIntakeTurn(
    createEmptyIntakeState('en-IN'),
    'مےٚ سۭتؠ گوٚو پونٛسَن ہُنٛد دھوکہ',
    'en-IN'
  );
  assert.equal(ksTurn.language, 'ks-IN');
  assert.equal(ksTurn.languageSwitched, true);
});
