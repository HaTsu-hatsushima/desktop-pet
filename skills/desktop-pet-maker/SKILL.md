---
name: desktop-pet-maker
description: Build and maintain Windows Electron desktop pets like Mio. Use for sprite and outfit changes, animation checks and demos, or Mio notifications driven by T3 Code thread state and the manual fallback queue.
---

# Desktop Pet Maker

## Core Workflow

1. Use `C:\Users\sweet\projects\desktop-pet` as the canonical Mio project. The earlier copy under `C:\Users\sweet\codex-projects` is historical.
2. Read the project `AGENTS.md` and documentation, then inspect `git status` and staged and unstaged diffs. Preserve existing changes. Confirm the running Electron instance points to the canonical project before testing live behavior. Stop or restart the running Mio only with user approval.
3. Keep the app shell stable. Prefer changing assets, sprite frame lists, and small config constants before changing Electron behavior.
4. Ask for or derive only the minimum new assets needed for the requested motion or outfit.
5. Preserve alignment: compose new frames onto the existing canvas size and compare alpha bounding boxes against the idle frame.

## Asset Strategy

Use these tiers:

- **One full-body PNG only**: support idle bob, speech bubble, simple lip sync overlay, and simple blink. Avoid promising natural ears, tail, walking, or grabbed poses.
- **Full-body PNG plus part sheet**: support blink, mouth, ear/hair/accessory motion, tail motion, and simple outfit updates.
- **Layered source or clean sprite sheet**: best for repeatable updates. Use this for seasonal outfits and higher-quality motion.

For detailed asset requirements and image-generation prompts, read:

- `references/asset-requirements.md`
- `references/image-generation-prompts.md`
- `references/motion-patterns.md`

## Implementation Patterns

- For Mio, the `mouth-open.png` overlay animates only for Needs input with a visible bubble. Native dragging and pointer grab take precedence over the notice pose.
- Blink: keep the idle frame fixed and alter only the eye pixels, or use closed-eye parts aligned to the idle face. Do not swap an entire face frame unless alignment is verified.
- Tail/hair/accessory motion: use the idle frame as the base, remove the old moving part if needed, and composite only the moving part from the motion frame.
- Missing ears: replace ear motion with blink, hair sway, ribbon sway, eye glance, hand wave, or expression changes.

## Mio Notifications

- Notify only for Needs input, Blocked, and Ready, in that priority order. Running, working, testing, and routine progress stay quiet.
- Suppress the bubble and Windows toast while T3 Code, Codex, or ChatGPT desktop is in the foreground. While the target app is minimized or another app is foregrounded, show the highest-priority pending notice as a bubble and send its Windows toast once. Keep notices pending until resolved or acknowledged and keep Ready unread until clicked or the relevant thread is verified as viewed. Deduplicate toasts by event ID.
- Poll the T3 Code V2 loopback read-only API every 15 seconds. On first setup or renewal, use an `orchestration:read` session valid for 30 days and store it with Electron `safeStorage` for the Windows user. Use `status:*` and `status-queue.json` for standalone Codex or other sessions without automatic monitoring.
- Read [Mio Notifications](references/mio-notifications.md) for initial setup, foreground and read-state behavior, fallback commands, and what standalone Codex hooks can observe.

## Verify Changes

- Use `node --check` on each changed JavaScript file and run `node --test test/notifications.test.js` when changing notification or animation behavior. Cover state transitions, priority, foreground and minimized cases, deduplication, current frame coverage, and grab precedence.
- Inspect every state and overlay against the active sprite generation. Do not put old sprites, `simple-backup` frames, or old walk assets into the current frame lists. Follow [Motion Patterns](references/motion-patterns.md) for Mio's animation mappings and the isolated eight-state demo.
- For live checks, leave unrelated notices alone. Confirm a focused target suppresses both delivery channels, another foreground app permits delivery, and clicking acknowledges the intended notice. Report separately whether Electron attempted a toast and whether Windows displayed it. Use the isolated demo to check animation without a live status or notification.

## Useful Commands

Start the normal Mio app from its project folder after verifying whether a live instance is already running:

```powershell
Set-Location C:\Users\sweet\projects\desktop-pet
npm.cmd start
```

For PNG inspection, use `scripts/analyze_png.py` from this skill:

```powershell
python C:\Users\sweet\.codex\skills\desktop-pet-maker\scripts\analyze_png.py C:\path\to\image.png
```

The installed skill is the working copy. For the repository recovery copy and synchronization procedure, see `docs/skill-recovery.md` in the Mio project.
