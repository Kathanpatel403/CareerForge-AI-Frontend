import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  startInterview,
  submitAnswer,
  getCurrentInterview,
  getInterviewDetails,
  abandonInterview,
  pauseInterview,
} from '../api/interview';
import './Interview.css';

/* ── Types ──────────────────────────────────────────────────────────── */
interface CompletedQuestion {
  question:   string;
  topic:      string;
  difficulty: string;
  answer:     string;
  evaluation: {
    score:       number;
    correctness: string;
    depth:       string;
    clarity:     string;
    strengths:   string[];
    weaknesses:  string[];
    ideal_answer: string;
  };
}

type Phase = 'setup' | 'answering' | 'feedback' | 'completed';

/* ── Component ──────────────────────────────────────────────────────── */
const Interview: React.FC = () => {
  const [phase, setPhase]                   = useState<Phase>('setup');
  const [loading, setLoading]               = useState(false);
  const [initLoading, setInitLoading]       = useState(true);
  const [error, setError]                   = useState<string | null>(null);
  const [answer, setAnswer]                 = useState('');

  // Active question being answered right now
  const [activeQuestion, setActiveQuestion] = useState<any>(null);
  // Just-submitted evaluation (shown in feedback phase)
  const [lastEvaluation, setLastEvaluation] = useState<any>(null);
  // History of all completed Q&As (for navigation)
  const [history, setHistory]               = useState<CompletedQuestion[]>([]);
  // History navigation index (-1 = not navigating history)
  const [historyIndex, setHistoryIndex]     = useState<number>(-1);

  // Session counters
  const [questionCount,  setQuestionCount]  = useState(0);
  const [maxQuestions,   setMaxQuestions]   = useState(5);
  // Final summary
  const [summary, setSummary]               = useState<any>(null);
  // Saved last submitted answer for history record
  const pendingAnswer = useRef('');
  const [showHomeModal, setShowHomeModal] = useState(false);

  const [searchParams] = useSearchParams();
  const navigate        = useNavigate();
  const perfId          = searchParams.get('performance_id');

  const [config, setConfig] = useState({
    role:          'GenAI Engineer',
    difficulty:    'intermediate',
    mode:          'technical',
    max_questions: 5,
  });

  /* ── Init: check for history view or active session ───────────────── */
  useEffect(() => {
    const init = async () => {
      try {
        if (perfId) {
          const details = await getInterviewDetails(perfId);
          setSummary(details);
          setPhase('completed');
        } else {
          const current = await getCurrentInterview();
          if (current) {
            setActiveQuestion(current.current_question);
            setQuestionCount(current.question_count);
            setMaxQuestions(current.max_questions);
            // Restore full history for navigation
            if (current.question_history) {
              setHistory(current.question_history as CompletedQuestion[]);
            }
            setPhase('answering');
          }
        }
      } catch { /* No active session → stay on setup */ }
      finally { setInitLoading(false); }
    };
    init();
  }, [perfId]);

  /* ── Start ────────────────────────────────────────────────────────── */
  const handleStart = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await startInterview(config);
      setActiveQuestion(res.current_question);
      setQuestionCount(res.question_count);
      setMaxQuestions(res.max_questions);
      setHistory([]);
      setHistoryIndex(-1);
      setAnswer('');
      setPhase('answering');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to start. Please try again.');
    } finally { setLoading(false); }
  };

  /* ── Submit answer ────────────────────────────────────────────────── */
  const handleSubmit = async () => {
    if (!answer.trim() || loading) return;
    setLoading(true);
    setError(null);
    pendingAnswer.current = answer;
    try {
      const res = await submitAnswer(answer);

      // Record completed Q&A in history
      const entry: CompletedQuestion = {
        question:   activeQuestion.question,
        topic:      activeQuestion.topic || '',
        difficulty: activeQuestion.difficulty || '',
        answer:     pendingAnswer.current,
        evaluation: res.evaluation,
      };
      setHistory(prev => [...prev, entry]);
      setLastEvaluation(res.evaluation);
      setAnswer('');

      if (res.is_completed) {
        setSummary(res.performance_summary);
        setPhase('completed');
      } else {
        // Store next question but DON'T show it yet — show feedback first
        setActiveQuestion(res.current_question);
        setQuestionCount(res.question_count);
        setPhase('feedback');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit. Please try again.');
    } finally { setLoading(false); }
  };

  /* ── Next question (from feedback phase) ──────────────────────────── */
  const handleNext = () => {
    setHistoryIndex(-1);
    setPhase('answering');
  };

  /* ── Abandon ──────────────────────────────────────────────────────── */
  const handleNewSession = async () => {
    try { await abandonInterview(); } catch {}
    setPhase('setup');
    setHistory([]);
    setHistoryIndex(-1);
    setAnswer('');
    setError(null);
    setActiveQuestion(null);
    setSummary(null);
    if (perfId) navigate('/interview');
  };

  /* ── Go home ────────────────────────────────────────────────────────── */
  const handleGoHome = () => {
    if ((phase === 'answering' || phase === 'feedback') && maxQuestions > 0) {
      setShowHomeModal(true);
    } else {
      navigate('/');
    }
  };

  const confirmGoHome = async () => {
    setShowHomeModal(false);
    // Pause (save) the session so the user can resume from History
    try { await pauseInterview(); } catch {}
    navigate('/');
  };

  /* ═══════════════════════════════════════════════════════════════════ */
  /* SCREENS                                                             */
  /* ═══════════════════════════════════════════════════════════════════ */

  if (initLoading) return (
    <div className="iv-container fade-in">
      <div className="iv-card glassmorphism" style={{ textAlign: 'center' }}>
        <div className="spin" style={{ margin: '0 auto 1rem' }} />
        <p style={{ color: '#94a3b8' }}>Loading...</p>
      </div>
    </div>
  );

  /* ── SETUP ────────────────────────────────────────────────────────── */
  if (phase === 'setup') return (
    <div className="iv-container fade-in">
      <div className="iv-card glassmorphism">
        <h1 className="iv-title">AI Interview Preparation</h1>
        <p className="iv-subtitle">Ace your next career move with personalized, AI-driven simulations.</p>

        <div className="config-grid">
          <div className="config-item">
            <label>Target Role</label>
            <input
              type="text"
              value={config.role}
              onChange={e => setConfig({ ...config, role: e.target.value })}
              placeholder="e.g. Backend Developer"
            />
          </div>
          <div className="config-item">
            <label>Difficulty</label>
            <select value={config.difficulty} onChange={e => setConfig({ ...config, difficulty: e.target.value })}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="config-item">
            <label>Mode</label>
            <select value={config.mode} onChange={e => setConfig({ ...config, mode: e.target.value })}>
              <option value="technical">Technical</option>
              <option value="hr">Behavioral (HR)</option>
              <option value="rapid_fire">Rapid Fire</option>
            </select>
          </div>
          <div className="config-item">
            <label>Questions</label>
            <select value={config.max_questions} onChange={e => setConfig({ ...config, max_questions: Number(e.target.value) })}>
              <option value={3}>3 Questions</option>
              <option value={5}>5 Questions</option>
              <option value={10}>10 Questions</option>
            </select>
          </div>
        </div>

        <button className="iv-btn-primary pulse" onClick={handleStart} disabled={loading || !config.role.trim()}>
          {loading ? 'Preparing Session...' : '🎤 Start Interview'}
        </button>
        {error && <p className="iv-error">{error}</p>}
      </div>
    </div>
  );

  /* ── COMPLETED ────────────────────────────────────────────────────── */
  if (phase === 'completed') {
    const s = summary || {};
    return (
      <div className="iv-container fade-in">
        <div className="iv-card glassmorphism">
          <div className="success-badge">✅ Completed</div>
          <h1 className="iv-title">Performance Summary</h1>

          <div className="score-ring">
            <span className="score-val">
              {s.overall_score !== undefined ? `${Math.round(s.overall_score)}%` : (s.final_score ?? 'N/A')}
            </span>
            <span className="score-label">Overall</span>
          </div>

          {/* Q&A History review */}
          {history.length > 0 && (
            <div className="history-review">
              <h3 className="history-review-title">📋 Question Review</h3>
              {history.map((item, i) => (
                <details key={i} className="history-item">
                  <summary>
                    <span className="history-q-num">Q{i + 1}</span>
                    <span className="history-q-text">{item.question.slice(0, 80)}…</span>
                    <span className={`history-score ${item.evaluation.score >= 7 ? 'good' : item.evaluation.score >= 5 ? 'ok' : 'poor'}`}>
                      {item.evaluation.score}/10
                    </span>
                  </summary>
                  <div className="history-item-body">
                    <p className="history-q-full">{item.question}</p>
                    <p className="history-label">Your Answer</p>
                    <p className="history-answer">{item.answer}</p>
                    <p className="history-label">Ideal Answer</p>
                    <p className="history-answer">{item.evaluation.ideal_answer}</p>
                  </div>
                </details>
              ))}
            </div>
          )}

          <div className="summary-grid">
            <div className="summary-section">
              <h3>⭐ Strong Areas</h3>
              <ul>{(s.strong_areas ?? []).map((a: string) => <li key={a}>{a}</li>)}</ul>
            </div>
            <div className="summary-section">
              <h3>⚠️ Needs Work</h3>
              <ul>{(s.weak_areas ?? []).map((a: string) => <li key={a}>{a}</li>)}</ul>
            </div>
          </div>

          {s.improvement_plan?.length > 0 && (
            <div className="roadmap-section">
              <h3>🛠 Actionable Roadmap</h3>
              <ol>{s.improvement_plan.map((p: string) => <li key={p}>{p}</li>)}</ol>
            </div>
          )}

          <button className="iv-btn-primary" onClick={handleNewSession} style={{ marginTop: '2rem' }}>
            Start New Session
          </button>
        </div>
      </div>
    );
  }

  /* ── ANSWERING or FEEDBACK ────────────────────────────────────────── */
  // History navigation: if historyIndex >= 0, user is reviewing a past Q&A
  const isViewingHistory   = historyIndex >= 0;
  const viewedItem         = isViewingHistory ? history[historyIndex] : null;
  const displayQuestion    = isViewingHistory ? viewedItem!.question   : activeQuestion?.question;
  const displayTopic       = isViewingHistory ? viewedItem!.topic      : activeQuestion?.topic;
  const totalDone          = history.length;

  // Progress: during feedback show completed count, during answering show current question number
  const displayQuestionNum = phase === 'feedback' ? history.length : questionCount;
  const progress           = (displayQuestionNum / maxQuestions) * 100;

  return (
    <div className="iv-container fade-in">
      <div className="iv-card glassmorphism" style={{ position: 'relative' }}>

        {/* Loading overlay */}
        {loading && (
          <div className="loading-overlay">
            <div className="spin" />
            <p>Evaluating your response...</p>
          </div>
        )}

        {/* ── Header ── */}
        <div className="session-header">
          <button className="home-btn" onClick={handleGoHome} title="Go to Home">
            🏠 Home
          </button>
          <div className="session-progress">
            <span>
              {phase === 'feedback'
                ? `Feedback — Q${history.length} of ${maxQuestions}`
                : isViewingHistory
                  ? `Reviewing Q${historyIndex + 1} of ${maxQuestions}`
                  : `Question ${questionCount} of ${maxQuestions}`}
            </span>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
            <button className="abandon-btn" onClick={handleNewSession}>✕ New Session</button>
          </div>
        </div>

        {/* ── Home warning modal ── */}
        {showHomeModal && (
          <div className="modal-backdrop" onClick={() => setShowHomeModal(false)}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>
              <div className="modal-icon">⚠️</div>
              <h3 className="modal-title">Leave Interview?</h3>
              <p className="modal-body">
                You've completed <strong>{history.length}</strong> of <strong>{maxQuestions}</strong> questions.
                Only your answered questions will be saved. The current question will be lost.
              </p>
              <div className="modal-actions">
                <button className="iv-btn-secondary" onClick={() => setShowHomeModal(false)}>Keep Practicing</button>
                <button className="modal-confirm-btn" onClick={confirmGoHome}>Leave Anyway</button>
              </div>
            </div>
          </div>
        )}

        {/* ── History navigation bar (shows when there's history to browse) ── */}
        {totalDone > 0 && (
          <div className="nav-bar">
            <button
              className="nav-btn"
              disabled={isViewingHistory ? historyIndex === 0 : true}
              onClick={() => setHistoryIndex(prev => Math.max(0, prev - 1))}
            >
              ← Previous
            </button>
            <span className="nav-label">
              {isViewingHistory
                ? `Reviewing Q${historyIndex + 1}`
                : phase === 'feedback' ? `Feedback — Q${totalDone}` : `Q${questionCount}`}
            </span>
            <button
              className="nav-btn"
              disabled={!isViewingHistory}
              onClick={() => {
                if (historyIndex < totalDone - 1) setHistoryIndex(historyIndex + 1);
                else {
                  setHistoryIndex(-1);
                  setPhase(phase); // return to current phase
                }
              }}
            >
              Next →
            </button>
          </div>
        )}

        {/* ── Question ── */}
        <div className="question-area slide-up">
          <span className="topic-tag">{displayTopic || 'Question'}</span>
          <h2 className="question-text">{displayQuestion}</h2>
        </div>

        {/* ══════════════════════════════════════════════════════════ */}
        {/* HISTORY VIEW: show past Q's answer + evaluation read-only */}
        {/* ══════════════════════════════════════════════════════════ */}
        {isViewingHistory && viewedItem && (
          <div className="feedback-panel slide-up">
            <div className="score-bar">
              <span className={`score-pill ${viewedItem.evaluation.score >= 7 ? 'good' : viewedItem.evaluation.score >= 5 ? 'ok' : 'poor'}`}>
                {viewedItem.evaluation.score}/10
              </span>
              <span className="score-bar-label">Your score for this question</span>
            </div>
            <div className="your-answer-box">
              <p className="feedback-label">Your Answer</p>
              <p className="your-answer-text">{viewedItem.answer}</p>
            </div>
            <div className="eval-grid">
              <EvalRow label="Correctness" value={viewedItem.evaluation.correctness} />
              <EvalRow label="Depth"       value={viewedItem.evaluation.depth} />
              <EvalRow label="Clarity"     value={viewedItem.evaluation.clarity} />
            </div>
            {viewedItem.evaluation.strengths?.length > 0 && (
              <div className="tags-row">
                <p className="feedback-label">Strengths</p>
                <div className="tag-list">
                  {viewedItem.evaluation.strengths.map((s: string) => <span key={s} className="tag-good">{s}</span>)}
                </div>
              </div>
            )}
            {viewedItem.evaluation.weaknesses?.length > 0 && (
              <div className="tags-row">
                <p className="feedback-label">Areas to Improve</p>
                <div className="tag-list">
                  {viewedItem.evaluation.weaknesses.map((w: string) => <span key={w} className="tag-warn">{w}</span>)}
                </div>
              </div>
            )}
            <div className="ideal-box">
              <p className="feedback-label">Ideal Answer</p>
              <p className="ideal-text">{viewedItem.evaluation.ideal_answer}</p>
            </div>
            <button className="iv-btn-secondary" onClick={() => { setHistoryIndex(-1); }}>
              ↩ Back to Current
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* FEEDBACK PHASE: just-submitted answer + evaluation        */}
        {/* ══════════════════════════════════════════════════════════ */}
        {!isViewingHistory && phase === 'feedback' && lastEvaluation && (
          <div className="feedback-panel slide-up">
            <div className="score-bar">
              <span className={`score-pill ${lastEvaluation.score >= 7 ? 'good' : lastEvaluation.score >= 5 ? 'ok' : 'poor'}`}>
                {lastEvaluation.score}/10
              </span>
              <span className="score-bar-label">Your score</span>
            </div>
            <div className="eval-grid">
              <EvalRow label="Correctness" value={lastEvaluation.correctness} />
              <EvalRow label="Depth"       value={lastEvaluation.depth} />
              <EvalRow label="Clarity"     value={lastEvaluation.clarity} />
            </div>
            {lastEvaluation.strengths?.length > 0 && (
              <div className="tags-row">
                <p className="feedback-label">Strengths</p>
                <div className="tag-list">
                  {lastEvaluation.strengths.map((s: string) => <span key={s} className="tag-good">{s}</span>)}
                </div>
              </div>
            )}
            {lastEvaluation.weaknesses?.length > 0 && (
              <div className="tags-row">
                <p className="feedback-label">Areas to Improve</p>
                <div className="tag-list">
                  {lastEvaluation.weaknesses.map((w: string) => <span key={w} className="tag-warn">{w}</span>)}
                </div>
              </div>
            )}
            <div className="ideal-box">
              <p className="feedback-label">Ideal Answer</p>
              <p className="ideal-text">{lastEvaluation.ideal_answer}</p>
            </div>
            <button className="iv-btn-primary" onClick={handleNext}>
              Next Question →
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* ANSWERING PHASE: textarea + submit                        */}
        {/* ══════════════════════════════════════════════════════════ */}
        {!isViewingHistory && phase === 'answering' && (
          <div className="answer-input-area slide-up">
            <textarea
              placeholder="Type your answer... (Shift+Enter for new line, Enter to submit)"
              value={answer}
              onChange={e => setAnswer(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }}}
              rows={6}
              disabled={loading}
            />
            <button
              className="iv-btn-primary"
              onClick={handleSubmit}
              disabled={loading || !answer.trim()}
            >
              {loading ? 'Evaluating...' : 'Submit Answer →'}
            </button>
          </div>
        )}

        {error && <p className="iv-error">{error}</p>}
      </div>
    </div>
  );
};

/* ── Small helper ───────────────────────────────────────────────────── */
const EvalRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="eval-row">
    <span className="eval-label">{label}</span>
    <span className="eval-value">{value}</span>
  </div>
);

export default Interview;
