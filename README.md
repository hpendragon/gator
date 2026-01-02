# Gator 🐊
**A CLI-based RSS Feed Aggregator and Reader**

Gator is a powerful, terminal-based RSS aggregator. It allows you to register users, follow multiple RSS feeds, and run a background worker that periodically scrapes new articles and stores them in a PostgreSQL database for offline browsing.

---

## 🚀 Features
* **Multi-User Support:** Register and switch between different user profiles.
* **Feed Management:** Add, follow, and unfollow RSS feeds effortlessly.
* **Background Aggregation:** A dedicated worker (`agg`) that continuously fetches new posts from the oldest updated feeds.
* **Post Browsing:** View the latest posts from all your followed feeds in a clean, readable terminal format.
* **Built with Modern Tech:** Powered by TypeScript, Node.js, Drizzle ORM, and PostgreSQL.

---

## 🛠 Prerequisites

Before you begin, ensure you have the following installed:
* **Node.js** (v18 or higher)
* **PostgreSQL** (Running locally or via Docker)
* **npm** or **yarn**

---

## ⚙️ Setup & Configuration

### 1. Database Setup
Create a new PostgreSQL database named `gator`:
```bash
psql -U postgres -c "CREATE DATABASE gator;"
```

### 2. Install Dependencies
npm install

### 3. Application Configuration 
Gator looks for a configuration file in your home directory named .gatorconfig.json. Create it manually:

Path: ~/.gatorconfig.json

```bash
{
  "db_url": "postgres://postgres:your_password@localhost:5432/gator",
  "current_user_name": "your_username"
}
```

### 4. Initilize Database Schema
Run the Drizzle migration to create the tables (users, feeds, follows, and posts):

```bash
npx drizzle-kit push
```

### 5. Usage & Commands
You can run the program using `npm run start --<command> <args>`
Authentication

    register <name>: Create a new user and log in as them.

    login <name>: Switch to an existing user.

    users: List all registered users.

Feed Management

    addfeed <name> <url>: Add a new RSS feed and automatically follow it.

    feeds: List all feeds available in the system.

    follow <url>: Follow an existing feed.

    unfollow <url>: Stop following a specific feed.

    following: List all feeds the current user is following.

The Aggregator (Worker)

    agg <duration>: Starts the background scraper.

        Example: npm run start -- agg 1m (Fetches a feed every 1 minute).

        This command is long-running. Leave it open in one terminal while you use another to browse.

Reading Posts

    browse <limit>: Displays the latest posts from the feeds you follow.

        Example: npm run start -- browse 5

### 6. Project Structure

src/index.ts: The main CLI entry point and command registry.

src/config.ts: Configuration file management.

src/rss.ts: RSS parsing logic using rss-parser.

src/lib/db/: Contains the Drizzle schema and modular query files.

### 7. Maintenance

To completely clear the database and start fresh:

```bash
npm run start -- reset
```



