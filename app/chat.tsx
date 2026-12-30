
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import type { ClientEvents, ServerEvents, User, Msg } from "../lib/types";

export default function Chat({
  me,
  logout,
}: {
  me: User;
  logout: () => void;
}) {
  const socket = useRef<Socket<ServerEvents, ClientEvents> | null>(null);
  const peerRef = useRef("");
  const end = useRef<HTMLDivElement>(null);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchRequest = useRef(0);

  const [users, setUsers] = useState<User[]>([]);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [online, setOnline] = useState<string[]>([]);
  const [peer, setPeer] = useState<User | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [typing, setTyping] = useState("");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  // Load message history
  const loadHistory = (pid: string) => {
    socket.current?.emit("history", pid, (list) => {
      if (peerRef.current !== pid) return;

      setMsgs(list);

      // Mark incoming history messages as delivered and seen
      list.forEach((m) => {
        if (m.to === me.id && m.from === pid) {
          if (!m.deliveredAt) {
            socket.current?.emit("delivered", m.id);
          }

          if (!m.seenAt) {
            socket.current?.emit("seen", m.id);
          }
        }
      });
    });
  };

  // Load recent chats from MongoDB
  const loadRecentChats = () => {
    socket.current?.emit("recentChats", (list) => {
      setRecentUsers(list);
    });
  };

  // Socket connection
  useEffect(() => {
    const s: Socket<ServerEvents, ClientEvents> = io();
    socket.current = s;

    s.on("connect", () => {
      setConnected(true);
      setError("");

      loadRecentChats();

      if (peerRef.current) {
        loadHistory(peerRef.current);
      }
    });

    s.on("connect_error", () => {
      setConnected(false);
      setError("Cannot connect. Reload the page or log in again.");
    });

    s.on("disconnect", () => {
      setConnected(false);
      setError("Connection lost. Reconnecting...");
    });

    // Online users
    s.on("online", (ids) => {
      setOnline(ids);
    });

    // Receive messages
    s.on("message", (m) => {
      setMsgs((old) => {
        if (old.some((item) => item.id === m.id)) {
          return old;
        }

        return [...old, m];
      });

      // Incoming message reached this user's device
      if (m.to === me.id) {
        s.emit("delivered", m.id);

        // If this conversation is currently open, mark it as seen
        if (m.from === peerRef.current) {
          s.emit("seen", m.id);

          setUnread((u) => ({
            ...u,
            [m.from]: 0,
          }));
        } else {
          setUnread((u) => ({
            ...u,
            [m.from]: (u[m.from] ?? 0) + 1,
          }));
        }
      }

      // Refresh recent chats after receiving a message
      loadRecentChats();
    });

    // Message delivered status
    s.on("delivered", (messageId) => {
      setMsgs((old) =>
        old.map((m) =>
          m.id === messageId
            ? {
                ...m,
                deliveredAt: m.deliveredAt ?? new Date().toISOString(),
              }
            : m,
        ),
      );
    });

    // Message seen status
    s.on("seen", (messageId) => {
      const now = new Date().toISOString();

      setMsgs((old) =>
        old.map((m) =>
          m.id === messageId
            ? {
                ...m,
                deliveredAt: m.deliveredAt ?? now,
                seenAt: m.seenAt ?? now,
              }
            : m,
        ),
      );
    });

    // Typing indicator
    s.on("typing", (from) => {
      setTyping(from);

      clearTimeout(timer.current);

      timer.current = setTimeout(() => {
        setTyping("");
      }, 1500);
    });

    return () => {
      s.disconnect();

      clearTimeout(timer.current);
      clearTimeout(searchTimer.current);
    };
  }, [me.id]);

  // Search users
  useEffect(() => {
    clearTimeout(searchTimer.current);

    const search = query.trim();
    const requestId = ++searchRequest.current;

    if (search.length < 2) {
      setUsers([]);
      setSearching(false);
      return;
    }

    if (!connected) {
      setUsers([]);
      setSearching(false);
      return;
    }

    setSearching(true);

    searchTimer.current = setTimeout(() => {
      socket.current?.emit("searchUsers", search, (results) => {
        // Ignore outdated search responses
        if (requestId !== searchRequest.current) return;

        setUsers(results);
        setSearching(false);
      });
    }, 300);

    return () => {
      clearTimeout(searchTimer.current);
    };
  }, [query, connected]);

  // Filter messages for selected user
  const shown = msgs.filter(
    (m) => m.from === peer?.id || m.to === peer?.id,
  );

  // Auto scroll
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [shown.length, peer?.id]);

  // Open chat
  function open(u: User) {
    peerRef.current = u.id;

    setPeer(u);
    setMsgs([]);
    setText("");
    setTyping("");

    setUnread((old) => ({
      ...old,
      [u.id]: 0,
    }));

    loadHistory(u.id);
  }

  // Back to user list
  function goBack() {
    setPeer(null);
    peerRef.current = "";
    setTyping("");
  }

  // Send message
  function send(e: FormEvent) {
    e.preventDefault();

    if (!peer || !text.trim()) return;

    if (!socket.current?.connected) {
      setError("You are offline. Try again in a moment.");
      return;
    }

    const draft = text.trim();
    setText("");

    socket.current.emit(
      "send",
      {
        to: peer.id,
        text: draft,
      },
      (ok) => {
        if (!ok) {
          setText(draft);
          setError("Message not sent. Please try again.");
        } else {
          setError("");

          // Refresh recent chats after sending a message
          loadRecentChats();
        }
      },
    );
  }

  return (
    <main className="flex h-dvh">

      {/* Sidebar */}
      <aside
        className={`${
          peer ? "hidden md:flex" : "flex"
        } w-full flex-col border-r border-slate-200 md:w-80 dark:border-slate-800`}
      >

        {/* Profile Header */}
        <header className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
          <div>
            <b className="truncate">{me.name}</b>

            <small className="block text-slate-500">
              {connected ? "Connected" : "Connecting..."}
            </small>
          </div>

          <button
            onClick={logout}
            className="text-teal-600"
          >
            Log out
          </button>
        </header>

        {/* Search Box */}
        <div className="p-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people..."
            className="w-full rounded-lg bg-slate-200 p-3 outline-none focus:ring-2 focus:ring-teal-600 dark:bg-slate-800"
          />
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto p-2">

          {query.trim().length < 2 ? (
            <>
              {/* Recent Chats */}
              <h3 className="px-3 py-2 text-sm font-semibold text-slate-500">
                Recent Chats
              </h3>

              {recentUsers.length === 0 ? (
                <p className="p-3 text-sm text-slate-500">
                  No recent conversations yet.
                </p>
              ) : (
                <ul>
                  {recentUsers.map((u) => (
                    <li key={u.id}>
                      <button
                        onClick={() => open(u)}
                        className={`flex w-full items-center justify-between rounded-lg p-3 text-left transition ${
                          peer?.id === u.id
                            ? "bg-teal-600/15"
                            : "hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        <span>
                          <span className="block font-medium">
                            {u.name}
                          </span>

                          <small className="block text-slate-500">
                            {online.includes(u.id)
                              ? "Online"
                              : "Offline"}
                          </small>
                        </span>

                        {!!unread[u.id] && (
                          <span className="min-w-6 rounded-full bg-teal-600 px-2 py-1 text-center text-xs text-white">
                            {unread[u.id]}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              {/* Search Results */}
              <h3 className="px-3 py-2 text-sm font-semibold text-slate-500">
                Search Results
              </h3>

              {searching ? (
                <p className="p-3 text-sm text-slate-500">
                  Searching...
                </p>
              ) : users.length === 0 ? (
                <p className="p-3 text-sm text-slate-500">
                  No users found.
                </p>
              ) : (
                <ul>
                  {users.map((u) => (
                    <li key={u.id}>
                      <button
                        onClick={() => open(u)}
                        className="flex w-full items-center justify-between rounded-lg p-3 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span>
                          <span className="block font-medium">
                            {u.name}
                          </span>

                          <small className="block text-slate-500">
                            {online.includes(u.id)
                              ? "Online"
                              : "Offline"}
                          </small>
                        </span>

                        {!!unread[u.id] && (
                          <span className="min-w-6 rounded-full bg-teal-600 px-2 py-1 text-center text-xs text-white">
                            {unread[u.id]}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </aside>

      {/* Chat Section */}
      <section
        className={`${
          peer ? "flex" : "hidden md:flex"
        } min-w-0 flex-1 flex-col`}
      >

        {/* Error Message */}
        {error && (
          <p
            role="alert"
            className="bg-red-600 p-2 text-white"
          >
            {error}
          </p>
        )}

        {!peer ? (
          <div className="m-auto text-center text-slate-500">
            <p className="text-lg font-medium">
              Welcome to AddaGo
            </p>

            <p className="mt-2 text-sm">
              Search and choose a person to start chatting.
            </p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <header className="flex items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
              <button
                onClick={goBack}
                className="rounded-lg px-2 py-1 hover:bg-slate-200 md:hidden dark:hover:bg-slate-800"
              >
                Back
              </button>

              <div>
                <b>{peer.name}</b>

                <small className="block text-slate-500">
                  {typing === peer.id
                    ? "typing..."
                    : online.includes(peer.id)
                      ? "Online"
                      : "Offline"}
                </small>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {shown.map((m) => {
                const isMine = m.from === me.id;

                return (
                  <div
                    key={m.id}
                    className={`w-fit max-w-[80%] whitespace-pre-wrap wrap-break-word rounded-2xl px-4 py-2 ${
                      isMine
                        ? "ml-auto bg-teal-600 text-white"
                        : "bg-slate-200 dark:bg-slate-800"
                    }`}
                  >
                    {m.text}

                    <small className="mt-1 flex items-center justify-end gap-2 opacity-80">
                      <span>
                        {new Date(m.at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>

                      {isMine && (
                        <span
                          title={
                            m.seenAt
                              ? "Seen"
                              : m.deliveredAt
                                ? "Delivered"
                                : "Sent"
                          }
                          className={
                            m.seenAt
                              ? "font-bold text-sky-300"
                              : "font-semibold text-white"
                          }
                        >
                          {m.deliveredAt ? "✓✓" : "✓"}
                        </span>
                      )}
                    </small>
                  </div>
                );
              })}

              <div ref={end} />
            </div>

            {/* Message Input */}
            <form
              onSubmit={send}
              className="flex gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
            >
              <input
                value={text}
                maxLength={2000}
                placeholder="Write a message..."
                onChange={(e) => {
                  setText(e.target.value);
                  socket.current?.emit("typing", peer.id);
                }}
                className="min-w-0 flex-1 rounded-full bg-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-600 dark:bg-slate-800"
              />

              <button
                type="submit"
                disabled={!text.trim()}
                className="rounded-full bg-teal-600 px-5 text-white disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
