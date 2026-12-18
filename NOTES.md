# Handoff notes

Newest entry first. Updated in every commit, then pushed.

## 2026-12-18

- Done: main menu mode descriptions updated for ten zones and five bosses in the open world, and a boss every tenth wave in the arena (index.html).
- Done: the pointer lock now stays on through the pause and upgrade screens, where the game draws its own menu cursor (#vcur, `updVCursor` in input.js) that hovers and clicks buttons. So Chrome's "press Esc to show your cursor" notice shows once per game instead of after every upgrade. Released on the title and game-over screens; Esc still always releases it.
- Done: arena bosses now come every 10 waves instead of 5 (`BOSS_EVERY` and `isBossWave` in enemies.js): Warden 10, Striker 20, Reactor 30, Twins 40, Glitch 50, then repeat. Bosses now arrive at higher waves, so they have more health when met.
- Done: new zone and boss. The open world is now a 3x3 grid plus the Null Sector above Gale Reach (world.js: WCOLS/WROWS, ZGRID, VOID_CELLS for the two solid corner cells; world size 3840x2880; minimap follows the shape). Its boss, The Glitch (bosses.js updGlitch, draw.js drawGlitch), drifts through walls (glitchBounds keeps it in the world), blinks to a telegraphed spot with a ring burst, sprays static and spins a pixel cross. It is the fifth arena boss (wave 25). Enemy health after threat 12 is now quartic: about 6x at 20, 24x at 30, 71x at 40, 172x at 50.
- Done: a sleeping boss heading back to its lair no longer hurts the ship on contact or wakes from it (shots already passed through it), and outside its own zone it is drawn as a faded ghost (player.js contact loop, draw.js drawEnemy). Bosses can still follow you out of their zone.
- Done: the upgrade screen animates in (style.css: backdrop dims, title settles, cards rise in one after another, about 0.6s; off with reduced motion). Picks open at 550ms (`upgReady` in upgrades.js) so a card can not be picked mid-animation.
- Done: the touch joystick knob is limited by distance, so it moves on a circle instead of sliding into square corners (drawing only; movement was already circular).
- Done: fixed touch controls broken by the pointer lock. A tap that started a game requested the lock (touchscreens can grant it) and the next touch broke it, which paused the game. The lock is now mouse-only (`lastPointer` in input.js); a touch releases it without pausing. Confirmed working by the user.
- Done: the game now also publishes to GitHub Pages on every push (`.github/workflows/pages.yml`): https://daniel-tylutki.github.io/neon-ricochet/. Netlify ran out of plan credits and paused production deploys, so neonricochet1.netlify.app is stuck on the crosshair version until the next billing cycle. High scores are saved per site, so scores on the Netlify address do not carry over.
- Done: fixed enemy bullets losing their red glow after the Chrome tab flashes grey. That flash is the GPU process crashing or resetting; Chrome restores the main canvas but cached sprite canvases come back blank. canvas.js now drops the glow sprites, minimap and vignette caches on `contextrestored`. Reproduced and verified with Browser.crashGpuProcess in headless Chrome.
- Done: the crosshair is now white with a dark outline and a centre dot (`drawCrosshair` in render.js), drawn last in screen space so nothing covers it and it does not shake. Also fixed the kill zoom kick nudging the wave/zone banner text.
- Done: normal enemies no longer drop health in the open world (was 4%, 12% at low hp). Elites still drop it 25% of the time, bosses drop three, and the zone health pads are unchanged.
- Done: enemy health after threat 12 is now roughly cubic (`hpScale` in enemies.js), between the quadratic curve (too easy late on) and the old exponential one: about 6x base at threat 20, 17x at 30, 39x at 40, 75x at 50. Not yet play-tested on a long run.

## 2026-12-17

- Done: removed the short freeze (hit-stop) on normal kills, which felt like lag in big fights. Kills now get a colour flash at the kill point (`killPop` in effects.js, `POP_LIFE` in render.js) and a small zoom kick of the view, capped at 2.5% and off with reduced motion. Boss kills and the player death still freeze briefly. A lag investigation found the main cost on big high-DPI screens is canvas pixel count (13M+ pixels a frame); an attempted fix was reverted at the user's request.
- Done: the mouse pointer is locked to the game while playing (pointer lock; `setPlaying` in input.js), so it can not leave the window; the crosshair is clamped to the view. Released on pause, death, upgrades and the menu; losing it (Esc, alt-tab) pauses. Needs a check in a real browser: headless Chrome can not grant the lock.
- Done: open world enemies now target by range, not zone: they notice you within 350px with a clear view (`NOTICE_R` in enemies.js), chase across zone borders until you are 750px away (`LOSE_R`), then stay and wander where they lost you. Tested in headless Chrome.
- Done: enemy health now grows roughly quadratically after threat 12 instead of exponentially (threat 45 is about 23x base, was about 485x). Affects arena waves and bosses too. Not yet play-tested.
- Done: open world enemies only chase you while you're in their own zone; they give up and head home when you leave it (bosses already did this via lairs). Not yet play-tested in a browser. Replaced by the range-based targeting above.
- Done: open world and arena modes; Netlify publishes `site/`; enemies now path around walls instead of pushing into them.
- Done: added CLAUDE.md and these notes; every commit now updates them.
- In progress: nothing recorded yet. If the laptop has unpushed work, push it and add it here.
- Next: not written down yet.
