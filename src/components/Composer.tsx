import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  LoaderCircle,
  MessageSquare,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Profile, ProfileId } from '../../shared/schema';
export default function Composer({
  profile,
  profiles,
  profileId,
  busy,
  reviewing,
  reset,
  message,
  onMessageChange,
  analyze,
  setView,
  mode,
}: {
  profile: Profile;
  profiles: Profile[];
  profileId: ProfileId;
  busy: boolean;
  reviewing: boolean;
  reset: (id: ProfileId) => void;
  message: string;
  onMessageChange: (message: string) => void;
  analyze: () => Promise<void>;
  setView: (view: 'rules') => void;
  mode: string;
}) {
  return (
    <section className="card compose-card">
      <div className="card-heading">
        <div className="section-title">
          <span className="step-label">01</span>
          <h2>The inquiry</h2>
        </div>
        <span className="tiny-label">START HERE</span>
      </div>
      <div className="compose-body">
        <label className="field-label" htmlFor="profile">
          Business profile <Settings2 size={13} />
        </label>
        <div className="select-wrap">
          <span className="select-icon">{profile.initials}</span>
          <select
            id="profile"
            value={profileId}
            disabled={busy || reviewing}
            onChange={(e) => reset(e.target.value as ProfileId)}
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.business}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </div>
        <p className="field-hint">Uses this business’s approved policies and FAQs.</p>
        <div className="sample-heading">
          <span className="field-label">Give it a try</span>
          <span>Choose a sample inquiry</span>
        </div>
        <div className="sample-buttons">
          {profile.samples.map((sample, i) => (
            <button
              key={sample.label}
              disabled={busy || reviewing}
              className={message === sample.message ? 'sample selected' : 'sample'}
              onClick={() => {
                onMessageChange(sample.message);
              }}
            >
              {i === 0 ? (
                <MessageSquare size={13} />
              ) : i === 1 ? (
                <Activity size={13} />
              ) : (
                <ShieldAlert size={13} />
              )}{' '}
              {sample.label}
            </button>
          ))}
        </div>
        <label htmlFor="message" className="field-label message-label">
          Customer message <span>or write your own</span>
        </label>
        <textarea
          id="message"
          className="message-input"
          value={message}
          maxLength={4000}
          disabled={busy || reviewing}
          onChange={(e) => {
            onMessageChange(e.target.value);
          }}
          placeholder={
            '“Hi! I’m looking to book an appointment.\nCould you help me with availability and pricing?”'
          }
        />
        <div className="input-footer">
          <span>
            <ShieldCheck size={12} /> Please use fictional customer data.
          </span>
          <span>{message.length.toLocaleString()} / 4,000</span>
        </div>
        <button
          className="button primary analyze-button"
          disabled={busy || reviewing || message.trim().length < 3}
          onClick={() => void analyze()}
        >
          {busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}{' '}
          {busy ? 'Working through the inquiry…' : 'Triage inquiry'}
          {!busy && <ArrowRight size={16} />}
        </button>
        <div className="local-mode">
          <span className="status-dot" />
          {mode === 'rules' ? 'Rules-first mode' : 'LLM-assisted mode'}
          <span>·</span>
          {mode === 'rules' ? 'Works without an API key' : 'Business rules always take priority'}
        </div>
      </div>
      <div className="rules-peek">
        <div>
          <BookOpen size={16} />
          <strong>Grounded in your business</strong>
          <span>{profile.rules.length} active rules</span>
        </div>
        <p>Approved hours, pricing, booking policies, and safety rules.</p>
        <button onClick={() => setView('rules')}>
          View business rules <ArrowUpRight size={13} />
        </button>
      </div>
    </section>
  );
}
