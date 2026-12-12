import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/tickets" className="brand">SupportDesk</Link>

        {user ? (
          <nav className="nav-links">
            <NavLink to="/tickets" end>Tickets</NavLink>
            <NavLink to="/tickets/new">New ticket</NavLink>
            {user.role === 'agent' && <NavLink to="/agents">Agents</NavLink>}

            <span className="nav-user">
              {user.name} <span className="role-tag">{user.role}</span>
            </span>
            <button className="btn btn-light btn-small" onClick={handleLogout}>Log out</button>
          </nav>
        ) : (
          <nav className="nav-links">
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Sign up</NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
