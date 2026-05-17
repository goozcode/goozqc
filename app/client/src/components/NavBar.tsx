export type Tab = 'dashboard' | 'runs' | 'flags' | 'trigger' | 'corrections' | 'patches' | 'config';

const tabs: { id: Tab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'runs', label: 'Run History' },
  { id: 'flags', label: 'Flags' },
  { id: 'trigger', label: 'Trigger' },
  { id: 'corrections', label: 'Corrections' },
  { id: 'patches', label: 'Patches' },
  { id: 'config', label: 'Event Config' },
];

export function NavBar({ active, onSelect }: { active: Tab; onSelect: (t: Tab) => void }) {
  return (
    <nav className="bg-slate-900 text-white px-6 py-0 flex items-center gap-1">
      <span className="text-sm font-semibold text-slate-300 mr-4 py-3">Cvent QA</span>
      {tabs.map(t => (
        <button
          key={t.id}
          onClick={() => onSelect(t.id)}
          className={`px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
            active === t.id
              ? 'border-white text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
