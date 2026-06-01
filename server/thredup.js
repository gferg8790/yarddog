import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchThredup(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://www.thredup.com/products?search_text=${encodeURIComponent(query)}&sort=relevance`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        const match = html.match(/window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?});\s*<\/script>/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.products?.items || [];
          if (items.length) return items.slice(0, limit).map(normalizeThredup);
        }
      }
    } catch (err) {
      console.warn("thredUP scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeThredup(item) {
  return {
    id: `thredup_${item.id}`,
    platform: "thredUP",
    platformColor: "#00724B",
    title: item.title || item.description,
    price: parseFloat(item.price || 0),
    was: item.retail_price ? parseFloat(item.retail_price) : null,
    img: item.image_url || null,
    condition: item.condition_display || "Good",
    location: "Online",
    saves: item.favorite_count || 0,
    url: item.url ? `https://www.thredup.com${item.url}` : `https://www.thredup.com/products?search_text=${encodeURIComponent(item.title || "")}`,
    seller: "thredUP",
    shipping: null,
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} thredUP find`, price: 16, was: 55, condition: "Good", location: "Online", saves: 11 },
    { title: `${query} clean closet deal`, price: 12, was: 45, condition: "Like New", location: "Online", saves: 7 },
    { title: `Vintage ${query} thrift`, price: 22, was: 80, condition: "Good", location: "Online", saves: 23 },
    { title: `${query} women's preloved`, price: 9, was: 35, condition: "Good", location: "Online", saves: 4 },
    { title: `${query} brand name steal`, price: 28, was: 95, condition: "Like New", location: "Online", saves: 16 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `thredup_mock_${i}`,
    platform: "thredUP",
    platformColor: "#00724B",
    ...m,
    img: null,
    url: `https://www.thredup.com/products?search_text=${encodeURIComponent(query)}`,
    shipping: null,
  }));
}
