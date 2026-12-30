# Codex Setup

This note helps a new Codex chat or a newly cloned PC continue Mio Desktop Pet work safely.

## Project Location

- This repository is the canonical Mio Desktop Pet project.
- Do not use an old mixed workspace copy such as `C:\Users\sweet\codex-projects\desktop-pet` for status comments or development.
- On the user's main PC, the active local path is usually `C:\Users\sweet\projects\desktop-pet`.
- On another PC, use the folder where this repository was cloned.

## First Checks

Run these checks before editing or launching Mio:

```powershell
Get-Location
git status --short --branch
git remote -v
Test-Path node_modules
```

If `node_modules` is missing, run:

```powershell
npm.cmd install
```

Confirm Electron:

```powershell
npx.cmd electron --version
```

## Mio Status Comments

For monitored T3 Code threads, follow [Automatic Mio notifications](automatic-notifications.md). The commands below are for sessions without automatic monitoring.

Use the manual queue for Needs input, Blocked, and Ready.

- Do not show a bubble just because a new chat or project started.
- Do not show bubbles for normal chat, routine progress, or short status updates.
- For approval and error notices, keep the bubble simple: only tell the user where to look, such as `Newsアプリを確認してね`.
- Before approval-gated or elevated commands, run the matching `status:approval*` command immediately before the approval-gated command. The approval command enqueues a Needs input notice. The window focus check controls when it appears.
- Mandatory approval order:
  1. Decide the project label or project-specific status command.
  2. Run the matching Mio command from the Desktop Pet project folder.
  3. Confirm the command output says `status queued`.
  4. Only then run the approval-gated command.
  5. If the Mio command fails, do not run the approval-gated command yet; fix or report the notification failure first.
- While approval is waiting, keep its entry pending. Afterward, enqueue `status:error*` for a blocker or `status:done*` for a substantial result using the same label. Acknowledge the old entry if no follow-up is needed.
- Use `status:done*` only for long work, substantial implementations, multi-step debugging, or tasks where the user may be away.

Project-specific commands:

```powershell
npm.cmd run status:approval:pet
npm.cmd run status:error:pet
npm.cmd run status:done:pet

npm.cmd run status:approval:news
npm.cmd run status:error:news
npm.cmd run status:done:news

npm.cmd run status:approval:kakeibo
npm.cmd run status:error:kakeibo
npm.cmd run status:done:kakeibo

npm.cmd run status:clear
```

For a project without a dedicated command, use a label:

```powershell
npm.cmd run status:approval -- --label="Project Name"
npm.cmd run status:error -- --label="Project Name"
npm.cmd run status:done -- --label="Project Name"
```

## Verification

Run syntax checks after JavaScript changes:

```powershell
node --check main.js
node --check preload.js
node --check scripts\status.js
node --check src\renderer.js
```

Run `node --test test/notifications.test.js` to check notification behavior and the eight-state demo sequence. `status:clear` clears the entire manual queue. Check for other pending notices before using it.

For GUI smoke tests, launch briefly with:

```powershell
npm.cmd start
```

Stop or restart an existing Mio only after the user confirms it is OK.
