import { hasScraperKey, scraperUrl } from "./scraper.js";

export async function searchPoshmark(query, { limit = 12 } = {}) {
  if (hasScraperKey()) {
    try {
      const target = `https://poshmark.com/search?query=${encodeURIComponent(query)}&department=All&type=listings&src=dir`;
      const url = scraperUrl(target);
      const resp = await fetch(url);
      if (resp.ok) {
        // Poshmark embeds __NEXT_DATA__ JSON in the page
        const html = await resp.text();
        const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
        if (match) {
          const data = JSON.parse(match[1]);
          const items = data?.props?.pageProps?.posts?.data || [];
          if (items.length) return items.slice(0, limit).map(normalizePoshmark);
        }
      }
    } catch (err) {
      console.warn("Poshmark scrape error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizePoshmark(item) {
  return {
    id: `poshmark_${item.id}`,
    platform: "Poshmark",
    platformColor: "#CF0D50",
    title: item.title,
    price: parseFloat(item.price_amount?.val || item.price || 0),
    was: item.original_price_amount?.val ? parseFloat(item.original_price_amount.val) : null,
    img: item.picture_url || item.cover_shot?.url_small || null,
    condition: item.condition || "Used",
    location: item.creator?.city ? `${item.creator.city}, ${item.creator.state_code || ""}` : "USA",
    saves: item.like_count || 0,
    url: `https://poshmark.com/listing/${item.id}`,
    seller: item.creator?.login,
    shipping: item.offer_shipping_discount ? "Discounted ship" : null,
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `${query} — Poshmark Find`, price: 24, was: 60, condition: "Good", location: "Nashville, TN", saves: 14 },
    { title: `Vintage ${query} bundle`, price: 18, was: 40, condition: "Worn", location: "Phoenix, AZ", saves: 7 },
    { title: `${query} NWT still tagged`, price: 42, was: 95, condition: "New With Tags", location: "Miami, FL", saves: 33 },
    { title: `${query} closet cleanout`, price: 15, was: 35, condition: "Good", location: "Dallas, TX", saves: 5 },
    { title: `Rare ${query} Posh deal`, price: 55, was: 130, condition: "Like New", location: "Boston, MA", saves: 21 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `poshmark_mock_${i}`,
    platform: "Poshmark",
    platformColor: "#CF0D50",
    ...m,
    img: null,
    url: `https://poshmark.com/search?query=${encodeURIComponent(query)}`,
    shipping: i % 3 === 0 ? "Discounted ship" : null,
  }));
}
