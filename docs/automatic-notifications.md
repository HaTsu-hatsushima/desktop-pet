# Automatic Mio notifications on Windows

Mio polls the T3 Code V2 shell endpoint every 15 seconds using a local read-only session. It shows Needs input, Blocked, and Ready in that order. Running turns, ordinary progress, and test runs do not notify. Open the relevant T3 thread or click the bubble or Windows notification to acknowledge a result. Viewing a thread with an unresolved question or approval only suppresses its notice while T3 is in the foreground. The notice clears when T3 resolves the request or you explicitly acknowledge it.

## One-time T3 setup

When Mio is ready to be restarted, quit it from its right-click menu and run the following from this project in PowerShell with T3 Code running. The command issues an `orchestration:read` session for 30 days. It captures the token without printing it and passes it to Electron for Windows user-bound encryption via `safeStorage`. The existing desktop shortcut can be used after that setup. Repeat this step when the session expires, or revoke the Mio session using T3's `auth session` commands if you no longer need it.

```powershell
$mioT3Cli = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.t3\bin\t3.cmd'
$mioT3Token = (& $mioT3Cli auth session issue --scope orchestration:read --ttl 30d --label 'Mio Desktop Pet' --token-only | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or -not $mioT3Token) { throw 'T3 read session setup failed.' }
$mioPreviousNodeMode = $env:ELECTRON_RUN_AS_NODE
try {
    $env:MIO_T3_READ_TOKEN = $mioT3Token
    Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
    Start-Process -FilePath (Resolve-Path 'node_modules\electron\dist\electron.exe') -ArgumentList '.' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden
} finally {
    $env:ELECTRON_RUN_AS_NODE = $mioPreviousNodeMode
    Remove-Item Env:MIO_T3_READ_TOKEN -ErrorAction SilentlyContinue
    Remove-Variable mioT3Token -ErrorAction SilentlyContinue
}
```

T3 discovery uses the published server's loopback host and port from `userdata/server-runtime.json`. The token goes only to that loopback endpoint. The integration does not access the T3 SQLite database, borrow T3's own login, or submit T3 actions. A failed response or incompatible snapshot pauses T3 notices until a valid snapshot returns. A poll can miss a request that opens and resolves between polls.

Exact T3 foreground-thread confirmation uses the shell's last-visited time or a unique project/thread window title. An ambiguous or changed title requires a click or a confirmed visit from T3. Standalone queue entries lack a thread ID and require a click or a manual queue update. The foreground check recognizes the T3 Code, Codex, and ChatGPT desktop processes. A terminal hosting the standalone Codex CLI is treated as a terminal window.

## Windows delivery and manual fallback

Windows toasts depend on notification settings and Electron's Start menu registration. For this unpackaged app, pin `node_modules\electron\dist\electron.exe` to Start if Windows does not show the toast. Mio remembers previously delivered notices so revisiting the app or restarting Mio does not resend them.

The commands in [Codex Setup](codex-setup.md) are the manual fallback. `status:approval*`, `status:error*`, and `status:done*` still use the existing message presets and queue. The old completion timeout flags are accepted for compatibility. A manual approval for the same scope is replaced by an error or completion. `status:clear` clears the manual queue. In a monitored T3 thread, the API can supply state without a status command.

Standalone Codex hooks are a separate integration. `PermissionRequest` fires before a prompt may appear, and `Stop` cannot distinguish every case of a failed turn from a successful finish. `PostModelRequest` reports individual model attempts, including failures that can be retried. These events are insufficient to classify every standalone error or conversational question reliably, so this implementation uses the manual queue for standalone Codex.

- [T3 Code shell access and compatibility](https://github.com/pingdotgg/t3code/issues/10929)
- [Codex hooks](https://developers.openai.com/codex/hooks)
- [Electron notifications](https://www.electronjs.org/docs/latest/tutorial/notifications)
