"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import type { ClientEvents, ServerEvents, User, Msg } from "../lib/types";

export default function Chat({ me, logout }: { me: User; logout: () => void }) {
  const socket = useRef<Socket<ServerEvents, ClientEvents> | null>(null);
  const peerRef = useRef("");
  const end = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [users, setUsers] = useState<User[]>([]);
  const [online, setOnline] = useState<string[]>([]);
  const [peer, setPeer] = useState<User | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [typing, setTyping] = useState("");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const loadHistory = (pid: string) =>
    socket.current?.emit("history", pid, (list) => { if (peerRef.current === pid) setMsgs(list); });

  useEffect(() => {
    const s: Socket<ServerEvents, ClientEvents> = io();
    socket.current = s;
    const loadUsers = () => s.emit("users", setUsers);
    s.on("connect", () => { setError(""); loadUsers(); if (peerRef.current) loadHistory(peerRef.current); });
    s.on("connect_error", () => setError("Cannot connect. Reload the page or log in again."));
    s.on("disconnect", () => setError("Connection lost. Reconnecting…"));
    s.on("online", (ids) => { setOnline(ids); loadUsers(); });
    s.on("message", (m) => {
      setMsgs((old) => [...old, m]);
      if (m.from !== me.id && m.from !== peerRef.current)
        setUnread((u) => ({ ...u, [m.from]: (u[m.from] ?? 0) + 1 }));
    });
    s.on("typing", (from) => {
      setTyping(from);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setTyping(""), 1500);
    });
    return () => { s.disconnect(); };
  }, [me.id]);

  const shown = msgs.filter((m) => m.from === peer?.id || m.to === peer?.id);
  useEffect(() => { end.current?.scrollIntoView(); }, [shown.length, peer?.id]);

  function open(u: User) {
    peerRef.current = u.id;
    setPeer(u); setMsgs([]); setText("");
    setUnread((n) => ({ ...n, [u.id]: 0 }));
    loadHistory(u.id);
  }

  function send(e: FormEvent) {
    e.preventDefault();
    if (!peer || !text.trim()) return;
    if (!socket.current?.connected) return setError("You are offline. Try again in a moment.");
    const draft = text;
    setText("");
    socket.current.emit("send", { to: peer.id, text: draft }, (ok) => {
      if (!ok) { setText(draft); setError("Message not sent. Please try again."); } else setError("");
    });
  }

  return (
    <main className="flex h-dvh">
      <aside className={`${peer ? "hidden md:flex" : "flex"} w-full flex-col border-r border-slate-200 md:w-80 dark:border-slate-800`}>
        <header className="flex justify-between p-4">
          <b className="truncate">{me.name}</b>
          <button onClick={logout} className="text-teal-600">Log out</button>
        </header>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people"
          className="mx-3 rounded-lg bg-slate-200 p-2 dark:bg-slate-800" />
        <ul className="overflow-y-auto p-2">
          {users.filter((u) => u.name.toLowerCase().includes(query.toLowerCase())).map((u) => (
            <li key={u.id}>
              <button onClick={() => open(u)} className={`flex w-full justify-between rounded-lg p-3 text-left ${peer?.id === u.id ? "bg-teal-600/15" : ""}`}>
                <span>{u.name}<small className="block text-slate-500">{online.includes(u.id) ? "Online" : "Offline"}</small></span>
                {!!unread[u.id] && <span className="h-6 min-w-6 rounded-full bg-teal-600 px-2 text-center text-white">{unread[u.id]}</span>}
              </button>
            </li>
          ))}
          {!users.length && <li className="p-3 text-slate-500">No one else yet. Invite a friend to sign up.</li>}
        </ul>
      </aside>
      <section className={`${peer ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {error && <p role="alert" className="bg-red-600 p-2 text-white">{error}</p>}
        {!peer ? <p className="m-auto text-slate-500">Choose a person to start chatting.</p> : (
          <>
            <header className="flex gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
              <button onClick={() => { setPeer(null); peerRef.current = ""; }} className="md:hidden">Back</button>
              <b>{peer.name}</b>
              <span className="text-slate-500">{typing === peer.id ? "typing…" : ""}</span>
            </header>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {shown.map((m) => (
                <div key={m.id} className={`w-fit max-w-[80%] whitespace-pre-wrap wrap-break-word rounded-2xl px-4 py-2 ${m.from === me.id ? "ml-auto bg-teal-600 text-white" : "bg-slate-200 dark:bg-slate-800"}`}>
                  {m.text}
                  <small className="block text-right opacity-70">{new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
                </div>
              ))}
              <div ref={end} />
            </div>
            <form onSubmit={send} className="flex gap-2 p-3">
              <input value={text} maxLength={2000} placeholder="Message"
                onChange={(e) => { setText(e.target.value); socket.current?.emit("typing", peer.id); }}
                className="min-w-0 flex-1 rounded-full bg-slate-200 px-4 py-3 dark:bg-slate-800" />
              <button className="rounded-full bg-teal-600 px-5 text-white">Send</button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
