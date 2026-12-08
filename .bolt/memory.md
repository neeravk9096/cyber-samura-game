# Project memory

## Product intent & audience

- Project: "SHADOW OF THE VOID" — a 2D side-scrolling hack & slash / cyberpunk action platformer game (not a website).
- Runs in-browser at 60 FPS with delta-time physics, consistent across 60Hz/144Hz refresh rates.
- Framework: Vite + React, but the game itself is modular vanilla TS/JS on HTML5 Canvas with a thin React wrapper for HUD/screens.
- Players: casual browser gamers who want an arcade action experience; accessible via click-to-start.

## Brand personality & voice

- Dark luxury cyberpunk aesthetic: obsidian black/charcoal base with metallic gold and cyan neon accents.
- Energetic, punchy, "juicy" tone — heavy impact feedback, boss-fight intensity, neo-Tokyo mood.
- UI copy is terse and thematic: "INITIALIZE RUN", "CRIT! -75", "DEFLECT!", "RESTART".

## Visual design & UX direction

- Palette: deep black/charcoal backgrounds, metallic gold + cyan neon accents, red/gold health gradient, purple Void energy bar, green nanite pickups.
- World art: rainy neo-Tokyo rooftop, three-layer parallax skyline with lit windows, flickering Japanese neon billboards, falling rain, scanlines, vignette.
- Effects vocabulary: floating damage numbers, screen shake on heavy impacts, 3-frame hit-stop, golden ring burst on double-jump, shadow afterimages on dash, glowing particle trails.
- Player character: pixel-style cyber samurai, black coat, glowing gold katana, animated run/jump/slash poses (all drawn in code — no external assets).
- HUD: minimalist top-left (health, dash cooldown, energy bar, score, combo multiplier x1.0–x4.0, high score). Screens: start (title + controls + glowing CTA), pause (P/ESC), game-over/victory with stats.
- All icons from lucide-react where UI icons are needed (per `.bolt/prompt` global rules).
- Audio is fully synthesized via Web Audio API: 140 BPM dark synthwave/koto loop, phonk drums, 808 bass; SFX for slashes, deflect pings, dash whooshes, boss slams, chip chimes — no audio files.

## Decisions, constraints & rationale

- Canvas rendering with modular TS source files (`types`, `audio`, `entities` incl. enemies, `renderer`, `game` engine class) + React components for HUD/menus — keeps game logic framework-agnostic and clean.
- Audio 100% Web Audio API synthesis — avoids external asset dependencies entirely.
- React UI reads game state via a publish/subscribe pattern from the Game class rather than the game depending on React.
- Player abilities implemented: run, double-jump, dash (0.25s i-frames, 1s cooldown), drop-through ledges (S+Jump), wall-slide/wall-jump, 3-hit combo, timing-based deflect that reflects bullets, "Void Slice" ultimate (time-slow, screen-wide damage at 100% energy).
- Enemies: Cyber Drones (2s laser interval), Neon Enforcers (telegraphed melee), KAGE-01 mini-boss at Wave 3 (shield, shockwaves, burst fire).
- Collectibles: gold data chips (+100 score, +10% ultimate) and green health pickups.
- High score persisted in localStorage.
- Controls support both keyboard and mouse (J/left-click attack, K/right-click parry).
- Victory flow: run ends with victory screen ~1s after boss death showing full stats.

## Open questions & assumptions

- Sprite requests (character sheet, transparent background) were fulfilled by in-code drawn pixel art rather than image assets — real sprite sheets could replace this later.
- Only one level/wave progression exists (3 waves ending in boss); no level select, difficulty modes, or gamepad support yet.
- Mobile/touch controls are not implemented.
- Web Audio requires a user gesture to start — assumed the INITIALIZE RUN click satisfies this.