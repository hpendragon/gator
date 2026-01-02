import { eq, and } from "drizzle-orm";
import { db } from "../index.js";
import { feedFollows, feeds } from "../schema.js";

export async function createFeedFollow(userId: string, feedId: string) {
  await db.insert(feedFollows).values({ userId, feedId });
  return await db.query.feedFollows.findFirst({
    where: and(eq(feedFollows.userId, userId), eq(feedFollows.feedId, feedId)),
    with: { user: true, feed: true },
  });
}

export async function getFeedFollowsForUser(userId: string) {
  return await db.query.feedFollows.findMany({
    where: eq(feedFollows.userId, userId),
    with: { feed: true },
  });
}

export async function deleteFeedFollow(userId: string, feedUrl: string) {
  // We need the feed ID associated with this URL to delete the follow record
  const feed = await db.query.feeds.findFirst({
    where: eq(feeds.url, feedUrl),
  });

  if (!feed) {
    throw new Error(`Feed with URL ${feedUrl} not found`);
  }

  return await db
    .delete(feedFollows)
    .where(
      and(
        eq(feedFollows.userId, userId),
        eq(feedFollows.feedId, feed.id)
      )
    );
}
