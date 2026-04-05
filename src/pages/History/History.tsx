import React, { useState, useEffect } from 'react';
import { getChatSessions, deleteChatSession, updateChatSession } from '../../api/client';
import { getInterviewHistory, getInProgressSessions } from '../../api/interview';
import { MessageSquare, Calendar, Trash2, Edit2, ArrowLeft, Loader2, Sparkles, X, Check, AlertTriangle, Paperclip, Briefcase, Award, PlayCircle, Clock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import './HistoryStyle.css';

interface Session {
  id: string;
  title: string;
  has_files?: boolean;
  created_at: string;
  updated_at: string;
}

const History = () => {
  const navigate = useNavigate();
  const [sessions, setSessions]     = useState<Session[]>([]);
  const [loading, setLoading]       = useState(true);
  const [editingId, setEditingId]   = useState<string | null>(null);
  const [editTitle, setEditTitle]   = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

  const [activeTab, setActiveTab]   = useState<'chat' | 'interview'>('chat');
  const [interviews, setInterviews] = useState<any[]>([]);
  const [inProgress, setInProgress] = useState<any[]>([]);

  useEffect(() => {
    if (activeTab === 'chat') fetchSessions();
    else fetchInterviews();
  }, [activeTab]);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const data = await getChatSessions();
      setSessions(data);
    } catch (err) {
      console.error('Failed to fetch sessions', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchInterviews = async () => {
    setLoading(true);
    try {
      const [completed, progress] = await Promise.all([
        getInterviewHistory(),
        getInProgressSessions(),
      ]);
      setInterviews(completed);
      setInProgress(progress);
    } catch (err) {
      console.error('Failed to fetch interviews', err);
    } finally {
      setLoading(false);
    }
  };

  const openDeleteModal = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSessionToDelete(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!sessionToDelete) return;
    try {
      await deleteChatSession(sessionToDelete);
      setSessions(prev => prev.filter(s => s.id !== sessionToDelete));
    } catch {
      alert('Failed to delete session');
    } finally {
      setShowDeleteModal(false);
      setSessionToDelete(null);
    }
  };

  const handleEditStart = (e: React.MouseEvent, session: Session) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditTitle(session.title);
  };

  const handleUpdate = async (id: string) => {
    if (!editTitle.trim() || editTitle.length > 50) return;
    setIsUpdating(true);
    try {
      await updateChatSession(id, editTitle);
      setSessions(prev => prev.map(s => s.id === id ? { ...s, title: editTitle } : s));
      setEditingId(null);
    } catch {
      alert('Failed to update session title');
    } finally {
      setIsUpdating(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const getProgressPct = (item: any) =>
    Math.round((item.questions_done / item.max_questions) * 100);

  /* ── Interview tab content ─────────────────────────────────────────── */
  const renderInterviewTab = () => {
    const hasAnything = interviews.length > 0 || inProgress.length > 0;

    if (!hasAnything) return (
      <div className="empty-history">
        <Sparkles size={48} color="var(--color-border)" />
        <p style={{ fontSize: '1.1rem', marginTop: '1rem' }}>No interview history yet</p>
        <Link to="/interview" className="btn-primary"
          style={{ display: 'inline-block', width: 'auto', marginTop: '1.5rem', padding: '0.75rem 2rem' }}>
          Start your first interview
        </Link>
      </div>
    );

    return (
      <div className="sessions-grid">

        {/* ── In-Progress Sessions ── */}
        {inProgress.length > 0 && (
          <>
            <div className="section-divider">
              <Clock size={14} />
              In Progress ({inProgress.length})
            </div>
            {inProgress.map(item => (
              <div key={item.id} className="session-item interview-item in-progress-item">
                <div className="session-info">
                  <div className="session-icon interview-icon in-progress-icon">
                    <PlayCircle size={20} />
                  </div>
                  <div className="session-details">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <h3>{item.role}</h3>
                      <span className="status-badge in-progress">
                        {item.status === 'paused' ? '⏸ Paused' : '🟢 Active'}
                      </span>
                    </div>
                    <p>
                      <Calendar size={12} style={{ marginRight: '4px' }} />
                      Last active: {formatDate(item.updated_at)}
                    </p>

                    {/* Progress bar */}
                    <div className="ip-progress-wrap">
                      <div className="ip-progress-bar">
                        <div
                          className="ip-progress-fill"
                          style={{ width: `${getProgressPct(item)}%` }}
                        />
                      </div>
                      <span className="ip-progress-label">
                        {item.questions_done} / {item.max_questions} questions answered
                      </span>
                    </div>

                    {/* Q&A mini review */}
                    {item.question_history?.length > 0 && (
                      <div className="ip-qa-preview">
                        {item.question_history.slice(0, 2).map((qa: any, i: number) => (
                          <div key={i} className="ip-qa-row">
                            <span className="ip-qa-q">Q{i + 1}: {qa.question.slice(0, 60)}…</span>
                            <span className={`ip-qa-score ${qa.evaluation?.score >= 7 ? 'good' : qa.evaluation?.score >= 5 ? 'ok' : 'poor'}`}>
                              {qa.evaluation?.score ?? '—'}/10
                            </span>
                          </div>
                        ))}
                        {item.question_history.length > 2 && (
                          <span className="ip-qa-more">+{item.question_history.length - 2} more answered</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Resume button */}
                <div className="session-actions">
                  <button
                    className="resume-btn"
                    onClick={e => { e.stopPropagation(); navigate('/interview'); }}
                    title="Resume this session"
                  >
                    <PlayCircle size={14} />
                    Resume
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── Completed Sessions ── */}
        {interviews.length > 0 && (
          <>
            <div className="section-divider">
              <Award size={14} />
              Completed ({interviews.length})
            </div>
            {interviews.map(interview => (
              <div
                key={interview.id}
                className="session-item interview-item"
                onClick={() => navigate(`/interview?performance_id=${interview.id}`)}
              >
                <div className="session-info">
                  <div className="session-icon interview-icon">
                    <Award size={20} />
                  </div>
                  <div className="session-details">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <h3>{interview.role}</h3>
                      <span className="score-badge">{Math.round(interview.score)}%</span>
                    </div>
                    <p>
                      <Calendar size={12} style={{ marginRight: '4px' }} />
                      {formatDate(interview.date)}
                    </p>
                    <div className="area-tags">
                      {interview.strong_areas.slice(0, 2).map((a: string) => (
                        <span key={a} className="tag-mini strong">{a}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="history-layout">
      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}
            style={{ textAlign: 'center', animation: 'fadeUp 0.3s ease' }}>
            <div style={{
              width: '4rem', height: '4rem', backgroundColor: 'rgba(239,68,68,0.1)',
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem', color: '#ef4444',
            }}>
              <AlertTriangle size={32} />
            </div>
            <h2 style={{ color: 'var(--color-text-main)', marginBottom: '0.75rem' }}>Delete Chat?</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', fontSize: '0.95rem' }}>
              This action cannot be undone. All messages and **uploaded files** will be permanently removed.
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button className="action-btn" onClick={() => setShowDeleteModal(false)}
                style={{ flex: 1, padding: '0.75rem', border: '1px solid var(--color-border)' }}>
                Cancel
              </button>
              <button className="btn-primary" onClick={confirmDelete}
                style={{ flex: 1, backgroundColor: '#ef4444', backgroundImage: 'none' }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="history-container">
        {/* Top bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <Link to="/" className="nav-back" style={{ marginBottom: 0 }}>
            <ArrowLeft size={18} />
            Back to Chat
          </Link>
        </div>

        <div className="history-card">
          <div className="history-header">
            <h1 className="history-title">
              {activeTab === 'chat'
                ? <MessageSquare size={24} color="var(--color-primary)" />
                : <Briefcase size={24} color="var(--color-primary)" />}
              {activeTab === 'chat' ? 'Chat History' : 'Interview History'}
            </h1>

            <div className="tab-switcher">
              <button className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => setActiveTab('chat')}>
                Chats
              </button>
              <button className={`tab-btn ${activeTab === 'interview' ? 'active' : ''}`}
                onClick={() => setActiveTab('interview')}>
                Interviews
                {inProgress.length > 0 && activeTab !== 'interview' && (
                  <span className="tab-badge">{inProgress.length}</span>
                )}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="empty-history">
              <Loader2 className="spin" size={40} />
              <p style={{ marginTop: '1rem' }}>Loading...</p>
            </div>
          ) : activeTab === 'chat' ? (
            sessions.length === 0 ? (
              <div className="empty-history">
                <Sparkles size={48} color="var(--color-border)" />
                <p style={{ fontSize: '1.1rem', marginTop: '1rem' }}>No chat history yet</p>
                <Link to="/" className="btn-primary"
                  style={{ display: 'inline-block', width: 'auto', marginTop: '1.5rem', padding: '0.75rem 2rem' }}>
                  Start your first chat
                </Link>
              </div>
            ) : (
              <div className="sessions-grid">
                {sessions.map(session => (
                  <div key={session.id} className="session-item"
                    onClick={() => navigate(`/?session_id=${session.id}`)}>
                    <div className="session-info">
                      <div className="session-icon">
                        <MessageSquare size={20} />
                      </div>
                      <div className="session-details">
                        {editingId === session.id ? (
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
                            onClick={e => e.stopPropagation()}>
                            <input className="form-input"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.9rem' }}
                              value={editTitle}
                              onChange={e => setEditTitle(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && handleUpdate(session.id)}
                              autoFocus />
                            <button className="action-btn edit" onClick={() => handleUpdate(session.id)} disabled={isUpdating}>
                              {isUpdating ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                            </button>
                            <button className="action-btn" onClick={() => setEditingId(null)}>
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <h3>{session.title}</h3>
                            {session.has_files && <Paperclip size={14} color="var(--color-primary)" />}
                          </div>
                        )}
                        <p>
                          <Calendar size={12} style={{ marginRight: '4px' }} />
                          {formatDate(session.updated_at)}
                        </p>
                      </div>
                    </div>
                    <div className="session-actions">
                      <button className="action-btn edit" onClick={e => handleEditStart(e, session)} title="Rename">
                        <Edit2 size={16} />
                      </button>
                      <button className="action-btn delete" onClick={e => openDeleteModal(e, session.id)} title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            renderInterviewTab()
          )}
        </div>
      </div>
    </div>
  );
};

export default History;
