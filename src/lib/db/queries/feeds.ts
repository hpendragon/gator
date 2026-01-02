import { eq, asc, sql } from "drizzle-orm";
import { db } from "../index.js";
import { feeds } from "../schema.js";

export async function createFeed(name: string, url: string, userId: string) {
  const [result] = await db.insert(feeds).values({ name, url, userId }).returning();
  return result;
}

export async function getAllFeeds() {
  return await db.query.feeds.findMany({
    with: { user: true },
  });
}

export async function getFeedByUrl(url: string) {
  return await db.query.feeds.findFirst({
    where: eq(feeds.url, url),
  });
}

export async function markFeedFetched(feedId: string) {
  await db.update(feeds)
    .set({ 
      lastFetchedAt: new Date(),
      updatedAt: new Date() 
    })
    .where(eq(feeds.id, feedId));
}

export async function getNextFeedToFetch() {
  return await db.query.feeds.findFirst({
    // We move NULLS FIRST outside the asc() or handle it purely via sql
    orderBy: [sql`${feeds.lastFetchedAt} ASC NULLS FIRST`]
  });
}
