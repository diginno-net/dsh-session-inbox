# Design — dsh-session-inbox

## Source idea

OpenCode desktop ships an **Inbox** interface mode
(`packages/app/src/shell/titlebar/inbox.{tsx,model.ts}` in the OpenCode repo).
It replaces the vertical tab strip with a status-grouped session list:

- **Needs attention** — a Session waiting for a permission reply or a form answer.
- **Inbox / Recent** — finished and read Sessions, ordered by when the run ended.
- **Archived** — folded away below.
- **Working** — pinned in a shelf at the bottom, collapsible, each row counting
  how long the current run has lasted (`workingSince` reads the run's start from
  `time.busy`).

Rows are three lines: project avatar + name + status time; the Session title
(bold while unread); branch/worktree/server tag. A context menu archives,
unarchives, or deletes.

## What transfers, and what does not

| OpenCode | DSH | Decision |
| --- | --- | --- |
| Pending permission / pending form | `SessionStatus.pendingInteraction.kind` = `approval` \| `question` \| `plan-review` | Keep; each kind gets its own label |
| Busy root Session | `SessionStatus.running` (falls back to the list summary's `running`) | Keep |
| Finished-and-unread | `SessionStatus.completionUnread` | Keep, shown as `Finished` |
| Read Session | status `ready` | Keep, shown as the row's age |
| Archived | `WorkspaceSnapshot.archivedSessionIds` | Keep, own section |
| Root Sessions only (`parentID === null`) | `SessionSummary.parentId` / `origin === 'subagent'` | Keep, filtered |
| `time.busy` run start | No equivalent: the list carries `updatedAt` only | Track locally; before the first observation the row says `Running` without a duration |
| `session.outcome === 'failed'` | Not on the client summary; the log's last `turn/end` carries it | Board only: the Host details route folds it into `failed` (list view still reads `Finished`) |
| Server-tag and branch line | No multi-server client, no git facts on a Session | Dropped |
| Delete from the row menu | The client exposes archive, not delete | Archive and Restore only |

## Where it lives

DSH has two navigation surfaces: the sidebar Workspace browser (grouped by
folder) and full-page panels selected through `sidebar.panellist` + the keyed
`main` slot. The inbox is a **panel**, not a replacement for the Session list:
the Workspace browser answers "where", the inbox answers "what now", and a
Workspace browser that lost its folder grouping would break every other
sidebar plugin (folder labels, mobile drawer).

Registration:

- `main` keyed slot, key `inbox` → `InboxPage`.
- `sidebar.panellist`, id `inbox`, order `5` (between Plugins at 0 and Tasks at
  10) → tray glyph, label from the plugin dictionary.

## Data flow

```
SessionListState ─┐
SessionStatus ────┼─→ buildInbox() ─→ sections + counts ─→ InboxPage
WorkspaceSnapshot ┘                      ▲
                                         │
                            RUN_STARTS (module-level Map)
```

`buildInbox` is pure: it receives the list snapshot, the status map, the archive
set, the locally observed run starts, a clock sample, and a Workspace label
resolver. Tests cover it directly; the bundle test renders the page from the same
fixtures.

The page subscribes through the standard root hooks, so a status change or list
update re-renders it without polling. The clock ticks once a second only while a
run or a pending request is live, otherwise every 30 seconds.

## Deliberate departures

- **Needs-you sorts oldest-first.** OpenCode sorts every section by
  `time.updated` descending. For a queue of blocked runs, the Session that has
  waited longest is the one to answer first.
- **Blank Sessions are hidden unless active.** A never-prompted Session is
  plumbing, not an inbox item.
- **Archived rows are not openable.** DSH archives are read-only rows until
  restored; the inbox states that in the disabled opener and offers Restore.
- **No server tag.** A DSH client is bound to one Host, so the tag would be
  noise.
- **The sidebar is a view, not a fork.** DSH's `sidebar.workspaces` is a single
  occupancy cell; a second registration at the same priority throws, but a lower
  priority shadows the occupant ("lowest renders"). The plugin registers at
  `-1` while the Inbox view is on and disposes that entry when the user switches
  back, so the shipped Workspace browser is never modified and never has to be
  rebuilt for a new app release.
- **Long sections fold.** OpenCode loads one page of 200 root Sessions from the
  server. This page reads the whole Client list, so the work is in painting:
  Recent starts at 30 rows and Archived at 20, and each **Show more** adds 30 to
  that section only. Nothing is paginated on the Host side.

## Board (added 2026-11-14)

Reference: [agent-inbox board analysis](docs/reference/2026-11-14-agent-board-analysis.md).

| Piece | Source | Decision |
| --- | --- | --- |
| Columns, tabs, counts | `buildBoard` over the existing four sections | `Needs you` also takes failed finished runs; archived rows are list-only |
| Card text, last request, last reply, follow-up suggestions, sources, tools, steps, failed, preset | Host route `/api/session-inbox.details`, `foldDetails` over the Session log | Cached by the browser's `updatedAt`; absent route degrades to title + status |
| Approve / Reject | `SessionStatus.pendingInteraction` is the live `PendingApproval`; `answer('allowed-once' \| 'rejected')` | Only while `answerable`; question and plan review stay behind `Open` |
| New task | `uiWorkspace.startSession(workspaceId, { prompt, clearPreviousDraft, agentPreset })` | Prefills the composer; DSH has no client call that sends in the background, so the user presses send |
| Agent list | `remote.agentPresets.list()` through `ctx.get('remote')` | Optional: no list means only the Default chip |

Run duration on a Done card is not shown: the log has turn boundaries but the board has no run-length source more precise than the age already shown.
