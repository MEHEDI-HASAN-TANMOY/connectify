
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI is missing in .env");
}

const client = new MongoClient(mongoUri);

export const db = client.db("connectify");

export const auth = betterAuth({
  baseURL: "http://localhost:3000",

  trustedOrigins: [
    "http://localhost:3000",
    "https://ripening-magnify-crunching.ngrok-free.dev",
  ],

  database: mongodbAdapter(db),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
});

