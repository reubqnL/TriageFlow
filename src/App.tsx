import {
  ArrowRight,
  ArrowUpRight,
  CheckCheck,
  ChevronRight,
  CircleHelp,
  FileCheck2,
  History,
  Inbox,
  Leaf,
  LoaderCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Profile, ProfileId, TriageRun } from '../shared/schema';
import { api } from './api';
import AboutDialog from './components/AboutDialog';
import Composer from './components/Composer';
import ReplyPanel from './components/ReplyPanel';
import Sidebar from './components/Sidebar';
import TracePanel from './components/TracePanel';
const shortLabels = {
  PROPOSE_SLOTS: 'Booking request',
  REQUEST_DETAILS: 'Needs more details',
  ESCALATE_TO_HUMAN: 'Human review',
  ANSWER_FROM_RULES: 'Rules-based answer',
};
type View = 'workspace' | 'history' | 'rules';
export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState<ProfileId>('dental');
  const [message, setMessage] = useState('');
  const [runs, setRuns] = useState<TriageRun[]>([]);
  const [run, setRun] = useState<TriageRun | null>(null);
  const [draft, setDraft] = useState('');
  const [view, setView] = useState<View>('workspace');
  const [busy, setBusy] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [ack, setAck] = useState(false);
  const [help, setHelp] = useState(false);
  const [mode, setMode] = useState('rules');
  const requestGeneration = useRef(0);
  const profile = profiles.find((p) => p.id === profileId);
  async function load() {
    setLoading(true);
    setError('');
    try {
      const [p, r, health] = await Promise.all([
        api<Profile[]>('/profiles'),
        api<TriageRun[]>('/runs'),
        api<{ mode: string }>('/health'),
      ]);
      setProfiles(p);
      setRuns(r);
      setMode(health.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the workspace.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  function reset(id: ProfileId = profileId) {
    requestGeneration.current++;
    setProfileId(id);
    setRun(null);
    setMessage('');
    setDraft('');
    setAck(false);
    setError('');
    setNotice('');
    setView('workspace');
    setBusy(false);
  }
  function openRun(item: TriageRun) {
    requestGeneration.current++;
    setRun(item);
    setProfileId(item.profileId);
    setMessage(item.message);
    setDraft(item.draft);
    setAck(false);
    setError('');
    setNotice('');
    setView('workspace');
    setBusy(false);
  }
  async function analyze() {
    if (busy || message.trim().length < 3) return;
    const generation = ++requestGeneration.current;
    setBusy(true);
    setError('');
    setNotice('');
    setRun(null);
    setAck(false);
    try {
      const result = await api<TriageRun>('/triage', {
        method: 'POST',
        body: JSON.stringify({ profileId, message }),
      });
      setRuns((items) => [result, ...items].slice(0, 50));
      if (generation !== requestGeneration.current) return;
      setRun(result);
      setDraft(result.draft);
    } catch (err) {
      if (generation === requestGeneration.current)
        setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.');
    } finally {
      if (generation === requestGeneration.current) setBusy(false);
    }
  }
  async function review(decision: 'approve' | 'escalate') {
    if (!run || reviewing) return;
    const generation = requestGeneration.current;
    setReviewing(true);
    setError('');
    setNotice('');
    try {
      const updated = await api<TriageRun>(`/runs/${run.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ version: run.version, draft, decision, acknowledgeRisk: ack }),
      });
      setRuns((items) => items.map((item) => (item.id === updated.id ? updated : item)));
      if (generation !== requestGeneration.current) return;
      setRun(updated);
      setNotice(
        decision === 'approve'
          ? 'Reply approved and saved locally. Nothing has been sent to the customer.'
          : 'Marked for human follow-up locally. No external team has been notified.',
      );
    } catch (err) {
      if (generation === requestGeneration.current)
        setError(err instanceof Error ? err.message : 'Review failed.');
    } finally {
      setReviewing(false);
    }
  }
  const pending = runs.filter((item) => item.status === 'pending').length;
  return (
    <div className="shell">
      <Sidebar
        profile={profile}
        view={view}
        setView={setView}
        pending={pending}
        runCount={runs.length}
        setHelp={setHelp}
      />
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <ChevronRight size={13} />
            <span>
              {view === 'workspace'
                ? 'Agent workspace'
                : view === 'rules'
                  ? 'Business rules'
                  : 'Inquiry history'}
            </span>
          </div>
          <div className="topbar-right">
            <span className="demo-badge">
              <span className="status-dot" /> Local demo
            </span>
            <button
              className="icon-button"
              aria-label="About TriageFlow"
              onClick={() => setHelp(true)}
            >
              <CircleHelp size={18} />
            </button>
            <span className="user-avatar">You</span>
          </div>
        </header>
        <div className="page">
          <section className="page-heading">
            <div>
              <div className="eyebrow">
                <span /> YOUR FRONT DESK, REIMAGINED
              </div>
              <h1>
                {view === 'workspace'
                  ? 'A little less inbox. A lot more flow.'
                  : view === 'rules'
                    ? 'Good decisions start with clear rules.'
                    : 'Every inquiry. Every decision.'}
              </h1>
              <p>
                {view === 'workspace'
                  ? 'Turn customer inquiries into thoughtful, grounded next steps. You have the final say.'
                  : view === 'rules'
                    ? 'Approved policies your agent can use. No invented answers, no surprises.'
                    : 'A local audit trail of your agent’s work and your team’s review.'}
              </p>
            </div>
            <button className="button secondary new-inquiry" onClick={() => reset()}>
              <Plus size={16} />
              New inquiry
            </button>
          </section>
          {error && (
            <div className="alert error" role="alert">
              <ShieldAlert size={18} />
              <span>{error}</span>
              <button onClick={() => void load()}>
                <RefreshCw size={14} /> Reload
              </button>
              <button aria-label="Dismiss error" onClick={() => setError('')}>
                <X size={15} />
              </button>
            </div>
          )}
          {notice && (
            <div className="alert success" role="status">
              <CheckCheck size={18} />
              {notice}
            </div>
          )}
          <div className="stats">
            <div>
              <span className="stat-icon green">
                <Inbox size={19} />
              </span>
              <span>
                <strong>{runs.length.toString().padStart(2, '0')}</strong>
                <small>Inquiries triaged</small>
              </span>
              <span className="stat-detail">Last 50 in this workspace</span>
            </div>
            <div>
              <span className="stat-icon amber">
                <ShieldCheck size={19} />
              </span>
              <span>
                <strong>
                  {runs
                    .filter((r) => r.requiresApproval)
                    .length.toString()
                    .padStart(2, '0')}
                </strong>
                <small>Flagged for human review</small>
              </span>
            </div>
            <div>
              <span className="stat-icon lavender">
                <FileCheck2 size={19} />
              </span>
              <span>
                <strong>
                  {runs
                    .filter((r) => r.status === 'approved')
                    .length.toString()
                    .padStart(2, '0')}
                </strong>
                <small>Replies approved</small>
              </span>
              <span className="stat-detail">Human in the loop</span>
            </div>
          </div>
          {loading ? (
            <div className="loading-page">
              <LoaderCircle className="spin" /> Preparing your workspace…
            </div>
          ) : !profile ? (
            <div className="empty-panel">
              <h2>Let’s reconnect.</h2>
              <p>The API is unavailable. Check the server and reload.</p>
              <button className="button primary" onClick={() => void load()}>
                Try again
              </button>
            </div>
          ) : view === 'workspace' ? (
            <>
              <div className="workspace-grid">
                <Composer
                  profile={profile}
                  profiles={profiles}
                  profileId={profileId}
                  busy={busy}
                  reviewing={reviewing}
                  reset={reset}
                  message={message}
                  onMessageChange={(value) => {
                    setMessage(value);
                    setRun(null);
                    setNotice('');
                  }}
                  analyze={analyze}
                  setView={setView}
                  mode={mode}
                />
                <TracePanel run={run} busy={busy} profile={profile} setView={setView} />
              </div>
              <ReplyPanel
                run={run}
                draft={draft}
                setDraft={setDraft}
                reviewing={reviewing}
                ack={ack}
                setAck={setAck}
                review={review}
              />
            </>
          ) : view === 'rules' ? (
            <section className="card rules-page">
              <div className="card-heading">
                <h2>Approved business rulebook</h2>
                <select
                  aria-label="Rulebook profile"
                  value={profileId}
                  onChange={(e) => {
                    setProfileId(e.target.value as ProfileId);
                    setRun(null);
                  }}
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rulebook-intro">
                <span className="business-avatar">{profile.initials}</span>
                <div>
                  <h3>{profile.business}</h3>
                  <p>{profile.description} · Europe/London · GBP</p>
                </div>
                <span className="tag green-tag">Version 1 · Demo policies</span>
              </div>
              <div className="rulebook-grid">
                {profile.rules.map((rule) => (
                  <article className="rulebook-rule" key={rule.id}>
                    <div>
                      <span className="tag">{rule.id}</span>
                      <span>{rule.category}</span>
                    </div>
                    <h3>{rule.label}</h3>
                    <p>{rule.text}</p>
                  </article>
                ))}
              </div>
              <div className="rulebook-note">
                <ShieldCheck size={18} />
                These fictional policies are versioned in shared/profiles.ts. Business owners must
                verify them before real-world use.
              </div>
            </section>
          ) : (
            <section className="card history-page">
              <div className="card-heading">
                <h2>
                  Recent inquiries <span className="tag">{runs.length}</span>
                </h2>
                <button className="text-button" onClick={() => void load()}>
                  <RefreshCw size={14} />
                  Refresh
                </button>
              </div>
              {runs.length === 0 ? (
                <div className="empty-panel">
                  <History size={32} />
                  <h3>A clean slate.</h3>
                  <p>Your first triaged inquiry will appear here.</p>
                  <button className="button primary" onClick={() => reset()}>
                    Triage your first inquiry <ArrowRight size={15} />
                  </button>
                </div>
              ) : (
                <div className="history-list">
                  {runs.map((item) => (
                    <button className="history-row" key={item.id} onClick={() => openRun(item)}>
                      <span className="history-icon">
                        <MessageSquare size={19} />
                      </span>
                      <span className="history-message">
                        <strong>{item.message}</strong>
                        <small>
                          {profiles.find((p) => p.id === item.profileId)?.business} ·{' '}
                          {new Date(item.createdAt).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </small>
                      </span>
                      <span className={`tag ${item.requiresApproval ? 'amber-tag' : 'green-tag'}`}>
                        {shortLabels[item.action]}
                      </span>
                      <span className="history-status">{item.status}</span>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
          <footer className="footer">
            <span>
              <Leaf size={14} /> Thoughtful automation. Human connection.
            </span>
            <span>
              TriageFlow <span className="footer-dot">·</span> Hackathon edition 2026{' '}
              <span className="footer-dot">·</span>
              <button onClick={() => setHelp(true)}>
                About this demo <ArrowUpRight size={11} />
              </button>
            </span>
          </footer>
        </div>
      </main>
      {help && <AboutDialog onClose={() => setHelp(false)} />}
    </div>
  );
}
