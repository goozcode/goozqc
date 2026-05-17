import { useState, useEffect, useRef } from 'react';
import type { CorrectionRecord } from '../types';
import { SeverityBadge, CategoryPill } from '../components/Badge';
import { Spinner } from '../components/Spinner';
import { EmptyState } from '../components/EmptyState';

const CATEGORIES = ['verbiage', 'date', 'logic', 'layout', 'data', 'branding', 'other'];
const SEVERITIES = ['critical', 'warning', 'info'];

export function CorrectionBrowser() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const [results, setResults] = useState<CorrectionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (category) params.set('category', category);
      if (severity) params.set('severity', severity);
      params.set('limit', '50');

      setLoading(true);
      fetch(`/api/corrections/search?${params}`)
        .then(r => r.json())
        .then(data => {
          setResults(data);
          setSearched(true);
          setLoading(false);
        });
    }, 300);
  }, [query, category, severity]);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Correction History</h2>

      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          type="text"
          placeholder="Search corrections…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="flex-1 min-w-48 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
        />
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none"
        >
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={severity}
          onChange={e => setSeverity(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none"
        >
          <option value="">All severities</option>
          {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading && <div className="flex justify-center py-12"><Spinner size="lg" /></div>}

      {!loading && searched && results.length === 0 && (
        <EmptyState
          icon="📚"
          title="No corrections found"
          body="Run the ingestion pipeline (normalize.py → enrich.ts → embed.ts) to populate the corpus, or try a different search."
        />
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">{results.length} result(s)</p>
          {results.map(r => (
            <div key={r.correctionId} className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex gap-2 flex-wrap mb-2">
                <SeverityBadge value={r.severity} />
                <CategoryPill value={r.category} />
                <span className="text-xs text-slate-500 self-center">{r.page}{r.section ? ` › ${r.section}` : ''}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Original</p>
                  <p className="text-slate-600 line-through">{r.originalText || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Corrected</p>
                  <p className="text-emerald-700 font-medium">{r.correctedText || '—'}</p>
                </div>
              </div>
              {r.rationale && (
                <p className="mt-2 text-xs text-slate-500 italic">{r.rationale}</p>
              )}
              {r.tags?.length > 0 && (
                <div className="mt-2 flex gap-1 flex-wrap">
                  {r.tags.map(t => (
                    <span key={t} className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{t}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
