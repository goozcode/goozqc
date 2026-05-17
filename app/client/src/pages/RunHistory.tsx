import { useEffect, useState } from 'react';
import type { RunSummary } from '../types';
import { ResultBadge } from '../components/Badge';
import { Spinner } from '../components/Spinner';
import { EmptyState } from '../components/EmptyState';
import type { Tab } from '../components/NavBar';

function fmt(iso: string) {
  return new Date(iso).toLocaleString();
}

export function RunHistory({ onSelectRun }: { onSelectRun: (runId: string, tab: Tab) => void }) {
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/runs')
      .then(r => r.json())
      .then(data => { setRuns(data); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (runs.length === 0) return (
    <div className="p-6">
      <EmptyState icon="🏃" title="No runs yet" body="Use the Trigger tab to run Tier 1." />
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Run History</h2>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
            <tr>
              <th className="px-4 py-3 text-left">Timestamp</th>
              <th className="px-4 py-3 text-left">Result</th>
              <th className="px-4 py-3 text-left">Spec</th>
              <th className="px-4 py-3 text-left">Duration</th>
              <th className="px-4 py-3 text-left">Failures</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {runs.map(r => (
              <tr
                key={r.runId}
                className="hover:bg-slate-50 cursor-pointer"
                onClick={() => onSelectRun(r.runId, 'flags')}
              >
                <td className="px-4 py-3 text-slate-700 font-mono text-xs">{fmt(r.timestamp)}</td>
                <td className="px-4 py-3"><ResultBadge value={r.resultClass} /></td>
                <td className="px-4 py-3 text-slate-600">v{r.specVersion}</td>
                <td className="px-4 py-3 text-slate-600">{r.durationMs > 0 ? `${(r.durationMs / 1000).toFixed(1)}s` : '—'}</td>
                <td className="px-4 py-3 text-slate-600">
                  {r.assertionFailureCount > 0
                    ? <span className="text-amber-700 font-medium">{r.assertionFailureCount}</span>
                    : <span className="text-emerald-600">0</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
