# 🐕 YARD DOG
### Sniff out the deals — vintage & used item finder across all platforms

---

## Stack
- **Frontend**: React + Vite (no Tailwind — pure CSS with the YARD DOG design system)
- **Backend**: Node.js + Express
- **APIs**: eBay Browse API (real data) + Anthropic Claude (AI tools)
- **Deploy**: Vercel (free tier covers it)

---

## Local Development — Get Running in 5 Minutes

### 1. Clone & install
```bash
git clone https://github.com/YOUR_USERNAME/yarddog.git
cd yarddog
npm run install:all
```

### 2. Configure environment variables
```bash
cp server/.env.example server/.env
```
Then open `server/.env` and fill in your keys (see **Getting API Keys** below).

### 3. Run both servers
```bash
npm run dev
```
- Frontend → http://localhost:5173
- API → http://localhost:3001

> **No API keys yet?** It still works! The app falls back to mock data automatically.

---

## Getting API Keys

### Anthropic (Claude AI) — Required for AI tools
1. Go to https://console.anthropic.com
2. Create account → API Keys → New Key
3. Copy into `ANTHROPIC_API_KEY` in your `.env`
4. Free $5 credit on signup — enough for thousands of AI queries

### eBay Developer — Required for real listings
1. Go to https://developer.ebay.com → Sign up (free)
2. **My Account** → **Application Access Keys**
3. Create a **Production** app (not sandbox)
4. Copy **Client ID** → `EBAY_CLIENT_ID`
5. Copy **Client Secret** → `EBAY_CLIENT_SECRET`
6. Free tier: 5,000 API calls/day — plenty to start

### ScraperAPI — Optional, for Depop/Craigslist
1. Go to https://www.scraperapi.com
2. Free tier: 1,000 requests/month
3. Copy API key → `SCRAPER_API_KEY`
4. Then uncomment the scrapeDepop function in `server/depop.js`

---

## Adding More Platforms

Each platform file follows the same pattern. Here's how to add Mercari:

```javascript
// server/mercari.js
export async function searchMercari(query, { limit = 12 } = {}) {
  // Option A: Use ScraperAPI to scrape mercari.com/search
  // Option B: Use a third-party Mercari API wrapper on npm
  // Option C: Return mock + deep link (already works in frontend)
  return getMockMercariResults(query, limit);
}
```

Then import and call it in `server/index.js`:
```javascript
import { searchMercari } from "./mercari.js";
// add to the promises array in GET /api/search
if (enabledPlatforms.includes("mercari")) promises.push(searchMercari(q, { limit: 12 }));
```

### Platform API status
| Platform | API Available | Notes |
|---|---|---|
| eBay | ✅ Free public API | Best starting point |
| Mercari | ⚠️ No official API | Scrape or use npm wrappers |
| Depop | ⚠️ No official API | Partner program or scrape |
| Poshmark | ⚠️ No official API | Scrape required |
| FB Marketplace | ❌ No API | Deep links only |
| Craigslist | ⚠️ RSS feed available | parse XML feed |
| Grailed | ⚠️ No official API | Scrape or GraphQL intercept |
| thredUP | ✅ Partner API | Apply at thredup.com/affiliate |

---

## Deploying to Vercel (Free)

### One-time setup
```bash
npm install -g vercel
vercel login
```

### Deploy
```bash
vercel --prod
```

### Add environment variables on Vercel
```
vercel env add ANTHROPIC_API_KEY
vercel env add EBAY_CLIENT_ID
vercel env add EBAY_CLIENT_SECRET
```

Or set them in the Vercel dashboard under **Settings → Environment Variables**.

### Custom domain
1. Buy `yarddogapp.com` on Namecheap (~$12/yr)
2. Vercel dashboard → **Domains** → Add domain
3. Point your DNS to Vercel's nameservers — done in minutes

---

## Project Structure
```
yarddog/
├── client/                 # React frontend
│   ├── src/
│   │   ├── App.jsx         # Main app component
│   │   ├── App.css         # All styles
│   │   └── main.jsx        # Entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/                 # Express API
│   ├── index.js            # Routes + deal scoring
│   ├── ebay.js             # eBay Browse API
│   ├── depop.js            # Depop (mock + scraper stub)
│   ├── .env.example        # Copy to .env and fill in
│   └── package.json
├── vercel.json             # Deployment config
└── package.json            # Root scripts
```

---

## Monetization Ideas (once you have users)
- **Affiliate links**: eBay Partner Network pays ~4% on sales you refer
- **Deal alerts**: Charge $4.99/mo for saved search notifications
- **"Pro" tier**: Unlimited AI queries, price history charts, multi-device sync
- **Sponsored listings**: Local consignment shops pay to appear in results

---

## Roadmap
- [ ] Price history charts (store sold listings in a DB over time)
- [ ] Push notifications for saved searches
- [ ] Browser extension that shows YARD DOG deal score on any listing page
- [ ] iOS/Android app via Capacitor (wrap this exact React app)
- [ ] User accounts + cross-device saved items (add Supabase or Firebase)
