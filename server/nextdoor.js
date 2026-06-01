import { hasScraperKey, scraperUrl } from "./scraper.js";

/**
 * Nextdoor integration
 * Note: Nextdoor requires login to view listings, so scraping is limited.
 * ScraperAPI with session cookies can work but needs manual auth setup.
 * For now returns mock data with a direct link to search.
 */

export async function searchNextdoor(query, { limit = 12 } = {}) {
  // Nextdoor requires authentication — scraping without login yields no results
  // To enable: set NEXTDOOR_SESSION_COOKIE in .env and uncomment scraping below
  return getMockResults(query, limit);
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} — neighbor sale`, price: 15, was: 40, condition: "Good", location: "Your neighborhood", saves: 0 },
    { title: `${query} free to good home`, price: 0, was: 20, condition: "Used", location: "2 blocks away", saves: 0 },
    { title: `${query} great shape $OBO`, price: 20, was: 55, condition: "Good", location: "Nearby", saves: 0 },
    { title: `Moving — ${query} must go`, price: 10, was: 30, condition: "Worn", location: "Your street", saves: 0 },
    { title: `${query} local pickup only`, price: 30, was: 70, condition: "Very Good", location: "Neighborhood", saves: 0 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `nextdoor_mock_${i}`,
    platform: "Nextdoor",
    platformColor: "#00B246",
    ...m,
    img: null,
    url: `https://nextdoor.com/for_sale_and_free/?query=${encodeURIComponent(query)}`,
    shipping: null,
  }));
}
