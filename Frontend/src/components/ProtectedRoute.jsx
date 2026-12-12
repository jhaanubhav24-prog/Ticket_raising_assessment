import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

// Wrap a page in this and only logged-in users can see it.
// With role="agent", only agents can see it.
export default function ProtectedRoute({ children, role }) {
  const { user, loading, authError, refreshUser } = useAuth();

  if (loading) {
    return <p className="muted">Loading...</p>;
  }

  if (authError) {
    return (
      <div className="card">
        <p className="alert alert-error">{authError}</p>
        <button className="btn btn-primary" onClick={refreshUser}>Retry connection</button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to="/tickets" replace />;
  }

  return children;
}
