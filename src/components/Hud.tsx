import type { HudSnapshot } from '@/game/types';

export function Hud({ hud }: { hud: HudSnapshot }) {
  const hpFrac = Math.max(0, Math.min(1, hud.hp / hud.maxHp));
  const dashReady = hud.dashCooldown <= 0;
  const ultReady = hud.energy >= 100;

  return (
    <div className="absolute top-0 left-0 right-0 p-4 flex items-start justify-between pointer-events-none font-mono">
      <div className="space-y-2">
        <div className="w-72">
          <div className="flex justify-between text-[10px] tracking-widest text-neutral-400 mb-1">
            <span>INTEGRITY</span>
            <span className={hpFrac < 0.3 ? 'text-red-400 animate-pulse' : 'text-amber-300'}>
              {Math.ceil(hud.hp)}/{hud.maxHp}
            </span>
          </div>
          <div className="h-3 bg-black/70 border border-neutral-700/80 rounded-sm overflow-hidden">
            <div
              className="h-full transition-[width] duration-150"
              style={{
                width: `${hpFrac * 100}%`,
                background: 'linear-gradient(90deg, #ff2a4d, #ffd700)',
                boxShadow: '0 0 10px rgba(255,215,0,0.5)',
              }}
            />
          </div>
        </div>

        <div className="w-72">
          <div className="flex justify-between text-[10px] tracking-widest text-neutral-400 mb-1">
            <span className={ultReady ? 'text-fuchsia-300' : ''}>VOID ENERGY</span>
            <span className={ultReady ? 'text-fuchsia-300 animate-pulse' : 'text-cyan-300'}>
              {ultReady ? 'PRESS [L]' : `${Math.floor(hud.energy)}%`}
            </span>
          </div>
          <div className="h-2 bg-black/70 border border-neutral-700/80 rounded-sm overflow-hidden">
            <div
              className="h-full transition-[width] duration-150"
              style={{
                width: `${hud.energy}%`,
                background: ultReady
                  ? 'linear-gradient(90deg, #d946ef, #00e5ff)'
                  : 'linear-gradient(90deg, #0e7490, #00e5ff)',
                boxShadow: ultReady ? '0 0 12px rgba(217,70,239,0.7)' : '0 0 8px rgba(0,229,255,0.5)',
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] tracking-widest">
          <span className="text-neutral-400">DASH</span>
          <div className="w-24 h-2 bg-black/70 border border-neutral-700/80 rounded-sm overflow-hidden">
            <div
              className="h-full"
              style={{
                width: `${(1 - hud.dashCooldown / hud.dashCooldownMax) * 100}%`,
                background: dashReady ? '#00e5ff' : '#555',
                boxShadow: dashReady ? '0 0 8px rgba(0,229,255,0.6)' : 'none',
              }}
            />
          </div>
          <span className={dashReady ? 'text-cyan-300' : 'text-neutral-500'}>
            {dashReady ? 'READY' : `${hud.dashCooldown.toFixed(1)}s`}
          </span>
        </div>
      </div>

      <div className="text-right space-y-1">
        <div className="text-3xl font-bold text-amber-300" style={{ textShadow: '0 0 12px rgba(255,215,0,0.6)' }}>
          {hud.score.toLocaleString()}
        </div>
        <div className="text-[10px] tracking-widest text-neutral-400">
          HI-SCORE {hud.highScore.toLocaleString()}
        </div>
        <div className="text-[10px] tracking-widest text-neutral-500">
          WAVE {hud.wave}/3 {hud.enemiesLeft > 0 ? `· ${hud.enemiesLeft} HOSTILES` : ''}
        </div>
        {hud.combo > 1 && (
          <div
            className="text-xl font-bold text-cyan-300"
            style={{ textShadow: '0 0 14px rgba(0,229,255,0.8)' }}
          >
            x{hud.comboMult.toFixed(1)} <span className="text-sm text-neutral-300">{hud.combo} HIT COMBO</span>
          </div>
        )}
      </div>
    </div>
  );
}
