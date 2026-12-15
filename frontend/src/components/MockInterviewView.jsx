import React, { useEffect, useState } from 'react';
import { Award, Clock, Loader2, Play, RotateCcw, Send } from 'lucide-react';
import { BEHAVIORAL_QUESTIONS, OOP_PILLARS, TECHNICAL_MODULES } from '../data/curriculum';
import { generateAnswer } from '../services/aiEngine';

const TRACKS = {
  OOP: OOP_PILLARS.flatMap((p) => p.interviewQuestions),
  Technical: TECHNICAL_MODULES.map((m) => m.sampleQuestion),
  Behavioral: BEHAVIORAL_QUESTIONS,
};

export default function MockInterviewView({ settings, backendOnline, onHistoryAdded }) {
  const [track, setTrack] = useState('OOP');
  const [started, setStarted] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const questions = TRACKS[track] || TRACKS.OOP;
  const currentQuestion = questions[qIndex % questions.length];

  useEffect(() => {
    if (!started || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [started, secondsLeft]);

  const handleStart = () => {
    setStarted(true);
    setQIndex(0);
    setSecondsLeft(120);
    setCandidateAnswer('');
    setFeedback(null);
  };

  const handleEvaluate = async () => {
    if (!candidateAnswer.trim() || isEvaluating) return;
    setIsEvaluating(true);
    try {
      const prompt = `Mock Interview Evaluation.
Question asked: "${currentQuestion}"
Candidate's answer: "${candidateAnswer}"
Evaluate technical accuracy, clarity, missing points, and provide an ideal model answer.`;
      const res = await generateAnswer({
        question: prompt,
        answerMode: 'detailed',
        inputMethod: 'mock-interview',
        settings,
        backendOnline,
      });
      setFeedback(res.response);
      if (onHistoryAdded) onHistoryAdded();
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleNext = () => {
    setQIndex((i) => (i + 1) % questions.length);
    setSecondsLeft(120);
    setCandidateAnswer('');
    setFeedback(null);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Simulated Interview Round
          </span>
          <h2 className="text-lg font-bold text-white">Mock Interview Mode</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {Object.keys(TRACKS).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTrack(t);
                setStarted(false);
                setFeedback(null);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                track === t
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t} Track
            </button>
          ))}
        </div>
      </div>

      {!started ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-2xl p-10 text-center">
          <Award className="mb-3 h-12 w-12 text-emerald-400" />
          <h3 className="text-lg font-semibold text-white">Ready for {track} Mock Round?</h3>
          <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-400">
            You will get 2 minutes per question to draft your response as if speaking to an interviewer, then receive
            structured AI feedback and a model answer.
          </p>
          <button
            onClick={handleStart}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Play className="h-4 w-4" />
            Begin Round ({questions.length} Questions)
          </button>
        </div>
      ) : (
        <div className="glass-card space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-xs font-semibold text-indigo-300">
              Question {(qIndex % questions.length) + 1} of {questions.length}
            </span>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 font-mono text-xs text-cyan-300">
              <Clock className="h-3.5 w-3.5" />
              {mins}:{secs}
            </div>
          </div>

          <h3 className="text-base font-semibold text-white">{currentQuestion}</h3>

          <textarea
            value={candidateAnswer}
            onChange={(e) => setCandidateAnswer(e.target.value)}
            rows={5}
            placeholder="Write your spoken/structured answer here..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />

          <div className="flex flex-wrap justify-between gap-2">
            <button
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Next Question
            </button>
            <button
              onClick={handleEvaluate}
              disabled={!candidateAnswer.trim() || isEvaluating}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {isEvaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isEvaluating ? 'Evaluating...' : 'Submit for AI Feedback'}
            </button>
          </div>

          {feedback && (
            <div className="mt-4 space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Interviewer Feedback</p>
              <p className="text-sm font-medium text-white">{feedback.short_definition}</p>
              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-300">
                {feedback.detailed_explanation}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
