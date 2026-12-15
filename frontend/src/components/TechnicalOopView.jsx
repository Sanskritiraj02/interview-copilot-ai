import React, { useState } from 'react';
import { BookOpen, Code, Layers, MessageSquare, Sparkles } from 'lucide-react';
import { BEHAVIORAL_QUESTIONS, OOP_PILLARS, TECHNICAL_MODULES } from '../data/curriculum';

export default function TechnicalOopView({ onPracticeQuestion }) {
  const [selectedPillar, setSelectedPillar] = useState(OOP_PILLARS[0]);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              SRS Module 4.3
            </span>
            <h2 className="text-xl font-bold text-white">Four Pillars of Object-Oriented Programming</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {OOP_PILLARS.map((pillar) => (
              <button
                key={pillar.id}
                onClick={() => setSelectedPillar(pillar)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedPillar.id === pillar.id
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {pillar.title}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                {selectedPillar.tagline}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-100">{selectedPillar.summary}</p>
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Layers className="h-4 w-4 text-cyan-400" />
                Core Concepts to Cover
              </h3>
              <ul className="space-y-2">
                {selectedPillar.concepts.map((concept) => (
                  <li
                    key={concept}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-200"
                  >
                    {concept}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Practice Interview Questions
              </h3>
              <div className="space-y-2">
                {selectedPillar.interviewQuestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => onPracticeQuestion(q)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-left text-xs text-slate-200 transition hover:border-indigo-400 hover:bg-slate-900"
                  >
                    <span>{q}</span>
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Code className="h-4 w-4 text-emerald-400" />
                C++ Implementation Example
              </span>
              <button
                onClick={() =>
                  onPracticeQuestion(`Explain ${selectedPillar.title} in OOP with a complete C++ implementation example.`)
                }
                className="rounded-lg bg-indigo-600/20 px-3 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-600/30"
              >
                Deep-Dive with AI
              </button>
            </div>
            <pre className="h-full max-h-[380px] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-cyan-200">
              {selectedPillar.cppExample}
            </pre>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {TECHNICAL_MODULES.map((mod) => (
          <div key={mod.id} className="glass-card flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-base font-semibold text-white">{mod.title}</h3>
                </div>
                <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                  {mod.badge}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {mod.topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => onPracticeQuestion(mod.sampleQuestion)}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Practice Sample Question
            </button>
          </div>
        ))}

        <div className="glass-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-emerald-400" />
              <h3 className="text-base font-semibold text-white">Behavioral & HR Preparation</h3>
            </div>
            <div className="space-y-2">
              {BEHAVIORAL_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => onPracticeQuestion(q)}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-left text-xs text-slate-200 transition hover:border-emerald-400/50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
