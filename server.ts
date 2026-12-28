import dns from "node:dns";
import { createServer } from "node:http";
import next from "next";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { auth, db } from "./lib/auth";
import { Message } from "./models/message";
import type { ClientEvents, ServerEvents, Msg } from "./lib/types";

const { MONGODB_URI, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env;
if (!MONGODB_URI || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET)
  throw new Error("Fill in .env first");

const app = next({ dev: process.env.NODE_ENV !== "production" });
await app.prepare();
dns.setServers(["8.8.8.8", "8.8.4.4"]);
await mongoose.connect(MONGODB_URI);
await Message.init();

const http = createServer(app.getRequestHandler());
const io = new Server<
  ClientEvents,
  ServerEvents,
  Record<string, never>,
  { uid: string }
>(http, {
  destroyUpgrade: false,
  allowRequest: (req, done) =>
    done(
      null,
      !req.headers.origin ||
        req.headers.origin === new URL(BETTER_AUTH_URL).origin,
    ),
});

io.use(async (socket, nextFn) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(socket.request.headers),
    });
    if (!session) return nextFn(new Error("Unauthorized"));
    socket.data.uid = session.user.id;
    nextFn();
  } catch {
    nextFn(new Error("Server error"));
  }
});

const id = z.string().regex(/^[a-f0-9]{24}$/);
const body = z.object({ to: id, text: z.string().trim().min(1).max(2000) });
const chatKey = (a: string, b: string) => [a, b].sort().join(":");
const online = new Map<string, number>();
const sent = new Map<string, number[]>();
const toMsg = (m: {
  _id: unknown;
  from: string;
  to: string;
  text: string;
  createdAt: Date;
}): Msg => ({
  id: String(m._id),
  from: m.from,
  to: m.to,
  text: m.text,
  at: m.createdAt.toISOString(),
});

io.on("connection", (socket) => {
  const { uid } = socket.data;
  socket.join(uid);
  online.set(uid, (online.get(uid) ?? 0) + 1);
  io.emit("online", [...online.keys()]);

  socket.on("searchUsers", async (query, ack) => {
    if (typeof ack !== "function") return;

    const search = z.string().trim().min(2).max(50).safeParse(query);

    if (!search.success) return ack([]);

    try {
      const escaped = search.data.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const results = await db
        .collection<{ name: string }>("user")
        .find(
          {
            _id: { $ne: new mongoose.Types.ObjectId(uid) },
            name: { $regex: escaped, $options: "i" },
          },
          { projection: { name: 1 } },
        )
        .limit(20)
        .toArray();

      ack(
        results.map((u) => ({
          id: String(u._id),
          name: u.name,
        })),
      );
    } catch (e) {
      console.error("User search error:", e);
      ack([]);
    }
  });

  socket.on("history", async (peer, ack) => {
    if (typeof ack !== "function" || !id.safeParse(peer).success) return;
    try {
      const list = await Message.find({ chat: chatKey(uid, peer) })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      ack(list.reverse().map(toMsg));
    } catch (e) {
      console.error(e);
      ack([]);
    }
  });
  socket.on("recentChats", async (ack) => {
    if (typeof ack !== "function") return;

    try {
      const conversations = await Message.aggregate<{ _id: string }>([
        {
          $match: {
            $or: [{ from: uid }, { to: uid }],
          },
        },
        {
          $addFields: {
            peer: {
              $cond: [{ $eq: ["$from", uid] }, "$to", "$from"],
            },
          },
        },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: "$peer",
            lastMessageAt: { $first: "$createdAt" },
          },
        },
        { $sort: { lastMessageAt: -1 } },
        { $limit: 100 },
      ]);

      const peerIds = conversations
        .map((chat) => chat._id)
        .filter((peerId) => peerId !== uid && id.safeParse(peerId).success);

      if (peerIds.length === 0) return ack([]);

      const people = await db
        .collection<{ name: string }>("user")
        .find(
          {
            _id: {
              $in: peerIds.map((peerId) => new mongoose.Types.ObjectId(peerId)),
            },
          },
          { projection: { name: 1 } },
        )
        .toArray();

      const userMap = new Map(
        people.map((person) => [
          String(person._id),
          { id: String(person._id), name: person.name },
        ]),
      );

      const recentUsers = peerIds
        .map((peerId) => userMap.get(peerId))
        .filter((user): user is { id: string; name: string } => Boolean(user));

      ack(recentUsers);
    } catch (e) {
      console.error("Recent chats error:", e);
      ack([]);
    }
  });

  socket.on("send", async (data, ack) => {
    if (typeof ack !== "function") return;
    const parsed = body.safeParse(data);
    const recent = (sent.get(uid) ?? []).filter((t) => Date.now() - t < 10_000);
    if (!parsed.success || recent.length >= 20) return ack(false);
    sent.set(uid, [...recent, Date.now()]);
    const { to, text } = parsed.data;
    try {
      const m = await Message.create({
        chat: chatKey(uid, to),
        from: uid,
        to,
        text,
      });
      io.to([uid, to]).emit("message", toMsg(m));
      ack(true);
    } catch (e) {
      console.error(e);
      ack(false);
    }
  });

  socket.on("typing", (to) => {
    if (id.safeParse(to).success) socket.to(to).emit("typing", uid);
  });

  socket.on("disconnect", () => {
    const left = (online.get(uid) ?? 1) - 1;
    if (left) online.set(uid, left);
    else online.delete(uid);
    io.emit("online", [...online.keys()]);
  });
});

http.listen(Number(process.env.PORT ?? 3000), () =>
  console.log("Connectify is running"),
);
