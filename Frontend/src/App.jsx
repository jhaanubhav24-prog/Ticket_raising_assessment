import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Tickets from './pages/Tickets.jsx';
import NewTicket from './pages/NewTicket.jsx';
import TicketDetail from './pages/TicketDetail.jsx';
import Agents from './pages/Agents.jsx';

function NotificationToast() {
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    function showNotification(event) {
      setNotification(event.detail);
      window.clearTimeout(showNotification.timeout);
      showNotification.timeout = window.setTimeout(() => setNotification(null), 5000);
    }

    window.addEventListener('app-notification', showNotification);
    return () => {
      window.removeEventListener('app-notification', showNotification);
      window.clearTimeout(showNotification.timeout);
    };
  }, []);

  if (!notification) return null;

  return (
    <div className="notification-toast alert-error" role="alert">
      <span>{notification.message}</span>
      <button
        type="button"
        className="notification-close"
        aria-label="Dismiss notification"
        onClick={() => setNotification(null)}
      >
        &times;
      </button>
    </div>
  );
}

// This file only says "which URL shows which page".
export default function App() {
  return (
    <>
      <Navbar />
      <NotificationToast />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/tickets" replace />} />

          {/* Pages for visitors who are not logged in */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Pages that need a login */}
          <Route path="/tickets" element={<ProtectedRoute><Tickets /></ProtectedRoute>} />
          <Route path="/tickets/new" element={<ProtectedRoute><NewTicket /></ProtectedRoute>} />
          <Route path="/tickets/:id" element={<ProtectedRoute><TicketDetail /></ProtectedRoute>} />

          {/* Agents only */}
          <Route path="/agents" element={<ProtectedRoute role="agent"><Agents /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/tickets" replace />} />
        </Routes>
      </main>
    </>
  );
}
