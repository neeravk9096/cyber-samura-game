import { useCallback, useEffect, useRef, useState } from 'react';
import { Game } from '@/game/engine';
import type { GameState, HudSnapshot, GameStats } from '@/game/types';
import { Hud } from '@/components/Hud';
import { StartScreen } from '@/components/StartScreen';
import { PauseMenu } from '@/components/PauseMenu';
import { EndScreen } from '@/components/EndScreen';

const emptyHud: HudSnapshot = {
  hp: 100, maxHp: 100, energy: 0, dashCooldown: 0, dashCooldownMax: 1,
  score: 0, combo: 0, comboMult: 1, highScore: 0, wave: 1, enemiesLeft: 0, ultActive: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(emptyHud);
  const [state, setState] = useState<GameState>('start');
  const [stats, setStats] = useState<GameStats>({ score: 0, enemiesSlain: 0, maxCombo: 0 });

  useEffect(() => {
    if (!canvasRef.current) return;
    const game = new Game(
      canvasRef.current,
      (h) => setHud(h),
      (s, st) => { setState(s); setStats(st); },
    );
    gameRef.current = game;
    return () => game.destroy();
  }, []);

  const handleStart = useCallback(() => gameRef.current?.startGame(), []);
  const handleResume = useCallback(() => gameRef.current?.resumeGame(), []);
  const handleRestart = useCallback(() => gameRef.current?.startGame(), []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none">
      <canvas ref={canvasRef} width={1280} height={720} className="absolute inset-0 w-full h-full object-cover" />

      {state === 'playing' && <Hud hud={hud} />}

      {state === 'start' && <StartScreen onStart={handleStart} highScore={hud.highScore} />}
      {state === 'paused' && <PauseMenu onResume={handleResume} onRestart={handleRestart} score={stats.score} />}
      {(state === 'gameover' || state === 'victory') && (
        <EndScreen
          victory={state === 'victory'}
          stats={stats}
          highScore={hud.highScore}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
