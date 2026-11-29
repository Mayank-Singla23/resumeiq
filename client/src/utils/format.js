export function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Tailwind classes for a small score badge.
export function scoreTone(score) {
  if (score >= 80) return 'text-emerald-700 bg-emerald-50';
  if (score >= 60) return 'text-brand-700 bg-brand-50';
  if (score >= 40) return 'text-amber-700 bg-amber-50';
  return 'text-rose-700 bg-rose-50';
}

// Hex colour for charts and rings, using the same bands as scoreTone.
export function scoreColor(score) {
  if (score >= 80) return '#059669';
  if (score >= 60) return '#7c3aed';
  if (score >= 40) return '#d97706';
  return '#e11d48';
}

export function scoreLabel(score) {
  if (score >= 80) return 'Strong';
  if (score >= 60) return 'Moderate';
  if (score >= 40) return 'Partial';
  return 'Low';
}

export function average(numbers) {
  if (!numbers.length) return 0;
  return Math.round(numbers.reduce((sum, value) => sum + value, 0) / numbers.length);
}
