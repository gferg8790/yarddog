import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "crypto";
import { searchEbay } from "./ebay.js";
import { searchDepop } from "./depop.js";
import { searchPoshmark } from "./poshmark.js";
import { searchMercari } from "./mercari.js";
import { searchCraigslist } from "./craigslist.js";
import { searchGrailed } from "./grailed.js";
import { searchEtsy } from "./etsy.js";
import { searchOfferUp } from "./offerup.js";
import { searchWhatnot } from "./whatnot.js";
import { searchSwappa } from "./swappa.js";
import { searchNextdoor } from "./nextdoor.js";
import { searchVarageSale } from "./varagesale.js";
import { searchMarketplace } from "./marketplace.js";
import { searchThredup } from "./thredup.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Platform registry ────────────────────────────────────────────────────────
const PLATFORM_HANDLERS = {
  ebay:        (q, opts) => searchEbay(q, opts),
  depop:       (q, opts) => searchDepop(q, opts),
  poshmark:    (q, opts) => searchPoshmark(q, opts),
  mercari:     (q, opts) => searchMercari(q, opts),
  craigslist:  (q, opts) => searchCraigslist(q, opts),
  grailed:     (q, opts) => searchGrailed(q, opts),
  etsy:        (q, opts) => searchEtsy(q, opts),
  offerup:     (q, opts) => searchOfferUp(q, opts),
  whatnot:     (q, opts) => searchWhatnot(q, opts),
  swappa:      (q, opts) => searchSwappa(q, opts),
  nextdoor:    (q, opts) => searchNextdoor(q, opts),
  varagesale:  (q, opts) => searchVarageSale(q, opts),
  marketplace: (q, opts) => searchMarketplace(q, opts),
  thredup:     (q, opts) => searchThredup(q, opts),
};

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/api/health", (_, res) => res.json({ ok: true, name: "YARD DOG API", platforms: Object.keys(PLATFORM_HANDLERS) }));

// ─── eBay marketplace deletion notification ───────────────────────────────────
const EBAY_VERIFICATION_TOKEN = "yarddog-ebay-token-homie-22-2005";

app.get("/ebay/deletion", (req, res) => {
  const challengeCode = req.query.challenge_code;
  if (!challengeCode) return res.status(400).json({ error: "Missing challenge_code" });
  const endpoint = `${req.protocol}://${req.get("host")}/ebay/deletion`;
  const hash = createHash("sha256")
    .update(challengeCode + EBAY_VERIFICATION_TOKEN + endpoint)
    .digest("hex");
  res.json({ challengeResponse: hash });
});

app.post("/ebay/deletion", (req, res) => {
  // Yard Dog doesn't store eBay user data — nothing to delete
  console.log("eBay deletion notification received:", req.body);
  res.sendStatus(200);
});

// ─── Unified search across platforms ─────────────────────────────────────────
app.get("/api/search", async (req, res) => {
  const { q, platforms = "all", min, max, sort = "deal", limit = 24 } = req.query;
  if (!q) return res.status(400).json({ error: "Query required" });

  const enabledPlatforms = platforms === "all"
    ? Object.keys(PLATFORM_HANDLERS)
    : platforms.split(",").filter(p => PLATFORM_HANDLERS[p]);

  const opts = { min, max, limit: Math.ceil(24 / enabledPlatforms.length) };
  const promises = enabledPlatforms.map(id => PLATFORM_HANDLERS[id](q, opts));

  const settled = await Promise.allSettled(promises);
  let results = settled
    .filter(r => r.status === "fulfilled")
    .flatMap(r => r.value);

  // Score each result
  results = results.map(item => ({
    ...item,
    dealScore: computeDealScore(item),
  }));

  // Sort
  if (sort === "deal") results.sort((a, b) => b.dealScore - a.dealScore);
  else if (sort === "price_asc") results.sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") results.sort((a, b) => b.price - a.price);

  res.json({ results: results.slice(0, Number(limit)), query: q, total: results.length });
});

// ─── Deal score algorithm ─────────────────────────────────────────────────────
function computeDealScore(item) {
  let score = 50;
  if (item.was && item.price) {
    const pct = ((item.was - item.price) / item.was) * 100;
    score += Math.min(pct * 0.6, 40);
  }
  if (item.condition) {
    const c = item.condition.toLowerCase();
    if (c.includes("new")) score += 8;
    else if (c.includes("excellent") || c.includes("like new")) score += 5;
    else if (c.includes("good")) score += 2;
    else if (c.includes("poor") || c.includes("for parts")) score -= 10;
  }
  if (item.saves && item.saves > 20) score += 3;
  return Math.min(99, Math.max(10, Math.round(score)));
}

// ─── AI streaming endpoint ────────────────────────────────────────────────────
app.post("/api/ai", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt required" });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await anthropic.messages.stream({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta?.text) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    res.end();
  }
});

// ─── Price history (stub — extend with DB later) ──────────────────────────────
app.get("/api/price-history", async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: "Query required" });
  res.json({ query: q, history: [], note: "Extend with a price DB for real data" });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`🐕 YARD DOG API running on :${PORT}`));
