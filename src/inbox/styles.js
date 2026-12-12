/**
 * Stylesheet for the Inbox page, published as one CSS string because a client
 * plugin bundle cannot import CSS modules. Every colour and radius is a
 * theme alias, so light, dark, and custom themes follow the app.
 */

/** Style element id; a reload replaces the same element instead of stacking. */
export const STYLE_ID = 'dsh-session-inbox-style'

/** Complete stylesheet, scoped under `.si-` class names. */
export const INBOX_CSS = `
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
`
