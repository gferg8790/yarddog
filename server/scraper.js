/**
 * Shared ScraperAPI utility
 * Set SCRAPER_API_KEY in .env to enable real scraping on all platforms.
 * Free tier: 1,000 req/month at scraperapi.com
 */

export function scraperUrl(targetUrl, { render = true } = {}) {
  const key = process.env.SCRAPER_API_KEY;
  if (!key || key === "your_scraper_api_key_here") return null;
  const params = new URLSearchParams({ api_key: key, url: targetUrl });
  if (render) params.set("render", "true");
  return `http://api.scraperapi.com?${params}`;
}

export function hasScraperKey() {
  const k = process.env.SCRAPER_API_KEY;
  return k && k !== "your_scraper_api_key_here";
}
