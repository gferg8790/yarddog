import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchOfferUp(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://offerup.com/search/?q=${encodeURIComponent(query)}`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        // OfferUp embeds data in __NEXT_DATA__
        const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.props?.pageProps?.searchResults?.data?.results || [];
          if (items.length) return items.slice(0, limit).map(normalizeOfferUp);
        }
      }
    } catch (err) {
      console.warn("OfferUp scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeOfferUp(item) {
  return {
    id: `offerup_${item.id}`,
    platform: "OfferUp",
    platformColor: "#13C46A",
    title: item.title,
    price: parseFloat(item.price || 0),
    was: null,
    img: item.image?.square?.url || null,
    condition: item.quality || "Used",
    location: item.location?.locality ? `${item.location.locality}, ${item.location.region || ""}` : "Local",
    saves: item.priority_score || 0,
    url: item.permalink ? `https://offerup.com${item.permalink}` : `https://offerup.com/search/?q=${encodeURIComponent(item.title)}`,
    seller: item.seller?.name || null,
    shipping: item.shipping_eligible ? "Ships available" : null,
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} local deal`, price: 25, was: 60, condition: "Good", location: "San Diego, CA", saves: 3 },
    { title: `${query} price drop`, price: 18, was: 45, condition: "Fair", location: "Tampa, FL", saves: 1 },
    { title: `${query} OBO quick sale`, price: 40, was: 90, condition: "Very Good", location: "Denver, CO", saves: 5 },
    { title: `${query} barely used`, price: 30, was: 70, condition: "Like New", location: "Salt Lake City, UT", saves: 7 },
    { title: `${query} moving must go`, price: 12, was: 35, condition: "Good", location: "Raleigh, NC", saves: 2 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `offerup_mock_${i}`,
    platform: "OfferUp",
    platformColor: "#13C46A",
    ...m,
    img: null,
    url: `https://offerup.com/search/?q=${encodeURIComponent(query)}`,
    shipping: i % 3 === 0 ? "Ships available" : null,
  }));
}
