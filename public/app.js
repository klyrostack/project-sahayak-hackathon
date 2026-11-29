/**
 * Sahayak Frontend Application
 * - Citizen Dashboard: zero sign-up emergency intake across all 22 Indian languages & all cybercrime types
 * - Officer Dashboard: proper Cybercrime Officer Sign-Up / Sign-In + Golden-Hour & Takedown Console
 * - Captures interim STT reliably on Stop so spoken phone numbers / dates are never dropped
 */

'use strict';

(function initSahayak() {
  const OFFICER_SESSION_KEY = 'sahayak_officer_session_v1';

  const state = {
    voiceEnabled: true,
    neuralAiConfigured: false,
    selectedLanguage: 'en-IN',
    languages: [],
    intakeState: null,
    activeRecognition: null,
    activeRecorder: null,
    activeTtsAudio: null,
    isRecordingAudio: false,
    manualStopRequested: false,
    accumulatedSpeech: '',
    waveformRaf: null,
    audioCtx: null,
    callTimerId: null,
    callSeconds: 0,
    cases: [],
    selectedCaseId: null,
    officerFilter: 'ALL',
    submittedCase: null,
    citizenHistory: loadJsonStorage('sahayak_citizen_reports_v2', []),
    officerUser: loadJsonStorage(OFFICER_SESSION_KEY, null),
  };

  const $ = (id) => document.getElementById(id);

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJsonStorage(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  }

  async function apiGet(path) {
    const res = await fetch(path);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function apiPost(path, payload) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function apiPatch(path, payload) {
    const res = await fetch(path, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function getSelectedLangMeta() {
    return state.languages.find((l) => l.code === state.selectedLanguage) || {
      code: 'en-IN',
      name: 'English (India)',
      nativeName: 'English',
      speechFallback: 'en-IN',
    };
  }

  function pickBestVoiceForLang(voices, langCode) {
    if (!voices || !voices.length) return { voice: null, exactMatch: false };
    const meta = getSelectedLangMeta();
    const prefix = langCode.split('-')[0].toLowerCase();
    const langName = (meta.name || '').split('(')[0].trim().toLowerCase();
    const fallbackPrefix = (meta.speechFallback || 'en-IN').split('-')[0].toLowerCase();

    const exact = voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase());
    if (exact) return { voice: exact, exactMatch: true };

    const sameFamily = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith(`${prefix}-`) ||
        v.lang.toLowerCase() === prefix ||
        (langName && v.name.toLowerCase().includes(langName))
    );
    if (sameFamily) return { voice: sameFamily, exactMatch: true };

    const fallbackExact = voices.find((v) => v.lang.toLowerCase() === (meta.speechFallback || '').toLowerCase());
    if (fallbackExact) return { voice: fallbackExact, exactMatch: true };

    const fallbackFamily = voices.find((v) => v.lang.toLowerCase().startsWith(`${fallbackPrefix}-`));
    if (fallbackFamily) return { voice: fallbackFamily, exactMatch: true };

    return { voice: null, exactMatch: false };
  }

  function speakResponse(text, englishHint = '', langCode = state.selectedLanguage) {
    const noticeEl = $('ttsVoiceNotice');
    if (noticeEl) noticeEl.classList.add('hidden');
    if (!text || !state.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const { voice, exactMatch } = pickBestVoiceForLang(voices, langCode);
      const meta = getSelectedLangMeta();

      const utterance = new SpeechSynthesisUtterance(text);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = meta.speechFallback || langCode;
        if (voices.length > 0 && langCode !== 'en-IN' && noticeEl) {
          noticeEl.textContent = `Local OS voice pack for ${meta.name} was not listed by browser; attempting native synthesis (${utterance.lang}).`;
          noticeEl.classList.remove('hidden');
        }
      }

      utterance.onerror = () => {
        if (englishHint && langCode !== 'en-IN') {
          try {
            const fallbackUtterance = new SpeechSynthesisUtterance(englishHint);
            fallbackUtterance.lang = 'en-IN';
            window.speechSynthesis.speak(fallbackUtterance);
          } catch {}
        }
      };

      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore TTS errors cleanly
    }
  }

  function playVoiceOutput(text, englishHint = '', langCode = state.selectedLanguage, ttsAudio = null) {
    if (!text || !state.voiceEnabled) return;
    stopVoice();

    if (ttsAudio && ttsAudio.audioBase64) {
      try {
        const audio = new Audio(`data:${ttsAudio.mimeType || 'audio/mpeg'};base64,${ttsAudio.audioBase64}`);
        state.activeTtsAudio = audio;
        audio.onended = () => {
          state.activeTtsAudio = null;
        };
        audio.onerror = () => {
          state.activeTtsAudio = null;
          speakResponse(text, englishHint, langCode);
        };
        audio.play().catch(() => {
          speakResponse(text, englishHint, langCode);
        });
        return;
      } catch {
        // fallback to browser synthesis
      }
    }

    speakResponse(text, englishHint, langCode);
  }

  function stopVoice() {
    if (state.activeTtsAudio) {
      try {
        state.activeTtsAudio.pause();
        state.activeTtsAudio = null;
      } catch {}
    }
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  function playCallTone(kind) {
    if (!state.voiceEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = state.audioCtx || new AudioCtx();
      state.audioCtx = ctx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const beep = (freq, start, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + dur + 0.02);
      };

      if (kind === 'start') {
        beep(523.25, 0, 0.12);
        beep(659.25, 0.14, 0.16);
      } else if (kind === 'filed') {
        beep(587.33, 0, 0.12);
        beep(783.99, 0.14, 0.22);
      }
    } catch {
      // ignore
    }
  }

  function switchDashboard(viewId) {
    document.querySelectorAll('.dashboard-view').forEach((v) => v.classList.remove('active'));
    $(viewId).classList.add('active');
    document.querySelectorAll('.role-tab').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-view') === viewId);
    });
    if (viewId === 'officerView') {
      stopVoice();
      renderOfficerGateOrConsole();
    }
  }

  function setCitizenSubstate(substate) {
    $('citizenStartSection').classList.toggle('hidden', substate !== 'start');
    $('citizenCallSection').classList.toggle('hidden', substate !== 'call');
    $('citizenSubmittedSection').classList.toggle('hidden', substate !== 'submitted');
  }

  function startCallTimer() {
    stopCallTimer();
    state.callSeconds = 0;
    const render = () => {
      const m = String(Math.floor(state.callSeconds / 60)).padStart(2, '0');
      const s = String(state.callSeconds % 60).padStart(2, '0');
      $('callTimerText').textContent = `${m}:${s}`;
    };
    render();
    state.callTimerId = setInterval(() => {
      state.callSeconds += 1;
      render();
    }, 1000);
  }

  function stopCallTimer() {
    if (state.callTimerId) {
      clearInterval(state.callTimerId);
      state.callTimerId = null;
    }
  }

  function displayPromptBox(mainText, englishHint = '') {
    $('agentPromptText').textContent = mainText;
    const hintEl = $('agentEnglishHint');
    if (englishHint && state.selectedLanguage !== 'en-IN') {
      hintEl.textContent = `English reference: ${englishHint}`;
      hintEl.classList.remove('hidden');
    } else {
      hintEl.classList.add('hidden');
    }
  }

  async function startNewCall(initialUtterance = '') {
    state.intakeState = null;
    state.selectedLanguage = 'en-IN';
    $('conversationLog').innerHTML = '';
    $('recordedClipWrap').classList.add('hidden');
    $('voiceFeedbackBar').classList.add('hidden');
    $('speechLocaleSelect').value = 'auto';
    $('detectedLangBadge').textContent = 'Auto-Detect: All 22 Languages';
    $('agentLangBadge').textContent = 'Sahayak AI · Auto-Detect Mode';
    setCitizenSubstate('call');
    playCallTone('start');
    startCallTimer();

    if (initialUtterance) {
      submitCallerTurn(initialUtterance);
      return;
    }

    try {
      const res = await apiGet('/api/greeting?lang=en-IN');
      const greeting =
        'Hello, you have reached Sahayak. Speak freely in any Indian language—Hindi, Punjabi, Bengali, Tamil, Kashmiri, Marathi, Urdu, or English—and I will detect your language and file your report.';
      displayPromptBox(greeting, '');
      renderLiveDossier({}, []);
      appendLogMessage('agent', greeting);
      speakResponse(greeting, '', 'en-IN');
    } catch {
      const fallbackGreeting =
        'Hello, you have reached Sahayak. Speak freely in any Indian language and I will detect your language automatically.';
      displayPromptBox(fallbackGreeting, '');
      renderLiveDossier({}, []);
      appendLogMessage('agent', fallbackGreeting);
      speakResponse(fallbackGreeting, '', 'en-IN');
    }
  }

  function appendLogMessage(role, text) {
    const log = $('conversationLog');
    const div = document.createElement('div');
    div.className = `log-msg ${role === 'caller' ? 'log-caller' : 'log-agent'}`;
    div.innerHTML = `<span class="log-role">${role === 'caller' ? 'You' : 'Sahayak AI'}</span><span class="log-body"></span>`;
    div.querySelector('.log-body').textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function renderLiveDossier(portalFields = {}, advisories = []) {
    const track = portalFields.crimeTrack || 'FINANCIAL';
    $('trackIndicatorText').textContent =
      track === 'NON_FINANCIAL'
        ? 'Non-Financial / Media / Cyber Safety Track'
        : track === 'HYBRID'
          ? 'Hybrid Track (Media/Account + Financial)'
          : 'Financial Fraud Track';

    const rows = [['Crime Category', portalFields.incidentSubCategory]];

    if (track !== 'FINANCIAL') {
      rows.push(['Platform / App', portalFields.platformOrChannel]);
      rows.push(['Harm / Media Type', portalFields.harmOrContentType]);
      rows.push(['Content Status', portalFields.contentLiveStatus]);
    }
    if (track !== 'NON_FINANCIAL') {
      rows.push(['Amount Lost / Demanded', portalFields.amountLost]);
      rows.push(['Bank / Payment App', portalFields.bankOrWallet]);
      rows.push(['12-Digit UTR', portalFields.utrNumber]);
    }

    rows.push(['Incident Time', portalFields.incidentDateTime]);
    rows.push(['Suspect Phone / Handle / URL', portalFields.suspectDetails]);
    rows.push(['Your Name', portalFields.victimName]);
    rows.push(['Callback Mobile', portalFields.victimPhone]);

    const list = $('liveDossierFields');
    list.innerHTML = '';
    rows.forEach(([label, value]) => {
      const isPending =
        !value ||
        value === 'Pending' ||
        value === 'Not specified' ||
        value === 'Not captured yet' ||
        value === 'Not applicable / Direct call' ||
        value === 'Needs confirmation';
      const row = document.createElement('div');
      row.className = `dossier-row ${isPending ? '' : 'filled'}`;
      row.innerHTML = '<dt></dt><dd></dd>';
      row.querySelector('dt').textContent = label;
      row.querySelector('dd').textContent = value || 'Waiting...';
      list.appendChild(row);
    });

    if (advisories && advisories.length > 0 && state.intakeState?.slots?.fraudCategory) {
      $('advisoryAlertBox').classList.remove('hidden');
      const ul = $('advisoryList');
      ul.innerHTML = '';
      advisories.forEach((tip) => {
        const li = document.createElement('li');
        li.textContent = tip;
        ul.appendChild(li);
      });
    } else {
      $('advisoryAlertBox').classList.add('hidden');
    }
  }

  function applyTurnResult(result) {
    state.intakeState = result.state;

    if (result.language && result.language !== state.selectedLanguage) {
      syncLanguageSelection(result.language);
    }

    displayPromptBox(result.replyText, result.englishHint);
    appendLogMessage('agent', result.replyText);

    const stageLabelMap = {
      COLLECTING: 'Collecting Details',
      CONFIRMING: 'Ready to Confirm',
      READY_TO_FILE: 'Filing Report',
    };
    $('intakeStageBadge').textContent = stageLabelMap[result.state.stage] || 'Collecting';
    $('skipFieldBtn').classList.toggle(
      'hidden',
      !(result.awaitingField === 'utrNumber' || result.awaitingField === 'suspectContact')
    );

    renderLiveDossier(result.portalFields, result.advisories);

    const slots = result.state.slots || {};
    const canSubmit = Boolean(
      slots.fraudCategory || slots.amountLost !== null || slots.platform || slots.harmSummary || slots.bankName || slots.paymentApp
    );
    $('fileComplaintBtn').disabled = !canSubmit;

    if (result.confirmedNow) {
      finalizeAndFileComplaint();
      return;
    }

    playVoiceOutput(result.replyText, result.englishHint, state.selectedLanguage, result.ttsAudio || null);
  }

  async function submitCallerTurn(utterance) {
    const clean = String(utterance || '').trim();
    if (!clean) return;
    appendLogMessage('caller', clean);

    try {
      const result = await apiPost('/api/intake/turn', {
        state: state.intakeState,
        utterance: clean,
        language: state.selectedLanguage,
      });
      applyTurnResult(result);
    } catch {
      const errMsg = 'Unable to reach the local Sahayak server. Please try again.';
      displayPromptBox(errMsg, '');
      speakResponse(errMsg, '', 'en-IN');
    }
  }

  async function finalizeAndFileComplaint() {
    if (!state.intakeState) return;
    stopCallTimer();
    try {
      const res = await apiPost('/api/cases', { state: state.intakeState });
      const record = res.caseRecord;
      state.submittedCase = record;

      const labelMetric =
        record.slots?.amountLost > 0
          ? record.brief.portalFields.amountLost
          : (record.slots?.platform || 'Non-Financial');

      state.citizenHistory.unshift({
        id: record.id,
        createdAt: record.createdAt,
        headline: `${labelMetric} · ${record.slots.fraudCategory || 'Cybercrime'}`,
        record,
      });
      saveJsonStorage('sahayak_citizen_reports_v2', state.citizenHistory.slice(0, 6));
      renderCitizenHistory();

      playCallTone('filed');
      speakResponse(`Report ${record.id} has been filed and sent to the Officer Console.`, '', 'en-IN');
      renderSubmittedDossier(record);
      setCitizenSubstate('submitted');
      refreshCaseBadgeCount();
    } catch {
      speakResponse('Failed to submit the complaint. Please try clicking Submit again.', '', 'en-IN');
    }
  }

  function renderSubmittedDossier(record) {
    $('submittedCaseTitle').textContent = `Case Reference: ${record.id}`;
    const fields = record.brief.portalFields;

    const mapped = [
      ['Incident Category', fields.incidentCategory],
      ['Incident Sub-Category', fields.incidentSubCategory],
      ['Incident Date & Time', fields.incidentDateTime],
      ['Victim Name', fields.victimName],
      ['Callback Number', fields.victimPhone],
    ];

    if (fields.crimeTrack !== 'FINANCIAL') {
      mapped.push(['Platform / App', fields.platformOrChannel]);
      mapped.push(['Harm / Content Type', fields.harmOrContentType]);
      mapped.push(['Content Live Status', fields.contentLiveStatus]);
    }
    if (fields.crimeTrack !== 'NON_FINANCIAL') {
      mapped.push(['Bank / Payment App', fields.bankOrWallet]);
      mapped.push(['Payment Mode', fields.paymentMode]);
      mapped.push(['Amount Lost', fields.amountLost]);
      mapped.push(['12-Digit UTR / Transaction ID', fields.utrNumber]);
    }

    mapped.push(['Suspect Phone / Handle / UPI / URL', fields.suspectDetails]);
    mapped.push(['Formal Complaint Description', fields.formalNarrative]);

    const list = $('portalFieldsList');
    list.innerHTML = '';
    mapped.forEach(([label, val]) => {
      const row = document.createElement('div');
      row.className = 'portal-row';
      row.innerHTML = `
        <div class="portal-row-top">
          <span></span>
          <button type="button" class="btn-link no-print">Copy</button>
        </div>
        <p></p>
      `;
      row.querySelector('span').textContent = label;
      row.querySelector('p').textContent = val;
      const copyBtn = row.querySelector('button');
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(val);
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
        } catch {
          // ignore
        }
      });
      list.appendChild(row);
    });

    const advList = $('submittedAdvisoriesList');
    advList.innerHTML = '';
    (record.brief.advisories || []).forEach((tip) => {
      const li = document.createElement('li');
      li.textContent = tip;
      advList.appendChild(li);
    });

    $('stopNciiLink').classList.toggle('hidden', !record.slots?.damageFlags?.nciiMediaRisk);

    const shareText = [
      `Sahayak 1930 Case Filed: ${record.id}`,
      `Category: ${fields.incidentSubCategory}`,
      fields.crimeTrack !== 'NON_FINANCIAL' ? `Amount: ${fields.amountLost} | UTR: ${fields.utrNumber}` : `Platform: ${fields.platformOrChannel}`,
      `Summary: ${fields.formalNarrative}`,
    ].join('\n');
    $('familyShareLink').href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  }

  function renderCitizenHistory() {
    if (!state.citizenHistory.length) {
      $('citizenHistoryCard').classList.add('hidden');
      return;
    }
    $('citizenHistoryCard').classList.remove('hidden');
    const list = $('citizenHistoryList');
    list.innerHTML = '';
    state.citizenHistory.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'compact-row';
      btn.innerHTML = '<strong></strong><span>View Dossier</span>';
      btn.querySelector('strong').textContent = `${item.id} — ${item.headline}`;
      btn.addEventListener('click', () => {
        state.submittedCase = item.record;
        renderSubmittedDossier(item.record);
        setCitizenSubstate('submitted');
      });
      list.appendChild(btn);
    });
  }

  function startWaveform(stream) {
    const canvas = $('callWaveform');
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!canvas || !AudioCtx || !stream) return null;
    try {
      const ctx = state.audioCtx || new AudioCtx();
      state.audioCtx = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const g = canvas.getContext('2d');
      canvas.classList.remove('hidden');

      const render = () => {
        state.waveformRaf = requestAnimationFrame(render);
        analyser.getByteFrequencyData(data);
        g.fillStyle = '#14181E';
        g.fillRect(0, 0, canvas.width, canvas.height);
        const step = (canvas.width / data.length) * 1.4;
        let x = 8;
        for (let i = 0; i < data.length; i++) {
          const h = Math.max(4, (data[i] / 255) * (canvas.height - 10));
          g.fillStyle = '#5EEAD4';
          g.fillRect(x, (canvas.height - h) / 2, step - 3, h);
          x += step;
        }
      };
      render();

      return () => {
        if (state.waveformRaf) cancelAnimationFrame(state.waveformRaf);
        state.waveformRaf = null;
        canvas.classList.add('hidden');
        try { source.disconnect(); } catch {}
      };
    } catch {
      return null;
    }
  }

  function blobToBase64(blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const str = String(reader.result || '');
        const idx = str.indexOf(',');
        resolve(idx >= 0 ? str.slice(idx + 1) : '');
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  }

  async function processRecordedOrUploadedBlob(blob, alreadyTranscribed) {
    const url = URL.createObjectURL(blob);
    $('callAudioPlayer').src = url;
    $('recordedClipWrap').classList.remove('hidden');

    if (alreadyTranscribed) return;

    $('voiceFeedbackBar').classList.remove('hidden');
    $('voiceFeedbackMsg').textContent = 'Processing your voice... Please wait a moment.';

    try {
      const base64 = await blobToBase64(blob);
      const res = await apiPost('/api/intake/voice-turn', {
        state: state.intakeState,
        audioBase64: base64,
        mimeType: blob.type || 'audio/webm',
        language: state.selectedLanguage,
      });
      if (res.transcribed && res.callerTranscript) {
        $('voiceFeedbackBar').classList.add('hidden');
        appendLogMessage('caller', res.callerTranscript);
        applyTurnResult(res);
      } else {
        $('voiceFeedbackBar').classList.remove('hidden');
        $('voiceFeedbackMsg').textContent =
          'Audio saved. Could not transcribe automatically—type your short reply below to continue.';
      }
    } catch {
      $('voiceFeedbackBar').classList.remove('hidden');
      $('voiceFeedbackMsg').textContent =
        'Could not process audio clip. Please try speaking again or type below.';
    }
  }

  async function toggleSpeakCapture() {
    // 1. User manually clicked Stop -> finish listening & send full speech
    if (state.activeRecognition || (state.isRecordingAudio && state.activeRecorder && state.activeRecorder.state !== 'inactive')) {
      state.manualStopRequested = true;
      $('speakReplyBtn').classList.remove('listening');
      $('speakReplyBtn').setAttribute('aria-pressed', 'false');
      $('speakBtnLabel').textContent = 'Speak Answer';

      if (state.activeRecognition) {
        try { state.activeRecognition.stop(); } catch {}
      }
      if (state.isRecordingAudio && state.activeRecorder && state.activeRecorder.state !== 'inactive') {
        try { state.activeRecorder.stop(); } catch {}
        state.isRecordingAudio = false;
      }
      return;
    }

    stopVoice();
    state.manualStopRequested = false;
    state.accumulatedSpeech = '';
    const btn = $('speakReplyBtn');
    $('voiceFeedbackBar').classList.remove('hidden');
    $('liveTranscriptText').textContent = '';

    let stream = null;
    let stopWave = null;
    let latestSegment = '';
    let speechRecSubmitted = false;
    const useAudioFirst = state.neuralAiConfigured || !(window.SpeechRecognition || window.webkitSpeechRecognition);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stopWave = startWaveform(stream);
        const chunks = [];
        const rec = new MediaRecorder(stream);
        state.activeRecorder = rec;
        state.isRecordingAudio = true;
        rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
        rec.onstop = () => {
          state.isRecordingAudio = false;
          if (stopWave) stopWave();
          if (stream) stream.getTracks().forEach((t) => t.stop());
          state.activeRecorder = null;
          if (chunks.length > 0) {
            processRecordedOrUploadedBlob(
              new Blob(chunks, { type: rec.mimeType || 'audio/webm' }),
              speechRecSubmitted
            );
          }
        };
        rec.start();

        if (useAudioFirst) {
          btn.classList.add('listening');
          btn.setAttribute('aria-pressed', 'true');
          $('speakBtnLabel').textContent = 'Listening... Tap to Send';
          $('voiceFeedbackMsg').textContent = state.neuralAiConfigured
            ? 'Listening continuously in any language. Pause anytime to think—tap "Listening... Tap to Send" when finished.'
            : 'Recording audio. Tap "Listening... Tap to Send" when finished.';
          return;
        }
      } catch {
        // continue with SpeechRecognition
      }
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      $('voiceFeedbackMsg').textContent =
        'Speech recognition is unavailable in this browser (use Chrome or Edge). Type below or upload an audio clip.';
      if (state.activeRecorder && state.activeRecorder.state !== 'inactive') {
        try { state.activeRecorder.stop(); } catch {}
      }
      return;
    }

    function launchContinuousSpeechRec() {
      const meta = getSelectedLangMeta();
      const recognition = new SpeechRec();
      recognition.lang = meta.speechFallback || meta.code || 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;
      state.activeRecognition = recognition;
      latestSegment = '';

      btn.classList.add('listening');
      btn.setAttribute('aria-pressed', 'true');
      $('speakBtnLabel').textContent = 'Listening... Tap to Send';
      $('voiceFeedbackMsg').textContent = `Listening continuously (${meta.name}). Take your time—tap "Listening... Tap to Send" when done.`;

      recognition.onresult = (event) => {
        let interim = '';
        let segmentFinal = '';
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) segmentFinal += ` ${piece}`;
          else interim += ` ${piece}`;
        }
        latestSegment = `${segmentFinal} ${interim}`.trim();
        $('liveTranscriptText').textContent = `${state.accumulatedSpeech} ${latestSegment}`.trim();
      };

      recognition.onerror = (event) => {
        if (event.error === 'no-speech' && !state.manualStopRequested) {
          return; // keep listening across pauses
        }
        const msgMap = {
          'not-allowed': 'Microphone permission was denied. Type your answer below.',
          network: 'Browser speech service requires internet. Type your answer below.',
        };
        if (msgMap[event.error]) {
          state.manualStopRequested = true;
          $('voiceFeedbackMsg').textContent = msgMap[event.error];
        }
      };

      recognition.onend = () => {
        if (latestSegment) {
          state.accumulatedSpeech = `${state.accumulatedSpeech} ${latestSegment}`.trim();
          latestSegment = '';
        }

        // If user has NOT clicked Stop yet, seamlessly keep listening across pauses!
        if (!state.manualStopRequested) {
          try {
            launchContinuousSpeechRec();
            return;
          } catch {
            // fall through to finish if restart fails
          }
        }

        state.activeRecognition = null;
        btn.classList.remove('listening');
        btn.setAttribute('aria-pressed', 'false');
        $('speakBtnLabel').textContent = 'Speak Answer';

        if (state.activeRecorder && state.activeRecorder.state !== 'inactive') {
          try { state.activeRecorder.stop(); } catch {}
        }

        const submittedText = state.accumulatedSpeech.trim();
        state.accumulatedSpeech = '';
        if (submittedText) {
          speechRecSubmitted = true;
          $('liveTranscriptText').textContent = '';
          $('voiceFeedbackBar').classList.add('hidden');
          submitCallerTurn(submittedText);
        }
      };

      recognition.start();
    }

    try {
      launchContinuousSpeechRec();
    } catch {
      state.activeRecognition = null;
      if (stopWave) stopWave();
      if (stream) stream.getTracks().forEach((t) => t.stop());
      $('voiceFeedbackMsg').textContent = 'Could not start microphone. Please type below.';
    }
  }

  // ==========================================================
  // OFFICER PORTAL AUTHENTICATION + QUEUE
  // ==========================================================
  function renderOfficerGateOrConsole() {
    if (!state.officerUser) {
      $('officerAuthSection').classList.remove('hidden');
      $('officerConsoleSection').classList.add('hidden');
      return;
    }

    $('officerAuthSection').classList.add('hidden');
    $('officerConsoleSection').classList.remove('hidden');
    const o = state.officerUser;
    $('officerProfileTitle').textContent = `${o.rank} ${o.fullName} · Badge ${o.badgeId}`;
    $('officerProfileMeta').textContent = `${o.department} · ${o.station}, ${o.state} (${o.officialEmail})`;
    loadOfficerQueue();
  }

  function setAuthMode(mode) {
    const isSignup = mode === 'signup';
    $('authTabSignup').classList.toggle('active', isSignup);
    $('authTabLogin').classList.toggle('active', !isSignup);
    $('officerSignupForm').classList.toggle('hidden', !isSignup);
    $('officerLoginForm').classList.toggle('hidden', isSignup);
    $('signupErrorMsg').classList.add('hidden');
    $('loginErrorMsg').classList.add('hidden');
  }

  async function refreshCaseBadgeCount() {
    try {
      const data = await apiGet('/api/cases');
      state.cases = data.cases || [];
      const openP0 = state.cases.filter((c) => c.brief?.priority?.tier === 'P0' && c.status !== 'Callback Completed').length;
      $('officerQueueCount').textContent = String(openP0 || state.cases.length);
    } catch {
      // ignore
    }
  }

  async function loadOfficerQueue() {
    if (!state.officerUser) return;
    try {
      const data = await apiGet('/api/cases');
      state.cases = data.cases || [];
      const openP0 = state.cases.filter((c) => c.brief?.priority?.tier === 'P0' && c.status !== 'Callback Completed').length;
      $('officerQueueCount').textContent = String(openP0 || state.cases.length);
      renderOfficerQueue();
      if (!state.selectedCaseId && state.cases.length > 0) {
        selectOfficerCase(state.cases[0].id);
      } else if (state.selectedCaseId) {
        selectOfficerCase(state.selectedCaseId);
      }
    } catch {
      $('officerQueueList').innerHTML = '<p class="muted-text">Could not load queue.</p>';
    }
  }

  function renderOfficerQueue() {
    const list = $('officerQueueList');
    let filtered = state.cases;
    if (state.officerFilter === 'P0') {
      filtered = state.cases.filter((c) => c.brief?.priority?.tier === 'P0');
    } else if (state.officerFilter === 'NON_FINANCIAL') {
      filtered = state.cases.filter((c) => c.slots?.crimeTrack !== 'FINANCIAL');
    } else if (state.officerFilter === 'FINANCIAL') {
      filtered = state.cases.filter((c) => c.slots?.crimeTrack !== 'NON_FINANCIAL');
    }

    if (!filtered.length) {
      list.innerHTML = '<p class="muted-text">No cases match this filter.</p>';
      return;
    }

    list.innerHTML = '';
    filtered.forEach((c) => {
      const tier = c.brief?.priority?.tier || 'P1';
      const tierClass = tier === 'P0' ? 'badge-red' : tier === 'P1' ? 'badge-amber' : 'badge-neutral';
      const metric = c.slots?.amountLost > 0 ? c.brief?.portalFields?.amountLost : (c.slots?.platform || 'Media / Cyber');
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `queue-item ${state.selectedCaseId === c.id ? 'selected' : ''}`;
      item.innerHTML = `
        <div class="queue-item-top">
          <strong></strong>
          <span class="status-badge ${tierClass}">${tier}</span>
        </div>
        <div class="queue-item-sub"></div>
      `;
      item.querySelector('strong').textContent = `${c.slots?.victimName || 'Citizen'} · ${metric}`;
      item.querySelector('.queue-item-sub').textContent = `${c.id} · ${c.status} · ${c.slots?.fraudCategory || 'Cybercrime'}`;
      item.addEventListener('click', () => selectOfficerCase(c.id));
      list.appendChild(item);
    });
  }

  function selectOfficerCase(caseId) {
    state.selectedCaseId = caseId;
    renderOfficerQueue();
    const record = state.cases.find((c) => c.id === caseId);
    if (!record) return;

    $('officerBriefEmpty').classList.add('hidden');
    $('officerBriefContent').classList.remove('hidden');

    const tier = record.brief?.priority?.tier || 'P1';
    const tierBadge = $('briefTierBadge');
    tierBadge.textContent = record.brief?.priority?.label || tier;
    tierBadge.className = `status-badge ${tier === 'P0' ? 'badge-red' : tier === 'P1' ? 'badge-amber' : 'badge-neutral'}`;

    $('briefCaseId').textContent = record.id;
    $('briefHeadline').textContent = `${record.slots?.victimName || 'Citizen'} — ${record.slots?.fraudCategory || 'Cybercrime'}`;
    $('officerStatusSelect').value = record.status || 'New Intake';
    $('officerNotesInput').value = record.officerNotes || '';
    $('officerUpdatedBy').textContent = record.updatedBy ? `Last updated by: ${record.updatedBy}` : '';
    $('officerSaveFeedback').classList.add('hidden');

    const execList = $('briefExecutiveList');
    execList.innerHTML = '';
    (record.brief?.executiveSummary || []).forEach((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      execList.appendChild(li);
    });

    const tokens = record.brief?.actionTokens || [];
    const fGrid = $('briefFreezeGrid');
    fGrid.innerHTML = '';
    tokens.forEach(({ label, value }) => {
      const card = document.createElement('div');
      card.className = 'freeze-token';
      card.innerHTML = `
        <div><span></span><strong></strong></div>
        <button type="button" class="btn-link">Copy</button>
      `;
      card.querySelector('span').textContent = label;
      card.querySelector('strong').textContent = value || '—';
      const btn = card.querySelector('button');
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(value || '');
          btn.textContent = 'Copied';
          setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
        } catch {
          // ignore
        }
      });
      fGrid.appendChild(card);
    });

    const missing = record.brief?.missingChecklist || [];
    $('briefMissingSection').classList.toggle('hidden', missing.length === 0);
    const mList = $('briefMissingList');
    mList.innerHTML = '';
    missing.forEach((m) => {
      const li = document.createElement('li');
      li.textContent = m;
      mList.appendChild(li);
    });

    $('briefNarrativeText').textContent = record.brief?.portalFields?.formalNarrative || '';

    const tBox = $('briefTranscriptList');
    tBox.innerHTML = '';
    (record.transcriptHistory || []).forEach((entry) => {
      const line = document.createElement('div');
      line.innerHTML = '<strong></strong> <span></span>';
      line.querySelector('strong').textContent = `${entry.role === 'caller' ? 'Caller:' : 'Sahayak:'}`;
      line.querySelector('span').textContent = entry.text;
      tBox.appendChild(line);
    });
  }

  async function saveOfficerUpdate() {
    if (!state.selectedCaseId || !state.officerUser) return;
    const o = state.officerUser;
    const updatedBy = `${o.rank} ${o.fullName} (${o.badgeId} · ${o.state})`;
    try {
      const res = await apiPatch(`/api/cases/${state.selectedCaseId}`, {
        status: $('officerStatusSelect').value,
        officerNotes: $('officerNotesInput').value,
        updatedBy,
      });
      const updated = res.caseRecord;
      const idx = state.cases.findIndex((c) => c.id === updated.id);
      if (idx >= 0) state.cases[idx] = updated;
      $('officerUpdatedBy').textContent = updated.updatedBy ? `Last updated by: ${updated.updatedBy}` : '';
      renderOfficerQueue();
      $('officerSaveFeedback').classList.remove('hidden');
      setTimeout(() => $('officerSaveFeedback').classList.add('hidden'), 2000);
    } catch {
      // ignore
    }
  }

  function populateSelectOptions(selectEl, items) {
    selectEl.innerHTML = '';
    items.forEach((val) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      selectEl.appendChild(opt);
    });
  }

  function populateLanguageSelectors(languages) {
    const sel = $('speechLocaleSelect');
    if (!sel) return;
    sel.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = 'Auto-Detect Language (All 22)';
    sel.appendChild(autoOpt);

    languages.forEach((l) => {
      const opt = document.createElement('option');
      opt.value = l.code;
      opt.textContent = l.nativeName === l.name ? l.name : `${l.name} (${l.nativeName})`;
      sel.appendChild(opt);
    });
    sel.value = 'auto';
  }

  function syncLanguageSelection(newCode) {
    state.selectedLanguage = newCode;
    const sel = $('speechLocaleSelect');
    if (sel) sel.value = newCode;
    const meta = getSelectedLangMeta();
    $('detectedLangBadge').textContent = `Detected: ${meta.name}`;
    $('agentLangBadge').textContent = `Sahayak AI · ${meta.name}`;
  }

  function bindEvents() {
    document.querySelectorAll('.role-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchDashboard(tab.getAttribute('data-view')));
    });

    $('speechLocaleSelect').addEventListener('change', async (e) => {
      const val = e.target.value;
      if (val === 'auto') {
        state.selectedLanguage = 'en-IN';
        $('detectedLangBadge').textContent = 'Auto-Detect: All 22 Languages';
        $('agentLangBadge').textContent = 'Sahayak AI · Auto-Detect Mode';
        return;
      }
      syncLanguageSelection(val);
      if (state.intakeState) {
        state.intakeState.language = val;
      } else {
        const res = await apiGet(`/api/greeting?lang=${encodeURIComponent(val)}`).catch(() => null);
        if (res?.greeting) {
          displayPromptBox(res.greeting, res.englishHint);
          speakResponse(res.greeting, res.englishHint, val);
        }
      }
    });

    $('voiceToggleBtn').addEventListener('click', () => {
      state.voiceEnabled = !state.voiceEnabled;
      const btn = $('voiceToggleBtn');
      btn.classList.toggle('active', state.voiceEnabled);
      btn.setAttribute('aria-pressed', String(state.voiceEnabled));
      $('voiceToggleLabel').textContent = state.voiceEnabled ? 'Voice On' : 'Voice Off';
      if (!state.voiceEnabled) stopVoice();
    });

    $('startAiCallBtn').addEventListener('click', () => startNewCall());

    $('endResetCallBtn').addEventListener('click', () => {
      stopVoice();
      stopCallTimer();
      setCitizenSubstate('start');
    });

    $('replayPromptBtn').addEventListener('click', async () => {
      const promptText = $('agentPromptText').textContent;
      const hint = $('agentEnglishHint').textContent.replace(/^English reference:\s*/i, '');
      if (state.neuralAiConfigured && promptText) {
        try {
          const res = await apiPost('/api/tts', { text: promptText, language: state.selectedLanguage });
          if (res?.ttsAudio) {
            playVoiceOutput(promptText, hint, state.selectedLanguage, res.ttsAudio);
            return;
          }
        } catch {}
      }
      speakResponse(promptText, hint, state.selectedLanguage);
    });

    $('speakReplyBtn').addEventListener('click', toggleSpeakCapture);

    $('skipFieldBtn').addEventListener('click', () => submitCallerTurn('skip'));

    $('callAudioUpload').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      processRecordedOrUploadedBlob(file, false);
      e.target.value = '';
    });

    $('callTextForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = $('callTextInput').value.trim();
      if (!val) return;
      $('callTextInput').value = '';
      submitCallerTurn(val);
    });

    $('fileComplaintBtn').addEventListener('click', finalizeAndFileComplaint);

    $('printDossierBtn').addEventListener('click', () => window.print());

    $('exportJsonBtn').addEventListener('click', () => {
      if (!state.submittedCase) return;
      const blob = new Blob([JSON.stringify(state.submittedCase, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${state.submittedCase.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    $('copyAllFieldsBtn').addEventListener('click', async () => {
      if (!state.submittedCase) return;
      const f = state.submittedCase.brief.portalFields;
      const text = [
        `Case Reference: ${state.submittedCase.id}`,
        `Category: ${f.incidentCategory} / ${f.incidentSubCategory}`,
        `Date & Time: ${f.incidentDateTime}`,
        `Victim: ${f.victimName} (${f.victimPhone})`,
        `Platform / Channel: ${f.platformOrChannel}`,
        `Harm / Content: ${f.harmOrContentType}`,
        `Bank / App: ${f.bankOrWallet} (${f.paymentMode})`,
        `Amount Lost: ${f.amountLost}`,
        `UTR: ${f.utrNumber}`,
        `Suspect: ${f.suspectDetails}`,
        `Description: ${f.formalNarrative}`,
      ].join('\n');
      try {
        await navigator.clipboard.writeText(text);
        $('copyAllFieldsBtn').textContent = 'Copied All';
        setTimeout(() => { $('copyAllFieldsBtn').textContent = 'Copy All Fields'; }, 1800);
      } catch {
        // ignore
      }
    });

    $('newEmergencyCallBtn').addEventListener('click', () => setCitizenSubstate('start'));

    // Officer Auth Gate Events
    $('authTabSignup').addEventListener('click', () => setAuthMode('signup'));
    $('authTabLogin').addEventListener('click', () => setAuthMode('login'));

    $('officerSignupForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('signupErrorMsg').classList.add('hidden');
      try {
        const res = await apiPost('/api/officers/signup', {
          fullName: $('offNameInput').value,
          badgeId: $('offBadgeInput').value,
          rank: $('offRankSelect').value,
          state: $('offStateSelect').value,
          department: $('offDeptSelect').value,
          station: $('offStationInput').value,
          officialEmail: $('offEmailInput').value,
          officialPhone: $('offPhoneInput').value,
          passcode: $('offPasscodeInput').value,
        });
        state.officerUser = res.officer;
        saveJsonStorage(OFFICER_SESSION_KEY, res.officer);
        renderOfficerGateOrConsole();
      } catch (err) {
        $('signupErrorMsg').textContent = err.message;
        $('signupErrorMsg').classList.remove('hidden');
      }
    });

    $('officerLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('loginErrorMsg').classList.add('hidden');
      try {
        const res = await apiPost('/api/officers/login', {
          identifier: $('loginIdentifierInput').value,
          passcode: $('loginPasscodeInput').value,
        });
        state.officerUser = res.officer;
        saveJsonStorage(OFFICER_SESSION_KEY, res.officer);
        renderOfficerGateOrConsole();
      } catch (err) {
        $('loginErrorMsg').textContent = err.message;
        $('loginErrorMsg').classList.remove('hidden');
      }
    });

    $('demoOfficerLoginBtn').addEventListener('click', async () => {
      try {
        const res = await apiPost('/api/officers/login', {
          identifier: 'MH-CYB-1042',
          passcode: '1930',
        });
        state.officerUser = res.officer;
        saveJsonStorage(OFFICER_SESSION_KEY, res.officer);
        renderOfficerGateOrConsole();
      } catch (err) {
        $('loginErrorMsg').textContent = err.message;
        $('loginErrorMsg').classList.remove('hidden');
      }
    });

    $('officerSignOutBtn').addEventListener('click', () => {
      state.officerUser = null;
      saveJsonStorage(OFFICER_SESSION_KEY, null);
      renderOfficerGateOrConsole();
    });

    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.officerFilter = btn.getAttribute('data-filter');
        document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderOfficerQueue();
      });
    });

    $('refreshQueueBtn').addEventListener('click', loadOfficerQueue);
    $('officerStatusSelect').addEventListener('change', saveOfficerUpdate);
    $('saveOfficerNotesBtn').addEventListener('click', saveOfficerUpdate);
  }

  async function boot() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      } catch {}
    }
    bindEvents();
    renderCitizenHistory();

    try {
      const [health, langsData, demosData, officerMeta] = await Promise.all([
        apiGet('/api/health'),
        apiGet('/api/languages'),
        apiGet('/api/demos'),
        apiGet('/api/officers/meta'),
      ]);

      state.neuralAiConfigured = Boolean(health?.ai?.configured);
      state.languages = langsData.languages || [];
      populateLanguageSelectors(state.languages);

      populateSelectOptions($('offRankSelect'), officerMeta.ranks || []);
      populateSelectOptions($('offStateSelect'), officerMeta.states || []);
      populateSelectOptions($('offDeptSelect'), officerMeta.departments || []);

      $('engineStatusText').textContent = `All-Crime ${health?.languageCount || 23}-Language Intake · ${health?.ai?.message || 'Active'}`;
      $('officerQueueCount').textContent = String(health?.caseCount || 0);

      const demoRow = $('demoButtonsRow');
      demoRow.innerHTML = '';
      (demosData.demos || []).forEach((d) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'demo-pill-btn';
        btn.innerHTML = '<strong></strong><span></span>';
        btn.querySelector('strong').textContent = d.title;
        btn.querySelector('span').textContent = d.tag;
        btn.addEventListener('click', () => startNewCall(d.transcript));
        demoRow.appendChild(btn);
      });
    } catch {
      $('engineStatusText').textContent = 'All-Crime 22-Language Intake · Ready';
    }
  }

  boot();
})();
