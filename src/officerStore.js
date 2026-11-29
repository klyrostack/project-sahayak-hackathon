/**
 * Sahayak — Cybercrime Officer Registration & Authentication Store
 * Stores full officer credentials (Name, Rank, Badge/Service ID, State/UT,
 * Department/Unit, Station/City, Official Email/Phone) in data/officers.json.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const OFFICERS_FILE = path.join(DATA_DIR, 'officers.json');

const INDIAN_STATES_UTS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi (NCT)',
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

const OFFICER_RANKS = [
  'Constable / Cyber Assistant',
  'Head Constable',
  'Assistant Sub-Inspector (ASI)',
  'Sub-Inspector (SI)',
  'Inspector / SHO Cyber Cell',
  'Deputy Superintendent of Police (DSP / ACP)',
  'Superintendent of Police (SP / DCP)',
  'State Cyber Nodal Officer',
];

const OFFICER_DEPARTMENTS = [
  'State Cyber Crime Cell',
  '1930 National Cyber Helpline Desk',
  'I4C / CFCFRMS Bank Freeze Unit',
  'District Cyber Crime Police Station',
  'Women & Child Cyber Safety Wing',
  'Economic Offences Wing (EOW)',
];

function hashPasscode(passcode, salt = crypto.randomBytes(8).toString('hex')) {
  const hash = crypto.scryptSync(String(passcode), salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPasscode(passcode, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expected] = stored.split(':');
  const actual = crypto.scryptSync(String(passcode), salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

function sanitizeOfficer(officer) {
  const { passcodeHash, ...safe } = officer;
  return safe;
}

class OfficerStore {
  constructor(filePath = OFFICERS_FILE) {
    this.filePath = filePath;
    this.officers = [];
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.officers = parsed;
          return;
        }
      }
    } catch {
      // fall back to default demo officer
    }
    this.officers = [
      {
        id: 'OFF-1001',
        fullName: 'Ananya Deshmukh',
        rank: 'Inspector / SHO Cyber Cell',
        badgeId: 'MH-CYB-1042',
        state: 'Maharashtra',
        department: 'State Cyber Crime Cell',
        station: 'BKC Cyber Police Station, Mumbai',
        officialEmail: 'officer@cyber.gov.in',
        officialPhone: '9820019300',
        passcodeHash: hashPasscode('1930'),
        createdAt: new Date().toISOString(),
      },
    ];
    this.persist();
  }

  persist() {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.officers, null, 2), 'utf8');
    } catch {
      // ignore read-only fs
    }
  }

  signup(payload) {
    const fullName = String(payload.fullName || '').trim();
    const rank = String(payload.rank || '').trim();
    const badgeId = String(payload.badgeId || '').trim().toUpperCase();
    const state = String(payload.state || '').trim();
    const department = String(payload.department || '').trim();
    const station = String(payload.station || '').trim();
    const officialEmail = String(payload.officialEmail || '').trim().toLowerCase();
    const officialPhone = String(payload.officialPhone || '').replace(/\D/g, '');
    const passcode = String(payload.passcode || '').trim();

    if (!fullName || !rank || !badgeId || !state || !department || !station || !officialEmail || passcode.length < 4) {
      return { ok: false, error: 'All officer credential fields and a passcode (min 4 characters) are required.' };
    }

    const exists = this.officers.find(
      (o) => o.badgeId.toLowerCase() === badgeId.toLowerCase() || o.officialEmail.toLowerCase() === officialEmail
    );
    if (exists) {
      return { ok: false, error: 'An officer with this Badge ID or Official Email is already registered. Please sign in.' };
    }

    const record = {
      id: `OFF-${1001 + this.officers.length}`,
      fullName,
      rank,
      badgeId,
      state,
      department,
      station,
      officialEmail,
      officialPhone,
      passcodeHash: hashPasscode(passcode),
      createdAt: new Date().toISOString(),
    };

    this.officers.push(record);
    this.persist();
    return { ok: true, officer: sanitizeOfficer(record) };
  }

  login({ identifier, passcode }) {
    const idClean = String(identifier || '').trim().toLowerCase();
    const passClean = String(passcode || '').trim();
    if (!idClean || !passClean) {
      return { ok: false, error: 'Enter your Badge ID or Official Email and Passcode.' };
    }

    const found = this.officers.find(
      (o) => o.badgeId.toLowerCase() === idClean || o.officialEmail.toLowerCase() === idClean
    );
    if (!found || !verifyPasscode(passClean, found.passcodeHash)) {
      return { ok: false, error: 'Invalid Badge ID / Email or Passcode.' };
    }

    return { ok: true, officer: sanitizeOfficer(found) };
  }
}

module.exports = {
  OfficerStore,
  INDIAN_STATES_UTS,
  OFFICER_RANKS,
  OFFICER_DEPARTMENTS,
};
