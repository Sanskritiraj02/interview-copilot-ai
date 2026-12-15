import { createWorker } from 'tesseract.js';
import { OOP_PILLARS } from '../data/curriculum';
import { classifyQuestion, parseOcrContent } from './classifier';

const STORAGE_KEYS = {
  SETTINGS: 'ic_ai_settings_v1',
  HISTORY: 'ic_ai_history_v1',
  SESSIONS: 'ic_ai_sessions_v1',
};

export const DEFAULT_SETTINGS = {
  provider: 'gemini',
  model: 'gemini-2.5-flash',
  apiKeys: {
    gemini: '',
    groq: '',
    openrouter: '',
  },
  preferredLanguage: 'Python',
  responseLength: 'balanced',
  resumeContext: '',
  speechMode: 'browser',
  filterFillerWords: true,
  consentMicrophone: true,
  consentScreenCapture: true,
  incognitoMode: false,
  autoSaveHistory: true,
};

export function loadLocalSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      apiKeys: { ...DEFAULT_SETTINGS.apiKeys, ...(parsed.apiKeys || {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveLocalSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadLocalHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  } catch {
    return [];
  }
}

export function saveLocalHistory(items) {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(items));
}

async function getBackendBaseUrl() {
  if (typeof window !== 'undefined' && window.electronAPI?.getBackendPort) {
    try {
      const port = await window.electronAPI.getBackendPort();
      return `http://127.0.0.1:${port}`;
    } catch {
      return 'http://127.0.0.1:8765';
    }
  }
  return 'http://127.0.0.1:8765';
}

export async function checkBackendHealth() {
  try {
    const base = await getBackendBaseUrl();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    const res = await fetch(`${base}/api/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { online: false, baseUrl: base };
    const data = await res.json();
    return { online: true, baseUrl: base, info: data };
  } catch {
    return { online: false, baseUrl: '' };
  }
}

function buildJsonPrompt({
  question,
  answerMode,
  category,
  preferredLanguage,
  responseLength,
  resumeContext,
  sessionHistory,
}) {
  const recent = (sessionHistory || [])
    .slice(-4)
    .map((h) => `- Q: ${h.question.slice(0, 150)} | Summary: ${(h.response?.short_definition || '').slice(0, 140)}`)
    .join('\n');

  const modeGuide = {
    quick: 'Provide a concise, high-signal 2-4 sentence direct interview answer.',
    detailed:
      'Provide a short definition, detailed technical explanation, practical example, key interview points, and follow-up questions.',
    coding: `Solve this coding problem in ${preferredLanguage}. Explain brute-force and optimized approaches, write clean code, provide a dry run on sample input, state time & space complexity, list edge cases, and include test cases.`,
    project:
      'Ground the answer in the candidate resume/project context using concrete architecture, trade-offs, and measurable impact.',
  }[answerMode];

  return `You are Interview Copilot AI, an expert technical interview coach.
Category: ${category}
Answer Mode: ${answerMode}
Response Length: ${responseLength}
Preferred Coding Language: ${preferredLanguage}
Instruction: ${modeGuide}
${recent ? `\nSession Context:\n${recent}\n` : ''}
${resumeContext?.trim() ? `\nCandidate Resume / Project Details:\n${resumeContext.trim().slice(0, 1500)}\n` : ''}
Question:
${question}

Reply ONLY with valid JSON matching:
{
  "short_definition": "string",
  "detailed_explanation": "string",
  "practical_example": "string",
  "key_points": ["string", "string", "string"],
  "follow_ups": ["string", "string", "string"],
  "coding_solution": null OR {
    "language": "string",
    "brute_force": "string",
    "optimized_approach": "string",
    "code": "string",
    "dry_run": "string",
    "time_complexity": "string",
    "space_complexity": "string",
    "edge_cases": ["string"],
    "test_cases": [{"input": "string", "expected": "string"}]
  }
}`;
}

function extractJson(raw) {
  const trimmed = String(raw || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  const candidate = fenced ? fenced[1] : (trimmed.match(/(\{[\s\S]*\})/)?.[1] || trimmed);
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

export function generateOfflineFallback({ question, answerMode, category, preferredLanguage, resumeContext }) {
  const lowered = question.toLowerCase();
  const pillar = OOP_PILLARS.find((p) => lowered.includes(p.id));
  if (pillar) {
    return {
      provider: 'built-in-offline',
      model: 'cs-knowledge-engine-v1',
      answer_mode: answerMode,
      category: 'OOP',
      short_definition: pillar.summary,
      detailed_explanation: `${pillar.tagline}. Key topics: ${pillar.concepts.join('; ')}.`,
      practical_example: pillar.cppExample,
      key_points: pillar.concepts.slice(0, 3),
      follow_ups: pillar.interviewQuestions,
      coding_solution: null,
      notice: 'Built-in OOP curriculum response. Add a free Gemini, Groq, or OpenRouter key in Settings for live AI.',
    };
  }

  if (answerMode === 'coding' || category === 'Coding & DSA') {
    const sampleCode =
      preferredLanguage === 'JavaScript'
        ? `function solve(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`
        : preferredLanguage === 'C++'
          ? `vector<int> solve(const vector<int>& nums, int target) {\n    unordered_map<int, int> seen;\n    for (int i = 0; i < (int)nums.size(); ++i) {\n        if (seen.count(target - nums[i])) return {seen[target - nums[i]], i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}`
          : preferredLanguage === 'Java'
            ? `public int[] solve(int[] nums, int target) {\n    Map<Integer, Integer> seen = new HashMap<>();\n    for (int i = 0; i < nums.length; i++) {\n        if (seen.containsKey(target - nums[i])) return new int[]{seen.get(target - nums[i]), i};\n        seen.put(nums[i], i);\n    }\n    return new int[]{};\n}`
            : `def solve(nums: list[int], target: int) -> list[int]:\n    seen = {}\n    for i, val in enumerate(nums):\n        if target - val in seen:\n            return [seen[target - val], i]\n        seen[val] = i\n    return []`;

    return {
      provider: 'built-in-offline',
      model: 'cs-knowledge-engine-v1',
      answer_mode: 'coding',
      category: 'Coding & DSA',
      short_definition: 'Identify constraints, state an O(n^2) brute-force baseline, and optimize with hashing or two pointers.',
      detailed_explanation:
        `Structured breakdown for: "${question.slice(0, 160)}". Clarify bounds and edge cases first, verify brute-force correctness, then trade O(n) space for linear-time lookup.`,
      practical_example: sampleCode,
      key_points: [
        'Explain brute-force first, then optimize time complexity.',
        'Check empty inputs, duplicates, and negative/overflow boundaries.',
        'Add a free Gemini, Groq, or OpenRouter key in Settings for custom problem solutions.',
      ],
      follow_ups: [
        'What changes if the input is already sorted?',
        'Can you reduce extra space to O(1)?',
        'Which edge cases would break a naive implementation?',
      ],
      coding_solution: {
        language: preferredLanguage,
        brute_force: 'Check all candidate pairs in O(n^2) time and O(1) space.',
        optimized_approach: 'Hash map single-pass complement lookup in O(n) time and O(n) space.',
        code: sampleCode,
        dry_run: 'Input [2, 7, 11, 15], target=9 -> store 2:0 -> at 7, target-7=2 exists -> return [0, 1].',
        time_complexity: 'O(n)',
        space_complexity: 'O(n)',
        edge_cases: ['Empty input', 'Duplicate values', 'Negative integers'],
        test_cases: [
          { input: 'nums=[2,7,11,15], target=9', expected: '[0, 1]' },
          { input: 'nums=[3,3], target=6', expected: '[0, 1]' },
        ],
      },
      notice: 'Built-in offline coding template shown. Add a free Gemini, Groq, or OpenRouter key in Settings for tailored solutions.',
    };
  }

  return {
    provider: 'built-in-offline',
    model: 'cs-knowledge-engine-v1',
    answer_mode: answerMode,
    category,
    short_definition: `Structured ${answerMode} response framework for "${question.slice(0, 110)}" (${category}).`,
    detailed_explanation:
      `1. Direct Definition: Summarize the core idea clearly.\n2. Under the Hood: Explain mechanics, memory/network behavior, or complexity.\n3. Trade-offs & Example: Give a concrete example and discuss alternatives.${
        answerMode === 'project' && resumeContext ? `\n4. Resume Anchor: ${resumeContext.slice(0, 220)}` : ''
      }`,
    practical_example: '// Add a free Gemini, Groq, or OpenRouter API key in Settings for live generative AI explanations.',
    key_points: [
      'Lead with a concise 20-second summary before deep internals.',
      'Highlight concrete trade-offs (latency vs throughput, space vs time).',
      'Connect concepts to your projects or real production scenarios.',
    ],
    follow_ups: [
      'What are the key performance trade-offs here?',
      'How would you test or monitor this in production?',
      'How does this apply to a system you built?',
    ],
    coding_solution: null,
    notice: 'Using built-in offline framework (no API key entered). Configure a free key in Settings anytime.',
  };
}

async function callClientCloudLLM({
  provider,
  apiKey,
  model,
  prompt,
}) {
  if (provider === 'gemini') {
    const targetModel = model || 'gemini-2.5-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  const endpoint =
    provider === 'groq'
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'Interview Copilot AI';
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || (provider === 'groq' ? 'llama-3.3-70b-versatile' : 'meta-llama/llama-3.3-70b-instruct:free'),
      messages: [
        { role: 'system', content: 'Respond strictly with valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.35,
    }),
  });
  if (!res.ok) throw new Error(`${provider} HTTP ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

export async function generateAnswer({
  question,
  answerMode,
  inputMethod = 'typed',
  sessionId = null,
  sessionHistory = [],
  settings,
  backendOnline,
}) {
  const classification = classifyQuestion(question);
  const resolvedMode = answerMode || classification.recommended_mode;
  const activeKey = settings.apiKeys?.[settings.provider] || '';

  if (backendOnline) {
    try {
      const base = await getBackendBaseUrl();
      const res = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: classification.cleaned_question || question,
          answer_mode: resolvedMode,
          category: classification.category,
          input_method: inputMethod,
          session_id: sessionId,
          save_history: settings.autoSaveHistory && !settings.incognitoMode,
          provider: activeKey ? settings.provider : 'offline',
          api_key: activeKey,
          model: settings.model,
          preferred_language: settings.preferredLanguage,
          response_length: settings.responseLength,
          resume_context: settings.resumeContext,
          session_history: sessionHistory.map((h) => ({
            question: h.question,
            summary: h.response?.short_definition || '',
          })),
        }),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fall through cleanly to client-side mode
    }
  }

  let responseData;
  if (!activeKey.trim()) {
    responseData = generateOfflineFallback({
      question: classification.cleaned_question || question,
      answerMode: resolvedMode,
      category: classification.category,
      preferredLanguage: settings.preferredLanguage,
      resumeContext: settings.resumeContext,
    });
  } else {
    try {
      const prompt = buildJsonPrompt({
        question: classification.cleaned_question || question,
        answerMode: resolvedMode,
        category: classification.category,
        preferredLanguage: settings.preferredLanguage,
        responseLength: settings.responseLength,
        resumeContext: settings.resumeContext,
        sessionHistory,
      });
      const raw = await callClientCloudLLM({
        provider: settings.provider,
        apiKey: activeKey.trim(),
        model: settings.model,
        prompt,
      });
      const parsed = extractJson(raw);
      responseData = parsed
        ? {
            short_definition: parsed.short_definition || raw.slice(0, 220),
            detailed_explanation: parsed.detailed_explanation || raw,
            practical_example: parsed.practical_example || '',
            key_points: parsed.key_points || [],
            follow_ups: parsed.follow_ups || [],
            coding_solution: parsed.coding_solution || null,
            provider: settings.provider,
            model: settings.model,
            answer_mode: resolvedMode,
            category: classification.category,
          }
        : {
            short_definition: raw.slice(0, 220),
            detailed_explanation: raw,
            practical_example: '',
            key_points: [],
            follow_ups: [],
            coding_solution: null,
            provider: settings.provider,
            model: settings.model,
            answer_mode: resolvedMode,
            category: classification.category,
          };
    } catch (err) {
      responseData = generateOfflineFallback({
        question: classification.cleaned_question || question,
        answerMode: resolvedMode,
        category: classification.category,
        preferredLanguage: settings.preferredLanguage,
        resumeContext: settings.resumeContext,
      });
      responseData.notice = `Cloud API request failed (${err.message}). Showing offline response.`;
    }
  }

  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    session_id: sessionId,
    question: classification.cleaned_question || question,
    answer_mode: resolvedMode,
    category: classification.category,
    input_method: inputMethod,
    response: responseData,
    created_at: new Date().toISOString(),
  };

  if (settings.autoSaveHistory && !settings.incognitoMode) {
    const existing = loadLocalHistory();
    saveLocalHistory([entry, ...existing].slice(0, 150));
  }

  return { classification, response: responseData, history_entry: entry };
}

export async function fetchHistory(backendOnline) {
  if (backendOnline) {
    try {
      const base = await getBackendBaseUrl();
      const res = await fetch(`${base}/api/history`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback to localStorage
    }
  }
  return loadLocalHistory();
}

export async function removeHistoryEntry(id, backendOnline) {
  if (backendOnline) {
    try {
      const base = await getBackendBaseUrl();
      await fetch(`${base}/api/history/${id}`, { method: 'DELETE' });
    } catch {
      // Ignore network error
    }
  }
  const filtered = loadLocalHistory().filter((item) => item.id !== id);
  saveLocalHistory(filtered);
  return filtered;
}

export async function clearAllSavedHistory(backendOnline) {
  if (backendOnline) {
    try {
      const base = await getBackendBaseUrl();
      await fetch(`${base}/api/history`, { method: 'DELETE' });
    } catch {
      // Ignore network error
    }
  }
  saveLocalHistory([]);
  return [];
}

export async function runOcrOnImage(imageSource, onProgress) {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });
  try {
    const {
      data: { text },
    } = await worker.recognize(imageSource);
    return parseOcrContent(text);
  } finally {
    await worker.terminate();
  }
}

export async function transcribeAudioWithGroq(blob, groqApiKey) {
  if (!groqApiKey?.trim()) {
    throw new Error('Add a free Groq API key in Settings to use Whisper transcription.');
  }
  const form = new FormData();
  form.append('file', blob, 'recording.webm');
  form.append('model', 'whisper-large-v3-turbo');
  form.append('language', 'en');
  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${groqApiKey.trim()}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Whisper HTTP ${res.status}`);
  const data = await res.json();
  return data.text || '';
}

export async function runCodeSnippet(language, code, backendOnline) {
  if (language === 'JavaScript') {
    const logs = [];
    const customConsole = {
      log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
      error: (...args) => logs.push('ERROR: ' + args.join(' ')),
    };
    try {
      const fn = new Function('console', code);
      fn(customConsole);
      return { stdout: logs.join('\n') || '(Executed with no console output)', stderr: '', exit_code: 0 };
    } catch (err) {
      return { stdout: logs.join('\n'), stderr: String(err), exit_code: 1 };
    }
  }

  if (language === 'Python' && backendOnline) {
    const base = await getBackendBaseUrl();
    const res = await fetch(`${base}/api/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, code }),
    });
    if (res.ok) return await res.json();
  }

  return {
    stdout: '',
    stderr:
      language === 'Python'
        ? 'Python local runner requires the Desktop App / FastAPI backend running locally. Switch to JavaScript for instant browser execution.'
        : `${language} execution is simulated in web mode; use AI Dry Run & Complexity Analysis or run locally with a compiler.`,
    exit_code: -1,
  };
}
