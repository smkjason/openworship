# Vision

OpenWorship aims to be a **simple, beautiful, free presenter for song lyrics and Bible verses** that any church can rely on during a live service.

> This document captures the current direction, not a fixed spec. **If you have questions, or something here seems wrong or unclear, please ask** (open an issue or ask the maintainer) before building on an assumption.

## Who it's for

Church volunteers running slides on a Sunday morning: often non-technical, under time pressure, with no room for surprises while the service is live.

## Principles

- **Simple:** the common path (pick a song, step through slides, clear the screen) should be obvious and fast, with keyboard control.
- **Beautiful by default:** large, high-contrast, well-set text that reads well on projectors and streams without tweaking.
- **Reliable when live:** the output never shows anything the operator didn't intend. Prefer fewer features done solidly.
- **Multiple outputs:** one operator drives several independent outputs (main projector, livestream, confidence monitor).
- **Free and open:** AGPL-3.0, no accounts or subscriptions required, works offline.

## MVP scope

- Library of songs (lyrics split into labeled slides such as Verse, Chorus, Bridge)
- Bible verses shown with their reference
- Operator window: library, slide grid, live preview, next/previous, clear
- At least two output windows, fullscreen on external displays when available

## Not yet (later, maybe)

- Song and Bible import, editing and search
- Themes and backgrounds, per-output styling (e.g. lower thirds for streams)
- Media (images, video), announcements, timers
- Stage display and remote control

These are open questions. Ask before starting on any of them.
