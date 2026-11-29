/**
 * Sahayak — Golden-Hour & Emergency Takedown Case Store
 * Handles ALL cybercrime types (Financial Frauds, Non-Consensual Media / NCII,
 * Account Hacking, Cyberbullying, CSAM, Ransomware) with adaptive Officer Briefs.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  buildPortalFieldMapping,
  buildImmediateAdvisories,
  buildMissingChecklist,
  formatInr,
} = require('./intakeAgent');

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const CASES_FILE = path.join(DATA_DIR, 'cases.json');

function computePriorityTier(slots) {
  const mins = typeof slots.minutesAgo === 'number' ? slots.minutesAgo : 60;
  const amt = typeof slots.amountLost === 'number' ? slots.amountLost : 0;

  if (slots.damageFlags?.childSafetyRisk) {
    return {
      tier: 'P0',
      label: 'P0 · Emergency Child Safety (CSAM)',
      rankScore: 2500,
    };
  }
  if (slots.damageFlags?.nciiMediaRisk || slots.contentLiveStatus === 'Live / Actively Circulating') {
    return {
      tier: 'P0',
      label: 'P0 · Urgent Takedown (NCII / Media)',
      rankScore: 1800,
    };
  }
  if (mins <= 120) {
    return {
      tier: 'P0',
      label: 'P0 · Golden Hour (< 2 hrs)',
      rankScore: 1000 + Math.min(999, Math.round(amt / 1000)),
    };
  }
  if (mins <= 1440) {
    return {
      tier: 'P1',
      label: 'P1 · Urgent (< 24 hrs)',
      rankScore: 500 + Math.min(499, Math.round(amt / 2000)),
    };
  }
  return {
    tier: 'P2',
    label: 'P2 · Standard (> 24 hrs)',
    rankScore: Math.min(400, Math.round(amt / 5000)),
  };
}

function buildOfficerBrief(slots, transcriptHistory) {
  const portalFields = buildPortalFieldMapping(slots, transcriptHistory);
  const missingChecklist = buildMissingChecklist(slots);
  const priority = computePriorityTier(slots);
  const track = slots.crimeTrack || 'FINANCIAL';

  const executiveSummary = [];
  if (track === 'NON_FINANCIAL') {
    executiveSummary.push(
      `${slots.victimName || 'Citizen'} (${slots.victimPhone || 'callback pending'}) reported ${slots.fraudCategory || 'non-financial cybercrime'} on ${slots.platform || 'online platform'}.`
    );
    executiveSummary.push(
      `Harm reported: ${slots.harmSummary || 'Media / account abuse'} (${slots.contentLiveStatus || 'status needs confirmation'}) · Occurred ${slots.incidentTimeLabel || 'recently'}.`
    );
    executiveSummary.push(
      slots.suspectHandle || slots.suspectUrl || slots.suspectPhone
        ? `Suspect identifiers captured (${[slots.suspectHandle, slots.suspectUrl, slots.suspectPhone].filter(Boolean).join(', ')}) — ready for platform takedown & IT Act action.`
        : 'Suspect URL/handle pending screenshot collection on callback.'
    );
  } else {
    executiveSummary.push(
      `${slots.victimName || 'Citizen'} (${slots.victimPhone || 'callback pending'}) reported ${formatInr(slots.amountLost)} lost via ${portalFields.bankOrWallet}.`
    );
    executiveSummary.push(
      `Crime vector: ${slots.fraudCategory || 'Online Financial Fraud'} (${slots.incidentTimeLabel || 'recent'}).`
    );
    executiveSummary.push(
      slots.utrNumber
        ? `UTR ${slots.utrNumber} captured — ready for immediate CFCFRMS bank lien.`
        : 'UTR not yet captured — ask caller to read SMS / UPI history on callback.'
    );
  }

  const actionTokens = [];
  if (track !== 'NON_FINANCIAL') {
    actionTokens.push({ label: 'Victim Bank / App', value: portalFields.bankOrWallet });
    actionTokens.push({ label: 'Amount at Risk', value: portalFields.amountLost });
    actionTokens.push({ label: '12-Digit UTR', value: slots.utrNumber || 'PENDING' });
    actionTokens.push({ label: 'Suspect UPI ID', value: slots.suspectUpi || 'Not reported' });
  }
  if (track !== 'FINANCIAL') {
    actionTokens.push({ label: 'Platform / App', value: slots.platform || 'Not specified' });
    actionTokens.push({ label: 'Harm / Media Type', value: slots.harmSummary || 'Not specified' });
    actionTokens.push({ label: 'Content Status', value: slots.contentLiveStatus || 'Needs check' });
    actionTokens.push({ label: 'Suspect Handle / URL', value: slots.suspectHandle || slots.suspectUrl || 'Not reported' });
  }
  actionTokens.push({ label: 'Suspect Phone', value: slots.suspectPhone || 'Not reported' });

  return {
    priority,
    executiveSummary,
    actionTokens,
    missingChecklist,
    portalFields,
    advisories: buildImmediateAdvisories(slots),
  };
}

function createSeedCases() {
  const now = Date.now();

  const seedNciiSlots = {
    victimName: 'Priya Menon',
    victimPhone: '9845011223',
    crimeTrack: 'NON_FINANCIAL',
    fraudCategory: 'Non-Consensual Intimate Photos / Videos (NCII / Deepfake)',
    portalCategory: 'Report Cyber Crime Related to Women/Child',
    portalSubCategory: 'Publishing/Transmitting Obscene / Non-Consensual Intimate Content',
    amountLost: 0,
    noMoneyInvolved: true,
    bankName: null,
    paymentApp: null,
    paymentMode: null,
    utrNumber: null,
    platform: 'Instagram',
    harmSummary: 'Non-Consensual Intimate Photos / Videos',
    contentLiveStatus: 'Live / Actively Circulating',
    suspectPhone: null,
    suspectUpi: null,
    suspectHandle: '@fake_leak_99',
    suspectUrl: null,
    incidentTimeLabel: '25 minutes ago',
    minutesAgo: 25,
    incidentTimestamp: new Date(now - 25 * 60000).toISOString(),
    damageFlags: { nciiMediaRisk: true, accountCompromised: true },
  };
  const seedNciiTranscript = [
    {
      role: 'caller',
      text: 'Someone hacked my Instagram and is circulating my private photos without consent from @fake_leak_99.',
      timestamp: new Date(now - 20 * 60000).toISOString(),
    },
  ];

  const seed1Slots = {
    victimName: 'Meera Kulkarni',
    victimPhone: '9820411223',
    crimeTrack: 'FINANCIAL',
    fraudCategory: 'Digital Arrest / Fake Police Impersonation',
    portalCategory: 'Online Financial Fraud',
    portalSubCategory: 'Impersonation / Digital Arrest Scam',
    amountLost: 150000,
    bankName: 'HDFC Bank',
    paymentApp: 'Google Pay (GPay)',
    paymentMode: 'UPI',
    utrNumber: '431987112233',
    suspectPhone: '9910445566',
    suspectUpi: 'cbi.verify@okhdfcbank',
    incidentTimeLabel: '35 minutes ago',
    minutesAgo: 35,
    incidentTimestamp: new Date(now - 35 * 60000).toISOString(),
    damageFlags: { digitalArrestThreat: true },
  };
  const seed1Transcript = [
    {
      role: 'caller',
      text: 'Fake Mumbai Cyber Crime officer kept me on video call and forced a 1,50,000 transfer via Google Pay from HDFC Bank.',
      timestamp: new Date(now - 30 * 60000).toISOString(),
    },
  ];

  return [
    {
      id: 'SHY-2026-1001',
      createdAt: new Date(now - 20 * 60000).toISOString(),
      status: 'New Intake',
      officerNotes: '',
      slots: seedNciiSlots,
      transcriptHistory: seedNciiTranscript,
      brief: buildOfficerBrief(seedNciiSlots, seedNciiTranscript),
    },
    {
      id: 'SHY-2026-1002',
      createdAt: new Date(now - 30 * 60000).toISOString(),
      status: 'Bank Lien Requested',
      officerNotes: 'Lien request submitted on HDFC/GPay UTR.',
      slots: seed1Slots,
      transcriptHistory: seed1Transcript,
      brief: buildOfficerBrief(seed1Slots, seed1Transcript),
    },
  ];
}

class CaseStore {
  constructor(filePath = CASES_FILE) {
    this.filePath = filePath;
    this.cases = [];
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.cases = parsed;
          return;
        }
      }
    } catch {
      // fall back to seed cases
    }
    this.cases = createSeedCases();
    this.persist();
  }

  persist() {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.cases, null, 2), 'utf8');
    } catch {
      // keep in memory if read-only
    }
  }

  listCases() {
    return [...this.cases].sort((a, b) => {
      const scoreDiff = (b.brief?.priority?.rankScore || 0) - (a.brief?.priority?.rankScore || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  getCase(id) {
    return this.cases.find((c) => c.id === id) || null;
  }

  createCase({ slots, transcriptHistory }) {
    const num = 1001 + this.cases.length;
    const id = `SHY-2026-${num}`;
    const newCase = {
      id,
      createdAt: new Date().toISOString(),
      status: 'New Intake',
      officerNotes: '',
      slots: structuredClone(slots),
      transcriptHistory: structuredClone(transcriptHistory || []),
      brief: buildOfficerBrief(slots, transcriptHistory || []),
    };
    this.cases.unshift(newCase);
    this.persist();
    return newCase;
  }

  updateCase(id, { status, officerNotes, updatedBy }) {
    const found = this.getCase(id);
    if (!found) return null;
    const allowedStatuses = new Set(['New Intake', 'Takedown / Lien Requested', 'Bank Lien Requested', 'Callback Completed', 'Portal Filed']);
    if (status && allowedStatuses.has(status)) {
      found.status = status;
    }
    if (typeof officerNotes === 'string') {
      found.officerNotes = officerNotes.slice(0, 500);
    }
    if (typeof updatedBy === 'string' && updatedBy.trim()) {
      found.updatedBy = updatedBy.trim().slice(0, 120);
    }
    found.updatedAt = new Date().toISOString();
    this.persist();
    return found;
  }
}

module.exports = {
  CaseStore,
  computePriorityTier,
  buildOfficerBrief,
};
