import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchSwappa(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://swappa.com/listings/search?q=${encodeURIComponent(query)}`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        const match = html.match(/window\.__REDUX_STATE__\s*=\s*({[\s\S]*?});/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.listings?.items || [];
          if (items.length) return items.slice(0, limit).map(normalizeSwappa);
        }
      }
    } catch (err) {
      console.warn("Swappa scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeSwappa(item) {
  return {
    id: `swappa_${item.id}`,
    platform: "Swappa",
    platformColor: "#E8000D",
    title: item.title || item.device_name,
    price: parseFloat(item.price || 0),
    was: null,
    img: item.photos?.[0]?.original || null,
    condition: item.condition || "Used",
    location: item.location || "USA",
    saves: 0,
    url: item.url ? `https://swappa.com${item.url}` : `https://swappa.com/listings/search?q=${encodeURIComponent(item.title || "")}`,
    seller: item.seller?.username || null,
    shipping: "PayPal protected",
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} unlocked great condition`, price: 180, was: 400, condition: "Good", location: "Chicago, IL", saves: 0 },
    { title: `${query} minor scratches`, price: 140, was: 350, condition: "Fair", location: "Austin, TX", saves: 0 },
    { title: `${query} like new barely used`, price: 240, was: 500, condition: "Like New", location: "Seattle, WA", saves: 0 },
    { title: `${query} ESN clear tested`, price: 160, was: 380, condition: "Good", location: "Denver, CO", saves: 0 },
    { title: `${query} bundle with case`, price: 200, was: 450, condition: "Very Good", location: "Miami, FL", saves: 0 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `swappa_mock_${i}`,
    platform: "Swappa",
    platformColor: "#E8000D",
    ...m,
    img: null,
    url: `https://swappa.com/listings/search?q=${encodeURIComponent(query)}`,
    shipping: "PayPal protected",
  }));
}
