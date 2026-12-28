import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI is missing");
}

const client = new MongoClient(uri);

async function testConnection() {
  try {
    await client.connect();

    console.log("MongoDB Connected Successfully!");

    const db = client.db("connectify");

    console.log("Database:", db.databaseName);
    console.log("Connection Test:", await db.command({ ping: 1 }));
  } catch (error) {
    console.error("MongoDB Connection Failed:", error);
  } finally {
    await client.close();
  }
}

testConnection();