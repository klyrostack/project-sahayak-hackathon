'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  extractAmount,
  extractUtrNumber,
  extractPhoneNumbers,
  extractUpiId,
  extractBankAndApp,
  extractPlatform,
  extractIncidentTiming,
  extractVictimName,
  extractSuspectHandle,
  extractSlotsFromUtterance,
} = require('../src/slotExtractor');

test('extracts Indian currency amounts accurately including bare spoken digits', () => {
  assert.equal(extractAmount('Lost ₹45,000 via PhonePe'), 45000);
  assert.equal(extractAmount('Transferred 1.2 lakh from SBI'), 120000);
  assert.equal(extractAmount('Scammed of 28k rupees'), 28000);
  assert.equal(extractAmount('Debited Rs. 15500 today'), 15500);
  assert.equal(extractAmount('45000', 'amountLost'), 45000);
});

test('extracts spoken phone numbers with spaces, hyphens, +91, and spoken digit words', () => {
  assert.deepEqual(extractPhoneNumbers('9 8 1 1 1 2 2 3 3 4'), ['9811122334']);
  assert.deepEqual(extractPhoneNumbers('My number is 98111 22334'), ['9811122334']);
  assert.deepEqual(extractPhoneNumbers('Call me on +91 98111-22334'), ['9811122334']);
  assert.deepEqual(
    extractPhoneNumbers('nine eight one one one double two three three four'),
    ['9811122334']
  );
  assert.deepEqual(extractPhoneNumbers('UTR is 4321 9876 5432'), []);
  assert.equal(extractUtrNumber('UTR is 4321 9876 5432'), '432198765432');
});

test('extracts Indian Hinglish and Hindi date/time expressions like kal sham 7:30 baje', () => {
  const t1 = extractIncidentTiming('kal sham 7:30 baje');
  assert.ok(t1);
  assert.match(t1.label, /Yesterday/i);
  assert.match(t1.label, /Evening/i);
  assert.match(t1.label, /7:30/);

  const t2 = extractIncidentTiming('aaj subah 10 baje');
  assert.ok(t2);
  assert.match(t2.label, /Today/i);
  assert.match(t2.label, /Morning/i);
  assert.match(t2.label, /10/);

  assert.equal(extractVictimName('मेरा नाम अमित कुमार है'), 'अमित कुमार');
});

test('extracts 12-digit UTR numbers without confusing with 10-digit phone numbers', () => {
  assert.equal(extractUtrNumber('My UTR is 432198765432 and phone 9876501234'), '432198765432');
  assert.equal(extractUtrNumber('Ref: tx1234567890'), 'TX1234567890');
  assert.equal(extractUtrNumber('No number here except 9876543210'), null);
});

test('extracts UPI IDs, Indian phones, banks, apps, platforms, and relative timestamps', () => {
  assert.equal(extractUpiId('Sent to fraudster99@okaxis via UPI'), 'fraudster99@okaxis');
  assert.equal(extractUpiId('Email me at user@gmail.com'), null);
  assert.deepEqual(extractPhoneNumbers('Called from +91 9876501234, my number is 9811122334'), ['9876501234', '9811122334']);

  const { bankName, paymentApp } = extractBankAndApp('Paid from HDFC Bank via Google Pay');
  assert.equal(bankName, 'HDFC Bank');
  assert.equal(paymentApp, 'Google Pay (GPay)');
  assert.equal(extractPlatform('Someone posted on Instagram and WhatsApp'), 'Instagram');

  const timing = extractIncidentTiming('Happened 25 minutes ago');
  assert.equal(timing.minutesAgo, 25);
});

test('extracts non-consensual photo/video circulation (NCII) without requiring money fields', () => {
  const { updated } = extractSlotsFromUtterance(
    'My name is Priya Menon. Someone hacked my Instagram and is circulating my private photos without consent from @fake_leak_99 30 minutes ago, callback 9845011223.'
  );
  assert.equal(updated.victimName, 'Priya Menon');
  assert.equal(updated.crimeTrack, 'NON_FINANCIAL');
  assert.equal(updated.platform, 'Instagram');
  assert.equal(updated.suspectHandle, '@fake_leak_99');
  assert.equal(updated.victimPhone, '9845011223');
  assert.equal(updated.damageFlags.nciiMediaRisk, true);
  assert.equal(updated.damageFlags.accountCompromised, true);
});

test('detects hybrid sextortion / blackmail + financial demand', () => {
  const { updated } = extractSlotsFromUtterance(
    'Someone is blackmailing me on Telegram threatening to leak a morphed video unless I pay 50,000 rupees'
  );
  assert.equal(updated.crimeTrack, 'HYBRID');
  assert.equal(updated.platform, 'Telegram');
  assert.equal(updated.amountLost, 50000);
  assert.equal(updated.damageFlags.nciiMediaRisk, true);
});

test('cleans spoken @ handles and separates name from spoken phone phrases', () => {
  assert.equal(extractSuspectHandle('username uska Hai fake at the rate 123'), '@fake123');
  assert.equal(extractSuspectHandle('his handle is scam_acc99'), '@scam_acc99');
  assert.equal(extractVictimName('I am Mir Mehran aur mera phone number hai 8825 097324'), 'Mir Mehran');
});
