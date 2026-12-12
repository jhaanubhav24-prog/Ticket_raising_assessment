# SupportDesk - Frontend (React + Vite)

## How to run
1. Start the backend (port 3000):   cd Backend && npm install && node server.js
2. Start the frontend:             cd Frontend && npm install && npm run dev
3. Open http://localhost:5173

Run `node seed.js` once in the Backend folder to create the demo agents and customers.
Anyone who signs up on the website becomes a customer.

## Where things live
src/main.jsx            starts the app (Router + AuthProvider)
src/App.jsx             which URL shows which page
src/AuthContext.jsx     who is logged in (user, login, register, logout)
src/api.js              every call to the backend goes through here
src/helpers.js          small helpers (dates, labels, short ids)
src/constants.js        status / priority / category lists
src/components/         Navbar, ProtectedRoute, Badges
src/pages/              Login, Register, Tickets, NewTicket, TicketDetail, Agents
src/styles.css          all the styling

## How each page is written (top to bottom)
state -> useEffect (load data) -> handler functions -> JSX

## Backend details the frontend depends on
- Logout is GET /api/user/logout.
- The login response has no role, so the app calls GET /api/user/me right after login.
- Customers use /api/user/tickets, agents use /api/agent/tickets (each role is blocked from the other).
- Error text arrives as msg, message or errors; api.js handles all three.
- The backend rate limit is 10 requests per 2 minutes per user, so a 429 error shows
  "Too many requests. Try again after N seconds."

## Debugging
Open the browser DevTools -> Network tab and click the failing /api request to see its status and response.
