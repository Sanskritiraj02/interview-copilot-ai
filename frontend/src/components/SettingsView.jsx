import React, { useState } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { FREE_PROVIDERS } from '../data/curriculum';

export default function SettingsView({ settings, onSaveSettings, onClearHistory }) {
  const [showKey, setShowKey] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const selectedProvider = FREE_PROVIDERS.find((p) => p.id === settings.provider) || FREE_PROVIDERS[0];

  const updateField = (patch) => {
    onSaveSettings({ ...settings, ...patch });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1400);
  };

  const updateApiKey = (providerId, value) => {
    onSaveSettings({
      ...settings,
      apiKeys: {
        ...settings.apiKeys,
        [providerId]: value,
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1400);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {savedToast && (
        <div className="fixed bottom-5 right-5 z-40 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          Settings saved locally
        </div>
      )}

      <div className="glass-card space-y-5 rounded-2xl p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-semibold text-white">Free Cloud AI Provider Configuration</h2>
              <p className="text-xs text-slate-400">
                100% free tier providers (no credit card). Keys stay strictly on your device.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {FREE_PROVIDERS.map((p) => {
            const active = settings.provider === p.id;
            const configured = Boolean(settings.apiKeys?.[p.id]?.trim());
            return (
              <button
                key={p.id}
                onClick={() => updateField({ provider: p.id, model: p.defaultModel })}
                className={`rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/15'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{p.name}</span>
                  {configured && (
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-300">
                      Key Ready
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">{p.notes}</p>
                <span className="mt-2 inline-block rounded bg-slate-800 px-2 py-0.5 text-[10px] text-cyan-300">
                  {p.badge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">
                {selectedProvider.name} API Key
              </label>
              <a
                href={selectedProvider.signupUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300"
              >
                Get Free Key <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={settings.apiKeys?.[selectedProvider.id] || ''}
                onChange={(e) => updateApiKey(selectedProvider.id, e.target.value)}
                placeholder={`Paste your free ${selectedProvider.id} API key...`}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-3.5 pr-10 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Model Selection</label>
            <select
              value={settings.model}
              onChange={(e) => updateField({ model: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              {selectedProvider.models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="glass-card space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
          <UserCheck className="h-5 w-5 text-cyan-400" />
          <div>
            <h2 className="text-base font-semibold text-white">Resume, Language & Speech Preferences</h2>
            <p className="text-xs text-slate-400">
              Used to personalize Project-Based answers and Coding Workspace defaults.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Preferred Language</label>
            <select
              value={settings.preferredLanguage}
              onChange={(e) => updateField({ preferredLanguage: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value="Python">Python</option>
              <option value="C++">C++</option>
              <option value="JavaScript">JavaScript</option>
              <option value="Java">Java</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Response Length</label>
            <select
              value={settings.responseLength}
              onChange={(e) => updateField({ responseLength: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value="concise">Concise</option>
              <option value="balanced">Balanced</option>
              <option value="detailed">Deep & Detailed</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Speech Engine</label>
            <select
              value={settings.speechMode}
              onChange={(e) => updateField({ speechMode: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value="browser">Browser Web Speech API (Free)</option>
              <option value="groq-whisper">Groq Whisper Large v3 (Free Key)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Resume & Key Projects Context (Optional)
          </label>
          <textarea
            value={settings.resumeContext}
            onChange={(e) => updateField({ resumeContext: e.target.value })}
            rows={4}
            placeholder="Paste your tech stack, internship experience, and 2-3 key projects here for personalized Project-Based answers..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="glass-card space-y-3 rounded-2xl p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">Security & Privacy Controls (SRS Section 10)</h2>
        </div>

        {[
          {
            key: 'consentMicrophone',
            label: 'Authorize Microphone Input',
            desc: 'Allow speech recognition capture when you click Voice Input.',
          },
          {
            key: 'consentScreenCapture',
            label: 'Authorize Screen Capture & OCR',
            desc: 'Allow explicit user-selected window/region OCR captures.',
          },
          {
            key: 'incognitoMode',
            label: 'Incognito Practice Mode (Do Not Retain History)',
            desc: 'Answers are displayed live only and never saved to SQLite or localStorage.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
          >
            <div>
              <p className="text-xs font-semibold text-white">{item.label}</p>
              <p className="text-[11px] text-slate-400">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings[item.key])}
              onChange={(e) => updateField({ [item.key]: e.target.checked })}
              className="h-4 w-4 accent-indigo-500"
            />
          </label>
        ))}

        <div className="flex justify-end pt-2">
          <button
            onClick={onClearHistory}
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            Delete All Stored Session History
          </button>
        </div>
      </div>
    </div>
  );
}
