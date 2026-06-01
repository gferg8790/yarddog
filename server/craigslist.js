import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchCraigslist(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      // Search nationwide via a major metro — Craigslist doesn't have a unified national search
      const target = `https://www.craigslist.org/search/sss?query=${encodeURIComponent(query)}&sort=rel`;
      const url = scraperUrl(target, { render: false });
      const resp = await fetch(url);
      if (resp.ok) {
        const html = await resp.text();
        // Parse <li class="cl-static-search-result"> items
        const items = [];
        const re = /<a href="(https:\/\/[^"]+)"[^>]*>[\s\S]*?<div class="title">([^<]+)<\/div>[\s\S]*?<div class="price">([^<]*)<\/div>/g;
        let m;
        while ((m = re.exec(html)) !== null && items.length < limit) {
          const price = parseFloat(m[3].replace(/[^0-9.]/g, "")) || 0;
          items.push({
            id: `craigslist_${items.length}`,
            platform: "Craigslist",
            platformColor: "#7B3FA0",
            title: m[2].trim(),
            price,
            was: null,
            img: null,
            condition: "Used",
            location: "Local listing",
            saves: 0,
            url: m[1],
            seller: null,
            shipping: null,
          });
        }
        if (items.length) return items;
      }
    } catch (err) {
      console.warn("Craigslist scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} — local pickup`, price: 20, was: null, condition: "Used", location: "Your City" , saves: 0 },
    { title: `${query} must go this weekend`, price: 10, was: null, condition: "Fair", location: "Nearby", saves: 0 },
    { title: `${query} OBO`, price: 35, was: 80, condition: "Good", location: "Local", saves: 0 },
    { title: `Moving sale — ${query}`, price: 15, was: 50, condition: "Good", location: "Local", saves: 0 },
    { title: `${query} cash only`, price: 25, was: null, condition: "Used", location: "Local", saves: 0 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `craigslist_mock_${i}`,
    platform: "Craigslist",
    platformColor: "#7B3FA0",
    ...m,
    img: null,
    url: `https://www.craigslist.org/search/sss?query=${encodeURIComponent(query)}`,
    shipping: null,
  }));
}
