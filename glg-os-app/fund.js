/* ------------------------------- GLG Alpha Fund -------------------------------- *
 * Theoretical portfolio tracked daily against SPY (S&P 500) and QQQ (Nasdaq-100).
 * Inception: 2026-07-10. Entry prices lock at the first live quote after launch;
 * benchmark baselines lock the same way, so fund and benchmarks start from the
 * identical timestamp. Uses the same Finnhub API key as the screener tab.
 * Rules, theses and the decision log live in PORTFOLIO.md at the repo root.
 * -------------------------------------------------------------------------------- */

const FUND_INCEPTION = "2026-07-10";
const FUND_SEED = [
  { sym:"UBER", name:"Uber",        w:12, entry:null, thesis:"13x fwd, +20% trips, AV fear overdone" },
  { sym:"INTU", name:"Intuit",      w:12, entry:null, thesis:"-66% on AI fear, guidance raised, 11.6x fwd" },
  { sym:"CRM",  name:"Salesforce",  w:10, entry:null, thesis:"Worst-in-Dow pricing vs Agentforce +205%" },
  { sym:"ADBE", name:"Adobe",       w:10, entry:null, thesis:"11% FCF yield, AI ARR tripling" },
  { sym:"AMZN", name:"Amazon",      w:8,  entry:null, thesis:"AWS reaccel + record margins, 25x fwd" },
  { sym:"BABA", name:"Alibaba",     w:6,  entry:null, thesis:"Cloud +40%, AI rev tripling, 14x" },
  { sym:"NVO",  name:"Novo Nordisk",w:5,  entry:null, thesis:"GLP-1 duopoly at 12x, Medicare catalyst live" },
  { sym:"BP",   name:"BP (ADR)",    w:5,  entry:null, thesis:"5.3% growing yield, inflation hedge, M&A option" },
];
const FUND_CASH_W = 32; // % reserve earning ~0 in-app (T-bill yield noted in PORTFOLIO.md)
const FUND_BENCHMARKS = [ { sym:"SPY", name:"S&P 500" }, { sym:"QQQ", name:"Nasdaq-100" } ];

const FUND_ALERTS = [
  { sym:"META",  trigger:560, note:"demoted after +4.8% pop 9 Jul" },
  { sym:"NVDA",  trigger:175, note:"crowding + DeepSeek chip risk" },
  { sym:"GOOGL", trigger:320, note:"earnings 22 Jul" },
  { sym:"SPOT",  trigger:440, note:"or NA subs stabilize" },
  { sym:"DASH",  trigger:170, note:"" },
  { sym:"SOFI",  trigger:14,  note:"only after 29 Jul print + charge-offs <3%" },
  { sym:"LULU",  trigger:105, note:"needs estimates stabilizing too" },
  { sym:"PYPL",  trigger:42,  note:"melting moat — price must pay for the melt" },
  { sym:"QCOM",  trigger:150, note:"" },
  { sym:"AMD",   trigger:350, note:"" },
  { sym:"PLTR",  trigger:105, note:"" },
  { sym:"DUOL",  trigger:110, note:"post early-Aug earnings only" },
];

if (!state.fund) state.fund = { entries:{}, baselines:{}, quotes:{}, quotedAt:null, log:[] };

let fundView = { fetching:false, error:null };

function fundReturnPct(){
  const f = state.fund;
  let acc = FUND_CASH_W;
  let priced = 0, totalW = FUND_CASH_W;
  for (const h of FUND_SEED) {
    totalW += h.w;
    const entry = f.entries[h.sym], q = f.quotes[h.sym];
    if (entry && q) { acc += h.w * (q / entry); priced += h.w; }
    else acc += h.w; // unpriced holdings held at cost
  }
  return { pct: (acc / totalW - 1) * 100, priced };
}
function benchReturnPct(sym){
  const base = state.fund.baselines[sym], q = state.fund.quotes[sym];
  return (base && q) ? (q / base - 1) * 100 : null;
}

window.fundFetch = async () => {
  const key = state.invest?.apiKey;
  if (!key) { fundView.error = "Set a Finnhub API key in the Invest tab (⚙) first."; render(); return; }
  fundView.fetching = true; fundView.error = null; render();
  const syms = [...FUND_SEED.map(h=>h.sym), ...FUND_BENCHMARKS.map(b=>b.sym), ...FUND_ALERTS.map(a=>a.sym)];
  try {
    const results = await Promise.all(syms.map(s =>
      fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(s)}&token=${encodeURIComponent(key)}`)
        .then(r => r.ok ? r.json() : null).catch(() => null)
    ));
    let got = 0;
    results.forEach((q, i) => {
      const sym = syms[i];
      if (q && typeof q.c === "number" && q.c > 0) {
        got++;
        state.fund.quotes[sym] = q.c;
        // First valid quote locks entry price / benchmark baseline
        if (FUND_SEED.some(h=>h.sym===sym) && !state.fund.entries[sym]) state.fund.entries[sym] = q.c;
        if (FUND_BENCHMARKS.some(b=>b.sym===sym) && !state.fund.baselines[sym]) state.fund.baselines[sym] = q.c;
      }
    });
    if (got === 0) throw new Error("no quotes returned — check API key / rate limit (60 req/min free tier)");
    state.fund.quotedAt = Date.now();
    persist();
  } catch (e) {
    fundView.error = "Fetch failed: " + e.message;
  }
  fundView.fetching = false;
  render();
};

function fundStatCell(label, val, color){
  return `<div class="panel" style="flex:1;margin:10px 0;text-align:center">
    <div class="stat-k">${label}</div>
    <div class="stat-v" style="font-size:24px;color:${color||"#E8EDF5"}">${val}</div>
  </div>`;
}
const fmtPct = p => p===null||p===undefined||isNaN(p) ? "—" : (p>=0?"+":"") + p.toFixed(2) + "%";
const pctColor = p => p===null||isNaN(p) ? "#8A97AD" : p>=0 ? "#3FA66A" : "#C4453E";

function renderFund(){
  const f = state.fund;
  const r = fundReturnPct();
  const spy = benchReturnPct("SPY"), qqq = benchReturnPct("QQQ");
  const alphaSpy = spy===null ? null : r.pct - spy;
  const alphaQqq = qqq===null ? null : r.pct - qqq;

  let h = `
  <div class="panel">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div class="tiername" style="font-size:20px">GLG Alpha Fund</div>
        <div class="scoreline">Inception ${FUND_INCEPTION} · ${FUND_CASH_W}% cash reserve</div>
      </div>
      <button class="addbtn" style="width:auto;margin:0;padding:8px 12px;font-size:13px" onclick="fundFetch()" ${fundView.fetching?"disabled":""}>${fundView.fetching?"Marking…":"Mark to market"}</button>
    </div>
    ${fundView.error ? `<div style="color:#C4453E;font-size:12px;margin-top:6px">${esc(fundView.error)}</div>` : ""}
    ${f.quotedAt ? `<div style="font-size:11px;color:#5B6B85;margin-top:6px">Last marked ${new Date(f.quotedAt).toLocaleString()}</div>`
      : `<div style="font-size:12px;color:#D98A2B;margin-top:6px">Not yet marked — first fetch locks entry prices and benchmark baselines.</div>`}
  </div>
  <div class="statrow">
    ${fundStatCell("Fund", fmtPct(r.pct), pctColor(r.pct))}
    ${fundStatCell("S&P 500", fmtPct(spy), pctColor(spy))}
    ${fundStatCell("Nasdaq-100", fmtPct(qqq), pctColor(qqq))}
  </div>
  <div class="statrow">
    ${fundStatCell("α vs S&P", fmtPct(alphaSpy), pctColor(alphaSpy))}
    ${fundStatCell("α vs NDX", fmtPct(alphaQqq), pctColor(alphaQqq))}
  </div>`;

  h += `<div class="cathead">Holdings</div><div class="panel">`;
  for (const hd of FUND_SEED) {
    const entry = f.entries[hd.sym], q = f.quotes[hd.sym];
    const ret = (entry && q) ? (q/entry-1)*100 : null;
    h += `
    <div class="streakrow">
      <div>
        <div style="font-size:14px;font-weight:600">${hd.sym} <span class="pts">${hd.w}%</span></div>
        <div style="font-size:11px;color:#8A97AD">${esc(hd.thesis)}</div>
        ${entry ? `<div style="font-size:11px;color:#5B6B85;font-family:'IBM Plex Mono',monospace">in @ ${entry.toFixed(2)}${q?` · now ${q.toFixed(2)}`:""}</div>` : `<div style="font-size:11px;color:#D98A2B">entry locks on first mark</div>`}
      </div>
      <span class="flame" style="color:${pctColor(ret)}">${fmtPct(ret)}</span>
    </div>`;
  }
  h += `<div class="streakrow"><div style="font-size:14px;font-weight:600">CASH <span class="pts">${FUND_CASH_W}%</span></div><span class="flame">reserve</span></div></div>`;

  h += `<div class="cathead">Buy Alerts (deploy reserve only at trigger)</div><div class="panel">`;
  for (const a of FUND_ALERTS) {
    const q = f.quotes[a.sym];
    const hit = q !== undefined && q <= a.trigger;
    h += `
    <div class="streakrow">
      <div>
        <div style="font-size:14px">${a.sym} <span class="pts">≤ ${a.trigger}</span>${hit?` <span style="color:#E8B931;font-size:11px;font-weight:700">TRIGGERED</span>`:""}</div>
        ${a.note ? `<div style="font-size:11px;color:#8A97AD">${esc(a.note)}</div>` : ""}
      </div>
      <span class="flame ${hit?"hot":""}">${q!==undefined ? q.toFixed(2) : "—"}</span>
    </div>`;
  }
  h += `</div>
  <div class="panel" style="font-size:12px;color:#8A97AD">
    Theoretical portfolio — decisions, tripwires and full rules are logged in PORTFOLIO.md.
    Cash reserve modelled flat (real T-bill carry ≈ +4%/yr not credited, a deliberate handicap).
  </div>`;
  return h;
}
