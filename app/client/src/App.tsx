import { useState } from 'react';
import { NavBar, type Tab } from './components/NavBar';
import { Dashboard } from './pages/Dashboard';
import { RunHistory } from './pages/RunHistory';
import { FlagsView } from './pages/FlagsView';
import { TriggerControls } from './pages/TriggerControls';
import { CorrectionBrowser } from './pages/CorrectionBrowser';
import { PatchHistoryPage } from './pages/PatchHistory';
import { EventConfig } from './pages/EventConfig';

export function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [selectedRunId, setSelectedRunId] = useState<string | undefined>();

  const navigateTo = (t: Tab) => setTab(t);

  const handleSelectRun = (runId: string, dest: Tab) => {
    setSelectedRunId(runId);
    setTab(dest);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <NavBar active={tab} onSelect={t => { setTab(t); }} />
      <main className="flex-1">
        {tab === 'dashboard' && <Dashboard onNavigate={navigateTo} />}
        {tab === 'runs' && <RunHistory onSelectRun={handleSelectRun} />}
        {tab === 'flags' && <FlagsView runId={selectedRunId} />}
        {tab === 'trigger' && <TriggerControls />}
        {tab === 'corrections' && <CorrectionBrowser />}
        {tab === 'patches' && <PatchHistoryPage />}
        {tab === 'config' && <EventConfig />}
      </main>
    </div>
  );
}
