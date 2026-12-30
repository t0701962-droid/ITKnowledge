import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { useI18n } from '../i18n.js';
import Icon from '../components/Icon.jsx';
import { isSupabaseConfigured } from '../lib/supabase.js';
import {
  fetchAdminStats,
  fetchAdminUsers,
  fetchAdminLessons,
  insertAdminLesson,
  updateAdminLesson,
  deleteAdminLesson,
  fetchAdminQuizzes,
  insertAdminQuiz,
  updateAdminQuiz,
  deleteAdminQuiz,
} from '../lib/supabaseSync.js';

// ─── Guard ────────────────────────────────────────────────────────────────────
export function AdminGuard({ children }) {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return <div className="admin-loading"><Icon name="refresh" size={28} /> Loading…</div>;
  if (!user || !isAdmin) {
    return (
      <div className="admin-denied">
        <Icon name="lock" size={48} />
        <h2>Access denied</h2>
        <p>You need admin privileges to view this page.</p>
        <a href="#/home" className="btn btn-primary">Go home</a>
      </div>
    );
  }
  return children;
}

// ─── Confirm dialog ───────────────────────────────────────────────────────────
function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="admin-modal-backdrop" onClick={onCancel}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-icon"><Icon name="close" size={28} /></div>
        <h3>Confirm deletion</h3>
        <p>{message}</p>
        <div className="admin-modal-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─── Lesson form ──────────────────────────────────────────────────────────────
const EMPTY_LESSON = { course_id: 'html', title: '', body: '', code: '', minutes: 5, level: 'Beginner' };

function LessonForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initial || EMPTY_LESSON);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="admin-modal-backdrop" onClick={onCancel}>
      <div className="admin-modal admin-form-modal" onClick={(e) => e.stopPropagation()}>
        <h3>{initial ? 'Edit lesson' : 'Add lesson'}</h3>
        <div className="admin-form">
          <label>
            Course
            <select value={form.course_id} onChange={(e) => set('course_id', e.target.value)}>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
              <option value="js">JavaScript</option>
            </select>
          </label>
          <label>
            Title
            <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Lesson title" required />
          </label>
          <label>
            Level
            <select value={form.level} onChange={(e) => set('level', e.target.value)}>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          <label>
            Duration (minutes)
            <input type="number" min="1" max="120" value={form.minutes} onChange={(e) => set('minutes', Number(e.target.value))} />
          </label>
          <label className="admin-form-full">
            Description / body
            <textarea rows={4} value={form.body} onChange={(e) => set('body', e.target.value)} placeholder="Lesson description…" />
          </label>
          <label className="admin-form-full">
            Code example
            <textarea rows={5} className="admin-code" value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Code snippet…" />
          </label>
        </div>
        <div className="admin-modal-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button
            className="btn btn-primary"
            disabled={saving || !form.title.trim()}
            onClick={() => onSave(form)}
          >
            {saving ? 'Saving…' : 'Save lesson'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Question sub-form ────────────────────────────────────────────────────────
const EMPTY_Q = { question: '', options: ['', '', '', ''], answer: 0, explanation: '' };

function QuestionForm({ question, index, onChange, onRemove }) {
  const setOpt = (i, v) => {
    const opts = [...question.options];
    opts[i] = v;
    onChange({ ...question, options: opts });
  };
  return (
    <div className="admin-question-form">
      <div className="admin-question-header">
        <span className="admin-question-num">Q{index + 1}</span>
        <button type="button" className="admin-icon-btn" onClick={onRemove} title="Remove question">
          <Icon name="close" size={16} />
        </button>
      </div>
      <label>
        Question text
        <input value={question.question} onChange={(e) => onChange({ ...question, question: e.target.value })} placeholder="Question…" />
      </label>
      <div className="admin-options-grid">
        {question.options.map((opt, i) => (
          <label key={i}>
            <span className="admin-opt-label">
              <input
                type="radio"
                name={`q-answer-${index}`}
                checked={question.answer === i}
                onChange={() => onChange({ ...question, answer: i })}
              />
              Option {i + 1} {question.answer === i && <span className="admin-correct-badge">✓ correct</span>}
            </span>
            <input value={opt} onChange={(e) => setOpt(i, e.target.value)} placeholder={`Option ${i + 1}…`} />
          </label>
        ))}
      </div>
      <label>
        Explanation
        <input value={question.explanation} onChange={(e) => onChange({ ...question, explanation: e.target.value })} placeholder="Explain the correct answer…" />
      </label>
    </div>
  );
}

// ─── Quiz form ────────────────────────────────────────────────────────────────
const EMPTY_QUIZ = { course_id: 'html', title: '', questions: [{ ...EMPTY_Q }] };

function QuizForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(() => initial
    ? { ...initial, questions: (initial.admin_quiz_questions || []).map((q) => ({ ...q, options: q.options || ['', '', '', ''] })) }
    : { ...EMPTY_QUIZ, questions: [{ ...EMPTY_Q, options: [...EMPTY_Q.options] }] });

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setQuestion = (i, q) => setForm((f) => { const qs = [...f.questions]; qs[i] = q; return { ...f, questions: qs }; });
  const addQuestion = () => setForm((f) => ({ ...f, questions: [...f.questions, { ...EMPTY_Q, options: [...EMPTY_Q.options] }] }));
  const removeQuestion = (i) => setForm((f) => ({ ...f, questions: f.questions.filter((_, j) => j !== i) }));

  return (
    <div className="admin-modal-backdrop" onClick={onCancel}>
      <div className="admin-modal admin-form-modal admin-quiz-modal" onClick={(e) => e.stopPropagation()}>
        <h3>{initial ? 'Edit quiz' : 'Add quiz'}</h3>
        <div className="admin-form">
          <label>
            Course
            <select value={form.course_id} onChange={(e) => setField('course_id', e.target.value)}>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
              <option value="js">JavaScript</option>
            </select>
          </label>
          <label>
            Quiz title
            <input value={form.title} onChange={(e) => setField('title', e.target.value)} placeholder="Quiz title…" required />
          </label>
        </div>
        <div className="admin-questions-section">
          <div className="admin-section-header">
            <strong>Questions ({form.questions.length})</strong>
            <button type="button" className="btn btn-sm btn-ghost" onClick={addQuestion}>
              <Icon name="sparkles" size={15} /> Add question
            </button>
          </div>
          {form.questions.map((q, i) => (
            <QuestionForm key={i} question={q} index={i} onChange={(nq) => setQuestion(i, nq)} onRemove={() => removeQuestion(i)} />
          ))}
        </div>
        <div className="admin-modal-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button
            className="btn btn-primary"
            disabled={saving || !form.title.trim() || form.questions.length === 0}
            onClick={() => onSave(form)}
          >
            {saving ? 'Saving…' : 'Save quiz'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'overview', label: 'Overview', icon: 'chart' },
  { id: 'lessons', label: 'Lessons', icon: 'book' },
  { id: 'quizzes', label: 'Quizzes', icon: 'quiz' },
  { id: 'users', label: 'Users', icon: 'user' },
];

// ─── Overview tab ─────────────────────────────────────────────────────────────
function OverviewTab({ stats }) {
  if (!stats) return <div className="admin-empty"><Icon name="refresh" size={24} /> Loading stats…</div>;
  const cards = [
    { icon: 'user', label: 'Total users', value: stats.total_users ?? 0 },
    { icon: 'book', label: 'Admin lessons', value: stats.admin_lessons ?? 0 },
    { icon: 'quiz', label: 'Admin quizzes', value: stats.admin_quizzes ?? 0 },
    { icon: 'trophy', label: 'Total completions', value: stats.total_completions ?? 0 },
    { icon: 'bolt', label: 'Total XP earned', value: Number(stats.total_xp ?? 0).toLocaleString() },
  ];
  return (
    <div className="admin-overview">
      <div className="admin-stats-grid">
        {cards.map((c) => (
          <div className="admin-stat-card" key={c.label}>
            <span className="admin-stat-icon"><Icon name={c.icon} size={22} /></span>
            <div>
              <strong className="admin-stat-value">{c.value}</strong>
              <span className="admin-stat-label">{c.label}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="admin-info-box">
        <Icon name="lock" size={16} />
        <span>Admin role is assigned manually in the Supabase SQL Editor. No user can grant themselves admin access.</span>
      </div>
    </div>
  );
}

// ─── Lessons tab ──────────────────────────────────────────────────────────────
function LessonsTab({ user }) {
  const [lessons, setLessons] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // lesson id to delete
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const data = await fetchAdminLessons();
    setLessons(data ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (form) => {
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await updateAdminLesson(editing.id, form);
      } else {
        await insertAdminLesson(user.id, form);
      }
      setShowForm(false);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setConfirm(null);
    setError('');
    try {
      await deleteAdminLesson(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const COURSE_LABELS = { html: 'HTML', css: 'CSS', js: 'JavaScript' };

  return (
    <div className="admin-tab-content">
      <div className="admin-tab-header">
        <h3>Lessons <span className="admin-count">{lessons?.length ?? '…'}</span></h3>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setShowForm(true); }}>
          <Icon name="sparkles" size={15} /> Add lesson
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {lessons === null
        ? <div className="admin-empty"><Icon name="refresh" size={22} /> Loading…</div>
        : lessons.length === 0
          ? <div className="admin-empty">No admin lessons yet. Add your first one!</div>
          : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Title</th>
                    <th>Level</th>
                    <th>Min</th>
                    <th>Added</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {lessons.map((l) => (
                    <tr key={l.id}>
                      <td><span className={`admin-course-badge admin-course-${l.course_id}`}>{COURSE_LABELS[l.course_id]}</span></td>
                      <td className="admin-title-cell">{l.title}</td>
                      <td>{l.level}</td>
                      <td>{l.minutes}</td>
                      <td className="admin-date-cell">{new Date(l.created_at).toLocaleDateString()}</td>
                      <td className="admin-actions-cell">
                        <button className="admin-icon-btn" title="Edit" onClick={() => { setEditing(l); setShowForm(true); }}>
                          <Icon name="settings" size={16} />
                        </button>
                        <button className="admin-icon-btn admin-btn-danger" title="Delete" onClick={() => setConfirm(l.id)}>
                          <Icon name="close" size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      }

      {showForm && (
        <LessonForm
          initial={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
          saving={saving}
        />
      )}

      {confirm && (
        <ConfirmDialog
          message="Delete this lesson permanently?"
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}

// ─── Quizzes tab ──────────────────────────────────────────────────────────────
function QuizzesTab({ user }) {
  const [quizzes, setQuizzes] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const data = await fetchAdminQuizzes();
    setQuizzes(data ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (form) => {
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await updateAdminQuiz(editing.id, form);
      } else {
        await insertAdminQuiz(user.id, form);
      }
      setShowForm(false);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setConfirm(null);
    setError('');
    try {
      await deleteAdminQuiz(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const COURSE_LABELS = { html: 'HTML', css: 'CSS', js: 'JavaScript' };

  return (
    <div className="admin-tab-content">
      <div className="admin-tab-header">
        <h3>Quizzes <span className="admin-count">{quizzes?.length ?? '…'}</span></h3>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setShowForm(true); }}>
          <Icon name="sparkles" size={15} /> Add quiz
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {quizzes === null
        ? <div className="admin-empty"><Icon name="refresh" size={22} /> Loading…</div>
        : quizzes.length === 0
          ? <div className="admin-empty">No admin quizzes yet.</div>
          : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Title</th>
                    <th>Questions</th>
                    <th>Added</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {quizzes.map((q) => (
                    <tr key={q.id}>
                      <td><span className={`admin-course-badge admin-course-${q.course_id}`}>{COURSE_LABELS[q.course_id]}</span></td>
                      <td className="admin-title-cell">{q.title}</td>
                      <td>{(q.admin_quiz_questions || []).length}</td>
                      <td className="admin-date-cell">{new Date(q.created_at).toLocaleDateString()}</td>
                      <td className="admin-actions-cell">
                        <button className="admin-icon-btn" title="Edit" onClick={() => { setEditing(q); setShowForm(true); }}>
                          <Icon name="settings" size={16} />
                        </button>
                        <button className="admin-icon-btn admin-btn-danger" title="Delete" onClick={() => setConfirm(q.id)}>
                          <Icon name="close" size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      }

      {showForm && (
        <QuizForm
          initial={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
          saving={saving}
        />
      )}

      {confirm && (
        <ConfirmDialog
          message="Delete this quiz and all its questions permanently?"
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}

// ─── Users tab ────────────────────────────────────────────────────────────────
function UsersTab() {
  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminUsers()
      .then((data) => setUsers(data ?? []))
      .catch((err) => setError(err.message));
  }, []);

  const filtered = (users ?? []).filter((u) =>
    !search || u.username?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="admin-tab-content">
      <div className="admin-tab-header">
        <h3>Users <span className="admin-count">{users?.length ?? '…'}</span></h3>
        <div className="admin-search">
          <Icon name="search" size={16} />
          <input placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {users === null
        ? <div className="admin-empty"><Icon name="refresh" size={22} /> Loading…</div>
        : filtered.length === 0
          ? <div className="admin-empty">No users found.</div>
          : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>XP</th>
                    <th>Level</th>
                    <th>Lessons</th>
                    <th>Quizzes</th>
                    <th>Streak</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    const up = u.user_progress?.[0] ?? {};
                    const ux = u.user_xp?.[0] ?? {};
                    return (
                      <tr key={u.id}>
                        <td className="admin-user-cell">
                          <span className="admin-avatar">{(u.username || '?')[0].toUpperCase()}</span>
                          <span>{u.username || 'Unknown'}</span>
                        </td>
                        <td>
                          {u.is_admin
                            ? <span className="admin-role-badge admin-role-admin">Admin</span>
                            : <span className="admin-role-badge admin-role-user">User</span>}
                        </td>
                        <td>{ux.xp ?? up.total_xp ?? 0}</td>
                        <td>{ux.level ?? 1}</td>
                        <td>{up.completed_lessons ?? 0}</td>
                        <td>{up.completed_quizzes ?? 0}</td>
                        <td>{ux.streak ?? 0}</td>
                        <td className="admin-date-cell">{new Date(u.created_at).toLocaleDateString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
      }
    </div>
  );
}

// ─── Main Admin page ──────────────────────────────────────────────────────────
export default function Admin() {
  const { user, isAdmin } = useAuth();
  const { t } = useI18n();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (isAdmin) fetchAdminStats().then(setStats);
  }, [isAdmin]);

  if (!isSupabaseConfigured) {
    return (
      <div className="admin-denied">
        <Icon name="settings" size={48} />
        <h2>Supabase not configured</h2>
        <p>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code> file, then restart the server.</p>
        <a href="#/home" className="btn btn-primary">Go home</a>
      </div>
    );
  }

  return (
    <div className="page admin-page">
      <div className="admin-header">
        <div className="admin-header-left">
          <span className="admin-badge"><Icon name="crown" size={16} /> Admin</span>
          <h1>Admin Panel</h1>
          <p className="muted">IT Knowledge Hub · Manage content and users</p>
        </div>
      </div>

      <nav className="admin-tabs" role="tablist" aria-label="Admin sections">
        {TABS.map((tb) => (
          <button
            key={tb.id}
            type="button"
            role="tab"
            aria-selected={tab === tb.id}
            className={`admin-tab ${tab === tb.id ? 'active' : ''}`}
            onClick={() => setTab(tb.id)}
          >
            <Icon name={tb.icon} size={17} />
            <span>{tb.label}</span>
          </button>
        ))}
      </nav>

      <div className="admin-body">
        {tab === 'overview' && <OverviewTab stats={stats} />}
        {tab === 'lessons' && <LessonsTab user={user} />}
        {tab === 'quizzes' && <QuizzesTab user={user} />}
        {tab === 'users' && <UsersTab />}
      </div>
    </div>
  );
}
