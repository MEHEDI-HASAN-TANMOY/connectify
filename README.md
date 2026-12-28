# 💬 Connectify

### Connect • Chat • Connect Again

**Connectify** is a real-time messaging application built with modern web technologies. It allows users to create accounts, discover people, and communicate instantly through a clean and responsive interface.

---

## ✨ Features

- 🔐 **Authentication** – Secure user registration and login.
- 🔎 **User Search** – Find other registered users.
- 💬 **Real-Time Messaging** – Send and receive messages instantly.
- 🕘 **Recent Chats** – Access your previous conversations.
- 📜 **Message History** – View previously exchanged messages.
- 🟢 **Online / Offline Status** – See who is currently online.
- ✍️ **Typing Indicator** – Know when someone is typing.
- 🔔 **Unread Messages** – Keep track of unread conversations.
- 📱 **Responsive Design** – Enjoy a smooth experience across devices.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Next.js | React Framework |
| React | User Interface |
| TypeScript | Type Safety |
| Tailwind CSS | Styling |
| Node.js | Server Runtime |
| Socket.IO | Real-Time Communication |
| MongoDB Atlas | Database |
| Mongoose | Database Modeling |
| Better Auth | Authentication |

---

## 🚀 Getting Started

Follow these steps to run Connectify on your local machine.

### 1. Prerequisites

Make sure you have installed:

- [Node.js 22 or newer](https://nodejs.org/)
- [MongoDB Atlas](https://www.mongodb.com/atlas)
- [Git](https://git-scm.com/)
- A code editor such as [Visual Studio Code](https://code.visualstudio.com/)

### 2. Clone the Repository

```bash
git clone [YOUR_GITHUB_REPOSITORY_URL](https://github.com/MEHEDI-HASAN-TANMOY/connectify)
```

Navigate to the project directory:

```bash
cd connectify
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

Copy the contents of `.env.example` into `.env` and configure the following variables:

```env
MONGODB_URI=your_mongodb_connection_string

BETTER_AUTH_URL=http://localhost:3000

BETTER_AUTH_SECRET=your_secure_secret_key
```

**Important:** Never share your `.env` file or expose your database credentials and authentication secret.

### 5. Run the Development Server

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:3000
```

---

## 🧪 Testing Real-Time Chat

To test the messaging functionality:

1. Open Connectify in your regular browser.
2. Create an account or log in.
3. Open a private/incognito browser window.
4. Create a second account.
5. Search for the other user.
6. Start a conversation and exchange messages.

Both accounts should be able to send and receive messages in real time.

---

## 🌐 Deployment

Connectify requires a persistent Node.js server because it uses Socket.IO for real-time communication.

**Recommended Hosting Platforms:**

- [Render](https://render.com/)
- [Railway](https://railway.com/)

> **Note:** Vercel's standard serverless deployment is not suitable for this custom persistent Socket.IO server architecture.

### Build Command

```bash
npm install --include=dev && npm run build
```

### Start Command

```bash
NODE_ENV=production npx tsx server.ts
```

### Environment Variables

Configure these variables in your hosting provider's dashboard:

- `MONGODB_URI` – Your MongoDB connection string.
- `BETTER_AUTH_URL` – Your deployed application URL.
- `BETTER_AUTH_SECRET` – Your secure authentication secret.

**Important:** Set `BETTER_AUTH_URL` to your actual production URL. Also ensure your hosting platform allows persistent WebSocket connections and that your authentication trusted origins include your production domain.

---

## 📁 Project Structure

```text
connectify/
│
├── app/
│   ├── api/
│   ├── chat.tsx
│   ├── layout.tsx
│   └── page.tsx
│
├── lib/
│   ├── auth.ts
│   └── types.ts
│
├── models/
│   └── message.ts
│
├── public/
│
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── server.ts
└── README.md
```

*Note: The structure above is illustrative; adjust it to match the actual project files.*

---

## 🔮 Future Improvements

The following features are planned for future releases:

- [ ] Message Seen / Delivered Status
- [ ] Edit and Delete Messages
- [ ] Reply and Forward Messages
- [ ] Emoji Reactions
- [ ] Image and File Sharing
- [ ] User Profile Customization
- [ ] Group Chat
- [ ] Push Notifications
- [ ] Voice and Video Calling
- [ ] AI-Powered Smart Replies
- [ ] Message Translation

---

## 🔒 Security

- Authentication through Better Auth.
- Server-side input validation.
- MongoDB-backed message storage.
- Environment variables for sensitive credentials.
- Rate limiting for message sending.

---

## 👨‍💻 Author

**Mehedi Hasan Tanmoy**

- GitHub: [@MEHEDI-HASAN-TANMOY](https://github.com/MEHEDI-HASAN-TANMOY)

---

## 📄 License

This project is currently developed as a personal learning and development project.

---

<p align="center">
  **Made with ❤️ by Mehedi Hasan Tanmoy**
  <br/>
  <i>Connectify – Bringing People Closer, One Message at a Time.</i>
</p>