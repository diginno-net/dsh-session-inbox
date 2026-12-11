// src/inbox/details.js
var STEP_LIMIT = 5;
var SUMMARY_CHARS = 160;
var TEXT_CHARS = 480;
var STEP_CHARS = 72;
var ARGUMENT_CHARS = 48;
var REPLY_CHARS = 4e3;
var REQUEST_CHARS = 280;
var SUGGESTION_CHARS = 160;
var SUGGESTION_LIMIT = 3;
var SOURCE_TOOL = /(^|[_.\-:/])(read|grep|glob|search|fetch|find|ls|list|view|cat|web)([_.\-:/]|$)/i;
var ARGUMENT_KEYS = ["path", "file_path", "filePath", "file", "command", "cmd", "query", "pattern", "url", "prompt", "description"];
function clip(text, limit) {
  const flat = String(text).replace(/\s+/g, " ").trim();
  return flat.length > limit ? `${flat.slice(0, limit - 1).trimEnd()}\u2026` : flat;
}
var HARNESS_NOISE = /^\s*Time sampled while preparing turn/i;
function plain(text) {
  return String(text).replace(/```[\s\S]*?```/g, " ").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s{0,3}#{1,6}\s*/gm, "").replace(/^\s*>\s?/gm, "").replace(/[*`~]+/g, "");
}
function excerpt(text, limit) {
  const source = String(text).trim();
  if (source.length <= limit) return source;
  let cut = source.slice(0, limit);
  const paragraph = cut.lastIndexOf("\n\n");
  if (paragraph > limit * 0.6) cut = cut.slice(0, paragraph);
  const fences = (cut.match(/^\s*```/gm) ?? []).length;
  return `${cut.trimEnd()}${fences % 2 === 1 ? "\n```" : ""}

\u2026`;
}
var NEXT_HEADING = /(ti[eế]p theo|b[uư][oớ]c ti[eế]p|vi[eệ]c c[oò]n l[aạ]i|c[aầ]n (anh |b[aạ]n )?(quy[eế]t|ch[oố]t)|[dđ][eề] xu[aấ]t|g[oợ]i [yý]|next steps?|follow[- ]?ups?|suggest|recommend|remaining|to ?do)/i;
var DECISION = /(duy[eệ]t|ch[oờ] (anh|b[aạ]n|ch[iị])|c[aầ]n (anh|b[aạ]n|ch[iị])|anh (ch[oố]t|quy[eế]t|cho ph[eé]p)|c[oó] mu[oố]n|want me to|should i|shall i|let me know|your call|approve)/i;
var LIST_ITEM = /^\s*(?:[-*•+]|\d+[.)])\s+(.+)$/;
function cleanSuggestion(line) {
  return clip(plain(line).replace(/^\[[ x]\]\s*/i, ""), SUGGESTION_CHARS);
}
function suggestNext(raw) {
  const source = String(raw).replace(/```[\s\S]*?```/g, "");
  const lines = source.split("\n");
  const found = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (kind, text) => {
    const key = text.toLowerCase();
    if (text === "" || seen.has(key) || found.length >= SUGGESTION_LIMIT) return;
    seen.add(key);
    found.push({ kind, text });
  };
  let question = "";
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = plain(lines[index]).trim();
    if (line === "") continue;
    if (/[?？]$/.test(line) || DECISION.test(line)) question = cleanSuggestion(line.replace(LIST_ITEM, "$1"));
    break;
  }
  if (question !== "") add("question", question);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (LIST_ITEM.test(line) || !NEXT_HEADING.test(line) || plain(line).trim().length > 80) continue;
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const next = lines[cursor];
      if (next.trim() === "") {
        if (cursor + 1 < lines.length && LIST_ITEM.test(lines[cursor + 1])) continue;
        break;
      }
      const item = LIST_ITEM.exec(next);
      if (item === null) break;
      add("next", cleanSuggestion(item[1]));
    }
  }
  return found;
}
function stripHarnessBlocks(text) {
  return text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "").replace(/<system-reminder>[\s\S]*$/, "").replace(/^\s*\[Sent by the agent[^\]]*\]\s*(\[[^\]\n]{1,40}\]\s*)?/, "").trim();
}
function textOf(content) {
  if (!Array.isArray(content)) return "";
  return content.filter((block) => block?.type === "text" && typeof block.text === "string").map((block) => block.text).join("\n\n");
}
function argumentGist(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return "";
  }
  if (parsed === null || typeof parsed !== "object") return "";
  for (const key of ARGUMENT_KEYS) {
    const value = parsed[key];
    if (typeof value === "string" && value.trim() !== "") return clip(value, ARGUMENT_CHARS);
  }
  return "";
}
function isSourceTool(toolName) {
  return SOURCE_TOOL.test(toolName);
}
function foldDetails(events, header) {
  let prompt = "";
  let reply = "";
  let replyText = "";
  let promptText = "";
  let rawReply = "";
  let tools = 0;
  let sources = 0;
  let failed = false;
  let failure = "";
  let lastTime = 0;
  let model = "";
  const steps = [];
  const pushStep = (step) => {
    steps.push(step);
    if (steps.length > STEP_LIMIT) steps.shift();
  };
  for (const event of events) {
    const time = typeof event.time === "number" ? event.time : 0;
    if (time > lastTime) lastTime = time;
    switch (event.type) {
      case "turn/start":
        failed = false;
        failure = "";
        break;
      case "user/message": {
        const text = plain(stripHarnessBlocks(textOf(event.data?.content)));
        if (text.trim() === "" || HARNESS_NOISE.test(text)) break;
        prompt = clip(text, SUMMARY_CHARS);
        promptText = clip(text, TEXT_CHARS);
        pushStep({ time, kind: "user", label: clip(text, STEP_CHARS) });
        break;
      }
      case "assistant/message": {
        const raw = textOf(event.data?.message?.content);
        const text = plain(raw);
        if (text.trim() === "") break;
        rawReply = raw;
        reply = clip(text, SUMMARY_CHARS);
        replyText = clip(text, TEXT_CHARS);
        pushStep({ time, kind: "reply", label: clip(text, STEP_CHARS) });
        break;
      }
      case "tool/call": {
        const name2 = typeof event.data?.name === "string" ? event.data.name : "tool";
        tools += 1;
        if (isSourceTool(name2)) sources += 1;
        const gist = argumentGist(event.data?.arguments);
        pushStep({ time, kind: "tool", label: gist === "" ? name2 : `${name2} ${gist}` });
        break;
      }
      case "request/context":
        if (typeof event.data?.model === "string" && event.data.model !== "") model = event.data.model;
        break;
      case "turn/end": {
        const reason = event.data?.reason;
        if (reason?.kind === "error") {
          failed = true;
          failure = clip(reason.error?.message ?? "", STEP_CHARS);
          pushStep({ time, kind: "error", label: failure === "" ? "error" : failure });
        }
        break;
      }
      default:
        break;
    }
  }
  return {
    summary: reply !== "" ? reply : prompt,
    text: replyText !== "" ? replyText : promptText,
    prompt,
    request: promptText === "" ? "" : clip(promptText, REQUEST_CHARS),
    reply: rawReply === "" ? "" : excerpt(rawReply, REPLY_CHARS),
    suggestions: rawReply === "" ? [] : suggestNext(rawReply),
    tools,
    sources,
    steps,
    failed,
    failure,
    preset: typeof header?.agentPreset === "string" ? header.agentPreset : void 0,
    model: model === "" ? void 0 : model,
    lastTime
  };
}

// src/host.js
var name = "session-inbox";
var inject = ["connection"];
var DETAILS_PATH = "/api/session-inbox.details";
var MAX_IDS = 60;
var CACHE_LIMIT = 300;
var CONCURRENCY = 4;
function parseRequest(url) {
  const ids = url.searchParams.getAll("id");
  const versions = url.searchParams.getAll("v");
  const seen = /* @__PURE__ */ new Set();
  const pairs = [];
  for (let index = 0; index < ids.length && pairs.length < MAX_IDS; index += 1) {
    const id = ids[index];
    if (id === "" || seen.has(id)) continue;
    seen.add(id);
    pairs.push({ id, version: versions[index] ?? "" });
  }
  return pairs;
}
async function collectDetails(pairs, cache, read) {
  const items = {};
  const pending = [];
  for (const { id, version } of pairs) {
    const hit = cache.get(id);
    if (hit !== void 0 && hit.version === version && version !== "") items[id] = hit.details;
    else pending.push({ id, version });
  }
  let next = 0;
  const worker = async () => {
    while (next < pending.length) {
      const { id, version } = pending[next];
      next += 1;
      try {
        const snapshot = await read(id);
        const details = foldDetails(snapshot.events, snapshot.session);
        items[id] = details;
        cache.delete(id);
        cache.set(id, { version, details });
        if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
      } catch {
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pending.length) }, worker));
  return items;
}
function apply(ctx) {
  const logger = ctx.logger("session-inbox");
  const cache = /* @__PURE__ */ new Map();
  const state = { read: void 0 };
  ctx.connection.fetch.register({
    path: DETAILS_PATH,
    methods: ["GET"],
    requestBody: "buffered",
    fetch: async (request) => {
      const headers = { "cache-control": "no-store" };
      if (state.read === void 0) return Response.json({ items: {}, ready: false }, { headers });
      const pairs = parseRequest(new URL(request.url));
      const items = await collectDetails(pairs, cache, state.read);
      return Response.json({ items, ready: true }, { headers });
    }
  });
  ctx.inject(["sessionQuery"], (readCtx) => {
    state.read = (id) => readCtx.sessionQuery.readSession(id);
    readCtx.effect(() => () => {
      state.read = void 0;
    });
  });
  logger.info("session-inbox host face ready");
}
export {
  DETAILS_PATH,
  MAX_IDS,
  apply,
  collectDetails,
  inject,
  name,
  parseRequest
};
