import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { PRIORITIES, PRIORITY_ICONS, CATEGORIES } from '../constants.js';
import { labelOf, apiBaseFor } from '../helpers.js';

// A customer raises a ticket for themselves.
// An agent can raise a ticket on behalf of any customer, so they must pick one.
export default function NewTicket() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAgent = user.role === 'agent';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [category, setCategory] = useState('general');
  const [customerId, setCustomerId] = useState('');

  const [customers, setCustomers] = useState([]); // used by agents only
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // For agents, load the customers for the dropdown
  useEffect(() => {
    if (!isAgent) return;

    api
      .get('/agent/customers')
      .then((data) => setCustomers(data.customers))
      .catch((err) => setError(err.message));
  }, [isAgent]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const body = { title, description, priority, category };
    if (isAgent) {
      body.customerId = customerId;
    }

    try {
      const data = await api.post(apiBaseFor(user) + '/tickets', body);
      navigate('/tickets/' + data.ticket._id); // open the new ticket
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="narrow">
      <div className="page-header">
        <h1>Raise a ticket</h1>
      </div>

      <div className="card">
        {error && <p className="alert alert-error">{error}</p>}

        <form onSubmit={handleSubmit}>
          {isAgent && (
            <>
              <label>Customer</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                <option value="">Select a customer</option>
                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name} ({customer.email})
                  </option>
                ))}
              </select>
            </>
          )}

          <label>Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Describe the problem in one line"
            minLength={3}
            maxLength={200}
            required
          />

          <label>Description</label>
          <textarea
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What happened, when did it happen, and what have you already tried?"
            minLength={10}
            maxLength={5000}
            required
          />

          <div className="two-cols">
            <div>
              <label>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{PRIORITY_ICONS[p]} {labelOf(p)}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{labelOf(c)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit ticket'}
            </button>
            <Link to="/tickets" className="btn btn-light">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
