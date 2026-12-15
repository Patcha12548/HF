import { MongoClient, type Db, type Collection } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & { mongoClient?: Promise<MongoClient> };

export async function getCollection<T extends object>(name: string): Promise<Collection<T>> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Missing MONGODB_URI environment variable");
  const mongoOptions = process.env.MONGODB_USERNAME
    ? { auth: { username: process.env.MONGODB_USERNAME, password: process.env.MONGODB_PASSWORD || "" } }
    : {};
  const clientPromise = globalForMongo.mongoClient ?? new MongoClient(uri, mongoOptions).connect();
  if (process.env.NODE_ENV !== "production") globalForMongo.mongoClient = clientPromise;
  const client = await clientPromise;
  const db: Db = client.db(process.env.MONGODB_DB_NAME || "heart_failure_monitor");
  return db.collection<T>(name);
}
