import { ArrowUpRight, Check, LoaderCircle, Send, ShieldCheck } from 'lucide-react';
import type { TriageRun } from '../../shared/schema';
export default function ReplyPanel({
  run,
  draft,
  setDraft,
  reviewing,
  ack,
  setAck,
  review,
}: {
  run: TriageRun | null;
  draft: string;
  setDraft: (draft: string) => void;
  reviewing: boolean;
  ack: boolean;
  setAck: (ack: boolean) => void;
  review: (decision: 'approve' | 'escalate') => Promise<void>;
}) {
  return (
    <section className="card reply-card">
      <div className="card-heading">
        <div className="section-title">
          <span className="step-label">03</span>
          <h2>Reply & review</h2>
          <span className="desktop-hint">A thoughtful draft. A human final say.</span>
        </div>
        <span className="tiny-label">{run ? run.status.toUpperCase() : 'YOU’RE IN CONTROL'}</span>
      </div>
      {run ? (
        <div className="reply-body">
          <div className="reply-editor">
            <label htmlFor="draft" className="field-label">
              Customer reply <span>Editable before approval</span>
            </label>
            <textarea
              id="draft"
              value={draft}
              maxLength={6000}
              disabled={run.status !== 'pending' || reviewing}
              onChange={(e) => setDraft(e.target.value)}
            />
            <small>
              Human edits are not automatically revalidated against business rules. Check facts and
              safety advice before approval.
            </small>
          </div>
          <div className="review-panel">
            <div className="review-heading">
              <ShieldCheck size={19} />
              <h3>
                {run.status === 'pending'
                  ? 'The final check is yours.'
                  : run.status === 'approved'
                    ? 'Approved. Safely recorded.'
                    : 'Marked for human follow-up.'}
              </h3>
            </div>
            <p>
              No reply will be sent and no appointment booked. This records a decision in your local
              workspace only.
            </p>
            {run.requiresApproval && run.status === 'pending' && (
              <label className="ack">
                <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
                <span>
                  I have reviewed the flagged risks and take responsibility for this reply.
                </span>
              </label>
            )}
            <button
              className="button primary"
              disabled={
                run.status !== 'pending' ||
                reviewing ||
                draft.trim().length < 10 ||
                (run.requiresApproval && !ack)
              }
              onClick={() => void review('approve')}
            >
              {reviewing ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}Approve
              reply locally
            </button>
            <button
              className="button secondary"
              disabled={run.status !== 'pending' || reviewing || draft.trim().length < 10}
              onClick={() => void review('escalate')}
            >
              <ArrowUpRight size={16} />
              Mark for human follow-up
            </button>
          </div>
        </div>
      ) : (
        <div className="reply-empty">
          <span className="reply-empty-icon">
            <Send size={19} />
          </span>
          <div>
            <strong>Your next great reply starts here.</strong>
            <p>
              Once triage is complete, review and edit the draft before approving or escalating.
            </p>
          </div>
          <span className="tag">Awaiting inquiry</span>
        </div>
      )}
    </section>
  );
}
