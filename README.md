# Sahayak — 22-Language All-Crime Cybercrime Intake & Officer Handoff

> **Build for Bharat (Scaler × Wispr Flow) — Round 2 Prototype**

Sahayak handles **every cybercrime category** reported on `cybercrime.gov.in` and `1930` across **all 22 scheduled Indian languages + English**, with dedicated **Citizen** and **Officer** dashboards.

## Key Capabilities
1. **All 22 Scheduled Indian Languages + English:**
   - Hindi, Bengali, Telugu, Marathi, Tamil, Urdu, Gujarati, Kannada, Malayalam, Odia, Punjabi, Assamese, Maithili, Santali, Kashmiri, Nepali, Konkani, Sindhi, Dogri, Manipuri, Bodo, Sanskrit, and English (India).
   - Native-language voice input & spoken prompts work offline with zero API keys, and optional `GEMINI_API_KEY` / `SARVAM_API_KEY` unlocks full cloud audio transcription across all 22 languages.
2. **Covers ALL Cybercrime Categories (Adaptive Intake Tracks):**
   - **Financial Frauds:** UPI/QR/Link, Card/OTP/KYC, Digital Arrest, Remote Access (`AnyDesk`/`TeamViewer`), Investment/Job/Loan App scams.
   - **Non-Financial & Women/Child Safety:** Non-consensual intimate photos/videos (`NCII`) & deepfakes, social media/WhatsApp/email hacking, fake profiles, cyberbullying/stalking, `CSAM` child safety, identity theft.
   - **Hybrid Crimes:** Sextortion/blackmail & ransomware involving both media/account compromise and money demands.
3. **Citizen Dashboard (Zero Sign-Up Required):**
   - Highlighted **Call Sahayak 1930 AI Agent** button, live auto-filling `cybercrime.gov.in` dossier, immediate safety/takedown advisories (`StopNCII.org`, `181`, `1098`, `1930`), 1-click Copy, Print/PDF, and JSON export.
4. **Officer Dashboard (Pre-Call Context Console):**
   - Priority queue ranked by urgent takedown (`P0 NCII/CSAM`) and `P0 Golden Hour (< 2 hrs)` financial freeze, actionable Freeze & Takedown Tokens, *"Still Needed on Callback"* checklist, and persistent case notes.

## Quick Start (Zero Secret Keys Required)
```bash
docker compose up --build
```
Or locally:
```bash
npm start
npm test
```
Open `http://localhost:3000`.
