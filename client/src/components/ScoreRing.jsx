import { scoreColor } from '../utils/format';

export default function ScoreRing({ score, label, caption, suffix = '', color }) {
  const value = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  const stroke = color || scoreColor(value);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <svg width="124" height="124" viewBox="0 0 140 140" role="img" aria-label={`${label}: ${value}${suffix || ' out of 100'}`} className="shrink-0">
        <circle cx="70" cy="70" r={radius} strokeWidth="12" fill="none" className="stroke-slate-200" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          stroke={stroke}
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 70 70)"
          className="ring-draw"
          style={{ '--ring-full': circumference, '--ring-offset': offset }}
        />
        <text x="70" y="68" textAnchor="middle" fontSize="30" fontWeight="800" className="fill-slate-900">{value}{suffix}</text>
        <text x="70" y="88" textAnchor="middle" fontSize="11" className="fill-slate-500">{suffix ? 'matched' : 'out of 100'}</text>
      </svg>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-base font-bold text-slate-900">{caption}</p>
      </div>
    </div>
  );
}
