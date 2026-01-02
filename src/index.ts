import { readConfig, setUser } from "./config.js";
import { createUser, getUserByName, deleteAllUsers, getUsers } from "./lib/db/queries/users.js";
import { 
  createFeed, 
  getAllFeeds, 
  getFeedByUrl, 
  markFeedFetched, 
  getNextFeedToFetch 
} from "./lib/db/queries/feeds.js";
import { 
  createFeedFollow, 
  getFeedFollowsForUser, 
  deleteFeedFollow 
} from "./lib/db/queries/feed_follows.js";
import { createPost, getPostsForUser } from "./lib/db/queries/posts.js";
import { fetchFeed } from "./rss.js";
import { User } from "./lib/db/schema.js";

// --- Types ---
type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;
type UserCommandHandler = (cmdName: string, user: User, ...args: string[]) => Promise<void>;
interface CommandsRegistry { [key: string]: CommandHandler; }

// --- Helpers ---
function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);
  if (!match) throw new Error(`Invalid duration: ${durationStr}`);
  const value = parseInt(match[1]);
  const unit = match[2];
  switch (unit) {
    case "ms": return value;
    case "s": return value * 1000;
    case "m": return value * 60 * 1000;
    case "h": return value * 60 * 60 * 1000;
    default: return 0;
  }
}

// --- Middleware ---
function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName, ...args) => {
    const config = readConfig();
    if (!config.currentUserName) throw new Error("Login required.");
    const user = await getUserByName(config.currentUserName);
    if (!user) throw new Error("User not found.");
    return await handler(cmdName, user, ...args);
  };
}

// --- Aggregation Logic ---
async function scrapeFeeds() {
  const feed = await getNextFeedToFetch();
  if (!feed) return;

  await markFeedFetched(feed.id);
  console.log(`--- Fetching: ${feed.name} ---`);
  
  try {
    const data = await fetchFeed(feed.url);
    for (const item of data.items) {
      await createPost({
        title: item.title,
        url: item.link,
        description: item.description,
        publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
        feedId: feed.id
      });
    }
    console.log(`Saved ${data.items.length} posts from ${feed.name}`);
  } catch (e: any) {
    console.error(`Error processing ${feed.name}: ${e.message}`);
  }
}

// --- Handlers ---
async function handlerAgg(cmdName: string, ...args: string[]) {
  if (args.length < 1) throw new Error("Usage: agg <time_between_reqs>");
  const timeBetweenRequests = parseDuration(args[0]);
  console.log(`Collecting feeds every ${args[0]}...`);
  scrapeFeeds().catch(console.error);
  const interval = setInterval(() => { scrapeFeeds().catch(console.error); }, timeBetweenRequests);
  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("\nShutting down...");
      clearInterval(interval);
      resolve();
    });
  });
}

async function handlerBrowse(cmdName: string, user: User, ...args: string[]) {
  let limit = 2;
  if (args.length > 0) {
    const parsedLimit = parseInt(args[0]);
    if (!isNaN(parsedLimit)) limit = parsedLimit;
  }

  const posts = await getPostsForUser(user.id, limit);
  console.log(`Found ${posts.length} posts for ${user.name}:`);
  for (const post of posts) {
    console.log(`\n--- ${post.title} ---`);
    console.log(`Source: ${post.publishedAt?.toLocaleString() ?? "Unknown date"}`);
    console.log(`Link: ${post.url}`);
    console.log(`Description: ${post.description?.substring(0, 100)}...`);
  }
}

async function handlerLogin(cmdName: string, ...args: string[]) {
  if (args.length === 0) throw new Error("Usage: login <username>");
  const user = await getUserByName(args[0]);
  if (!user) throw new Error(`User '${args[0]}' not found.`);
  setUser(user.name);
  console.log(`User set to: ${user.name}`);
}

async function handlerRegister(cmdName: string, ...args: string[]) {
  if (args.length === 0) throw new Error("Usage: register <username>");
  const user = await createUser(args[0]);
  setUser(user.name);
  console.log("User created successfully!");
}

async function handlerReset() {
  await deleteAllUsers();
  console.log("Database reset successfully.");
}

async function handlerUsers() {
  const allUsers = await getUsers();
  const config = readConfig();
  for (const user of allUsers) {
    const isCurrent = user.name === config.currentUserName ? " (current)" : "";
    console.log(`* ${user.name}${isCurrent}`);
  }
}

async function handlerFeeds() {
  const feeds = await getAllFeeds();
  for (const f of feeds) {
    console.log(`* ${f.name} (${f.url}) - added by ${f.user.name}`);
  }
}

async function handlerAddFeed(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 2) throw new Error("Usage: addfeed <name> <url>");
  const feed = await createFeed(args[0], args[1], user.id);
  await createFeedFollow(user.id, feed.id);
  console.log(`Feed added: ${feed.name}`);
}

async function handlerFollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 1) throw new Error("Usage: follow <url>");
  const feed = await getFeedByUrl(args[0]);
  if (!feed) throw new Error(`Feed not found.`);
  await createFeedFollow(user.id, feed.id);
  console.log(`Following ${feed.name}`);
}

async function handlerFollowing(cmdName: string, user: User) {
  const follows = await getFeedFollowsForUser(user.id);
  console.log(`${user.name} follows:`);
  for (const f of follows) console.log(`* ${f.feed.name}`);
}

async function handlerUnfollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 1) throw new Error("Usage: unfollow <url>");
  await deleteFeedFollow(user.id, args[0]);
  console.log(`Unfollowed ${args[0]}`);
}

// --- Main ---
async function main() {
  const registry: CommandsRegistry = {};
  
  registry["login"] = handlerLogin;
  registry["register"] = handlerRegister;
  registry["reset"] = handlerReset;
  registry["users"] = handlerUsers;
  registry["feeds"] = handlerFeeds;
  registry["agg"] = handlerAgg;

  registry["addfeed"] = middlewareLoggedIn(handlerAddFeed);
  registry["follow"] = middlewareLoggedIn(handlerFollow);
  registry["following"] = middlewareLoggedIn(handlerFollowing);
  registry["unfollow"] = middlewareLoggedIn(handlerUnfollow);
  registry["browse"] = middlewareLoggedIn(handlerBrowse);

  const [cmd, ...args] = process.argv.slice(2);
  try {
    if (!cmd) throw new Error("No command provided.");
    const handler = registry[cmd];
    if (!handler) throw new Error(`Command '${cmd}' not found.`);
    await handler(cmd, ...args);
    process.exit(0);
  } catch (e: any) {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  }
}

main();
