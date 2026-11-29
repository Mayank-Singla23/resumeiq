import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Award, FileSearch, Gauge, Layers, Sparkles, TrendingUp } from 'lucide-react';
import { analysisApi, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import { Alert, Card, CardTitle, EmptyState, PageHeader, ScoreBadge } from '../components/ui';
import { average, formatDate } from '../utils/format';

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card-hover group rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500 transition duration-300 group-hover:scale-110 group-hover:bg-brand-100">
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

const newAnalysisLink = (
  <Link
    to="/analyze"
    className="inline-flex items-center gap-2 btn-glow rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm"
  >
    <Sparkles size={16} />
    Start new analysis
  </Link>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    analysisApi.list()
      .then(setAnalyses)
      .catch((requestError) => setError(getErrorMessage(requestError, 'Could not load your analyses.')))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const latest = analyses[0];
    return {
      total: analyses.length,
      averageCompatibility: average(analyses.map((item) => item.compatibilityScore)),
      best: analyses.length ? Math.max(...analyses.map((item) => item.compatibilityScore)) : 0,
      latestAts: latest ? latest.atsScore : 0,
    };
  }, [analyses]);

  // Oldest first, last 10 runs, for the trend chart.
  const trend = useMemo(() => [...analyses].reverse().slice(-10).map((item, index) => ({
    name: `#${index + 1}`,
    title: item.jobTitle,
    'Job compatibility': item.compatibilityScore,
    'Estimated ATS': item.atsScore,
    'Skill match': item.skillMatchPercentage,
  })), [analyses]);

  const firstName = user?.name?.split(' ')[0] || 'there';

  if (loading) {
    return <div className="flex justify-center py-24"><Spinner label="Loading your dashboard" /></div>;
  }

  return (
    <>
      <PageHeader
        title={`Welcome, ${firstName}`}
        subtitle="See how your resume fits each job, and what to improve next."
        action={newAnalysisLink}
      />

      {error && <div className="mb-6"><Alert>{error}</Alert></div>}

      {!error && analyses.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No analyses yet"
          body="Upload your resume and paste a job description. You will get three scores, your matched and missing skills, and suggestions to improve."
          action={newAnalysisLink}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Layers} label="Analyses run" value={stats.total} hint="Saved to your account" />
            <StatCard icon={Gauge} label="Average compatibility" value={stats.averageCompatibility} hint="Across all your analyses" />
            <StatCard icon={Award} label="Best compatibility" value={stats.best} hint="Your strongest job match" />
            <StatCard icon={TrendingUp} label="Latest ATS estimate" value={stats.latestAts} hint="From your most recent run" />
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardTitle icon={TrendingUp} hint="Your last 10 analyses, oldest to newest.">Score overview</CardTitle>
              {trend.length < 2 ? (
                <p className="py-12 text-center text-sm text-slate-500">Run one more analysis to see how your scores change.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="4 4" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--chart-text)' }} tickLine={false} axisLine={{ stroke: 'var(--chart-grid)' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--chart-text)' }} tickLine={false} axisLine={false} />
                      <Tooltip
                        labelFormatter={(label, payload) => payload?.[0]?.payload?.title || label}
                        contentStyle={{ borderRadius: 12, border: '1px solid var(--chart-grid)', background: 'var(--color-surface)', color: 'var(--chart-strong)', fontSize: 12 }}
                      />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                      <Line type="monotone" dataKey="Job compatibility" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="Estimated ATS" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="Skill match" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-2">
              <div className="flex items-start justify-between">
                <CardTitle icon={FileSearch}>Recent analyses</CardTitle>
                <Link to="/history" className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>
              </div>
              <ul className="-mx-2 divide-y divide-slate-100">
                {analyses.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <Link to={`/results/${item.id}`} className="group flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50">
                      <ScoreBadge score={item.compatibilityScore} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{item.jobTitle}</p>
                        <p className="truncate text-xs text-slate-500">{formatDate(item.createdAt)} · {item.resumeFileName}</p>
                      </div>
                      <ArrowRight size={16} className="shrink-0 text-slate-400 transition duration-200 group-hover:translate-x-1 group-hover:text-brand-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <p className="text-xs text-slate-500">
            Scores are estimates calculated by ResumeIQ. They are not results from any employer's applicant tracking system.
          </p>
        </div>
      )}
    </>
  );
}
