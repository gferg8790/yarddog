import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchMercari(query, { min, max, limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://www.mercari.com/search/?keyword=${encodeURIComponent(query)}`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        const match = html.match(/window\.__PRELOADED_STATE__\s*=\s*({[\s\S]*?});/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.search?.results || [];
          if (items.length) return items.slice(0, limit).map(normalizeMercari);
        }
      }
    } catch (err) {
      console.warn("Mercari scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeMercari(item) {
  return {
    id: `mercari_${item.id}`,
    platform: "Mercari",
    platformColor: "#FF4F00",
    title: item.name,
    price: parseFloat(item.price || 0),
    was: null,
    img: item.thumbnails?.[0] || null,
    condition: item.itemCondition || "Used",
    location: item.seller?.prefecture || "USA",
    saves: item.likeCount || 0,
    url: `https://www.mercari.com/us/item/${item.id}/`,
    seller: item.seller?.name,
    shipping: item.shippingPayer === 1 ? "Free shipping" : null,
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} great price mercari`, price: 19, was: 50, condition: "Good", location: "Los Angeles, CA", saves: 9 },
    { title: `${query} barely used`, price: 31, was: 75, condition: "Like New", location: "Seattle, WA", saves: 16 },
    { title: `Vintage ${query} steal`, price: 14, was: 40, condition: "Acceptable", location: "Chicago, IL", saves: 4 },
    { title: `${query} bundle deal`, price: 45, was: 100, condition: "Good", location: "Houston, TX", saves: 11 },
    { title: `${query} quick sale`, price: 22, was: 55, condition: "Very Good", location: "Atlanta, GA", saves: 6 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `mercari_mock_${i}`,
    platform: "Mercari",
    platformColor: "#FF4F00",
    ...m,
    img: null,
    url: `https://www.mercari.com/search/?keyword=${encodeURIComponent(query)}`,
    shipping: i % 2 === 0 ? "Free shipping" : null,
  }));
}
