const readline = require('readline');
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, EmbedBuilder, ActivityType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// ─────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────
const API_TOKEN = 'gl_c2be7e7ba0486e1e03e543526eddb3b83a77066d1d549794';
const BASE_URL  = 'https://live.glseries.net';

// ─────────────────────────────────────────
//  VERSION & CHANGELOG
// ─────────────────────────────────────────
const BOT_VERSION = '3.1.0';

const CHANGELOG = [
  { version: '3.1.0', changes: ['Added auto-update system via launcher.js', 'Added /update-check — shows current vs remote version from GitHub', 'Added /update-apply — downloads latest bot.js, backs up old one, restarts via launcher', 'launcher.js handles crash recovery, clean restarts, and update signals (exit code 42)'] },
  { version: '3.0.0', changes: ['Added full Admin system — admin IDs saved to mystic_config.json', 'Added /say, /restart, /admin-add, /admin-remove, /admin-list', 'Added /broadcast, /dm-user, /server-list, /clear-history, /status-set', 'Startup now prompts for admin IDs, supports multiple comma-separated IDs'] },
  { version: '2.9.0', changes: ['Added /message-check — paste a Discord message link, extracts all URLs and shows only unblocked filters for each', 'Supports up to 200 URLs per message, skips extras with a notice', 'Each URL gets its own embed with unblocked-only filter list and summary bar'] },
  { version: '2.8.0', changes: ['Added /categorize — checks all filters and shows ONLY unblocked ones', 'Safety confirmation prompt with Yes/No buttons before running categorize', 'Categorize results include progress bar, summary, and Save button'] },
  { version: '2.7.0', changes: ['Added /check-history — view last 10 checks this session', 'Added /saved-history — view permanently saved results', 'Added 💾 Save Result button to all check commands', 'Saved history persists to history.json across restarts'] },
  { version: '2.6.0', changes: ['Added /linkschannelsetup — auto-checks every link posted in a channel', 'Added /linkschannel-remove — stops watching a channel', 'Links saved to link_channels.txt so they persist across restarts'] },
  { version: '2.5.0', changes: ['Fancy invite DM with persuasive message and two buttons (server + user install)', 'Fixed invite URL to use correct CLIENT_ID'] },
  { version: '2.4.0', changes: ['Added /tos — Terms of Service command', 'Added /privacy — Privacy Policy command'] },
  { version: '2.3.0', changes: ['FIXED: buildAllFiltersEmbed now correctly uses indexResults', 'FIXED: filterLine no longer double-normalizes already-indexed results'] },
  { version: '2.2.0', changes: ['URL sanitizer strips colons/protocols before API call', 'Console debug logging for API responses'] },
  { version: '2.1.0', changes: ['FIXED: API returns array not object — results now correctly mapped by filter key', 'blocked/unblocked now shows correctly for all filters'] },
  { version: '2.0.1', changes: ['Added /debug command to inspect raw API response'] },
  { version: '2.0.0', changes: ['Fixed Unknown status bug — normalizes all API response formats', 'Robust blocked/allowed detection for any field name or value type'] },
  { version: '1.9.0', changes: ['Every result now uses correct filter name order', 'Version numbers shown in console on startup'] },
  { version: '1.8.0', changes: ['Results format: emoji FilterName ▸ Category 🟢/🔴', 'Removed ┃ dividers from result lines'] },
  { version: '1.7.0', changes: ['Fancy embed redesign with Unicode bold text', 'Color-coded embeds by blocked percentage', 'Progress bar + full summary (allowed/blocked/unknown)'] },
  { version: '1.6.0', changes: ['Custom filter emojis uploaded to Discord app storage', 'No duplicate emoji uploads — shared files used once', 'DM system: invite message on first command use (saved to dm_sent.txt)'] },
  { version: '1.5.0', changes: ['Watchlist: /watch, /unwatch, /watchlist, /lightspeed-watch', '/most-unblocked leaderboard', 'Status change alerts via DM every 5 minutes'] },
  { version: '1.4.0', changes: ['Fixed clientReady deprecation warning', 'Replaced fetch() with https module (no experimental warning)', 'Token/client ID saved to mystic_config.json'] },
  { version: '1.3.0', changes: ['Removed hyphens from command names', 'All commands user-installable (integration_types)'] },
  { version: '1.2.0', changes: ['Added /check-all, /bulk, /vs, /multi, /filters, /bot-stats', 'Individual /check-<filter> for all 46 filters'] },
  { version: '1.1.0', changes: ['DND status + Made By Mini_Worthy4 activity', 'Console prompt for token and client ID on startup'] },
  { version: '1.0.0', changes: ['Initial release — Mystic Bot link checker', 'Powered by live.glseries.net API'] },
];

// ─────────────────────────────────────────
//  EMOJI UPLOAD & CACHE
// ─────────────────────────────────────────
// Maps filter key -> custom emoji string e.g. "<:lightspeed:123456>"
// Falls back to a default emoji if not uploaded yet
const uploadedEmojis = {};

// Which filters have image files in ./emojis/
const EMOJI_FILES = {
  fortiguard:    'fortiguard.png',
  lightspeed:    'lightspeed.png',
  paloalto:      'paloalto.png',
  blocksiweb:    'blocksi.png',
  blocksiai:     'blocksi.png',
  blocksiguardian:'blocksi.png',
  linewize:      'linewize.png',
  cisco:         'cisco.png',
  securly:       'securly.png',
  goguardian:    'goguardian.png',
  goguardianv2:  'goguardian.png',
  goguardianai:  'goguardian.png',
  lanschool:     'lanschool.png',
  lanschoolair:  'lanschool.png',
  contentkeeper: 'contentkeeper.png',
  senso:         'senso.png',
  deledao:       'deledao.png',
  iboss:         'iboss.png',
  barracuda:     'barracuda.png',
  dnsfilter:     'dnsfilter.png',
  gaggle:        'gaggle.png',
  smoothwall:    'smoothwall.png',
  nextdns:       'nextdns.png',
  hapara:        'hapara.png',
  sophos:        'sophos.png',
  zscaler:       'zscaler.png',
};

// Default unicode emojis for filters without a custom image
const DEFAULT_EMOJI = {
  qustodio:           '🪼',
  watchguard:         '👁️',
  cloudflarefamily:   '🏡',
  quad9:              '🔷',
  trellix:            '🛸',
  controld:           '🔌',
  dragonflyai:        '🦋',
  norton:             '🔐',
  ciracs:             '🍁',
  safesurfer:         '🏄',
  safedns:            '🗼',
  ruckus:             '🐕',
  webroot:            '🌱',
  netsweeper:         '💫',
  forcepoint:         '🏹',
  cleanbrowsing:      '🌿',
  adguard:            '🧭',
  googlesafebrowsing: '🧨',
  opendns:            '🧬',
};

function getFilterEmoji(key) {
  if (uploadedEmojis[key]) return uploadedEmojis[key];
  if (DEFAULT_EMOJI[key])  return DEFAULT_EMOJI[key];
  return '🔍'; // fallback
}

async function uploadEmojis(client) {
  const fs   = require('fs');
  const path = require('path');
  const app  = client.application;
  await app.fetch();

  // Fetch ALL currently uploaded app emojis
  const existing = await app.emojis.fetch();

  // Build a map of filename -> emoji (deduplicate by image file, not by filter key)
  // So blocksi.png shared by blocksiweb/blocksiai/blocksiguardian only uploads ONCE
  const fileToEmoji = {};  // filename -> { name, id }

  // First pass: find which file-based names already exist
  existing.forEach(e => {
    // Our naming convention: mystic_file_<basename>
    if (e.name.startsWith('mystic_file_')) {
      const base = e.name.replace('mystic_file_', '');
      fileToEmoji[base] = e;
    }
  });

  // Delete any OLD per-filter duplicates (mystic_fortiguard, mystic_cisco etc) to clean up
  const toDelete = [];
  existing.forEach(e => {
    if (e.name.startsWith('mystic_') && !e.name.startsWith('mystic_file_')) {
      toDelete.push(e);
    }
  });
  for (const e of toDelete) {
    try {
      await app.emojis.delete(e.id);
      console.log(`🗑️  Removed old duplicate emoji: ${e.name}`);
    } catch (_) {}
  }

  // Second pass: upload each unique file once
  for (const [filterKey, filename] of Object.entries(EMOJI_FILES)) {
    const base     = filename.replace('.png', '');
    const emojiName = `mystic_file_${base}`;

    if (fileToEmoji[base]) {
      // Already uploaded — cache for this filter key
      const e = fileToEmoji[base];
      uploadedEmojis[filterKey] = `<:${e.name}:${e.id}>`;
      continue;
    }

    // Upload new unique file
    const filePath = path.join(__dirname, 'emojis', filename);
    if (!fs.existsSync(filePath)) continue;
    try {
      const imageData = fs.readFileSync(filePath);
      const base64    = `data:image/png;base64,${imageData.toString('base64')}`;
      const created   = await app.emojis.create({ name: emojiName, attachment: base64 });
      fileToEmoji[base] = created;
      uploadedEmojis[filterKey] = `<:${created.name}:${created.id}>`;
      console.log(`✅ Uploaded emoji: ${emojiName}`);
    } catch (err) {
      console.warn(`⚠️  Could not upload emoji ${emojiName}: ${err.message}`);
    }
  }

  // Make sure shared files (blocksi, goguardian, lanschool) apply to all their filter keys
  for (const [filterKey, filename] of Object.entries(EMOJI_FILES)) {
    if (!uploadedEmojis[filterKey]) {
      const base = filename.replace('.png', '');
      if (fileToEmoji[base]) {
        const e = fileToEmoji[base];
        uploadedEmojis[filterKey] = `<:${e.name}:${e.id}>`;
      }
    }
  }

  console.log(`🎨 Emojis ready: ${Object.keys(uploadedEmojis).length} custom, rest use defaults`);
}

// ─────────────────────────────────────────
//  ALL FILTERS
// ─────────────────────────────────────────
const FILTERS = {
  fortiguard:         { name: '🛡️ FortiGuard' },
  lightspeed:         { name: '🚦 Lightspeed' },
  paloalto:           { name: '🪵 Palo Alto' },
  blocksiweb:         { name: '🧱 Blocksi Web' },
  blocksiai:          { name: '🤖 Blocksi AI' },
  blocksiguardian:    { name: '⚔️ Blocksi Guardian' },
  linewize:           { name: '🍋‍🟩 Linewize' },
  cisco:              { name: '☂️ Cisco Umbrella' },
  securly:            { name: '⚛️ Securly' },
  goguardian:         { name: '🔒 GoGuardian' },
  goguardianv2:       { name: '💡 GoGuardian V2' },
  goguardianai:       { name: '⚙️ GoGuardian AI' },
  lanschool:          { name: '🏫 LanSchool' },
  lanschoolair:       { name: '🧊 LanSchool Air' },
  contentkeeper:      { name: '🧹 ContentKeeper' },
  aristotle:          { name: '🥏 AristotleK12' },
  senso:              { name: '🌳 Senso Cloud' },
  deledao:            { name: '😈 Deledao' },
  iboss:              { name: '💼 iBoss' },
  barracuda:          { name: '🦞 Barracuda' },
  dnsfilter:          { name: '📡 DNSFilter' },
  qustodio:           { name: '🪼 Qustodio' },
  sophos:             { name: '🐳 Sophos' },
  zscaler:            { name: '☁️ Zscaler' },
  gaggle:             { name: '🦆 Gaggle' },
  smoothwall:         { name: '💤 Smoothwall' },
  safedns:            { name: '🗼 SafeDNS' },
  ruckus:             { name: '🐕 Ruckus' },
  webroot:            { name: '🌱 Webroot' },
  nextdns:            { name: '🛰️ NextDNS' },
  netsweeper:         { name: '💫 Netsweeper' },
  hapara:             { name: '🧩 Hapara' },
  forcepoint:         { name: '🏹 ForcePoint' },
  cleanbrowsing:      { name: '🌿 CleanBrowsing' },
  adguard:            { name: '🧭 AdGuard' },
  googlesafebrowsing: { name: '🧨 Google Safe Browsing' },
  opendns:            { name: '🧬 OpenDNS' },
  watchguard:         { name: '👁️ WatchGuard' },
  cloudflarefamily:   { name: '🏡 Cloudflare Family' },
  quad9:              { name: '🔷 Quad9' },
  trellix:            { name: '🛸 Trellix' },
  controld:           { name: '🔌 Control D' },
  dragonflyai:        { name: '🦋 Dragonfly AI' },
  norton:             { name: '🔐 Norton' },
  ciracs:             { name: '🍁 CIRA CS' },
  safesurfer:         { name: '🏄 SafeSurfer' },
};

const FILTER_KEYS = Object.keys(FILTERS);

// ─────────────────────────────────────────
//  RESULT NORMALIZER
// ─────────────────────────────────────────
// API returns results as an ARRAY: [{filter:"fortiguard", blocked:true, category:"Games", error:false}]
// This converts the array into a keyed map: { fortiguard: {blocked:true, category:"Games"}, ... }
function indexResults(resultsArray) {
  const map = {};
  if (!Array.isArray(resultsArray)) {
    console.log('[indexResults] NOT an array:', typeof resultsArray, JSON.stringify(resultsArray)?.slice(0,100));
    return map;
  }
  for (const item of resultsArray) {
    if (item && item.filter) {
      map[item.filter] = {
        blocked:  item.error ? null : (item.blocked === true ? true : item.blocked === false ? false : null),
        category: item.error ? 'Error' : (item.category || 'Unknown'),
      };
    }
  }
  console.log(`[indexResults] indexed ${Object.keys(map).length} filters, sample fortiguard:`, JSON.stringify(map['fortiguard']));
  return map;
}

function normalizeResult(raw) {
  if (!raw || typeof raw !== 'object') return { blocked: null, category: 'Unknown' };
  return {
    blocked:  raw.blocked ?? null,
    category: raw.category || 'Unknown',
  };
}


// ─────────────────────────────────────────
//  WATCHLIST & STATS STORAGE
// ─────────────────────────────────────────
// watchlist: { userId: [ { url, filter, channelId, lastStatus } ] }
// urlStats:  { url: { checks: N, unblocked: N } }
const watchlist = {};
const urlStats  = {};

function addWatch(userId, url, filter, channelId) {
  if (!watchlist[userId]) watchlist[userId] = [];
  // Prevent duplicates
  const exists = watchlist[userId].find(w => w.url === url && w.filter === filter);
  if (exists) return false;
  watchlist[userId].push({ url, filter, channelId, lastStatus: null });
  return true;
}

function removeWatch(userId, url, filter) {
  if (!watchlist[userId]) return false;
  const before = watchlist[userId].length;
  watchlist[userId] = watchlist[userId].filter(w => !(w.url === url && w.filter === filter));
  return watchlist[userId].length < before;
}

function recordStat(url, blocked) {
  if (!urlStats[url]) urlStats[url] = { checks: 0, unblocked: 0 };
  urlStats[url].checks++;
  if (!blocked) urlStats[url].unblocked++;
}

// Run watchlist checks every 5 minutes
async function runWatchlistChecks(client) {
  for (const [userId, watches] of Object.entries(watchlist)) {
    for (const watch of watches) {
      try {
        const data    = await apiCheck(watch.url, watch.filter);
        const watchIndexed = indexResults(data.results);
        const result  = watchIndexed[watch.filter] || {};
        const norm2   = normalizeResult(result);
        const blocked = norm2.blocked;
        const status  = blocked === true ? 'blocked' : blocked === false ? 'unblocked' : 'unknown';

        if (watch.lastStatus !== null && watch.lastStatus !== status) {
          // Status changed — DM the user
          const dot    = blocked === true ? '🔴' : blocked === false ? '🟢' : '⚪';
          const info   = FILTERS[watch.filter] || { name: watch.filter };
          const embed  = new EmbedBuilder()
            .setTitle('🔔 Watchlist Alert — Status Changed!')
            .setColor(blocked === true ? 0xED4245 : 0x57F287)
            .addFields(
              { name: '🔗 URL',    value: `\`${watch.url}\``, inline: true },
              { name: '🔍 Filter', value: info.name,          inline: true },
              { name: 'Status',   value: `${dot} **${status.toUpperCase()}**`, inline: true },
            )
            .setDescription(`Was **${watch.lastStatus}**, now **${status}**`)
            .setTimestamp()
            .setFooter({ text: 'Made By Mini_Worthy4' });

          try {
            const user = await client.users.fetch(userId);
            await user.send({ embeds: [embed] });
          } catch (_) {
            // DMs disabled — try the original channel
            if (watch.channelId) {
              const ch = client.channels.cache.get(watch.channelId);
              if (ch) await ch.send({ content: `<@${userId}>`, embeds: [embed] }).catch(() => {});
            }
          }
        }

        watch.lastStatus = status;
      } catch (_) {}
    }
  }
}
// ─────────────────────────────────────────
//  API HELPERS
// ─────────────────────────────────────────
const https = require('https');

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

// Strip protocols, colons, spaces, @ symbols from URLs before sending to API
function sanitizeUrl(raw) {
  let u = String(raw).trim();
  u = u.replace(/^[:\s]+/, '');           // strip leading colons or spaces
  u = u.replace(/^https?:\/\//i, '');     // strip http:// or https://
  u = u.replace(/^www\./i, '');           // strip www.
  u = u.replace(/[^\w.\-\/]/g, '');       // strip any remaining bad chars
  u = u.split('/')[0];                    // domain only, no path
  return u.toLowerCase();
}

async function apiCheck(url, filter = null) {
  const clean  = sanitizeUrl(url);
  const params = new URLSearchParams({ token: API_TOKEN, url: clean });
  if (filter) params.set('filter', filter);
  console.log(`[API] check: ${clean}${filter ? ' filter=' + filter : ''}`);
  const result = await httpsGet(`${BASE_URL}/api/v1/check?${params}`);
  console.log(`[API] response keys: ${Object.keys(result).join(', ')}, results type: ${Array.isArray(result.results) ? 'array[' + result.results.length + ']' : typeof result.results}`);
  if (Array.isArray(result.results) && result.results.length > 0) {
    console.log(`[API] first result sample:`, JSON.stringify(result.results[0]));
  }
  return result;
}

async function apiBulk(urls, filter = null) {
  const clean  = urls.map(sanitizeUrl).join(',');
  const params = new URLSearchParams({ token: API_TOKEN, url: clean });
  if (filter) params.set('filter', filter);
  return httpsGet(`${BASE_URL}/api/v1/bulk?${params}`);
}

async function apiVs(url, filter1, filter2) {
  const params = new URLSearchParams({ token: API_TOKEN, url, filters: `${filter1},${filter2}` });
  return httpsGet(`${BASE_URL}/api/v1/vs?${params}`);
}

async function apiMulti(url, filters) {
  const params = new URLSearchParams({ token: API_TOKEN, url, filters: filters.join(',') });
  return httpsGet(`${BASE_URL}/api/v1/multi?${params}`);
}

async function apiStats() {
  return httpsGet(`${BASE_URL}/api/stats`);
}

// ─────────────────────────────────────────
//  UI HELPERS
// ─────────────────────────────────────────
// Unicode bold/italic text converters (works in Discord without markdown)
function toBold(str) {
  const map = {
    'A':'𝗔','B':'𝗕','C':'𝗖','D':'𝗗','E':'𝗘','F':'𝗙','G':'𝗚','H':'𝗛','I':'𝗜','J':'𝗝',
    'K':'𝗞','L':'𝗟','M':'𝗠','N':'𝗡','O':'𝗢','P':'𝗣','Q':'𝗤','R':'𝗥','S':'𝗦','T':'𝗧',
    'U':'𝗨','V':'𝗩','W':'𝗪','X':'𝗫','Y':'𝗬','Z':'𝗭',
    'a':'𝗮','b':'𝗯','c':'𝗰','d':'𝗱','e':'𝗲','f':'𝗳','g':'𝗴','h':'𝗵','i':'𝗶','j':'𝗷',
    'k':'𝗸','l':'𝗹','m':'𝗺','n':'𝗻','o':'𝗼','p':'𝗽','q':'𝗾','r':'𝗿','s':'𝘀','t':'𝘁',
    'u':'𝘂','v':'𝘃','w':'𝘄','x':'𝘅','y':'𝘆','z':'𝘇',
    '0':'𝟬','1':'𝟭','2':'𝟮','3':'𝟯','4':'𝟰','5':'𝟱','6':'𝟲','7':'𝟳','8':'𝟴','9':'𝟵',
  };
  return str.split('').map(c => map[c] || c).join('');
}

function progressBar(allowed, total, len = 20) {
  const pct   = total === 0 ? 0 : Math.round((allowed / total) * 100);
  const fill  = Math.round((pct / 100) * len);
  const empty = len - fill;
  // Gradient blocks: full=green, partial=yellow, empty=dark
  const bar   = '█'.repeat(fill) + '░'.repeat(empty);
  return `\`${bar}\` **${pct}%**`;
}

function fancyStatusBadge(blocked) {
  if (blocked === true)  return '╔🔴╗ **BLOCKED**';
  if (blocked === false) return '╔🟢╗ **ALLOWED**';
  return '╔⚪╗ **UNKNOWN**';
}

function filterLine(key, result) {
  const info     = FILTERS[key] || { name: key };
  // result is already {blocked: bool|null, category: string} — use directly
  const category = result?.category || 'Unknown';
  const dot      = result?.blocked === true ? '🔴' : result?.blocked === false ? '🟢' : '⚪';
  const nameStr  = info.name;
  const match    = nameStr.match(/^(?:[^\w\s]|\s)*(\S.+)$/);
  const label    = match ? match[1].trim() : nameStr;
  const emoji    = getFilterEmoji(key);
  return `${emoji} **${label}** ▸ ${category} ${dot}`;
}

function chunkBySep(text, sep = '\n', maxLen = 1000) {
  const parts  = text.split(sep);
  const chunks = [];
  let   cur    = '';
  for (const part of parts) {
    const add = cur ? sep + part : part;
    if ((cur + add).length > maxLen) { chunks.push(cur); cur = part; }
    else cur += add;
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function embedColor(allowedCount, total) {
  const pct = total === 0 ? 0 : (allowedCount / total) * 100;
  if (pct >= 80) return 0x00FF88;   // vivid green
  if (pct >= 60) return 0x57F287;   // green
  if (pct >= 40) return 0xFEE75C;   // yellow
  if (pct >= 20) return 0xFF7043;   // orange
  return 0xFF2244;                   // vivid red
}

function summaryBar(allowed, blocked, total) {
  const pct = total === 0 ? 0 : Math.round((allowed / total) * 100);
  return [
    `${progressBar(allowed, total)} unblocked`,
    `> 🟢 **${allowed}** allowed  ╎  🔴 **${blocked}** blocked  ╎  ⚪ **${total - allowed - blocked}** unknown`,
    `> ⚠️ *Your school's setup may differ from these results.*`,
  ].join('\n');
}

// ─────────────────────────────────────────
//  BUILD EMBEDS
// ─────────────────────────────────────────
function buildAllFiltersEmbed(url, data) {
  const embed = new EmbedBuilder()
    .setTimestamp()
    .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

  if (data.error) {
    return embed
      .setTitle('❌  Error')
      .setColor(0xFF2244)
      .setDescription(`> \`${data.error}\``);
  }

  const indexed  = indexResults(data.results);
  const entries  = FILTER_KEYS.map(k => [k, indexed[k] || { blocked: null, category: 'Unknown' }]);
  const allowed  = entries.filter(([,v]) => v.blocked === false).length;
  const blocked  = entries.filter(([,v]) => v.blocked === true).length;
  const total    = entries.length;
  const color    = embedColor(allowed, total);

  embed
    .setColor(color)
    .setTitle(`🔮 ${toBold('Filter Check Results')}  •  v${BOT_VERSION}`)
    .setDescription(
      `### 🌐  Checking: \`${url}\``
    );

  const joined = entries.map(([k,v]) => filterLine(k, v)).join('\n');
  const chunks = chunkBySep(joined);
  for (let i = 0; i < chunks.length; i++) {
    embed.addFields({
      name: i === 0 ? '━━━━━━━━━━  📋 Results  ━━━━━━━━━━' : '​',
      value: chunks[i],
      inline: false,
    });
  }

  embed.addFields({
    name: '━━━━━━━━━━  📊 Summary  ━━━━━━━━━━',
    value: summaryBar(allowed, blocked, total),
    inline: false,
  });

  return embed;
}

function buildSingleFilterEmbed(url, data, filterKey) {
  const embed = new EmbedBuilder()
    .setTimestamp()
    .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

  if (data.error) {
    return embed.setTitle('❌ Error').setColor(0xFF2244).setDescription(`> \`${data.error}\``);
  }

  const sfIdx    = indexResults(data.results);
  const r        = normalizeResult(sfIdx[filterKey]);
  const blocked  = r.blocked;
  const category = r.category;
  const info     = FILTERS[filterKey] || { name: filterKey };
  const nameStr  = info.name;
  const match    = nameStr.match(/^(?:[^\w\s]|\s)*(\S.+)$/);
  const label    = match ? match[1].trim() : nameStr;
  const emoji    = getFilterEmoji(filterKey);
  const color    = blocked === true ? 0xFF2244 : blocked === false ? 0x00FF88 : 0x99AAB5;

  embed
    .setColor(color)
    .setTitle(`🔮 ${toBold('Single Filter Check')}  •  v${BOT_VERSION}`)
    .setDescription(
      `### 🌐  Checking: \`${url}\`\n` +
      `### ${emoji}  Filter: **${label}**`
    )
    .addFields(
      { name: '📂 Category',  value: `> ${category}`,                      inline: true  },
      { name: '🔍 Status',    value: `> ${fancyStatusBadge(blocked)}`,      inline: true  },
    )
    .addFields({
      name: '​',
      value: `> ⚠️ *Your school's setup may differ from these results.*`,
      inline: false,
    });

  return embed;
}

function buildBulkEmbed(urls, data) {
  const embed = new EmbedBuilder()
    .setColor(0x7B2FBE)
    .setTimestamp()
    .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` })
    .setTitle(`🔮 ${toBold('Bulk Check')}  —  ${urls.length} URL${urls.length > 1 ? 's' : ''}  •  v${BOT_VERSION}`);

  if (data.error) {
    return embed.setColor(0xFF2244).setDescription(`❌ > \`${data.error}\``);
  }

  const results = data.results || {};
  for (const url of urls) {
    const urlArr     = Array.isArray(results[url]) ? results[url] : [];
    const urlIndexed = indexResults(urlArr);
    const entries    = FILTER_KEYS.map(k => [k, urlIndexed[k] || { blocked: null, category: 'Unknown' }]).filter(([,v]) => v.blocked !== null || v.category !== 'Unknown');
    const allowed    = entries.filter(([,v]) => v.blocked === false).length;
    const blocked    = entries.filter(([,v]) => v.blocked === true).length;
    const total      = entries.length;

    if (total === 0) {
      embed.addFields({ name: `🌐 ${url}`, value: '> No results returned.', inline: false });
      continue;
    }

    embed.setColor(embedColor(allowed, total));
    const joined = entries.map(([k,v]) => filterLine(k, v)).join('\n');
    const chunks = chunkBySep(joined, '\n', 900);

    embed.addFields({ name: `━━━━  🌐 \`${url}\`  ━━━━`, value: chunks[0], inline: false });
    for (let i = 1; i < chunks.length; i++) {
      embed.addFields({ name: '​', value: chunks[i], inline: false });
    }
    embed.addFields({
      name: '📊 Summary',
      value: summaryBar(allowed, blocked, total),
      inline: false,
    });
  }

  return embed;
}

function buildVsEmbed(url, data, f1, f2) {
  const embed = new EmbedBuilder()
    .setColor(0xA855F7)
    .setTimestamp()
    .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

  if (data.error) {
    return embed.setColor(0xFF2244).setDescription(`❌ > \`${data.error}\``);
  }

  const vsIndexed = indexResults(data.results);
  const r1   = normalizeResult(vsIndexed[f1]);
  const r2   = normalizeResult(vsIndexed[f2]);
  const i1   = FILTERS[f1] || { name: f1 };
  const i2   = FILTERS[f2] || { name: f2 };
  const m1   = i1.name.match(/^(?:[^\w\s]|\s)*(\S.+)$/);
  const m2   = i2.name.match(/^(?:[^\w\s]|\s)*(\S.+)$/);
  const l1   = m1 ? m1[1].trim() : i1.name;
  const l2   = m2 ? m2[1].trim() : i2.name;
  const e1   = getFilterEmoji(f1);
  const e2   = getFilterEmoji(f2);
  const dot1 = r1.blocked === true ? '🔴' : r1.blocked === false ? '🟢' : '⚪';
  const dot2 = r2.blocked === true ? '🔴' : r2.blocked === false ? '🟢' : '⚪';

  embed
    .setTitle(`🔮 ${toBold('Filter Versus')}  •  v${BOT_VERSION}`)
    .setDescription(`### 🌐  Checking: \`${url}\``)
    .addFields(
      {
        name: `${e1}  ${l1}`,
        value: `> ${dot1} **${r1.blocked === true ? 'BLOCKED' : r1.blocked === false ? 'ALLOWED' : 'UNKNOWN'}**\n> 📂 ${r1.category}`,
        inline: true,
      },
      { name: '⚔️', value: '> **VS**', inline: true },
      {
        name: `${e2}  ${l2}`,
        value: `> ${dot2} **${r2.blocked === true ? 'BLOCKED' : r2.blocked === false ? 'ALLOWED' : 'UNKNOWN'}**\n> 📂 ${r2.category}`,
        inline: true,
      },
    )
    .addFields({ name: '​', value: `> ⚠️ *Your school's setup may differ from these results.*`, inline: false });

  return embed;
}

function buildMultiEmbed(url, data, filters) {
  const embed = new EmbedBuilder()
    .setTimestamp()
    .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

  if (data.error) {
    return embed.setTitle('❌ Error').setColor(0xFF2244).setDescription(`> \`${data.error}\``);
  }

  const r       = data.results || {};
  const entries = filters.map(f => [f, normalizeResult(r[f])]);
  const allowed = entries.filter(([,v]) => v.blocked === false).length;
  const blocked = entries.filter(([,v]) => v.blocked === true).length;
  const total   = entries.length;

  embed
    .setTitle(`🔮 ${toBold('Multi Filter Check')}  •  v${BOT_VERSION}`)
    .setColor(embedColor(allowed, total))
    .setDescription(`### 🌐  Checking: \`${url}\``);

  const joined = entries.map(([k,v]) => filterLine(k, v)).join('\n');
  const chunks = chunkBySep(joined);
  for (let i = 0; i < chunks.length; i++) {
    embed.addFields({
      name: i === 0 ? '━━━━━━━━━━  📋 Results  ━━━━━━━━━━' : '​',
      value: chunks[i],
      inline: false,
    });
  }

  embed.addFields({
    name: '━━━━━━━━━━  📊 Summary  ━━━━━━━━━━',
    value: summaryBar(allowed, blocked, total),
    inline: false,
  });

  return embed;
}

// ─────────────────────────────────────────
//  BUILD SLASH COMMANDS
// ─────────────────────────────────────────
function buildCommands() {
  const commands = [];

  // /check all <url>
  commands.push(
    new SlashCommandBuilder()
      .setName('check-all')
      .setDescription('Check a URL against ALL available filters')
      .addStringOption(o => o.setName('url').setDescription('URL to check').setRequired(true))
  );

  // /check filter <url> <filter>
  commands.push(
    new SlashCommandBuilder()
      .setName('check-filter')
      .setDescription('Check a URL against a single filter')
      .addStringOption(o => o.setName('url').setDescription('URL to check').setRequired(true))
      .addStringOption(o => o.setName('filter').setDescription('Filter key e.g. fortiguard, cisco, norton').setRequired(true))
  );

  // /bulk check <url1> [url2] [url3]
  commands.push(
    new SlashCommandBuilder()
      .setName('bulk-check')
      .setDescription('Check up to 3 URLs against all filters')
      .addStringOption(o => o.setName('url1').setDescription('First URL').setRequired(true))
      .addStringOption(o => o.setName('url2').setDescription('Second URL').setRequired(false))
      .addStringOption(o => o.setName('url3').setDescription('Third URL').setRequired(false))
  );

  // /bulk filter <url1> <filter> [url2] [url3]
  commands.push(
    new SlashCommandBuilder()
      .setName('bulk-filter')
      .setDescription('Check up to 3 URLs against one specific filter')
      .addStringOption(o => o.setName('url1').setDescription('First URL').setRequired(true))
      .addStringOption(o => o.setName('filter').setDescription('Filter key e.g. fortiguard, cisco, norton').setRequired(true))
      .addStringOption(o => o.setName('url2').setDescription('Second URL').setRequired(false))
      .addStringOption(o => o.setName('url3').setDescription('Third URL').setRequired(false))
  );

  // /check vs <url> <filter1> <filter2>
  commands.push(
    new SlashCommandBuilder()
      .setName('check-vs')
      .setDescription('Compare exactly 2 filters head-to-head on a URL')
      .addStringOption(o => o.setName('url').setDescription('URL to check').setRequired(true))
      .addStringOption(o => o.setName('filter1').setDescription('First filter key e.g. fortiguard').setRequired(true))
      .addStringOption(o => o.setName('filter2').setDescription('Second filter key e.g. cisco').setRequired(true))
  );

  // /check multi <url> <filters>
  commands.push(
    new SlashCommandBuilder()
      .setName('check-multi')
      .setDescription('Check a URL against a comma-separated list of filters')
      .addStringOption(o => o.setName('url').setDescription('URL to check').setRequired(true))
      .addStringOption(o => o.setName('filters').setDescription('e.g. fortiguard,cisco,norton').setRequired(true))
  );

  // /list filters
  commands.push(
    new SlashCommandBuilder()
      .setName('list-filters')
      .setDescription('List all available filter keys')
  );

  // /bot stats
  commands.push(
    new SlashCommandBuilder()
      .setName('bot-stats')
      .setDescription('Show platform statistics')
  );

  // /watch <url> <filter> — add to watchlist
  commands.push(
    new SlashCommandBuilder()
      .setName('watch')
      .setDescription('Watch a URL with a specific filter and get DM alerts if status changes')
      .addStringOption(o => o.setName('url').setDescription('URL to watch').setRequired(true))
      .addStringOption(o => o.setName('filter').setDescription('Filter key to watch e.g. fortiguard, cisco').setRequired(true))
  );

  // /unwatch <url> <filter>
  commands.push(
    new SlashCommandBuilder()
      .setName('unwatch')
      .setDescription('Remove a URL from your watchlist')
      .addStringOption(o => o.setName('url').setDescription('URL to unwatch').setRequired(true))
      .addStringOption(o => o.setName('filter').setDescription('Filter key').setRequired(true))
  );

  // /watchlist — show your watched URLs
  commands.push(
    new SlashCommandBuilder()
      .setName('watchlist')
      .setDescription('Show all URLs you are currently watching')
  );

  // /lightspeed-watch <url> — shortcut for watching lightspeed
  commands.push(
    new SlashCommandBuilder()
      .setName('lightspeed-watch')
      .setDescription('Watch a URL specifically on Lightspeed and get DM alerts if status changes')
      .addStringOption(o => o.setName('url').setDescription('URL to watch on Lightspeed').setRequired(true))
  );

  // /most-unblocked — top URLs by unblocked rate
  commands.push(
    new SlashCommandBuilder()
      .setName('most-unblocked')
      .setDescription('Show the URLs with the highest unblocked rate across all checks')
  );

  // /debug — dumps raw API response so we can see the exact structure
  commands.push(
    new SlashCommandBuilder()
      .setName('debug')
      .setDescription('Show raw API response for a URL (for debugging)')
      .addStringOption(o => o.setName('url').setDescription('URL to check').setRequired(true))
  );

  // /linkschannelsetup
  commands.push(
    new SlashCommandBuilder()
      .setName('linkschannelsetup')
      .setDescription('Set this channel to auto-check every link that gets posted')
  );

  // /linkschannel-remove
  commands.push(
    new SlashCommandBuilder()
      .setName('linkschannel-remove')
      .setDescription('Stop auto-checking links in this channel')
  );

  // /check-history
  commands.push(
    new SlashCommandBuilder()
      .setName('check-history')
      .setDescription('View your last 10 link checks from this session')
  );

  // /saved-history
  commands.push(
    new SlashCommandBuilder()
      .setName('saved-history')
      .setDescription('View checks you have saved with the 💾 Save button')
  );

  // /tos
  commands.push(
    new SlashCommandBuilder()
      .setName('tos')
      .setDescription('View Mystic Bot Terms of Service')
  );

  // /privacy
  commands.push(
    new SlashCommandBuilder()
      .setName('privacy')
      .setDescription('View Mystic Bot Privacy Policy')
  );

  // /categorize
  commands.push(
    new SlashCommandBuilder()
      .setName('categorize')
      .setDescription('Check all filters for a URL and show ONLY the ones that allow it (unblocked)')
      .addStringOption(o => o.setName('url').setDescription('URL to categorize').setRequired(true))
  );

  // /message-check
  commands.push(
    new SlashCommandBuilder()
      .setName('message-check')
      .setDescription('Paste a Discord message link — checks every URL in that message and shows only unblocked filters')
      .addStringOption(o => o.setName('message_link').setDescription('Discord message link (Right-click message → Copy Message Link)').setRequired(true))
  );

  // ── ADMIN COMMANDS ──────────────────────────────────────────────────────────

  // /say — make the bot send a message in any channel
  commands.push(
    new SlashCommandBuilder()
      .setName('say')
      .setDescription('[Admin] Make the bot say something in a channel')
      .addStringOption(o => o.setName('message').setDescription('Message to send').setRequired(true))
      .addChannelOption(o => o.setName('channel').setDescription('Channel to send in (defaults to current)').setRequired(false))
  );

  // /restart — gracefully restart the bot process
  commands.push(
    new SlashCommandBuilder()
      .setName('restart')
      .setDescription('[Admin] Restart the bot process')
  );

  // /admin-add — add a user as admin
  commands.push(
    new SlashCommandBuilder()
      .setName('admin-add')
      .setDescription('[Admin] Add a user to the admin list')
      .addUserOption(o => o.setName('user').setDescription('User to add as admin').setRequired(true))
  );

  // /admin-remove — remove a user from admin list
  commands.push(
    new SlashCommandBuilder()
      .setName('admin-remove')
      .setDescription('[Admin] Remove a user from the admin list')
      .addUserOption(o => o.setName('user').setDescription('User to remove from admin').setRequired(true))
  );

  // /admin-list — list all admins
  commands.push(
    new SlashCommandBuilder()
      .setName('admin-list')
      .setDescription('[Admin] List all current bot admins')
  );

  // /broadcast — send a message to all servers the bot is in
  commands.push(
    new SlashCommandBuilder()
      .setName('broadcast')
      .setDescription('[Admin] Broadcast a message to the first text channel in every server')
      .addStringOption(o => o.setName('message').setDescription('Message to broadcast').setRequired(true))
  );

  // /dm-user — DM any user by ID
  commands.push(
    new SlashCommandBuilder()
      .setName('dm-user')
      .setDescription('[Admin] Send a direct message to a specific user')
      .addUserOption(o => o.setName('user').setDescription('User to DM').setRequired(true))
      .addStringOption(o => o.setName('message').setDescription('Message to send').setRequired(true))
  );

  // /server-list — list all servers the bot is in
  commands.push(
    new SlashCommandBuilder()
      .setName('server-list')
      .setDescription('[Admin] List all servers the bot is currently in')
  );

  // /clear-history — wipe a user's saved history
  commands.push(
    new SlashCommandBuilder()
      .setName('clear-history')
      .setDescription('[Admin] Clear the saved check history for a specific user')
      .addUserOption(o => o.setName('user').setDescription('User whose history to clear').setRequired(true))
  );

  // /status-set — change the bot's activity/status
  commands.push(
    new SlashCommandBuilder()
      .setName('status-set')
      .setDescription('[Admin] Change the bot\'s Discord status/activity')
      .addStringOption(o =>
        o.setName('text').setDescription('Status text').setRequired(true)
      )
      .addStringOption(o =>
        o.setName('type').setDescription('Activity type').setRequired(false)
          .addChoices(
            { name: 'Playing',   value: 'Playing'   },
            { name: 'Watching',  value: 'Watching'  },
            { name: 'Listening', value: 'Listening' },
            { name: 'Competing', value: 'Competing' },
          )
      )
  );

  // /update-check — check if a new version is available
  commands.push(
    new SlashCommandBuilder()
      .setName('update-check')
      .setDescription('[Admin] Check if a newer version of the bot is available on GitHub')
  );

  // /update-apply — download and apply the latest version then restart
  commands.push(
    new SlashCommandBuilder()
      .setName('update-apply')
      .setDescription('[Admin] Download and apply the latest bot version, then restart')
  );

  // Individual /check <filtername> commands e.g. /check fortiguard
  for (const [key, val] of Object.entries(FILTERS)) {
    const name = `check-${key}`.slice(0, 32);
    const desc = `Check a URL with ${val.name.replace(/[^\x20-\x7E]/g, '').trim()}`.slice(0, 100);
    commands.push(
      new SlashCommandBuilder()
        .setName(name)
        .setDescription(desc)
        .addStringOption(o => o.setName('url').setDescription('URL to check').setRequired(true))
    );
  }

  return commands.map(c => {
    const json = c.toJSON();
    json.integration_types = [0, 1];
    json.contexts          = [0, 1, 2];
    return json;
  });
}

// ─────────────────────────────────────────
//  REGISTER COMMANDS
// ─────────────────────────────────────────
async function registerCommands(TOKEN, CLIENT_ID) {
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  const cmds = buildCommands();
  console.log(`📡 Registering ${cmds.length} slash commands...`);
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body: cmds });
  console.log('✅ Commands registered.');
}

// ─────────────────────────────────────────
//  CLIENT
// ─────────────────────────────────────────
// ─────────────────────────────────────────
//  LINK WATCH CHANNELS (saved to link_channels.txt)
// ─────────────────────────────────────────
const LINK_CHANNELS_FILE = './link_channels.txt';

function loadLinkChannels() {
  const fs = require('fs');
  if (!fs.existsSync(LINK_CHANNELS_FILE)) return new Set();
  return new Set(
    fs.readFileSync(LINK_CHANNELS_FILE, 'utf8')
      .split('\n').map(l => l.trim()).filter(Boolean)
  );
}

function saveLinkChannel(channelId) {
  const fs = require('fs');
  const channels = loadLinkChannels();
  channels.add(channelId);
  fs.writeFileSync(LINK_CHANNELS_FILE, [...channels].join('\n'));
}

function removeLinkChannel(channelId) {
  const fs = require('fs');
  const channels = loadLinkChannels();
  channels.delete(channelId);
  fs.writeFileSync(LINK_CHANNELS_FILE, [...channels].join('\n'));
}

// In-memory set for fast lookup during runtime
let watchedChannels = new Set();

// URL regex — matches http/https links and bare domains
const URL_REGEX = /(?:https?:\/\/)?(?:www\.)?([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}(?:\/[^\s]*)*/gi;

function extractUrls(text) {
  const matches = text.match(URL_REGEX) || [];
  return [...new Set(matches.map(u => sanitizeUrl(u)))].filter(u => u.includes('.'));
}

// ─────────────────────────────────────────
//  AUTO-UPDATE HELPERS
//  Called by /update-check and /update-apply
//  Works standalone (no launcher required) and
//  also signals launcher.js via exit code 42
// ─────────────────────────────────────────
const UPDATE_SIGNAL = 42;

function extractRemoteVersion(src) {
  const m = src.match(/const\s+BOT_VERSION\s*=\s*['"]([^'"]+)['"]/);
  return m ? m[1] : null;
}

function semverGt(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return true;
    if ((pa[i] || 0) < (pb[i] || 0)) return false;
  }
  return false;
}

async function fetchRemoteBot(updateUrl) {
  return new Promise((resolve, reject) => {
    const req = https.get(updateUrl, { headers: { 'User-Agent': 'MysticBot-Updater' } }, res => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return fetchRemoteBot(res.headers.location).then(resolve).catch(reject);
      }
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('Timed out')); });
  });
}

// ─────────────────────────────────────────
//  CHECK HISTORY (in-memory per user, saved on button click)
// ─────────────────────────────────────────
// history: { userId: [ {url, type, timestamp, embed_data} ] }  max 10 per user
const HISTORY_FILE = './history.json';
const checkHistory = {};  // in-memory recent checks (unsaved)
const savedHistory = {};  // explicitly saved by user

function loadSavedHistory() {
  const fs = require('fs');
  if (!fs.existsSync(HISTORY_FILE)) return;
  try {
    const data = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    Object.assign(savedHistory, data);
  } catch (_) {}
}

function persistSavedHistory() {
  const fs = require('fs');
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(savedHistory, null, 2));
}

function addToHistory(userId, entry) {
  if (!checkHistory[userId]) checkHistory[userId] = [];
  checkHistory[userId].unshift(entry);
  if (checkHistory[userId].length > 10) checkHistory[userId].pop();
}

function saveEntry(userId, entryId) {
  if (!checkHistory[userId]) return false;
  const entry = checkHistory[userId].find(e => e.id === entryId);
  if (!entry) return false;
  if (!savedHistory[userId]) savedHistory[userId] = [];
  // Prevent duplicate saves
  if (savedHistory[userId].find(e => e.id === entryId)) return false;
  savedHistory[userId].unshift(entry);
  if (savedHistory[userId].length > 50) savedHistory[userId].pop();
  persistSavedHistory();
  return true;
}

// Generate a short unique ID for each check
function makeCheckId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

// Build the Save button row attached to check results
function makeSaveRow(checkId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`save_${checkId}`)
      .setLabel('💾 Save Result')
      .setStyle(ButtonStyle.Secondary),
  );
}

// ─────────────────────────────────────────
//  DM TRACKING (saved to dm_sent.txt)
// ─────────────────────────────────────────
const DM_FILE = './dm_sent.txt';

function hasDmBeenSent(userId) {
  const fs = require('fs');
  if (!fs.existsSync(DM_FILE)) return false;
  const lines = fs.readFileSync(DM_FILE, 'utf8').split('\n').map(l => l.trim());
  return lines.includes(userId);
}

function markDmSent(userId) {
  const fs = require('fs');
  fs.appendFileSync(DM_FILE, userId + '\n');
}

async function sendInviteDm(client, userId) {
  if (hasDmBeenSent(userId)) return;
  try {
    const user = await client.users.fetch(userId);

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('🔮 Hey, thanks for using Mystic Bot!')
      .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
      .setDescription(
        '### We\'re brand new — and we need your help to grow! 🌱\n\n' +
        'You just used one of Discord\'s most powerful **link filter checkers**. ' +
        'Mystic Bot checks your URLs against **46 real school & enterprise filters** ' +
        'instantly — and we\'re just getting started.\n\n' +
        '> 💡 **Did you know?** Most people don\'t find out a link is blocked until they\'re already at school. ' +
        'Mystic Bot lets you check **before** you get there.\n\n' +
        '### 🚀 Help us reach more people\n' +
        'We\'re a **small, new bot** built with passion. Every server we join helps us improve, ' +
        'add more filters, and keep the service free. If Mystic Bot helped you today, ' +
        'please consider adding it to your server — it takes **one click** and means the world to us.\n\n' +
        '### What you get by adding Mystic Bot:\n' +
        '> 🛡️ Check **46 filters** instantly\n' +
        '> 👁️ **Watchlist alerts** when a site gets blocked or unblocked\n' +
        '> 📊 **Bulk checking** up to 3 URLs at once\n' +
        '> ⚡ **Lightning fast** results with custom emojis\n' +
        '> 🆓 Completely **free**, forever\n\n' +
        '*— Made with ❤️ by Mini_Worthy4*'
      )
      .setImage('https://cdn.discordapp.com/embed/avatars/0.png')
      .setTimestamp()
      .setFooter({ text: '🔮 Mystic Bot  •  Made By Mini_Worthy4  •  Thank you for your support!' });

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setLabel('✨ Add Mystic Bot to Your Server')
          .setStyle(ButtonStyle.Link)
          .setURL(`https://discord.com/oauth2/authorize?client_id=${BOT_CLIENT_ID}&integration_type=0&scope=bot+applications.commands&permissions=277025392640`),
        new ButtonBuilder()
          .setLabel('👤 Add as User App')
          .setStyle(ButtonStyle.Link)
          .setURL(`https://discord.com/oauth2/authorize?client_id=${BOT_CLIENT_ID}&integration_type=1&scope=applications.commands`),
      );

    await user.send({ embeds: [embed], components: [row] });
    markDmSent(userId);
  } catch (_) {
    // DMs disabled or other error — still mark so we don\'t keep trying
    markDmSent(userId);
  }
}

let BOT_CLIENT_ID = '';

function startBot(TOKEN, CLIENT_ID) {
  BOT_CLIENT_ID = CLIENT_ID;
  const client = new Client({ intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ] });

  client.once('clientReady', async () => {
    console.log(`\n🔮 Mystic Bot v${BOT_VERSION} is online as ${client.user.tag}`);
    console.log(`🆔 Client ID : ${client.user.id}`);
    console.log(`🌐 Servers   : ${client.guilds.cache.size}`);
    console.log(`📦 Version   : v${BOT_VERSION}`);
    console.log('─────────────────────────────────────');

    // Upload custom emojis to Discord app storage
    console.log('🎨 Uploading custom filter emojis...');
    await uploadEmojis(client).catch(err => console.warn('⚠️  Emoji upload failed:', err.message));

    // Do Not Disturb status + "Made By Mini_Worthy4" activity
    client.user.setPresence({
      status: 'dnd',
      activities: [{
        name: 'Made By Mini_Worthy4',
        type: ActivityType.Custom,
      }],
    });
  });

  client.on('interactionCreate', async interaction => {
    // ── Button handler (Save Result) ──
    if (interaction.isButton()) {
      if (interaction.customId.startsWith('save_')) {
        const checkId = interaction.customId.replace('save_', '');
        const saved   = saveEntry(interaction.user.id, checkId);
        if (saved) {
          await interaction.reply({ content: '💾 **Result saved!** View it anytime with `/saved-history`', ephemeral: true });
        } else {
          await interaction.reply({ content: '⚠️ Already saved or result expired.', ephemeral: true });
        }
      }

      // ── /categorize safety confirmation ──
      if (interaction.customId.startsWith('categorize_confirm_')) {
        const url = interaction.customId.replace('categorize_confirm_', '');
        await interaction.deferReply({ ephemeral: false });

        try {
          const data    = await apiCheck(url);
          const indexed = indexResults(data.results);
          const entries = FILTER_KEYS.map(k => [k, indexed[k] || { blocked: null, category: 'Unknown' }]);
          const unblocked = entries.filter(([, v]) => v.blocked === false);
          const blocked   = entries.filter(([, v]) => v.blocked === true).length;
          const unknown   = entries.filter(([, v]) => v.blocked === null).length;
          const total     = entries.length;

          const catId = makeCheckId();
          addToHistory(interaction.user.id, { id: catId, url, type: 'Categorize', timestamp: Date.now() });

          const embed = new EmbedBuilder()
            .setColor(unblocked.length === 0 ? 0xFF2244 : embedColor(unblocked.length, total))
            .setTitle(`🔮 ${toBold('Categorize Results')}  •  v${BOT_VERSION}`)
            .setDescription(
              `### 🌐  URL: \`${url}\`\n` +
              `> Showing **only unblocked** filters below — filters that allow this URL.\n` +
              `> ⚠️ *Your school's actual setup may differ from these results.*`
            )
            .setTimestamp()
            .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

          if (unblocked.length === 0) {
            embed.addFields({
              name: '━━━━━━━━━━  🟢 Unblocked Filters  ━━━━━━━━━━',
              value: '> 🔴 **No filters allow this URL.** It is blocked everywhere.',
              inline: false,
            });
          } else {
            const lines  = unblocked.map(([k, v]) => filterLine(k, v)).join('\n');
            const chunks = chunkBySep(lines);
            for (let i = 0; i < chunks.length; i++) {
              embed.addFields({
                name: i === 0 ? `━━━━━━━━━━  🟢 Unblocked Filters (${unblocked.length})  ━━━━━━━━━━` : '\u200B',
                value: chunks[i],
                inline: false,
              });
            }
          }

          embed.addFields({
            name: '━━━━━━━━━━  📊 Summary  ━━━━━━━━━━',
            value: [
              progressBar(unblocked.length, total) + ' unblocked',
              `> 🟢 **${unblocked.length}** unblocked  ╎  🔴 **${blocked}** blocked  ╎  ⚪ **${unknown}** unknown`,
            ].join('\n'),
            inline: false,
          });

          return interaction.editReply({ embeds: [embed], components: [makeSaveRow(catId)] });
        } catch (err) {
          console.error('[categorize_confirm] Error:', err.message);
          return interaction.editReply({ content: `❌ Something went wrong: \`${err.message}\`` });
        }
      }

      if (interaction.customId.startsWith('categorize_cancel_')) {
        await interaction.update({
          content: '❌ **Categorize cancelled.**',
          embeds: [],
          components: [],
        });
        return;
      }

      return;
    }

    if (!interaction.isChatInputCommand()) return;
    const { commandName } = interaction;
    await interaction.deferReply();

    // DM user to invite bot on their first ever command use
    sendInviteDm(client, interaction.user.id).catch(() => {});

    try {
      if (commandName === 'check-all') {
        const url     = interaction.options.getString('url');
        const data    = await apiCheck(url);
        // Record stat: count as unblocked if more allowed than blocked
        if (data.results) {
          const statIndexed = indexResults(data.results);
          const statEntries = Object.values(statIndexed);
          const blocked  = statEntries.filter(v => v.blocked === true).length;
          const allowed  = statEntries.filter(v => v.blocked === false).length;
          recordStat(url, blocked > allowed);
        }
        const caEmbed = buildAllFiltersEmbed(url, data);
        const caId    = makeCheckId();
        addToHistory(interaction.user.id, { id: caId, url, type: 'All Filters', timestamp: Date.now() });
        return interaction.editReply({ embeds: [caEmbed], components: [makeSaveRow(caId)] });
      }

      if (commandName === 'check-filter') {
        const url    = interaction.options.getString('url');
        const filter = interaction.options.getString('filter');
        const data   = await apiCheck(url, filter);
        const cfEmbed = buildSingleFilterEmbed(url, data, filter);
        const cfId    = makeCheckId();
        addToHistory(interaction.user.id, { id: cfId, url, type: `Filter: ${filter}`, timestamp: Date.now() });
        return interaction.editReply({ embeds: [cfEmbed], components: [makeSaveRow(cfId)] });
      }

      if (commandName === 'bulk-check') {
        const urls = [
          interaction.options.getString('url1'),
          interaction.options.getString('url2'),
          interaction.options.getString('url3'),
        ].filter(Boolean);
        const data  = await apiBulk(urls);
        const bcId  = makeCheckId();
        addToHistory(interaction.user.id, { id: bcId, url: urls.join(', '), type: 'Bulk Check', timestamp: Date.now() });
        return interaction.editReply({ embeds: [buildBulkEmbed(urls, data)], components: [makeSaveRow(bcId)] });
      }

      if (commandName === 'bulk-filter') {
        const urls = [
          interaction.options.getString('url1'),
          interaction.options.getString('url2'),
          interaction.options.getString('url3'),
        ].filter(Boolean);
        const filter = interaction.options.getString('filter');
        const data   = await apiBulk(urls, filter);
        const bfId   = makeCheckId();
        addToHistory(interaction.user.id, { id: bfId, url: urls.join(', '), type: `Bulk: ${filter}`, timestamp: Date.now() });
        return interaction.editReply({ embeds: [buildBulkEmbed(urls, data)], components: [makeSaveRow(bfId)] });
      }

      if (commandName === 'check-vs') {
        const url  = interaction.options.getString('url');
        const f1   = interaction.options.getString('filter1');
        const f2   = interaction.options.getString('filter2');
        const data = await apiVs(url, f1, f2);
        const vsId  = makeCheckId();
        addToHistory(interaction.user.id, { id: vsId, url, type: `VS: ${f1} vs ${f2}`, timestamp: Date.now() });
        return interaction.editReply({ embeds: [buildVsEmbed(url, data, f1, f2)], components: [makeSaveRow(vsId)] });
      }

      if (commandName === 'check-multi') {
        const url     = interaction.options.getString('url');
        const filters = interaction.options.getString('filters').split(',').map(s => s.trim()).filter(Boolean);
        const data    = await apiMulti(url, filters);
        const cmId  = makeCheckId();
        addToHistory(interaction.user.id, { id: cmId, url, type: 'Multi Filter', timestamp: Date.now() });
        return interaction.editReply({ embeds: [buildMultiEmbed(url, data, filters)], components: [makeSaveRow(cmId)] });
      }

      if (commandName === 'list-filters') {
        const embed = new EmbedBuilder()
          .setTitle('🔮 Available Filters')
          .setColor(0x5865F2)
          .setDescription(FILTER_KEYS.map(k => `\`${k}\` — ${FILTERS[k].name}`).join('\n'))
          .setTimestamp()
          .setFooter({ text: 'Made By Mini_Worthy4' });
        return interaction.editReply({ embeds: [embed] });
      }

      if (commandName === 'bot-stats') {
        const data  = await apiStats().catch(() => ({ error: 'Failed to fetch stats' }));
        const embed = new EmbedBuilder()
          .setTitle('🔮 Platform Stats')
          .setColor(0x5865F2)
          .setTimestamp()
          .setFooter({ text: 'Made By Mini_Worthy4' });
        if (data.error) {
          embed.setDescription(`❌ ${data.error}`);
        } else {
          embed.addFields({ name: '📊 Total Checks', value: `**${(data.total_checks || data.checks || 0).toLocaleString()}**` });
        }
        return interaction.editReply({ embeds: [embed] });
      }

      // /check <filtername>  e.g. /check fortiguard
      if (commandName.startsWith('check-')) {
        const filterKey = commandName.slice('check-'.length);
        const url       = interaction.options.getString('url');
        if (FILTERS[filterKey]) {
          const data  = await apiCheck(url, filterKey);
          const indId = makeCheckId();
          addToHistory(interaction.user.id, { id: indId, url, type: `Filter: ${filterKey}`, timestamp: Date.now() });
          return interaction.editReply({ embeds: [buildSingleFilterEmbed(url, data, filterKey)], components: [makeSaveRow(indId)] });
        }
      }

      // /watch
      if (commandName === 'watch') {
        const url    = interaction.options.getString('url');
        const filter = interaction.options.getString('filter');
        if (!FILTERS[filter]) {
          return interaction.editReply(`❌ Unknown filter \`${filter}\`. Use \`/list-filters\` to see valid keys.`);
        }
        const channelId = interaction.channelId;
        const added = addWatch(interaction.user.id, url, filter, channelId);
        const info  = FILTERS[filter];
        const embed = new EmbedBuilder()
          .setColor(added ? 0x57F287 : 0xFEE75C)
          .setTitle(added ? '👁️ Watching!' : '⚠️ Already Watching')
          .setDescription(added
            ? `Now watching \`${url}\` on **${info.name}**\nYou'll get a DM if the block status changes.`
            : `You're already watching \`${url}\` on **${info.name}**.`)
          .setTimestamp()
          .setFooter({ text: 'Made By Mini_Worthy4' });
        return interaction.editReply({ embeds: [embed] });
      }

      // /lightspeed-watch
      if (commandName === 'lightspeed-watch') {
        const url     = interaction.options.getString('url');
        const filter  = 'lightspeed';
        const channelId = interaction.channelId;
        const added   = addWatch(interaction.user.id, url, filter, channelId);
        const embed   = new EmbedBuilder()
          .setColor(added ? 0x57F287 : 0xFEE75C)
          .setTitle(added ? '🚦 Lightspeed Watch Active!' : '⚠️ Already Watching')
          .setDescription(added
            ? `Now watching \`${url}\` on **🚦 Lightspeed**\nYou'll get a DM if the block status changes.`
            : `You're already watching \`${url}\` on Lightspeed.`)
          .setTimestamp()
          .setFooter({ text: 'Made By Mini_Worthy4' });
        return interaction.editReply({ embeds: [embed] });
      }

      // /unwatch
      if (commandName === 'unwatch') {
        const url    = interaction.options.getString('url');
        const filter = interaction.options.getString('filter');
        const removed = removeWatch(interaction.user.id, url, filter);
        const embed   = new EmbedBuilder()
          .setColor(removed ? 0xED4245 : 0x99AAB5)
          .setTitle(removed ? '🗑️ Removed from Watchlist' : '❓ Not Found')
          .setDescription(removed
            ? `Stopped watching \`${url}\` on **${(FILTERS[filter] || { name: filter }).name}**.`
            : `Couldn't find \`${url}\` with filter \`${filter}\` in your watchlist.`)
          .setTimestamp()
          .setFooter({ text: 'Made By Mini_Worthy4' });
        return interaction.editReply({ embeds: [embed] });
      }

      // /watchlist
      if (commandName === 'watchlist') {
        const watches = watchlist[interaction.user.id] || [];
        const embed   = new EmbedBuilder()
          .setTitle('👁️ Your Watchlist')
          .setColor(0x5865F2)
          .setTimestamp()
          .setFooter({ text: 'Made By Mini_Worthy4' });
        if (watches.length === 0) {
          embed.setDescription('You have no URLs being watched.\nUse `/watch` or `/lightspeed-watch` to add one.');
        } else {
          embed.setDescription(
            watches.map((w, i) => {
              const info   = FILTERS[w.filter] || { name: w.filter };
              const status = w.lastStatus ? (w.lastStatus === 'blocked' ? '🔴' : w.lastStatus === 'unblocked' ? '🟢' : '⚪') : '⏳';
              return `**${i + 1}.** \`${w.url}\` — ${info.name} ${status}`;
            }).join('\n')
          );
        }
        return interaction.editReply({ embeds: [embed] });
      }

      // /most-unblocked
      if (commandName === 'most-unblocked') {
        const entries = Object.entries(urlStats);
        const embed   = new EmbedBuilder()
          .setTitle('🏆 Most Unblocked URLs')
          .setColor(0x57F287)
          .setTimestamp()
          .setFooter({ text: 'Made By Mini_Worthy4' });
        if (entries.length === 0) {
          embed.setDescription('No check data yet — run some \`/check-all\` commands first!');
        } else {
          const sorted = entries
            .filter(([, s]) => s.checks >= 1)
            .sort((a, b) => (b[1].unblocked / b[1].checks) - (a[1].unblocked / a[1].checks))
            .slice(0, 10);
          embed.setDescription(
            sorted.map(([ url, s ], idx) => {
              const pct = Math.round((s.unblocked / s.checks) * 100);
              const bar = '█'.repeat(Math.round(pct / 10)) + '░'.repeat(10 - Math.round(pct / 10));
              return `**${idx + 1}.** \`${url}\`\n\`${bar}\` ${pct}% unblocked (${s.unblocked}/${s.checks} checks)`;
            }).join('\n\n')
          );
        }
        return interaction.editReply({ embeds: [embed] });
      }

      // /debug — show raw API response
      if (commandName === 'debug') {
        const url  = interaction.options.getString('url');
        const data = await apiCheck(url);
        // Show first 2 filter results raw so we can see structure
        const raw  = JSON.stringify(data, null, 2);
        const trimmed = raw.length > 1800 ? raw.slice(0, 1800) + '\n...(truncated)' : raw;
        return interaction.editReply({ content: `\`\`\`json\n${trimmed}\n\`\`\`` });
      }

      // /linkschannelsetup
      if (commandName === 'linkschannelsetup') {
        const channelId = interaction.channelId;
        watchedChannels.add(channelId);
        saveLinkChannel(channelId);
        const embed = new EmbedBuilder()
          .setColor(0x57F287)
          .setTitle('✅ Link Watch Channel Active!')
          .setDescription(
            `This channel is now being watched by Mystic Bot.\n\n` +
            `**How it works:**\n` +
            `> 🔗 Whenever anyone posts a link here, Mystic Bot will automatically check it against all 46 filters and reply with the results.\n\n` +
            `> 🔕 To stop watching this channel, use \`/linkschannel-remove\``
          )
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });
        return interaction.editReply({ embeds: [embed] });
      }

      // /linkschannel-remove
      if (commandName === 'linkschannel-remove') {
        const channelId = interaction.channelId;
        if (!watchedChannels.has(channelId)) {
          return interaction.editReply('⚠️ This channel is not currently being watched.');
        }
        watchedChannels.delete(channelId);
        removeLinkChannel(channelId);
        const embed = new EmbedBuilder()
          .setColor(0xED4245)
          .setTitle('🔕 Link Watch Removed')
          .setDescription('This channel will no longer auto-check links.')
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });
        return interaction.editReply({ embeds: [embed] });
      }

      // /check-history
      if (commandName === 'check-history') {
        const history = checkHistory[interaction.user.id] || [];
        const embed   = new EmbedBuilder()
          .setTitle('🕐 Your Recent Checks')
          .setColor(0x5865F2)
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

        if (history.length === 0) {
          embed.setDescription('You haven\'t checked any links yet this session.\nUse `/check-all` to get started!');
        } else {
          embed.setDescription(
            history.map((e, i) => {
              const time = `<t:${Math.floor(e.timestamp / 1000)}:R>`;
              return `**${i + 1}.** \`${e.url}\` — ${e.type} — ${time}`;
            }).join('\n')
          );
          embed.addFields({ name: '\u200B', value: '> 💡 Use the **💾 Save Result** button on any check to save it permanently.', inline: false });
        }
        return interaction.editReply({ embeds: [embed] });
      }

      // /saved-history
      if (commandName === 'saved-history') {
        const saved = savedHistory[interaction.user.id] || [];
        const embed = new EmbedBuilder()
          .setTitle('💾 Your Saved Checks')
          .setColor(0x57F287)
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

        if (saved.length === 0) {
          embed.setDescription('You haven\'t saved any results yet.\nClick the **💾 Save Result** button after any check!');
        } else {
          embed.setDescription(
            saved.map((e, i) => {
              const time = `<t:${Math.floor(e.timestamp / 1000)}:R>`;
              return `**${i + 1}.** \`${e.url}\` — ${e.type} — saved ${time}`;
            }).join('\n')
          );
          embed.addFields({ name: '\u200B', value: `> 📊 ${saved.length}/50 slots used`, inline: false });
        }
        return interaction.editReply({ embeds: [embed] });
      }

      // /message-check — fetch a Discord message by link, extract all URLs, show unblocked filters for each
      if (commandName === 'message-check') {
        const msgLink = interaction.options.getString('message_link').trim();

        // Parse Discord message link: https://discord.com/channels/GUILD/CHANNEL/MESSAGE
        const linkMatch = msgLink.match(/discord\.com\/channels\/(\d+|@me)\/(\d+)\/(\d+)/);
        if (!linkMatch) {
          return interaction.editReply({ content: '❌ Invalid Discord message link. Right-click a message → **Copy Message Link** and paste it here.' });
        }

        const [, , channelId, messageId] = linkMatch;

        // Fetch the message
        let targetMessage;
        try {
          const ch = await client.channels.fetch(channelId).catch(() => null);
          if (!ch || !ch.isTextBased()) {
            return interaction.editReply({ content: '❌ Could not access that channel. Make sure the bot is in the server and has permission to read that channel.' });
          }
          targetMessage = await ch.messages.fetch(messageId).catch(() => null);
          if (!targetMessage) {
            return interaction.editReply({ content: '❌ Could not find that message. It may have been deleted or the bot lacks read permissions.' });
          }
        } catch (err) {
          return interaction.editReply({ content: `❌ Failed to fetch message: \`${err.message}\`` });
        }

        // Extract URLs from the message content + embeds
        let rawText = targetMessage.content || '';
        for (const embed of targetMessage.embeds) {
          if (embed.url)         rawText += ' ' + embed.url;
          if (embed.description) rawText += ' ' + embed.description;
        }

        const urls = extractUrls(rawText);

        if (urls.length === 0) {
          return interaction.editReply({ content: '❌ No URLs found in that message.' });
        }

        // Cap at 200 URLs
        const toCheck = urls.slice(0, 200);
        const skipped = urls.length - toCheck.length;

        const embeds = [];

        for (const url of toCheck) {
          let data;
          try {
            data = await apiCheck(url);
          } catch (err) {
            const errEmbed = new EmbedBuilder()
              .setColor(0xFF2244)
              .setTitle(`❌ Failed: \`${url}\``)
              .setDescription(`> \`${err.message}\``)
              .setTimestamp()
              .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });
            embeds.push(errEmbed);
            continue;
          }

          const indexed  = indexResults(data.results);
          const entries  = FILTER_KEYS.map(k => [k, indexed[k] || { blocked: null, category: 'Unknown' }]);
          const unblocked = entries.filter(([, v]) => v.blocked === false);
          const blocked   = entries.filter(([, v]) => v.blocked === true).length;
          const unknown   = entries.filter(([, v]) => v.blocked === null).length;
          const total     = entries.length;

          const embed = new EmbedBuilder()
            .setColor(unblocked.length === 0 ? 0xFF2244 : embedColor(unblocked.length, total))
            .setTitle(`🔮 ${toBold('Message Check')}  •  v${BOT_VERSION}`)
            .setDescription(
              `### 🌐 URL: \`${url}\`\n` +
              `> Showing **only unblocked** filters — filters that allow this URL.\n` +
              `> ⚠️ *Your school's actual setup may differ from these results.*`
            )
            .setTimestamp()
            .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

          if (unblocked.length === 0) {
            embed.addFields({
              name: '━━━━━━━━━━  🟢 Unblocked Filters  ━━━━━━━━━━',
              value: '> 🔴 **No filters allow this URL.** It is blocked everywhere.',
              inline: false,
            });
          } else {
            const lines  = unblocked.map(([k, v]) => filterLine(k, v)).join('\n');
            const chunks = chunkBySep(lines);
            for (let i = 0; i < chunks.length; i++) {
              embed.addFields({
                name: i === 0 ? `━━━━━━━━━━  🟢 Unblocked Filters (${unblocked.length})  ━━━━━━━━━━` : '\u200B',
                value: chunks[i],
                inline: false,
              });
            }
          }

          embed.addFields({
            name: '━━━━━━━━━━  📊 Summary  ━━━━━━━━━━',
            value: [
              progressBar(unblocked.length, total) + ' unblocked',
              `> 🟢 **${unblocked.length}** unblocked  ╎  🔴 **${blocked}** blocked  ╎  ⚪ **${unknown}** unknown`,
            ].join('\n'),
            inline: false,
          });

          embeds.push(embed);

          // Log to history
          const mcId = makeCheckId();
          addToHistory(interaction.user.id, { id: mcId, url, type: 'Message Check', timestamp: Date.now() });
        }

        // Discord allows max 10 embeds per message — send first batch inline, rest as follow-ups
        const firstBatch  = embeds.slice(0, 10);
        const remainder   = embeds.slice(10);

        let footer = '';
        if (skipped > 0) footer += `\n> ⚠️ ${skipped} more URL(s) were found but skipped (max 200 per call).`;

        await interaction.editReply({
          content: `📨 **Message Check** — found **${urls.length}** URL(s), checking **${toCheck.length}**:${footer}`,
          embeds: firstBatch,
        });

        for (let i = 0; i < remainder.length; i += 10) {
          await interaction.followUp({ embeds: remainder.slice(i, i + 10) });
        }

        return;
      }

      // /categorize — show only unblocked filters, with safety confirmation first
      if (commandName === 'categorize') {
        const url = interaction.options.getString('url');
        const clean = sanitizeUrl(url);

        const confirmEmbed = new EmbedBuilder()
          .setColor(0xFEE75C)
          .setTitle('⚠️ Do You Want To Do This?')
          .setDescription(
            `### Categorizing: \`${clean}\`\n\n` +
            `> ⏳ If your domain is parked it may take a while to categorize it.`
          )
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

        const confirmRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`categorize_confirm_${clean}`)
            .setLabel('Yes')
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`categorize_cancel_${clean}`)
            .setLabel('No')
            .setStyle(ButtonStyle.Danger),
        );

        return interaction.editReply({ embeds: [confirmEmbed], components: [confirmRow] });
      }

      // /tos
      if (commandName === 'tos') {
        const embed = new EmbedBuilder()
          .setTitle('📜 Mystic Bot — Terms of Service')
          .setColor(0x5865F2)
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` })
          .setDescription(
            '### 1. Acceptance\n' +
            '> By using Mystic Bot you agree to these Terms of Service. If you do not agree, please stop using the bot.\n\n' +
            '### 2. Purpose\n' +
            '> Mystic Bot is a **URL filtering checker** that queries third-party web filter databases. It is provided for **informational purposes only**.\n\n' +
            '### 3. Accuracy Disclaimer\n' +
            '> Results are pulled from external filter APIs and **may not reflect your school, workplace, or network\'s actual configuration**. Mystic Bot makes no guarantees about accuracy.\n\n' +
            '### 4. Acceptable Use\n' +
            '> You agree **not** to:\n' +
            '> • Use the bot to bypass security systems\n' +
            '> • Spam commands or abuse the API\n' +
            '> • Use results to violate your school or workplace\'s acceptable use policy\n' +
            '> • Attempt to reverse-engineer or exploit the bot\n\n' +
            '### 5. No Warranty\n' +
            '> Mystic Bot is provided **"as is"** without any warranty. The developer is not responsible for any consequences of using the bot.\n\n' +
            '### 6. Changes\n' +
            '> These terms may be updated at any time. Continued use of the bot constitutes acceptance of updated terms.\n\n' +
            '### 7. Contact\n' +
            '> For questions, contact **Mini_Worthy4** on Discord.'
          );
        return interaction.editReply({ embeds: [embed] });
      }

      // /privacy
      if (commandName === 'privacy') {
        const embed = new EmbedBuilder()
          .setTitle('🔒 Mystic Bot — Privacy Policy')
          .setColor(0x57F287)
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` })
          .setDescription(
            '### 1. What We Collect\n' +
            '> Mystic Bot collects and stores the following **minimal data**:\n' +
            '> • **User IDs** — stored in `dm_sent.txt` to prevent repeat invite DMs\n' +
            '> • **URLs you check** — temporarily tracked in memory for `/most-unblocked` stats (reset on restart)\n' +
            '> • **Watched URLs** — stored in memory for watchlist alerts (reset on restart)\n\n' +
            '### 2. What We Do NOT Collect\n' +
            '> • Mystic Bot does **not** log your messages\n' +
            '> • Mystic Bot does **not** store your username or personal information\n' +
            '> • Mystic Bot does **not** sell or share any data\n' +
            '> • Mystic Bot does **not** store URLs in a persistent database\n\n' +
            '### 3. Third-Party Services\n' +
            '> URL checks are sent to **live.glseries.net** for processing. By using this bot you also agree to their data handling. Mystic Bot has no control over how that service processes requests.\n\n' +
            '### 4. Data Storage\n' +
            '> The only file written to disk is `dm_sent.txt` which contains a list of **Discord User IDs** of users who have been sent an invite DM. This is used solely to prevent spam.\n\n' +
            '### 5. Data Deletion\n' +
            '> To remove your User ID from `dm_sent.txt`, contact **Mini_Worthy4** on Discord and your entry will be removed promptly.\n\n' +
            '### 6. Children\'s Privacy\n' +
            '> Mystic Bot does not knowingly collect data from users under 13. If you believe a minor\'s data has been collected, contact Mini_Worthy4 immediately.\n\n' +
            '### 7. Contact\n' +
            '> For privacy concerns, contact **Mini_Worthy4** on Discord.'
          );
        return interaction.editReply({ embeds: [embed] });
      }

      // ── ADMIN COMMANDS ────────────────────────────────────────────────────────

      const ADMIN_COMMANDS = ['say','restart','admin-add','admin-remove','admin-list','broadcast','dm-user','server-list','clear-history','status-set','update-check','update-apply'];

      if (ADMIN_COMMANDS.includes(commandName)) {
        if (!isAdmin(interaction.user.id)) {
          return interaction.editReply({ content: '🔒 **Access Denied.** You are not a Mystic Bot admin.', ephemeral: true });
        }

        // /say
        if (commandName === 'say') {
          const text    = interaction.options.getString('message');
          const channel = interaction.options.getChannel('channel') || interaction.channel;
          try {
            await channel.send(text);
            return interaction.editReply({ content: `✅ Message sent in <#${channel.id}>`, ephemeral: true });
          } catch (err) {
            return interaction.editReply({ content: `❌ Could not send: \`${err.message}\``, ephemeral: true });
          }
        }

        // /restart
        if (commandName === 'restart') {
          await interaction.editReply({ content: '🔄 **Restarting Mystic Bot...** BRB!', ephemeral: true });
          console.log(`[Admin] /restart triggered by ${interaction.user.tag} (${interaction.user.id})`);
          setTimeout(() => process.exit(0), 1500);
          return;
        }

        // /admin-add
        if (commandName === 'admin-add') {
          const target = interaction.options.getUser('user');
          const added  = addAdmin(target.id);
          if (added) {
            return interaction.editReply({ content: `✅ **${target.tag}** (\`${target.id}\`) added as admin and saved to config.`, ephemeral: true });
          } else {
            return interaction.editReply({ content: `⚠️ **${target.tag}** is already an admin.`, ephemeral: true });
          }
        }

        // /admin-remove
        if (commandName === 'admin-remove') {
          const target  = interaction.options.getUser('user');
          const removed = removeAdmin(target.id);
          if (removed) {
            return interaction.editReply({ content: `✅ **${target.tag}** (\`${target.id}\`) removed from admin list.`, ephemeral: true });
          } else {
            return interaction.editReply({ content: `⚠️ **${target.tag}** was not in the admin list.`, ephemeral: true });
          }
        }

        // /admin-list
        if (commandName === 'admin-list') {
          if (ADMIN_IDS.length === 0) {
            return interaction.editReply({ content: '⚠️ No admins are currently configured.', ephemeral: true });
          }
          const lines = ADMIN_IDS.map((id, i) => `> **${i + 1}.** <@${id}> (\`${id}\`)`).join('\n');
          const embed = new EmbedBuilder()
            .setColor(0xFEE75C)
            .setTitle('👑 Mystic Bot — Admin List')
            .setDescription(lines)
            .setTimestamp()
            .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });
          return interaction.editReply({ embeds: [embed], ephemeral: true });
        }

        // /broadcast
        if (commandName === 'broadcast') {
          const text = interaction.options.getString('message');
          let sent = 0, failed = 0;
          for (const guild of client.guilds.cache.values()) {
            try {
              const ch = guild.channels.cache
                .filter(c => c.isTextBased() && c.permissionsFor(guild.members.me)?.has('SendMessages'))
                .sort((a, b) => a.position - b.position)
                .first();
              if (ch) { await ch.send(`📢 **[Mystic Bot Broadcast]**\n${text}`); sent++; }
              else failed++;
            } catch { failed++; }
          }
          return interaction.editReply({ content: `📢 Broadcast sent to **${sent}** server(s). Failed: **${failed}**.`, ephemeral: true });
        }

        // /dm-user
        if (commandName === 'dm-user') {
          const target = interaction.options.getUser('user');
          const text   = interaction.options.getString('message');
          try {
            await target.send(`📨 **Message from Mystic Bot Admin:**\n${text}`);
            return interaction.editReply({ content: `✅ DM sent to **${target.tag}**.`, ephemeral: true });
          } catch (err) {
            return interaction.editReply({ content: `❌ Could not DM **${target.tag}**: \`${err.message}\``, ephemeral: true });
          }
        }

        // /server-list
        if (commandName === 'server-list') {
          const guilds = [...client.guilds.cache.values()];
          if (guilds.length === 0) {
            return interaction.editReply({ content: '⚠️ Not in any servers.', ephemeral: true });
          }
          const lines = guilds.map((g, i) => `> **${i + 1}.** ${g.name} — \`${g.id}\` — **${g.memberCount}** members`).join('\n');
          const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle(`🌐 Servers (${guilds.length})`)
            .setDescription(lines.slice(0, 4000))
            .setTimestamp()
            .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });
          return interaction.editReply({ embeds: [embed], ephemeral: true });
        }

        // /clear-history
        if (commandName === 'clear-history') {
          const target = interaction.options.getUser('user');
          delete checkHistory[target.id];
          delete savedHistory[target.id];
          persistSavedHistory();
          return interaction.editReply({ content: `🗑️ Cleared all check history for **${target.tag}**.`, ephemeral: true });
        }

        // /status-set
        if (commandName === 'status-set') {
          const text = interaction.options.getString('text');
          const type = interaction.options.getString('type') || 'Watching';
          const activityType = {
            Playing:   ActivityType.Playing,
            Watching:  ActivityType.Watching,
            Listening: ActivityType.Listening,
            Competing: ActivityType.Competing,
          }[type] ?? ActivityType.Watching;
          client.user.setActivity(text, { type: activityType });
          return interaction.editReply({ content: `✅ Status updated to **${type}** "${text}".`, ephemeral: true });
        }

        // /update-check
        if (commandName === 'update-check') {
          const cfg = loadConfig();
          if (!cfg.UPDATE_URL) {
            return interaction.editReply({
              content: '❌ No `UPDATE_URL` set in `mystic_config.json`.\nAdd `"UPDATE_URL": "https://raw.githubusercontent.com/YOU/REPO/main/bot.js"` to the config file.',
              ephemeral: true,
            });
          }

          await interaction.editReply({ content: '🔍 Checking for updates...', ephemeral: true });

          let remote;
          try {
            remote = await fetchRemoteBot(cfg.UPDATE_URL);
          } catch (e) {
            return interaction.editReply({ content: `❌ Could not reach update URL: \`${e.message}\``, ephemeral: true });
          }

          if (remote.status !== 200) {
            return interaction.editReply({ content: `❌ Update URL returned HTTP ${remote.status}.`, ephemeral: true });
          }

          const remoteVersion = extractRemoteVersion(remote.body);
          if (!remoteVersion) {
            return interaction.editReply({ content: '❌ Could not read version from remote file.', ephemeral: true });
          }

          const isNewer = semverGt(remoteVersion, BOT_VERSION);

          const embed = new EmbedBuilder()
            .setColor(isNewer ? 0xFEE75C : 0x57F287)
            .setTitle(isNewer ? '🆕 Update Available!' : '✅ Up To Date')
            .addFields(
              { name: '📦 Current Version', value: `\`v${BOT_VERSION}\``, inline: true },
              { name: '🌐 Remote Version',  value: `\`v${remoteVersion}\``, inline: true },
              { name: '📎 Source', value: `\`${cfg.UPDATE_URL}\``, inline: false },
            )
            .setDescription(isNewer
              ? `A new version **v${remoteVersion}** is available. Use \`/update-apply\` to download and restart.`
              : `You are already running the latest version **v${BOT_VERSION}**.`
            )
            .setTimestamp()
            .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

          return interaction.editReply({ content: '', embeds: [embed], ephemeral: true });
        }

        // /update-apply
        if (commandName === 'update-apply') {
          const cfg = loadConfig();
          if (!cfg.UPDATE_URL) {
            return interaction.editReply({
              content: '❌ No `UPDATE_URL` set in `mystic_config.json`.',
              ephemeral: true,
            });
          }

          await interaction.editReply({ content: '⬇️ Downloading latest version...', ephemeral: true });

          let remote;
          try {
            remote = await fetchRemoteBot(cfg.UPDATE_URL);
          } catch (e) {
            return interaction.editReply({ content: `❌ Download failed: \`${e.message}\``, ephemeral: true });
          }

          if (remote.status !== 200) {
            return interaction.editReply({ content: `❌ Download returned HTTP ${remote.status}.`, ephemeral: true });
          }

          const remoteVersion = extractRemoteVersion(remote.body);
          if (!remoteVersion) {
            return interaction.editReply({ content: '❌ Could not read version from downloaded file — aborting.', ephemeral: true });
          }

          if (!semverGt(remoteVersion, BOT_VERSION)) {
            return interaction.editReply({ content: `ℹ️ Already on the latest version (v${BOT_VERSION}). No update needed.`, ephemeral: true });
          }

          // Back up current bot.js
          const fsSync = require('fs');
          const path   = require('path');
          const botPath   = path.resolve('./bot.js');
          const backupPath = path.resolve('./bot.backup.js');
          try {
            if (fsSync.existsSync(botPath)) {
              fsSync.copyFileSync(botPath, backupPath);
            }
            fsSync.writeFileSync(botPath, remote.body, 'utf8');
          } catch (e) {
            return interaction.editReply({ content: `❌ Failed to write update to disk: \`${e.message}\``, ephemeral: true });
          }

          await interaction.editReply({
            content: `✅ **Updated to v${remoteVersion}!** Restarting bot now...\n> Previous version backed up to \`bot.backup.js\``,
            ephemeral: true,
          });

          console.log(`[Update] Applied v${remoteVersion}. Signalling launcher (exit ${UPDATE_SIGNAL})...`);
          // Give Discord a moment to send the reply, then exit with update signal
          setTimeout(() => process.exit(UPDATE_SIGNAL), 1500);
          return;
        }
      }

      await interaction.editReply('❓ Unknown command.');

    } catch (err) {
      console.error(err);
      const errEmbed = new EmbedBuilder()
        .setColor(0xFF4444)
        .setTitle('❌ Error')
        .setDescription(`Something went wrong: \`${err.message}\``)
        .setTimestamp();
      await interaction.editReply({ embeds: [errEmbed] }).catch(() => {});
    }
  });

  // Start watchlist polling every 5 minutes + load watched channels
  client.once('clientReady', () => {
    setInterval(() => runWatchlistChecks(client), 5 * 60 * 1000);
    // Load saved watched channels from disk
    watchedChannels = loadLinkChannels();
    loadSavedHistory();
    console.log(`👁️  Watching ${watchedChannels.size} link channel(s)`);
    console.log(`💾 Loaded saved history for ${Object.keys(savedHistory).length} user(s)`);
  });

  // Auto-check links posted in watched channels
  client.on('messageCreate', async message => {
    // Ignore bots and DMs
    if (message.author.bot) return;
    if (!message.guild) return;
    if (!watchedChannels.has(message.channelId)) return;

    const urls = extractUrls(message.content);
    if (urls.length === 0) return;

    // Only check first 3 URLs max per message
    const toCheck = urls.slice(0, 3);

    try {
      // Show typing indicator while checking
      await message.channel.sendTyping();

      for (const url of toCheck) {
        const data = await apiCheck(url);
        const indexed = indexResults(data.results);
        const entries = FILTER_KEYS.map(k => [k, indexed[k] || { blocked: null, category: 'Unknown' }]);
        const allowed = entries.filter(([,v]) => v.blocked === false).length;
        const blocked = entries.filter(([,v]) => v.blocked === true).length;
        const total   = entries.length;

        const embed = new EmbedBuilder()
          .setColor(embedColor(allowed, total))
          .setTitle(`🔮 ${toBold('Auto Link Check')}  •  v${BOT_VERSION}`)
          .setDescription(`### 🌐 Checking: \`${url}\``)
          .setTimestamp()
          .setFooter({ text: `🔮 Mystic Bot v${BOT_VERSION}  •  Made By Mini_Worthy4` });

        const joined = entries.map(([k,v]) => filterLine(k, v)).join('\n');
        const chunks = chunkBySep(joined);
        for (let i = 0; i < chunks.length; i++) {
          embed.addFields({
            name: i === 0 ? '━━━━━━━━━━  📋 Results  ━━━━━━━━━━' : '\u200B',
            value: chunks[i],
            inline: false,
          });
        }

        embed.addFields({
          name: '━━━━━━━━━━  📊 Summary  ━━━━━━━━━━',
          value: summaryBar(allowed, blocked, total),
          inline: false,
        });

        await message.reply({ embeds: [embed] });
      }
    } catch (err) {
      console.error('[AutoCheck] Error:', err.message);
    }
  });

  client.login(TOKEN);
}

// ─────────────────────────────────────────
//  STARTUP — prompt for token + client ID
// ─────────────────────────────────────────
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const fs = require('fs');
const CONFIG_FILE = './mystic_config.json';

function ask(question) {
  return new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
}

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
  } catch (_) {}
  return null;
}

function saveConfig(TOKEN, CLIENT_ID, ADMIN_IDS = []) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ TOKEN, CLIENT_ID, ADMIN_IDS }, null, 2));
}

// In-memory admin list (loaded from config)
let ADMIN_IDS = [];

function isAdmin(userId) {
  return ADMIN_IDS.includes(userId);
}

function addAdmin(userId) {
  if (!ADMIN_IDS.includes(userId)) {
    ADMIN_IDS.push(userId);
    const cfg = loadConfig();
    saveConfig(cfg.TOKEN, cfg.CLIENT_ID, ADMIN_IDS);
    return true;
  }
  return false;
}

function removeAdmin(userId) {
  const before = ADMIN_IDS.length;
  ADMIN_IDS = ADMIN_IDS.filter(id => id !== userId);
  const cfg = loadConfig();
  saveConfig(cfg.TOKEN, cfg.CLIENT_ID, ADMIN_IDS);
  return ADMIN_IDS.length < before;
}

(async () => {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log(`║        🔮  MYSTIC  BOT  v${BOT_VERSION}  🔮       ║`);
  console.log('║          Made By Mini_Worthy4            ║');
  console.log('╚══════════════════════════════════════════╝');
  console.log('');
  // Print latest version changelog
  const latest = CHANGELOG[0];
  console.log(`📦 Version: v${latest.version}`);
  console.log('📝 What\'s new in this version:');
  latest.changes.forEach(c => console.log(`   ✦ ${c}`));
  console.log('');
  console.log('📜 Full changelog:');
  CHANGELOG.slice(1).forEach(v => {
    console.log(`   v${v.version} — ${v.changes[0]}${v.changes.length > 1 ? ` (+${v.changes.length - 1} more)` : ''}`);
  });
  console.log('');

  const saved = loadConfig();
  let TOKEN, CLIENT_ID;

  if (saved && saved.TOKEN && saved.CLIENT_ID) {
    console.log('💾 Saved credentials found — using remembered token & client ID.');
    console.log('   (Delete mystic_config.json to reset)\n');
    TOKEN     = saved.TOKEN;
    CLIENT_ID = saved.CLIENT_ID;
    ADMIN_IDS = Array.isArray(saved.ADMIN_IDS) ? saved.ADMIN_IDS : [];
    if (ADMIN_IDS.length > 0) {
      console.log(`👑 Admins loaded: ${ADMIN_IDS.join(', ')}`);
    } else {
      console.log('⚠️  No admins configured. Use /admin-add in Discord or re-run setup.');
    }
    rl.close();
  } else {
    console.log('🔑 Enter your Discord Bot Token:');
    TOKEN = await ask('');

    console.log('🆔 Enter your Discord Client ID:');
    CLIENT_ID = await ask('');

    console.log('👑 Enter Admin Discord User ID(s) (comma-separated, leave blank to skip):');
    const adminInput = await ask('');
    ADMIN_IDS = adminInput
      ? adminInput.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    rl.close();

    if (!TOKEN || !CLIENT_ID) {
      console.error('❌  Token and Client ID are required. Exiting.');
      process.exit(1);
    }

    saveConfig(TOKEN, CLIENT_ID, ADMIN_IDS);
    console.log(`💾 Credentials saved to mystic_config.json`);
    if (ADMIN_IDS.length > 0) {
      console.log(`👑 Admins saved: ${ADMIN_IDS.join(', ')}\n`);
    } else {
      console.log('⚠️  No admins set. Use /admin-add later.\n');
    }
  }

  console.log('\n⏳ Registering slash commands...');
  await registerCommands(TOKEN, CLIENT_ID);
  console.log('🚀 Starting bot...\n');
  startBot(TOKEN, CLIENT_ID);
})();
