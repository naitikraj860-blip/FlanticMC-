const $ = id => document.getElementById(id);
const DATA_URL = "./data/stats.json";
let stats = null, board = "kills", selectedPlayer = new URLSearchParams(location.search).get("uuid");
if ($("year")) $("year").textContent = new Date().getFullYear();

function toast(message) {
  const node = $("toast");
  if (!node) return;
  node.textContent = message;
  node.classList.add("show");
  setTimeout(() => node.classList.remove("show"), 2000);
}
async function copyText(value) {
  try { await navigator.clipboard.writeText(value); toast("COPIED: " + value); }
  catch {
    const field = document.createElement("textarea");
    field.value = value; document.body.append(field); field.select();
    document.execCommand("copy"); field.remove(); toast("COPIED: " + value);
  }
}
$("menuBtn")?.addEventListener("click", () => $("nav")?.classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(link =>
  link.addEventListener("click", () => $("nav")?.classList.remove("open"))
);
function modal(open) {
  const node = $("joinModal");
  if (!node) return;
  node.classList.toggle("show", open);
  node.setAttribute("aria-hidden", String(!open));
}
$("openJoin")?.addEventListener("click", () => modal(true));
$("closeJoin")?.addEventListener("click", () => modal(false));
$("joinModal")?.addEventListener("click", event => {
  if (event.target === $("joinModal")) modal(false);
});
document.addEventListener("keydown", event => { if (event.key === "Escape") modal(false); });
document.querySelectorAll("[data-copy]").forEach(button =>
  button.addEventListener("click", () => copyText(button.dataset.copy))
);
document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(tab => tab.classList.remove("active"));
  button.classList.add("active"); board = button.dataset.board; renderBoard();
}));
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function formatTime(minutes) {
  const hours = Math.floor(minutes / 60), days = Math.floor(hours / 24);
  return days ? `${days}D ${hours % 24}H` : `${hours}H ${minutes % 60}M`;
}
function offline() {
  ["onlineCount","discordOnline","modalOnline","footerOnline"].forEach(id => {
    if ($(id)) $(id).textContent = "—";
  });
  if ($("serverStatus")) $("serverStatus").textContent = "AWAITING PLUGIN";
  if ($("lastSync")) $("lastSync").textContent = "NO LIVE DATA";
  if ($("communityTotal")) $("communityTotal").textContent = "—";
}
function renderBoard() {
  const target = $("leaderboardData");
  if (!target) return;
  const rows = stats?.leaderboards?.[board] || [];
  if (!rows.length) {
    target.innerHTML = `<div class="empty">NO ${board.toUpperCase()} DATA YET. THE PLUGIN WILL PUBLISH REAL SERVER STATISTICS.</div>`;
    return;
  }
  target.innerHTML = rows.slice(0, 10).map((player, index) =>
    `<a class="rank-row" href="players.html?uuid=${encodeURIComponent(player.uuid || "")}"><span class="rank-num">#${index + 1}</span><div><div class="rank-name">${safe(player.name)}</div><div class="rank-sub">FLANTICMC PLAYER</div></div><span class="rank-value-label">${board.toUpperCase()}</span><span class="rank-value">${board === "playtime" ? formatTime(Number(player.value) || 0) : Number(player.value || 0).toLocaleString()}</span></a>`
  ).join("");
}
function humanize(value) {
  return String(value).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ")
    .replace(/\b\w/g, char => char.toUpperCase());
}
function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
}
function playerValue(value) {
  if (value === null || value === undefined || value === "") return "Not available";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString();
  return String(value);
}
function renderPlayerInspector(player) {
  const target = $("playerInspector");
  if (!target) return;
  if (!player) {
    target.innerHTML = `<div class="player-inspector-empty"><span class="eyebrow">PLAYER INSPECTOR</span><h3>SELECT A PLAYER</h3><p>Choose a profile from the directory to view its complete available details.</p></div>`;
    return;
  }
  const liveDetails = [
    ["Online", player.online], ["UUID", player.uuid], ["First joined", formatDate(player.firstPlayed)],
    ["Last seen", formatDate(player.lastPlayed)], ["Game mode", player.gameMode],
    ["Kills", player.kills], ["Deaths", player.deaths],
    ["Playtime", player.playtimeMinutes == null ? null : formatTime(Number(player.playtimeMinutes) || 0)],
    ["Ping", player.ping == null ? null : `${player.ping} ms`],
    ["Health", player.health == null ? null : `${player.health} / ${player.maxHealth ?? "?"}`],
    ["Food level", player.foodLevel], ["Experience level", player.level],
    ["Experience progress", player.experience == null ? null : `${Math.round(Number(player.experience) * 100)}%`],
    ["World", player.world]
  ];
  if (player.location) {
    liveDetails.push(["Position", `${player.location.x}, ${player.location.y}, ${player.location.z}`]);
  }
  const details = liveDetails.map(([label, value]) =>
    `<div class="player-detail"><small>${safe(label)}</small><strong>${safe(playerValue(value))}</strong></div>`
  ).join("");
  const excludedStats = new Set(["player_kills", "deaths", "play_one_minute"]);
  const statistics = Object.entries(player.statistics || {}).filter(([key]) => !excludedStats.has(key));
  const statRows = statistics.length
    ? statistics.map(([key, value]) => `<div class="player-stat"><span>${safe(humanize(key))}</span><b>${safe(playerValue(value))}</b></div>`).join("")
    : `<p class="player-no-stats">No additional gameplay statistics are available.</p>`;
  target.innerHTML = `<div class="player-profile-head"><span class="player-presence ${player.online ? "is-online" : ""}">${player.online ? "ONLINE NOW" : "OFFLINE"}</span><h3>${safe(player.name)}</h3><p>PLAYER PROFILE · ${safe(player.uuid)}</p></div><div class="player-detail-grid">${details}</div><div class="player-statistics"><h4>TRACKED STATISTICS</h4>${statRows}</div>`;
}
function renderPlayers() {
  const target = $("playerDirectory");
  if (!target) return;
  const query = ($("playerSearch")?.value || "").trim().toLowerCase();
  const players = Array.isArray(stats?.players) ? stats.players : [];
  const filtered = players.filter(player => `${player.name || ""} ${player.uuid || ""}`.toLowerCase().includes(query))
    .sort((a, b) => Number(Boolean(b.online)) - Number(Boolean(a.online))
      || String(a.name || "").localeCompare(String(b.name || ""), undefined, {sensitivity:"base"}));
  if ($("playerResultCount")) $("playerResultCount").textContent = `${filtered.length.toLocaleString()} PROFILES`;
  target.innerHTML = filtered.length ? filtered.map(player =>
    `<button class="player-entry ${player.uuid === selectedPlayer ? "selected" : ""}" type="button" data-player-uuid="${safe(player.uuid)}"><span class="player-entry-status ${player.online ? "is-online" : ""}"></span><span class="player-entry-main"><strong>${safe(player.name)}</strong><small>${player.online ? "ONLINE" : "OFFLINE"} · ${safe(player.uuid)}</small></span><span class="player-entry-score">${Number(player.kills || 0).toLocaleString()} K</span></button>`
  ).join("") : `<div class="empty">${players.length ? "NO PLAYERS MATCH YOUR SEARCH." : "NO PLAYER DATA YET. CHECK THE SERVER PLUGIN CONFIGURATION."}</div>`;
  const chosen = players.find(player => player.uuid === selectedPlayer);
  renderPlayerInspector(chosen);
}
function renderServerDetails() {
  const target = $("playerServerDetails"), server = stats?.server;
  if (!target || !server) return;
  const entries = [
    ["Software", server.software], ["Version", server.version], ["MOTD", server.motd],
    ["Online / Maximum", `${server.onlinePlayers ?? 0} / ${server.maxPlayers ?? "?"}`],
    ["Uptime", server.uptimeSeconds == null ? null : formatTime(Math.floor(Number(server.uptimeSeconds) / 60))],
    ["TPS (1m / 5m / 15m)", Array.isArray(server.tps) ? server.tps.join(" / ") : null],
    ["Worlds", Array.isArray(server.worlds) ? server.worlds.join(", ") : null]
  ];
  target.hidden = false;
  target.innerHTML = `<div class="section-head"><div><span class="eyebrow">LIVE NETWORK DETAILS</span><h2>SERVER <span class="blue-word">STATUS.</span></h2></div></div><div class="server-detail-grid">${entries.map(([label, value]) => `<div class="player-detail"><small>${safe(label)}</small><strong>${safe(playerValue(value))}</strong></div>`).join("")}</div>`;
}
$("playerSearch")?.addEventListener("input", renderPlayers);
$("playerDirectory")?.addEventListener("click", event => {
  const button = event.target.closest("[data-player-uuid]");
  if (!button) return;
  selectedPlayer = button.dataset.playerUuid;
  const url = new URL(location.href);
  url.searchParams.set("uuid", selectedPlayer);
  history.replaceState(null, "", url);
  renderPlayers();
});
async function loadStats() {
  try {
    const response = await fetch(DATA_URL + "?t=" + Date.now(), {cache:"no-store"});
    if (!response.ok) throw new Error("No stats");
    const data = await response.json();
    if (data.serverName !== "FlanticMC") throw new Error("Wrong server");
    stats = data;
    const count = data.onlinePlayers?.length ?? 0;
    ["onlineCount","discordOnline","modalOnline","footerOnline"].forEach(id => {
      if ($(id)) $(id).textContent = count.toLocaleString();
    });
    if ($("serverStatus")) $("serverStatus").textContent = "ONLINE";
    if ($("lastSync")) $("lastSync").textContent = "SYNCED";
    if ($("communityTotal")) $("communityTotal").textContent = count.toLocaleString();
    if ($("playerStatus")) $("playerStatus").textContent = "ONLINE";
    if ($("playerOnlineCount")) $("playerOnlineCount").textContent = count.toLocaleString();
    if ($("playerTotalCount")) $("playerTotalCount").textContent = (data.players || []).length.toLocaleString();
    if ($("playerServerVersion")) $("playerServerVersion").textContent = data.server?.version || "—";
    if ($("playerLastSync")) $("playerLastSync").textContent = data.updatedAt ? formatDate(data.updatedAt) : "LIVE DATA";
    if ($("boardUpdated")) $("boardUpdated").textContent = data.updatedAt
      ? "LAST SYNC " + new Date(data.updatedAt).toLocaleString() : "LIVE SERVER DATA";
    renderBoard();
    renderPlayers();
    renderServerDetails();
  } catch (error) {
    offline();
    if ($("playerStatus")) $("playerStatus").textContent = "AWAITING PLUGIN";
    if ($("playerResultCount")) $("playerResultCount").textContent = "DATA NOT AVAILABLE";
    renderBoard();
    renderPlayers();
    if ($("playerInspector")) renderPlayerInspector(null);
  }
}
if (["onlineCount","leaderboardData","footerOnline","discordOnline","playerDirectory"].some(id => $(id))) {
  loadStats(); setInterval(loadStats, 60000);
}
$("contactForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const subject = encodeURIComponent("[FlanticMC] " + form.get("subject"));
  const body = encodeURIComponent(
    "Minecraft username: " + form.get("minecraft") +
    "\nDiscord: " + form.get("discord") +
    "\nEmail: " + form.get("email") +
    "\n\n" + form.get("message")
  );
  location.href = "mailto:support@flanticmc.space?subject=" + subject + "&body=" + body;
});
