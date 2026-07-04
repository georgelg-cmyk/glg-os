/* ------------------------- Stock/ETF/Commodity Screener ------------------------- *
 * Strict multi-factor due-diligence checklist: valuation, quality, growth/moat,
 * macro regime, technicals, catalysts, sentiment, risk management.
 * No screener can guarantee returns — this enforces a repeatable, gated process
 * so a position can't be opened without the homework being done.
 * Shares `state`/`persist`/`esc`/`todayISO`/`daysUntil` globals with index.html.
 * --------------------------------------------------------------------------------- */

if (!state.invest) state.invest = { assets: [], regime: {}, regimeUpdated: null, apiKey: "" };
if (!state.invest.assets) state.invest.assets = [];
if (!state.invest.regime) state.invest.regime = {};

let scrView = { mode: "list", activeId: null, showKeySetup: false, fetchError: null, fetching: false };

/* ------------------------------ Metadata --------------------------------- */
const CATEGORIES = [
  { id: "valuation",  label: "Valuation",              weight: 25 },
  { id: "quality",    label: "Quality & Financial Health", weight: 20 },
  { id: "growth",     label: "Growth & Moat",          weight: 15, stockOnly: true },
  { id: "macro",      label: "Macro & Market Regime",  weight: 15 },
  { id: "technicals", label: "Technicals",             weight: 10 },
  { id: "catalysts",  label: "Catalysts & Event Risk", weight: 5  },
  { id: "sentiment",  label: "Sentiment & Positioning",weight: 5  },
  { id: "risk",       label: "Risk Management & Fit",  weight: 5  },
];

const CHECKLIST = [
  // Valuation (25)
  { id:"pe_reasonable", cat:"valuation", weight:5, label:"P/E reasonable vs sector median & own 5-yr history", hint:m=>m.pe!=null?`P/E ${fmtNum(m.pe)}`:null },
  { id:"peg",           cat:"valuation", weight:4, label:"PEG ratio ≲1.5–2 (growth-adjusted valuation)", hint:m=>m.peg!=null?`PEG ${fmtNum(m.peg)}`:null },
  { id:"ev_ebitda",     cat:"valuation", weight:4, label:"EV/EBITDA in line with or below peers", hint:m=>m.evEbitda!=null?`EV/EBITDA ${fmtNum(m.evEbitda)}`:null },
  { id:"fcf_yield",     cat:"valuation", weight:5, label:"FCF yield attractive (Price/FCF reasonable)", hint:m=>m.fcfYield!=null?`FCF yield ${fmtNum(m.fcfYield)}%`:null },
  { id:"price_book",    cat:"valuation", weight:3, label:"Price/Book reasonable for asset base & ROE", hint:m=>m.pb!=null?`P/B ${fmtNum(m.pb)}`:null },
  { id:"dividend",      cat:"valuation", weight:2, label:"Dividend yield & payout ratio sustainable (if applicable)", hint:m=>m.divYield!=null?`Yield ${fmtNum(m.divYield)}%`:null },
  { id:"dcf_margin",    cat:"valuation", weight:2, label:"DCF / intrinsic value shows ≥20% margin of safety" },
  // Quality (20)
  { id:"roic",              cat:"quality", weight:4, label:"ROE/ROIC consistently above cost of capital", hint:m=>m.roe!=null?`ROE ${fmtNum(m.roe)}%`:null },
  { id:"margins",           cat:"quality", weight:4, label:"Gross & operating margins stable or expanding" },
  { id:"fcf_positive",      cat:"quality", weight:4, label:"Free cash flow positive and growing", gate:true },
  { id:"debt_serviceable",  cat:"quality", weight:4, label:"Debt manageable (interest coverage >3x, Net Debt/EBITDA <4x)", gate:true, hint:m=>m.debtEquity!=null?`Debt/Equity ${fmtNum(m.debtEquity)}`:null },
  { id:"liquidity_ratio",   cat:"quality", weight:2, label:"Current/quick ratio healthy" },
  { id:"earnings_quality",  cat:"quality", weight:2, label:"Clean earnings quality (no restatements, aggressive accruals, auditor changes)" },
  // Growth & Moat (15, stock only)
  { id:"revenue_growth", cat:"growth", weight:4, label:"Revenue growth trend (3–5yr CAGR) durable" },
  { id:"eps_growth",     cat:"growth", weight:4, label:"EPS growth consistent, not just buyback-driven" },
  { id:"moat",           cat:"growth", weight:4, label:"Clear competitive moat (brand / network effect / switching cost / scale / IP)" },
  { id:"tam",            cat:"growth", weight:3, label:"TAM / runway supports continued growth" },
  // Technicals (10)
  { id:"trend_ma",       cat:"technicals", weight:3, label:"Price above rising 50dma & 200dma (uptrend intact)" },
  { id:"golden_cross",   cat:"technicals", weight:2, label:"50dma above 200dma (no death cross)" },
  { id:"rel_strength",   cat:"technicals", weight:2, label:"Relative strength vs sector/benchmark positive" },
  { id:"volume_confirm", cat:"technicals", weight:1, label:"Volume confirms price trend (accumulation, not distribution)" },
  { id:"rsi_healthy",    cat:"technicals", weight:1, label:"RSI not extreme (not chasing >75, not catching a <25 falling knife)" },
  { id:"dist_52w",       cat:"technicals", weight:1, label:"Sane distance from 52-week high/low (not buying a euphoric top)", hint:m=>(m.week52High!=null&&m.week52Low!=null)?`52w ${fmtNum(m.week52Low)}–${fmtNum(m.week52High)}`:null },
  // Catalysts (5)
  { id:"earnings_window",    cat:"catalysts", weight:2, label:"Not entering blindly within 3 days of earnings/binary event", gate:true },
  { id:"legal_reg",          cat:"catalysts", weight:1, label:"No material pending litigation/regulatory action unaddressed" },
  { id:"insider_activity",   cat:"catalysts", weight:1, label:"Insider activity neutral or net buying, not heavy selling" },
  { id:"estimate_revisions", cat:"catalysts", weight:1, label:"Analyst estimate revisions trend flat/up, not down" },
  // Sentiment (5)
  { id:"analyst_consensus",   cat:"sentiment", weight:2, label:"Analyst consensus/price target not wildly divergent from price (or divergence understood)" },
  { id:"short_interest",      cat:"sentiment", weight:1, label:"Short interest % float manageable (not a crowded short/squeeze trap)", hint:m=>m.shortPctFloat!=null?`Short int ${fmtNum(m.shortPctFloat)}%`:null },
  { id:"positioning_extreme", cat:"sentiment", weight:2, label:"Retail/options positioning not at a euphoric or panic extreme" },
  // Risk (5) — mostly gates
  { id:"position_sized",  cat:"risk", weight:2, label:"Position sized within max portfolio risk rule (e.g. ≤5% single name)", gate:true },
  { id:"stop_defined",    cat:"risk", weight:1, label:"Stop-loss / thesis-invalidation level explicitly defined before entry", gate:true },
  { id:"liquidity_ok",    cat:"risk", weight:1, label:"Avg daily $ volume comfortably exceeds intended position size", gate:true },
  { id:"correlation_ok",  cat:"risk", weight:1, label:"Correlation to existing holdings acceptable (not overconcentrating a factor/sector)" },
];

const REGIME_FIELDS = [
  { id:"rates",     label:"Fed Funds / Rate Direction", opts:[[2,"Cutting — easing cycle"],[0,"Hold / pausing"],[-2,"Hiking — tightening cycle"]] },
  { id:"curve",     label:"Yield Curve (2s10s)",        opts:[[1,"Normal / steepening"],[0,"Flat"],[-2,"Inverted"]] },
  { id:"inflation", label:"Inflation Trend (CPI/PCE)",  opts:[[1,"Falling toward target"],[0,"Sticky / plateaued"],[-1,"Re-accelerating"]] },
  { id:"fed",       label:"Central Bank Stance",        opts:[[1,"Dovish / accommodative"],[0,"Neutral / data-dependent"],[-1,"Hawkish"]] },
  { id:"dxy",       label:"US Dollar (DXY) Trend",      opts:[[1,"Weakening"],[0,"Range-bound"],[-1,"Strengthening"]] },
  { id:"vix",       label:"VIX / Volatility Regime",    opts:[[1,"Low & calm (<15)"],[0,"Moderate (15–25)"],[-2,"Elevated / stressed (>25)"]] },
  { id:"breadth",   label:"Market Breadth (% > 200dma)",opts:[[1,"Broad (>60%)"],[0,"Mixed (40–60%)"],[-2,"Narrow / deteriorating (<40%)"]] },
  { id:"credit",    label:"Credit Spreads (HY OAS)",    opts:[[1,"Tight / stable"],[0,"Widening modestly"],[-2,"Blowing out — stress"]] },
  { id:"cycle",     label:"Business Cycle Phase",        opts:[[1,"Early cycle recovery"],[0.5,"Mid cycle expansion"],[-1,"Late cycle"],[-2,"Contraction / recession"]] },
];
const REGIME_MIN = REGIME_FIELDS.reduce((a,f)=>a+Math.min(...f.opts.map(o=>o[0])),0);
const REGIME_MAX = REGIME_FIELDS.reduce((a,f)=>a+Math.max(...f.opts.map(o=>o[0])),0);

const TIER_COLORS = { S:"#E8B931", A:"#3FA66A", B:"#4D82E0", C:"#D98A2B", D:"#C4453E" };

/* ------------------------------ Helpers ----------------------------------- */
function fmtNum(n){ return (typeof n === "number" && isFinite(n)) ? (Math.round(n*100)/100).toString() : null; }
function applicableItems(asset){ return CHECKLIST.filter(i => asset.type==="stock" || i.cat!=="growth"); }
function applicableCategories(asset){ return CATEGORIES.filter(c => asset.type==="stock" || !c.stockOnly); }

function computeRegime(){
  const answers = state.invest.regime;
  let sum = 0, answered = 0;
  for (const f of REGIME_FIELDS) {
    if (f.id in answers) { sum += answers[f.id]; answered++; }
  }
  if (answered === 0) return { pct: 50, label: "Not set", answered, total: REGIME_FIELDS.length };
  // scale answered subset proportionally against full possible range
  const scaledMin = REGIME_MIN * (answered / REGIME_FIELDS.length);
  const scaledMax = REGIME_MAX * (answered / REGIME_FIELDS.length);
  const pct = scaledMax > scaledMin ? Math.max(0, Math.min(100, (sum - scaledMin) / (scaledMax - scaledMin) * 100)) : 50;
  const label = pct >= 66 ? "Risk-On" : pct >= 33 ? "Neutral" : "Risk-Off";
  return { pct, label, answered, total: REGIME_FIELDS.length };
}

function scoreAsset(asset){
  const items = applicableItems(asset);
  const checks = asset.checks || {};
  const catAgg = {};
  for (const c of CATEGORIES) catAgg[c.id] = { passW:0, answeredW:0 };
  let answeredCount = 0;
  for (const it of items) {
    const st = checks[it.id];
    if (st === "pass" || st === "fail" || st === "na") {
      answeredCount++;
      if (st !== "na") {
        catAgg[it.cat].answeredW += it.weight;
        if (st === "pass") catAgg[it.cat].passW += it.weight;
      }
    }
  }
  const regime = computeRegime();
  let weightedSum = 0, weightTotal = 0;
  for (const c of applicableCategories(asset)) {
    if (c.id === "macro") continue;
    const agg = catAgg[c.id];
    if (agg.answeredW > 0) { weightedSum += (agg.passW / agg.answeredW * 100) * c.weight; weightTotal += c.weight; }
  }
  weightedSum += regime.pct * 15; weightTotal += 15;
  const gateFails = items.filter(it => it.gate && checks[it.id] === "fail");
  const complete = answeredCount === items.length;
  const score = weightTotal > 0 ? weightedSum / weightTotal : 0;
  return { score, complete, gateFails, answeredCount, total: items.length, regime };
}

function verdictFor(res){
  if (res.gateFails.length) return { key:"D", label:"AVOID — gate failed", color:TIER_COLORS.D };
  if (!res.complete) return { key:"?", label:"Incomplete review", color:"#5B6B85" };
  const s = res.score;
  if (s >= 85) return { key:"S", label:"Strong Buy Setup", color:TIER_COLORS.S };
  if (s >= 70) return { key:"A", label:"Buy Candidate", color:TIER_COLORS.A };
  if (s >= 55) return { key:"B", label:"Watchlist", color:TIER_COLORS.B };
  if (s >= 40) return { key:"C", label:"Weak / Speculative", color:TIER_COLORS.C };
  return { key:"D", label:"Avoid", color:TIER_COLORS.D };
}

function daysSince(dateStr){ if(!dateStr) return null; return -daysUntil(dateStr); }

/* ------------------------------- Actions ---------------------------------- */
window.scrAddAsset = () => {
  const symEl = document.getElementById("scr-new-sym");
  const typeEl = document.getElementById("scr-new-type");
  const sym = (symEl?.value || "").trim().toUpperCase();
  if (!sym) return;
  if (state.invest.assets.some(a => a.symbol === sym)) { scrView.activeId = state.invest.assets.find(a=>a.symbol===sym).id; scrView.mode="detail"; render(); return; }
  const asset = { id:"a"+Date.now(), symbol:sym, type: typeEl?.value || "stock", addedAt: todayISO(), lastReviewed: null, checks:{}, metrics:{}, notes:"", fetchedAt:null, rawFetch:null };
  state.invest.assets.push(asset);
  persist();
  scrView.mode = "detail"; scrView.activeId = asset.id;
  render();
};
window.scrRemoveAsset = id => { state.invest.assets = state.invest.assets.filter(a=>a.id!==id); persist(); scrView.mode="list"; render(); };
window.scrOpenAsset = id => { scrView.mode="detail"; scrView.activeId=id; scrView.fetchError=null; render(); };
window.scrBackToList = () => { scrView.mode="list"; render(); };
window.scrSetCheck = (assetId, itemId, val) => {
  const asset = state.invest.assets.find(a=>a.id===assetId); if (!asset) return;
  const cur = asset.checks[itemId];
  asset.checks[itemId] = cur === val ? undefined : val;
  persist(); render();
};
window.scrUpdateMetric = (assetId, field, val) => {
  const asset = state.invest.assets.find(a=>a.id===assetId); if (!asset) return;
  const n = val === "" ? null : Number(val);
  asset.metrics[field] = (n===null || isNaN(n)) ? null : n;
  persist();
};
window.scrUpdateNotes = (assetId, val) => {
  const asset = state.invest.assets.find(a=>a.id===assetId); if (!asset) return;
  asset.notes = val; persist();
};
window.scrMarkReviewed = assetId => {
  const asset = state.invest.assets.find(a=>a.id===assetId); if (!asset) return;
  asset.lastReviewed = todayISO(); persist(); render();
};
window.scrUpdateRegime = (fieldId, val) => {
  if (val === "") delete state.invest.regime[fieldId];
  else state.invest.regime[fieldId] = Number(val);
  state.invest.regimeUpdated = todayISO();
  persist(); render();
};
window.scrToggleKeySetup = () => { scrView.showKeySetup = !scrView.showKeySetup; render(); };
window.scrSetApiKey = val => { state.invest.apiKey = val.trim(); persist(); };

window.scrFetchQuote = async (assetId) => {
  const asset = state.invest.assets.find(a=>a.id===assetId); if (!asset) return;
  const key = state.invest.apiKey;
  if (!key) { scrView.fetchError = "Add a free Finnhub API key first (gear icon above)."; render(); return; }
  scrView.fetching = true; scrView.fetchError = null; render();
  try {
    const sym = asset.symbol;
    const [qRes, mRes] = await Promise.all([
      fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(sym)}&token=${encodeURIComponent(key)}`),
      fetch(`https://finnhub.io/api/v1/stock/metric?symbol=${encodeURIComponent(sym)}&metric=all&token=${encodeURIComponent(key)}`),
    ]);
    if (!qRes.ok || !mRes.ok) throw new Error(`HTTP ${qRes.status}/${mRes.status} — check symbol, API key, or rate limit`);
    const q = await qRes.json();
    const m = await mRes.json();
    const mm = m.metric || {};
    const pick = (...keys) => { for (const k of keys) if (mm[k] != null) return mm[k]; return null; };
    asset.metrics = {
      ...asset.metrics,
      price: q.c ?? asset.metrics.price ?? null,
      pe: pick("peTTM","peBasicExclExtraTTM","peExclExtraAnnual") ?? asset.metrics.pe ?? null,
      peg: pick("pegRatio") ?? asset.metrics.peg ?? null,
      pb: pick("pbAnnual","pbQuarterly","pb") ?? asset.metrics.pb ?? null,
      evEbitda: pick("currentEv/freeCashFlowTTM","evEbitda") ?? asset.metrics.evEbitda ?? null,
      roe: pick("roeTTM") ?? asset.metrics.roe ?? null,
      debtEquity: pick("totalDebtToEquity","totalDebt/totalEquityAnnual") ?? asset.metrics.debtEquity ?? null,
      divYield: pick("dividendYieldIndicatedAnnual","currentDividendYieldTTM") ?? asset.metrics.divYield ?? null,
      fcfYield: pick("fcfMargin","pfcfTTM") ?? asset.metrics.fcfYield ?? null,
      week52High: pick("52WeekHigh") ?? asset.metrics.week52High ?? null,
      week52Low: pick("52WeekLow") ?? asset.metrics.week52Low ?? null,
      shortPctFloat: pick("shortInterestSharePercent") ?? asset.metrics.shortPctFloat ?? null,
    };
    asset.fetchedAt = Date.now();
    asset.rawFetch = { quote: q, metric: mm };
    persist();
  } catch (e) {
    scrView.fetchError = "Fetch failed: " + e.message;
  }
  scrView.fetching = false;
  render();
};

/* ------------------------------ Rendering --------------------------------- */
function scrRegimeSummary(){
  const r = computeRegime();
  const color = r.answered===0 ? "#5B6B85" : r.label==="Risk-On" ? TIER_COLORS.A : r.label==="Risk-Off" ? TIER_COLORS.D : TIER_COLORS.B;
  const staleD = state.invest.regimeUpdated ? daysSince(state.invest.regimeUpdated) : null;
  return `
  <div class="panel">
    <div style="display:flex;justify-content:space-between;align-items:baseline">
      <div class="cathead" style="margin:0">Market Regime</div>
      <span style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#5B6B85">${r.answered}/${r.total} set</span>
    </div>
    <div style="display:flex;align-items:baseline;gap:10px;margin-top:6px">
      <div class="tiername" style="color:${color};font-size:22px">${r.answered? Math.round(r.pct)+" · "+r.label : "Not set"}</div>
    </div>
    ${staleD!==null && staleD>7 ? `<div class="nexttier" style="color:#D98A2B">⚠ Last updated ${staleD}d ago — refresh before relying on it</div>` : ""}
    <div id="scr-regime-fields" style="margin-top:10px">
      ${REGIME_FIELDS.map(f => `
        <div style="margin-bottom:8px">
          <div style="font-size:12px;color:#8A97AD;margin-bottom:3px">${f.label}</div>
          <select onchange="scrUpdateRegime('${f.id}', this.value)" style="background:#0E1626;border:1px solid #1D2A42;color:#E8EDF5;border-radius:8px;padding:7px 8px;font-size:13px;width:100%">
            <option value="">— unset —</option>
            ${f.opts.map(([v,l]) => `<option value="${v}" ${state.invest.regime[f.id]===v?"selected":""}>${esc(l)}</option>`).join("")}
          </select>
        </div>`).join("")}
    </div>
  </div>`;
}

function scrAssetRow(asset){
  const res = scoreAsset(asset);
  const v = verdictFor(res);
  const staleD = asset.lastReviewed ? daysSince(asset.lastReviewed) : null;
  return `
  <div class="habit" onclick="scrOpenAsset('${asset.id}')">
    <div class="nm">${esc(asset.symbol)} <span style="color:#5B6B85;font-size:12px;text-transform:uppercase">${asset.type}</span></div>
    <div class="meta">
      ${asset.lastReviewed ? (staleD>30 ? `<span class="pts" style="color:#D98A2B">stale ${staleD}d</span>` : `<span class="pts">${res.answeredCount}/${res.total}</span>`) : `<span class="pts">not reviewed</span>`}
      <span class="tick" style="background:${v.color};border-color:${v.color};color:#0B1220;width:30px;border-radius:8px;font-family:'Barlow Condensed',sans-serif;font-weight:700">${v.key}</span>
    </div>
  </div>`;
}

function renderScreenerList(){
  const assets = state.invest.assets;
  let h = scrRegimeSummary();
  h += `<div class="cathead">Watchlist</div>`;
  if (assets.length === 0) h += `<div class="panel" style="color:#8A97AD;font-size:14px">No tickers yet. Add one below — every ticker gets the same strict checklist before it's a buy.</div>`;
  h += assets.map(scrAssetRow).join("");
  h += `
  <div class="panel">
    <input id="scr-new-sym" placeholder="Ticker, e.g. AAPL" style="margin-top:0" onkeydown="if(event.key==='Enter')scrAddAsset()">
    <select id="scr-new-type" style="background:#0E1626;border:1px solid #1D2A42;color:#E8EDF5;border-radius:10px;padding:10px 12px;font-size:16px;width:100%;margin-top:8px;font-family:'Inter',sans-serif">
      <option value="stock">Stock</option>
      <option value="etf">ETF</option>
      <option value="commodity">Commodity</option>
    </select>
    <button class="addbtn primary" onclick="scrAddAsset()">+ Add to watchlist</button>
  </div>`;
  return h;
}

function scrChecklistRow(asset, item){
  const st = asset.checks[item.id];
  const hint = item.hint ? item.hint(asset.metrics) : null;
  const btn = (val, label, activeColor) => `<button onclick="event.stopPropagation();scrSetCheck('${asset.id}','${item.id}','${val}')"
    style="flex:1;padding:6px 0;border-radius:7px;border:1.5px solid ${st===val?activeColor:'#1D2A42'};background:${st===val?activeColor:'#0E1626'};color:${st===val?'#0B1220':'#8A97AD'};font-size:11px;font-weight:600;font-family:'IBM Plex Mono',monospace;cursor:pointer">${label}</button>`;
  return `
  <div class="streakrow" style="flex-direction:column;align-items:stretch;gap:6px;padding:10px 4px">
    <div style="display:flex;justify-content:space-between;gap:8px">
      <span style="font-size:13px">${esc(item.label)}${item.gate?` <span style="color:#C4453E;font-size:11px">GATE</span>`:""}</span>
      ${hint ? `<span style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#4D82E0;flex:none">${esc(hint)}</span>` : ""}
    </div>
    <div style="display:flex;gap:6px">
      ${btn("pass","PASS",TIER_COLORS.A)}
      ${btn("fail","FAIL",TIER_COLORS.D)}
      ${btn("na","N/A","#5B6B85")}
    </div>
  </div>`;
}

function scrMetricInput(asset, field, label, step){
  const val = asset.metrics[field];
  return `
  <div>
    <div style="font-size:11px;color:#8A97AD">${label}</div>
    <input type="number" step="${step||"any"}" value="${val ?? ""}" placeholder="—"
      style="margin-top:2px;padding:8px 9px;font-size:14px"
      onchange="scrUpdateMetric('${asset.id}','${field}',this.value)">
  </div>`;
}

function renderScreenerDetail(){
  const asset = state.invest.assets.find(a=>a.id===scrView.activeId);
  if (!asset) { scrView.mode="list"; return renderScreenerList(); }
  const res = scoreAsset(asset);
  const v = verdictFor(res);
  const pct = Math.min(res.score/100, 1);
  let h = `
  <div class="datebar">
    <button onclick="scrBackToList()">‹</button>
    <div class="datelabel">${esc(asset.symbol)}</div>
    <button onclick="scrToggleKeySetup()" title="API key">⚙</button>
  </div>`;

  if (scrView.showKeySetup) {
    h += `
    <div class="panel">
      <div class="stat-k">Finnhub API key (optional, free at finnhub.io)</div>
      <div style="font-size:12px;color:#8A97AD;margin-top:2px">Stored only in this browser's localStorage. Used to autofill reference metrics below — you still decide every pass/fail.</div>
      <input value="${esc(state.invest.apiKey||"")}" placeholder="Finnhub API key" onchange="scrSetApiKey(this.value)">
    </div>`;
  }

  h += `
  <div class="panel badgewrap">
    <div style="width:90px;height:90px;border-radius:50%;border:6px solid ${v.color};display:flex;align-items:center;justify-content:center;flex:none">
      <span style="font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:34px;color:${v.color}">${v.key}</span>
    </div>
    <div>
      <div class="tiername" style="color:${v.color};font-size:20px">${v.label}</div>
      <div class="scoreline">${Math.round(res.score)}/100 · ${res.answeredCount}/${res.total} checks done</div>
      ${asset.lastReviewed ? `<div class="nexttier">Reviewed ${esc(asset.lastReviewed)}</div>` : `<div class="nexttier" style="color:#D98A2B">Never reviewed</div>`}
    </div>
  </div>`;

  if (res.gateFails.length) {
    h += `<div class="panel" style="border-color:${TIER_COLORS.D}"><div class="stat-k" style="color:${TIER_COLORS.D}">Gates failed</div>
      ${res.gateFails.map(g=>`<div style="font-size:13px;margin-top:4px">✕ ${esc(g.label)}</div>`).join("")}
    </div>`;
  }

  h += `
  <div class="panel">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="stat-k">Reference metrics</div>
      <button class="addbtn" style="width:auto;margin:0;padding:6px 10px;font-size:12px" onclick="scrFetchQuote('${asset.id}')" ${scrView.fetching?"disabled":""}>${scrView.fetching?"Fetching…":"Fetch live"}</button>
    </div>
    ${scrView.fetchError ? `<div style="color:${TIER_COLORS.D};font-size:12px;margin-top:6px">${esc(scrView.fetchError)}</div>` : ""}
    ${asset.fetchedAt ? `<div style="font-size:11px;color:#5B6B85;margin-top:4px">Last fetched ${new Date(asset.fetchedAt).toLocaleString()}</div>` : ""}
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px">
      ${scrMetricInput(asset,"price","Price")}
      ${scrMetricInput(asset,"pe","P/E")}
      ${scrMetricInput(asset,"peg","PEG")}
      ${scrMetricInput(asset,"pb","P/B")}
      ${scrMetricInput(asset,"evEbitda","EV/EBITDA")}
      ${scrMetricInput(asset,"roe","ROE %")}
      ${scrMetricInput(asset,"debtEquity","Debt/Equity")}
      ${scrMetricInput(asset,"fcfYield","FCF Yield %")}
      ${scrMetricInput(asset,"divYield","Div Yield %")}
      ${scrMetricInput(asset,"week52High","52w High")}
      ${scrMetricInput(asset,"week52Low","52w Low")}
      ${scrMetricInput(asset,"shortPctFloat","Short % Float")}
    </div>
  </div>`;

  for (const cat of applicableCategories(asset)) {
    if (cat.id === "macro") continue;
    const items = CHECKLIST.filter(i=>i.cat===cat.id);
    h += `<div class="cathead">${esc(cat.label)}</div><div class="panel">`;
    h += items.map(it => scrChecklistRow(asset, it)).join("");
    h += `</div>`;
  }
  h += `<div class="cathead">Macro & Market Regime</div>
  <div class="panel">
    <div style="font-size:13px">Regime score feeds every ticker automatically — set it once on the watchlist screen.</div>
    <div class="scoreline" style="margin-top:6px">Current: ${Math.round(res.regime.pct)}/100 · ${res.regime.label}</div>
  </div>`;

  h += `
  <div class="panel">
    <div class="stat-k">Notes</div>
    <textarea onchange="scrUpdateNotes('${asset.id}',this.value)" placeholder="Thesis, risks, exit plan..."
      style="width:100%;margin-top:8px;background:#0E1626;border:1px solid #1D2A42;color:#E8EDF5;border-radius:10px;padding:10px 12px;font-size:14px;font-family:'Inter',sans-serif;min-height:70px">${esc(asset.notes||"")}</textarea>
  </div>
  <div style="margin:0 14px;display:flex;gap:8px">
    <button class="addbtn primary" style="flex:1" onclick="scrMarkReviewed('${asset.id}')">Mark reviewed today</button>
    <button class="addbtn" style="flex:1;color:${TIER_COLORS.D}" onclick="scrRemoveAsset('${asset.id}')">Remove</button>
  </div>`;

  return h;
}

function renderScreener(){
  return scrView.mode === "detail" ? renderScreenerDetail() : renderScreenerList();
}
