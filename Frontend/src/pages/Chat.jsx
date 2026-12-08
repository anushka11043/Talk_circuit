import { useEffect, useRef, useState } from "react";
import { Hash, LogOut, MessageCircle, Search, Send } from "lucide-react";
import { io } from "socket.io-client";
import Avatar from "../components/Avatar.jsx";

function mergeMessages(current, incoming) {
  const byId = new Map(
    [...current, ...incoming].map((message) => [message.id, message]),
  );

  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export default function Chat({ user, onLogout }) {
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const historyRef = useRef(null);

  useEffect(() => {
    const socket = io({ autoConnect: false });
    socketRef.current = socket;
    let historyRequest;

    socket.on("connect", async () => {
      setConnected(true);
      setLoadingHistory(true);
      setError("");

      historyRequest?.abort();
      const controller = new AbortController();
      historyRequest = controller;

      try {
        const response = await fetch("/api/messages", {
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Could not load chat history.");

        const { messages: savedMessages } = await response.json();

        if (!controller.signal.aborted) {
          setMessages((current) => mergeMessages(current, savedMessages));
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Could not load chat history.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingHistory(false);
        }
      }
    });

socket.on("message:new", (message) => {
  setMessages((current) => mergeMessages(current, [message]));
});

socket.on("presence:update", setOnlineUsers);
socket.on("typing:update", setTypingUsers);

function clearConnectionState() {
  historyRequest?.abort();
  setConnected(false);
  setLoadingHistory(false);
  setOnlineUsers([]);
  setTypingUsers([]);
}

socket.on("disconnect", clearConnectionState);

socket.on("connect_error", () => {
  clearConnectionState();
  setError("Could not connect to chat. If your session ended, sign in again.");
});

socket.connect();

return () => {
  historyRequest?.abort();
  socket.removeAllListeners();
  socket.disconnect();
  socketRef.current = null;
};
}, []);

useEffect(() => {
const history = historyRef.current;

if (history) {
  history.scrollTop = history.scrollHeight;
}
}, [messages]);

function handleDraftChange(event) {
const value = event.target.value;
setText(value);

const socket = socketRef.current;

if (socket?.connected) {
  socket.emit("typing:set", Boolean(value.trim()));
}
}

async function sendMessage(event) {
event.preventDefault();

const draft = text.trim();
const socket = socketRef.current;

if (!draft || !socket?.connected || sending) return;

setSending(true);
setError("");

try {
  const result = await socket
    .timeout(5000)
    .emitWithAck("message:send", { text: draft });

  if (result.error) throw new Error(result.error);

  setMessages((current) => mergeMessages(current, [result.message]));
  setText("");

  if (socket.connected) {
    socket.emit("typing:set", false);
  }
} catch (error) {
  setError(error.message || "Could not send your message.");
} finally {
  setSending(false);
}
}
async function logout() {
  setSigningOut(true);
  setError("");

  try {
    const response = await fetch("/api/auth/logout", { method: "POST" });

    if (!response.ok) throw new Error("Logout failed.");

    onLogout();
  } catch {
    setError("Could not sign out. Please try again.");
  } finally {
    setSigningOut(false);
  }
}

const otherTypists = typingUsers.filter((member) => member.id !== user.id);

let typingMessage = "";

if (otherTypists.length === 1) {
  typingMessage = `${otherTypists[0].username} is typing…`;
} else if (otherTypists.length > 1) {
  typingMessage = `${otherTypists.length} people are typing…`;
}

const query = search.trim().toLowerCase();
const visibleUsers = onlineUsers.filter((member) =>
  member.username.toLowerCase().includes(query),
);

return (
  <main className=" chat-enter h-[100dvh] w-full overflow-hidden bg-[#edf1fb] p-2 text-slate-900 sm:p-4">
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_minmax(0,1fr)] gap-2 sm:gap-3 lg:grid-cols-[64px_275px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[68px_310px_minmax(0,1fr)]">
      <nav
        aria-label="Relay"
        className="flex items-center justify-between px-3 py-2 text-white shadow-lg circuit-rail rounded-2xl bg-gradient-to-br from-violet-700 to-indigo-900 shadow-violet-900/15 lg:flex-col lg:px-2 lg:py-4"
      >
        <a
          href="#general-chat"
          aria-label="General Chat"
          className="grid w-10 h-10 place-items-center rounded-xl bg-white/15 hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <MessageCircle size={21} aria-hidden="true" />
        </a>




<button
type="button"
onClick={logout}
disabled={signingOut}
aria-label={signingOut ? "Signing out" : "Sign out"}
title="Sign out"
className="grid w-10 h-10 place-items-center rounded-xl hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50"
>
<LogOut size={19} aria-hidden="true" />
</button>
</nav>

<aside aria-label="Channels and online people" className="grid min-w-0 min-h-0 gap-2 lg:flex lg:flex-col lg:gap-3">
<label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-violet-400">
<Search size={17} aria-hidden="true" className="shrink-0 text-slate-500" />
<input
  type="search"
  aria-label="Search online people"
  placeholder="Search online people"
  value={search}
  onChange={(event) => setSearch(event.target.value)}
  className="flex-1 min-w-0 text-base bg-transparent outline-none placeholder:text-slate-500 lg:text-sm"
/>
</label>

<div className="hidden p-3 bg-white border shadow-sm rounded-2xl border-slate-200 lg:block">
<h2 className="px-2 pb-2 text-sm font-semibold text-slate-700">Channels</h2>

{/* <a
  href="#general-chat"
  className="flex items-center gap-3 rounded-xl bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-800"
>
  <Hash size={17} aria-hidden="true" />
  General Chat
</a> */}
{/* <a
  href="#general-chat"
  className="flex items-center gap-3 rounded-xl bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-800"
>
  <Hash size={17} aria-hidden="true" />
  Relay Lounge
</a> */}

<a
  href="#general-chat"
  className="flex items-center gap-3 rounded-xl bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-800"
>
  <img
    src="/chatLogo.png"
    alt=""
    className="object-cover w-8 h-8 rounded-full shrink-0 ring-2 ring-white"
  />
  <span className="truncate">Talk Circuit</span>
</a>

</div>

<section aria-labelledby="people-title" className="min-h-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm lg:flex-1 lg:overflow-y-auto lg:rounded-2xl lg:p-4">
<div className="flex items-center justify-between gap-2 mb-2">
  <h2 id="people-title" className="text-sm font-semibold">Online people</h2>
  {connected && (
    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">
      {onlineUsers.length}
    </span>
  )}
</div>

{!connected && (
  <p className="text-xs text-slate-600">Presence unavailable while offline.</p>
)}

{connected && visibleUsers.length === 0 && (
  <p className="text-xs text-slate-600">
    {query ? "No matching users." : "No users online yet."}
  </p>
)}

<ul className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-x-visible">
  {visibleUsers.map((member) => (
    <li key={member.id} className="flex shrink-0 items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 lg:min-w-0 lg:px-3 lg:py-2.5">
      {/* <span
        aria-hidden="true"
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-800 lg:h-9 lg:w-9"
      >
        {member.username.slice(0, 2).toUpperCase()}
      </span> */}
      {/* <Avatar username={member.username} avatarUrl={member.avatarUrl} /> */}
      <Avatar username={member.username} />
      
      <span className="max-w-[10rem] truncate text-xs font-medium lg:min-w-0 lg:max-w-none lg:flex-1 lg:text-sm">
        {member.username}
        {member.id === user.id && (
          <span className="ml-1 text-violet-700">(you)</span>
        )}
      </span>
      <span aria-hidden="true" className="w-2 h-2 rounded-full shrink-0 bg-emerald-500" />
    </li>
  ))}
</ul>
</section>
</aside>

<section
id="general-chat"
tabIndex={-1}
aria-labelledby="chat-title"
className="flex flex-col min-w-0 min-h-0 overflow-hidden bg-white border shadow-sm rounded-2xl border-slate-200 sm:rounded-3xl"
>
<header className="flex items-center gap-3 px-4 py-3 border-b shrink-0 border-slate-200 sm:px-6 sm:py-4">
{/* <span aria-hidden="true" className="grid w-10 h-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
  <Hash size={21} />
</span> */}
<img
  src="/chatLogo.png"
  alt=""
  className="object-contain rounded-lg h-9 w-9 shrink-0"
/>
<div className="min-w-0">
  <h1 id="chat-title" className="font-semibold tracking-tight truncate sm:text-lg">Talk Circuit</h1>
  <p role="status" className={`text-xs ${connected ? "text-emerald-700" : "text-amber-800"}`}>
    {connected ? "Connected" : "Disconnected"}
  </p>
</div>
</header>
<div
            ref={historyRef}
            role="log"
            aria-label="Chat messages"
            tabIndex={0}
            className="flex-1 min-h-0 px-4 py-5 space-y-4 overflow-y-auto bg-gradient-to-b from-white to-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-400 sm:px-6"
          >
            {messages.length === 0 && connected && !error && (
              <p className="py-8 text-sm text-center text-slate-600">
                {loadingHistory ? "Loading messages…" : "Start the conversation with a message."}
              </p>
            )}

            {messages.map((message) => {
              const own = message.userId === user.id;
              const time = message.createdAt
                ? new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : "";

              return (
                // <article key={message.id} 
                // className={`message-enter flex ${own ? "justify-end" : ""}`}>
                <article
  key={message.id}
  className={`circuit-message flex ${
    own ? "circuit-message--own justify-end" : ""
  }`}
>
                  <div className="min-w-0 max-w-[85%] sm:max-w-[72%]">
                    <div className={`mb-1 flex flex-wrap items-baseline gap-x-2 text-xs ${own ? "justify-end" : ""}`}>
                      {/* <span className="font-semibold break-all text-slate-700">
                        {own ? "You" : message.username}
                      </span> */}
                      <div className="inline-flex items-center min-w-0 gap-2">
  {/* <Avatar username={message.username} avatarUrl={message.avatarUrl} /> */}
  <Avatar username={message.username} />

  <span className="font-semibold break-all text-slate-700">
    {own ? "You" : message.username}
  </span>
</div>
                      {time && (
                        <time dateTime={message.createdAt} className="text-slate-500">{time}</time>
                      )}
                    </div>
                    <p className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${own ? "rounded-br-sm bg-violet-700 text-white" : "rounded-bl-sm bg-slate-100 text-slate-900"}`}>
                      {message.text}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
          <footer className="px-3 pt-2 pb-3 bg-white border-t shrink-0 border-slate-200 sm:px-5 sm:pb-4">
            {error && <p role="alert" className="mb-2 text-sm text-rose-700">{error}</p>}

            {/* <p role="status" className="mb-1 min-h-[18px] text-xs font-medium text-violet-700">
              {typingMessage}
            </p> */}

<p
  role="status"
  className="mb-1 flex min-h-[18px] items-center gap-2 text-xs font-medium text-violet-700"
>
  {typingMessage && (
    <>
      <span aria-hidden="true" className="inline-flex gap-1">
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-violet-500" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-violet-500" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-violet-500" />
      </span>
      <span>{typingMessage}</span>
    </>
  )}
</p>

            <form onSubmit={sendMessage} className="flex items-center gap-2">
              <input
                aria-label="Message"
                placeholder="Type your message…"
                value={text}
                onChange={handleDraftChange}
                maxLength={2000}
                disabled={sending}
                className="flex-1 min-w-0 px-4 py-3 text-base border outline-none rounded-xl border-slate-200 bg-slate-50 placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
              <button
                type="submit"
                aria-label={sending ? "Sending message" : "Send message"}
                title="Send message"
                disabled={!connected || !text.trim() || sending}
                className="grid w-12 h-12 text-white  circuit-send shrink-0 place-items-center rounded-xl bg-violet-700 hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:bg-slate-200 disabled:text-slate-500"
              >
                <Send size={19} aria-hidden="true" />
              </button>
            </form>
          </footer>
        </section>
      </div>
    </main>
  );
}
