// These lists mirror Backend/src/constants.js.
// If you change them in the backend, change them here too.

export const STATUSES = ['open', 'in_progress', 'awaiting_customer', 'resolved', 'closed'];
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const PRIORITY_ICONS = { low: '↓', medium: '●', high: '↑', urgent: '⚠' };
export const CATEGORIES = ['billing', 'technical', 'account', 'general'];
