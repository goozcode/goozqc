import { useEffect, useState } from 'react';
import type { RunStatus, SemanticReviewResult } from '../types';
import { ResultBadge, SeverityBadge, CategoryPill } from '../components/Badge';
import { Spinner } from '../components/Spinner';
import { EmptyState } from '../components/EmptyState';

export function FlagsView({ runId }: { runId?: string }) {
  const [run, setRun] = useState<RunStatus | null>(null);
  const [review, setReview] = useState<SemanticReviewResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const runUrl = runId ? `/api/runs/${runId}` : '/api/runs/latest';
    Promise.all([
      fetch(runUrl).then(r => r.ok ? r.json() : null),
      fetch('/api/reviews/latest').then(r => r.ok ? r.json() : null),
    ]).then(([r, rv]) => {
      setRun(r);
      setReview(rv);
      setLoading(false);
    });
  }, [runId]);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-8">
      {run && (
        <div className="flex items-center gap-3">
          <ResultBadge value={run.resultClass} />
          <span className="text-sm text-slate-500">v{run.specVersion} · {(run.durationMs / 1000).toFixed(1)}s</span>
        </div>
      )}

      {/* Tier 1 Assertion Failures */}
      <section>
        <h2 className="text-base font-semibold text-slate-800 mb-3">Tier 1 — Assertion Failures</h2>
        {(!run || run.assertionFailures.length === 0) ? (
          <EmptyState icon="✅" title="No assertion failures" />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Page</th>
                  <th className="px-4 py-3 text-left">Expected</th>
                  <th className="px-4 py-3 text-left">Actual</th>
                  <th className="px-4 py-3 text-left">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {run.assertionFailures.map(f => (
                  <tr key={f.id} className="align-top">
                    <td className="px-4 py-3"><CategoryPill value={f.category} /></td>
                    <td className="px-4 py-3 text-slate-600">{f.page}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs break-words">{f.expected || '—'}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs break-words">{f.actual || '—'}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs break-words text-xs">{f.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tier 2 Semantic Findings */}
      <section>
        <h2 className="text-base font-semibold text-slate-800 mb-3">Tier 2 — Semantic Findings</h2>
        {(!review || review.findings.length === 0) ? (
          <EmptyState icon="🔍" title="No semantic findings" body="Run Tier 2 from the Trigger tab to perform a semantic review." />
        ) : (
          <div className="space-y-3">
            {[...review.findings]
              .sort((a, b) => {
                const order = { critical: 0, warning: 1, info: 2 };
                return order[a.severity] - order[b.severity];
              })
              .map(f => (
                <div key={f.id} className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start gap-3 flex-wrap">
                    <SeverityBadge value={f.severity} />
                    <CategoryPill value={f.category} />
                    <span className="text-sm text-slate-500">{f.page}</span>
                    <span className="ml-auto text-xs text-slate-400">
                      {Math.round(f.confidence * 100)}% confidence
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-800">{f.description}</p>
                  {f.suggestedFix && (
                    <p className="mt-1 text-xs text-slate-500 italic">Fix: {f.suggestedFix}</p>
                  )}
                  {f.priorArtCitations.length > 0 && (
                    <p className="mt-2 text-xs text-sky-600">
                      📚 {f.priorArtCitations.length} prior correction(s) cited
                    </p>
                  )}
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
