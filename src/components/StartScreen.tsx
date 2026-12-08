import { useLayoutEffect, useRef } from 'react';

export function StartScreen({ onStart, highScore }: { onStart: () => void; highScore: number }) {
  const btnRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    btnRef.current?.focus();
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm font-mono">
      <div className="text-center">
        <p className="text-cyan-400 text-xs tracking-[0.5em] mb-3">NEO-TOKYO ROOFTOPS · 2187</p>
        <h1
          className="text-6xl md:text-7xl font-bold tracking-widest text-transparent bg-clip-text"
          style={{
            backgroundImage: 'linear-gradient(90deg, #ffd700, #fff8d0, #ffd700)',
            filter: 'drop-shadow(0 0 24px rgba(255,215,0,0.45))',
          }}
        >
          SHADOW OF THE VOID
        </h1>
        <p className="mt-3 text-neutral-400 text-sm tracking-widest">A CYBERPUNK SAMURAI RUN</p>
      </div>

      <button
        ref={btnRef}
        onClick={onStart}
        className="mt-10 px-10 py-4 border-2 border-amber-400/80 text-amber-300 tracking-[0.3em] text-lg font-bold rounded-sm transition-all duration-200 hover:bg-amber-400 hover:text-black hover:shadow-[0_0_36px_rgba(255,215,0,0.6)] focus:outline-none focus:bg-amber-400 focus:text-black"
      >
        INITIALIZE RUN
      </button>

      {highScore > 0 && (
        <p className="mt-4 text-[11px] tracking-widest text-neutral-500">HIGH SCORE · {highScore.toLocaleString()}</p>
      )}

      <div className="mt-10 grid grid-cols-2 gap-x-10 gap-y-2 text-xs text-neutral-400 border border-neutral-800 rounded p-5 bg-black/40">
        {[
          ['A / ← · D / →', 'Run'],
          ['W / Space', 'Jump · Double Jump'],
          ['S + Jump', 'Drop through platform'],
          ['SHIFT', 'Cyber Dash (i-frames)'],
          ['J / Click', 'Katana combo (x3)'],
          ['K / R-Click', 'Deflect / Parry'],
          ['L', 'Void Slice (at 100% energy)'],
          ['P / ESC', 'Pause'],
        ].map(([key, label]) => (
          <div key={key} className="flex justify-between gap-6">
            <span className="text-amber-300/90">{key}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
