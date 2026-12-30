# Motion Patterns

## Always Safe

- Idle bob: CSS/JS transform only.
- Blink: eye-only frame or overlay.
- Lip sync: mouth-only overlay, disabled while grabbed.

## Character-Specific Idle Motions

Use the character's natural moving parts:

- Animal ears: ear fold, ear twitch.
- Tail: tail sway.
- Long hair: hair sway.
- Short hair: small bang sway or head bob.
- Ribbon/hat/accessory: accessory sway.
- Human character: blink, eye glance, hand wave, head tilt.

## Avoid

- Swapping full-body frames for tiny motions unless alignment is verified.
- Moving the whole face for blink or lip sync.
- Using different outfit sheets for only one part unless the scale and lighting match.

## Verification Checklist

- Alpha bounding box matches or intentional differences are limited to the moving part.
- Face and body pixels are unchanged for blink, lip sync, and tail-only motions.
- Grabbed pose hides lip sync overlays.
- Review every frame and overlay together for outfit, color, scale, alignment, and transparency. Check the actual file references as well as their visual appearance.

## Current Mio Animations

| State | Current motion |
| --- | --- |
| Idle | Gentle bob with the current idle sprites. |
| Blink | Current closed-eye frames and the idle pose. |
| Ear | Current ear fold and idle frames. |
| Tail | Current tail and idle frames. |
| Needs input | Two ear movements with a short pause, using `pet-idle-1.png` and `pet-ear-1.png`. The mouth overlay moves when the bubble is visible. |
| Ready | A brighter bounce with current idle and tail frames. |
| Blocked | Current folded ears with an occasional blink. |
| Grab | The current `pet-grab-1.png` pose. Dragging takes precedence over the notification pose. |

Use the current Mio generation for every frame. The May 16 `pet-ear-2.png`, `*-simple-backup.png`, and legacy `pet-walk-*.png` files are retained assets outside the active animation lists. Compare `src/renderer.js` and the initial images in `src/index.html` against the current asset set. A contact sheet helps spot a mismatched face or outfit. Use the skill's `scripts/analyze_png.py` to compare transparency bounds when alignment matters.

## Eight-state Demo

Tell the user before starting that the order is Idle, Blink, Ear, Tail, Needs input, Ready, Blocked, Grab. The demo shows the label in a bubble for four seconds per state, for about 32 seconds total. Grab is displayed without dragging.

Use `scripts/animation-demo.js` from the canonical project root for this check. It opens a separate window with the same renderer and a temporary Electron profile. The demo closes itself and neither reads nor changes the live status queue or sends Windows toasts. The running Mio stays available.

```powershell
$mioPreviousNodeMode = $env:ELECTRON_RUN_AS_NODE
try {
    Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
    $mioDemo = Start-Process -FilePath (Resolve-Path 'node_modules\electron\dist\electron.exe') `
        -ArgumentList 'scripts/animation-demo.js' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -Wait -PassThru
    if ($mioDemo.ExitCode -ne 0) { throw 'Mio animation demo failed.' }
} finally {
    $env:ELECTRON_RUN_AS_NODE = $mioPreviousNodeMode
}
```

Check label order, pacing, frame consistency, and automatic closing. Run `node --test test/notifications.test.js` to cover the full frame list, the demo sequence, and return to the ordinary notification pose after a grab.
