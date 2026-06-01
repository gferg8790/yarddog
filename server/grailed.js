import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchGrailed(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://www.grailed.com/shop/all?query=${encodeURIComponent(query)}`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        const match = html.match(/window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?});/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.feed?.feed?.hits || [];
          if (items.length) return items.slice(0, limit).map(normalizeGrailed);
        }
      }
    } catch (err) {
      console.warn("Grailed scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeGrailed(item) {
  return {
    id: `grailed_${item.id}`,
    platform: "Grailed",
    platformColor: "#222222",
    title: item.title,
    price: parseFloat(item.price || 0),
    was: item.original_price ? parseFloat(item.original_price) : null,
    img: item.cover_photo?.url || null,
    condition: item.condition || "Used",
    location: item.location || "USA",
    saves: item.heat || 0,
    url: `https://www.grailed.com/listings/${item.id}`,
    seller: item.user?.username,
    shipping: null,
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} archive piece`, price: 85, was: 200, condition: "Good", location: "New York, NY", saves: 42 },
    { title: `Vintage ${query} designer`, price: 120, was: 350, condition: "Very Good", location: "Los Angeles, CA", saves: 88 },
    { title: `${query} grail find`, price: 60, was: 150, condition: "Good", location: "Chicago, IL", saves: 19 },
    { title: `${query} 90s era`, price: 45, was: 110, condition: "Worn", location: "Portland, OR", saves: 27 },
    { title: `${query} lowball offer ok`, price: 38, was: 90, condition: "Acceptable", location: "Austin, TX", saves: 8 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `grailed_mock_${i}`,
    platform: "Grailed",
    platformColor: "#222222",
    ...m,
    img: null,
    url: `https://www.grailed.com/shop/all?query=${encodeURIComponent(query)}`,
    shipping: null,
  }));
}
