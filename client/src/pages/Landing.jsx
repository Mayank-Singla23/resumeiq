import { Link } from 'react-router-dom';
import { useState } from 'react';
import {
  ArrowRight, BarChart3, Briefcase, CircleCheck, FileText, FlaskConical, History, Menu, Shield,
  ShieldCheck, Sparkles, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import Reveal from '../components/Reveal';
import ThemeToggle from '../components/ThemeToggle';

const steps = [
  { icon: FileText, title: 'Upload your resume', body: 'Add a PDF or DOCX file. The server reads the text and never saves the file.' },
  { icon: Briefcase, title: 'Add the job description', body: 'Upload the posting as a file or paste it. ResumeIQ compares the two documents.' },
  { icon: BarChart3, title: 'Read your report', body: 'See your scores, matched and missing skills, and clear steps to improve.' },
];

const features = [
  { icon: BarChart3, title: 'Scores you can check', body: 'Job compatibility, estimated ATS compatibility and skill match come from a fixed formula shown on every report.' },
  { icon: ShieldCheck, title: 'Skill evidence check', body: 'Finds which matched skills you only list and which you prove in a project or experience line.' },
  { icon: FlaskConical, title: 'What-if simulator', body: 'Tick the skills you plan to learn and watch how your scores would change.' },
  { icon: Sparkles, title: 'Honest AI feedback', body: 'Gemini rewrites what you already have and explains each gap. It is told never to invent skills or experience.' },
  { icon: History, title: 'History and comparison', body: 'Every analysis is saved to your account. Compare two jobs side by side.' },
  { icon: Shield, title: 'Private by account', body: 'Passwords are hashed and nobody else can open your reports.' },
];

function PreviewBar({ label, value, color }) {
  return (
    <div>
      <div className="flex justify-between text-xs font-medium text-slate-600">
        <span>{label}</span>
        <span className="font-bold text-slate-900">{value}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`bar-grow h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const primary = user ? '/dashboard' : '/signup';

  return (
    <div className="min-h-screen bg-canvas text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-surface/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#how" className="transition hover:text-brand-700">How it works</a>
            <a href="#features" className="transition hover:text-brand-700">Features</a>
            {!user && <Link to="/login" className="transition hover:text-brand-700">Log in</Link>}
            <ThemeToggle />
            <Link to={primary} className="btn-glow rounded-xl px-4 py-2.5 font-semibold">
              {user ? 'Open dashboard' : 'Create account'}
            </Link>
          </nav>
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="animate-pop space-y-1 border-t border-slate-200 px-4 py-3 text-sm font-medium md:hidden">
            <a href="#how" className="block rounded-lg px-3 py-2 hover:bg-slate-50" onClick={() => setOpen(false)}>How it works</a>
            <a href="#features" className="block rounded-lg px-3 py-2 hover:bg-slate-50" onClick={() => setOpen(false)}>Features</a>
            {!user && <Link to="/login" className="block rounded-lg px-3 py-2 hover:bg-slate-50">Log in</Link>}
            <Link to={primary} className="block rounded-lg px-3 py-2 font-semibold text-brand-700 hover:bg-brand-50">
              {user ? 'Open dashboard' : 'Create account'}
            </Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <span className="glow-blob animate-float -left-24 top-10 h-80 w-80 bg-brand-400" />
        <span className="glow-blob animate-float right-0 top-40 h-96 w-96 bg-pink-400" style={{ animationDelay: '-3.5s' }} />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <Sparkles size={13} /> For students and job seekers
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.1]">
              Know how well your resume fits the job, <span className="text-gradient">before you apply.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Upload your resume and a job description. ResumeIQ compares them, shows the skills you match and miss,
              and tells you what to improve.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={primary} className="btn-glow group inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold">
                {user ? 'Go to dashboard' : 'Analyze my resume'}
                <ArrowRight size={16} className="transition duration-200 group-hover:translate-x-1" />
              </Link>
              <a href="#how" className="rounded-xl border border-slate-200 bg-surface px-6 py-3.5 text-sm font-semibold text-slate-700 transition duration-200 hover:-translate-y-0.5 hover:border-brand-300">
                See how it works
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {['Free to use', 'Files are never stored', 'Scores you can verify'].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CircleCheck size={16} className="text-emerald-600" /> {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Sample report preview */}
          <div className="animate-fade-up relative" style={{ animationDelay: '150ms' }}>
            <div className="animate-float rounded-3xl border border-slate-200 bg-surface p-6 shadow-2xl shadow-brand-500/10">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Sample report</p>
                  <p className="mt-0.5 text-base font-bold">Frontend Developer Intern</p>
                </div>
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">Example data</span>
              </div>
              <div className="mt-5 flex items-end gap-3">
                <p className="text-gradient text-6xl font-extrabold tracking-tight">74</p>
                <p className="pb-2 text-sm font-medium text-slate-500">job compatibility</p>
              </div>
              <div className="mt-5 space-y-3.5">
                <PreviewBar label="Skill match" value={67} color="bg-brand-500" />
                <PreviewBar label="Estimated ATS" value={71} color="bg-sky-500" />
                <PreviewBar label="Resume structure" value={100} color="bg-emerald-500" />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {['React', 'JavaScript', 'Git'].map((skill) => (
                  <span key={skill} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">{skill}</span>
                ))}
                {['TypeScript', 'Docker'].map((skill) => (
                  <span key={skill} className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 ring-1 ring-inset ring-rose-200">{skill}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-y border-slate-200 bg-surface py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-wider text-brand-500">How it works</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Three steps to a clearer resume</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.title} delay={index * 120}>
                  <article className="card-hover group h-full rounded-2xl border border-slate-200 bg-canvas p-6">
                    <div className="flex items-center justify-between">
                      <span className="bg-brand-gradient flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm transition duration-300 group-hover:scale-110 group-hover:rotate-3">
                        <Icon size={20} />
                      </span>
                      <span className="text-4xl font-extrabold text-slate-200">0{index + 1}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-bold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-wider text-brand-500">Features</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">More than a keyword counter</h2>
          <p className="mt-3 max-w-2xl text-slate-600">
            A general chatbot gives a different score each time you ask. ResumeIQ gives the same answer for the same
            documents, shows how it was calculated, and keeps track of your progress.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Reveal key={feature.title} delay={(index % 3) * 100}>
                <article className="card-hover group h-full rounded-2xl border border-slate-200 bg-surface p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 transition duration-300 group-hover:scale-110 group-hover:bg-brand-100">
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-4 font-bold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.body}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Call to action */}
      <section className="px-4 pb-20">
        <Reveal>
          <div className="bg-brand-gradient relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl px-8 py-12 text-white md:flex-row md:items-center">
            <span className="glow-blob -right-10 -top-10 h-56 w-56 bg-white/50" />
            <div className="relative">
              <h2 className="text-3xl font-extrabold">Ready to check your resume?</h2>
              <p className="mt-2 max-w-xl text-white/85">Create an account, upload your resume and one job description, and read your report.</p>
            </div>
            <Link
              to={primary}
              className="group relative inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-violet-700 shadow-lg transition duration-200 hover:-translate-y-0.5 hover:shadow-xl"
            >
              {user ? 'Open dashboard' : 'Create your account'}
              <ArrowRight size={16} className="transition duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-slate-200 bg-surface px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p>Scores are estimates calculated by ResumeIQ, not results from any employer's system.</p>
        </div>
      </footer>
    </div>
  );
}
