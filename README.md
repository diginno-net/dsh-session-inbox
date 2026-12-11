# dsh-session-inbox

Inbox page for DeepSeek Harness (DSH): every conversation across every project on one page, sorted by what it needs from you — waiting for your answer, running, finished but unread, or seen.

![Inbox demo: list, project search by initials, projects, table, board, and full-text search](docs/inbox-demo.gif)

The demo runs `demo/showcase.html` with invented sample data (10 projects, 46 conversations) at real speed; [MP4 version](docs/inbox-demo.mp4).

## Why

The DSH sidebar lists conversations by project, which answers "where is that conversation" but not "what is waiting for me". A run blocked on an approval, one still running in another project, and one that finished while you were reading a third look the same until you open every group. The Inbox groups the same conversations by the action they imply.

## Features

- **Four status tiles** — Needs you · Running · Finished, unread · Seen. Click one to filter every view to it. A run whose last turn failed counts as *Needs you* with a red `Failed`.
- **Four views**, switched with keys `1`–`4`:
  - **List** — grouped by status; each row has a project avatar, a coloured project tag, the agent's latest reply, a status pill, and its age.
  - **Projects** — one card per project with "2 waiting · 1 running · 3 new" and its most urgent conversations; busiest projects first.
  - **Table** — status, project, title with the latest reply, model, and last update.
  - **Board** — four columns, one per status, cards with project, title, reply, status, and model.
- **Project search** — press `P` and type a name or its initials: `nw` → `northwind-api`, `bs` → `billing-service`, `it` → `infra-terraform`; `san pham` finds `📦 Sản phẩm` because accents are ignored. `Enter` picks the best match. Quick switch uses the same matching.
- **Full-text search** — press `/` to filter by title, project, or the agent's latest reply.
- **Keyboard** — `J`/`K` select, `Enter` opens, `E` archives, `Esc` closes; `⌘I` (Desktop) or `⌘⌥I` (Web) opens and closes the page.
- **Detail panel** (`J`/`K`): last request, the agent's last reply as Markdown, `Approve` / `Reject` for a pending tool approval, and a **Continue** box that sends a follow-up into the conversation without opening it.
- **+ New task** — prompt, project, and agent preset; opens a new conversation with the prompt in the composer.
- **Quick switch** — a sidebar-foot button and dialog to jump to any conversation, filtered by project.
- Colours come from the DSH theme, so light, dark, and custom themes follow the app. English, Vietnamese, and Chinese copy.

Subagent conversations and never-prompted blank ones stay out of the inbox: the first belongs to its parent's transcript, the second carries no news.

### Host route

Card text, counts, steps, the failed flag, the agent preset, and the model are not in the standard Session hooks, so the Host face serves one read-only route:

```
GET /api/session-inbox.details?id=<session>&v=<updatedAt>[&id=…&v=…]   →  { items: { <id>: details }, ready }
```

It folds each Session log (`foldDetails` in `src/inbox/details.js`), caches the fold by the `updatedAt` the browser passes, reads at most four logs at once, and answers for at most 60 Sessions per request. It sits inside Connection's authentication fence like the omnibox route. Without the route the cards keep their basic form (title and status). A running Session is re-read at most every 2.5 s.

## Sidebar grouping

The OpenCode-style sidebar grouping lives in the companion package
[`dsh-workspace-inbox`](../dsh-workspace-inbox): the shipped `ui-workspace`
build plus a fourth **Group by: Inbox** mode, which keeps one sidebar instead of
adding a panel. This plugin now owns only the page panel (`main`) and the
`sidebar.panellist` shortcut to it.

## Install

The plugin is a profile bundle: it has a no-op Host face and a browser face that
registers into `sidebar.panellist` and `main`.

```sh
dsh plugin --profile desktop add link:/path/to/dsh-session-inbox
```

The Desktop profile lives at `~/.dsh/profiles/desktop`. The package ships its own
`cordis.patch.yml`, which inserts the `session-inbox` row; `plugin add` also
appends the package to `dsh.profile.bundles`.

Reload the Web GUI afterwards — the Host builds the browser plugin graph per page
load, so a freshly installed bundle appears without restarting the app. Restart
only if the Host itself reports the entry as inactive.

The details route lives in the Host face, so a build that changes `src/host.js`
needs an app restart before the board shows card text; until then the board
works with titles and statuses only.

Remove it with:

```sh
dsh plugin --profile desktop remove dsh-session-inbox
```

## Notes

- The list view reads only standard root hooks the shipped client already
  publishes — `useSessions`, `useSessionStatus`, and `useWorkspaces`. The board
  adds the Host details route above; it still polls nothing, and re-reads a
  Session only when its `updatedAt` moves.
- The "Running 3m" clock starts when this page first sees a Session run. DSH
  records the last change, not the current run's start, so a page opened after a
  run began states `Running` until the next sample.
- Copy is owned by the plugin in English, Vietnamese, and Chinese through the
  client locale service.
- Archive refuses while a Session is working; the row reports the Host's refusal
  inline instead of pretending the row moved.
- Long sections fold: Recent shows 30 rows and Archived 20, each with its own
  **Show more**. A year of conversations would otherwise paint hundreds of rows.

Verified against the live Desktop build (`0.2.1-rc.5`, profile `desktop`): the
panel listed 503 conversations in the four sections, and **Show more** extended
Recent by another page.

Every image in this README is a render of the mockup in `demo/`, whose sessions,
workspaces, and branches are invented — no real conversation, path, or client
name is published here.

## Quick switch

Switching on a phone used to mean scrolling the drawer. **Chuyển nhanh** is one
dialog over the whole workspace: type to search every project and conversation,
tap a project chip to narrow to it, tap a row to open it. It opens from the
sidebar foot, from the Inbox page header, or with `⌘K` / `Ctrl+K`.

| Desktop | Phone |
| --- | --- |
| ![Quick switch](docs/quick-switch.png) | ![Quick switch on a phone](docs/quick-switch-mobile.png) |

- Conversations are listed most recently used first; subagent and blank
  Sessions are left out, since neither is a place to switch to.
- Project chips carry the number of conversations each workspace holds, so a
  workspace with nothing in it reads as empty before you open it.
- On a narrow screen the palette takes the whole frame — search, project chips,
  then 48px rows — so the conversation a user came for is usually the first
  tap. The search field waits for a tap before raising the keyboard, and the
  chips stay fixed above the scrolling list.
- The head and chip row never compress and the list owns its own scroll and
  paint area, so a long list cannot cut the chips or draw over them.

## Demo

`demo/showcase.html` renders the built page with ten invented projects; `demo/record-gif.mjs` records the README demo from it (serve the parent directory on port 8766 first, see the script header).

`demo/mockup.html` is a standalone mockup: one file, no build, no network, no
app. Open it directly (`file://` works) or send it to someone — it shows the
four sections, the fourth **Group by** mode, the run clock, the needs-you
hand-off, and the phone layout.

| Desktop (light) | Tour | Dark (English) | Phone |
| --- | --- | --- | --- |
| ![Desktop](docs/mockup-desktop.png) | ![Tour](docs/mockup-tour.png) | ![Dark](docs/mockup-dark.png) | ![Phone](docs/mockup-mobile.png) |

What the controls do:

- **▶ Play scenario** — a Session starts, asks for an approval, resumes, then
  finishes, so the rows move between Working, Needs you, and Recent with the
  clock running.
- **Tour** — five steps that highlight the Group by entry, each section, and the
  phone drawer.
- **View options** (the sliders button) — switch between WorkSpace, Workspace
  Tree, In one list, and Inbox on the same data.
- **VI / Dark** — language and theme; `?lang=en&scheme=dark#tour` opens the tour
  in English on the dark theme.
- Rows archive from their trailing button, sections fold from their chevron, and
  the search button filters titles and folders.

Every session in the mockup is invented; nothing is read from a real
installation.

## Development

```sh
npm run build   # esbuild → lib/client.js (React external, module-loader wrapper)
npm test        # node --test: model rules + a shallow render of the built bundle
```

`demo/index.html` renders the page offline with mock Sessions: serve the directory
that CONTAINS this repository (`npm run demo`, then open
`http://127.0.0.1:8766/dsh-session-inbox/demo/index.html?lang=vi&scheme=dark`), so
the demo can also read the DeepSeek Harness theme tokens beside it. `npm run
capture` regenerates `docs/*.png` with the installed Chrome through
`playwright-core` (`PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs`).

`src/inbox/model.js` holds the grouping rules as pure functions;
`src/client.jsx` is the page and the two slot registrations.

## License

MIT
