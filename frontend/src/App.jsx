import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Code2,
  Cpu,
  History,
  LayoutDashboard,
  Mic,
  Play,
  Settings,
  Shield,
} from 'lucide-react';
import CodingWorkspaceView from './components/CodingWorkspaceView';
import DashboardView from './components/DashboardView';
import HistoryView from './components/HistoryView';
import LivePracticeView from './components/LivePracticeView';
import MockInterviewView from './components/MockInterviewView';
import ScreenOcrModal from './components/ScreenOcrModal';
import SettingsView from './components/SettingsView';
import TechnicalOopView from './components/TechnicalOopView';
import {
  checkBackendHealth,
  clearAllSavedHistory,
  fetchHistory,
  loadLocalSettings,
  removeHistoryEntry,
  saveLocalSettings,
} from './services/aiEngine';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'practice', label: 'Live Practice', icon: Mic },
  { id: 'technical', label: 'OOP & Technical', icon: BookOpen },
  { id: 'coding', label: 'Coding Workspace', icon: Code2 },
  { id: 'mock', label: 'Mock Interview', icon: Play },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settings, setSettings] = useState(() => loadLocalSettings());
  const [history, setHistory] = useState([]);
  const [backendOnline, setBackendOnline] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [practiceQuestion, setPracticeQuestion] = useState('');
  const [codingSeed, setCodingSeed] = useState(null);

  const isElectron = typeof window !== 'undefined' && Boolean(window.electronAPI);

  const refreshHistory = useCallback(async (onlineFlag) => {
    const items = await fetchHistory(onlineFlag);
    setHistory(items || []);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const health = await checkBackendHealth();
      if (!mounted) return;
      setBackendOnline(health.online);
      await refreshHistory(health.online);
    })();
    return () => {
      mounted = false;
    };
  }, [refreshHistory]);

  const handleSaveSettings = (next) => {
    setSettings(next);
    saveLocalSettings(next);
  };

  const handleOpenOcr = () => {
    if (!settings.consentScreenCapture) {
      setActiveTab('settings');
      return;
    }
    setOcrOpen(true);
  };

  const handleDeleteEntry = async (id) => {
    const updated = await removeHistoryEntry(id, backendOnline);
    setHistory(updated);
  };

  const handleClearAll = async () => {
    const cleared = await clearAllSavedHistory(backendOnline);
    setHistory(cleared);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-100 lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-800/90 bg-surface/95 p-4 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/20">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-tight text-white">Interview Copilot</p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-cyan-400">
                  {isElectron ? 'Windows Desktop' : 'AI Web Companion'}
                </p>
              </div>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 hidden space-y-2 border-t border-slate-800/80 pt-4 lg:block">
          <div className="flex items-center gap-2 rounded-xl bg-slate-900/80 px-3 py-2 text-[11px]">
            <span
              className={`h-2 w-2 rounded-full ${backendOnline ? 'bg-emerald-400' : 'bg-cyan-400'}`}
            />
            <span className="text-slate-300">
              {backendOnline ? 'FastAPI + SQLite Active' : 'Free Client Mode Active'}
            </span>
          </div>
          <div className="flex items-center gap-2 px-3 text-[11px] text-slate-500">
            <Shield className="h-3.5 w-3.5 text-indigo-400" />
            <span>Free Access • Local Privacy</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            onNavigate={setActiveTab}
            settings={settings}
            historyCount={history.length}
            backendOnline={backendOnline}
            isElectron={isElectron}
          />
        )}

        {activeTab === 'practice' && (
          <LivePracticeView
            settings={settings}
            backendOnline={backendOnline}
            initialQuestion={practiceQuestion}
            onOpenOcr={handleOpenOcr}
            onSendToCoding={(statement, lang, code) => {
              setCodingSeed({ statement, language: lang, code });
              setActiveTab('coding');
            }}
            onHistoryAdded={() => refreshHistory(backendOnline)}
          />
        )}

        {activeTab === 'technical' && (
          <TechnicalOopView
            onPracticeQuestion={(q) => {
              setPracticeQuestion(q);
              setActiveTab('practice');
            }}
          />
        )}

        {activeTab === 'coding' && (
          <CodingWorkspaceView
            settings={settings}
            backendOnline={backendOnline}
            initialProblem={codingSeed}
            onOpenOcr={handleOpenOcr}
            onHistoryAdded={() => refreshHistory(backendOnline)}
          />
        )}

        {activeTab === 'mock' && (
          <MockInterviewView
            settings={settings}
            backendOnline={backendOnline}
            onHistoryAdded={() => refreshHistory(backendOnline)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            onDeleteEntry={handleDeleteEntry}
            onClearAll={handleClearAll}
            onReopenQuestion={(q) => {
              setPracticeQuestion(q);
              setActiveTab('practice');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onClearHistory={handleClearAll}
          />
        )}
      </main>

      <ScreenOcrModal
        isOpen={ocrOpen}
        onClose={() => setOcrOpen(false)}
        onApplyText={(text) => {
          setPracticeQuestion(text);
          setActiveTab('practice');
        }}
        onSendToCoding={(statement, lang) => {
          setCodingSeed({ statement, language: lang });
          setActiveTab('coding');
        }}
      />
    </div>
  );
}
