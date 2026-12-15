import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Cpu,
  Download,
  History,
  KeyRound,
  Mic,
  Play,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { FREE_PROVIDERS } from '../data/curriculum';

export default function DashboardView({
  onNavigate,
  settings,
  historyCount,
  backendOnline,
  isElectron,
}) {
  const activeProvider = FREE_PROVIDERS.find((p) => p.id === settings.provider) || FREE_PROVIDERS[0];
  const hasApiKey = Boolean(settings.apiKeys?.[settings.provider]?.trim());

  const cards = [
    {
      id: 'practice',
      title: 'Start Practice Session',
      desc: 'Voice mic, Screen OCR region capture, or typed Q&A with context-aware follow-ups.',
      icon: Mic,
      accent: 'from-indigo-500/20 to-cyan-500/10 border-indigo-500/30 text-indigo-300',
      cta: 'Launch Live Copilot',
    },
    {
      id: 'mock',
      title: 'Mock Interview',
      desc: 'Timed interactive simulation across OOP, DSA, System/CS Core, and Behavioral HR.',
      icon: Play,
      accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300',
      cta: 'Begin Mock Round',
    },
    {
      id: 'technical',
      title: 'OOP & Technical Questions',
      desc: 'Four Pillars of OOP (C++), DSA, DBMS & SQL, OS, Networks & Full-Stack Web.',
      icon: BookOpen,
      accent: 'from-violet-500/20 to-fuchsia-500/10 border-violet-500/30 text-violet-300',
      cta: 'Explore Curriculum',
    },
    {
      id: 'coding',
      title: 'Coding Practice Workspace',
      desc: 'Monaco Editor, C++/Python/JS/Java generation, dry runs, complexity & test cases.',
      icon: Code2,
      accent: 'from-cyan-500/20 to-sky-500/10 border-cyan-500/30 text-cyan-300',
      cta: 'Open Code Editor',
    },
    {
      id: 'history',
      title: 'Interview History',
      desc: `${historyCount} saved practice responses stored locally with search, export & delete controls.`,
      icon: History,
      accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-300',
      cta: 'Review Sessions',
    },
    {
      id: 'settings',
      title: 'Settings & Free AI Keys',
      desc: 'Configure free Gemini, Groq or OpenRouter keys, Resume context, Audio, OCR & Privacy.',
      icon: Settings,
      accent: 'from-slate-500/20 to-slate-600/10 border-slate-500/30 text-slate-300',
      cta: 'Configure Copilot',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="glass-card relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Interview Copilot AI • Windows Desktop & Free Web Companion
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Master Technical, OOP, Coding & Behavioral Interviews
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Combine authorized speech-to-text, Tesseract screen region OCR, Monaco coding workspace, and
              structured AI explanations tailored to your resume and preferred programming language.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <button
              onClick={() => onNavigate('practice')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              <Mic className="h-4 w-4" />
              Start Practice Session
            </button>
            {!isElectron && (
              <a
                href="https://github.com/Sanskritiraj02/interview-copilot-ai/releases/latest"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-5 py-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
              >
                <Download className="h-4 w-4" />
                Download Windows .exe App
              </a>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-5 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-slate-900/70 px-4 py-3">
            <KeyRound className={`h-5 w-5 ${hasApiKey ? 'text-emerald-400' : 'text-amber-400'}`} />
            <div className="min-w-0">
              <p className="text-xs text-slate-400">AI Engine Status</p>
              <p className="truncate text-sm font-medium text-white">
                {hasApiKey ? `${activeProvider.name}` : 'Offline CS Engine (Add Free Key)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-slate-900/70 px-4 py-3">
            <Terminal className={`h-5 w-5 ${backendOnline ? 'text-emerald-400' : 'text-cyan-400'}`} />
            <div>
              <p className="text-xs text-slate-400">Runtime Architecture</p>
              <p className="text-sm font-medium text-white">
                {backendOnline ? 'FastAPI + SQLite Connected' : 'Standalone Browser Mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-slate-900/70 px-4 py-3">
            <ShieldCheck className="h-5 w-5 text-indigo-400" />
            <div>
              <p className="text-xs text-slate-400">Privacy & Storage</p>
              <p className="text-sm font-medium text-white">
                {settings.incognitoMode ? 'Incognito (No Retention)' : 'Local-Only Consent Mode'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {!hasApiKey && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-semibold text-amber-200">
                Free Access Setup: Connect a 100% Free Cloud AI Key in 30 Seconds
              </p>
              <p className="text-xs text-amber-100/80">
                Built-in OOP & Coding templates already work offline. For unlimited custom AI answers, grab a free
                Google Gemini, Groq, or OpenRouter key (no credit card needed) in Settings.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('settings')}
            className="shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            Add Free API Key
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              onClick={() => onNavigate(card.id)}
              className="glass-card group flex flex-col justify-between rounded-2xl p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/40"
            >
              <div>
                <div className={`mb-4 inline-flex rounded-xl border bg-gradient-to-br p-2.5 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-white group-hover:text-indigo-200">{card.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{card.desc}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 group-hover:text-indigo-300">
                {card.cta}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
