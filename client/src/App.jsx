import { useState, useRef, useEffect, useCallback } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

// ─── Platforms ────────────────────────────────────────────────────────────────
const PLATFORMS = [
  { id: "ebay",        label: "eBay",          color: "#E53238" },
  { id: "depop",       label: "Depop",          color: "#FF2300" },
  { id: "poshmark",    label: "Poshmark",       color: "#CF0D50" },
  { id: "mercari",     label: "Mercari",        color: "#FF4F00" },
  { id: "grailed",     label: "Grailed",        color: "#AAAAAA" },
  { id: "etsy",        label: "Etsy",           color: "#F56400" },
  { id: "offerup",     label: "OfferUp",        color: "#13C46A" },
  { id: "craigslist",  label: "Craigslist",     color: "#9B59B6" },
  { id: "marketplace", label: "FB Marketplace", color: "#1877F2" },
  { id: "whatnot",     label: "Whatnot",        color: "#A855F7" },
  { id: "swappa",      label: "Swappa",         color: "#EF4444" },
  { id: "thredup",     label: "thredUP",        color: "#10B981" },
  { id: "nextdoor",    label: "Nextdoor",       color: "#22C55E" },
  { id: "varagesale",  label: "VarageSale",     color: "#F97316" },
];

// ─── Home feed sections ───────────────────────────────────────────────────────
const HOME_FEEDS = [
  { id: "deals",       label: "Best Deals Right Now",    query: "vintage",                  tag: "HOT" },
  { id: "clothing",    label: "Clothing & Sneakers",     query: "vintage clothing sneakers", tag: "STYLE" },
  { id: "electronics", label: "Electronics & Cameras",   query: "camera vintage electronics",tag: "TECH" },
  { id: "music",       label: "Collectibles & Music",    query: "vinyl records collectibles", tag: "RARE" },
  { id: "furniture",   label: "Furniture & Home",        query: "vintage furniture decor",   tag: "HOME" },
];

const CONDITIONS = ["Any", "New", "Like New", "Good", "Acceptable"];

// ─── localStorage ─────────────────────────────────────────────────────────────
const loadLS  = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const saveLS  = (k, v)  => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ─── Utils ────────────────────────────────────────────────────────────────────
const pct = item => item.was ? Math.round(((item.was - item.price) / item.was) * 100) : null;
const platformInfo = id => PLATFORMS.find(p => id?.toLowerCase().includes(p.id)) || { color: "#888", label: id };

// ─── API fetch helper ─────────────────────────────────────────────────────────
async function fetchSearch(query, opts = {}) {
  const params = new URLSearchParams({ q: query, limit: opts.limit || 24, sort: opts.sort || "deal", ...opts });
  const r = await fetch(`${API_BASE}/api/search?${params}`);
  if (!r.ok) throw new Error("Search failed");
  return (await r.json()).results;
}

// ─── SkeletonCard ─────────────────────────────────────────────────────────────
function SkeletonCard({ portrait }) {
  return (
    <div className={`skeleton-card ${portrait ? "portrait" : ""}`}>
      <div className="sk-img shimmer" />
      <div className="sk-body">
        <div className="sk-line shimmer" style={{ width: "55%", height: 11 }} />
        <div className="sk-line shimmer" style={{ width: "80%", height: 13, marginTop: 5 }} />
        <div className="sk-line shimmer" style={{ width: "35%", height: 18, marginTop: 7 }} />
      </div>
    </div>
  );
}

// ─── ProductCard ──────────────────────────────────────────────────────────────
function ProductCard({ item, onSelect, saved, onSave, hasAlert, portrait }) {
  const [imgErr, setImgErr] = useState(false);
  const off = pct(item);
  const p = platformInfo(item.platform);

  return (
    <div className={`card ${portrait ? "portrait" : ""}`} onClick={() => onSelect(item)}>
      <div className="card-media">
        {item.img && !imgErr
          ? <img src={item.img} alt={item.title} onError={() => setImgErr(true)} />
          : <div className="card-placeholder">🐕</div>
        }
        {/* Platform dot */}
        <div className="card-platform-badge" style={{ background: p.color }}>
          {p.label}
        </div>
        {/* Deal score */}
        {item.dealScore >= 75 && (
          <div className="card-deal-badge">{item.dealScore}%</div>
        )}
        {/* Overlay actions */}
        <div className="card-overlay">
          <button className="card-save" onClick={e => { e.stopPropagation(); onSave(item.id); }}
            data-saved={saved}>
            <i className={`ti ${saved ? "ti-heart-filled" : "ti-heart"}`} />
          </button>
          {hasAlert && <span className="card-alert-dot" />}
        </div>
        {off >= 30 && <div className="card-off-tag">-{off}%</div>}
        {item.shipping && <div className="card-ship-tag">FREE SHIP</div>}
      </div>
      <div className="card-info">
        <div className="card-title">{item.title}</div>
        <div className="card-price-row">
          <span className="card-price">${item.price}</span>
          {item.was && <span className="card-was">${item.was}</span>}
        </div>
        <div className="card-sub">{item.condition} · {item.location}</div>
      </div>
    </div>
  );
}

// ─── FeedRow (home horizontal scroll) ────────────────────────────────────────
function FeedRow({ feed, onSelect, savedIds, onSave, priceAlerts }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSearch(feed.query, { limit: 12 })
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [feed.query]);

  return (
    <div className="feed-row">
      <div className="feed-row-header">
        <div className="feed-row-label">
          <span className="feed-tag">{feed.tag}</span>
          {feed.label}
        </div>
      </div>
      <div className="feed-scroll">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} portrait />)
          : items.map(item => (
              <ProductCard key={item.id} item={item} portrait
                onSelect={onSelect}
                saved={savedIds.has(item.id)}
                onSave={onSave}
                hasAlert={!!priceAlerts[item.id]}
              />
            ))
        }
      </div>
    </div>
  );
}

// ─── FilterBar ────────────────────────────────────────────────────────────────
function FilterBar({ activePlatforms, togglePlatform, sortBy, setSortBy, minP, setMinP, maxP, setMaxP, condition, setCondition, resultCount }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="filter-bar">
      <div className="filter-top">
        <span className="filter-count">{resultCount} finds</span>
        <div className="filter-top-right">
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="sort-sel">
            <option value="deal">Best Deal</option>
            <option value="price_asc">Price ↑</option>
            <option value="price_desc">Price ↓</option>
            <option value="saves">Most Saved</option>
          </select>
          <button className="filter-toggle" onClick={() => setOpen(o => !o)}>
            <i className="ti ti-adjustments-horizontal" />
            {open ? "Hide" : "Filter"}
          </button>
        </div>
      </div>

      {open && (
        <div className="filter-panel">
          <div className="filter-group">
            <div className="filter-group-label">PRICE RANGE</div>
            <div className="filter-price-row">
              <input value={minP} onChange={e => setMinP(e.target.value)} placeholder="$ Min" className="filter-input" type="number" />
              <span className="filter-dash">—</span>
              <input value={maxP} onChange={e => setMaxP(e.target.value)} placeholder="$ Max" className="filter-input" type="number" />
            </div>
          </div>
          <div className="filter-group">
            <div className="filter-group-label">CONDITION</div>
            <div className="filter-chips">
              {CONDITIONS.map(c => (
                <button key={c} className={`filter-chip ${condition === c ? "active" : ""}`}
                  onClick={() => setCondition(c)}>{c}</button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <div className="filter-group-label">PLATFORMS</div>
            <div className="filter-platforms">
              {PLATFORMS.map(p => (
                <button key={p.id}
                  className={`platform-chip ${activePlatforms.has(p.id) ? "active" : ""}`}
                  style={activePlatforms.has(p.id) ? { borderColor: p.color, color: p.color } : {}}
                  onClick={() => togglePlatform(p.id)}>
                  <span className="platform-chip-dot" style={{ background: p.color }} />
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── AIDrawer ─────────────────────────────────────────────────────────────────
function AIDrawer({ open, onClose, selectedItem }) {
  const [result, setResult] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [customQ, setCustomQ] = useState("");
  const [showCustom, setShowCustom] = useState(false);

  const tools = [
    { id: "pricecheck", label: "Price Check",   icon: "ti-chart-bar" },
    { id: "bestdeal",   label: "Rate This Deal", icon: "ti-flame" },
    { id: "negotiate",  label: "Offer Script",   icon: "ti-message-2" },
    { id: "similar",    label: "Find Similar",   icon: "ti-search" },
    { id: "authenticate", label: "Authenticate", icon: "ti-shield-check" },
    { id: "custom",     label: "Ask Anything",   icon: "ti-sparkles" },
  ];

  function buildPrompt(type) {
    const base = selectedItem
      ? `"${selectedItem.title}" at $${selectedItem.price}${selectedItem.was ? ` (was $${selectedItem.was}, ${pct(selectedItem)}% off)` : ""} on ${selectedItem.platform}.`
      : null;
    switch (type) {
      case "pricecheck": return base ? `You're a secondhand market expert. Analyze: ${base} Is it a good deal? Format: 🔥 VERDICT (1-5 fire), 📊 MARKET RANGE ($X–$Y), ✅ BOTTOM LINE. Punchy.` : "4 tips for evaluating secondhand prices. Casual.";
      case "bestdeal":   return base ? `Rate this deal 1-10: ${base} Format: SCORE X/10, Why: [2 sentences], NEGOTIATE? [yes/no + reason]` : "3-point checklist for a great secondhand deal.";
      case "negotiate":  return base ? `Write a friendly offer for ${base} Aim 15% lower. Under 3 sentences.` : "Template negotiation message for secondhand platforms.";
      case "similar":    return base ? `5 similar items to ${base} With price ranges on secondhand platforms.` : "6 trending secondhand categories right now with price ranges.";
      case "authenticate": return base ? `Authentication tips for ${base} 4 bullet points, direct.` : "5 tips for authenticating vintage items online.";
      case "custom":     return customQ || "You're YARD DOG AI. Introduce yourself. Keep it chill.";
      default:           return "Help me find a good secondhand deal.";
    }
  }

  async function run(type) {
    if (type === "custom" && !customQ) { setShowCustom(true); return; }
    setLoading(true); setResult("");
    setTitle(tools.find(t => t.id === type)?.label || "Analysis");
    try {
      const resp = await fetch(`${API_BASE}/api/ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: buildPrompt(type) }),
      });
      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let full = "";
      setLoading(false);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = dec.decode(value, { stream: true }).split("\n").filter(l => l.startsWith("data: "));
        for (const line of lines) {
          const json = line.slice(6);
          if (json === "[DONE]") continue;
          try { const ev = JSON.parse(json); if (ev.text) { full += ev.text; setResult(full); } } catch {}
        }
      }
    } catch {
      setLoading(false);
      setResult("Couldn't reach the AI server.");
    }
  }

  if (!open) return null;
  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="ai-drawer" onClick={e => e.stopPropagation()}>
        <div className="drawer-handle" />
        <div className="drawer-header">
          <div className="drawer-title">
            <span className="ai-chip">AI</span>
            {selectedItem
              ? <span className="drawer-context">{selectedItem.title.slice(0, 42)}…</span>
              : <span className="drawer-context">No item selected — general tools</span>
            }
          </div>
          <button className="drawer-close" onClick={onClose}><i className="ti ti-x" /></button>
        </div>
        <div className="drawer-tools">
          {tools.map(t => (
            <button key={t.id} className="drawer-tool" onClick={() => run(t.id)}>
              <i className={`ti ${t.icon}`} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        {showCustom && (
          <div className="drawer-custom">
            <input value={customQ} onChange={e => setCustomQ(e.target.value)}
              onKeyDown={e => e.key === "Enter" && run("custom")}
              placeholder="Ask anything…" className="drawer-input" autoFocus />
            <button className="drawer-go" onClick={() => run("custom")}>Go</button>
          </div>
        )}
        {loading && <div className="drawer-loading"><span className="dot-pulse" />Thinking…</div>}
        {result && (
          <div className="drawer-result">
            <div className="drawer-result-label">{title}</div>
            <div className="drawer-result-text">{result}</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── ItemModal ────────────────────────────────────────────────────────────────
function ItemModal({ item, onClose, saved, onSave, alertPrice, onSetAlert, onOpenAI }) {
  if (!item) return null;
  const [imgErr, setImgErr] = useState(false);
  const [alertVal, setAlertVal] = useState(alertPrice ? String(alertPrice) : "");
  const [alertSet, setAlertSet] = useState(!!alertPrice);
  const off = pct(item);
  const p = platformInfo(item.platform);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-drag" />

        {/* Image */}
        <div className="modal-media">
          {item.img && !imgErr
            ? <img src={item.img} alt={item.title} onError={() => setImgErr(true)} />
            : <div className="modal-placeholder">🐕</div>
          }
          <button className="modal-close-btn" onClick={onClose}><i className="ti ti-x" /></button>
          <div className="modal-platform-badge" style={{ background: p.color }}>{p.label}</div>
          {off && <div className="modal-off-tag">-{off}%</div>}
        </div>

        <div className="modal-body">
          <div className="modal-price-row">
            <span className="modal-price">${item.price}</span>
            {item.was && <><span className="modal-was">${item.was}</span><span className="modal-saved-amt">You save ${item.was - item.price}</span></>}
          </div>
          <h2 className="modal-title">{item.title}</h2>

          <div className="modal-tags">
            {item.condition && <span className="modal-tag">{item.condition}</span>}
            {item.location  && <span className="modal-tag">{item.location}</span>}
            {item.saves > 0 && <span className="modal-tag">♥ {item.saves}</span>}
            {item.shipping  && <span className="modal-tag modal-tag-green">{item.shipping}</span>}
          </div>

          {item.seller && <div className="modal-seller">Listed by <strong>{item.seller}</strong></div>}

          {/* Deal score bar */}
          <div className="modal-score">
            <div className="modal-score-label">Deal Score</div>
            <div className="modal-score-bar">
              <div className="modal-score-fill" style={{ width: `${item.dealScore}%` }} />
            </div>
            <span className="modal-score-num">{item.dealScore}/100</span>
          </div>

          {/* Price alert */}
          <div className="modal-alert-box">
            <div className="modal-alert-label"><i className="ti ti-bell" /> Price Alert</div>
            <div className="modal-alert-row">
              <span>Notify me if drops below</span>
              <span className="modal-alert-dollar">$</span>
              <input type="number" className="modal-alert-input" value={alertVal}
                placeholder={String(Math.round(item.price * 0.8))}
                onChange={e => { setAlertVal(e.target.value); setAlertSet(false); }} />
              <button className="modal-alert-btn" onClick={() => {
                const v = parseFloat(alertVal);
                if (!isNaN(v) && v > 0) { onSetAlert(item.id, v); setAlertSet(true); }
              }}>{alertSet ? "✓ Set" : "Set"}</button>
            </div>
          </div>

          {/* Actions */}
          <div className="modal-actions">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="modal-btn-primary">
              View Listing ↗
            </a>
            <button className="modal-btn-save" onClick={() => onSave(item.id)} data-saved={saved}>
              <i className={`ti ${saved ? "ti-heart-filled" : "ti-heart"}`} />
            </button>
            <button className="modal-btn-ai" onClick={onOpenAI} title="Ask AI">
              <i className="ti ti-sparkles" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [view,     setView]     = useState("home");
  const [query,    setQuery]    = useState("");
  const [results,  setResults]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [loadMsg,  setLoadMsg]  = useState("");
  const [error,    setError]    = useState(null);

  const [activePlatforms, setActivePlatforms] = useState(new Set(PLATFORMS.map(p => p.id)));
  const [sortBy,    setSortBy]    = useState("deal");
  const [minP,      setMinP]      = useState("");
  const [maxP,      setMaxP]      = useState("");
  const [condition, setCondition] = useState("Any");

  const [savedIds,   setSavedIds]   = useState(() => new Set(loadLS("yd_saved", [])));
  const [savedItems, setSavedItems] = useState(() => loadLS("yd_saved_items", []));
  const [priceAlerts,setPriceAlerts]= useState(() => loadLS("yd_alerts", {}));

  const [modalItem,   setModalItem]   = useState(null);
  const [selectedItem,setSelectedItem]= useState(null);
  const [aiOpen,      setAiOpen]      = useState(false);

  const loadRef = useRef(null);

  // Persist
  useEffect(() => saveLS("yd_saved",       [...savedIds]),   [savedIds]);
  useEffect(() => saveLS("yd_saved_items", savedItems),      [savedItems]);
  useEffect(() => saveLS("yd_alerts",      priceAlerts),     [priceAlerts]);

  // Search
  async function doSearch(q = query) {
    const q2 = q.trim();
    if (!q2) return;
    setLoading(true); setError(null); setView("results"); setResults([]);
    let mi = 0;
    const msgs = ["SEARCHING ALL PLATFORMS…", "DIGGING THROUGH THE BINS…", "SNIFFING OUT DEALS…", "ALMOST THERE…"];
    setLoadMsg(msgs[0]);
    loadRef.current = setInterval(() => setLoadMsg(msgs[++mi % msgs.length]), 700);
    try {
      const items = await fetchSearch(q2, { platforms: [...activePlatforms].join(","), sort: sortBy, ...(minP && { min: minP }), ...(maxP && { max: maxP }) });
      setResults(items);
    } catch {
      setError("Couldn't reach the server. Is it running on :3001?");
    } finally {
      clearInterval(loadRef.current);
      setLoading(false);
    }
  }

  function togglePlatform(id) {
    setActivePlatforms(prev => {
      const n = new Set(prev);
      if (n.has(id)) { if (n.size > 1) n.delete(id); } else n.add(id);
      return n;
    });
  }

  function toggleSave(id) {
    const item = results.find(r => r.id === id) || savedItems.find(r => r.id === id);
    setSavedIds(prev => {
      const n = new Set(prev);
      if (n.has(id)) { n.delete(id); setSavedItems(si => si.filter(r => r.id !== id)); }
      else { n.add(id); if (item) setSavedItems(si => [...si.filter(r => r.id !== id), item]); }
      return n;
    });
  }

  function setAlert(id, price) {
    const item = results.find(r => r.id === id) || savedItems.find(r => r.id === id);
    setPriceAlerts(prev => ({ ...prev, [id]: { price, item } }));
  }

  // Filter results
  const filtered = results
    .filter(r => (!minP || r.price >= +minP) && (!maxP || r.price <= +maxP))
    .filter(r => condition === "Any" || r.condition?.toLowerCase().includes(condition.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "deal")       return b.dealScore - a.dealScore;
      if (sortBy === "price_asc")  return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      if (sortBy === "saves")      return (b.saves || 0) - (a.saves || 0);
      return 0;
    });

  const alertCount = Object.keys(priceAlerts).length;

  return (
    <div className="app">

      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <header className="header">
        <div className="header-inner">
          <button className="logo" onClick={() => setView("home")}>
            YARD<span>DOG</span>
          </button>
          <div className="search-wrap">
            <i className="ti ti-search search-icon" />
            <input
              className="search-input"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doSearch()}
              placeholder="Search all platforms…"
            />
            {query && <button className="search-clear" onClick={() => { setQuery(""); setView("home"); }}><i className="ti ti-x" /></button>}
            <button className="search-btn" onClick={() => doSearch()}>Search</button>
          </div>
          <div className="header-icons">
            <button className="hdr-icon" onClick={() => setView("alerts")} data-active={alertCount > 0}>
              <i className="ti ti-bell" />
              {alertCount > 0 && <span className="hdr-badge">{alertCount}</span>}
            </button>
            <button className="hdr-icon" onClick={() => setView("saved")} data-active={savedIds.size > 0}>
              <i className="ti ti-heart" />
              {savedIds.size > 0 && <span className="hdr-badge">{savedIds.size}</span>}
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN ───────────────────────────────────────────────────────── */}
      <main className="main">

        {/* HOME */}
        {view === "home" && (
          <div className="home-view">
            <div className="home-hero">
              <div className="home-hero-tag">cross-platform thrift search</div>
              <h1 className="home-hero-title">Find it anywhere.<br />Buy it here.</h1>
              <p className="home-hero-sub">Yard Dog searches eBay, Depop, Poshmark, Mercari + 10 more — all at once.</p>
              <div className="hero-search">
                <input
                  className="hero-input"
                  placeholder="What are you hunting for?"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && doSearch()}
                />
                <button className="hero-btn" onClick={() => doSearch()}>
                  <i className="ti ti-search" /> Fetch
                </button>
              </div>
              <div className="hero-chips">
                {["vintage levi's", "g-shock japan", "patagonia fleece", "band tees 90s", "polaroid 600", "powell peralta"].map(t => (
                  <button key={t} className="hero-chip" onClick={() => { setQuery(t); doSearch(t); }}>{t}</button>
                ))}
              </div>
            </div>

            {/* Auto-loading feed rows */}
            {HOME_FEEDS.map(feed => (
              <FeedRow key={feed.id} feed={feed}
                onSelect={item => { setSelectedItem(item); setModalItem(item); }}
                savedIds={savedIds} onSave={toggleSave} priceAlerts={priceAlerts}
              />
            ))}
          </div>
        )}

        {/* RESULTS */}
        {view === "results" && (
          <div className="results-view">
            {loading ? (
              <div className="results-loading">
                <div className="loading-dog">🐕</div>
                <div className="loading-msg">{loadMsg}</div>
                <div className="product-grid">
                  {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
                </div>
              </div>
            ) : (
              <>
                <FilterBar
                  activePlatforms={activePlatforms} togglePlatform={togglePlatform}
                  sortBy={sortBy} setSortBy={setSortBy}
                  minP={minP} setMinP={setMinP} maxP={maxP} setMaxP={setMaxP}
                  condition={condition} setCondition={setCondition}
                  resultCount={filtered.length}
                />
                {error && <div className="error-banner">{error}</div>}
                <div className="product-grid">
                  {filtered.map(item => (
                    <ProductCard key={item.id} item={item}
                      onSelect={i => { setSelectedItem(i); setModalItem(i); }}
                      saved={savedIds.has(item.id)} onSave={toggleSave}
                      hasAlert={!!priceAlerts[item.id]}
                    />
                  ))}
                </div>
                {filtered.length === 0 && !loading && (
                  <div className="empty-state">
                    <div className="empty-icon">🐕</div>
                    <div className="empty-title">No finds yet.</div>
                    <div className="empty-sub">Try adjusting your filters or search a different term.</div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SAVED */}
        {view === "saved" && (
          <div className="saved-view">
            <div className="view-header">
              <h2 className="view-title">Saved</h2>
              <span className="view-count">{savedItems.length} items</span>
            </div>
            {savedItems.length === 0
              ? <div className="empty-state"><div className="empty-icon">🤍</div><div className="empty-title">Nothing saved yet.</div><div className="empty-sub">Heart any listing to save it here.</div></div>
              : <div className="product-grid">{savedItems.map(item => (
                  <ProductCard key={item.id} item={item}
                    onSelect={i => { setSelectedItem(i); setModalItem(i); }}
                    saved={savedIds.has(item.id)} onSave={toggleSave}
                    hasAlert={!!priceAlerts[item.id]}
                  />
                ))}</div>
            }
          </div>
        )}

        {/* ALERTS */}
        {view === "alerts" && (
          <div className="alerts-view">
            <div className="view-header">
              <h2 className="view-title">Price Alerts</h2>
              <span className="view-count">{alertCount} active</span>
            </div>
            {alertCount === 0
              ? <div className="empty-state"><div className="empty-icon">🔔</div><div className="empty-title">No alerts set.</div><div className="empty-sub">Open any listing to set a target price.</div></div>
              : <div className="alerts-list">
                  {Object.entries(priceAlerts).map(([id, { price, item }]) => item && (
                    <div key={id} className="alert-item" onClick={() => setModalItem(item)}>
                      <div className="alert-item-dot" style={{ background: platformInfo(item.platform).color }} />
                      <div className="alert-item-body">
                        <div className="alert-item-title">{item.title}</div>
                        <div className="alert-item-meta">
                          <span className="alert-now">${item.price} now</span>
                          <span className="alert-arrow">→</span>
                          <span className="alert-target">Alert at ${price}</span>
                        </div>
                      </div>
                      <button className="alert-del" onClick={e => { e.stopPropagation(); setPriceAlerts(p => { const n={...p}; delete n[id]; return n; }); }}>
                        <i className="ti ti-trash" />
                      </button>
                    </div>
                  ))}
                </div>
            }
          </div>
        )}
      </main>

      {/* ── BOTTOM NAV ─────────────────────────────────────────────────── */}
      <nav className="bottom-nav">
        {[
          { id: "home",    icon: "ti-home",   label: "Home" },
          { id: "results", icon: "ti-search", label: "Search" },
          { id: "saved",   icon: "ti-heart",  label: `Saved${savedIds.size ? ` (${savedIds.size})` : ""}` },
          { id: "alerts",  icon: "ti-bell",   label: `Alerts${alertCount ? ` (${alertCount})` : ""}` },
        ].map(n => (
          <button key={n.id} className={`nav-btn ${view === n.id ? "active" : ""}`} onClick={() => setView(n.id)}>
            <i className={`ti ${n.icon}`} />
            <span>{n.label}</span>
          </button>
        ))}
        {/* AI FAB */}
        <button className="ai-fab" onClick={() => setAiOpen(true)}>
          <i className="ti ti-sparkles" />
        </button>
      </nav>

      {/* ── MODALS / DRAWERS ────────────────────────────────────────────── */}
      {modalItem && (
        <ItemModal item={modalItem} onClose={() => setModalItem(null)}
          saved={savedIds.has(modalItem.id)} onSave={toggleSave}
          alertPrice={priceAlerts[modalItem.id]?.price} onSetAlert={setAlert}
          onOpenAI={() => { setAiOpen(true); }}
        />
      )}

      <AIDrawer open={aiOpen} onClose={() => setAiOpen(false)} selectedItem={selectedItem} />
    </div>
  );
}
