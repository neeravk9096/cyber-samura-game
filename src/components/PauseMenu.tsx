export function PauseMenu({ onResume, onRestart, score }: { onResume: () => void; onRestart: () => void; score: number }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 backdrop-blur-sm font-mono">
      <h2 className="text-4xl font-bold tracking-[0.4em] text-amber-300" style={{ textShadow: '0 0 20px rgba(255,215,0,0.5)' }}>
        PAUSED
      </h2>
      <p className="mt-3 text-xs tracking-widest text-neutral-400">SCORE · {score.toLocaleString()}</p>
      <div className="mt-8 flex flex-col gap-3 w-64">
        <button
          onClick={onResume}
          className="px-8 py-3 border-2 border-cyan-400/80 text-cyan-300 tracking-[0.3em] rounded-sm transition-all hover:bg-cyan-400 hover:text-black hover:shadow-[0_0_24px_rgba(0,229,255,0.5)]"
        >
          RESUME
        </button>
        <button
          onClick={onRestart}
          className="px-8 py-3 border-2 border-neutral-600 text-neutral-300 tracking-[0.3em] rounded-sm transition-all hover:border-red-500 hover:text-red-300 hover:bg-red-500/10"
        >
          RESTART
        </button>
      </div>
      <p className="mt-6 text-[10px] tracking-widest text-neutral-500">P / ESC TO RESUME</p>
    </div>
  );
}
