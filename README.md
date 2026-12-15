# Interview Copilot AI

An AI-powered **Windows Desktop Application** (Electron + React + Tailwind + Monaco Editor + Python FastAPI + SQLite) and **Live Web Companion** designed for Computer Science students, freshers, and job seekers preparing for technical, coding, OOP, and behavioral interviews.

- **Live Web App (Free Access):** [https://sanskritiraj02.github.io/interview-copilot-ai/](https://sanskritiraj02.github.io/interview-copilot-ai/)
- **Windows Desktop Installer (.exe):** Available in [GitHub Releases](https://github.com/Sanskritiraj02/interview-copilot-ai/releases/latest)

## Core Features

1. **Audio Question Recognition**
   - Authorized microphone speech-to-text via Browser Web Speech API or **Groq Whisper (`whisper-large-v3-turbo`)**.
   - Automatic filler-word/pause cleaning, keyword extraction, and session follow-up context.
2. **Screen Content Recognition (OCR)**
   - Capture an authorized screen/window (via Electron `desktopCapturer` or Browser `getDisplayMedia`), upload an image, or paste via `Ctrl+V`.
   - Interactive drag-to-crop region selection powered by **Tesseract.js OCR**.
   - Extracts problem statement, language constraints, and sample inputs/outputs.
3. **Four Pillars of OOP & Technical Interview Module**
   - Deep interactive coverage of **Encapsulation, Inheritance, Polymorphism, and Abstraction** with C++ implementation examples.
   - Core CS domains: C/C++, DSA, DBMS & SQL, Operating Systems, Computer Networks, and Full-Stack Web (HTML, CSS, JS, React, Node, Express, MongoDB, REST APIs).
4. **Coding Workspace (Monaco Editor)**
   - Embedded **Monaco Editor** supporting C++, Python, JavaScript, and Java.
   - Brute-force vs optimized explanations, step-by-step dry runs, time & space complexity analysis, edge cases, and test cases.
   - Live in-browser JavaScript execution and local Python execution via the FastAPI backend.
5. **100% Free-Access AI Architecture**
   - Works immediately offline for core OOP/CS/Coding templates.
   - Supports free-tier cloud API keys (no credit card required): **Google Gemini Free Tier**, **Groq Cloud**, and **OpenRouter `:free` models**.
6. **Privacy & Local Control**
   - Explicit microphone and screen-capture consent toggles, Incognito Practice Mode, local SQLite + `localStorage` persistence, and one-click history export or deletion.

## Local Development

### 1. Python FastAPI Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### 2. Frontend & Electron Desktop App
```bash
npm install
npm --prefix frontend install
npm run build:frontend
npm run start:electron
```

### 3. Build Windows Installer (.exe)
```bash
npm run build:win
```
The Windows NSIS installer and portable executable will be generated in `dist-electron/`.
