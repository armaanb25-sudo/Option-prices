const form = document.querySelector("#analyzeForm");
const statusBox = document.querySelector("#status");
const snapshotBox = document.querySelector("#snapshot");
const cspTable = document.querySelector("#cspTable");
const ccTable = document.querySelector("#ccTable");
const canvas = document.querySelector("#scoreChart");
const ctx = canvas.getContext("2d");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusBox.textContent = "Analyzing option chain and fetching 3 years of Yahoo Finance history...";
  cspTable.innerHTML = "";
  ccTable.innerHTML = "";
  snapshotBox.innerHTML = "";
  drawChart([]);

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      body: new FormData(form),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || "Analysis failed.");
    render(payload);
  } catch (error) {
    statusBox.textContent = error.message;
  }
});

function render(data) {
  statusBox.textContent = `${data.symbol} analyzed across ${data.dte} DTE using 3 years of realized volatility.`;
  const s = data.snapshot;
  snapshotBox.innerHTML = [
    metric("Spot", money(s.spot)),
    metric("3Y Realized Vol", pct(s.realized_vol * 100)),
    metric("90D Range Pos", pct(s.range_pos_90d)),
    metric("From 52W Low", pct(s.pct_from_52w_low)),
  ].join("");

  renderTable(cspTable, data.top_csp);
  renderTable(ccTable, data.top_covered_calls);
  drawChart([...data.top_csp.slice(0, 5), ...data.top_covered_calls.slice(0, 5)]);
}

function metric(label, value) {
  return `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`;
}

function renderTable(target, rows) {
  if (!rows.length) {
    target.innerHTML = "<div class='status'>No usable candidates found.</div>";
    return;
  }
  target.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Recommendation</th><th>Strike</th><th>Market</th><th>Model</th><th>Mispricing</th>
          <th>Delta</th><th>ARR</th><th>Breakeven</th><th>Score</th><th>Why</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(row => `
          <tr>
            <td><span class="pill ${pillClass(row.recommendation)}">${row.recommendation}</span></td>
            <td>${money(row.strike)}</td>
            <td>${money(row.market_price)}</td>
            <td>${money(row.model_price)}</td>
            <td>${money(row.mispricing)}</td>
            <td>${row.delta}</td>
            <td>${pct(row.annualized_return_pct)}</td>
            <td>${money(row.breakeven)}</td>
            <td>${row.score}</td>
            <td class="reasons">${row.reasons.join(" ")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function drawChart(rows) {
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  if (!rows.length) return;

  const pad = 34;
  const barGap = 12;
  const barWidth = Math.max(24, (width - pad * 2 - barGap * rows.length) / rows.length);
  ctx.strokeStyle = "#d9dee7";
  ctx.beginPath();
  ctx.moveTo(pad, height - pad);
  ctx.lineTo(width - pad, height - pad);
  ctx.stroke();

  rows.forEach((row, index) => {
    const x = pad + index * (barWidth + barGap);
    const barHeight = ((height - pad * 2) * row.score) / 100;
    const y = height - pad - barHeight;
    ctx.fillStyle = row.strategy === "CSP" ? "#16875d" : "#2d6cdf";
    ctx.fillRect(x, y, barWidth, barHeight);
    ctx.fillStyle = "#17202a";
    ctx.font = "12px Inter, sans-serif";
    ctx.fillText(String(row.score), x + 4, y - 6);
    ctx.save();
    ctx.translate(x + 4, height - 10);
    ctx.rotate(-0.35);
    ctx.fillText(`${row.strategy === "CSP" ? "P" : "C"} ${row.strike}`, 0, 0);
    ctx.restore();
  });
}

function pillClass(value) {
  const text = value.toLowerCase();
  if (text.includes("strong")) return "strong";
  if (text.includes("possible")) return "possible";
  if (text.includes("wait")) return "wait";
  return "avoid";
}

function money(value) {
  return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function pct(value) {
  return `${Number(value).toFixed(2)}%`;
}
