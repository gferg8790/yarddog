/**
 * Depop integration
 *
 * Depop doesn't have a public API. Options:
 * A) Use their internal API (reverse-engineered, may break) — shown below
 * B) Use a scraping service like ScraperAPI or Apify
 * C) Affiliate/partner program (apply at depop.com/partners)
 *
 * For now this returns mock data and links to Depop search.
 * To enable real data: replace getMockDepopResults with a
 * ScraperAPI call or your Depop partner credentials.
 */

export async function searchDepop(query, { min, max, limit = 12 } = {}) {
  // Uncomment below + set SCRAPER_API_KEY in .env to enable real Depop results
  // return await scrapeDepop(query, { min, max, limit });
  return getMockDepopResults(query, limit);
}

// ─── ScraperAPI approach (requires SCRAPER_API_KEY) ───────────────────────────
// async function scrapeDepop(query, { min, max, limit }) {
//   const target = `https://www.depop.com/search/?q=${encodeURIComponent(query)}`;
//   const url = `http://api.scraperapi.com?api_key=${process.env.SCRAPER_API_KEY}&url=${encodeURIComponent(target)}&render=true`;
//   const resp = await fetch(url);
//   const html = await resp.text();
//   // Parse HTML with cheerio here
//   return parsedResults;
// }

function getMockDepopResults(query, limit) {
  const mocks = [
    { title: `${query} y2k style depop find`, price: 18, was: 45, condition: "Good", location: "Los Angeles, CA", saves: 22 },
    { title: `vintage ${query} insane price`, price: 12, was: 35, condition: "Worn", location: "London, UK", saves: 67 },
    { title: `${query} deadstock 90s`, price: 55, was: 120, condition: "New", location: "NYC, NY", saves: 15 },
    { title: `${query} thrifted gem`, price: 9, was: 30, condition: "Acceptable", location: "Melbourne, AU", saves: 4 },
    { title: `rare ${query} drop`, price: 78, was: 175, condition: "Very Good", location: "Paris, FR", saves: 39 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `depop_mock_${i}`,
    platform: "Depop",
    platformColor: "#FF2300",
    ...m,
    img: null,
    url: `https://www.depop.com/search/?q=${encodeURIComponent(query)}`,
    shipping: null,
  }));
}
