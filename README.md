# Connectify

1. Install Node.js 22 or newer.
2. Create a free MongoDB Atlas database and copy its connection string.
3. Copy `.env.example` to `.env` and fill in the three values.
4. Run `npm install`, then `npm run dev`.
5. Open http://localhost:3000. To test chat, make a second account in a private window.

## Put it online
Use Render or Railway, not Vercel: the Socket.IO server must stay running.
Build: `npm install --include=dev && npm run build`
Start: `NODE_ENV=production npx tsx server.ts`
Set the three values in the host's settings. BETTER_AUTH_URL must be your live address.
