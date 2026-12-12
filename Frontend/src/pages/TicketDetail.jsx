import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { STATUSES, PRIORITIES, PRIORITY_ICONS, CATEGORIES } from '../constants.js';
import { labelOf, shortId, formatDate, apiBaseFor } from '../helpers.js';
import { StatusBadge, PriorityBadge } from '../components/Badges.jsx';

// The full page for one ticket: details, comments and history.
// Agents also get an "Update ticket" box.
export default function TicketDetail() {
  const { id } = useParams(); // the :id from the URL /tickets/:id
  const { user } = useAuth();
  const isAgent = user.role === 'agent';
  const base = apiBaseFor(user);

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Comment box
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commenting, setCommenting] = useState(false);

  // Agent update form
  const [agents, setAgents] = useState([]);
  const [agentsError, setAgentsError] = useState('');
  const [handoffComment, setHandoffComment] = useState('');
  const [form, setForm] = useState({ status: '', priority: '', category: '', assignedAgent: '' });
  const [updateMessage, setUpdateMessage] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadTicket();
  }, [id]);

  // For agents: load the list of agents for the "Assign to" dropdown (once)
  useEffect(() => {
    if (!isAgent) return;
    api
      .get('/agent/agents')
      .then((data) => setAgents(data.agents))
      .catch((err) => setAgentsError(err.message));
  }, [isAgent]);

  async function loadTicket() {
    try {
      const data = await api.get(base + '/tickets/' + id);
      setTicket(data.ticket);

      // Fill the update form with the ticket's current values
      setForm({
        status: data.ticket.status,
        priority: data.ticket.priority,
        category: data.ticket.category,
        assignedAgent: data.ticket.assignedAgent?._id || '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleComment(event) {
    event.preventDefault();
    setCommentError('');
    setCommenting(true);

    try {
      await api.post(base + '/tickets/' + id + '/comments', { body: commentText });
      setCommentText('');
      await loadTicket(); // reload so the new comment appears in the list
    } catch (err) {
      setCommentError(err.message);
    } finally {
      setCommenting(false);
    }
  }

  async function handleUpdate(event) {
    event.preventDefault();
    setUpdateError('');
    setUpdateMessage('');
    setUpdating(true);

    let commentPosted = false;
    try {
      if (handoffComment.trim()) {
        await api.post('/agent/tickets/' + id + '/comments', { body: handoffComment.trim() });
        commentPosted = true;
      }

      // An empty "Assign to" value is sent as null, which means "unassign"
      const body = {
        status: form.status,
        priority: form.priority,
        category: form.category,
        assignedAgent: form.assignedAgent || null,
      };
      const data = await api.patch('/agent/tickets/' + id, body);
      setUpdateMessage(data.msg === 'Nothing changed' ? 'Nothing was changed.' : 'Ticket updated.');
      setHandoffComment('');
      await loadTicket(); // reload so the History list shows the change
    } catch (err) {
      setUpdateError(
        commentPosted
          ? 'The comment was posted, but the ticket update failed: ' + err.message
          : err.message
      );
    } finally {
      setUpdating(false);
    }
  }

  function changeForm(name, value) {
    setForm({ ...form, [name]: value });
  }

  if (loading) return <p className="muted">Loading...</p>;

  if (error) {
    return (
      <div>
        <p className="alert alert-error">{error}</p>
        <Link to="/tickets">&larr; Back to tickets</Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/tickets" className="back-link">&larr; Back to tickets</Link>

      <div className="detail-header">
        <div>
          <p className="muted">{shortId(ticket._id)}</p>
          <h1>{ticket.title}</h1>
        </div>
        <div className="badge-group">
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
      </div>

      <div className="detail-layout">
        {/* ---------- Left side: description and comments ---------- */}
        <div className="detail-main">
          <div className="card">
            <h3>Description</h3>
            <p className="pre-text">{ticket.description}</p>
          </div>

          <div className="card">
            <h3>Comments ({ticket.comments.length})</h3>

            {ticket.comments.length === 0 && <p className="muted">No comments yet.</p>}

            {ticket.comments.map((comment) => (
              <div key={comment._id} className="comment">
                <div className="comment-head">
                  <strong>{comment.author?.name || 'Unknown user'}</strong>
                  {comment.author?.role === 'agent' && <span className="role-tag">agent</span>}
                  <span className="muted">{formatDate(comment.at)}</span>
                </div>
                <p className="pre-text">{comment.body}</p>
              </div>
            ))}

            <form onSubmit={handleComment} className="comment-form">
              {commentError && <p className="alert alert-error">{commentError}</p>}
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a reply or an update..."
                maxLength={2000}
                required
              />
              <button className="btn btn-primary" disabled={commenting}>
                {commenting ? 'Posting...' : 'Post comment'}
              </button>
            </form>
          </div>
        </div>

        {/* ---------- Right side: details, agent controls, history ---------- */}
        <div className="detail-side">
          <div className="card">
            <h3>Details</h3>
            <dl className="details-list">
              <dt>Category</dt>
              <dd>{labelOf(ticket.category)}</dd>

              {isAgent && (
                <>
                  <dt>Customer</dt>
                  <dd>{ticket.customer?.name} <span className="muted">({ticket.customer?.email})</span></dd>
                </>
              )}

              <dt>Assigned to</dt>
              <dd>{ticket.assignedAgent?.name || <span className="muted">Not assigned yet</span>}</dd>

              <dt>Created</dt>
              <dd>{formatDate(ticket.createdAt)}</dd>

              <dt>Last updated</dt>
              <dd>{formatDate(ticket.updatedAt)}</dd>
            </dl>
          </div>

          {isAgent && (
            <div className="card">
              <h3>Update ticket</h3>

              {updateMessage && <p className="alert alert-success">{updateMessage}</p>}
              {updateError && <p className="alert alert-error">{updateError}</p>}

              <form onSubmit={handleUpdate}>
                {agentsError && <p className="alert alert-error">{agentsError}</p>}

                <label>Status</label>
                <select value={form.status} onChange={(e) => changeForm('status', e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{labelOf(s)}</option>
                  ))}
                </select>

                <label>Priority</label>
                <select value={form.priority} onChange={(e) => changeForm('priority', e.target.value)}>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{PRIORITY_ICONS[p]} {labelOf(p)}</option>
                  ))}
                </select>

                <label>Category</label>
                <select value={form.category} onChange={(e) => changeForm('category', e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{labelOf(c)}</option>
                  ))}
                </select>

                <label>Assign to</label>
                <select value={form.assignedAgent} onChange={(e) => changeForm('assignedAgent', e.target.value)}>
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent._id} value={agent._id}>{agent.name}</option>
                  ))}
                </select>

                <label>Handoff comment (visible to the customer)</label>
                <textarea
                  rows={3}
                  value={handoffComment}
                  onChange={(e) => setHandoffComment(e.target.value)}
                  placeholder="Add context for the next agent and customer..."
                  maxLength={2000}
                />

                <button className="btn btn-primary btn-full" disabled={updating}>
                  {updating ? 'Saving...' : 'Save changes'}
                </button>
              </form>
            </div>
          )}

          <div className="card">
            <h3>History</h3>

            {ticket.history.length === 0 && <p className="muted">No changes yet.</p>}

            <ul className="history-list">
              {ticket.history.map((item, index) => (
                <li key={index}>
                  <strong>{item.by?.name || 'Someone'}</strong> changed {labelOf(item.field).toLowerCase()} from{' '}
                  <em>{labelOf(item.from)}</em> to <em>{labelOf(item.to)}</em>
                  <div className="muted">{formatDate(item.at)}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
