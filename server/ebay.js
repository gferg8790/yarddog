/**
 * eBay Browse API integration
 * Docs: https://developer.ebay.com/api-docs/buy/browse/overview.html
 *
 * Setup:
 * 1. Go to https://developer.ebay.com/ → Create account
 * 2. Create an app → get Client ID + Client Secret
 * 3. Add EBAY_CLIENT_ID and EBAY_CLIENT_SECRET to your .env
 */

const EBAY_TOKEN_URL = "https://api.ebay.com/identity/v1/oauth2/token";
const EBAY_SEARCH_URL = "https://api.ebay.com/buy/browse/v1/item_summary/search";

let cachedToken = null;
let tokenExpiry = 0;

// ─── Get OAuth token (cached) ─────────────────────────────────────────────────
async function getEbayToken() {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

  const credentials = Buffer.from(
    `${process.env.EBAY_CLIENT_ID}:${process.env.EBAY_CLIENT_SECRET}`
  ).toString("base64");

  const resp = await fetch(EBAY_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope",
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`eBay auth failed: ${err}`);
  }

  const data = await resp.json();
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
  return cachedToken;
}

// ─── Condition map ─────────────────────────────────────────────────────────────
const CONDITION_MAP = {
  "1000": "New",
  "1500": "New Other",
  "2000": "Certified Refurbished",
  "2500": "Seller Refurbished",
  "3000": "Used",
  "4000": "Very Good",
  "5000": "Good",
  "6000": "Acceptable",
  "7000": "For Parts",
};

// ─── Search ───────────────────────────────────────────────────────────────────
export async function searchEbay(query, { min, max, limit = 12 } = {}) {
  // Return mock data if no eBay credentials configured
  if (!process.env.EBAY_CLIENT_ID || process.env.EBAY_CLIENT_ID === "YOUR_EBAY_CLIENT_ID") {
    return getMockEbayResults(query, limit);
  }

  try {
    const token = await getEbayToken();
    const params = new URLSearchParams({
      q: query,
      limit: String(limit),
      filter: [
        "conditionIds:{3000|4000|5000}", // Used, Very Good, Good
        min ? `price:[${min}]` : "",
        max ? `price:[..${max}]` : "",
      ].filter(Boolean).join(","),
      sort: "price",
      fieldgroups: "EXTENDED",
    });

    const resp = await fetch(`${EBAY_SEARCH_URL}?${params}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
      },
    });

    if (!resp.ok) {
      console.warn("eBay search failed, using mock data");
      return getMockEbayResults(query, limit);
    }

    const data = await resp.json();
    return (data.itemSummaries || []).map(normalizeEbayItem);
  } catch (err) {
    console.warn("eBay error:", err.message, "— using mock data");
    return getMockEbayResults(query, limit);
  }
}

// ─── Normalize eBay item to app schema ────────────────────────────────────────
function normalizeEbayItem(item) {
  const price = parseFloat(item.price?.value || 0);
  const originalPrice = parseFloat(item.marketingPrice?.originalPrice?.value || 0);

  return {
    id: `ebay_${item.itemId}`,
    platform: "eBay",
    platformColor: "#E53238",
    title: item.title,
    price,
    was: originalPrice > price ? originalPrice : null,
    img: item.thumbnailImages?.[0]?.imageUrl || item.image?.imageUrl || null,
    condition: CONDITION_MAP[item.condition] || item.conditionDisplayName || "Used",
    location: item.itemLocation?.city
      ? `${item.itemLocation.city}, ${item.itemLocation.stateOrProvince || ""}`
      : "USA",
    saves: item.watchCount || 0,
    url: item.itemWebUrl,
    seller: item.seller?.username,
    shipping: item.shippingOptions?.[0]?.shippingCost?.value === "0.00" ? "Free shipping" : null,
  };
}

// ─── Mock data (used when no API key configured) ──────────────────────────────
function getMockEbayResults(query, limit) {
  const mocks = [
    { title: `Vintage ${query} — 1990s Original`, price: 34, was: 85, condition: "Good", location: "Portland, OR", saves: 12 },
    { title: `${query} Used Great Condition`, price: 22, was: 55, condition: "Very Good", location: "Austin, TX", saves: 8 },
    { title: `Rare ${query} Find — Must See`, price: 68, was: 140, condition: "Excellent", location: "Brooklyn, NY", saves: 31 },
    { title: `${query} Vintage Authentic`, price: 45, was: 110, condition: "Good", location: "Seattle, WA", saves: 5 },
    { title: `${query} — 90s Era Original`, price: 29, was: 60, condition: "Acceptable", location: "Denver, CO", saves: 3 },
    { title: `${query} NOS Deadstock`, price: 95, was: 200, condition: "New", location: "Chicago, IL", saves: 44 },
  ];
  return mocks.slice(0, limit).map((m, i) => ({
    id: `ebay_mock_${i}`,
    platform: "eBay",
    platformColor: "#E53238",
    ...m,
    img: null,
    url: `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}`,
    shipping: i % 2 === 0 ? "Free shipping" : null,
  }));
}
