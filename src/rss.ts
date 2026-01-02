import Parser from "rss-parser";

const parser = new Parser();

export async function fetchFeed(url: string) {
  const feed = await parser.parseURL(url);
  return {
    title: feed.title,
    items: feed.items.map((item) => ({
      title: item.title,
      link: item.link,
      pubDate: item.pubDate,
      description: item.contentSnippet || item.content,
    })),
  };
}
