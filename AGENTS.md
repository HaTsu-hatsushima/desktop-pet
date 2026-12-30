# Desktop Pet Project Notes

## Response and Operation

- This project is a Windows Electron desktop pet named Mio.
- Treat this repository as the canonical Mio Desktop Pet project for future Codex chats and cloned workspaces.
- For clone/setup and portable Codex workflow details, read `docs/codex-setup.md`.
- Keep changes small and focused.
- Use `npm.cmd`, not `npm`, from PowerShell.
- Start the app with `npm.cmd start`.
- The desktop shortcut runs `start-desktop-pet.vbs`.
- Do not use any old mixed workspace copy of Desktop Pet for status comments or future development.

## App Behavior

- With [automatic T3 notifications](docs/automatic-notifications.md) configured, Mio reads the thread state itself. Use the status commands below as a fallback for threads without automatic monitoring.
- `main.js` owns the transparent always-on-top Electron window.
- After changes to `main.js`, `preload.js`, `src/renderer.js`, or notification queue behavior, restart Desktop Pet so the running pet loads the new logic.
- The window is draggable and stays out of the taskbar.
- Notify only for Needs input, Blocked, and Ready, in that order. Keep routine work and testing quiet. The bubble and Windows toast are suppressed while T3 Code, Codex, or ChatGPT desktop is foregrounded. A minimized target or another foreground app allows delivery.

## Manual Queue Fallback

- Use these commands for standalone Codex or sessions without automatic T3 monitoring. `status-queue.json` is the manual queue and `status.txt` is its legacy compatibility mirror.
- Avoid adding a speaker prefix such as `Mio:` in bubble text; the pet is the speaker.
- Approval and error bubbles should only tell the user where to look, such as `Newsアプリを確認してね`; do not try to describe detailed approval or error state in the bubble.
- Do not show Mio comments just because a new chat or new project started.
- Use the project-specific `status:approval*` command immediately before commands that require user approval. The command enqueues Needs input immediately. Delivery depends on focus and notice priority.
- Mandatory approval order:
  1. Decide the project label or project-specific status command.
  2. Run the matching Mio command in this Desktop Pet project folder.
  3. Confirm the command output says `status queued`.
  4. Only then run the approval-gated command.
  5. If the Mio command fails, do not run the approval-gated command yet; fix or report the notification failure first.
- Project-specific approval commands:
  - Desktop Pet work: `npm.cmd run status:approval:pet`
  - Household-accounting automation work: `npm.cmd run status:approval:kakeibo`
  - News app work: `npm.cmd run status:approval:news`
  - 体調管理帳 一部自動化 work: `npm.cmd run status:approval:taicho`
  - Other projects: `npm.cmd run status:approval -- --label="<project-or-chat-name>"`
- Keep the approval entry pending while the Codex approval UI is waiting. After the command returns, enqueue `status:error*` for a blocker or `status:done*` for a substantial result using the same scope. Acknowledge the entry if no follow-up notice is needed.
- For News app work, prefer `status:approval:news`, `status:error:news`, and `status:done:news`.
- For household-accounting automation work, prefer `status:approval:kakeibo`, `status:error:kakeibo`, and `status:done:kakeibo`.
- For new chats or projects without a dedicated status script, pass a label such as `npm.cmd run status:approval -- --label="<chat-name>"` so Mio shows the source chat.
- Use `npm.cmd run status:error` when a task fails and the user should notice the problem; the notice stays pending until acknowledged or replaced.
- Use `npm.cmd run status:done` only when long work, substantial implementation, or multi-step debugging is completed and the user should be notified; the notice stays unread until acknowledged.
- Prefer the Desktop Pet-specific scripts (`status:*:pet`) when the work is about Mio or this Electron app so the project name stays visible in the bubble.
- Use the same `--label` value consistently for approval, error, and done notices in a new chat.
- `npm.cmd run status:clear` empties the entire manual queue. Check for unrelated pending notices before using it.

## Sprite Assets

- Sprite assets live in `assets/`.
- Current key frames:
  - `pet-idle-1.png`, `pet-idle-2.png`
  - `pet-blink-1.png`, `pet-blink-2.png`
  - `pet-ear-fold.png`, `pet-ear-1.png`
  - `pet-tail-1.png`, `pet-tail-2.png`
  - `pet-grab-1.png`
- Prefer true transparent PNG sources when replacing sprites.
- When cutting frames from a sheet, keep frame canvases aligned to avoid visual jumps.

## Motion Rules

- Idle state floats gently.
- Idle randomly triggers blink, ear, or tail motion.
- Dragging/moving the pet uses the grabbed pose, not walking.
- Walking frames are currently retained as assets but are not the active drag behavior.

## Verification

- On a newly cloned PC, first confirm the active project folder, `git remote -v`, `npm.cmd install` if `node_modules` is missing, and `npx.cmd electron --version`.
- Run syntax checks after JS changes:
  - `node --check main.js`
  - `node --check preload.js`
  - `node --check scripts\status.js`
  - `node --check src\renderer.js`
- Run `node --test test/notifications.test.js` for notification behavior and the eight-state animation sequence. The isolated demo entry point is `scripts/animation-demo.js`.
- For GUI smoke tests, launch briefly with `npm.cmd start` and stop Electron afterward.
