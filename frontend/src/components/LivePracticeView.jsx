import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Code2,
  Copy,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { classifyQuestion } from '../services/classifier';
import { generateAnswer, transcribeAudioWithGroq } from '../services/aiEngine';

const ANSWER_MODES = [
  { id: 'quick', label: 'Quick Answer', hint: 'Concise & direct' },
  { id: 'detailed', label: 'Detailed Answer', hint: 'Concept + example' },
  { id: 'coding', label: 'Coding Answer', hint: 'Code + dry run + O()' },
  { id: 'project', label: 'Project-Based', hint: 'Resume-grounded' },
];

export default function LivePracticeView({
  settings,
  backendOnline,
  initialQuestion = '',
  onOpenOcr,
  onSendToCoding,
  onHistoryAdded,
}) {
  const [question, setQuestion] = useState(initialQuestion);
  const [answerMode, setAnswerMode] = useState('detailed');
  const [inputMethod, setInputMethod] = useState('typed');
  const [status, setStatus] = useState('Ready');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [sessionTurns, setSessionTurns] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [copied, setCopied] = useState(false);
  const [speechError, setSpeechError] = useState('');

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    if (initialQuestion) {
      setQuestion(initialQuestion);
    }
  }, [initialQuestion]);

  const liveClassification = question.trim() ? classifyQuestion(question) : null;

  const toggleListening = async () => {
    setSpeechError('');
    if (!settings.consentMicrophone) {
      setSpeechError('Microphone permission is disabled in Privacy Settings.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      setIsListening(false);
      setStatus('Speech capture stopped');
      return;
    }

    // Prefer Groq Whisper recording if user selected Whisper & has Groq key
    if (settings.speechMode === 'groq-whisper' && settings.apiKeys?.groq?.trim()) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          setStatus('Transcribing via Groq Whisper...');
          try {
            const text = await transcribeAudioWithGroq(blob, settings.apiKeys.groq);
            if (text) {
              setQuestion((prev) => (prev ? `${prev} ${text}` : text));
              setInputMethod('voice');
            }
            setStatus('Transcription ready');
          } catch (err) {
            setSpeechError(err.message);
            setStatus('Ready');
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsListening(true);
        setStatus('Recording audio for Whisper...');
        return;
      } catch (err) {
        setSpeechError(`Microphone access denied: ${err.message}`);
        return;
      }
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError(
        'Browser SpeechRecognition is unavailable here. Use Chrome/Edge or configure a free Groq API key for Whisper STT in Settings.'
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      setQuestion(transcript.trim());
      setInputMethod('voice');
    };
    recognition.onerror = (event) => {
      setSpeechError(`Speech recognition error: ${event.error}`);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setStatus('Listening to microphone...');
  };

  const handleAsk = async (overrideQuestion) => {
    const qText = (overrideQuestion ?? question).trim();
    if (!qText || isGenerating) return;

    setIsGenerating(true);
    setStatus('Classifying & generating response...');
    try {
      const result = await generateAnswer({
        question: qText,
        answerMode,
        inputMethod,
        sessionId,
        sessionHistory: sessionTurns,
        settings,
        backendOnline,
      });

      const turn = {
        id: result.history_entry?.id || String(Date.now()),
        question: result.classification.cleaned_question || qText,
        classification: result.classification,
        response: result.response,
      };
      setCurrentTurn(turn);
      setSessionTurns((prev) => [turn, ...prev]);
      if (onHistoryAdded) onHistoryAdded();
      setStatus(`Answered (${result.response.provider})`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              <h2 className="text-sm font-semibold text-white">Live Practice Window</h2>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">{status}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ANSWER_MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setAnswerMode(m.id)}
                  title={m.hint}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    answerMode === m.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              setInputMethod('typed');
            }}
            rows={4}
            placeholder="Speak via microphone, capture a screen question with OCR, or type any OOP, DSA, DBMS, OS, Full-Stack, or Behavioral question..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950/90 p-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />

          {liveClassification && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 font-medium text-indigo-300">
                Category: {liveClassification.category}
              </span>
              {liveClassification.keywords.slice(0, 5).map((kw) => (
                <span key={kw} className="rounded-full bg-slate-800 px-2 py-0.5 text-slate-300">
                  #{kw}
                </span>
              ))}
            </div>
          )}

          {speechError && (
            <p className="mt-2 rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">{speechError}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={toggleListening}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  isListening
                    ? 'animate-pulse bg-rose-600 text-white'
                    : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isListening ? 'Stop Mic' : 'Voice Input'}
              </button>

              <button
                onClick={() => {
                  setInputMethod('ocr');
                  onOpenOcr();
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
              >
                <Camera className="h-4 w-4" />
                Screen OCR
              </button>
            </div>

            <button
              onClick={() => handleAsk()}
              disabled={!question.trim() || isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
            >
              {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isGenerating ? 'Generating...' : 'Generate Answer'}
            </button>
          </div>
        </div>

        {currentTurn && (
          <div className="glass-card space-y-4 rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                  {currentTurn.classification.category} • {currentTurn.response.answer_mode} mode
                </span>
                <h3 className="mt-0.5 text-sm font-semibold text-white">{currentTurn.question}</h3>
              </div>
              <div className="flex items-center gap-2">
                {currentTurn.response.coding_solution && (
                  <button
                    onClick={() =>
                      onSendToCoding(
                        currentTurn.question,
                        currentTurn.response.coding_solution.language,
                        currentTurn.response.coding_solution.code
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600/20 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-600/30"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    Open in Workspace
                  </button>
                )}
                <button
                  onClick={() =>
                    handleCopy(
                      `${currentTurn.response.short_definition}\n\n${currentTurn.response.detailed_explanation}\n\n${currentTurn.response.practical_example || ''}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {currentTurn.response.notice && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                {currentTurn.response.notice}
              </div>
            )}

            <div className="rounded-xl bg-indigo-500/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">Short Definition</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-100">{currentTurn.response.short_definition}</p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Detailed Explanation</p>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-200">
                {currentTurn.response.detailed_explanation}
              </p>
            </div>

            {currentTurn.response.practical_example && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Practical Example / Code
                </p>
                <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs text-cyan-200">
                  {currentTurn.response.practical_example}
                </pre>
              </div>
            )}

            {currentTurn.response.key_points?.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Key Interview Points
                </p>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {currentTurn.response.key_points.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {currentTurn.response.follow_ups?.length > 0 && (
              <div className="border-t border-slate-800 pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Suggested Follow-Up Questions (Click to Practice)
                </p>
                <div className="flex flex-wrap gap-2">
                  {currentTurn.response.follow_ups.map((fu, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setQuestion(fu);
                        handleAsk(fu);
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-left text-xs text-slate-200 transition hover:border-indigo-400 hover:text-white"
                    >
                      {fu}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4 lg:col-span-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Session Context ({sessionTurns.length})
            </h3>
            <Volume2 className="h-4 w-4 text-slate-500" />
          </div>
          {sessionTurns.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500">
              Previous questions in this practice session appear here and automatically provide follow-up context to the AI.
            </p>
          ) : (
            <div className="space-y-2">
              {sessionTurns.map((turn) => (
                <button
                  key={turn.id}
                  onClick={() => setCurrentTurn(turn)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    currentTurn?.id === turn.id
                      ? 'border-indigo-500/60 bg-indigo-500/10'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase text-cyan-400">
                    {turn.classification.category}
                  </span>
                  <p className="mt-0.5 line-clamp-2 text-xs font-medium text-slate-200">{turn.question}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
