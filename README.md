# Talk Circuit

Talk Circuit is a full-stack, real-time chat application built as an internship project. Users can create an account, sign in, and join a shared conversation. Messages appear live through Socket.IO and are stored in MongoDB so users can return to their chat history.

## Features

- Account registration with unique usernames and bcrypt password hashing
- JWT authentication using an HTTP-only cookie
- Protected profile and message history endpoints
- Real-time messaging in a shared chat room
- Live online user list with username search
- Typing indicators and connection status
- Message timestamps and username initials as avatars
- Responsive interface styled with Tailwind CSS

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Lucide React |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Real-time communication | Socket.IO |
| Authentication | JSON Web Tokens, HTTP-only cookies, bcrypt |
| API testing | Postman |

## Project Structure

```text
Talk Circuit/
├── Backend/
│   └── src/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── socket/
│       └── index.js
├── Frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       └── index.css
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22 or newer and npm
- A running local MongoDB instance or a MongoDB Atlas connection string

### 1. Configure the backend

From the project root, open a terminal and install the backend dependencies:

```bash
cd Backend
npm install
```

Create `Backend/.env`:

```env
PORT=3000
APP_ORIGIN=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/relay_chat
JWT_SECRET=replace_with_a_generated_secret
```

If you use MongoDB Atlas, replace the local `MONGO_URI` with your Atlas connection string. Generate a JWT secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the generated value into `JWT_SECRET`. Keep `.env` out of Git.

Start the backend:

```bash
npm start
```

The API runs at `http://localhost:3000`. To check the server and database connection, open `http://localhost:3000/api/health`.

### 2. Start the frontend

Keep the backend running. Open a second terminal from the project root:

```bash
cd Frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite proxy forwards `/api` and `/socket.io` requests to the backend.

## Demo Workflow

1. **Create two accounts in Postman.** Send `POST http://localhost:3000/api/auth/signup` with **Body → raw → JSON**. Use a different username for each account.

   ```json
   {
     "username": "demo_user",
     "password": "examplePass123"
   }
   ```

2. **Sign in from two browser sessions.** Open the app in a regular window and an incognito window. Sign in with a different account in each window.
3. **Test live messaging.** Send a message from one window and check that it appears in the other without refreshing. Refresh and sign in again to check saved history.
4. **Test presence and typing.** Check that both users appear online. Type in one window and watch the typing indicator in the other. Sign out from one window and check that the online list updates.

## API Reference

| Method | Endpoint | Purpose | Login required |
|---|---|---|---|
| `GET` | `/api/health` | Check server and database status | No |
| `POST` | `/api/auth/signup` | Register a new user | No |
| `POST` | `/api/auth/login` | Verify credentials and set the session cookie | No |
| `GET` | `/api/auth/me` | Return the signed-in user's profile | Yes |
| `POST` | `/api/auth/logout` | Clear the session cookie | No |
| `GET` | `/api/messages` | Load recently saved messages | Yes |

## How Real-Time Chat Works

The frontend opens a Socket.IO connection after sign-in. The backend verifies the session cookie during the socket handshake. When a user sends a message, the server validates it, saves it to MongoDB, and broadcasts the saved message to connected clients.

| Socket event | Direction | Purpose |
|---|---|---|
| `message:send` | Client → Server | Submit a message and receive confirmation |
| `message:new` | Server → Client | Deliver a newly saved message |
| `presence:update` | Server → Client | Update the online user list |
| `typing:set` | Client → Server | Report typing activity |
| `typing:update` | Server → Client | Update the typing indicator |

