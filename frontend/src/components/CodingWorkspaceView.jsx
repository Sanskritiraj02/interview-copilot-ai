import React, { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Camera, CheckCircle2, Cpu, Loader2, Play, Sparkles, Terminal } from 'lucide-react';
import { CODING_PRESETS } from '../data/curriculum';
import { generateAnswer, runCodeSnippet } from '../services/aiEngine';

const LANGUAGES = [
  { id: 'Python', monaco: 'python' },
  { id: 'JavaScript', monaco: 'javascript' },
  { id: 'C++', monaco: 'cpp' },
  { id: 'Java', monaco: 'java' },
];

export default function CodingWorkspaceView({
  settings,
  backendOnline,
  initialProblem,
  onOpenOcr,
  onHistoryAdded,
}) {
  const [selectedPresetId, setSelectedPresetId] = useState(CODING_PRESETS[0].id);
  const [problemStatement, setProblemStatement] = useState(CODING_PRESETS[0].statement);
  const [language, setLanguage] = useState(settings.preferredLanguage || 'Python');
  const [code, setCode] = useState(CODING_PRESETS[0].starterCode[settings.preferredLanguage || 'Python']);
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSolution, setAiSolution] = useState(null);

  useEffect(() => {
    if (initialProblem?.statement) {
      setProblemStatement(initialProblem.statement);
      if (initialProblem.language && LANGUAGES.some((l) => l.id === initialProblem.language)) {
        setLanguage(initialProblem.language);
      }
      if (initialProblem.code) {
        setCode(initialProblem.code);
      }
    }
  }, [initialProblem]);

  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setProblemStatement(preset.statement);
    setCode(preset.starterCode[language] || preset.starterCode.Python);
    setAiSolution(null);
    setOutput(null);
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    const preset = CODING_PRESETS.find((p) => p.id === selectedPresetId);
    if (preset && preset.starterCode[nextLang]) {
      setCode(preset.starterCode[nextLang]);
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    try {
      const res = await runCodeSnippet(language, code, backendOnline);
      setOutput(res);
    } finally {
      setIsRunning(false);
    }
  };

  const handleGenerateSolution = async () => {
    if (!problemStatement.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    try {
      const customSettings = { ...settings, preferredLanguage: language };
      const res = await generateAnswer({
        question: problemStatement,
        answerMode: 'coding',
        inputMethod: 'coding-workspace',
        settings: customSettings,
        backendOnline,
      });
      setAiSolution(res.response);
      if (onHistoryAdded) onHistoryAdded();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const monacoLang = LANGUAGES.find((l) => l.id === language)?.monaco || 'python';
  const codingMeta = aiSolution?.coding_solution;

  return (
    <div className="space-y-4">
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Presets:</span>
          {CODING_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleSelectPreset(preset)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                selectedPresetId === preset.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {preset.title}
              <span className="ml-1.5 text-[10px] opacity-75">({preset.difficulty})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenOcr}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
          >
            <Camera className="h-3.5 w-3.5" />
            Import via OCR
          </button>

          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="glass-card rounded-2xl p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Problem Statement & Constraints
              </h3>
              <button
                onClick={handleGenerateSolution}
                disabled={isAnalyzing || !problemStatement.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {isAnalyzing ? 'Solving...' : 'Analyze & Solve'}
              </button>
            </div>
            <textarea
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              rows={7}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs leading-relaxed text-slate-200 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {aiSolution && (
            <div className="glass-card space-y-3 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-sm font-semibold text-white">AI Coding Assistant</h3>
                </div>
                {codingMeta?.code && (
                  <button
                    onClick={() => setCode(codingMeta.code)}
                    className="rounded-lg bg-emerald-600/20 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
                  >
                    Load into Editor
                  </button>
                )}
              </div>

              {aiSolution.notice && (
                <p className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                  {aiSolution.notice}
                </p>
              )}

              {codingMeta ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-slate-900/90 p-2.5">
                      <p className="text-[10px] uppercase text-slate-400">Time Complexity</p>
                      <p className="font-mono text-sm font-bold text-emerald-300">{codingMeta.time_complexity}</p>
                    </div>
                    <div className="rounded-xl bg-slate-900/90 p-2.5">
                      <p className="text-[10px] uppercase text-slate-400">Space Complexity</p>
                      <p className="font-mono text-sm font-bold text-cyan-300">{codingMeta.space_complexity}</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-slate-300">
                    <div>
                      <span className="font-semibold text-slate-100">Brute Force: </span>
                      {codingMeta.brute_force}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-100">Optimized Approach: </span>
                      {codingMeta.optimized_approach}
                    </div>
                    <div className="rounded-xl bg-slate-950 p-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase text-indigo-300">Dry Run</p>
                      <p className="whitespace-pre-line font-mono text-[11px] text-slate-200">{codingMeta.dry_run}</p>
                    </div>
                  </div>

                  {codingMeta.edge_cases?.length > 0 && (
                    <div>
                      <p className="mb-1 text-[11px] font-semibold uppercase text-slate-400">Edge Cases</p>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {codingMeta.edge_cases.map((ec, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            {ec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {codingMeta.test_cases?.length > 0 && (
                    <div>
                      <p className="mb-1 text-[11px] font-semibold uppercase text-slate-400">Suggested Test Cases</p>
                      <div className="space-y-1.5">
                        {codingMeta.test_cases.map((tc, i) => (
                          <div key={i} className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-[11px]">
                            <div className="text-slate-300">In: {tc.input}</div>
                            <div className="text-emerald-400">Out: {tc.expected}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="whitespace-pre-line text-xs text-slate-300">{aiSolution.detailed_explanation}</p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="glass-card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <span className="text-xs font-semibold text-slate-200">Monaco Code Editor ({language})</span>
              <button
                onClick={handleRunCode}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                Run Code
              </button>
            </div>
            <div className="h-[380px] w-full">
              <Editor
                height="100%"
                language={monacoLang}
                theme="vs-dark"
                value={code}
                onChange={(val) => setCode(val || '')}
                options={{
                  fontSize: 13,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 12 },
                }}
              />
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Terminal className="h-4 w-4 text-emerald-400" />
              Execution Console
            </div>
            {output ? (
              <div className="space-y-1 font-mono text-xs">
                {output.stdout && <pre className="whitespace-pre-wrap text-emerald-300">{output.stdout}</pre>}
                {output.stderr && <pre className="whitespace-pre-wrap text-rose-300">{output.stderr}</pre>}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click Run Code to execute JavaScript directly in-browser, or Python when running with the local FastAPI backend.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
