import type { GameStats } from '@/game/types';

export function EndScreen({ victory, stats, highScore, onRestart }: { victory: boolean; stats: GameStats; highScore: number; onRestart: () => void }) {
  const isRecord = stats.score >= highScore && stats.score > 0;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm font-mono">
      <h2
        className={`text-5xl font-bold tracking-[0.3em] ${victory ? 'text-amber-300' : 'text-red-400'}`}
        style={{ textShadow: victory ? '0 0 28px rgba(255,215,0,0.6)' : '0 0 28px rgba(255,42,77,0.5)' }}
      >
        {victory ? 'VICTORY' : 'GAME OVER'}
      </h2>
      <p className="mt-2 text-xs tracking-widest text-neutral-400">
        {victory ? 'KAGE-01 ELIMINATED · THE ROOFTOPS ARE YOURS' : 'THE VOID CLAIMS ANOTHER SHADOW'}
      </p>

      <div className="mt-8 grid grid-cols-2 gap-x-12 gap-y-3 text-sm border border-neutral-800 rounded p-6 bg-black/40 min-w-[340px]">
        <span className="text-neutral-400 tracking-widest text-xs self-center">FINAL SCORE</span>
        <span className="text-right text-2xl font-bold text-amber-300">{stats.score.toLocaleString()}</span>
        <span className="text-neutral-400 tracking-widest text-xs self-center">ENEMIES SLAIN</span>
        <span className="text-right text-lg text-cyan-300">{stats.enemiesSlain}</span>
        <span className="text-neutral-400 tracking-widest text-xs self-center">BEST COMBO</span>
        <span className="text-right text-lg text-cyan-300">{stats.maxCombo} HITS</span>
        <span className="text-neutral-400 tracking-widest text-xs self-center">HIGH SCORE</span>
        <span className="text-right text-lg text-neutral-200">
          {highScore.toLocaleString()}{isRecord && <span className="ml-2 text-[10px] text-amber-300 animate-pulse">NEW RECORD</span>}
        </span>
      </div>

      <button
        onClick={onRestart}
        className="mt-8 px-10 py-4 border-2 border-amber-400/80 text-amber-300 tracking-[0.3em] text-lg font-bold rounded-sm transition-all duration-200 hover:bg-amber-400 hover:text-black hover:shadow-[0_0_36px_rgba(255,215,0,0.6)]"
      >
        RESTART
      </button>
    </div>
  );
}
