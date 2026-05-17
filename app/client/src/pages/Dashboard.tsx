import { useEffect, useState } from 'react';
import type { RunStatus, SemanticReviewResult, SourceOfTruth } from '../types';
import { ResultBadge, SeverityBadge } from '../components/Badge';
import { Spinner } from '../components/Spinner';
import type { Tab } from '../components/NavBar';

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function Dashboard({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const [run, setRun] = useState<RunStatus | null>(null);
  const [sot, setSot] = useState<SourceOfTruth | null>(null);
  const [review, setReview] = useState<SemanticReviewResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/runs/latest').then(r => r.ok ? r.json() : null),
      fetch('/api/events/aes-june-2026/sot').then(r => r.ok ? r.json() : null),
      fetch('/api/reviews/latest').then(r => r.ok ? r.json() : null),
    ]).then(([r, s, rv]) => {
      setRun(r);
      setSot(s);
      setReview(rv);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  const criticalCount = review?.findings.filter(f => f.severity === 'critical').length ?? 0;
  const warningCount = review?.findings.filter(f => f.severity === 'warning').length ?? 0;
  const infoCount = review?.findings.filter(f => f.severity === 'info').length ?? 0;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {sot && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-xl font-semibold text-slate-900">{sot.eventName}</h2>
          <p className="text-sm text-slate-500 mt-1">
            {sot.dates.start} → {sot.dates.end} · {sot.location.venue}, {sot.location.city} {sot.location.state}
          </p>
          <p className="text-sm text-slate-500 mt-0.5">
            Contact: {sot.contact.mailboxName} · {sot.contact.mailtoLink}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide mb-3">Last Tier 1 Run</h3>
          {run ? (
            <div className="space-y-2">
              <ResultBadge value={run.resultClass} />
              <div className="text-sm text-slate-600 space-y-1 mt-2">
                <div><span className="text-slate-400">Time:</span> {timeAgo(run.timestamp)}</div>
                <div><span className="text-slate-400">Duration:</span> {run.durationMs > 0 ? `${(run.durationMs / 1000).toFixed(1)}s` : '—'}</div>
                <div><span className="text-slate-400">Spec:</span> v{run.specVersion}</div>
                {run.assertionFailures.length > 0 && (
                  <div><span className="text-slate-400">Failures:</span> {run.assertionFailures.length}</div>
                )}
              </div>
              <button
                onClick={() => onNavigate('flags')}
                className="mt-2 text-xs text-sky-600 hover:underline"
              >
                View flags →
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No runs yet. Use the Trigger tab to run Tier 1.</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide mb-3">Last Tier 2 Review</h3>
          {review ? (
            <div className="space-y-2">
              <div className="flex gap-2 flex-wrap">
                {criticalCount > 0 && <SeverityBadge value="critical" />}
                {warningCount > 0 && <SeverityBadge value="warning" />}
                {infoCount > 0 && <SeverityBadge value="info" />}
                {review.findings.length === 0 && <span className="text-sm text-emerald-600 font-medium">✅ No findings</span>}
              </div>
              <div className="text-sm text-slate-600 space-y-1 mt-2">
                <div><span className="text-slate-400">Critical:</span> {criticalCount}</div>
                <div><span className="text-slate-400">Warnings:</span> {warningCount}</div>
                <div><span className="text-slate-400">Info:</span> {infoCount}</div>
                <div><span className="text-slate-400">Model:</span> {review.claudeModel}</div>
              </div>
              <button
                onClick={() => onNavigate('flags')}
                className="mt-2 text-xs text-sky-600 hover:underline"
              >
                View findings →
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No semantic reviews yet. Use Trigger → Run Tier 2.</p>
          )}
        </div>
      </div>
    </div>
  );
}
