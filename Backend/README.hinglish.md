# Ticket Raising Backend - Hinglish Guide

Ye backend customer support tickets create aur manage karne ke liye hai. Customers apne issues ke tickets raise karte hain. Agents tickets dekhte hain, assign karte hain, comments add karte hain aur status update karte hain.

Is guide mein simple Hinglish use ki gayi hai. Code examples mein `:id` ka matlab MongoDB ka ticket ya user ID hai.

## 1. Tech stack - kaun kya karta hai?

- **Node.js + Express**: API server aur HTTP routes chalata hai.
- **MongoDB + Mongoose**: users, tickets, comments aur ticket history permanently store hote hain.
- **Redis**: rate-limit counters aur logout kiye gaye JWT tokens ki blacklist rakhta hai. Tickets aur users Redis mein store nahi hote.
- **JWT (`jsonwebtoken`)**: login ke baad user ki identity prove karta hai. Token 1 day ke liye valid hota hai.
- **bcrypt**: password ko hash karke MongoDB mein save karta hai; original password store nahi hota.
- **Zod**: request body, query parameters aur IDs validate karta hai.
- **CORS + cookies**: browser frontend ko API call aur HttpOnly auth cookie use karne dete hain.

## 2. Project structure

```text
Backend/
|-- server.js                     # Express app; MongoDB/Redis connect; server start
|-- seed.js                       # MongoDB mein demo users add karta hai
|-- package.json                  # Dependencies aur npm scripts
|-- src/
    |-- config/
    |   |-- database.js           # MongoDB connection
    |   `-- redis.js              # Redis client aur connection
    |-- constants.js              # Roles, ticket statuses, priorities, categories
    |-- controllers/
    |   |-- userController.js     # Register, login, logout, current user
    |   |-- customerController.js # Customer ticket actions
    |   `-- agentController.js    # Agent ticket actions
    |-- middlewars/               # Auth, role checks, rate limits, user loading
    |-- models/
    |   |-- User.model.js         # User schema
    |   `-- Ticket.js             # Ticket, comments aur history schema
    |-- routes/                   # API endpoints ko controllers se jodta hai
    |-- utils/                    # Cookies, JWT blacklist key, token helper
    `-- validators/               # Zod request validation
```

`middlewars` folder ka spelling code mein isi tarah hai.

## 3. Backend kaise run karein

Requirements: Node.js/npm, reachable MongoDB database aur reachable Redis server.

```bash
npm install
node seed.js
node server.js
```

Server port **3000** par start hota hai. `package.json` mein `start` script configured nahi hai, isliye `node server.js` chalayein. Abhi `npm test` actual tests nahi chalata; woh placeholder script hai.

`seed.js` optional hai. Isse demo accounts MongoDB mein bante hain. Dobara chalane par same email ke duplicate accounts nahi bante aur existing user ka password update nahi hota.

### Environment configuration

App ko ye environment variables chahiye:

- `MONGO_DB_URI` - MongoDB connection string.
- `REDIS_KEY` - configured Redis server ka password.
- `JWT_SECRET` - JWT create aur verify karne ka secret.
- `CLIENT_URL` - frontend ka exact origin; CORS allow-list ke liye.
- `NODE_ENV` - production cookie settings ke liye optional.

Values `.env` mein rakhein aur us file ko share/commit na karein. Redis host aur port filhaal `src/config/redis.js` mein code ke andar set hain; alag Redis server use karne par config update karna hoga.

## 4. App startup aur request flow

### Server startup

```text
server.js
  -> MongoDB se connect
  -> Redis se connect
  -> Port 3000 par Express server start
```

MongoDB ya Redis connection fail ho to server start nahi hota.

### API request ka flow

```text
HTTP request
  -> Express JSON/cookie parsing
  -> route
  -> protected route ho to authentication
  -> jahan configured ho wahan rate limit
  -> user load aur role check
  -> Zod validation
  -> controller
  -> MongoDB read/write
  -> JSON response
```

## 5. MongoDB - app ka permanent data

MongoDB app ka permanent data store hai:

- `User` documents mein name, unique email, hashed password, role aur verification fields hote hain.
- `Ticket` documents mein title, description, customer, assigned agent, status, priority aur category hote hain.
- Comments aur ticket changes ki history Ticket document ke andar save hote hain.
- Mongoose timestamps user/ticket ke create aur update time maintain karte hain.

Customers sirf apne tickets ki list aur detail dekh sakte hain. Ticket detail mein comments aur history bhi hoti hai. Agent ke status, priority, category ya assignee updates history mein record hote hain.

## 6. Redis - rate limiting aur logout

Redis ke do main uses hain:

1. **Rate limiting:** Har request par Redis key ka count `INCR` se badhta hai. Pehli request par key ko 120 seconds ki expiry milti hai. Limit cross hone par API `429 Too Many Requests` deti hai.
2. **JWT blacklist:** Logout par current JWT ka SHA-256 hash Redis key banta hai. Key token ke expiry time par expire hoti hai. Protected request par middleware wahi key check karta hai, taaki logged-out token dobara accept na ho.

### Current rate limits

| Request group | Redis key kis par based hai | Limit |
|---|---|---|
| Register/login | Request IP (`req.ip`) | 120 seconds mein 10 requests |
| Authenticated routes | User ID (`req.userId`) | 120 seconds mein 10 requests |

Authenticated limiter ki Redis key ka naam `auth-rate-limit:ip:...` hai, lekin ismein IP nahi, **user ID** use hoti hai.

**Redis unavailable ho to:** rate-limit middleware error log karke request ko aage jaane deta hai. Matlab Redis outage ke waqt rate limiting fail-open hoti hai. Lekin app startup par Redis connection required hai.

## 7. Authentication - JWT aur cookies

### Login flow

1. Customer `/api/user/login` par email aur password bhejta hai.
2. Server password ko MongoDB mein saved bcrypt hash se compare karta hai.
3. Password match ho to server JWT banata hai. JWT mein user ID, name, email aur role hota hai; expiry 1 day hai.
4. JWT `token` naam ki **HttpOnly cookie** mein bheja jata hai.

Protected API call mein token in dono mein se kisi ek tarah bhej sakte hain:

```http
Authorization: Bearer <JWT>
```

Ya browser `token` cookie bhej sakta hai. Agar `Authorization` header diya ho par format galat ho, middleware cookie par fallback nahi karta.

`HttpOnly` ka matlab browser JavaScript cookie ko directly read nahi kar sakti. Production mein cookie `Secure` aur `SameSite=None` hoti hai; non-production mein `SameSite=Lax` hoti hai.

### Middleware order

- **Customer ticket route:** JWT verify -> rate limit -> MongoDB se user load -> customer role check -> controller.
- **Agent route:** JWT verify -> rate limit -> MongoDB se user load -> agent role check -> controller.
- **Register/login:** public routes hain, lekin IP-based rate limit ke peeche hain.

### Logout

`GET /api/user/logout` current token ko Redis blacklist mein rakhta hai aur cookie clear karta hai. Is endpoint ka current HTTP method `GET` hai, halaanki logout ek state-changing action hai.

## 8. Roles aur ticket values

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

Ticket create karte waqt priority default `medium` aur category default `general` hoti hai. Agent kisi `open` ticket ko assign kare aur request mein alag status na bheje, to status automatically `in_progress` ho jata hai.

## 9. `seed.js` ke demo accounts

Ye **local/demo testing accounts** hain. Production mein in passwords ko use na karein. Seed script passwords ko bcrypt se hash karke save karta hai; neeche diye gaye passwords sirf seed input hain.

| Role | Name | Email | Demo password |
|---|---|---|---|
| Agent | Asha Agent | `agent1@demo.com` | `Agent@123` |
| Agent | Rahul Agent | `agent2@demo.com` | `Agent@123` |
| Customer | Priya Customer | `customer1@demo.com` | `Customer@123` |
| Customer | Amit Customer | `customer2@demo.com` | `Customer@123` |

Seeded users ka `emailVerified` field `true` hota hai. `upsert` ki wajah se same email ke duplicate users nahi bante; pehle se maujood user ka data/password seed dobara chalane par replace nahi hota.

## 10. API endpoints

Base URL:

```text
http://localhost:3000
```

JSON body ke saath `Content-Type: application/json` set karein.

### User aur customer routes

`/api/user/tickets...` routes ke liye customer login required hai.

| Method | Path | Kaam |
|---|---|---|
| `POST` | `/api/user/register` | Customer account create |
| `POST` | `/api/user/login` | Login; JWT cookie set |
| `GET` | `/api/user/me` | Logged-in user ki details |
| `GET` | `/api/user/logout` | Current token blacklist, cookie clear |
| `POST` | `/api/user/tickets` | Apne liye ticket create |
| `GET` | `/api/user/tickets` | Apne tickets list/filter |
| `GET` | `/api/user/tickets/:id` | Apne ticket ki detail, comments, history |
| `POST` | `/api/user/tickets/:id/comments` | Apne ticket par comment add |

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

Ticket create body:

```json
{
  "title": "Unable to access my account",
  "description": "I cannot sign in after resetting my password.",
  "priority": "medium",
  "category": "account"
}
```

`title` 3-200 characters aur `description` 10-5000 characters honi chahiye. Priority/category optional hain.

Comment body:

```json
{
  "body": "I have added more details about the issue."
}
```

Customer ticket list query options: `status`, `priority`, `category`, `page`, `limit`. Page default `1`, limit default `10`, maximum limit `50`.

### Agent routes

Saare `/api/agent/...` routes ke liye agent login required hai.

| Method | Path | Kaam |
|---|---|---|
| `POST` | `/api/agent/agents` | Naya agent create |
| `GET` | `/api/agent/agents` | Agent list |
| `GET` | `/api/agent/customers` | Customer list |
| `GET` | `/api/agent/tickets` | Tickets list/search/filter |
| `POST` | `/api/agent/tickets` | Kisi customer ke liye ticket create |
| `GET` | `/api/agent/tickets/:id` | Ticket detail, comments, history |
| `PATCH` | `/api/agent/tickets/:id` | Status/priority/category/assignee update |
| `POST` | `/api/agent/tickets/:id/comments` | Ticket par comment add |

Agent create-ticket body mein customer ka MongoDB ID required hai:

```json
{
  "customerId": "<customer MongoDB ID>",
  "title": "Payment question",
  "description": "I need help understanding my latest invoice.",
  "priority": "high",
  "category": "billing"
}
```

Agent ticket update example:

```json
{
  "status": "in_progress",
  "assignedAgent": "<agent MongoDB ID>"
}
```

`assignedAgent: null` bhejne se ticket unassign hota hai. Update mein kam se kam ek field bhejna zaroori hai.

Agent ticket list query options: `status`, `priority`, `category`, `assignee`, `q`, `page`, `limit`.

- `assignee` agent ID, `me`, ya `unassigned` ho sakta hai.
- `q` ticket title/description mein text search karta hai.

## 11. Validation aur errors

Request data Zod schemas se validate hota hai. Invalid body/query/ID par aam taur par `400`; missing/invalid/expired token par `401`; role allowed na ho to `403`; missing ticket/user par `404`; rate limit cross ho to `429` milta hai.

MongoDB duplicate-key error ke liye global handler `409` bhejta hai. Unexpected server errors `500` return karte hain.

## 12. Abhi project mein kya included nahi hai?

- Agent assignment par email notification configured nahi hai.
- `emailVerified` aur verification-code fields model mein hain, lekin current API mein email verification flow nahi dikh raha.
- `/api/user/logout` abhi `GET` hai; browser clients ko iska effect samajhkar call karna chahiye.
- `npm test` placeholder hai; automated test suite abhi configured nahi hai.
