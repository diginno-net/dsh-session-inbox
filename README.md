# dsh-session-inbox

**English** · [Tiếng Việt](README.vi.md) · [中文](README.zh.md)

Inbox page for DeepSeek Harness (DSH): every conversation across every project on one page, sorted by what it needs from you — waiting for your answer, running, finished but unread, or seen.

![Inbox demo: list, project search by initials, projects, table, board, and full-text search](docs/inbox-demo.gif)

The demo plays `demo/showcase.html` with invented sample data (10 projects, 46 conversations) at real speed. [MP4 version](docs/inbox-demo.mp4).

## Why

The DSH sidebar lists conversations by project. That answers "where is that conversation", not "what is waiting for me". A run blocked on an approval, a run still going in another project, and a run that finished while you were busy elsewhere look the same until you open every group. The Inbox groups the same conversations by the action they need.

## Features

- **Four status tiles**: Needs you · Running · Finished, unread · Seen. Click one to filter every view. A run whose last turn failed counts as *Needs you* with a red `Failed`.
- **Four views**, keys `1`–`4`:
  - **List**: grouped by status; each row has a project avatar, a coloured project tag, the agent's latest reply, a status pill, and its age.
  - **Projects**: one card per project with "2 waiting · 1 running · 3 new" and its most urgent conversations; busiest projects first.
  - **Table**: status, project, title with the latest reply, model, last update.
  - **Board**: one column per status; cards with project, title, reply, status, and model.
- **Project search**: press `P` and type a name or its initials. `nw` finds `northwind-api`, `bs` finds `billing-service`, and `san pham` finds `📦 Sản phẩm` because accents are ignored. `Enter` picks the best match. Quick switch uses the same matching.
- **Collapse and expand**: click a group heading, project card, or board column to fold it; `C` or **Collapse all** folds every group in the current view. The choice is kept per browser.
- **Phones**: tiles in one row, one-line rows with the status as an icon, the table scrolls sideways, and the board stacks its columns.
- **Full-text search**: press `/` to filter by title, project, or the agent's latest reply.
- **Keyboard**: `J`/`K` select, `Enter` opens, `E` archives, `C` collapses, `Esc` closes; `⌘I` on Desktop (`⌘⌥I` on Web) opens and closes the page.
- **Detail panel** (`J`/`K`): the last request, the agent's last reply as Markdown, `Approve` / `Reject` for a pending tool approval, and a **Continue** box that sends a follow-up into the conversation without opening it.
- **+ New task**: a prompt, a project, and an agent preset; opens a new conversation with the prompt in the composer.
- **Quick switch** (`⌘K` / `Ctrl+K`, or the sidebar-foot button): jump to any conversation; project chips narrow the list. On a phone it fills the screen.
- Colours come from the DSH theme, so light, dark, and custom themes follow the app. English, Vietnamese, and Chinese copy follow the app locale.

Subagent conversations and never-prompted blank ones stay out of the inbox: the first belongs to its parent's transcript, the second carries no news.

## Install

Requires a DeepSeek Harness build with profile bundles (tested on `0.2.1`).

```sh
git clone https://github.com/diginno-net/dsh-session-inbox.git
cd dsh-session-inbox
npm install
npm run build
dsh plugin --profile desktop add link:$(pwd)
```

The package ships `cordis.patch.yml`, which inserts the `session-inbox` entry; `plugin add` also appends the package to the profile's bundles. Reload the window (`⌘R`) to load the page. The Host route below needs an app restart (quit and reopen) after install or after a change to `src/host.js`; until then the page works with titles and statuses only.

Remove it with:

```sh
dsh plugin --profile desktop remove dsh-session-inbox
```

## How it works

The page reads the standard client hooks the app already publishes: `useSessions`, `useSessionStatus`, and `useWorkspaces`. The agent's latest reply, failure flag, steps, agent preset, and model are not in those hooks, so the Host face serves one read-only route:

```
GET /api/session-inbox.details?id=<session>&v=<updatedAt>[&id=…&v=…]   →  { items: { <id>: details }, ready }
```

It folds each Session log (`foldDetails` in `src/inbox/details.js`), caches the fold by the `updatedAt` the browser passes, reads at most four logs at once, and answers for at most 60 Sessions per request. The route sits behind the app's own authentication. A running Session is re-read at most every 2.5 s; others only when their `updatedAt` moves.

Notes:

- The "Running 3m" clock starts when the page first sees a run start. DSH records the last change, not when the current run began, so a run that started before the page opened shows `Running` without a duration.
- Archive is refused while a Session is running; the row shows the refusal instead of pretending it moved.
- Long groups fold behind **Show more**, so a year of conversations does not paint hundreds of rows at once.

## Development

```sh
npm run build   # esbuild → lib/client.js and lib/host.js
npm test        # node --test: grouping rules, project search, Host fold, a shallow render of the built page
```

- `src/inbox/model.js`: grouping and search rules as pure functions.
- `src/inbox/details.js`: the Session-log fold behind the Host route.
- `src/client.jsx`: the page, Quick switch, and the slot registrations.
- `demo/showcase.html`: the page offline with invented data. Serve the directory that contains this repository (`cd .. && python3 -m http.server 8766`) and open `http://127.0.0.1:8766/dsh-session-inbox/demo/showcase.html`. `demo/record-gif.mjs` records the README demo from it.
- `demo/mockup.html`: an earlier standalone mockup of the sidebar modes; one file, opens from `file://`.

Every image and video in this repository comes from invented data; no real conversation, path, or client name is published.

## License

MIT
