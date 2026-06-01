import { hasScraperKey, scraperUrl } from "./scraper.js";

/**
 * Facebook Marketplace integration
 * FB Marketplace requires login — ScraperAPI with session cookies needed for real data.
 * Returns mock data with direct search link for now.
 */

export async function searchMarketplace(query, { limit = 12 } = {}) {
  // FB Marketplace requires Facebook authentication to view listings.
  // ScraperAPI alone won't bypass login. To enable real results you'd need
  // to pass a valid FB session cookie via SCRAPER_API_KEY + session param.
  return getMockResults(query, limit);
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} — FB local`, price: 30, was: 70, condition: "Good", location: "Local pickup", saves: 5 },
    { title: `${query} price drop must sell`, price: 20, was: 55, condition: "Fair", location: "Nearby", saves: 2 },
    { title: `${query} barely used`, price: 45, was: 100, condition: "Like New", location: "Local", saves: 8 },
    { title: `${query} no lowballs`, price: 60, was: 130, condition: "Good", location: "Local pickup", saves: 3 },
    { title: `${query} moving sale`, price: 15, was: 40, condition: "Used", location: "Your area", saves: 1 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `marketplace_mock_${i}`,
    platform: "FB Marketplace",
    platformColor: "#0866FF",
    ...m,
    img: null,
    url: `https://www.facebook.com/marketplace/search/?query=${encodeURIComponent(query)}`,
    shipping: i % 2 === 0 ? "Shipping available" : null,
  }));
}
