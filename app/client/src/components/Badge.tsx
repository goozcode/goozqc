import type { ResultClass, Severity } from '../types';

const resultColors: Record<ResultClass, string> = {
  pass: 'bg-emerald-100 text-emerald-800',
  assertion_fail: 'bg-amber-100 text-amber-800',
  hard_fail: 'bg-red-100 text-red-800',
};

const resultLabels: Record<ResultClass, string> = {
  pass: '✅ Pass',
  assertion_fail: '⚠️ Assertion Fail',
  hard_fail: '🔴 Hard Fail',
};

const severityColors: Record<Severity, string> = {
  critical: 'bg-red-100 text-red-800',
  warning: 'bg-amber-100 text-amber-800',
  info: 'bg-sky-100 text-sky-800',
};

const severityIcons: Record<Severity, string> = {
  critical: '🔴',
  warning: '🟡',
  info: '🔵',
};

export function ResultBadge({ value }: { value: ResultClass }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${resultColors[value]}`}>
      {resultLabels[value]}
    </span>
  );
}

export function SeverityBadge({ value }: { value: Severity }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${severityColors[value]}`}>
      {severityIcons[value]} {value}
    </span>
  );
}

export function CategoryPill({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono bg-slate-100 text-slate-700">
      {value}
    </span>
  );
}
