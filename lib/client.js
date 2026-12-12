window.__ModuleLoader__.load({
	id: "dsh-session-inbox",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  DetailPanel: () => DetailPanel,
  InboxIcon: () => InboxIcon,
  InboxPage: () => InboxPage,
  apply: () => apply,
  bucketOf: () => bucketOf,
  dictionaries: () => dictionaries,
  followUpOptions: () => followUpOptions,
  inject: () => inject,
  modelLabel: () => modelLabel,
  name: () => name,
  projectColor: () => projectColor,
  projectInitials: () => projectInitials,
  shortPath: () => shortPath
});
module.exports = __toCommonJS(client_exports);
var import_react = require("react");
var import_react_dom = require("react-dom");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// src/inbox/model.js
var SECTION_IDS = ["needs", "working", "recent", "archived"];
function classifySession(status, fallbackRunning) {
  if (status?.pendingInteraction !== void 0) return "needs";
  const running = status?.running ?? fallbackRunning;
  if (running === true) return "working";
  if (status?.completionUnread === true) return "done";
  return "ready";
}
function read(source, id) {
  if (source === void 0 || source === null) return void 0;
  if (source instanceof Map) return source.get(id);
  return source[id];
}
function has(source, id) {
  if (source === void 0 || source === null) return false;
  if (source instanceof Set) return source.has(id);
  return source.includes(id);
}
function sessionTitle(summary) {
  const title = typeof summary?.title === "string" ? summary.title.trim() : "";
  if (title !== "") return title;
  const fallback = typeof summary?.displayTitle === "string" ? summary.displayTitle.trim() : "";
  return fallback === "" ? void 0 : fallback;
}
function pendingKey(kind) {
  if (kind === "approval") return "status.approval";
  if (kind === "question") return "status.question";
  if (kind === "plan-review") return "status.planReview";
  return "status.needsYou";
}
function folderName(path) {
  if (typeof path !== "string") return void 0;
  const trimmed = path.replace(/\/+$/, "");
  if (trimmed === "") return void 0;
  const index = trimmed.lastIndexOf("/");
  return index === -1 ? trimmed : trimmed.slice(index + 1);
}
function buildInbox({ list, statuses, archived, startedAt, now, workspaceOf }) {
  const rows = [];
  for (const id of list?.ids ?? []) {
    const summary = list.byId?.[id];
    if (summary === void 0 || summary === null) continue;
    const parent = summary.parentId ?? summary.parentSessionId;
    if (parent !== void 0 || summary.origin === "subagent") continue;
    const status = read(statuses, id);
    const state = classifySession(status, summary.running);
    if (summary.blank === true && state === "ready") continue;
    const workspace = workspaceOf?.(summary, id) ?? {};
    const updatedAt = typeof summary.updatedAt === "number" ? summary.updatedAt : now;
    rows.push({
      id,
      state,
      archived: has(archived, id),
      pendingKind: status?.pendingInteraction?.kind,
      // The live request object: an approval answers itself, so the board can
      // approve or reject without opening the conversation.
      pending: status?.pendingInteraction,
      title: sessionTitle(summary),
      blank: summary.blank === true,
      folder: workspace.folder ?? folderName(summary.cwd),
      workspaceTitle: workspace.title,
      cwd: summary.cwd,
      updatedAt,
      // Only a run this surface watched begin has a start: the list's
      // `updatedAt` moves with activity, so dating a run from it would report
      // the time since the last event as if it were the run's length.
      startedAt: read(startedAt, id),
      ageMs: Math.max(0, now - updatedAt)
    });
  }
  const needs = rows.filter((row) => row.state === "needs").sort((left, right) => left.updatedAt - right.updatedAt);
  const working = rows.filter((row) => row.state === "working" && !row.archived).sort((left, right) => (left.startedAt ?? left.updatedAt) - (right.startedAt ?? right.updatedAt) || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
  const recent = rows.filter((row) => (row.state === "done" || row.state === "ready") && !row.archived).sort((left, right) => right.updatedAt - left.updatedAt);
  const archivedRows = rows.filter((row) => row.archived && row.state !== "needs" && row.state !== "working").sort((left, right) => right.updatedAt - left.updatedAt);
  const sections = { needs, working, recent, archived: archivedRows };
  const counts = Object.fromEntries(SECTION_IDS.map((id) => [id, sections[id].length]));
  return {
    sections,
    counts,
    ids: SECTION_IDS.flatMap((id) => sections[id].map((row) => row.id)),
    empty: needs.length === 0 && working.length === 0 && recent.length === 0 && archivedRows.length === 0
  };
}
var DEFAULT_AGENT = "default";
function agentOf(detail) {
  return typeof detail?.preset === "string" && detail.preset !== "" ? detail.preset : DEFAULT_AGENT;
}
function projectOf(row) {
  const title = typeof row.workspaceTitle === "string" ? row.workspaceTitle.trim() : "";
  if (title !== "") return title;
  return typeof row.folder === "string" && row.folder !== "" ? row.folder : void 0;
}
function columnOf(row, detail) {
  if (row.archived) return void 0;
  if (row.state === "needs") return "needs";
  if (row.state === "working") return "working";
  if (detail?.failed === true) return "needs";
  return "done";
}
function buildBoard(inbox, details, filter = {}) {
  const all = [];
  for (const id of ["needs", "working", "recent"]) all.push(...inbox.sections[id]);
  const agentCounts = /* @__PURE__ */ new Map();
  const projectCounts = /* @__PURE__ */ new Map();
  const grouped = { needs: [], working: [], done: [] };
  for (const row of all) {
    const detail = details?.[row.id];
    const column = columnOf(row, detail);
    if (column === void 0) continue;
    const agent = agentOf(detail);
    const project = projectOf(row);
    agentCounts.set(agent, (agentCounts.get(agent) ?? 0) + 1);
    if (project !== void 0) projectCounts.set(project, (projectCounts.get(project) ?? 0) + 1);
    if (filter.agent !== void 0 && filter.agent !== agent) continue;
    if (filter.project !== void 0 && filter.project !== project) continue;
    grouped[column].push({ ...row, failed: column === "needs" && row.state !== "needs", agent, project });
  }
  grouped.needs.sort((left, right) => Number(left.failed) - Number(right.failed) || left.updatedAt - right.updatedAt);
  const counts = {
    needs: grouped.needs.length,
    working: grouped.working.length,
    done: grouped.done.length
  };
  counts.all = counts.needs + counts.working + counts.done;
  const columns = filter.tab === void 0 || filter.tab === "all" ? grouped : { needs: [], working: [], done: [], [filter.tab]: grouped[filter.tab] ?? [] };
  const ranked = (counter) => [...counter.entries()].map(([id, count]) => ({ id, count })).sort((left, right) => right.count - left.count || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
  return { columns, counts, agents: ranked(agentCounts), projects: ranked(projectCounts) };
}
function createRunClock() {
  return { starts: /* @__PURE__ */ new Map(), previous: /* @__PURE__ */ new Set(), primed: false };
}
function trackRunStarts(clock, rows, now) {
  const running = new Set(rows.filter((row) => row.state === "working").map((row) => row.id));
  if (!clock.primed) {
    if (running.size === 0) return clock;
    clock.primed = true;
    clock.previous = running;
    return clock;
  }
  for (const id of running) {
    if (!clock.previous.has(id)) clock.starts.set(id, now);
  }
  for (const id of [...clock.starts.keys()]) {
    if (!running.has(id)) clock.starts.delete(id);
  }
  clock.previous = running;
  return clock;
}
function foldText(text) {
  return text.normalize("NFD").replace(/\p{M}+/gu, "").replace(/đ/giu, "d").toLowerCase();
}
function initialsOf(name2) {
  const spaced = name2.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");
  return foldText(spaced).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((word) => [...word][0]).join("");
}
function projectMatchScore(name2, query) {
  const needle = foldText(query).replace(/\s+/g, " ").trim();
  if (needle === "") return 1;
  const folded = foldText(name2);
  if (folded === needle) return 5;
  const compact = needle.replace(/[^\p{L}\p{N}]+/gu, "");
  const initials = initialsOf(name2);
  if (compact !== "" && initials.startsWith(compact)) return 4;
  if (folded.startsWith(needle) || folded.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(needle))) return 3;
  if (compact.length < 2) return 0;
  if (folded.includes(needle)) return 2;
  if (compact.length >= 3) {
    let at = 0;
    for (const char of folded) if (char === compact[at]) at += 1;
    if (at === compact.length) return 1;
  }
  return 0;
}
function searchProjects(projects, query) {
  if (query.trim() === "") return [...projects];
  return projects.map((item, index) => ({ item, index, score: projectMatchScore(item.id, query) })).filter((entry) => entry.score > 0).sort((left, right) => right.score - left.score || left.index - right.index).map((entry) => entry.item);
}

// src/inbox/styles.js
var STYLE_ID = "dsh-session-inbox-style";
var INBOX_CSS = `
.siPage {
  display: flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-size: 14px;
  line-height: 1.5;
}
.siScroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  scrollbar-gutter: stable;
}
.siContent {
  max-width: 820px;
  margin: 0 auto;
  /* On macOS with the sidebar collapsed, the window-chrome seat sits over this
     corner and publishes --dsh-frame-leading-clearance; keep the heading below
     its band without moving the column when the sidebar is expanded. */
  padding-top: max(28px, calc(var(--dsh-frame-leading-clearance, 0px) / 3));
  padding-inline: clamp(20px, 4vw, 44px);
  padding-bottom: 56px;
}
.siHeader {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  margin-bottom: 2px;
}
.siTitle {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.siSubtitle {
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.siSection {
  margin-top: 26px;
}
.siSection:first-of-type {
  margin-top: 22px;
}
.siSectionHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 24px;
  margin-bottom: 6px;
  padding: 0 6px;
  width: 100%;
}
.siSectionLabel {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-secondary);
}
.siSectionCount {
  font-size: 12px;
  color: var(--dsw-alias-label-caption);
  font-variant-numeric: tabular-nums;
}
.siSectionToggle {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 24px;
  margin-bottom: 6px;
  padding: 0 6px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: inherit;
  text-align: start;
  cursor: pointer;
}
.siSectionToggle:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}
.siSectionToggle:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: -2px;
}
.siChevron {
  margin-inline-start: auto;
  color: var(--dsw-alias-label-caption);
  transition: transform 140ms ease;
}
.siChevron[data-collapsed='true'] {
  transform: rotate(-90deg);
}
.siRows {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.siRow {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  transition: background 120ms ease;
}
.siRow:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}
.siRow[data-state='needs'] {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent);
}
.siRow[data-state='needs']:hover {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);
}
.siRow[data-archived='true'] {
  opacity: 0.6;
}
.siOpen {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: start;
  font: inherit;
  cursor: pointer;
}
.siOpen:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
  border-radius: var(--dsw-radius-sm);
}
.siTopLine {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  color: var(--dsw-alias-label-caption);
}
.siWorkspace {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.siFolder {
  color: var(--dsw-alias-label-tertiary);
}
.siTitleLine {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  color: var(--dsw-alias-label-primary);
}
.siTitleLine[data-unread='true'] {
  font-weight: 600;
}
.siTitleLine[data-muted='true'] {
  color: var(--dsw-alias-label-secondary);
}
.siSide {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}
.siStatus {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-caption);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.siStatus[data-state='needs'] {
  color: var(--dsw-alias-state-warn-label);
  font-weight: 500;
}
.siStatus[data-state='working'] {
  color: var(--dsw-alias-state-business-primary);
  font-weight: 500;
}
.siStatus[data-state='done'] {
  color: var(--dsw-alias-state-success-primary);
  font-weight: 500;
}
.siDot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.siDot[data-pulse='true'] {
  animation: siPulse 1.4s ease-in-out infinite;
}
@keyframes siPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}
@media (prefers-reduced-motion: reduce) {
  .siDot[data-pulse='true'] { animation: none; }
  .siChevron { transition: none; }
}
.siAction {
  opacity: 0;
  padding: 2px 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: opacity 120ms ease, background 120ms ease;
}
.siRow:hover .siAction,
.siRow:focus-within .siAction {
  opacity: 1;
}
/* A restorable row has no other action, so its Restore button stays visible. */
.siRow[data-archived='true'] .siAction {
  opacity: 1;
}
.siAction:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.siAction:focus-visible {
  opacity: 1;
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 1px;
}
.siAction:disabled {
  opacity: 0.5;
  cursor: default;
}
.siMore {
  align-self: flex-start;
  margin: 4px 0 0 6px;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  cursor: pointer;
}
.siMore:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.siMore:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 1px;
}
.siEmpty {
  padding: 18px 6px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
}
.siEmptyPage {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 64px 24px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.siEmptyGlyph {
  color: var(--dsw-alias-label-caption);
}
.siNotice {
  margin: 10px 6px 0;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
}
@media (max-width: 640px) {
  .siContent { padding: 20px 14px 40px; }
  .siAction { opacity: 1; }
  /* A phone shows the conversation title and its state; the workspace path is
     already the project chip in the quick switch. */
  .siWorkspace { display: none; }
}

/* Quick switch: one dialog for every project and conversation. A full-height
   palette on a phone, a centred card on a desktop. */
.siQuickOpen {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  margin-left: auto;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.siQuickOpen:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.siHeaderSpacer { flex: 1; }

.siQuickTrigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 8px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
.siQuickTrigger:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.siQuickTriggerLabel { white-space: nowrap; }

.siQuick {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgb(8 10 14 / 0.55);
  overscroll-behavior: contain;
}
.siQuickSheet {
  isolation: isolate;
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: min(70vh, 640px);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 24px 60px rgb(0 0 0 / 0.28);
  overflow: hidden;
}
.siQuickHead {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  flex: none;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.siQuickInput {
  flex: 1;
  min-width: 0;
  height: 34px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  outline: none;
}
.siQuickInput::placeholder { color: var(--dsw-alias-label-tertiary); }
.siQuickClose {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
  cursor: pointer;
}
.siQuickClose:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.siQuickProjects {
  position: relative;
  z-index: 2;
  display: flex;
  /* A horizontally scrollable row is a scroll container, so its automatic
     minimum size is zero: without this the flex column shrinks it on a long
     list and cuts the chips in half. */
  flex: none;
  gap: 6px;
  padding: 8px 12px;
  overflow-x: auto;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  scrollbar-width: none;
  overscroll-behavior-x: contain;
}
.siQuickProjects::-webkit-scrollbar { display: none; }
.siQuickChip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 99px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
.siQuickChip[data-on='true'] {
  border-color: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-state-business-primary);
}
.siQuickCount { color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.siQuickList {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* The list clips its own content: a row scrolled past the top edge cannot
     paint over the chips, whatever the rounded sheet corner does on a phone. */
  contain: paint;
  padding: 6px;
}
.siQuickItem {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.siQuickItem[data-active='true'] { background: var(--dsw-alias-interactive-bg-hover); }
.siQuickItemTitle {
  color: var(--dsw-alias-label-primary);
  font-size: 13.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.siQuickItemMeta {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.siQuickEmpty { padding: 18px 12px; color: var(--dsw-alias-label-tertiary); font-size: 13px; }

@media (max-width: 640px) {
  /* A phone spends the whole frame on switching: search, chips, then a list
     tall enough that the conversation a user came for is usually the first
     tap, not a scroll. */
  .siQuick {
    padding: 0;
    align-items: stretch;
    background: var(--dsw-alias-bg-layer-1);
  }
  .siQuickSheet {
    width: 100%;
    height: 100vh;
    height: 100dvh;
    max-height: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  .siQuickHead { padding: 10px 14px; }
  .siQuickInput { height: 42px; font-size: 16px; }
  .siQuickProjects { padding: 8px 14px; }
  .siQuickChip { height: 32px; padding: 0 12px; font-size: 13px; }
  .siQuickCount { font-size: 11.5px; }
  .siQuickList {
    padding: 4px 8px calc(10px + env(safe-area-inset-bottom, 0px));
    -webkit-overflow-scrolling: touch;
  }
  .siQuickItem {
    min-height: 48px;
    padding: 9px 12px;
    justify-content: center;
    gap: 3px;
  }
  .siQuickItemTitle { font-size: 15px; }
  .siQuickItemMeta { font-size: 12px; }
}

/* ---- Board view, filter bar, detail panel, new task ---- */
.siAgentMark { display: inline-block; flex: none; width: 8px; height: 8px; margin-right: 7px; border-radius: 2px; vertical-align: 1px; }
.siContent[data-view='board'] { max-width: none; }
.siBar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  margin-top: 16px;
}
.siTabs { display: flex; flex-wrap: wrap; gap: 2px; }
.siTab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
.siTab:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.siTab[aria-pressed='true'] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 600; }
.siTabCount { color: var(--dsw-alias-label-caption); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.siBarSpacer { flex: 1; }
.siSelect {
  height: 28px;
  max-width: 160px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
}
.siSegment { display: inline-flex; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); overflow: hidden; }
.siSegment button {
  height: 26px;
  padding: 0 10px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.siSegment button[aria-pressed='true'] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 600; }
.siPrimary {
  height: 28px;
  padding: 0 12px;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-base);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.siPrimary:disabled { opacity: 0.4; cursor: default; }
.siGhost {
  height: 28px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
.siGhost:hover { background: var(--dsw-alias-interactive-bg-hover); }

.siWorkbench { display: flex; align-items: flex-start; gap: 16px; margin-top: 16px; }
.siBoard {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: var(--si-columns, repeat(3, minmax(0, 1fr)));
  gap: 14px;
  align-items: start;
}
.siBoard[data-single='true'] { grid-template-columns: minmax(0, 1fr); }
.siColumn { min-width: 0; }
.siColumnHead {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  margin-bottom: 8px;
  padding: 0 4px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.siColumnCount { margin-left: auto; color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }
.siColumnHead::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-label-caption);
}
.siColumn[data-column='needs'][data-empty='false'] .siColumnHead::before { background: var(--dsw-alias-state-warn-primary); }
.siColumn[data-column='working'] .siColumnHead::before { background: var(--dsw-alias-state-business-primary); }
.siColumn[data-column='done'] .siColumnHead::before { background: var(--dsw-alias-state-success-primary); }
.siColumn[data-empty='true'] .siColumnHead { color: var(--dsw-alias-label-caption); }
.siCards { display: flex; flex-direction: column; gap: 8px; }
.siCard {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
  padding: 10px 12px 9px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-base);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 120ms ease, box-shadow 120ms ease;
}
.siCard:hover { border-color: var(--dsw-alias-border-l2); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06); }
.siCard:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.siCard[aria-pressed='true'] {
  border-color: var(--dsw-alias-state-business-primary);
  box-shadow: 0 0 0 1px var(--dsw-alias-state-business-primary);
}
.siCard[data-state='failed'] { border-left: 3px solid var(--dsw-alias-state-error-primary); }
.siCard[data-state='needs'] { border-left: 3px solid var(--dsw-alias-state-warn-primary); }
.siCardProject {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  color: var(--dsw-alias-label-caption);
  font-size: 11.5px;
  line-height: 1.3;
}
.siCardProject span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.siCardProject svg { flex: none; }
.siCardTitle {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.siCardTitle .siAgentMark { margin-right: 6px; vertical-align: 1px; }
.siCardText {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.45;
}
.siCardFoot { display: flex; align-items: center; gap: 10px; margin-top: 2px; color: var(--dsw-alias-label-caption); font-size: 11.5px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.siCardFoot .siStatus { margin-right: auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.siCardFoot svg { vertical-align: -1px; }
.siStatus[data-state='failed'] { color: var(--dsw-alias-state-error-primary); }
.siStatus[data-state='failed'] .siDot { background: var(--dsw-alias-state-error-primary); }
.siColumnEmpty { padding: 14px 4px; color: var(--dsw-alias-label-caption); font-size: 12px; }

.siDetail {
  flex: 0 0 380px;
  position: sticky;
  top: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-base);
  max-height: calc(100vh - 40px);
  overflow: auto;
}
.siDetailHead { display: flex; align-items: flex-start; gap: 8px; }
.siDetailTitle { flex: 1; margin: 0; font-size: 15px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
.siDetailClose {
  flex: none;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  cursor: pointer;
}
.siDetailClose:hover { background: var(--dsw-alias-interactive-bg-hover); }
.siDetailText { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.5; }
.siDetailActions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.siDetailNote { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.siFacts { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 0; font-size: 12.5px; }
.siFacts dt { color: var(--dsw-alias-label-caption); }
.siFacts dd { margin: 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.siTimelineHead { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; }
.siBlock { display: flex; flex-direction: column; gap: 6px; }
.siAsked { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
.siReply {
  max-height: 420px;
  overflow: auto;
  padding: 10px 12px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.siReply > :first-child { margin-top: 0; }
.siReply > :last-child { margin-bottom: 0; }
.siReply table { display: block; max-width: 100%; overflow-x: auto; }
.siContinue {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
}
.siFollowUp { height: auto; min-height: 26px; padding: 4px 10px; max-width: 100%; text-align: left; line-height: 1.35; overflow-wrap: anywhere; }
.siFollowUp[data-ai='true'] { border-style: dashed; border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary); }
.siContinueInput { min-height: 64px; }
.siSteps > summary { cursor: pointer; list-style: revert; }
.siTimeline {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 6px 0 0;
  padding: 10px 12px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  list-style: none;
  font-size: 12px;
}
.siTimeline li { display: flex; gap: 8px; color: var(--dsw-alias-label-secondary); }
.siTimeline li[data-kind='error'] { color: var(--dsw-alias-state-error-primary); }
.siTimeline li[data-last='true'] { color: var(--dsw-alias-label-primary); }
.siStepLabel { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.siStepTime { flex: none; color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }

.siToast {
  position: fixed;
  left: 50%;
  bottom: 24px;
  z-index: 60;
  transform: translateX(-50%);
  padding: 8px 14px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-base);
  font-size: 12.5px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.22);
}

.siTaskBackdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.4);
}
.siTaskSheet {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(480px, 100%);
  padding: 18px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
}
.siTaskSheet h2 { margin: 0; font-size: 15px; font-weight: 600; }
.siTaskHint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.siTaskLabel { display: flex; flex-direction: column; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.siTaskInput {
  min-height: 84px;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  resize: vertical;
}
.siTaskInput:focus-visible, .siSelect:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.siChips { display: flex; flex-wrap: wrap; gap: 6px; }
.siChip {
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.siChip[aria-pressed='true'] { border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary); font-weight: 600; }
.siTaskFoot { display: flex; justify-content: flex-end; gap: 8px; }

@media (max-width: 960px) {
  .siBoard { grid-template-columns: minmax(0, 1fr); }
  .siColumn[data-empty='true'] .siColumnEmpty { display: none; }
  .siWorkbench { flex-direction: column; }
  .siDetail { position: static; flex: none; width: 100%; max-height: none; }
}
@media (max-width: 640px) {
  .siBar { margin-top: 12px; }
  .siTab, .siSelect, .siSegment button, .siPrimary, .siGhost { min-height: 36px; }
  .siToast { bottom: 84px; }
}

/* ---- refined surface: quiet colour, hairlines, soft gradient, glass on sticky layers ---- */
.siPage {
  --si-needs: #e8930c; --si-failed: #e5484d; --si-run: #3b82f6; --si-unread: #12a594;
  --si-hair: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
  --si-hair-soft: color-mix(in srgb, var(--dsw-alias-label-primary) 5.5%, transparent);
  --si-surface: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 86%, transparent);
  --si-glass: color-mix(in srgb, var(--dsw-alias-bg-base) 68%, transparent);
  --si-ease: cubic-bezier(.32, .72, 0, 1);
  background:
    radial-gradient(1100px 420px at -5% -12%, color-mix(in srgb, #7aa7ff 11%, transparent), transparent 62%),
    radial-gradient(900px 420px at 105% -18%, color-mix(in srgb, #b69cff 10%, transparent), transparent 60%),
    radial-gradient(800px 380px at 50% 115%, color-mix(in srgb, #6ee7d8 6%, transparent), transparent 60%),
    var(--dsw-alias-bg-base);
}
.siContent[data-view='list'] { max-width: 1120px; }
.siContent[data-view='projects'], .siContent[data-view='table'] { max-width: 1400px; }
.siWorkbench .siViewBody { flex: 1; min-width: 0; }

/* stat bar: one hairline strip instead of four boxes */
.siTiles {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: 18px;
  border: 1px solid var(--si-hair); border-radius: 12px; overflow: hidden; background: var(--si-surface);
  box-shadow: 0 1px 0 color-mix(in srgb, #fff 55%, transparent) inset, 0 8px 28px -18px rgba(15, 23, 42, .18);
}
.siTile {
  --si-c: var(--dsw-alias-label-caption);
  display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 11px 16px; text-align: left;
  border: 0; border-left: 1px solid var(--si-hair-soft); background: transparent; color: var(--dsw-alias-label-primary);
  font: inherit; cursor: pointer; transition: background .35s var(--si-ease);
}
.siTile:first-child { border-left: 0; }
.siTile:hover { background: var(--si-hair-soft); }
.siTile[aria-pressed='true'] { background: color-mix(in srgb, var(--si-c) 9%, transparent); box-shadow: inset 0 -2px 0 var(--si-c); }
.siTile[data-bucket='needs'] { --si-c: var(--si-needs); }
.siTile[data-bucket='working'] { --si-c: var(--si-run); }
.siTile[data-bucket='unread'] { --si-c: var(--si-unread); }
.siTileNum { font-size: 22px; font-weight: 650; line-height: 1.1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.siTileLabel { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.siTileLabel .siPillDot { color: var(--si-c); }

/* sticky glass toolbar */
.siBar {
  position: sticky; top: 0; z-index: 2; margin-inline: -10px; padding: 10px; border-radius: 12px;
  background: var(--si-glass); -webkit-backdrop-filter: blur(18px) saturate(1.5); backdrop-filter: blur(18px) saturate(1.5);
}
.siChips { display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none; min-width: 0; flex: 0 1 auto; }
.siChips::-webkit-scrollbar { display: none; }
.siPChip {
  --si-pc: var(--dsw-alias-label-caption);
  display: inline-flex; align-items: center; gap: 6px; flex: none; height: 28px; padding: 0 9px; border-radius: 8px;
  border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap;
  transition: background .3s var(--si-ease), color .3s var(--si-ease);
}
.siPChip:hover { background: var(--si-hair-soft); color: var(--dsw-alias-label-primary); }
.siPChip[aria-pressed='true'] { background: var(--si-surface); color: var(--dsw-alias-label-primary); font-weight: 600; box-shadow: 0 0 0 1px var(--si-hair), 0 2px 8px -4px rgba(15, 23, 42, .18); }
.siPChipCount { font-size: 11px; color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }
.siSegment { border: 1px solid var(--si-hair); border-radius: 9px; padding: 2px; gap: 2px; background: var(--si-hair-soft); }
.siSegment button { border-radius: 7px; transition: background .3s var(--si-ease); }
.siSegment button[aria-pressed='true'] { background: var(--dsw-alias-bg-layer-1); box-shadow: 0 1px 3px rgba(15, 23, 42, .12); }
.siKey { margin-left: 6px; font-size: 10.5px; color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }
.siKeysHint { margin-top: 18px; color: var(--dsw-alias-label-caption); font-size: 11.5px; }

/* project marks: a dot and the name, no fills */
.siAvatar {
  --si-pc: var(--dsw-alias-label-caption);
  width: 26px; height: 26px; flex: none; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center;
  font-size: 10.5px; font-weight: 650; color: var(--si-pc); background: color-mix(in srgb, var(--si-pc) 10%, transparent);
}
.siAvatar[data-small='true'] { width: 20px; height: 20px; border-radius: 6px; font-size: 9px; }
.siPTag {
  --si-pc: var(--dsw-alias-label-caption);
  display: inline-flex; align-items: center; gap: 6px; flex: none; max-width: 190px; font-size: 12px; font-weight: 500;
  color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.siPTagDot { width: 6px; height: 6px; flex: none; border-radius: 2px; background: var(--si-pc, currentColor); }

/* status: a small mark and words, coloured text only */
.siPill { --si-c: var(--dsw-alias-label-caption); display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 12px; font-weight: 550; font-variant-numeric: tabular-nums; }
.siPill .siPillText { color: color-mix(in srgb, var(--si-c) 82%, var(--dsw-alias-label-primary)); }
.siPill > .siPillDot, .siPill > .siSpin { color: var(--si-c); }
.siPill[data-bucket='needs'] { --si-c: var(--si-needs); }
.siPill[data-bucket='failed'] { --si-c: var(--si-failed); }
.siPill[data-bucket='working'] { --si-c: var(--si-run); }
.siPill[data-bucket='unread'] { --si-c: var(--si-unread); }
.siPill[data-bucket='read'] { font-weight: 450; }
.siPillDot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 16%, transparent); }
.siSpin { width: 10px; height: 10px; flex: none; border-radius: 50%; border: 1.6px solid currentColor; border-right-color: transparent; animation: siSpin .9s linear infinite; }
@keyframes siSpin { to { transform: rotate(360deg); } }

/* list */
.siGroup { margin-top: 22px; }
.siGroupHead { --si-c: var(--dsw-alias-label-caption); display: flex; align-items: center; gap: 8px; margin: 0 2px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; }
.siGroup[data-bucket='needs'] .siGroupHead { --si-c: var(--si-needs); }
.siGroup[data-bucket='working'] .siGroupHead { --si-c: var(--si-run); }
.siGroup[data-bucket='unread'] .siGroupHead { --si-c: var(--si-unread); }
.siGroupBar { width: 7px; height: 7px; border-radius: 50%; background: var(--si-c); }
.siGroupCount { color: var(--dsw-alias-label-caption); font-weight: 500; font-variant-numeric: tabular-nums; }
.siGroupLine { flex: 1; height: 1px; background: var(--si-hair-soft); }
.siRichList { border: 1px solid var(--si-hair); border-radius: 12px; overflow: hidden; background: var(--si-surface); box-shadow: 0 10px 30px -22px rgba(15, 23, 42, .25); }
.siRich { --si-c: var(--dsw-alias-label-caption); position: relative; display: flex; align-items: center; gap: 12px; padding-right: 16px; border-top: 1px solid var(--si-hair-soft); transition: background .3s var(--si-ease); }
.siRich:first-child { border-top: 0; }
.siRich:hover { background: var(--si-hair-soft); }
.siRich[aria-selected='true'] { background: color-mix(in srgb, var(--si-run) 7%, transparent); box-shadow: inset 2px 0 0 var(--si-run); }
.siRich[data-bucket='needs'] { --si-c: var(--si-needs); }
.siRich[data-bucket='failed'] { --si-c: var(--si-failed); }
.siRich[data-bucket='working'] { --si-c: var(--si-run); }
.siRich[data-bucket='unread'] { --si-c: var(--si-unread); }
.siRich[data-bucket='read'] { --si-c: color-mix(in srgb, var(--dsw-alias-label-caption) 60%, transparent); }
.siRichMain { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 12px 0 12px 16px; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.siRichDot { width: 12px; flex: none; display: inline-flex; justify-content: center; color: var(--si-c); }
.siRichDot .siPillDot { box-shadow: none; }
.siRich[data-bucket='read'] .siRichDot .siPillDot { width: 5px; height: 5px; }
.siRichText { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.siRichTitle { font-size: 14px; font-weight: 600; letter-spacing: -.005em; color: var(--dsw-alias-label-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.siRichTitle[data-seen='true'], .siPRowTitle[data-seen='true'], .siTdTitle [data-seen='true'] { font-weight: 450; color: var(--dsw-alias-label-secondary); }
.siRichMeta { display: flex; align-items: center; gap: 10px; min-width: 0; }
.siRichSummary { min-width: 0; font-size: 12.5px; color: var(--dsw-alias-label-caption); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.siRichSide { display: flex; align-items: center; gap: 12px; flex: none; }
.siRichAge { min-width: 34px; text-align: right; font-size: 12px; color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }
.siRichActions { display: none; gap: 2px; }
.siRich:hover .siRichActions, .siRich:focus-within .siRichActions { display: inline-flex; }
.siRich:hover .siRichAge, .siRich:focus-within .siRichAge { display: none; }
.siMini { height: 26px; padding: 0 9px; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; transition: background .25s var(--si-ease); }
.siMini:hover { background: var(--si-hair); color: var(--dsw-alias-label-primary); }

/* projects */
.siProjects { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 14px; margin-top: 18px; align-items: start; }
.siPCard { border: 1px solid var(--si-hair); border-radius: 12px; overflow: hidden; background: var(--si-surface); box-shadow: 0 10px 30px -22px rgba(15, 23, 42, .25); }
.siPCardHead { display: flex; align-items: center; gap: 10px; padding: 12px 14px 10px; }
.siPCardName { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.siPCardName b { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.siPCardPath { font-size: 11.5px; color: var(--dsw-alias-label-caption); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.siPCardCounts { margin-left: auto; display: flex; gap: 10px; flex: none; }
.siCount { --si-c: var(--dsw-alias-label-caption); display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.siCount .siPillDot { color: var(--si-c); width: 6px; height: 6px; box-shadow: none; }
.siCount[data-bucket='needs'] { --si-c: var(--si-needs); }
.siCount[data-bucket='working'] { --si-c: var(--si-run); }
.siCount[data-bucket='unread'] { --si-c: var(--si-unread); }
.siPRow { --si-c: color-mix(in srgb, var(--dsw-alias-label-caption) 60%, transparent); width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 14px; border: 0; border-top: 1px solid var(--si-hair-soft); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background .3s var(--si-ease); }
.siPRow:hover { background: var(--si-hair-soft); }
.siPRow[aria-pressed='true'] { background: color-mix(in srgb, var(--si-run) 7%, transparent); }
.siPRow > .siPillDot { color: var(--si-c); width: 6px; height: 6px; box-shadow: none; }
.siPRow[data-bucket='needs'] { --si-c: var(--si-needs); }
.siPRow[data-bucket='failed'] { --si-c: var(--si-failed); }
.siPRow[data-bucket='working'] { --si-c: var(--si-run); }
.siPRow[data-bucket='unread'] { --si-c: var(--si-unread); }
.siPRowTitle { flex: 1; min-width: 0; font-size: 13.5px; font-weight: 550; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.siPCardMore { padding: 8px 14px 10px; border-top: 1px solid var(--si-hair-soft); font-size: 12px; color: var(--dsw-alias-label-caption); }

/* table */
.siTableWrap { margin-top: 18px; border: 1px solid var(--si-hair); border-radius: 12px; overflow: hidden; background: var(--si-surface); box-shadow: 0 10px 30px -22px rgba(15, 23, 42, .25); }
.siTable { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 13.5px; }
.siTable th { text-align: left; padding: 10px 14px; font-size: 11.5px; font-weight: 550; color: var(--dsw-alias-label-caption); border-bottom: 1px solid var(--si-hair); white-space: nowrap; }
.siTable td { height: 42px; padding: 0 14px; border-bottom: 1px solid var(--si-hair-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.siTable tr:last-child td { border-bottom: 0; }
.siTable tbody tr { cursor: pointer; }
.siTable tbody tr td { transition: background .3s var(--si-ease); }
.siTable tbody tr:hover td { background: var(--si-hair-soft); }
.siTable tbody tr[aria-selected='true'] td { background: color-mix(in srgb, var(--si-run) 7%, transparent); }
.siTable tbody tr[aria-selected='true'] td:first-child { box-shadow: inset 2px 0 0 var(--si-run); }
.siTdTitle { font-weight: 600; color: var(--dsw-alias-label-primary); }
.siTdSummary { font-weight: 400; color: var(--dsw-alias-label-caption); }
.siTdMuted { color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }

/* board card mark */
.siCard { position: relative; }

/* detail panel: glass, sectioned by hairlines */
.siDetail {
  flex: 0 0 400px; top: 64px; gap: 0; padding: 0; border: 1px solid var(--si-hair); border-radius: 14px;
  background: var(--si-glass); -webkit-backdrop-filter: blur(22px) saturate(1.6); backdrop-filter: blur(22px) saturate(1.6);
  box-shadow: 0 1px 0 color-mix(in srgb, #fff 60%, transparent) inset, 0 24px 60px -28px rgba(15, 23, 42, .35);
  max-height: calc(100vh - 88px);
}
.siDetail > * { padding-inline: 18px; }
.siDetailHead { padding-top: 16px; padding-bottom: 6px; }
.siDetailTitle { font-size: 16px; font-weight: 650; letter-spacing: -.01em; line-height: 1.35; }
.siDetailClose { border-radius: 8px; color: var(--dsw-alias-label-caption); }
.siDetail > .siCardProject { padding-bottom: 12px; color: var(--dsw-alias-label-caption); }
.siDetail .siBlock { padding-top: 14px; padding-bottom: 14px; border-top: 1px solid var(--si-hair-soft); }
.siDetail .siTimelineHead { margin-bottom: 6px; font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--dsw-alias-label-caption); }
.siDetail .siAsked { margin: 0; padding: 10px 12px; border-radius: 10px; background: var(--si-hair-soft); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; }
.siDetail .siReply { font-size: 13px; line-height: 1.6; color: var(--dsw-alias-label-primary); }
.siDetail .siDetailActions { padding-top: 12px; padding-bottom: 12px; border-top: 1px solid var(--si-hair-soft); }
.siDetail .siFacts { margin: 0; padding-top: 12px; padding-bottom: 12px; border-top: 1px solid var(--si-hair-soft); }
.siDetail .siSteps { padding-top: 10px; padding-bottom: 16px; border-top: 1px solid var(--si-hair-soft); }
.siPrimary { border-radius: 9px; box-shadow: 0 1px 0 color-mix(in srgb, #fff 25%, transparent) inset, 0 6px 16px -8px rgba(15, 23, 42, .45); transition: transform .25s var(--si-ease); }
.siPrimary:active { transform: scale(.98); }
.siGhost { border-radius: 9px; border-color: var(--si-hair); }
.siSelect { border-radius: 8px; border-color: var(--si-hair); background: var(--si-surface); }

.siStatus[data-state='needs'] { color: var(--si-needs); }
.siStatus[data-state='working'] { color: var(--si-run); }
.siStatus[data-state='done'] { color: var(--si-unread); }
.siStatus[data-state='failed'], .siStatus[data-state='failed'] .siDot { color: var(--si-failed); }

@media (max-width: 960px) {
  .siTiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .siTile:nth-child(3) { border-left: 0; }
  .siProjects { grid-template-columns: minmax(0, 1fr); }
  .siRichSummary { display: none; }
  .siDetail { flex: none; }
}
@media (prefers-reduced-motion: reduce) { .siSpin { animation-duration: 2.4s; } }
.siRich .siPill > .siPillDot, .siRich .siPill > .siSpin { display: none; }

/* demo-like contrast: a faintly tinted page, lifted surfaces */
.siPage {
  --si-page: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, var(--dsw-alias-bg-base));
  --si-surface: var(--dsw-alias-bg-base);
  background:
    radial-gradient(1100px 420px at -5% -12%, color-mix(in srgb, #7aa7ff 10%, transparent), transparent 62%),
    radial-gradient(900px 420px at 105% -18%, color-mix(in srgb, #b69cff 9%, transparent), transparent 60%),
    var(--si-page);
}
.siBar { background: color-mix(in srgb, var(--si-page) 72%, transparent); }

/* board: quiet columns and cards, no coloured edges */
.siColumn { padding: 8px; border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 3.5%, transparent); }
.siColumnHead { margin-bottom: 6px; padding: 2px 6px; font-size: 12px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--dsw-alias-label-secondary); }
.siColumnHead::before { width: 7px; height: 7px; }
.siColumn[data-column='needs'][data-empty='false'] .siColumnHead::before { background: var(--si-needs); }
.siColumn[data-column='working'] .siColumnHead::before { background: var(--si-run); }
.siColumn[data-column='done'] .siColumnHead::before { background: var(--si-unread); }
.siCards { gap: 6px; }
.siCard {
  border: 1px solid var(--si-hair); border-radius: 10px; background: var(--si-surface);
  box-shadow: 0 1px 2px rgba(15, 23, 42, .04); transition: box-shadow .3s var(--si-ease), transform .3s var(--si-ease);
}
.siCard:hover { border-color: var(--si-hair); box-shadow: 0 8px 22px -14px rgba(15, 23, 42, .3); transform: translateY(-1px); }
.siCard[aria-pressed='true'] { border-color: color-mix(in srgb, var(--si-run) 45%, var(--si-hair)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--si-run) 14%, transparent); }
.siCard[data-state='failed'], .siCard[data-state='needs'] { border-left: 1px solid var(--si-hair); }
.siCardTitle { font-weight: 600; letter-spacing: -.005em; }
.siCardText { color: var(--dsw-alias-label-caption); }
.siCardFoot { color: var(--dsw-alias-label-caption); }
.siColumnEmpty { padding: 10px 6px; }

/* ---- demo match: tinted status pills, project tags and avatars, status stripes ---- */
.siPage { --si-needs: #d97706; --si-failed: #dc2626; --si-run: #2f6bff; --si-unread: #16a34a; --si-line: color-mix(in srgb, var(--dsw-alias-label-primary) 11%, transparent); }
.siContent[data-view='list'], .siContent[data-view='projects'], .siContent[data-view='table'], .siContent[data-view='board'] { max-width: 1240px; }
.siHeader { align-items: center; gap: 6px 14px; }
.siTitle { font-size: 24px; font-weight: 700; }
.siSubtitle { font-size: 14px; color: var(--dsw-alias-label-secondary); }
.siAttention { color: var(--si-needs); font-weight: 650; }
.siHeader .siPrimary { height: 32px; padding: 0 14px; font-weight: 600; }
.siQuickOpen { height: 32px; border: 1px solid var(--si-line); border-radius: 8px; background: var(--si-surface); }

/* tiles: four separate cards with a tinted glyph */
.siTiles { gap: 12px; border: 0; border-radius: 0; overflow: visible; background: transparent; box-shadow: none; margin: 20px 0 6px; }
.siTile { flex-direction: row; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--si-line); border-radius: 12px; background: var(--si-surface); }
.siTile:first-child { border-left: 1px solid var(--si-line); }
.siTile:hover { background: var(--si-surface); border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent); }
.siTile[aria-pressed='true'] { background: var(--si-surface); border-color: transparent; box-shadow: inset 0 0 0 2px var(--si-c); }
.siTile[data-bucket='read'] { --si-c: var(--dsw-alias-label-caption); }
.siTileIcon { width: 34px; height: 34px; flex: none; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; font-size: 16px; color: var(--si-c); background: color-mix(in srgb, var(--si-c) 13%, transparent); }
.siTileText { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.siTileNum { font-size: 22px; font-weight: 700; line-height: 1; }
.siTileLabel { font-size: 12.5px; }

/* toolbar: pill chips with borders, search, view switch */
.siBar { flex-wrap: wrap; row-gap: 8px; }
.siChips { gap: 6px; flex: 1 1 100%; flex-wrap: nowrap; order: -1; padding-bottom: 2px; mask-image: linear-gradient(90deg, #000 calc(100% - 32px), transparent); }
.siPChip { height: 28px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--si-line); background: var(--si-surface); color: var(--dsw-alias-label-secondary); }
.siPChip:hover { background: var(--si-surface); border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent); }
.siPChip[aria-pressed='true'] { background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); border-color: var(--dsw-alias-label-primary); box-shadow: none; }
.siPChip[aria-pressed='true'] .siPChipCount { color: inherit; opacity: .7; }
.siPChip .siPTagDot { width: 8px; height: 8px; border-radius: 3px; }
.siSearch { display: inline-flex; align-items: center; gap: 8px; height: 32px; min-width: 260px; padding: 0 8px 0 10px; border: 1px solid var(--si-line); border-radius: 8px; background: var(--si-surface); color: var(--dsw-alias-label-caption); order: -1; }
.siSearch:focus-within { border-color: color-mix(in srgb, var(--si-run) 55%, transparent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--si-run) 14%, transparent); }
.siSearch input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.siSearch input::placeholder { color: var(--dsw-alias-label-caption); }
.siSearch input::-webkit-search-cancel-button { display: none; }
.siKbd { font-size: 11px; line-height: 16px; padding: 0 5px; border: 1px solid var(--si-line); border-radius: 4px; color: var(--dsw-alias-label-caption); }

/* project avatar and tag: tinted with the project colour */
.siAvatar { width: 30px; height: 30px; border-radius: 8px; font-size: 11.5px; font-weight: 700; color: color-mix(in srgb, var(--si-pc) 78%, var(--dsw-alias-label-primary)); background: color-mix(in srgb, var(--si-pc) 16%, transparent); }
.siAvatar[data-small='true'] { width: 22px; height: 22px; border-radius: 6px; font-size: 9.5px; }
.siPTag { gap: 5px; padding: 1px 7px; border-radius: 6px; font-weight: 600; color: color-mix(in srgb, var(--si-pc) 80%, var(--dsw-alias-label-primary)); background: color-mix(in srgb, var(--si-pc) 13%, transparent); }
.siPTagDot { width: 6px; height: 6px; border-radius: 50%; }

/* status pill: tinted background, glyph, coloured text */
.siPill { height: 22px; padding: 0 8px; gap: 5px; border-radius: 999px; font-weight: 600; color: var(--si-c); background: color-mix(in srgb, var(--si-c) 13%, transparent); }
.siPill .siPillText { color: inherit; }
.siPill[data-bucket='read'] { --si-c: var(--dsw-alias-label-caption); font-weight: 500; background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.siPill .siPillDot { width: 6px; height: 6px; box-shadow: none; }
.siPill .siSpin { width: 9px; height: 9px; border-width: 2px; }
.siPillIcon { font-size: 11px; line-height: 1; }
.siRich .siPill > .siPillDot, .siRich .siPill > .siSpin { display: inline-block; }

/* status stripe: a straight bar inside the row or card, so it never bends with the corner */
.siStripe { position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px; border-radius: 0 3px 3px 0; background: var(--si-c); pointer-events: none; }
.siRich[data-bucket='read'] .siStripe, .siCard[data-bucket='read'] .siStripe { display: none; }

/* list */
.siGroup { margin-top: 24px; }
.siWorkbench { margin-top: 6px; }
.siViewList > .siGroup:first-child { margin-top: 8px; }
.siProjects, .siTableWrap { margin-top: 8px; }
.siGroupHead { margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.siGroup[data-bucket='read'] .siGroupHead { --si-c: var(--dsw-alias-label-caption); }
.siGroupBar { width: 4px; height: 14px; border-radius: 2px; }
.siGroupCount { padding: 1px 8px; border-radius: 999px; font-size: 11.5px; letter-spacing: 0; color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.siGroupLine { background: var(--si-line); }
.siRichList { border-color: var(--si-line); box-shadow: none; }
.siRich { gap: 14px; }
.siRich[aria-selected='true'] { box-shadow: none; }
.siRichMain { gap: 14px; padding: 12px 0 12px 16px; }
.siRichTitle { font-size: 14.5px; }
.siRichMeta { gap: 8px; margin-top: 1px; }
.siRichSummary { font-size: 13px; color: var(--dsw-alias-label-secondary); }
.siRich[data-bucket='read'] .siRichSummary { color: var(--dsw-alias-label-caption); }

/* projects */
.siPCard { border-color: var(--si-line); box-shadow: none; }
.siPCardHead { padding: 12px 14px; border-bottom: 1px solid var(--si-hair-soft); }
.siPCardHead + .siPRow { border-top: 0; }
.siPCardName b { font-size: 14.5px; }
.siPCardHead { flex-wrap: wrap; row-gap: 8px; }
.siPCardName { flex: 1; }
.siPCardCounts { gap: 4px; order: 3; flex-basis: 100%; margin-left: 40px; }
.siPCardCounts:empty { display: none; }
.siCount { height: 20px; padding: 0 7px; border-radius: 999px; font-size: 11.5px; font-weight: 600; color: var(--si-c); background: color-mix(in srgb, var(--si-c) 13%, transparent); }
.siPRow > .siPillDot { width: 7px; height: 7px; }
.siPRow[data-bucket='read'] > .siPillDot { --si-c: var(--dsw-alias-label-caption); }

/* table */
.siTableWrap { border-color: var(--si-line); box-shadow: none; }
.siTable td { height: 40px; }

/* board: four columns, avatar header, stripe, pill and model foot */
.siBoard { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; gap: 14px; }
.siBoard[data-single='true'] { grid-template-columns: minmax(0, 1fr) !important; }
.siColumnHead { font-size: 13px; font-weight: 700; color: var(--dsw-alias-label-primary); padding: 4px 6px 6px; }
.siColumn[data-column='needs'] .siColumnHead::before { background: var(--si-needs); }
.siColumn[data-column='unread'] .siColumnHead::before { background: var(--si-unread); }
.siColumn[data-column='read'] .siColumnHead::before { background: var(--dsw-alias-label-caption); }
.siCard { --si-c: var(--dsw-alias-label-caption); overflow: hidden; padding: 10px 12px 10px 14px; gap: 5px; }
.siCard[data-bucket='needs'] { --si-c: var(--si-needs); }
.siCard[data-bucket='failed'] { --si-c: var(--si-failed); }
.siCard[data-bucket='working'] { --si-c: var(--si-run); }
.siCard[data-bucket='unread'] { --si-c: var(--si-unread); }
.siCard .siStripe { top: 0; bottom: 0; border-radius: 0; }
.siCardTop { display: flex; align-items: center; gap: 6px; min-width: 0; }
.siCardProjectName { flex: 1; min-width: 0; font-size: 12.5px; font-weight: 500; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.siCardAge { flex: none; font-size: 12px; color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }
.siCardTitle { font-size: 13.5px; line-height: 1.35; }
.siCardText { color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.siCardFoot { gap: 8px; margin-top: 3px; }
.siCardModel { margin-left: auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 12px; color: var(--dsw-alias-label-caption); }

@media (max-width: 1100px) { .siBoard { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }
@media (max-width: 960px) {
  .siTiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .siTile:nth-child(3) { border-left: 1px solid var(--si-line); }
  .siSearch { min-width: 0; flex: 1 1 100%; }
}
@media (max-width: 640px) { .siBoard { grid-template-columns: minmax(0, 1fr) !important; } }

/* project search: the first item of the chip row; matches by name or initials */
.siPSearch { display: inline-flex; align-items: center; gap: 6px; flex: none; height: 28px; width: 150px; padding: 0 6px 0 10px; border: 1px dashed var(--si-line); border-radius: 999px; background: transparent; transition: width .3s var(--si-ease), border-color .2s; }
.siPSearch:focus-within, .siPSearch[data-active='true'] { width: 200px; border-style: solid; border-color: color-mix(in srgb, var(--si-run) 55%, transparent); background: var(--si-surface); }
.siPSearch input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; }
.siPSearch input::placeholder { color: var(--dsw-alias-label-caption); }
.siPSearch input::-webkit-search-cancel-button { display: none; }
.siPChip[data-top='true'] { border-color: color-mix(in srgb, var(--si-run) 60%, transparent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-run) 16%, transparent); }
.siPChipEmpty { align-self: center; padding: 0 6px; font-size: 12.5px; color: var(--dsw-alias-label-caption); white-space: nowrap; }

/* ---- fold: groups, project cards, and board columns collapse to their heading ---- */
.siFoldChevron { flex: none; color: var(--dsw-alias-label-caption); transition: transform .25s var(--si-ease); }
.siFoldChevron[data-folded='true'] { transform: rotate(-90deg); }
button.siGroupHead { width: 100%; padding: 4px 2px; border: 0; border-radius: 8px; background: transparent; font: inherit; font-size: 12px; text-align: left; cursor: pointer; }
@media (hover: hover) { button.siGroupHead:hover { background: var(--si-hair-soft); } }
button.siGroupHead:hover .siFoldChevron, button.siColumnHead:hover .siFoldChevron, .siPCardHead:hover .siFoldChevron { color: var(--dsw-alias-label-primary); }
button.siGroupHead:focus-visible, button.siColumnHead:focus-visible, .siPCardHead:focus-visible { outline: 2px solid var(--si-run); outline-offset: 1px; }
.siGroup[data-folded='true'] { margin-top: 10px; }
.siGroup[data-folded='true'] .siGroupHead { margin-bottom: 0; }
button.siColumnHead { display: flex; align-items: center; gap: 8px; width: 100%; border: 0; border-radius: 8px; background: transparent; font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
@media (hover: hover) { button.siColumnHead:hover { background: var(--si-hair-soft); } }
.siColumnHead .siColumnCount { margin-left: auto; }
.siColumn[data-folded='true'] { align-self: start; }
.siColumn[data-folded='true'] .siColumnHead { margin-bottom: 0; }
.siPCardHead { cursor: pointer; user-select: none; }
@media (hover: hover) { .siPCardHead:hover { background: var(--si-hair-soft); } }
.siPCard[data-folded='true'] .siPCardHead { border-bottom: 0; }
.siPCardFold { position: absolute; top: 14px; right: 12px; }
.siPCard { position: relative; }
.siPCardHead { padding-right: 34px; }
.siFoldAll { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border: 1px solid var(--si-line); border-radius: 8px; background: var(--si-surface); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.siFoldAll:hover { color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent); }
.siFoldAll .siFoldChevron { color: inherit; }

/* list rows never push their status off screen */
.siWorkbench > .siViewBody { width: 100%; }
@media (max-width: 960px) { .siWorkbench { align-items: stretch; } }
.siRichText { flex: 1; }
.siRichTitle, .siRichMeta { min-width: 0; }

/* ---- phone: compact header, tiles in one row, rows sized for a thumb ---- */
@media (max-width: 640px) {
  .siContent { padding: max(14px, calc(var(--dsh-frame-leading-clearance, 0px) / 3)) 12px 40px; }
  .siHeader { gap: 4px 8px; }
  .siTitle { font-size: 20px; }
  .siSubtitle { font-size: 12.5px; flex-basis: 100%; order: 3; }
  .siHeaderSpacer { display: none; }
  .siHeader .siQuickOpen, .siHeader .siPrimary { height: 30px; padding: 0 10px; font-size: 12.5px; }
  .siHeader .siQuickOpen { margin-left: auto; }
  .siTiles { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 12px 0 4px; }
  .siTile, .siTile:first-child, .siTile:nth-child(3) { flex-direction: column; align-items: flex-start; gap: 2px; padding: 8px 8px 7px; border-left: 1px solid var(--si-line); border-radius: 10px; min-height: 0; }
  .siTileIcon { display: none; }
  .siTileNum { font-size: 18px; }
  .siTileLabel { font-size: 10.5px; line-height: 1.25; }
  .siBar { margin: 4px -12px 0; padding: 8px 12px; border-radius: 0; gap: 6px; }
  .siPSearch, .siPSearch:focus-within, .siPSearch[data-active='true'] { width: 128px; }
  .siPChip, .siPSearch { height: 32px; }
  .siSearch { min-width: 0; flex: 1 1 100%; height: 36px; }
  .siSearch input { font-size: 16px; }
  .siSelect { display: none; }
  .siBarSpacer { display: none; }
  .siSegment { flex: 1 1 auto; }
  .siSegment button { flex: 1; min-height: 34px; padding: 0 6px; font-size: 12.5px; }
  .siKey { display: none; }
  .siFoldAll { height: 36px; padding: 0 10px; }
  .siFoldAll span { display: none; }
  .siGroup { margin-top: 16px; }
  .siRich { gap: 8px; padding-right: 10px; }
  .siRichMain { gap: 10px; padding: 10px 0 10px 12px; }
  .siAvatar { width: 28px; height: 28px; font-size: 10.5px; }
  .siRichTitle { font-size: 14px; }
  .siRichSummary, .siRichActions { display: none !important; }
  .siRich:hover .siRichAge { display: inline; }
  .siRichSide { gap: 6px; }
  .siRichSide .siPill { padding: 0 6px; }
  .siRichSide .siPill .siPillText { display: none; }
  .siRichSide .siPill[data-bucket='read'] { display: none; }
  .siRichAge { min-width: 0; font-size: 11.5px; }
  .siPTag { max-width: 150px; font-size: 11.5px; }
  .siProjects { gap: 10px; }
  .siPRow { padding: 10px 14px; }
  .siTableWrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .siTable { min-width: 760px; }
  .siBoard { gap: 10px; }
  .siKeysHint { display: none; }
}
`;

// src/inbox/i18n.js
var en = {
  panel: "Inbox",
  title: "Inbox",
  subtitle: "{total} conversations \xB7 {attention} waiting on you",
  subtitleCalm: "{total} conversations \xB7 nothing waiting on you",
  loading: "Loading conversations\u2026",
  "section.needs": "Needs you",
  "section.working": "Working",
  "section.recent": "Recent",
  "section.archived": "Archived",
  "section.collapse": "Collapse {section}",
  "section.expand": "Expand {section}",
  "status.approval": "Needs approval",
  "status.question": "Question",
  "status.planReview": "Plan review",
  "status.needsYou": "Needs you",
  "status.working": "Running",
  "status.workingFor": "Running {duration}",
  "status.done": "Finished",
  "status.ready": "Idle",
  "time.now": "now",
  "time.seconds": "{value}s",
  "time.minutes": "{value}m",
  "time.hours": "{value}h",
  "time.days": "{value}d",
  "empty.recent": "No conversations yet.",
  "empty.archived": "Nothing archived.",
  "empty.all": "Nothing here yet \u2014 start a conversation and it will appear in this inbox.",
  "action.close": "Close",
  "action.open": "Open conversation",
  "quick.title": "Quick switch",
  "quick.placeholder": "Search a project or a conversation",
  "quick.all": "All",
  "quick.empty": "Nothing matches.",
  "action.archive": "Archive",
  "action.unarchive": "Restore",
  "action.archiving": "Archiving\u2026",
  "action.showMore": "Show {count} more",
  "notice.archiveFailed": "Archive failed: {message}",
  "notice.unarchiveFailed": "Restore failed: {message}",
  "label.untitled": "Untitled",
  "label.working": "A conversation is running",
  "sidebar.toolbar": "Inbox",
  "sidebar.switchToList": "Workspace list",
  "sidebar.switchToInbox": "Inbox view",
  "sidebar.empty": "Nothing waiting.",
  "tab.all": "All",
  "tab.needs": "Needs you",
  "tab.working": "Running",
  "tab.done": "Done",
  "view.board": "Board",
  "view.list": "List",
  "view.projects": "Projects",
  "view.table": "Table",
  "view.keys": "Keys: 1\u20134 switch view \xB7 J/K move \xB7 Enter open \xB7 E archive \xB7 / search \xB7 P project \xB7 C collapse \xB7 Esc close \xB7 \u2318I hide",
  "tile.needs": "Needs you",
  "tile.working": "Running",
  "tile.unread": "Finished, unread",
  "tile.read": "Seen",
  "tile.clear": "Clear filter",
  "section.unread": "Finished \xB7 unread",
  "section.read": "Seen",
  "col.status": "Status",
  "col.project": "Project",
  "col.title": "Conversation",
  "col.agent": "Agent",
  "col.updated": "Updated",
  "col.model": "Model",
  "fold.collapse": "Collapse",
  "fold.expand": "Expand",
  "fold.collapseAll": "Collapse all",
  "fold.expandAll": "Expand all",
  "project.search": "Find project\u2026",
  "project.noMatch": "No project matches",
  "search.placeholder": "Search title, project, content\u2026",
  "subtitleTotal": "{total} conversations",
  "subtitleAttention": "{attention} waiting on you",
  "count.needs": "{count} waiting",
  "count.working": "{count} running",
  "count.unread": "{count} new",
  "tab.unread": "Finished \xB7 unread",
  "tab.read": "Seen",
  "project.none": "No project",
  "project.more": "+ {count} more",
  "project.moreCards": "Show {count} more projects",
  "status.failedShort": "Failed",
  "status.seen": "Seen",
  "agent.filter": "Agents",
  "agent.all": "All agents",
  "project.filter": "Projects",
  "project.all": "All projects",
  "agent.default": "Default",
  "board.empty": "Nothing here",
  "board.more": "Show {count} more",
  "status.failed": "Failed",
  "status.doneIn": "Done",
  "detail.close": "Close details",
  "detail.open": "Open",
  "detail.approve": "Approve",
  "detail.reject": "Reject",
  "detail.status": "Status",
  "detail.project": "Folder",
  "detail.agent": "Agent",
  "detail.sources": "Sources",
  "detail.tools": "Tools",
  "detail.sourcesValue": "{count} read",
  "detail.toolsValue": "{count} calls",
  "detail.whatItDid": "Recent steps",
  "detail.loading": "Loading\u2026",
  "detail.noSteps": "No steps recorded yet.",
  "detail.request": "Wants to run {tool}",
  "detail.approved": "You approved \u2013 continuing",
  "detail.rejected": "You rejected it",
  "detail.openToAnswer": "This one needs a written answer \u2014 open it to reply.",
  "toast.approved": "Approved \u201C{title}\u201D",
  "toast.rejected": "Rejected \u201C{title}\u201D",
  "toast.failed": "Could not answer: {message}",
  "detail.asked": "Last request",
  "detail.result": "Result",
  "detail.noReply": "No reply yet.",
  "detail.sent": "Sent: {text}",
  "continue.title": "Continue",
  "continue.hint": "Pick a suggestion or type, then approve to send it into this conversation.",
  "continue.hintRunning": "It is still running; the prompt waits for the current turn to finish.",
  "continue.placeholder": "What should it do next?",
  "continue.send": "Approve & send",
  "continue.sending": "Sending\u2026",
  "continue.ai": "From its reply",
  "suggest.agree": "Yes, go ahead.",
  "suggest.continue": "Continue where you left off.",
  "suggest.verify": "Double-check the result and run the relevant tests.",
  "suggest.commit": "Commit and push this work.",
  "suggest.summary": "Summarize in a few lines what you did and what is left.",
  "suggest.continueLabel": "Continue",
  "suggest.verifyLabel": "Verify",
  "suggest.commitLabel": "Commit & push",
  "suggest.summaryLabel": "Summarize",
  "toast.sent": "Sent to \u201C{title}\u201D",
  "toast.sendFailed": "Could not send: {message}",
  "md.copy": "Copy",
  "md.copied": "Copied",
  "md.code": "Code",
  "md.wrap": "Wrap lines",
  "md.unwrap": "Unwrap lines",
  "md.footnotes": "Footnotes",
  "task.new": "New task",
  "task.title": "New task",
  "task.hint": "Opens a new conversation with this prompt ready; press send to start it.",
  "task.label": "What should it do?",
  "task.placeholder": "e.g. Find every customer who hasn\u2019t logged in for 30 days",
  "task.project": "Project",
  "task.agent": "Agent",
  "task.start": "Start task",
  "task.cancel": "Cancel",
  "task.noProject": "No project yet \u2014 add one in the sidebar first."
};
var vi = {
  panel: "H\u1ED9p th\u01B0",
  title: "H\u1ED9p th\u01B0",
  subtitle: "{total} cu\u1ED9c tr\xF2 chuy\u1EC7n \xB7 {attention} \u0111ang ch\u1EDD b\u1EA1n",
  subtitleCalm: "{total} cu\u1ED9c tr\xF2 chuy\u1EC7n \xB7 kh\xF4ng c\xF3 g\xEC \u0111ang ch\u1EDD",
  loading: "\u0110ang t\u1EA3i danh s\xE1ch\u2026",
  "section.needs": "C\u1EA7n b\u1EA1n x\u1EED l\xFD",
  "section.working": "\u0110ang ch\u1EA1y",
  "section.recent": "G\u1EA7n \u0111\xE2y",
  "section.archived": "\u0110\xE3 l\u01B0u tr\u1EEF",
  "section.collapse": "Thu g\u1ECDn {section}",
  "section.expand": "M\u1EDF r\u1ED9ng {section}",
  "status.approval": "Ch\u1EDD duy\u1EC7t",
  "status.question": "Ch\u1EDD tr\u1EA3 l\u1EDDi",
  "status.planReview": "Duy\u1EC7t k\u1EBF ho\u1EA1ch",
  "status.needsYou": "C\u1EA7n b\u1EA1n",
  "status.working": "\u0110ang ch\u1EA1y",
  "status.workingFor": "\u0110ang ch\u1EA1y {duration}",
  "status.done": "V\u1EEBa xong",
  "status.ready": "Tr\u1ED1ng",
  "time.now": "v\u1EEBa xong",
  "time.seconds": "{value} gi\xE2y",
  "time.minutes": "{value} ph\xFAt",
  "time.hours": "{value} gi\u1EDD",
  "time.days": "{value} ng\xE0y",
  "empty.recent": "Ch\u01B0a c\xF3 cu\u1ED9c tr\xF2 chuy\u1EC7n n\xE0o.",
  "empty.archived": "Ch\u01B0a l\u01B0u tr\u1EEF g\xEC.",
  "empty.all": "Ch\u01B0a c\xF3 g\xEC \u1EDF \u0111\xE2y \u2014 b\u1EAFt \u0111\u1EA7u m\u1ED9t cu\u1ED9c tr\xF2 chuy\u1EC7n v\xE0 n\xF3 s\u1EBD xu\u1EA5t hi\u1EC7n trong h\u1ED9p th\u01B0 n\xE0y.",
  "action.close": "\u0110\xF3ng",
  "action.open": "M\u1EDF cu\u1ED9c tr\xF2 chuy\u1EC7n",
  "quick.title": "Chuy\u1EC3n nhanh",
  "quick.placeholder": "T\xECm d\u1EF1 \xE1n ho\u1EB7c cu\u1ED9c tr\xF2 chuy\u1EC7n",
  "quick.all": "T\u1EA5t c\u1EA3",
  "quick.empty": "Kh\xF4ng c\xF3 k\u1EBFt qu\u1EA3.",
  "action.archive": "L\u01B0u tr\u1EEF",
  "action.unarchive": "Kh\xF4i ph\u1EE5c",
  "action.archiving": "\u0110ang l\u01B0u tr\u1EEF\u2026",
  "action.showMore": "Hi\u1EC7n th\xEAm {count}",
  "notice.archiveFailed": "L\u01B0u tr\u1EEF th\u1EA5t b\u1EA1i: {message}",
  "notice.unarchiveFailed": "Kh\xF4i ph\u1EE5c th\u1EA5t b\u1EA1i: {message}",
  "label.untitled": "Ch\u01B0a \u0111\u1EB7t t\xEAn",
  "label.working": "M\u1ED9t cu\u1ED9c tr\xF2 chuy\u1EC7n \u0111ang ch\u1EA1y",
  "sidebar.toolbar": "H\u1ED9p th\u01B0",
  "sidebar.switchToList": "Danh s\xE1ch",
  "sidebar.switchToInbox": "H\u1ED9p th\u01B0",
  "sidebar.empty": "Kh\xF4ng c\xF3 g\xEC \u0111ang ch\u1EDD.",
  "tab.all": "T\u1EA5t c\u1EA3",
  "tab.needs": "C\u1EA7n b\u1EA1n",
  "tab.working": "\u0110ang ch\u1EA1y",
  "tab.done": "Xong",
  "view.board": "B\u1EA3ng",
  "view.list": "Danh s\xE1ch",
  "view.projects": "D\u1EF1 \xE1n",
  "view.table": "B\u1EA3ng g\u1ECDn",
  "view.keys": "Ph\xEDm: 1\u20134 \u0111\u1ED5i ki\u1EC3u xem \xB7 J/K l\xEAn xu\u1ED1ng \xB7 Enter m\u1EDF \xB7 E l\u01B0u tr\u1EEF \xB7 / t\xECm \xB7 P d\u1EF1 \xE1n \xB7 C thu g\u1ECDn \xB7 Esc \u0111\xF3ng \xB7 \u2318I \u1EA9n",
  "tile.needs": "C\u1EA7n b\u1EA1n x\u1EED l\xFD",
  "tile.working": "\u0110ang ch\u1EA1y",
  "tile.unread": "Xong, ch\u01B0a \u0111\u1ECDc",
  "tile.read": "\u0110\xE3 xem",
  "tile.clear": "B\u1ECF l\u1ECDc",
  "section.unread": "Xong \xB7 ch\u01B0a \u0111\u1ECDc",
  "section.read": "\u0110\xE3 xem",
  "col.status": "Tr\u1EA1ng th\xE1i",
  "col.project": "D\u1EF1 \xE1n",
  "col.title": "Cu\u1ED9c tr\xF2 chuy\u1EC7n",
  "col.agent": "Agent",
  "col.updated": "C\u1EADp nh\u1EADt",
  "col.model": "Model",
  "fold.collapse": "Thu g\u1ECDn",
  "fold.expand": "M\u1EDF r\u1ED9ng",
  "fold.collapseAll": "Thu g\u1ECDn h\u1EBFt",
  "fold.expandAll": "M\u1EDF h\u1EBFt",
  "project.search": "T\xECm d\u1EF1 \xE1n\u2026",
  "project.noMatch": "Kh\xF4ng c\xF3 d\u1EF1 \xE1n kh\u1EDBp",
  "search.placeholder": "T\xECm theo ti\xEAu \u0111\u1EC1, d\u1EF1 \xE1n, n\u1ED9i dung\u2026",
  "subtitleTotal": "{total} cu\u1ED9c tr\xF2 chuy\u1EC7n",
  "subtitleAttention": "{attention} vi\u1EC7c ch\u1EDD b\u1EA1n",
  "count.needs": "{count} ch\u1EDD",
  "count.working": "{count} ch\u1EA1y",
  "count.unread": "{count} m\u1EDBi",
  "tab.unread": "Xong \xB7 ch\u01B0a \u0111\u1ECDc",
  "tab.read": "\u0110\xE3 xem",
  "project.none": "Kh\xF4ng d\u1EF1 \xE1n",
  "project.more": "+ {count} phi\xEAn kh\xE1c",
  "project.moreCards": "Xem th\xEAm {count} d\u1EF1 \xE1n",
  "status.failedShort": "L\u1ED7i",
  "status.seen": "\u0110\xE3 xem",
  "agent.filter": "Agent",
  "agent.all": "M\u1ECDi agent",
  "project.filter": "D\u1EF1 \xE1n",
  "project.all": "M\u1ECDi d\u1EF1 \xE1n",
  "agent.default": "M\u1EB7c \u0111\u1ECBnh",
  "board.empty": "Ch\u01B0a c\xF3 g\xEC",
  "board.more": "Xem th\xEAm {count}",
  "status.failed": "L\u1ED7i",
  "status.doneIn": "Xong",
  "detail.close": "\u0110\xF3ng chi ti\u1EBFt",
  "detail.open": "M\u1EDF",
  "detail.approve": "Duy\u1EC7t",
  "detail.reject": "T\u1EEB ch\u1ED1i",
  "detail.status": "Tr\u1EA1ng th\xE1i",
  "detail.project": "Th\u01B0 m\u1EE5c",
  "detail.agent": "Agent",
  "detail.sources": "Ngu\u1ED3n",
  "detail.tools": "C\xF4ng c\u1EE5",
  "detail.sourcesValue": "\u0110\xE3 \u0111\u1ECDc {count}",
  "detail.toolsValue": "{count} l\u1EA7n g\u1ECDi",
  "detail.whatItDid": "C\xE1c b\u01B0\u1EDBc g\u1EA7n nh\u1EA5t",
  "detail.loading": "\u0110ang t\u1EA3i\u2026",
  "detail.noSteps": "Ch\u01B0a ghi nh\u1EADn b\u01B0\u1EDBc n\xE0o.",
  "detail.request": "Mu\u1ED1n ch\u1EA1y {tool}",
  "detail.approved": "B\u1EA1n \u0111\xE3 duy\u1EC7t \u2013 \u0111ang ch\u1EA1y ti\u1EBFp",
  "detail.rejected": "B\u1EA1n \u0111\xE3 t\u1EEB ch\u1ED1i",
  "detail.openToAnswer": "Vi\u1EC7c n\xE0y c\u1EA7n tr\u1EA3 l\u1EDDi b\u1EB1ng ch\u1EEF \u2014 m\u1EDF ra \u0111\u1EC3 tr\u1EA3 l\u1EDDi.",
  "toast.approved": "\u0110\xE3 duy\u1EC7t \u201C{title}\u201D",
  "toast.rejected": "\u0110\xE3 t\u1EEB ch\u1ED1i \u201C{title}\u201D",
  "toast.failed": "Kh\xF4ng tr\u1EA3 l\u1EDDi \u0111\u01B0\u1EE3c: {message}",
  "detail.asked": "Y\xEAu c\u1EA7u g\u1EA7n nh\u1EA5t",
  "detail.result": "K\u1EBFt qu\u1EA3",
  "detail.noReply": "Ch\u01B0a c\xF3 ph\u1EA3n h\u1ED3i.",
  "detail.sent": "\u0110\xE3 g\u1EEDi: {text}",
  "continue.title": "L\xE0m ti\u1EBFp",
  "continue.hint": "Ch\u1ECDn m\u1ED9t g\u1EE3i \xFD ho\u1EB7c t\u1EF1 g\xF5, r\u1ED3i b\u1EA5m duy\u1EC7t \u0111\u1EC3 g\u1EEDi v\xE0o cu\u1ED9c tr\xF2 chuy\u1EC7n n\xE0y.",
  "continue.hintRunning": "Vi\u1EC7c n\xE0y \u0111ang ch\u1EA1y; l\u1EDDi nh\u1EAFn s\u1EBD ch\u1EDD l\u01B0\u1EE3t hi\u1EC7n t\u1EA1i xong r\u1ED3i m\u1EDBi ch\u1EA1y.",
  "continue.placeholder": "Mu\u1ED1n n\xF3 l\xE0m g\xEC ti\u1EBFp?",
  "continue.send": "Duy\u1EC7t & g\u1EEDi",
  "continue.sending": "\u0110ang g\u1EEDi\u2026",
  "continue.ai": "T\u1EEB ph\u1EA3n h\u1ED3i c\u1EE7a AI",
  "suggest.agree": "\u0110\u1ED3ng \xFD, l\xE0m \u0111i.",
  "suggest.continue": "L\xE0m ti\u1EBFp ph\u1EA7n \u0111ang d\u1EDF.",
  "suggest.verify": "Ki\u1EC3m tra l\u1EA1i k\u1EBFt qu\u1EA3 v\xE0 ch\u1EA1y test li\xEAn quan.",
  "suggest.commit": "Commit v\xE0 push ph\u1EA7n vi\u1EC7c n\xE0y.",
  "suggest.summary": "T\xF3m t\u1EAFt v\xE0i d\xF2ng: \u0111\xE3 l\xE0m g\xEC, c\xF2n l\u1EA1i g\xEC.",
  "suggest.continueLabel": "L\xE0m ti\u1EBFp",
  "suggest.verifyLabel": "Ki\u1EC3m tra l\u1EA1i",
  "suggest.commitLabel": "Commit & push",
  "suggest.summaryLabel": "T\xF3m t\u1EAFt",
  "toast.sent": "\u0110\xE3 g\u1EEDi v\xE0o \u201C{title}\u201D",
  "toast.sendFailed": "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c: {message}",
  "md.copy": "Sao ch\xE9p",
  "md.copied": "\u0110\xE3 ch\xE9p",
  "md.code": "M\xE3",
  "md.wrap": "Xu\u1ED1ng d\xF2ng",
  "md.unwrap": "B\u1ECF xu\u1ED1ng d\xF2ng",
  "md.footnotes": "Ch\xFA th\xEDch",
  "task.new": "Vi\u1EC7c m\u1EDBi",
  "task.title": "Vi\u1EC7c m\u1EDBi",
  "task.hint": "M\u1EDF m\u1ED9t cu\u1ED9c tr\xF2 chuy\u1EC7n m\u1EDBi v\u1EDBi n\u1ED9i dung n\xE0y s\u1EB5n trong \xF4 nh\u1EADp; b\u1EA5m g\u1EEDi \u0111\u1EC3 b\u1EAFt \u0111\u1EA7u.",
  "task.label": "C\u1EA7n l\xE0m g\xEC?",
  "task.placeholder": "VD: T\xECm m\u1ECDi kh\xE1ch ch\u01B0a \u0111\u0103ng nh\u1EADp trong 30 ng\xE0y",
  "task.project": "D\u1EF1 \xE1n",
  "task.agent": "Agent",
  "task.start": "B\u1EAFt \u0111\u1EA7u",
  "task.cancel": "H\u1EE7y",
  "task.noProject": "Ch\u01B0a c\xF3 d\u1EF1 \xE1n \u2014 h\xE3y th\xEAm m\u1ED9t d\u1EF1 \xE1n \u1EDF thanh b\xEAn tr\u01B0\u1EDBc."
};
var zh = {
  panel: "\u6536\u4EF6\u7BB1",
  title: "\u6536\u4EF6\u7BB1",
  subtitle: "{total} \u4E2A\u4F1A\u8BDD \xB7 {attention} \u4E2A\u7B49\u5F85\u4F60\u5904\u7406",
  subtitleCalm: "{total} \u4E2A\u4F1A\u8BDD \xB7 \u6682\u65E0\u7B49\u5F85\u5904\u7406",
  loading: "\u6B63\u5728\u52A0\u8F7D\u4F1A\u8BDD\u2026",
  "section.needs": "\u9700\u8981\u4F60\u5904\u7406",
  "section.working": "\u8FD0\u884C\u4E2D",
  "section.recent": "\u6700\u8FD1",
  "section.archived": "\u5DF2\u5F52\u6863",
  "section.collapse": "\u6298\u53E0{section}",
  "section.expand": "\u5C55\u5F00{section}",
  "status.approval": "\u7B49\u5F85\u6279\u51C6",
  "status.question": "\u7B49\u5F85\u56DE\u7B54",
  "status.planReview": "\u8BA1\u5212\u5F85\u5BA1",
  "status.needsYou": "\u9700\u8981\u4F60",
  "status.working": "\u8FD0\u884C\u4E2D",
  "status.workingFor": "\u5DF2\u8FD0\u884C {duration}",
  "status.done": "\u521A\u5B8C\u6210",
  "status.ready": "\u7A7A\u95F2",
  "time.now": "\u521A\u521A",
  "time.seconds": "{value} \u79D2",
  "time.minutes": "{value} \u5206\u949F",
  "time.hours": "{value} \u5C0F\u65F6",
  "time.days": "{value} \u5929",
  "empty.recent": "\u8FD8\u6CA1\u6709\u4F1A\u8BDD\u3002",
  "empty.archived": "\u6CA1\u6709\u5DF2\u5F52\u6863\u7684\u4F1A\u8BDD\u3002",
  "empty.all": "\u8FD9\u91CC\u8FD8\u662F\u7A7A\u7684\u2014\u2014\u5F00\u59CB\u4E00\u4E2A\u4F1A\u8BDD\uFF0C\u5B83\u5C31\u4F1A\u51FA\u73B0\u5728\u8FD9\u4E2A\u6536\u4EF6\u7BB1\u91CC\u3002",
  "action.close": "\u5173\u95ED",
  "action.open": "\u6253\u5F00\u4F1A\u8BDD",
  "quick.title": "\u5FEB\u901F\u5207\u6362",
  "quick.placeholder": "\u641C\u7D22\u9879\u76EE\u6216\u4F1A\u8BDD",
  "quick.all": "\u5168\u90E8",
  "quick.empty": "\u6CA1\u6709\u5339\u914D\u9879\u3002",
  "action.archive": "\u5F52\u6863",
  "action.unarchive": "\u6062\u590D",
  "action.archiving": "\u6B63\u5728\u5F52\u6863\u2026",
  "action.showMore": "\u518D\u663E\u793A {count} \u4E2A",
  "notice.archiveFailed": "\u5F52\u6863\u5931\u8D25\uFF1A{message}",
  "notice.unarchiveFailed": "\u6062\u590D\u5931\u8D25\uFF1A{message}",
  "label.untitled": "\u672A\u547D\u540D",
  "label.working": "\u6709\u4F1A\u8BDD\u6B63\u5728\u8FD0\u884C",
  "sidebar.toolbar": "\u6536\u4EF6\u7BB1",
  "sidebar.switchToList": "\u5DE5\u4F5C\u533A\u5217\u8868",
  "sidebar.switchToInbox": "\u6536\u4EF6\u7BB1\u89C6\u56FE",
  "sidebar.empty": "\u6CA1\u6709\u5F85\u5904\u7406\u9879\u3002",
  "tab.all": "\u5168\u90E8",
  "tab.needs": "\u9700\u8981\u4F60",
  "tab.working": "\u8FD0\u884C\u4E2D",
  "tab.done": "\u5DF2\u5B8C\u6210",
  "view.board": "\u770B\u677F",
  "view.list": "\u5217\u8868",
  "view.projects": "\u9879\u76EE",
  "view.table": "\u8868\u683C",
  "view.keys": "\u6309\u952E\uFF1A1\u20134 \u5207\u6362\u89C6\u56FE \xB7 J/K \u79FB\u52A8 \xB7 Enter \u6253\u5F00 \xB7 E \u5F52\u6863 \xB7 / \u641C\u7D22 \xB7 P \u9879\u76EE \xB7 C \u6298\u53E0 \xB7 Esc \u5173\u95ED \xB7 \u2318I \u9690\u85CF",
  "tile.needs": "\u9700\u8981\u4F60",
  "tile.working": "\u8FD0\u884C\u4E2D",
  "tile.unread": "\u5DF2\u5B8C\u6210\u672A\u8BFB",
  "tile.read": "\u5DF2\u67E5\u770B",
  "tile.clear": "\u6E05\u9664\u7B5B\u9009",
  "section.unread": "\u5DF2\u5B8C\u6210 \xB7 \u672A\u8BFB",
  "section.read": "\u5DF2\u67E5\u770B",
  "col.status": "\u72B6\u6001",
  "col.project": "\u9879\u76EE",
  "col.title": "\u4F1A\u8BDD",
  "col.agent": "\u4EE3\u7406",
  "col.updated": "\u66F4\u65B0",
  "col.model": "\u6A21\u578B",
  "fold.collapse": "\u6298\u53E0",
  "fold.expand": "\u5C55\u5F00",
  "fold.collapseAll": "\u5168\u90E8\u6298\u53E0",
  "fold.expandAll": "\u5168\u90E8\u5C55\u5F00",
  "project.search": "\u67E5\u627E\u9879\u76EE\u2026",
  "project.noMatch": "\u6CA1\u6709\u5339\u914D\u7684\u9879\u76EE",
  "search.placeholder": "\u641C\u7D22\u6807\u9898\u3001\u9879\u76EE\u3001\u5185\u5BB9\u2026",
  "subtitleTotal": "{total} \u4E2A\u4F1A\u8BDD",
  "subtitleAttention": "{attention} \u4E2A\u7B49\u5F85\u4F60\u5904\u7406",
  "count.needs": "{count} \u7B49\u5F85",
  "count.working": "{count} \u8FD0\u884C",
  "count.unread": "{count} \u65B0",
  "tab.unread": "\u5DF2\u5B8C\u6210 \xB7 \u672A\u8BFB",
  "tab.read": "\u5DF2\u67E5\u770B",
  "project.none": "\u65E0\u9879\u76EE",
  "project.more": "+ \u53E6\u5916 {count} \u4E2A",
  "project.moreCards": "\u518D\u663E\u793A {count} \u4E2A\u9879\u76EE",
  "status.failedShort": "\u5931\u8D25",
  "status.seen": "\u5DF2\u67E5\u770B",
  "agent.filter": "\u667A\u80FD\u4F53",
  "agent.all": "\u6240\u6709\u667A\u80FD\u4F53",
  "project.filter": "\u9879\u76EE",
  "project.all": "\u6240\u6709\u9879\u76EE",
  "agent.default": "\u9ED8\u8BA4",
  "board.empty": "\u6682\u65E0\u5185\u5BB9",
  "board.more": "\u518D\u663E\u793A {count} \u9879",
  "status.failed": "\u5931\u8D25",
  "status.doneIn": "\u5DF2\u5B8C\u6210",
  "detail.close": "\u5173\u95ED\u8BE6\u60C5",
  "detail.open": "\u6253\u5F00",
  "detail.approve": "\u6279\u51C6",
  "detail.reject": "\u62D2\u7EDD",
  "detail.status": "\u72B6\u6001",
  "detail.project": "\u6587\u4EF6\u5939",
  "detail.agent": "\u667A\u80FD\u4F53",
  "detail.sources": "\u6765\u6E90",
  "detail.tools": "\u5DE5\u5177",
  "detail.sourcesValue": "\u5DF2\u8BFB {count}",
  "detail.toolsValue": "\u8C03\u7528 {count} \u6B21",
  "detail.whatItDid": "\u6700\u8FD1\u6B65\u9AA4",
  "detail.loading": "\u52A0\u8F7D\u4E2D\u2026",
  "detail.noSteps": "\u5C1A\u672A\u8BB0\u5F55\u4EFB\u4F55\u6B65\u9AA4\u3002",
  "detail.request": "\u8BF7\u6C42\u8FD0\u884C {tool}",
  "detail.approved": "\u4F60\u5DF2\u6279\u51C6\u2014\u2014\u7EE7\u7EED\u8FD0\u884C",
  "detail.rejected": "\u4F60\u5DF2\u62D2\u7EDD",
  "detail.openToAnswer": "\u8FD9\u9879\u9700\u8981\u6587\u5B57\u56DE\u7B54\u2014\u2014\u6253\u5F00\u540E\u56DE\u590D\u3002",
  "toast.approved": "\u5DF2\u6279\u51C6\u201C{title}\u201D",
  "toast.rejected": "\u5DF2\u62D2\u7EDD\u201C{title}\u201D",
  "toast.failed": "\u65E0\u6CD5\u56DE\u5E94:{message}",
  "detail.asked": "\u6700\u8FD1\u8BF7\u6C42",
  "detail.result": "\u7ED3\u679C",
  "detail.noReply": "\u6682\u65E0\u56DE\u590D\u3002",
  "detail.sent": "\u5DF2\u53D1\u9001:{text}",
  "continue.title": "\u7EE7\u7EED",
  "continue.hint": "\u9009\u62E9\u4E00\u6761\u5EFA\u8BAE\u6216\u81EA\u884C\u8F93\u5165,\u6279\u51C6\u540E\u53D1\u9001\u5230\u8FD9\u4E2A\u5BF9\u8BDD\u3002",
  "continue.hintRunning": "\u4ECD\u5728\u8FD0\u884C;\u63D0\u793A\u4F1A\u5728\u5F53\u524D\u8F6E\u6B21\u7ED3\u675F\u540E\u6267\u884C\u3002",
  "continue.placeholder": "\u63A5\u4E0B\u6765\u8BA9\u5B83\u505A\u4EC0\u4E48?",
  "continue.send": "\u6279\u51C6\u5E76\u53D1\u9001",
  "continue.sending": "\u53D1\u9001\u4E2D\u2026",
  "continue.ai": "\u6765\u81EA\u5B83\u7684\u56DE\u590D",
  "suggest.agree": "\u597D\u7684,\u7EE7\u7EED\u505A\u5427\u3002",
  "suggest.continue": "\u4ECE\u4E0A\u6B21\u505C\u4E0B\u7684\u5730\u65B9\u7EE7\u7EED\u3002",
  "suggest.verify": "\u590D\u67E5\u7ED3\u679C\u5E76\u8FD0\u884C\u76F8\u5173\u6D4B\u8BD5\u3002",
  "suggest.commit": "\u63D0\u4EA4\u5E76\u63A8\u9001\u8FD9\u90E8\u5206\u5DE5\u4F5C\u3002",
  "suggest.summary": "\u7528\u51E0\u884C\u603B\u7ED3\u505A\u4E86\u4EC0\u4E48\u3001\u8FD8\u5269\u4EC0\u4E48\u3002",
  "suggest.continueLabel": "\u7EE7\u7EED",
  "suggest.verifyLabel": "\u590D\u67E5",
  "suggest.commitLabel": "\u63D0\u4EA4\u5E76\u63A8\u9001",
  "suggest.summaryLabel": "\u603B\u7ED3",
  "toast.sent": "\u5DF2\u53D1\u9001\u5230\u201C{title}\u201D",
  "toast.sendFailed": "\u65E0\u6CD5\u53D1\u9001:{message}",
  "md.copy": "\u590D\u5236",
  "md.copied": "\u5DF2\u590D\u5236",
  "md.code": "\u4EE3\u7801",
  "md.wrap": "\u81EA\u52A8\u6362\u884C",
  "md.unwrap": "\u53D6\u6D88\u6362\u884C",
  "md.footnotes": "\u811A\u6CE8",
  "task.new": "\u65B0\u4EFB\u52A1",
  "task.title": "\u65B0\u4EFB\u52A1",
  "task.hint": "\u5C06\u6253\u5F00\u4E00\u4E2A\u5DF2\u586B\u597D\u6B64\u63D0\u793A\u7684\u65B0\u5BF9\u8BDD;\u70B9\u51FB\u53D1\u9001\u5373\u53EF\u5F00\u59CB\u3002",
  "task.label": "\u8981\u505A\u4EC0\u4E48?",
  "task.placeholder": "\u4F8B\u5982:\u627E\u51FA 30 \u5929\u672A\u767B\u5F55\u7684\u6240\u6709\u5BA2\u6237",
  "task.project": "\u9879\u76EE",
  "task.agent": "\u667A\u80FD\u4F53",
  "task.start": "\u5F00\u59CB\u4EFB\u52A1",
  "task.cancel": "\u53D6\u6D88",
  "task.noProject": "\u8FD8\u6CA1\u6709\u9879\u76EE\u2014\u2014\u8BF7\u5148\u5728\u4FA7\u8FB9\u680F\u6DFB\u52A0\u3002"
};

// src/client.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var name = "session-inbox:client";
var inject = ["slots", "locale", "sessions", "workspaces", "uiWorkspace"];
var PANEL_ID = "inbox";
var NS = "session-inbox";
var dictionaries = { en, vi, zh };
var PAGE = { recent: 30, archived: 20 };
var PAGE_STEP = 30;
var RUN_CLOCK = createRunClock();
var quickVersion = 0;
var quickListeners = /* @__PURE__ */ new Set();
function requestQuickSwitch() {
  quickVersion += 1;
  for (const notify of quickListeners) notify();
}
function useQuickSwitchRequest(handler) {
  const saved = (0, import_react.useRef)(handler);
  saved.current = handler;
  (0, import_react.useEffect)(() => {
    const notify = () => {
      saved.current();
    };
    quickListeners.add(notify);
    return () => {
      quickListeners.delete(notify);
    };
  }, []);
}
function quickEntries({ useSessions, useWorkspaces, t }) {
  const sessions = useSessions((state) => state);
  const workspaces = useWorkspaces((state) => state);
  return (0, import_react.useMemo)(() => {
    const workspaceOf = /* @__PURE__ */ new Map();
    for (const item of workspaces?.items ?? []) {
      for (const id of item.sessionIds) workspaceOf.set(id, item);
    }
    const rows = [];
    const projects = /* @__PURE__ */ new Map();
    for (const id of sessions?.ids ?? []) {
      const summary = sessions.byId[id];
      if (summary === void 0 || summary.blank === true) continue;
      if (summary.parentId !== void 0 || summary.origin === "subagent") continue;
      const workspace = workspaceOf.get(id);
      const folder = folderName(summary.cwd) ?? folderName(workspace?.path);
      const project = workspace?.title ?? folder ?? t("label.untitled");
      projects.set(project, (projects.get(project) ?? 0) + 1);
      rows.push({
        id,
        title: summary.title || summary.displayTitle || t("label.untitled"),
        project,
        updatedAt: summary.updatedAt ?? 0
      });
    }
    rows.sort((left, right) => right.updatedAt - left.updatedAt);
    return {
      rows,
      projects: [...projects.entries()].sort((left, right) => right[1] - left[1])
    };
  }, [sessions, workspaces, t]);
}
function QuickSwitcher({ open, onClose, useSessions, useWorkspaces, openSession, t }) {
  const { rows, projects } = quickEntries({ useSessions, useWorkspaces, t });
  const [query, setQuery] = (0, import_react.useState)("");
  const [project, setProject] = (0, import_react.useState)(void 0);
  const [active, setActive] = (0, import_react.useState)(0);
  const inputRef = (0, import_react.useRef)(null);
  const filtered = (0, import_react.useMemo)(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (project !== void 0 && row.project !== project) return false;
      if (needle === "") return true;
      return row.title.toLowerCase().includes(needle) || projectMatchScore(row.project, needle) > 0;
    }).slice(0, 80);
  }, [rows, query, project]);
  (0, import_react.useEffect)(() => {
    if (!open) return;
    setQuery("");
    setProject(void 0);
    setActive(0);
    const fine = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: fine)").matches;
    if (fine) inputRef.current?.focus();
  }, [open]);
  (0, import_react.useEffect)(() => {
    if (!open) return;
    const onKey = (event) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((index) => Math.min(filtered.length - 1, index + 1));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((index) => Math.max(0, index - 1));
      }
      if (event.key === "Enter") {
        const row = filtered[Math.max(0, Math.min(filtered.length - 1, active))];
        if (row !== void 0) {
          onClose();
          openSession(row.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [open, filtered, active, onClose, openSession]);
  if (!open || typeof document === "undefined") return null;
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siQuick", role: "dialog", "aria-modal": "true", "aria-label": t("quick.title"), onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siQuickSheet", onClick: (event) => {
      event.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siQuickHead", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            ref: inputRef,
            className: "siQuickInput",
            type: "text",
            inputMode: "search",
            enterKeyHint: "search",
            autoComplete: "off",
            spellCheck: false,
            value: query,
            placeholder: t("quick.placeholder"),
            "aria-label": t("quick.placeholder"),
            onChange: (event) => {
              setQuery(event.target.value);
              setActive(0);
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siQuickClose", onClick: onClose, "aria-label": t("action.close"), children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siQuickProjects", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            className: "siQuickChip",
            "data-on": project === void 0 ? "true" : "false",
            onClick: () => {
              setProject(void 0);
              setActive(0);
            },
            children: t("quick.all")
          }
        ),
        searchProjects(projects.map(([id, count]) => ({ id, count })), query).map(({ id: name2, count }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "siQuickChip",
            "data-on": project === name2 ? "true" : "false",
            onClick: () => {
              setProject((current) => current === name2 ? void 0 : name2);
              setActive(0);
            },
            children: [
              name2,
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siQuickCount", children: count })
            ]
          },
          name2
        ))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siQuickList", role: "listbox", "aria-label": t("quick.title"), children: [
        filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siQuickEmpty", children: t("quick.empty") }),
        filtered.map((row, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "siQuickItem",
            role: "option",
            "aria-selected": index === active,
            "data-active": index === active ? "true" : "false",
            onMouseEnter: () => {
              setActive(index);
            },
            onClick: () => {
              onClose();
              openSession(row.id);
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siQuickItemTitle", children: row.title }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siQuickItemMeta", children: row.project })
            ]
          },
          row.id
        ))
      ] })
    ] }) }),
    document.body
  );
}
function QuickSwitchFooter(props) {
  const [open, setOpen] = (0, import_react.useState)(false);
  const show = (0, import_react.useCallback)(() => {
    setOpen(true);
  }, []);
  useQuickSwitchRequest(show);
  (0, import_react.useEffect)(() => {
    const onKey = (event) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      show();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);
  const { t } = props;
  const owns = typeof props.useSessions === "function" && typeof props.useWorkspaces === "function";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "siQuickTrigger",
        "aria-label": t("quick.title"),
        title: t("quick.title"),
        onClick: () => {
          setOpen(true);
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SwitchIcon, {}),
          props.wide === true && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siQuickTriggerLabel", children: t("quick.title") })
        ]
      }
    ),
    owns && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      QuickSwitcher,
      {
        open,
        onClose: () => {
          setOpen(false);
        },
        useSessions: props.useSessions,
        useWorkspaces: props.useWorkspaces,
        openSession: props.openSession,
        t
      }
    )
  ] });
}
function SwitchIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 8h13l-3-3M20 16H7l3 3", strokeLinecap: "round", strokeLinejoin: "round" }) });
}
function InboxIcon({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M22 12h-6l-2 3h-4l-2-3H2" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" })
      ]
    }
  );
}
function useNow(intervalMs) {
  const [now, setNow] = (0, import_react.useState)(() => Date.now());
  (0, import_react.useEffect)(() => {
    setNow(Date.now());
    const timer = setInterval(() => {
      setNow(Date.now());
    }, intervalMs);
    return () => {
      clearInterval(timer);
    };
  }, [intervalMs]);
  return now;
}
function useInboxProjection({ useSessions, useSessionStatus, useWorkspaces }) {
  const list = useSessions?.((state) => state);
  const statuses = useSessionStatus?.((state) => state);
  const workspaces = useWorkspaces?.((state) => state);
  const activeCount = (0, import_react.useMemo)(() => {
    let count = 0;
    for (const id of list?.ids ?? []) {
      const status = statuses?.get?.(id) ?? statuses?.[id];
      if (status?.running === true || status?.pendingInteraction !== void 0) count += 1;
    }
    return count;
  }, [list, statuses]);
  const now = useNow(activeCount > 0 ? 1e3 : 3e4);
  const workspaceIndex = (0, import_react.useMemo)(() => {
    const index = /* @__PURE__ */ new Map();
    for (const item of workspaces?.items ?? []) {
      for (const id of item.sessionIds ?? []) index.set(id, item);
    }
    return index;
  }, [workspaces]);
  const workspaceOf = (0, import_react.useCallback)((summary, id) => {
    const workspace = workspaceIndex.get(id);
    return {
      title: workspace?.title,
      folder: folderName(summary.cwd) ?? folderName(workspace?.path)
    };
  }, [workspaceIndex]);
  const archived = (0, import_react.useMemo)(() => new Set(workspaces?.archivedSessionIds ?? []), [workspaces]);
  const inbox = (0, import_react.useMemo)(
    () => buildInbox({ list, statuses, archived, startedAt: RUN_CLOCK.starts, now, workspaceOf }),
    [list, statuses, archived, now, workspaceOf]
  );
  const workingKey = inbox.sections.working.map((row) => row.id).join(",");
  (0, import_react.useEffect)(() => {
    trackRunStarts(RUN_CLOCK, inbox.sections.working, Date.now());
  }, [workingKey]);
  return { inbox, now };
}
function elapsedLabel(ms, t) {
  const seconds = Math.max(0, Math.floor(ms / 1e3));
  if (seconds < 60) return t("time.seconds", { value: seconds });
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t("time.minutes", { value: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("time.hours", { value: hours });
  return t("time.days", { value: Math.floor(hours / 24) });
}
function ageLabel(ms, t) {
  return ms < 6e4 ? t("time.now") : elapsedLabel(ms, t);
}
function messageOf(cause) {
  if (cause instanceof Error && cause.message !== "") return cause.message;
  return String(cause);
}
function statusText(row, now, t) {
  if (row.state === "needs") return t(pendingKey(row.pendingKind));
  if (row.state === "working") {
    return row.startedAt === void 0 ? t("status.working") : t("status.workingFor", { duration: elapsedLabel(Math.max(0, now - row.startedAt), t) });
  }
  if (row.state === "done" && !row.archived) return t("status.done");
  return ageLabel(row.ageMs, t);
}
function StatusCell({ row, now, t }) {
  const text = statusText(row, now, t);
  if (row.state === "needs" || row.state === "done" || row.state === "working") {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siStatus", "data-state": row.state, role: row.state === "working" ? "status" : void 0, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siDot", "data-pulse": row.state === "working" ? "true" : "false", "aria-hidden": "true" }),
      text
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStatus", children: text });
}
function InboxRow({ row, now, t, busy, onOpen, onArchive, onUnarchive }) {
  const title = row.title ?? t("label.untitled");
  const context = [row.workspaceTitle, row.folder].filter((part, index, list) => part !== void 0 && list.indexOf(part) === index).join(" \xB7 ");
  const unread = !row.archived && (row.state === "done" || row.state === "needs");
  const label = `${title} \u2014 ${statusText(row, now, t)}`;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siRow", "data-state": row.state, "data-archived": row.archived ? "true" : "false", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "siOpen",
        "data-si-row-open": "",
        "aria-label": `${t("action.open")}: ${title}`,
        title: label,
        disabled: row.archived,
        onClick: () => {
          onOpen(row.id);
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siTopLine", children: context !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siWorkspace", children: context }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siTitleLine", "data-unread": unread ? "true" : "false", "data-muted": unread ? "false" : "true", children: title })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siSide", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusCell, { row, now, t }),
      row.archived && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siAction", disabled: busy, onClick: () => {
        onUnarchive(row.id);
      }, children: t("action.unarchive") }),
      !row.archived && row.state !== "working" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siAction", disabled: busy, onClick: () => {
        onArchive(row.id);
      }, children: busy ? t("action.archiving") : t("action.archive") })
    ] })
  ] });
}
function SectionHead({ label, count, collapsible, collapsed, onToggle, t }) {
  if (!collapsible) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siSectionHead", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siSectionLabel", children: label }),
      count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siSectionCount", children: count })
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "button",
    {
      type: "button",
      className: "siSectionToggle",
      "aria-expanded": !collapsed,
      "aria-label": collapsed ? t("section.expand", { section: label }) : t("section.collapse", { section: label }),
      onClick: onToggle,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siSectionLabel", children: label }),
        count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siSectionCount", children: count }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "svg",
          {
            className: "siChevron",
            "data-collapsed": collapsed ? "true" : "false",
            width: "12",
            height: "12",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round",
            "aria-hidden": "true",
            children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m6 9 6 6 6-6" })
          }
        )
      ]
    }
  );
}
var DETAILS_ROUTE = "api/session-inbox.details";
var DETAIL_RECENT = 30;
var DONE_PAGE = 12;
var DETAILS = /* @__PURE__ */ new Map();
var PREF_VIEW = "dsh-session-inbox:view";
function readPref(key) {
  try {
    return globalThis.localStorage?.getItem(key) ?? void 0;
  } catch {
    return void 0;
  }
}
function writePref(key, value) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
  }
}
var PREF_FOLDS = "dsh-session-inbox:folds";
function useFolds() {
  const [folds, setFolds] = (0, import_react.useState)(() => {
    try {
      const parsed = JSON.parse(readPref(PREF_FOLDS) ?? "{}");
      return parsed !== null && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  });
  const save = (0, import_react.useCallback)((next) => {
    writePref(PREF_FOLDS, JSON.stringify(next));
    return next;
  }, []);
  const toggle = (0, import_react.useCallback)((scope, id) => {
    setFolds((current) => save({ ...current, [scope]: { ...current[scope], [id]: !current[scope]?.[id] } }));
  }, [save]);
  const setMany = (0, import_react.useCallback)((scope, ids, folded) => {
    setFolds((current) => save({ ...current, [scope]: Object.fromEntries(ids.map((id) => [id, folded])) }));
  }, [save]);
  return [folds, toggle, setMany];
}
function Chevron({ folded }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { className: "siFoldChevron", "data-folded": folded ? "true" : "false", width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m6 9 6 6 6-6" }) });
}
var INFLIGHT = /* @__PURE__ */ new Set();
var lastFetchAt = 0;
var REFRESH_MS = 2500;
var FIRST_MS = 250;
function useDetails(rows) {
  const [version, bump] = (0, import_react.useState)(0);
  const alive = (0, import_react.useRef)(true);
  const controller = (0, import_react.useRef)(void 0);
  const retry = (0, import_react.useRef)(void 0);
  const key = rows.map((row) => `${row.id}:${row.updatedAt}`).join(",");
  (0, import_react.useEffect)(() => {
    alive.current = true;
    controller.current = new AbortController();
    return () => {
      alive.current = false;
      clearTimeout(retry.current);
      controller.current.abort();
    };
  }, []);
  (0, import_react.useEffect)(() => {
    if (rows.length === 0 || typeof fetch !== "function") return void 0;
    const wanted = rows.filter((row) => DETAILS.get(row.id)?.version !== String(row.updatedAt) && !INFLIGHT.has(`${row.id}:${row.updatedAt}`));
    if (wanted.length === 0) return void 0;
    const load = async () => {
      const tags = wanted.map((row) => `${row.id}:${row.updatedAt}`);
      for (const tag of tags) INFLIGHT.add(tag);
      lastFetchAt = Date.now();
      try {
        const params = new URLSearchParams();
        for (const row of wanted) {
          params.append("id", row.id);
          params.append("v", String(row.updatedAt));
        }
        const response = await fetch(`${DETAILS_ROUTE}?${params}`, { signal: controller.current?.signal });
        if (!response.ok) return;
        const body = await response.json();
        if (body.ready === false) {
          retry.current = setTimeout(() => {
            if (alive.current) bump((count) => count + 1);
          }, 4e3);
          return;
        }
        for (const row of wanted) {
          const details = body.items?.[row.id];
          if (details !== void 0) DETAILS.set(row.id, { version: String(row.updatedAt), details });
        }
        if (alive.current) bump((count) => count + 1);
      } catch {
      } finally {
        for (const tag of tags) INFLIGHT.delete(tag);
      }
    };
    const fresh = wanted.some((row) => !DETAILS.has(row.id));
    const due = lastFetchAt + (fresh ? FIRST_MS : REFRESH_MS);
    const timer = setTimeout(load, Math.max(0, due - Date.now()));
    return () => {
      clearTimeout(timer);
    };
  }, [key, version]);
  return (0, import_react.useMemo)(() => {
    const found = {};
    for (const row of rows) {
      const entry = DETAILS.get(row.id);
      if (entry !== void 0) found[row.id] = entry.details;
    }
    return found;
  }, [key, version]);
}
function agentColor(id) {
  let hue = 0;
  for (const char of id) hue = (hue * 31 + char.charCodeAt(0)) % 360;
  return `hsl(${hue} 55% 48%)`;
}
function agentLabel(id, t) {
  return id === DEFAULT_AGENT ? t("agent.default") : id;
}
function modelLabel(detail) {
  const model = typeof detail?.model === "string" ? detail.model : "";
  const index = model.lastIndexOf("/");
  return index === -1 ? model : model.slice(index + 1);
}
function shortPath(path) {
  const parts = path.split("/").filter((part) => part !== "");
  return parts.length <= 3 ? path : `\u2026/${parts.slice(-3).join("/")}`;
}
function FolderIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }) });
}
function SourcesIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "11", cy: "11", r: "7" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m20 20-3.5-3.5" })
  ] });
}
function CardStatus({ row, now, t }) {
  if (row.failed) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siStatus", "data-state": "failed", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siDot", "aria-hidden": "true" }),
      t("status.failed")
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusCell, { row, now, t });
}
function BoardCard({ row, detail, now, t, selected, onSelect, showAgent }) {
  const title = row.title ?? t("label.untitled");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "button",
    {
      type: "button",
      className: "siCard",
      "data-si-card": "",
      "data-si-item": row.id,
      style: { "--si-pc": projectColor(row.project) },
      "data-state": row.failed ? "failed" : row.state,
      "data-bucket": row.failed ? "failed" : bucketOf(row),
      "aria-pressed": selected,
      title: `${title} \u2014 ${statusText(row, now, t)}`,
      onClick: () => {
        onSelect(row.id);
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStripe", "aria-hidden": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siCardTop", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectAvatar, { name: row.project, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCardProjectName", title: row.cwd ?? row.project, children: row.project ?? t("project.none") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCardAge", children: ageLabel(row.ageMs, t) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCardTitle", children: title }),
        detail?.summary !== void 0 && detail.summary !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCardText", children: detail.summary }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siCardFoot", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { row, now, t }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCardModel", title: showAgent ? agentLabel(row.agent, t) : void 0, children: modelLabel(detail) })
        ] })
      ]
    }
  );
}
function BoardColumn({ id, rows, details, now, t, selectedId, onSelect, limit, onMore, showAgent, folded, onFold }) {
  const shown = limit === void 0 ? rows : rows.slice(0, limit);
  const hidden = rows.length - shown.length;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "siColumn", "data-column": id, "data-empty": rows.length === 0 ? "true" : "false", "data-folded": folded ? "true" : "false", "aria-label": t(`tab.${id}`), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siColumnHead", "aria-expanded": !folded, title: t(folded ? "fold.expand" : "fold.collapse"), onClick: onFold, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`tab.${id}`) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siColumnCount", children: rows.length }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chevron, { folded })
    ] }),
    !folded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siCards", children: [
      rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siColumnEmpty", children: t("board.empty") }),
      shown.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        BoardCard,
        {
          row,
          detail: details[row.id],
          now,
          t,
          selected: selectedId === row.id,
          onSelect,
          showAgent
        },
        row.id
      )),
      hidden > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siMore", onClick: onMore, children: t("board.more", { count: hidden }) })
    ] })
  ] });
}
function markdownLabels(t) {
  return {
    code: {
      copyLabel: t("md.copy"),
      copiedLabel: t("md.copied"),
      toolbarLabels: { codeLabel: t("md.code"), wrapLabel: t("md.wrap"), unwrapLabel: t("md.unwrap") }
    },
    footnotes: t("md.footnotes")
  };
}
var STOCK_FOLLOW_UPS = ["continue", "verify", "commit", "summary"];
function followUpOptions(suggestions, t) {
  const fromReply = suggestions.map((item, index) => item.kind === "question" ? { id: `ai:${index}`, label: item.text, prompt: t("suggest.agree"), ai: true } : { id: `ai:${index}`, label: item.text, prompt: item.text, ai: true });
  const stock = STOCK_FOLLOW_UPS.map((key) => ({
    id: `stock:${key}`,
    label: t(`suggest.${key}Label`),
    prompt: t(`suggest.${key}`),
    ai: false
  }));
  return [...fromReply, ...stock];
}
function ContinueBox({ row, detail, t, onSend }) {
  const [draft, setDraft] = (0, import_react.useState)("");
  const [picked, setPicked] = (0, import_react.useState)(void 0);
  const [sending, setSending] = (0, import_react.useState)(false);
  const areaRef = (0, import_react.useRef)(null);
  const filledFor = (0, import_react.useRef)(void 0);
  const options = (0, import_react.useMemo)(() => followUpOptions(detail?.suggestions ?? [], t), [detail, t]);
  (0, import_react.useEffect)(() => {
    setDraft("");
    setPicked(void 0);
    setSending(false);
    filledFor.current = void 0;
  }, [row.id]);
  (0, import_react.useEffect)(() => {
    if (detail === void 0 || filledFor.current === row.id) return;
    filledFor.current = row.id;
    const first = options[0];
    if (first?.ai === true) {
      setDraft((current) => current === "" ? first.prompt : current);
      setPicked((current) => current ?? first.id);
    }
  }, [detail, row.id, options]);
  const choose = (option) => {
    setDraft(option.prompt);
    setPicked(option.id);
    areaRef.current?.focus();
  };
  const send = async () => {
    const text = draft.trim();
    if (text === "" || sending) return;
    setSending(true);
    const sent = await onSend(row, text);
    setSending(false);
    if (sent) {
      setDraft("");
      setPicked(void 0);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siContinue", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siTimelineHead", children: t("continue.title") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siDetailNote", children: t(row.state === "working" ? "continue.hintRunning" : "continue.hint") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siChips", children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        type: "button",
        className: "siChip siFollowUp",
        "data-ai": option.ai ? "true" : "false",
        "aria-pressed": picked === option.id,
        title: option.ai ? `${t("continue.ai")}: ${option.label}` : option.prompt,
        onClick: () => {
          choose(option);
        },
        children: option.label
      },
      option.id
    )) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "textarea",
      {
        ref: areaRef,
        className: "siTaskInput siContinueInput",
        value: draft,
        placeholder: t("continue.placeholder"),
        onChange: (event) => {
          setDraft(event.target.value);
          setPicked(void 0);
        },
        onKeyDown: (event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void send();
          }
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siDetailActions", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siPrimary", disabled: draft.trim() === "" || sending, onClick: () => {
      void send();
    }, children: sending ? t("continue.sending") : t("continue.send") }) })
  ] });
}
function DetailPanel({ row, detail, note, now, t, onClose, onOpen, onAnswer, onSend }) {
  const title = row.title ?? t("label.untitled");
  const approval = row.state === "needs" && row.pendingKind === "approval" && typeof row.pending?.answer === "function" && row.pending.answerable !== false;
  const needsText = row.state === "needs" && !approval;
  const steps = detail?.steps ?? [];
  const reason = typeof row.pending?.reason === "string" ? row.pending.reason : "";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", { className: "siDetail", "aria-label": title, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siDetailHead", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "siDetailTitle", children: title }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siDetailClose", onClick: onClose, "aria-label": t("detail.close"), children: "\u2715" })
    ] }),
    row.project !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siCardProject", title: row.cwd ?? row.project, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderIcon, {}),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.project })
    ] }),
    detail?.request !== void 0 && detail.request !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siBlock", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siTimelineHead", children: t("detail.asked") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siAsked", children: detail.request })
    ] }),
    detail !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siBlock", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siTimelineHead", children: t("detail.result") }),
      detail.reply !== void 0 && detail.reply !== "" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siReply", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.MarkdownText, { text: detail.reply, labels: markdownLabels(t), variant: "compact" }) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siDetailText", children: detail.text || detail.summary || t("detail.noReply") })
    ] }),
    approval && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "siDetailText", children: [
      t("detail.request", { tool: row.pending.toolName ?? "" }),
      reason !== "" && ` \u2014 ${reason}`
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siDetailActions", children: [
      approval && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siPrimary", onClick: () => {
          onAnswer(row, "allowed-once");
        }, children: t("detail.approve") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siGhost", onClick: () => {
          onAnswer(row, "rejected");
        }, children: t("detail.reject") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siGhost", onClick: () => {
        onOpen(row.id);
      }, children: t("detail.open") })
    ] }),
    needsText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siDetailNote", children: t("detail.openToAnswer") }),
    row.state !== "needs" && onSend !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContinueBox, { row, detail, t, onSend }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { className: "siFacts", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("detail.status") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardStatus, { row, now, t }) }),
      row.cwd !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("detail.project") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { title: row.cwd, children: shortPath(row.cwd) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("detail.agent") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siAgentMark", style: { background: agentColor(row.agent) }, "aria-hidden": "true" }),
        agentLabel(row.agent, t)
      ] }),
      detail !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("detail.sources") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: t("detail.sourcesValue", { count: detail.sources }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("detail.tools") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: t("detail.toolsValue", { count: detail.tools }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { className: "siSteps", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { className: "siTimelineHead", children: t("detail.whatItDid") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { className: "siTimeline", children: [
        detail === void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStepLabel", children: t("detail.loading") }) }),
        detail !== void 0 && steps.length === 0 && note === void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStepLabel", children: t("detail.noSteps") }) }),
        steps.map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { "data-kind": step.kind, "data-last": note === void 0 && index === steps.length - 1 ? "true" : "false", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStepLabel", children: step.label }),
          step.time > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStepTime", children: ageLabel(Math.max(0, now - step.time), t) })
        ] }, `${step.time}:${index}`)),
        note !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { "data-kind": "note", "data-last": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStepLabel", children: note }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStepTime", children: t("time.now") })
        ] })
      ] })
    ] })
  ] });
}
function NewTaskDialog({ open, onClose, projects, listAgents, onStart, t }) {
  const [prompt, setPrompt] = (0, import_react.useState)("");
  const [projectId, setProjectId] = (0, import_react.useState)(void 0);
  const [agent, setAgent] = (0, import_react.useState)(DEFAULT_AGENT);
  const [agents, setAgents] = (0, import_react.useState)([]);
  const areaRef = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    if (!open) return void 0;
    setPrompt("");
    setAgent(DEFAULT_AGENT);
    setProjectId(void 0);
    let live = true;
    Promise.resolve(listAgents?.()).then((list) => {
      if (live) setAgents(Array.isArray(list) ? list : []);
    }).catch(() => {
      if (live) setAgents([]);
    });
    areaRef.current?.focus();
    return () => {
      live = false;
    };
  }, [open]);
  (0, import_react.useEffect)(() => {
    if (!open) return void 0;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  const chosen = projectId ?? projects[0]?.workspaceId;
  const ready = prompt.trim() !== "" && chosen !== void 0;
  const submit = () => {
    if (!ready) return;
    onStart(chosen, prompt.trim(), agent === DEFAULT_AGENT ? void 0 : agent);
    onClose();
  };
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siTaskBackdrop", onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siTaskSheet", role: "dialog", "aria-modal": "true", "aria-label": t("task.title"), onClick: (event) => {
      event.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("task.title") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siTaskHint", children: t("task.hint") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "siTaskLabel", children: [
        t("task.label"),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "textarea",
          {
            ref: areaRef,
            className: "siTaskInput",
            value: prompt,
            placeholder: t("task.placeholder"),
            onChange: (event) => {
              setPrompt(event.target.value);
            },
            onKeyDown: (event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit();
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "siTaskLabel", children: [
        t("task.project"),
        projects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("task.noProject") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "siSelect", value: chosen, onChange: (event) => {
          setProjectId(event.target.value);
        }, children: projects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: project.workspaceId, children: project.title }, project.workspaceId)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siTaskLabel", children: [
        t("task.agent"),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siChips", children: [{ id: DEFAULT_AGENT, label: t("agent.default") }, ...agents.filter((item) => item.id !== DEFAULT_AGENT)].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            className: "siChip",
            "aria-pressed": agent === item.id,
            onClick: () => {
              setAgent(item.id);
            },
            children: item.label
          },
          item.id
        )) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siTaskFoot", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siGhost", onClick: onClose, children: t("task.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siPrimary", disabled: !ready, onClick: submit, children: t("task.start") })
      ] })
    ] }) }),
    document.body
  );
}
var VIEWS = ["list", "projects", "table", "board"];
var BUCKETS = ["needs", "working", "unread", "read"];
var READ_PAGE = 30;
var PROJECT_CARD_ROWS = 5;
var PROJECT_CHIP_LIMIT = 10;
var PROJECT_CARDS = 18;
function bucketOf(row) {
  if (row.failed || row.state === "needs") return "needs";
  if (row.state === "working") return "working";
  return row.state === "done" ? "unread" : "read";
}
function projectColor(name2) {
  if (name2 === void 0) return "var(--dsw-alias-label-caption)";
  let hash = 0;
  for (const char of name2) hash = hash * 31 + char.codePointAt(0) >>> 0;
  return PROJECT_PALETTE[hash % PROJECT_PALETTE.length];
}
var PROJECT_PALETTE = [
  "#2f6bff",
  "#16a34a",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#0d9488",
  "#db2777",
  "#4f46e5",
  "#ea580c",
  "#0891b2",
  "#65a30d",
  "#9333ea"
];
function projectInitials(name2) {
  if (name2 === void 0) return "\xB7";
  const words = name2.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return "\xB7";
  const letters = words.length > 1 ? [...words[0]][0] + [...words[1]][0] : [...words[0]].slice(0, 2).join("");
  return letters.toUpperCase();
}
function ProjectAvatar({ name: name2, small = false }) {
  const color = projectColor(name2);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siAvatar", "data-small": small ? "true" : "false", style: { "--si-pc": color }, title: name2, "aria-hidden": "true", children: projectInitials(name2) });
}
function ProjectTag({ name: name2, t }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siPTag", style: { "--si-pc": projectColor(name2) }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPTagDot", "aria-hidden": "true" }),
    name2 ?? t("project.none")
  ] });
}
function StatusPill({ row, now, t }) {
  const bucket = bucketOf(row);
  let text;
  if (row.failed) text = t("status.failedShort");
  else if (bucket === "read") text = t("status.seen");
  else text = statusText(row, now, t);
  let mark = null;
  if (row.failed) mark = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPillIcon", "aria-hidden": "true", children: "\u26A0" });
  else if (bucket === "needs") mark = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPillIcon", "aria-hidden": "true", children: "\u270B" });
  else if (bucket === "working") mark = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siSpin", "aria-hidden": "true" });
  else if (bucket === "unread") mark = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPillDot", "aria-hidden": "true" });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siPill", "data-bucket": row.failed ? "failed" : bucket, role: bucket === "working" ? "status" : void 0, children: [
    mark,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPillText", children: text })
  ] });
}
function RichRow({ row, detail, now, t, selected, busy, onSelect, onOpen, onArchive }) {
  const title = row.title ?? t("label.untitled");
  const bucket = bucketOf(row);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siRich", "data-bucket": row.failed ? "failed" : bucket, "aria-selected": selected, "data-si-item": row.id, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siRichMain", onClick: () => {
      onSelect(row.id);
    }, title: `${title} \u2014 ${statusText(row, now, t)}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siStripe", "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectAvatar, { name: row.project }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siRichText", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siRichTitle", "data-seen": bucket === "read" ? "true" : "false", children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siRichMeta", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectTag, { name: row.project, t }),
          detail?.summary ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siRichSummary", children: detail.summary }) : null
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siRichSide", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { row, now, t }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siRichAge", children: ageLabel(row.ageMs, t) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siRichActions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siMini", onClick: () => {
          onOpen(row.id);
        }, children: t("action.open") }),
        row.state !== "working" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siMini", disabled: busy, onClick: () => {
          onArchive(row.id);
        }, children: busy ? t("action.archiving") : t("action.archive") })
      ] })
    ] })
  ] });
}
function ListView({ groups, details, now, t, selectedId, busyId, onSelect, onOpen, onArchive, readLimit, onMoreRead, folds, onFold }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siViewList", children: BUCKETS.map((bucket) => {
    const rows = groups[bucket];
    if (rows.length === 0) return null;
    const shown = bucket === "read" ? rows.slice(0, readLimit) : rows;
    const folded = folds?.[bucket] === true;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "siGroup", "data-bucket": bucket, "data-folded": folded ? "true" : "false", "aria-label": t(`tile.${bucket}`), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siGroupHead", "aria-expanded": !folded, title: t(folded ? "fold.expand" : "fold.collapse"), onClick: () => {
        onFold(bucket);
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siGroupBar", "aria-hidden": "true" }),
        t(bucket === "unread" ? "section.unread" : bucket === "read" ? "section.read" : `tile.${bucket}`),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siGroupCount", children: rows.length }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siGroupLine", "aria-hidden": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chevron, { folded })
      ] }),
      !folded && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siRichList", children: shown.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        RichRow,
        {
          row,
          detail: details[row.id],
          now,
          t,
          selected: selectedId === row.id,
          busy: busyId === row.id,
          onSelect,
          onOpen,
          onArchive
        },
        row.id
      )) }),
      !folded && rows.length > shown.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siMore", onClick: onMoreRead, children: t("action.showMore", { count: rows.length - shown.length }) })
    ] }, bucket);
  }) });
}
function ProjectsView({ rows, now, t, selectedId, onSelect, onOpen, folds, onFold, onCards }) {
  const [cardLimit, setCardLimit] = (0, import_react.useState)(PROJECT_CARDS);
  const cards = (0, import_react.useMemo)(() => {
    const byProject = /* @__PURE__ */ new Map();
    for (const row of rows) {
      const key = row.project ?? "";
      if (!byProject.has(key)) byProject.set(key, []);
      byProject.get(key).push(row);
    }
    const weight = { needs: 1e3, working: 100, unread: 10, read: 0 };
    return [...byProject.entries()].map(([key, list]) => {
      const counts = { needs: 0, working: 0, unread: 0, read: 0 };
      for (const row of list) counts[bucketOf(row)] += 1;
      const ordered = [...list].sort((a, b) => BUCKETS.indexOf(bucketOf(a)) - BUCKETS.indexOf(bucketOf(b)) || b.updatedAt - a.updatedAt);
      const score = BUCKETS.reduce((sum, id) => sum + counts[id] * weight[id], 0) + (ordered[0]?.updatedAt ?? 0) / 1e13;
      return { name: key === "" ? void 0 : key, cwd: list.find((row) => row.cwd)?.cwd, counts, rows: ordered, score };
    }).sort((a, b) => b.score - a.score);
  }, [rows]);
  (0, import_react.useEffect)(() => {
    onCards?.(cards.slice(0, cardLimit).map((card) => card.name ?? ""));
  }, [cards, cardLimit, onCards]);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siProjects", children: cards.slice(0, cardLimit).map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "siPCard", "data-folded": folds?.[card.name ?? ""] === true ? "true" : "false", style: { "--si-pc": projectColor(card.name) }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "div",
        {
          className: "siPCardHead",
          role: "button",
          tabIndex: 0,
          "aria-expanded": folds?.[card.name ?? ""] !== true,
          title: t(folds?.[card.name ?? ""] === true ? "fold.expand" : "fold.collapse"),
          onClick: () => {
            onFold(card.name ?? "");
          },
          onKeyDown: (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onFold(card.name ?? "");
            }
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectAvatar, { name: card.name }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siPCardName", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: card.name ?? t("project.none") }),
              card.cwd !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPCardPath", children: shortPath(card.cwd) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siPCardCounts", children: [
              card.counts.needs > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCount", "data-bucket": "needs", title: t("tile.needs"), children: t("count.needs", { count: card.counts.needs }) }),
              card.counts.working > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCount", "data-bucket": "working", title: t("tile.working"), children: t("count.working", { count: card.counts.working }) }),
              card.counts.unread > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siCount", "data-bucket": "unread", title: t("tile.unread"), children: t("count.unread", { count: card.counts.unread }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPCardFold", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chevron, { folded: folds?.[card.name ?? ""] === true }) })
          ]
        }
      ),
      folds?.[card.name ?? ""] !== true && card.rows.slice(0, PROJECT_CARD_ROWS).map((row) => {
        const bucket = bucketOf(row);
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "siPRow",
            "data-bucket": row.failed ? "failed" : bucket,
            "aria-pressed": selectedId === row.id,
            "data-si-item": row.id,
            onClick: () => {
              onSelect(row.id);
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPillDot", "aria-hidden": "true" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPRowTitle", "data-seen": bucket === "read" ? "true" : "false", children: row.title ?? t("label.untitled") }),
              bucket === "read" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siRichAge", children: ageLabel(row.ageMs, t) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { row, now, t })
            ]
          },
          row.id
        );
      }),
      folds?.[card.name ?? ""] !== true && card.rows.length > PROJECT_CARD_ROWS && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siPCardMore", children: t("project.more", { count: card.rows.length - PROJECT_CARD_ROWS }) })
    ] }, card.name ?? "")) }),
    cards.length > cardLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siMore", onClick: () => {
      setCardLimit(cardLimit + PROJECT_CARDS);
    }, children: t("project.moreCards", { count: cards.length - cardLimit }) })
  ] });
}
function TableView({ rows, details, now, t, selectedId, onSelect, onOpen, showAgent }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siTableWrap", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { className: "siTable", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { style: { width: 150 }, children: t("col.status") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { style: { width: 170 }, children: t("col.project") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("col.title") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { style: { width: 150 }, children: t("col.model") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { style: { width: 80, textAlign: "right" }, children: t("col.updated") })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((row) => {
      const detail = details[row.id];
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "tr",
        {
          "aria-selected": selectedId === row.id,
          "data-bucket": bucketOf(row),
          "data-si-item": row.id,
          onClick: () => {
            onSelect(row.id);
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { row, now, t }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectTag, { name: row.project, t }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { className: "siTdTitle", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "data-seen": bucketOf(row) === "read" ? "true" : "false", children: row.title ?? t("label.untitled") }),
              detail?.summary ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siTdSummary", children: [
                " \u2014 ",
                detail.summary
              ] }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "siTdMuted", title: showAgent ? agentLabel(row.agent, t) : void 0, children: modelLabel(detail) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "siTdMuted", style: { textAlign: "right" }, children: ageLabel(row.ageMs, t) })
          ]
        },
        row.id
      );
    }) })
  ] }) });
}
var TILE_ICONS = { needs: "\u270B", working: "\u25B6", unread: "\u2713", read: "\u2022" };
function StatusTiles({ counts, active, onPick, t }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siTiles", role: "group", "aria-label": t("title"), children: BUCKETS.map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siTile", "data-bucket": id, "aria-pressed": active === id, onClick: () => {
    onPick(active === id ? "all" : id);
  }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siTileIcon", "aria-hidden": "true", children: TILE_ICONS[id] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siTileText", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siTileNum", children: counts[id] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siTileLabel", children: t(`tile.${id}`) })
    ] })
  ] }, id)) });
}
function ProjectChips({ projects, active, onPick, query, onQuery, inputRef, t }) {
  if (projects.length < 2) return null;
  const searching = query.trim() !== "";
  const matches = searchProjects(projects, query);
  let shown = searching ? matches : projects.slice(0, PROJECT_CHIP_LIMIT);
  if (!searching && active !== void 0 && !shown.some((item) => item.id === active)) {
    const picked = projects.find((item) => item.id === active);
    if (picked !== void 0) shown = [picked, ...shown];
  }
  const pick = (id) => {
    onPick(id);
    onQuery("");
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siChips", role: "group", "aria-label": t("project.filter"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "siPSearch", "data-active": searching ? "true" : "false", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "input",
        {
          ref: inputRef,
          type: "search",
          value: query,
          placeholder: t("project.search"),
          "aria-label": t("project.search"),
          autoComplete: "off",
          spellCheck: false,
          onChange: (event) => {
            onQuery(event.target.value);
          },
          onKeyDown: (event) => {
            if (event.key === "Enter" && matches[0] !== void 0) {
              event.preventDefault();
              pick(matches[0].id);
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              onQuery("");
              event.currentTarget.blur();
            }
          }
        }
      ),
      !searching && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siKbd", "aria-hidden": "true", children: "P" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siPChip", "aria-pressed": active === void 0, onClick: () => {
      pick(void 0);
    }, children: t("project.all") }),
    searching && matches.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPChipEmpty", children: t("project.noMatch") }),
    shown.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siPChip", "aria-pressed": active === item.id, "data-top": searching && index === 0 ? "true" : "false", style: { "--si-pc": projectColor(item.id) }, onClick: () => {
      pick(active === item.id ? void 0 : item.id);
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPTagDot", "aria-hidden": "true" }),
      item.id,
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siPChipCount", children: item.count })
    ] }, item.id))
  ] });
}
function isTyping(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT";
}
function InboxPage(props) {
  const {
    useSessions,
    useSessionStatus,
    useWorkspaces,
    openSession,
    archiveSession,
    unarchiveSession,
    t,
    listAgents,
    startTask,
    sendPrompt
  } = props;
  const { inbox, now } = useInboxProjection({ useSessions, useSessionStatus, useWorkspaces });
  const [view, setView] = (0, import_react.useState)(() => {
    const stored = props.defaultView ?? readPref(PREF_VIEW);
    return VIEWS.includes(stored) ? stored : "list";
  });
  const [tab, setTab] = (0, import_react.useState)("all");
  const [agent, setAgent] = (0, import_react.useState)(void 0);
  const [project, setProject] = (0, import_react.useState)(void 0);
  const [selectedId, setSelectedId] = (0, import_react.useState)(void 0);
  const [notes, setNotes] = (0, import_react.useState)({});
  const [toast, setToast] = (0, import_react.useState)(void 0);
  const [taskOpen, setTaskOpen] = (0, import_react.useState)(false);
  const [doneLimit, setDoneLimit] = (0, import_react.useState)(DONE_PAGE);
  const [readLimit, setReadLimit] = (0, import_react.useState)(READ_PAGE);
  const [query, setQuery] = (0, import_react.useState)("");
  const searchRef = (0, import_react.useRef)(null);
  const [projectQuery, setProjectQuery] = (0, import_react.useState)("");
  const [folds, toggleFold, setFolds] = useFolds();
  const [projectCards, setProjectCards] = (0, import_react.useState)([]);
  const projectRef = (0, import_react.useRef)(null);
  const described = (0, import_react.useMemo)(
    () => [...inbox.sections.needs, ...inbox.sections.working, ...inbox.sections.recent.slice(0, DETAIL_RECENT)],
    [inbox]
  );
  const details = useDetails(described);
  const board = (0, import_react.useMemo)(() => buildBoard(inbox, details, { agent, project }), [inbox, details, agent, project]);
  const allRows = (0, import_react.useMemo)(() => [...board.columns.needs, ...board.columns.working, ...board.columns.done], [board]);
  const searched = (0, import_react.useMemo)(() => {
    const needle = query.trim().toLowerCase();
    if (needle === "") return allRows;
    return allRows.filter((row) => [row.title, row.project, details[row.id]?.summary].some((text) => typeof text === "string" && text.toLowerCase().includes(needle)));
  }, [allRows, details, query]);
  const bucketCounts = (0, import_react.useMemo)(() => {
    const counts = { needs: 0, working: 0, unread: 0, read: 0 };
    for (const row of searched) counts[bucketOf(row)] += 1;
    return counts;
  }, [searched]);
  const groups = (0, import_react.useMemo)(() => {
    const out = { needs: [], working: [], unread: [], read: [] };
    for (const row of searched) {
      const bucket = bucketOf(row);
      if (tab === "all" || tab === bucket) out[bucket].push(row);
    }
    return out;
  }, [searched, tab]);
  const ordered = (0, import_react.useMemo)(() => BUCKETS.flatMap((id) => groups[id]), [groups]);
  const projectChips = (0, import_react.useMemo)(() => {
    const open2 = /* @__PURE__ */ new Map();
    for (const row of allRows) if (bucketOf(row) !== "read" && row.project !== void 0) open2.set(row.project, (open2.get(row.project) ?? 0) + 1);
    return board.projects.map((item) => ({ ...item, open: open2.get(item.id) ?? 0 })).sort((a, b) => b.open - a.open || b.count - a.count);
  }, [allRows, board]);
  const boardColumns = groups;
  const shownColumns = tab === "all" ? BUCKETS : [tab];
  const columnTemplate = shownColumns.map((id) => shownColumns.length > 1 && (boardColumns[id].length === 0 || folds.board?.[id] === true) ? "minmax(150px, 0.42fr)" : "minmax(0, 1fr)").join(" ");
  const selected = (0, import_react.useMemo)(
    () => selectedId === void 0 ? void 0 : allRows.find((row) => row.id === selectedId),
    [allRows, selectedId]
  );
  const workspaceState = useWorkspaces?.((state) => state);
  const projects = (0, import_react.useMemo)(
    () => (workspaceState?.items ?? []).map((item) => ({
      workspaceId: item.workspaceId,
      title: item.title ?? folderName(item.path) ?? item.workspaceId
    })),
    [workspaceState]
  );
  (0, import_react.useEffect)(() => {
    if (toast === void 0) return void 0;
    const timer = setTimeout(() => {
      setToast(void 0);
    }, 3e3);
    return () => {
      clearTimeout(timer);
    };
  }, [toast]);
  const changeView = (0, import_react.useCallback)((next) => {
    setView(next);
    writePref(PREF_VIEW, next);
  }, []);
  const answer = (0, import_react.useCallback)(async (row, decision) => {
    const title = row.title ?? t("label.untitled");
    try {
      await row.pending.answer(decision);
      const approved = decision === "allowed-once";
      setNotes((current) => ({ ...current, [row.id]: approved ? t("detail.approved") : t("detail.rejected") }));
      setToast(t(approved ? "toast.approved" : "toast.rejected", { title }));
    } catch (cause) {
      setToast(t("toast.failed", { message: messageOf(cause) }));
    }
  }, [t]);
  const sendFollowUp = (0, import_react.useCallback)(async (row, text) => {
    const title = row.title ?? t("label.untitled");
    try {
      await sendPrompt(row.id, text);
      setNotes((current) => ({ ...current, [row.id]: t("detail.sent", { text: text.length > 60 ? `${text.slice(0, 59)}\u2026` : text }) }));
      setToast(t("toast.sent", { title }));
      return true;
    } catch (cause) {
      setToast(t("toast.sendFailed", { message: messageOf(cause) }));
      return false;
    }
  }, [sendPrompt, t]);
  const [busyId, setBusyId] = (0, import_react.useState)(void 0);
  const [notice, setNotice] = (0, import_react.useState)(void 0);
  const [collapsed, setCollapsed] = (0, import_react.useState)(() => ({ working: false, archived: true }));
  const [limits, setLimits] = (0, import_react.useState)(() => ({ recent: PAGE.recent, archived: PAGE.archived }));
  const open = (0, import_react.useCallback)((id) => {
    openSession(id);
  }, [openSession]);
  const archive = (0, import_react.useCallback)((id) => {
    setBusyId(id);
    setNotice(void 0);
    Promise.resolve(archiveSession(id)).catch((cause) => {
      setNotice(t("notice.archiveFailed", { message: messageOf(cause) }));
    }).finally(() => {
      setBusyId(void 0);
    });
  }, [archiveSession, t]);
  const unarchive = (0, import_react.useCallback)((id) => {
    setBusyId(id);
    setNotice(void 0);
    Promise.resolve(unarchiveSession(id)).catch((cause) => {
      setNotice(t("notice.unarchiveFailed", { message: messageOf(cause) }));
    }).finally(() => {
      setBusyId(void 0);
    });
  }, [unarchiveSession, t]);
  const keyState = (0, import_react.useRef)({});
  const foldRef = (0, import_react.useRef)(() => {
  });
  keyState.current = { ordered, selectedId, selected, view };
  (0, import_react.useEffect)(() => {
    const onKey = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTyping(event)) return;
      if (document.querySelector('[role="dialog"]') !== null) return;
      const { ordered: rows, selectedId: current, selected: row } = keyState.current;
      const key = event.key.toLowerCase();
      if (event.key === "/") {
        searchRef.current?.focus();
      } else if (key === "p") {
        projectRef.current?.focus();
      } else if (key === "c") {
        foldRef.current();
      } else if (key >= "1" && key <= "4") {
        changeView(VIEWS[Number(key) - 1]);
      } else if (key === "j" || key === "k" || event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (rows.length === 0) return;
        const index = rows.findIndex((item) => item.id === current);
        const step = key === "j" || event.key === "ArrowDown" ? 1 : -1;
        const next = rows[index === -1 ? 0 : Math.max(0, Math.min(rows.length - 1, index + step))];
        setSelectedId(next.id);
        requestAnimationFrame(() => {
          document.querySelector(`[data-si-item="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: "nearest" });
        });
      } else if (event.key === "Enter" && row !== void 0) {
        openSession(row.id);
      } else if (key === "e" && row !== void 0 && row.state !== "working") {
        archive(row.id);
      } else if (event.key === "Escape" && current !== void 0) {
        setSelectedId(void 0);
      } else {
        return;
      }
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [changeView, openSession, archive]);
  const onKeyDown = (0, import_react.useCallback)((event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const buttons = [...event.currentTarget.querySelectorAll("[data-si-row-open]")].filter((button) => button.disabled !== true);
    const index = buttons.indexOf(document.activeElement);
    if (index === -1) return;
    event.preventDefault();
    const next = buttons[Math.max(0, Math.min(buttons.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)))];
    next?.focus();
  }, []);
  const foldScope = view === "list" ? "list" : view === "board" ? "board" : view === "projects" ? "projects" : void 0;
  const foldIds = foldScope === "list" ? BUCKETS.filter((id) => groups[id].length > 0) : foldScope === "board" ? shownColumns : foldScope === "projects" ? projectCards : void 0;
  const allFolded = foldIds !== void 0 && foldIds.length > 0 && foldIds.every((id) => folds[foldScope]?.[id] === true);
  const foldAll = (0, import_react.useCallback)(() => {
    if (foldScope === void 0 || foldIds === void 0) return;
    setFolds(foldScope, foldIds, !allFolded);
  }, [foldScope, foldIds, allFolded, setFolds]);
  foldRef.current = foldAll;
  const total = inbox.sections.needs.length + inbox.sections.working.length + inbox.sections.recent.length + inbox.sections.archived.length;
  const subtitle = total === 0 ? void 0 : inbox.sections.needs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siSubtitle", children: t("subtitleCalm", { total }) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siSubtitle", children: [
    t("subtitleTotal", { total }),
    " \xB7 ",
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { className: "siAttention", children: t("subtitleAttention", { attention: inbox.sections.needs.length }) })
  ] });
  const section = (id, label, rows, collapsible = false) => {
    const limit = limits[id];
    const shown = limit === void 0 ? rows : rows.slice(0, limit);
    const hidden = rows.length - shown.length;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "siSection", "aria-label": label, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        SectionHead,
        {
          label,
          count: rows.length,
          collapsible,
          collapsed: collapsed[id] === true,
          onToggle: () => {
            setCollapsed((current) => ({ ...current, [id]: !current[id] }));
          },
          t
        }
      ),
      (!collapsible || collapsed[id] !== true) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siRows", children: [
        shown.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          InboxRow,
          {
            row,
            now,
            t,
            busy: busyId === row.id,
            onOpen: open,
            onArchive: archive,
            onUnarchive: unarchive
          },
          row.id
        )),
        hidden > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            className: "siMore",
            onClick: () => {
              setLimits((current) => ({ ...current, [id]: (current[id] ?? 0) + PAGE_STEP }));
            },
            children: t("action.showMore", { count: hidden })
          }
        )
      ] })
    ] }, id);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siPage", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siScroll", onKeyDown, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siContent", "data-view": view, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "siHeader", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "siTitle", children: t("title") }),
        subtitle,
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siHeaderSpacer" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siQuickOpen", onClick: () => {
          requestQuickSwitch();
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SwitchIcon, {}),
          t("quick.title")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siPrimary", onClick: () => {
          setTaskOpen(true);
        }, children: [
          "+ ",
          t("task.new")
        ] })
      ] }),
      notice !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siNotice", role: "status", children: notice }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusTiles, { counts: bucketCounts, active: tab, onPick: (next) => {
        setTab(next);
        setSelectedId(void 0);
      }, t }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siBar", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectChips, { projects: projectChips, active: project, onPick: (next) => {
          setProject(next);
          setSelectedId(void 0);
        }, query: projectQuery, onQuery: setProjectQuery, inputRef: projectRef, t }),
        board.agents.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "select",
          {
            className: "siSelect",
            "aria-label": t("agent.filter"),
            value: agent ?? "",
            onChange: (event) => {
              setAgent(event.target.value === "" ? void 0 : event.target.value);
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: t("agent.all") }),
              board.agents.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: item.id, children: `${agentLabel(item.id, t)} (${item.count})` }, item.id))
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siBarSpacer" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "siSearch", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SourcesIcon, {}),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              ref: searchRef,
              type: "search",
              value: query,
              placeholder: t("search.placeholder"),
              "aria-label": t("search.placeholder"),
              onChange: (event) => {
                setQuery(event.target.value);
              },
              onKeyDown: (event) => {
                if (event.key === "Escape") {
                  setQuery("");
                  event.currentTarget.blur();
                }
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siKbd", "aria-hidden": "true", children: "/" })
        ] }),
        foldIds !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "siFoldAll", onClick: foldAll, title: `${t(allFolded ? "fold.expandAll" : "fold.collapseAll")} (C)`, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chevron, { folded: allFolded }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(allFolded ? "fold.expandAll" : "fold.collapseAll") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siSegment", role: "group", "aria-label": t("view.keys"), children: VIEWS.map((id, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", "aria-pressed": view === id, title: `${t(`view.${id}`)} (${index + 1})`, onClick: () => {
          changeView(id);
        }, children: [
          t(`view.${id}`),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siKey", children: index + 1 })
        ] }, id)) })
      ] }),
      inbox.empty ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siEmptyPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siEmptyGlyph", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InboxIcon, { size: 36 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("empty.all") })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siWorkbench", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siViewBody", "data-view": view, children: [
          view === "board" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siBoard", "data-single": tab === "all" ? "false" : "true", style: { "--si-columns": columnTemplate }, children: shownColumns.map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            BoardColumn,
            {
              id,
              rows: boardColumns[id],
              details,
              now,
              t,
              selectedId,
              onSelect: open,
              limit: id === "read" ? doneLimit : void 0,
              onMore: () => {
                setDoneLimit((current) => current + PAGE_STEP);
              },
              showAgent: board.agents.length > 1,
              folded: folds.board?.[id] === true,
              onFold: () => {
                toggleFold("board", id);
              }
            },
            id
          )) }),
          view === "list" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            ListView,
            {
              groups,
              details,
              now,
              t,
              selectedId,
              busyId,
              onSelect: open,
              onOpen: open,
              onArchive: archive,
              readLimit,
              onMoreRead: () => {
                setReadLimit((current) => current + PAGE_STEP);
              },
              folds: folds.list,
              onFold: (id) => {
                toggleFold("list", id);
              }
            }
          ),
          view === "projects" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            ProjectsView,
            {
              rows: ordered,
              now,
              t,
              selectedId,
              onSelect: open,
              onOpen: open,
              folds: folds.projects,
              onFold: (id) => {
                toggleFold("projects", id);
              },
              onCards: setProjectCards
            }
          ),
          view === "table" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            TableView,
            {
              rows: ordered.slice(0, groups.needs.length + groups.working.length + groups.unread.length + readLimit),
              details,
              now,
              t,
              selectedId,
              onSelect: open,
              onOpen: open,
              showAgent: board.agents.length > 1
            }
          ),
          view === "table" && groups.read.length > readLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siMore", onClick: () => {
            setReadLimit((current) => current + PAGE_STEP);
          }, children: t("action.showMore", { count: groups.read.length - readLimit }) }),
          view === "list" && tab === "all" && project === void 0 && inbox.sections.archived.length > 0 && section("archived", t("section.archived"), inbox.sections.archived, true),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siKeysHint", children: t("view.keys") })
        ] }),
        selected !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          DetailPanel,
          {
            row: selected,
            detail: details[selected.id],
            note: notes[selected.id],
            now,
            t,
            onClose: () => {
              setSelectedId(void 0);
            },
            onOpen: open,
            onAnswer: answer,
            onSend: typeof sendPrompt === "function" ? sendFollowUp : void 0
          }
        )
      ] })
    ] }) }),
    toast !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siToast", role: "status", children: toast }),
    taskOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      NewTaskDialog,
      {
        open: taskOpen,
        onClose: () => {
          setTaskOpen(false);
        },
        projects,
        listAgents,
        onStart: startTask,
        t
      }
    )
  ] });
}
function installStyles(document2) {
  const existing = document2.getElementById(STYLE_ID);
  const element = existing ?? document2.createElement("style");
  element.id = STYLE_ID;
  element.textContent = INBOX_CSS;
  if (existing === null) document2.head.appendChild(element);
  return () => {
    if (element.isConnected) element.remove();
  };
}
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, dictionaries), "session-inbox: dictionaries");
  const t = ctx.locale.bind(NS);
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    return installStyles(document);
  }, "session-inbox: stylesheet");
  const remote = { session: void 0, agentPresets: void 0 };
  for (const key of ["session", "agentPresets"]) {
    ctx.inject([`remote.${key}`], (scope) => {
      remote[key] = scope.remote[key];
      scope.effect(() => () => {
        remote[key] = void 0;
      }, `session-inbox: ${key} remote`);
    });
  }
  const actions = () => ({
    openSession: (sessionId) => {
      ctx.uiWorkspace.openSession(sessionId);
    },
    archiveSession: (sessionId) => ctx.uiWorkspace.archiveSession(sessionId),
    unarchiveSession: (sessionId) => ctx.uiWorkspace.unarchiveSession(sessionId),
    // A new task is a new conversation in the chosen project with its prompt
    // already in the composer: DSH has no client call that sends in the background.
    startTask: (workspaceId, prompt, agentPreset) => {
      ctx.uiWorkspace.startSession(workspaceId, {
        prompt,
        clearPreviousDraft: true,
        ...agentPreset === void 0 ? {} : { agentPreset }
      });
    },
    // A follow-up goes into the existing Session as a queued turn, the same
    // remote call the composer makes, so the conversation never has to open.
    sendPrompt: async (sessionId, text) => {
      if (remote.session === void 0) throw new Error("the session service is not connected yet");
      const result = await remote.session.prompt({
        requestId: globalThis.crypto.randomUUID(),
        sessionId,
        mode: "queue",
        content: [{ type: "text", text }],
        clientTimeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone
      });
      if (result?.ok !== true) throw new Error(result?.error?.message ?? "the prompt was refused");
    },
    listAgents: async () => {
      const presets = remote.agentPresets;
      if (presets === void 0) return [];
      const result = await presets.list();
      if (!result?.ok) return [];
      return (result.value?.presets ?? []).map((row) => ({ id: row.id ?? row.name, label: row.title ?? row.label ?? row.name ?? row.id })).filter((row) => typeof row.id === "string" && row.id !== "");
    }
  });
  ctx.slots.inject("main", () => ctx.slots.register({
    name: "main",
    key: PANEL_ID,
    locale: NS,
    inject: actions
  }, InboxPage));
  ctx.slots.inject("sidebar.footer.action", () => ctx.slots.register({
    name: "sidebar.footer.action",
    id: "session-inbox-switch",
    // Beside Settings, where the drawer is already under the thumb.
    order: 5,
    locale: NS,
    inject: actions
  }, QuickSwitchFooter));
  ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    name: "sidebar.panellist",
    id: PANEL_ID,
    // Beside the shipped entries: Plugins is 0 and Tasks is 10.
    order: 5,
    locale: NS,
    label: () => t("panel")
  }, InboxIcon));
  ctx.inject(["layout", "shortcuts"], (scope) => {
    scope.effect(() => scope.shortcuts.register({
      id: "session-inbox.open",
      label: () => t("panel"),
      aliases: ["inbox", "open inbox", "h\u1ED9p th\u01B0"],
      defaults: {
        "desktop:macos": { code: "KeyI", modifiers: ["primary"] },
        "desktop:windows": { code: "KeyI", modifiers: ["primary"] },
        "desktop:linux": { code: "KeyI", modifiers: ["primary"] },
        "web:macos": { code: "KeyI", modifiers: ["primary", "alt"] },
        "web:windows": { code: "KeyI", modifiers: ["primary", "alt"] }
      },
      regions: ["page", "editable"],
      modals: [],
      resolve: () => ({
        status: "handled",
        run: () => {
          const active = scope.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID;
          scope.layout.selectPanel(active ? null : PANEL_ID);
        }
      })
    }), "session-inbox: open shortcut");
  });
}

		return module.exports;
	}
});
