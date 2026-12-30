# Asset Requirements

## Minimum Viable Pet

Required:

- Transparent full-body PNG, front-facing.
- Enough padding so ears, hair, feet, and tail are not cut off.
- Character centered and upright.

Supports:

- Idle bob.
- Speech bubble.
- Simple lip sync overlay.
- Simple blink.

## Recommended Sprite Sheet

Ask for:

- Full-body idle pose.
- Body/base without face parts if possible.
- Open eyes and closed eyes.
- Normal mouth and open mouth.
- One moving decorative part: ears, hair, ribbon, accessory, or tail.
- Grabbed pose if the pet can be dragged.

Keep all parts separated with transparent background and no labels over the art.

## Best Layer Layout

Layer/source names:

- `body_base`
- `eyes_open`
- `eyes_closed`
- `mouth_normal`
- `mouth_open`
- `ears_normal` / `ears_down`
- `hair_normal` / `hair_sway`
- `tail_normal` / `tail_sway_1` / `tail_sway_2`
- `grab_pose`

If the character has no animal ears or tail, replace those with hair, ribbon, hand, accessory, or expression parts.

## Update Guidance

For outfit changes, prefer a new full-body idle plus matching part sheet. Do not reuse old mouth/eye/tail parts if the face scale or body position changed; extract fresh parts from the new sheet.
