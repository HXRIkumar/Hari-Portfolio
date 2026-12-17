# Animation Plan

**22 October 2026 v6 context:** the room uses a 31° camera and four optional
discoveries: The MacBook, Field journal, Selected work and Process board.
Each discovery uses a 1.25-second finite cubic-out focus move owned by the
existing R3F clock. It suppresses automatic orbit and settles;
closing it restores the room. Entry captures the actual current camera pose,
including hover/discovery, before the 2.6-second screen transition. Guide DOM
entrances disable animation for reduced motion. See `STUDIO-V6.md` for the
current candidate and its verification; earlier version records retain prior QA.
Contact's in-room sheet has a 340 ms eased entrance and 180 ms exit, both disabled
for reduced motion. It pauses scene motion while open without changing the
visitor's saved-in-session pause choice. Its close timer is cleared on unmount.

Current event-driven studio choreography, updated 22 October 2026. This
supersedes the old scroll timeline for public routes. The old cinematic utilities
and development harness remain isolated reference/calibration code.
Earlier automatic/manual/hover production checks and DPR 1/2 warm
callback-cadence measurements are in `performance-strategy.md`. Those results
remain scoped to their tested implementations, not universal guarantees.

## Ownership

| Concern | Owner |
|---|---|
| Room → MacBook screen and return | R3F `useFrame` in `OfficeScene.tsx` |
| Automatic orbit, manual offsets, hover framing and coffee steam | The same R3F clock; explicit pause stops ambient work |
| Transition phase and handoff | Discrete React state in `StudioExperience.tsx` |
| Window entrance | Anime.js `waapi.animate` in `MacDesktop.tsx` |
| Window drag | Pointer capture, refs and CSS custom properties |
| Menus, dock, appearance, fitted/expanded layout | CSS and discrete React state |
| Public document scrolling | Browser native scroll |

The root provider does not run Lenis or GSAP. Once awakened, ambient office
motion deliberately schedules frames through R3F's demand loop. Anime.js does
not control the camera. Nothing per-frame enters React state or Zustand.

## Entrance sequence

`StudioPhase` is `office | entering | desktop`.

1. **Office:** responsive runtime-matched room poster and real introduction paint first.
   The first studio pointer movement or hovering/focusing an entry target
   requests the capability probe; activation requests it too. A positive
   capability decision then permits the scene to load.
   There is no automatic scene-start timer. The poster remains under the canvas
   while assets load.
2. **Enter:** the entry button, eligible Enter key, or a laptop click moves the
   phase to `entering`. The intro becomes inert and a compact terminal-style
   status overlay appears with a direct-desktop skip button.
3. **Travel/open:** R3F advances a progress ref from 0 to 1 over nominally 2.6 s.
   The camera uses a symmetric quartic ease. The lid moves from 60% open to fully
   open over the first 55% of progress; screen power ramps over progress 0.30–0.65.
4. **Align:** the target camera pose is computed from the measured screen anchor,
   world normal/up vectors, screen dimensions and viewport aspect. The screen
   fits both viewport width and height; the camera becomes perpendicular to it.
5. **Handoff:** after progress 0.96, projected screen corners set
   `--screen-x/y/w/h` on the DOM display. At progress 1, `onEntered` changes
   the phase once to `desktop`, enabling the real interface.
   The refined screen uses 98.4% of measured glass width and 97.2% height; runtime
   glass projection is separately exposed for fit checks, not inferred from a
   screenshot alone.

These values describe the current code, not measured elapsed timing under every
device/load condition. Progress uses elapsed time from the first active R3F frame;
return duration is proportional to the remaining travel. A slow frame therefore
does not stretch the full entrance by accumulating a capped delta. This controls
duration, not delivered frame rate. A 14-second entering timeout opens the direct desktop if the
scene cannot complete, and the user can skip sooner.

## Camera and room motion

The initial camera position is `(-17.2, 14.4, 23.6)`, looking toward
`(-0.6, -0.8, 0.2)`, with a 31° perspective field of view. The MacBook is
placed and scaled independently of the room export.

Automatic mode uses slow sine-based yaw/pitch offsets. Manual / Explore mode uses
pointer position plus bounded drag offsets; arrow keys work while the office
preview or camera controls are focused, and Home resets manual offsets. Dragging
must not also activate the laptop. Visibility changes suspend ambient work while
the page is hidden. Pause stops the ambient time and steam, but does not disable
explicit input or entry.

Hovering the actual MacBook damps toward a 40% shorter orbital radius and shifts
the look target toward its measured screen anchor. Moving away reverses that
preview. Hover uses a finite 1250 ms elapsed-time cubic-out tween in both
directions, rather than an asymptotic damp with a capped delta. This bounds its
settling time on slow/software renderers. Camera offsets/hover framing give way to the screen-normal target during
entry; the final interactive desktop must not drift with the pointer.

The Canvas uses `frameloop="demand"`. Progress changes and room pointer movement
invalidate frames, and the awake/unpaused office schedules further frames for
its orbit and steam. The paused room can settle and the final desktop does not
require a perpetual animation loop. Scratch `Vector3` and `Quaternion` objects
are reused in the hot path. Performance audits must distinguish active motion
from paused-room idle rather than treating all office frames as a leak.

## Return and expansion

“Back to the room” changes phase to `office`, hides/disables the DOM display
and reverses progress toward zero. Focus returns to the entry button. On the
direct `/os` route, that action navigates to the home entrance.

“Expand desktop” changes only the DOM layout; the desktop can fit back into its
MacBook screen. The direct no-scene path does not offer a fit-to-MacBook action.
Returning to the room remounts desktop app state on the next entry; it is not a
persistent operating-system session. Desktop preferences are saved independently;
open windows are not.

## Desktop motion and interaction

Window entrance, currently in `WindowFrame`:

```ts
waapi.animate(frame, {
  opacity: [0, 1],
  scale: [0.97, 1],
  y: [14, 0],
  duration: 330,
  ease: 'outCubic',
})
```

The returned animation is cancelled when its component unmounts. The animation
runs on a separate inner frame so it does not overwrite the outer window's
drag transform.

Windows stay mounted when minimized; dock restoration preserves their content
state. Closing unmounts them. Drag bounds keep window controls reachable; focused
title buttons have a 20 px arrow-key movement alternative and double-click
maximization. Window open/close/minimize actions update a polite announcement.

Spotlight opens via the menubar or Cmd/Ctrl+K, traps focus, supports arrow
selection and Return, and dismisses with Escape. Window motion must not interfere
with Spotlight's focus contract or a project's full-screen gallery.

## Reduced motion and fallback

At initial capability evaluation, reduced motion, phone-sized coarse-pointer
devices, low resource indicators, Save-Data and missing WebGL2 select the poster
path. Entry then shows the expanded DOM desktop directly, without a camera move
or a Three.js download. `/os` bypasses the scene regardless of capability.

Window entrance effects check `prefers-reduced-motion` and are omitted when set.
The short welcome overlay also clears immediately for that preference. CSS
motion should obey the same setting. A reduced-motion change while a scene is
already open is a separate browser behavior to validate; the capability hook
currently makes its main decision on mount.

## Validation required

Validate entry, direct skip, return, expansion and repeated use at different
viewport sizes. Check the fitted screen boundaries after resize, window dragging
and maximization, reduced-motion behavior, keyboard focus, slow/failed asset
loading and WebGL loss. Timing in source and a visually smooth local run are not
a measured 60 fps guarantee. See `performance-strategy.md`.
