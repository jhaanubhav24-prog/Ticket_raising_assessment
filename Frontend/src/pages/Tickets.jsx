import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { STATUSES, PRIORITIES, PRIORITY_ICONS, CATEGORIES } from '../constants.js';
import { labelOf, shortId, formatDate, apiBaseFor } from '../helpers.js';
import { StatusBadge, PriorityBadge } from '../components/Badges.jsx';

// The ticket list page.
// A customer sees only their own tickets. An agent sees everyone's tickets.
// The backend handles that difference, we just call a different URL.

const emptyFilters = { status: '', priority: '', category: '', assignee: '', q: '' };

export default function Tickets() {
  const { user } = useAuth();
  const isAgent = user.role === 'agent';

  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(emptyFilters);
  const [searchText, setSearchText] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Whenever the filters or the page change, load the tickets again
  useEffect(() => {
    loadTickets();
  }, [filters, page]);

  async function loadTickets() {
    setLoading(true);
    setError('');

    // Build the query string from the filters that are filled in.
    // The backend rejects empty values, so empty filters are not sent.
    const params = new URLSearchParams();
    params.set('page', page);
    params.set('limit', 10);
    for (const key in filters) {
      if (filters[key]) {
        params.set(key, filters[key]);
      }
    }

    try {
      const data = await api.get(apiBaseFor(user) + '/tickets?' + params.toString());
      setTickets(data.tickets);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Changing a filter always goes back to the first page
  function changeFilter(name, value) {
    setFilters({ ...filters, [name]: value });
    setPage(1);
  }

  function handleSearch(event) {
    event.preventDefault();
    changeFilter('q', searchText.trim());
  }

  function clearFilters() {
    setFilters(emptyFilters);
    setSearchText('');
    setPage(1);
  }

  const filtersApplied = Object.values(filters).some((value) => value !== '');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isAgent ? 'All tickets' : 'My tickets'}</h1>
          <p className="muted">{total} ticket(s)</p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">+ New ticket</Link>
      </div>

      {/* ---- Filters ---- */}
      <div className="card filters">
        {isAgent && (
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by title or description"
            />
            <button className="btn btn-light">Search</button>
          </form>
        )}

        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter('status', e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{labelOf(s)}</option>
            ))}
          </select>

          <select value={filters.priority} onChange={(e) => changeFilter('priority', e.target.value)}>
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{PRIORITY_ICONS[p]} {labelOf(p)}</option>
            ))}
          </select>

          <select value={filters.category} onChange={(e) => changeFilter('category', e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{labelOf(c)}</option>
            ))}
          </select>

          {isAgent && (
            <select value={filters.assignee} onChange={(e) => changeFilter('assignee', e.target.value)}>
              <option value="">Any assignee</option>
              <option value="me">Assigned to me</option>
              <option value="unassigned">Unassigned</option>
            </select>
          )}

          {filtersApplied && (
            <button className="btn btn-light" onClick={clearFilters}>Clear filters</button>
          )}
        </div>
      </div>

      {/* ---- List ---- */}
      {error && <p className="alert alert-error">{error}</p>}
      {loading && <p className="muted">Loading tickets...</p>}

      {!loading && !error && tickets.length === 0 && (
        <div className="card empty">
          <p>No tickets found.</p>
          {!filtersApplied && <Link to="/tickets/new">Raise your first ticket</Link>}
        </div>
      )}

      {!loading && tickets.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Category</th>
                {isAgent ? <th>Customer</th> : <th>Assigned to</th>}
                {isAgent && <th>Assigned agent</th>}
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket._id}>
                  <td className="muted">{shortId(ticket._id)}</td>
                  <td>
                    <Link to={'/tickets/' + ticket._id} className="ticket-link">{ticket.title}</Link>
                  </td>
                  <td><StatusBadge status={ticket.status} /></td>
                  <td><PriorityBadge priority={ticket.priority} /></td>
                  <td>{labelOf(ticket.category)}</td>
                  <td>
                    {isAgent
                      ? ticket.customer?.name
                      : ticket.assignedAgent?.name || <span className="muted">Not assigned yet</span>}
                  </td>
                  {isAgent && (
                    <td>{ticket.assignedAgent?.name || <span className="muted">Unassigned</span>}</td>
                  )}
                  <td className="muted">{formatDate(ticket.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ---- Pagination ---- */}
      {pages > 1 && (
        <div className="pagination">
          <button className="btn btn-light" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>Page {page} of {pages}</span>
          <button className="btn btn-light" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
