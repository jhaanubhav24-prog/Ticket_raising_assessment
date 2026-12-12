import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Agents only: the list of agents and a form to add a new agent.
export default function Agents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadAgents();
  }, []);

  async function loadAgents() {
    try {
      const data = await api.get('/agent/agents');
      setAgents(data.agents);
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');
    setSubmitting(true);

    try {
      const data = await api.post('/agent/agents', { name, email, password });
      setFormSuccess(data.agent.name + ' is now an agent.');
      setName('');
      setEmail('');
      setPassword('');
      await loadAgents();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Agents</h1>
      </div>

      <div className="detail-layout">
        <div className="detail-main">
          <div className="card">
            <h3>Support team</h3>

            {listError && <p className="alert alert-error">{listError}</p>}
            {loading && <p className="muted">Loading...</p>}

            {!loading && (
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((agent) => (
                    <tr key={agent._id}>
                      <td>{agent.name}</td>
                      <td className="muted">{agent.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="detail-side">
          <div className="card">
            <h3>Add a new agent</h3>

            {formError && <p className="alert alert-error">{formError}</p>}
            {formSuccess && <p className="alert alert-success">{formSuccess}</p>}

            <form onSubmit={handleSubmit}>
              <label>Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} minLength={2} required />

              <label>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />

              <button className="btn btn-primary btn-full" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create agent'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
