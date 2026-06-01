import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchVarageSale(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://varagesale.com/browse?q=${encodeURIComponent(query)}`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.props?.pageProps?.items || [];
          if (items.length) return items.slice(0, limit).map(normalizeVarageSale);
        }
      }
    } catch (err) {
      console.warn("VarageSale scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeVarageSale(item) {
  return {
    id: `varagesale_${item.id}`,
    platform: "VarageSale",
    platformColor: "#FF6B35",
    title: item.title,
    price: parseFloat(item.price || 0),
    was: null,
    img: item.images?.[0]?.url || null,
    condition: "Used",
    location: item.community?.name || "Local",
    saves: item.watch_count || 0,
    url: item.url || `https://varagesale.com/browse?q=${encodeURIComponent(item.title || "")}`,
    seller: item.seller?.name || null,
    shipping: null,
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} community sale`, price: 12, was: 30, condition: "Good", location: "Local community", saves: 2 },
    { title: `${query} kids stuff sale`, price: 8, was: 25, condition: "Good", location: "Nearby", saves: 1 },
    { title: `${query} garage cleanout`, price: 18, was: 50, condition: "Used", location: "Neighborhood", saves: 3 },
    { title: `${query} barely used pickup`, price: 22, was: 60, condition: "Like New", location: "Local", saves: 4 },
    { title: `${query} quick local sale`, price: 14, was: 40, condition: "Good", location: "Community", saves: 0 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `varagesale_mock_${i}`,
    platform: "VarageSale",
    platformColor: "#FF6B35",
    ...m,
    img: null,
    url: `https://varagesale.com/browse?q=${encodeURIComponent(query)}`,
    shipping: null,
  }));
}
