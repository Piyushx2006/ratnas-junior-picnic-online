import React from 'react';
import { Trophy, RotateCcw, Home } from 'lucide-react';
import { MARBLE_THEMES } from '../data/boardTiles';
import { getCurrencyBreakdown } from '../hooks/useGameEngine';

export default function VictoryModal({
  gameState,
  onPlayAgain,
  onOpenLobby,
}) {
  if (!gameState || gameState.phase !== 'finished') return null;

  const ranked = [...(gameState.players || [])].sort((a, b) => b.cash - a.cash);
  const champion = ranked[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#111827] opacity-85" />

      <div className="relative z-10 w-full max-w-lg brutal-card rounded-3xl bg-[#FEF08A] p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-[#111827] bg-[#22C55E] text-[#FFFFFF] shadow-[4px_4px_0px_#000]">
          <Trophy className="h-9 w-9" />
        </div>

        <h2 className="mt-3 font-comic text-3xl font-bold text-[#111827]">
          PICNIC COMPLETE!
        </h2>
        {champion && (
          <p className="mt-1 text-sm font-extrabold text-[#166534]">
            🏆 {champion.name} wins the Children Bank Crown with ₹{champion.cash}!
          </p>
        )}

        <div className="mt-5 space-y-2.5 text-left">
          {ranked.map((player, idx) => {
            const theme =
              MARBLE_THEMES.find((t) => t.id === player.themeId) || MARBLE_THEMES[0];
            const notes = getCurrencyBreakdown(player.cash);

            return (
              <div
                key={player.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border-[3px] border-[#111827] px-4 py-3 shadow-[3px_3px_0px_#000] ${
                  idx === 0 ? 'bg-[#FFFFFF]' : 'bg-[#FFFBEB]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#111827] bg-[#FACC15] font-comic text-sm font-bold">
                    #{idx + 1}
                  </span>
                  <span
                    style={{
                      background: `radial-gradient(circle at 32% 28%, #FFF 0%, ${theme.highlight} 20%, ${theme.primary} 60%, ${theme.deep} 100%)`,
                    }}
                    className="h-7 w-7 shrink-0 rounded-full border-2 border-[#111827]"
                  />
                  <div className="min-w-0">
                    <div className="font-comic text-sm font-bold text-[#111827] truncate">
                      {player.name} {player.finished ? '🏡' : ''}
                    </div>
                    <div className="text-[11px] font-bold text-[#4B5563]">
                      Notes: {notes.hundreds}×₹100 • {notes.fifties}×₹50 • {notes.tens}×₹10
                    </div>
                  </div>
                </div>

                <div className="font-comic text-lg font-bold text-[#15803D] shrink-0">
                  ₹{player.cash}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="brutal-btn flex items-center justify-center gap-2 rounded-xl bg-[#22C55E] py-3 font-comic text-sm font-bold text-[#FFFFFF]"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onOpenLobby}
            className="brutal-btn flex items-center justify-center gap-2 rounded-xl bg-[#FFFFFF] py-3 font-comic text-sm font-bold text-[#111827]"
          >
            <Home className="h-4 w-4" />
            Lobby / Modes
          </button>
        </div>
      </div>
    </div>
  );
}
