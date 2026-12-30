# Mio Notifications

## Automatic T3 Code state

- Needs input is a pending approval or answer. It takes precedence over Blocked, which indicates a failed run. Ready means a completed result with unread activity. Keep each pending until it is resolved or explicitly acknowledged. Seeing the target thread acknowledges Ready or Blocked. Seeing an unresolved question or approval suppresses delivery while T3 is foregrounded, with the wait still active.
- Read `GET /api/orchestration/shell` every 15 seconds from the loopback address in T3's `userdata/server-runtime.json`. Send `X-T3-Orchestration-Protocol: 2`. Use the shell snapshot only. Do not query the internal SQLite database or submit T3 actions. If the connection fails or the V2 snapshot is incompatible, pause automatic delivery and retry on the next poll. A short-lived request may open and resolve between polls.
- For initial setup or renewal, use the canonical repository's `docs/automatic-notifications.md`. With T3 running, issue a session under the label `Mio Desktop Pet` with scope `orchestration:read` and TTL `30d`. Capture the bearer in memory and pass it as `MIO_T3_READ_TOKEN` for the initial launch. Clear the variable after launch. Electron `safeStorage` saves the session encrypted for the Windows user. Avoid displaying the token, saving plaintext, or reissuing a valid session just to test it.
- Verify a successful authenticated shell response and use the existing foreground detector. T3's last-visited time or an unambiguous matching T3 window title can confirm the target thread. Bringing an unrelated T3 thread to the foreground suppresses delivery without acknowledging another thread.
- Keep the bubble and Windows toast hidden while T3 Code, Codex, or ChatGPT desktop is foregrounded. A minimized target or a different foreground app permits delivery. Unavailable foreground data suppresses delivery. Windows notification settings and Electron Start menu registration can affect whether a toast is actually shown. A terminal running standalone Codex is treated as a terminal window.

## Manual fallback

Use this path for standalone Codex, unmonitored sessions, or unavailable T3 monitoring. `PermissionRequest` runs before a permission prompt may appear, `Stop` does not classify every failed turn, and `PostModelRequest` observes individual attempts that may be retried. These hooks cannot reliably supply all three standalone states. Monitored T3 threads use the automatic source.

- Run `status:approval*` for a real wait for approval, `status:error*` for a failure that needs attention, and `status:done*` for a substantial result. Use the same project suffix or `--label` throughout. For example, News uses `npm.cmd run status:approval:news`, `npm.cmd run status:error:news`, and `npm.cmd run status:done:news`. Household accounting uses the matching `:kakeibo` variants.
- If the project's manual approval workflow applies, enqueue the project-specific approval immediately before the approval-gated command and check for `status queued`. Once the approval ends, replace the matching entry with its result or clear the stale wait. `status queued` confirms a queue write. Display still depends on priority and the foreground check.
- Keep approval and error wording short and tell the user where to look, for example `Newsアプリを確認してね`. Avoid internal error details and a speaker prefix. Ready remains unread until acknowledgment. Legacy timeout flags are accepted for compatibility.
- `status:clear` empties the entire manual queue. Check for unrelated entries before using it and keep those notices intact. The live renderer takes manual events from `status-queue.json`. `status.txt` is a compatibility mirror written by the manual commands.

For project-specific setup and Windows notification details, read `docs/automatic-notifications.md` and `docs/codex-setup.md` in the Mio repository.
