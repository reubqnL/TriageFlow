import {
  ArrowDown,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  Layers3,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Profile, TriageRun } from '../../shared/schema';
const labels = {
  PROPOSE_SLOTS: 'Propose an appointment',
  REQUEST_DETAILS: 'Request more details',
  ESCALATE_TO_HUMAN: 'Escalate to a human',
  ANSWER_FROM_RULES: 'Answer from rules',
};
export default function TracePanel({
  run,
  busy,
  profile,
  setView,
}: {
  run: TriageRun | null;
  busy: boolean;
  profile: Profile;
  setView: (view: 'rules') => void;
}) {
  return (
    <section className="card decision-card" aria-live="polite">
      <div className="card-heading">
        <div className="section-title">
          <span className="step-label">02</span>
          <h2>Agent decision trace</h2>
        </div>
        <span className={`tag ${run ? 'green-tag' : ''}`}>
          <span className="status-dot" />
          {busy ? 'Analyzing' : run ? 'Analysis complete' : 'Ready when you are'}
        </span>
      </div>
      {!run ? (
        <div className="trace-empty">
          <div className={busy ? 'orb working' : 'orb'}>
            <Layers3 size={34} />
            <span className="orb-star">
              <Sparkles size={15} />
            </span>
          </div>
          <h3>{busy ? 'Connecting the dots.' : 'Every decision, out in the open.'}</h3>
          <p>
            {busy
              ? 'Checking the inquiry against approved rules and applying the safety gate.'
              : 'Add an inquiry to see how your agent thinks, which rules it checks, and what it recommends.'}
          </p>
          <div className="empty-steps">
            {['Understand', 'Check rules', 'Choose action', 'Safety check'].map((s, i) => (
              <div key={s}>
                <span>{i + 1}</span>
                {s}
                {i < 3 && <ChevronRight size={12} />}
              </div>
            ))}
          </div>
          <div className="no-magic">
            <ShieldCheck size={14} /> No black boxes. No invented policies.
          </div>
        </div>
      ) : (
        <div className="trace-content">
          <div className="classification">
            <span className="tag">{run.intent}</span>
            <span
              className={`tag ${run.urgency === 'high' ? 'red-tag' : run.urgency === 'medium' ? 'amber-tag' : 'green-tag'}`}
            >
              {run.urgency} urgency
            </span>
            <span className="confidence">
              {Math.round(run.confidence * 100)}% confidence{' '}
              <span title="Heuristic estimate, not a calibrated probability.">ⓘ</span>
            </span>
          </div>
          <ol className="trace-list">
            {run.trace.map((step, i) => (
              <li key={step.title}>
                <span className={`trace-node ${step.state}`}>
                  {step.state === 'pass' ? (
                    <Check size={14} />
                  ) : step.state === 'fallback' ? (
                    <RefreshCw size={13} />
                  ) : (
                    <ShieldAlert size={14} />
                  )}
                </span>
                <div>
                  <div className="trace-title">
                    <h3>{step.title}</h3>
                    <span>0{i + 1}</span>
                  </div>
                  <p>{step.detail}</p>
                  {step.ruleIds.length > 0 && (
                    <div className="rule-chips">
                      {step.ruleIds.map((id) => (
                        <button
                          key={id}
                          title={profile.rules.find((r) => r.id === id)?.text}
                          onClick={() => setView('rules')}
                        >
                          {id}
                          <ArrowUpRight size={10} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <div className={`decision-summary ${run.requiresApproval ? 'needs-review' : ''}`}>
            <span className="summary-icon">
              {run.requiresApproval ? <ShieldAlert size={21} /> : <CheckCheck size={21} />}
            </span>
            <div>
              <small>RECOMMENDED NEXT STEP</small>
              <strong>{labels[run.action]}</strong>
              <p>
                {run.requiresApproval
                  ? 'A human must review the flagged risks.'
                  : 'Grounded draft ready for your review.'}
              </p>
            </div>
            <ArrowDown size={18} />
          </div>
          <div className="trace-meta">
            <span>
              <Clock3 size={12} />
              {new Date(run.createdAt).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
            <span>
              {run.provider === 'rules'
                ? 'Deterministic engine'
                : run.provider === 'fallback'
                  ? 'Safe fallback engine'
                  : 'LLM + rules engine'}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
