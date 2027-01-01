const GUILD_ID = /^\d{5,25}$/;
const DISCORD_API = 'https://discord.com/api/v10';
const MAX_NAMES = 4000;

let lastFetchAt = 0;

export function isGuildId(value) {
  return GUILD_ID.test(String(value || ''));
}

export function discordConfigured() {
  return Boolean(process.env.DISCORD_BOT_TOKEN);
}

function displayName(member) {
  const user = member?.user || {};
  if (user.bot) return '';
  return String(member.nick || user.global_name || user.username || '').trim();
}

async function discordGet(path, token) {
  const response = await fetch(`${DISCORD_API}${path}`, {
    headers: {
      Authorization: `Bot ${token}`,
      'User-Agent': 'MarbleDrop (guild roster import)'
    }
  });
  const retryAfter = Number(response.headers.get('retry-after') || 0);
  if (response.status === 429 && retryAfter > 0 && retryAfter < 8) {
    await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
    return discordGet(path, token);
  }
  const body = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, body };
}

export async function fetchGuildNames(guildId) {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) {
    return {
      ok: false,
      status: 503,
      error: 'Discord import is not configured on this server. Paste names from Discord instead.'
    };
  }
  if (!isGuildId(guildId)) {
    return { ok: false, status: 400, error: 'Enter a numeric Discord server ID.' };
  }

  const now = Date.now();
  if (now - lastFetchAt < 8000) {
    return { ok: false, status: 429, error: 'Wait a few seconds before importing again.' };
  }
  lastFetchAt = now;

  const names = [];
  const seen = new Set();
  let after = '0';

  for (let page = 0; page < 5; page += 1) {
    const result = await discordGet(
      `/guilds/${guildId}/members?limit=1000&after=${after}`,
      token
    );
    if (!result.ok) {
      const missingIntent = result.status === 403;
      const missingGuild = result.status === 404;
      return {
        ok: false,
        status: result.status === 401 ? 502 : result.status,
        error: missingIntent
          ? 'The bot needs the Server Members intent, and it must be in that server.'
          : missingGuild
            ? 'The bot cannot see that server. Invite it, then try again.'
            : 'Discord refused the member list request.'
      };
    }
    const members = Array.isArray(result.body) ? result.body : [];
    if (!members.length) break;
    for (const member of members) {
      const name = displayName(member);
      const key = name.toLowerCase();
      if (!name || seen.has(key)) continue;
      seen.add(key);
      names.push(name);
      if (names.length >= MAX_NAMES) {
        return { ok: true, status: 200, names, truncated: true };
      }
    }
    after = members[members.length - 1]?.user?.id;
    if (!after || members.length < 1000) break;
  }

  return { ok: true, status: 200, names, truncated: false };
}

export async function handleDiscordApi(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'GET' && url.pathname === '/api/discord/status') {
    json(res, 200, { configured: discordConfigured() });
    return true;
  }
  if (req.method === 'GET' && url.pathname === '/api/discord/members') {
    const guildId = url.searchParams.get('guild') || process.env.DISCORD_GUILD_ID || '';
    const result = await fetchGuildNames(guildId);
    json(res, result.status, result.ok
      ? { names: result.names, truncated: result.truncated, count: result.names.length }
      : { error: result.error });
    return true;
  }
  return false;
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  res.end(body);
}
