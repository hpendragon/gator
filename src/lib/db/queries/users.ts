import { eq } from "drizzle-orm";
import { db } from "../index.js";
import { users } from "../schema.js";

export async function createUser(name: string) {
  const [result] = await db.insert(users).values({ name }).returning();
  return result;
}

export async function getUserByName(name: string) {
  return await db.query.users.findFirst({
    where: eq(users.name, name),
  });
}

export async function getUsers() {
  return await db.query.users.findMany();
}

export async function deleteAllUsers() {
  return await db.delete(users);
}
