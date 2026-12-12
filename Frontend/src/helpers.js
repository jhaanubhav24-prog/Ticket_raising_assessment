// Small helper functions used by several pages.

// "in_progress" -> "In progress"
export function labelOf(value) {
  if (!value) return '';
  const text = value.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// A Mongo id is very long, so on screen we show only the last 6 characters: "#A1B2C3"
export function shortId(id) {
  return '#' + String(id).slice(-6).toUpperCase();
}

export function formatDate(dateString) {
  return new Date(dateString).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Customers and agents use different URLs in the backend:
//   customer -> /user/tickets
//   agent    -> /agent/tickets
// (A customer cannot call /agent/* and an agent cannot call /user/tickets.)
export function apiBaseFor(user) {
  return user.role === 'agent' ? '/agent' : '/user';
}
