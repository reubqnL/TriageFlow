import { Check, Layers3, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
export default function AboutDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  return (
    <dialog
      className="about-dialog"
      ref={dialog}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby="about-title"
    >
      <section className="modal">
        <button
          className="modal-close icon-button"
          autoFocus
          aria-label="Close information"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        <span className="brand-icon">
          <Layers3 size={22} />
        </span>
        <h2 id="about-title">A careful agent. Not an autopilot.</h2>
        <p>
          TriageFlow classifies an inquiry, checks approved business rules, drafts a grounded reply,
          and applies a human-review gate.
        </p>
        <ul>
          <li>Fictional UK business profiles; no live calendars or inboxes.</li>
          <li>Approvals and escalations are saved locally. Nothing is sent.</li>
          <li>
            Rules mode stays local. If an API key is configured, inquiries and the selected business
            rules are sent to that provider.
          </li>
          <li>
            History is stored unencrypted in a local SQLite database. Use fictional data only.
            Delete the database with the server stopped to reset it.
          </li>
          <li>
            No authentication: run in a trusted demo environment, never as a public production
            service.
          </li>
          <li>Safety detection is heuristic and may miss risks. Not clinical or legal advice.</li>
        </ul>
        <button className="button primary" onClick={onClose}>
          Got it <Check size={16} />
        </button>
      </section>
    </dialog>
  );
}
