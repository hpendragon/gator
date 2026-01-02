import { desc, eq, inArray } from "drizzle-orm";
import { db } from "../index.js";
import { posts, feedFollows } from "../schema.js";

export async function createPost(data: {
  title: string;
  url: string;
  description?: string;
  publishedAt?: Date;
  feedId: string;
}) {
  try {
    const [result] = await db
      .insert(posts)
      .values(data)
      .onConflictDoNothing() // Prevents crash if URL already exists
      .returning();
    return result;
  } catch (err) {
    console.error("Error creating post:", err);
  }
}

export async function getPostsForUser(userId: string, limit: number = 2) {
  // 1. Get IDs of feeds the user follows
  const follows = await db.query.feedFollows.findMany({
    where: eq(feedFollows.userId, userId),
  });
  
  const feedIds = follows.map(f => f.feedId);
  
  if (feedIds.length === 0) return [];

  // 2. Get posts from those feeds
  return await db.query.posts.findMany({
    where: inArray(posts.feedId, feedIds),
    orderBy: [desc(posts.publishedAt)],
    limit: limit,
  });
}
