import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchWhatnot(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://www.whatnot.com/search?query=${encodeURIComponent(query)}`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.props?.pageProps?.results || [];
          if (items.length) return items.slice(0, limit).map(normalizeWhatnot);
        }
      }
    } catch (err) {
      console.warn("Whatnot scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeWhatnot(item) {
  return {
    id: `whatnot_${item.id}`,
    platform: "Whatnot",
    platformColor: "#7B2FBE",
    title: item.title || item.name,
    price: parseFloat(item.price || 0),
    was: null,
    img: item.image_url || null,
    condition: "Used",
    location: "Online Auction",
    saves: item.watch_count || 0,
    url: item.url ? `https://www.whatnot.com${item.url}` : `https://www.whatnot.com/search?query=${encodeURIComponent(item.title || "")}`,
    seller: item.seller?.username || null,
    shipping: "Ships from seller",
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} live auction lot`, price: 28, was: 75, condition: "Used", location: "Online Auction", saves: 62 },
    { title: `${query} graded auction`, price: 55, was: 120, condition: "Graded", location: "Online Auction", saves: 134 },
    { title: `${query} lot of 3`, price: 40, was: 100, condition: "Mixed", location: "Online Auction", saves: 29 },
    { title: `Vintage ${query} live sale`, price: 22, was: 60, condition: "Good", location: "Online Auction", saves: 47 },
    { title: `${query} buy it now`, price: 35, was: 80, condition: "Very Good", location: "Online Auction", saves: 18 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `whatnot_mock_${i}`,
    platform: "Whatnot",
    platformColor: "#7B2FBE",
    ...m,
    img: null,
    url: `https://www.whatnot.com/search?query=${encodeURIComponent(query)}`,
    shipping: "Ships from seller",
  }));
}
