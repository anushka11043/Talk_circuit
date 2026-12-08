# Talk Circuit

Talk Circuit is a full-stack, real-time chat application built as an internship project. Users can create an account, sign in, and exchange messages in a shared chat room. Socket.IO delivers messages live, and MongoDB stores them so users can return to their conversation history.

## Features

- **Authentication** — Account registration with unique usernames, bcrypt password hashing, and JWT sessions stored in HTTP-only cookies.
- **Live messaging** — Send and receive messages without refreshing the page.
- **Chat history** — Load recent messages from MongoDB after signing in.
- **Online presence** — See who is connected and search the online user list by username.
- **Typing indicators** — See when another user is typing a message.
- **Responsive interface** — A Tailwind CSS dashboard with username initials, message timestamps, and subtle animations.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Lucide React |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Real-time communication | Socket.IO |
| Authentication | JWT, HTTP-only cookies, bcrypt |
| API testing | Postman |

## Project Structure

```text
/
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

## Run Locally

### Requirements

- Node.js 22 or newer and npm
- A local MongoDB instance or a MongoDB Atlas connection string

### Backend setup

Create a `.env` file inside `Backend/`:

```env
PORT=3000
APP_ORIGIN=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/relay_chat
JWT_SECRET=replace_with_a_generated_secret
```

For MongoDB Atlas, use your Atlas connection string as `MONGO_URI`. Generate a random JWT secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and save the output in `.env`. The `.env` file should stay outside version control.

From the `Backend/` folder, install dependencies with `npm install` and start the server with `npm start`. You can check the server and database at [localhost:3000/api/health](http://localhost:3000/api/health).

### Frontend setup

With the backend running, open `Frontend/` in a second terminal. Run `npm install` and then `npm run dev`. Open [localhost:5173](http://localhost:5173). The Vite proxy forwards API and Socket.IO traffic to the backend.

## Try the App

1. In Postman, send `POST http://localhost:3000/api/auth/signup` with a JSON body. Create two accounts with different usernames.

   ```json
   {
     "username": "demo_user",
     "password": "examplePass123"
   }
   ```

2. Open the app in a regular browser window and an incognito window. Sign in with a different account in each.
3. Send a message from one window. It should appear live in the other. Refresh and sign in again to check that the message is still there.
4. Type a message in one window and watch the typing indicator in the other. Sign out from one window to check that the online list updates.

## API Reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check server and database status |
| `POST` | `/api/auth/signup` | Create a user account |
| `POST` | `/api/auth/login` | Verify credentials and set the session cookie |
| `GET` | `/api/auth/me` | Return the signed-in user's profile |
| `POST` | `/api/auth/logout` | Clear the session cookie |
| `GET` | `/api/messages` | Load recent messages for an authenticated user |

## How Messaging Works

1. The frontend opens a Socket.IO connection after sign-in. The backend verifies the session cookie during the connection handshake.
2. The client submits a message through `message:send`. The backend validates the text and saves the message with the authenticated sender's details.
3. The backend broadcasts the saved message through `message:new`. Connected clients display it immediately.

