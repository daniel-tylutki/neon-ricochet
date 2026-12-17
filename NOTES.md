# Handoff notes

Newest entry first. Updated in every commit, then pushed.

## 2026-12-17

- Done: the mouse pointer is locked to the game while playing (pointer lock; `setPlaying` in input.js), so it can not leave the window; the crosshair is clamped to the view. Released on pause, death, upgrades and the menu; losing it (Esc, alt-tab) pauses. Needs a check in a real browser: headless Chrome can not grant the lock.
- Done: open world enemies now target by range, not zone: they notice you within 350px with a clear view (`NOTICE_R` in enemies.js), chase across zone borders until you are 750px away (`LOSE_R`), then stay and wander where they lost you. Tested in headless Chrome.
- Done: enemy health now grows roughly quadratically after threat 12 instead of exponentially (threat 45 is about 23x base, was about 485x). Affects arena waves and bosses too. Not yet play-tested.
- Done: open world enemies only chase you while you're in their own zone; they give up and head home when you leave it (bosses already did this via lairs). Not yet play-tested in a browser. Replaced by the range-based targeting above.
- Done: open world and arena modes; Netlify publishes `site/`; enemies now path around walls instead of pushing into them.
- Done: added CLAUDE.md and these notes; every commit now updates them.
- In progress: nothing recorded yet. If the laptop has unpushed work, push it and add it here.
- Next: not written down yet.
