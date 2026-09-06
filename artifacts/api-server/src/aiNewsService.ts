import * as cheerio from "cheerio";

export interface NewsArticle {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  summary?: string;
}

const AI_NEWS_SOURCES = [
  {
    name: "TechCrunch AI",
    feedUrl: "https://techcrunch.com/category/artificial-intelligence/feed/",
    type: "rss",
  },
  {
    name: "VentureBeat AI",
    feedUrl: "https://venturebeat.com/category/ai/feed/",
    type: "rss",
  },
  {
    name: "The Verge AI",
    feedUrl: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    type: "rss",
  },
];

async function parseRSSFeed(feedUrl: string, sourceName: string): Promise<NewsArticle[]> {
  try {
    const response = await fetch(feedUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; TrifusedBot/1.0)",
      },
    });
    
    if (!response.ok) {
      console.error(`[AINews] Failed to fetch ${sourceName}: ${response.status}`);
      return [];
    }
    
    const xml = await response.text();
    const $ = cheerio.load(xml, { xmlMode: true });
    const articles: NewsArticle[] = [];
    
    $("item").each((_, item) => {
      const $item = $(item);
      const title = $item.find("title").text().trim();
      const url = $item.find("link").text().trim();
      const pubDate = $item.find("pubDate").text().trim();
      const description = $item.find("description").text().trim();
      
      if (title && url) {
        const cleanSummary = description
          .replace(/<[^>]*>/g, "")
          .replace(/&[^;]+;/g, " ")
          .substring(0, 200);
        
        // Safe date parsing with fallback
        let publishedAt: string;
        try {
          const parsed = pubDate ? new Date(pubDate) : new Date();
          publishedAt = isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
        } catch {
          publishedAt = new Date().toISOString();
        }
        
        articles.push({
          title,
          url,
          source: sourceName,
          publishedAt,
          summary: cleanSummary || undefined,
        });
      }
    });
    
    return articles.slice(0, 5);
  } catch (error) {
    console.error(`[AINews] Error parsing ${sourceName}:`, error);
    return [];
  }
}

export async function fetchAINews(limit: number = 10): Promise<NewsArticle[]> {
  console.log("[AINews] Fetching latest AI news...");
  
  const allArticles: NewsArticle[] = [];
  
  const promises = AI_NEWS_SOURCES.map(source => 
    parseRSSFeed(source.feedUrl, source.name)
  );
  
  const results = await Promise.allSettled(promises);
  
  for (const result of results) {
    if (result.status === "fulfilled") {
      allArticles.push(...result.value);
    }
  }
  
  const sorted = allArticles.sort((a, b) => 
    new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  
  console.log(`[AINews] Found ${sorted.length} articles`);
  return sorted.slice(0, limit);
}

export function formatNewsForAI(articles: NewsArticle[]): string {
  if (articles.length === 0) {
    return "No recent AI news articles found.";
  }
  
  const formatted = articles.map((article, i) => {
    const date = new Date(article.publishedAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${i + 1}. **${article.title}**
   Source: ${article.source} | ${date}
   Link: ${article.url}
   ${article.summary ? `Summary: ${article.summary}...` : ""}`;
  }).join("\n\n");
  
  return `Here are the latest AI news articles:\n\n${formatted}`;
}
