/**
 * Etsy integration
 * Etsy has a free public API — get a key at: https://www.etsy.com/developers
 * Add ETSY_API_KEY to your .env to enable real results.
 */

const ETSY_SEARCH_URL = "https://openapi.etsy.com/v3/application/listings/active";

export async function searchEtsy(query, { min, max, limit = 12 } = {}) {
  const key = process.env.ETSY_API_KEY;
  if (key && key !== "your_etsy_api_key_here") {
    try {
      const params = new URLSearchParams({
        keywords: query,
        limit: String(limit),
        sort_on: "score",
        includes: "Images,MainImage",
        ...(min && { min_price: min }),
        ...(max && { max_price: max }),
      });
      const resp = await fetch(`${ETSY_SEARCH_URL}?${params}`, {
        headers: { "x-api-key": key },
      });
      if (resp.ok) {
        const data = await resp.json();
        return (data.results || []).map(normalizeEtsy);
      }
    } catch (err) {
      console.warn("Etsy API error:", err.message);
    }
  }
  return getMockResults(query, limit);
}

function normalizeEtsy(item) {
  const price = parseFloat(item.price?.amount / item.price?.divisor || 0);
  return {
    id: `etsy_${item.listing_id}`,
    platform: "Etsy",
    platformColor: "#F56400",
    title: item.title,
    price,
    was: null,
    img: item.MainImage?.url_570xN || item.images?.[0]?.url_570xN || null,
    condition: "Vintage/Handmade",
    location: item.shop_location || "USA",
    saves: item.num_favorers || 0,
    url: item.url,
    seller: item.shop?.shop_name || null,
    shipping: null,
  };
}

function getMockResults(query, limit) {
  const mocks = [
    { title: `Handmade ${query} vintage style`, price: 32, was: null, condition: "Handmade", location: "Vermont, USA", saves: 54 },
    { title: `${query} — upcycled antique`, price: 48, was: null, condition: "Vintage", location: "London, UK", saves: 31 },
    { title: `Custom ${query} one of a kind`, price: 65, was: null, condition: "New/Handmade", location: "Brooklyn, NY", saves: 120 },
    { title: `${query} 1970s original find`, price: 27, was: null, condition: "Vintage", location: "Portland, OR", saves: 18 },
    { title: `${query} estate sale piece`, price: 19, was: null, condition: "Vintage", location: "Nashville, TN", saves: 9 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `etsy_mock_${i}`,
    platform: "Etsy",
    platformColor: "#F56400",
    ...m,
    img: null,
    url: `https://www.etsy.com/search?q=${encodeURIComponent(query)}`,
    shipping: null,
  }));
}
