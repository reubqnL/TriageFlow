import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  History,
  Inbox,
  Layers3,
  ShieldCheck,
} from 'lucide-react';
import type { Profile } from '../../shared/schema';
export default function Sidebar({
  profile,
  view,
  setView,
  pending,
  runCount,
  setHelp,
}: {
  profile?: Profile;
  view: 'workspace' | 'history' | 'rules';
  setView: (view: 'workspace' | 'history' | 'rules') => void;
  pending: number;
  runCount: number;
  setHelp: (open: boolean) => void;
}) {
  return (
    <aside className="sidebar">
      <a
        className="brand"
        href="#"
        onClick={(e) => {
          e.preventDefault();
          setView('workspace');
        }}
      >
        <span className="brand-icon">
          <Layers3 size={21} />
        </span>
        TriageFlow<span className="brand-dot">®</span>
      </a>
      <div className="workspace-label">YOUR WORKSPACE</div>
      <div className="business-mini">
        <span className="business-avatar">{profile?.initials ?? 'TF'}</span>
        <div>
          <strong>{profile?.business ?? 'Loading workspace'}</strong>
          <small>Local business workspace</small>
        </div>
        <ChevronDown size={14} />
      </div>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        <button
          className={view === 'workspace' ? 'nav-item active' : 'nav-item'}
          onClick={() => setView('workspace')}
        >
          <Inbox size={18} />
          Agent workspace<span className="nav-count">{pending}</span>
        </button>
        <button
          className={view === 'history' ? 'nav-item active' : 'nav-item'}
          onClick={() => setView('history')}
        >
          <History size={18} />
          Inquiry history<span className="nav-count muted">{runCount}</span>
        </button>
        <button
          className={view === 'rules' ? 'nav-item active' : 'nav-item'}
          onClick={() => setView('rules')}
        >
          <BookOpen size={18} />
          Business rules
          <ChevronRight className="nav-right" size={15} />
        </button>
      </nav>
      <div className="sidebar-bottom">
        <div className="safety-card">
          <span className="little-icon">
            <ShieldCheck size={18} />
          </span>
          <strong>Autonomy, with guardrails.</strong>
          <p>Your rules are the source of truth. You stay in control.</p>
          <button onClick={() => setHelp(true)}>
            How it works <ArrowUpRight size={13} />
          </button>
        </div>
        <div className="hackathon">
          <span className="status-dot" /> ZYRELYX GLOBAL AI HACKATHON
          <small>Built for the moments that matter.</small>
        </div>
      </div>
    </aside>
  );
}
