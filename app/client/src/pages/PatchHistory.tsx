import { useEffect, useState } from 'react';
import type { PatchHistory } from '../types';
import { Spinner } from '../components/Spinner';
import { EmptyState } from '../components/EmptyState';

function fmt(iso: string) {
  return new Date(iso).toLocaleString();
}

export function PatchHistoryPage() {
  const [patches, setPatches] = useState<PatchHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch('/api/patches')
      .then(r => r.json())
      .then(data => { setPatches(data); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Patch History</h2>
      {patches.length === 0 ? (
        <EmptyState
          icon="🩹"
          title="No patches yet"
          body="Hard fails trigger AI repair via the orchestrator. Run Tier 1 against a broken site to generate a patch."
        />
      ) : (
        <div className="space-y-4">
          {patches.map(p => {
            const isOpen = expanded.has(p.patchId);
            return (
              <div key={p.patchId} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-slate-700">
                        v{p.versionBefore} → v{p.versionAfter}
                      </span>
                      <span className="text-xs text-slate-400">{fmt(p.timestamp)}</span>
                    </div>
                    <p className="text-xs text-slate-500">{p.specPath}</p>
                    <p className="text-sm text-slate-700">{p.diffSummary}</p>
                    <p className="text-xs text-amber-700">
                      Trigger: {p.triggerFailure.errorClass} — {p.triggerFailure.message}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const next = new Set(expanded);
                      isOpen ? next.delete(p.patchId) : next.add(p.patchId);
                      setExpanded(next);
                    }}
                    className="text-xs text-slate-400 hover:text-slate-600 shrink-0"
                  >
                    {isOpen ? 'Hide reasoning ▲' : 'Show reasoning ▼'}
                  </button>
                </div>
                {isOpen && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <p className="text-xs text-slate-500 font-medium mb-1">AI Reasoning</p>
                    <p className="text-sm text-slate-600 whitespace-pre-wrap">{p.aiReasoning}</p>
                    <p className="text-xs text-slate-400 mt-2">Model: {p.claudeModel}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
