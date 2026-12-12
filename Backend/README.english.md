# Ticket Raising Backend - English Guide

This backend creates and manages customer support tickets. Customers raise tickets for their issues. Agents view and assign tickets, add comments, and update ticket status.

In the examples, `:id` means a MongoDB ticket or user ID.

## 1. Technology - what does each part do?

- **Node.js + Express**: runs the API server and HTTP routes.
- **MongoDB + Mongoose**: permanently stores users, tickets, comments, and ticket history.
- **Redis**: stores rate-limit counters and a blacklist of logged-out JWTs. Ticket and user records are not stored in Redis.
- **JWT (`jsonwebtoken`)**: proves a user's identity after login. A token is valid for 1 day.
- **bcrypt**: hashes passwords before they are stored in MongoDB. The original password is not stored.
- **Zod**: validates request bodies, query parameters, and IDs.
- **CORS + cookies**: allow the browser frontend to call the API and use an HttpOnly authentication cookie.

## 2. Project structure

```text
Backend/
|-- server.js                     # Express app; connects MongoDB/Redis; starts server
|-- seed.js                       # Adds demo users to MongoDB
|-- package.json                  # Dependencies and npm scripts
|-- src/
    |-- config/
    |   |-- database.js           # MongoDB connection
    |   `-- redis.js              # Redis client and connection
    |-- constants.js              # Roles, ticket statuses, priorities, categories
    |-- controllers/
    |   |-- userController.js     # Register, login, logout, current user
    |   |-- customerController.js # Customer ticket actions
    |   `-- agentController.js    # Agent ticket actions
    |-- middlewars/               # Authentication, role checks, rate limits, user loading
    |-- models/
    |   |-- User.model.js         # User schema
    |   `-- Ticket.js             # Ticket, comments, and history schema
    |-- routes/                   # Maps API endpoints to controllers
    |-- utils/                    # Cookies, JWT blacklist key, token helper
    `-- validators/               # Zod request validation
```

The folder is named `middlewars` in the existing code.

## 3. Run the backend

Requirements: Node.js/npm, a reachable MongoDB database, and a reachable Redis server.

```bash
npm install
node seed.js
node server.js
```

The server listens on port **3000**. There is no `start` script in `package.json`, so use `node server.js`. The current `npm test` command is only a placeholder; it does not run real tests.

Running `seed.js` is optional. It adds demo accounts to MongoDB. Running it again will not create duplicate accounts for the same email, and it will not update an existing user's password.

### Environment configuration

The app needs these environment variables:

- `MONGO_DB_URI` - MongoDB connection string.
- `REDIS_KEY` - password for the configured Redis server.
- `JWT_SECRET` - secret used to create and verify JWTs.
- `CLIENT_URL` - exact frontend origin allowed by CORS.
- `NODE_ENV` - optional; controls production cookie settings.

Keep configuration values in `.env`, and do not share or commit that file. The Redis host and port are currently set in `src/config/redis.js`; update that config if you use a different Redis server.

## 4. Startup and request flow

### Server startup

```text
server.js
  -> connect to MongoDB
  -> connect to Redis
  -> start Express on port 3000
```

The server does not start if the MongoDB or Redis connection fails.

### API request flow

```text
HTTP request
  -> Express JSON/cookie parsing
  -> route
  -> authentication for protected routes
  -> rate limit where configured
  -> load user and check role where configured
  -> Zod validation
  -> controller
  -> MongoDB read/write
  -> JSON response
```

## 5. MongoDB - permanent app data

MongoDB is the permanent data store:

- `User` documents contain a name, unique email, hashed password, role, and verification fields.
- `Ticket` documents contain a title, description, customer, assigned agent, status, priority, and category.
- Comments and ticket-change history are embedded in the Ticket document.
- Mongoose timestamps keep track of when users and tickets are created and updated.

Customers can list and view only their own tickets. Ticket details also include comments and history. Agent changes to status, priority, category, or assignee are recorded in the history.

## 6. Redis - rate limiting and logout

Redis has two main uses:

1. **Rate limiting:** Each request increments a Redis key with `INCR`. The first request sets the key to expire after 120 seconds. When the limit is exceeded, the API returns `429 Too Many Requests`.
2. **JWT blacklist:** On logout, the SHA-256 hash of the current JWT becomes a Redis key. The key expires when the token expires. Protected requests check the same key so a logged-out token should not be accepted again.

### Current rate limits

| Request group | What identifies the Redis key | Limit |
|---|---|---|
| Register/login | Request IP (`req.ip`) | 10 requests per 120 seconds |
| Authenticated routes | User ID (`req.userId`) | 10 requests per 120 seconds |

The authenticated limiter's Redis key is named `auth-rate-limit:ip:...`, but its value is based on the **user ID**, not the IP.

**If Redis is unavailable:** the rate-limit middleware logs the error and allows the request to continue. This means rate limiting fails open during a Redis outage. However, Redis is still required when the app starts.

## 7. Authentication - JWT and cookies

### Login flow

1. The customer sends an email and password to `/api/user/login`.
2. The server compares the password with the bcrypt hash stored in MongoDB.
3. If they match, the server creates a JWT. It contains the user ID, name, email, and role, and expires after 1 day.
4. The JWT is sent in an **HttpOnly cookie** named `token`.

Send the token with a protected API request in either of these ways:

```http
Authorization: Bearer <JWT>
```

Or let the browser send the `token` cookie. If an `Authorization` header is present but has an invalid format, the middleware does not fall back to the cookie.

`HttpOnly` means browser JavaScript cannot directly read the cookie. In production the cookie uses `Secure` and `SameSite=None`; outside production it uses `SameSite=Lax`.

### Middleware order

- **Customer ticket route:** verify JWT -> rate limit -> load user from MongoDB -> check customer role -> controller.
- **Agent route:** verify JWT -> rate limit -> load user from MongoDB -> check agent role -> controller.
- **Register/login:** public routes, but protected by an IP-based rate limit.

### Logout

`GET /api/user/logout` adds the current token to the Redis blacklist and clears the cookie. The current HTTP method is `GET`, although logout changes state.

## 8. Roles and ticket values

Allowed roles:

- `customer`
- `agent`

Allowed ticket statuses:

- `open`
- `in_progress`
- `awaiting_customer`
- `resolved`
- `closed`

Allowed priorities: `low`, `medium`, `high`, `urgent`.

Allowed categories: `billing`, `technical`, `account`, `general`.

New tickets default to priority `medium` and category `general`. When an agent assigns an `open` ticket without sending a different status, its status automatically changes to `in_progress`.

## 9. Demo accounts from `seed.js`

These are **local/demo testing accounts**. Do not use these passwords in production. The seed script hashes the passwords with bcrypt before storing them; the passwords below are only seed input.

| Role | Name | Email | Demo password |
|---|---|---|---|
| Agent | Asha Agent | `agent1@demo.com` | `Agent@123` |
| Agent | Rahul Agent | `agent2@demo.com` | `Agent@123` |
| Customer | Priya Customer | `customer1@demo.com` | `Customer@123` |
| Customer | Amit Customer | `customer2@demo.com` | `Customer@123` |

Seeded users have `emailVerified` set to `true`. The `upsert` prevents duplicate users with the same email. If a user already exists, rerunning the seed does not replace that user's data or password.

## 10. API endpoints

Base URL:

```text
http://localhost:3000
```

For JSON request bodies, set `Content-Type: application/json`.

### User and customer routes

Customer login is required for `/api/user/tickets...` routes.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/user/register` | Create a customer account |
| `POST` | `/api/user/login` | Log in and set the JWT cookie |
| `GET` | `/api/user/me` | Get the logged-in user's details |
| `GET` | `/api/user/logout` | Blacklist the current token and clear the cookie |
| `POST` | `/api/user/tickets` | Create a ticket for yourself |
| `GET` | `/api/user/tickets` | List/filter your tickets |
| `GET` | `/api/user/tickets/:id` | Get your ticket details, comments, and history |
| `POST` | `/api/user/tickets/:id/comments` | Add a comment to your ticket |

Register body:

```json
{
  "name": "Priya Customer",
  "email": "customer@example.com",
  "password": "example-password"
}
```

Login body:

```json
{
  "email": "customer@example.com",
  "password": "example-password"
}
```

Create-ticket body:

```json
{
  "title": "Unable to access my account",
  "description": "I cannot sign in after resetting my password.",
  "priority": "medium",
  "category": "account"
}
```

`title` must be 3-200 characters and `description` must be 10-5000 characters. Priority and category are optional.

Comment body:

```json
{
  "body": "I have added more details about the issue."
}
```

Customer ticket-list query options: `status`, `priority`, `category`, `page`, and `limit`. The default page is `1`, the default limit is `10`, and the maximum limit is `50`.

### Agent routes

All `/api/agent/...` routes require an agent login.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/agent/agents` | Create another agent |
| `GET` | `/api/agent/agents` | List agents |
| `GET` | `/api/agent/customers` | List customers |
| `GET` | `/api/agent/tickets` | List/search/filter tickets |
| `POST` | `/api/agent/tickets` | Create a ticket for a customer |
| `GET` | `/api/agent/tickets/:id` | Get ticket details, comments, and history |
| `PATCH` | `/api/agent/tickets/:id` | Update status/priority/category/assignee |
| `POST` | `/api/agent/tickets/:id/comments` | Add a comment to a ticket |

The agent create-ticket body requires the customer's MongoDB ID:

```json
{
  "customerId": "<customer MongoDB ID>",
  "title": "Payment question",
  "description": "I need help understanding my latest invoice.",
  "priority": "high",
  "category": "billing"
}
```

Agent ticket-update example:

```json
{
  "status": "in_progress",
  "assignedAgent": "<agent MongoDB ID>"
}
```

Send `assignedAgent: null` to unassign a ticket. At least one field must be provided in an update.

Agent ticket-list query options: `status`, `priority`, `category`, `assignee`, `q`, `page`, and `limit`.

- `assignee` can be an agent ID, `me`, or `unassigned`.
- `q` searches ticket titles and descriptions.

## 11. Validation and errors

Zod schemas validate request data. Invalid bodies, queries, or IDs usually return `400`; missing/invalid/expired tokens return `401`; disallowed roles return `403`; missing tickets/users return `404`; and exceeded rate limits return `429`.

The global handler returns `409` for MongoDB duplicate-key errors. Unexpected server errors return `500`.

## 12. Current scope notes

- Email notifications for ticket assignments are not configured.
- The model has `emailVerified` and verification-code fields, but the current API does not show an email-verification flow.
- `/api/user/logout` currently uses `GET`; browser clients should account for its state-changing behavior.
- `npm test` is a placeholder; an automated test suite is not configured yet.
