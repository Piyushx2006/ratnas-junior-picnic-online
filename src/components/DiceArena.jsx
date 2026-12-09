import React from 'react';
import { Dices, Sparkles, Banknote, MousePointerClick } from 'lucide-react';
import { BOARD_TILES } from '../data/boardTiles';
import { getCurrencyBreakdown } from '../hooks/useGameEngine';

// Exact 3x3 pip positions for dice faces 1-6
const PIP_LAYOUTS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Rotation angles so the chosen face faces the camera
const FACE_ROTATIONS = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(0deg) rotateY(-90deg)',
  3: 'rotateX(-90deg) rotateY(0deg)',
  4: 'rotateX(90deg) rotateY(0deg)',
  5: 'rotateX(0deg) rotateY(90deg)',
  6: 'rotateX(0deg) rotateY(180deg)',
};

function DiceFace({ value, faceClass }) {
  const pips = PIP_LAYOUTS[value] || [4];
  return (
    <div className={`dice-face ${faceClass}`}>
      {Array.from({ length: 9 }).map((_, idx) => {
        const hasPip = pips.includes(idx);
        return (
          <div key={idx} className="flex items-center justify-center">
            {hasPip && (
              <span
                className={`h-3.5 w-3.5 rounded-full border border-[#111827] ${
                  value === 1 || value === 6 ? 'bg-[#EF4444]' : 'bg-[#111827]'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function DiceArena({
  diceValue = 1,
  isRolling = false,
  phase = 'roll',
  activePlayer,
  localPlayerId,
  mode = 'bots',
  activeLandmark,
  casinoTileId,
  onRollDice,
  onMarbleClick,
}) {
  const isLocalTurn =
    activePlayer &&
    !activePlayer.isBot &&
    (mode !== 'online' || activePlayer.id === localPlayerId);

  const canRoll =
    isLocalTurn && !isRolling && (phase === 'roll' || phase === 'casino_roll');
  const waitingForMarble = isLocalTurn && phase === 'await_marble_click';

  const casinoTile = casinoTileId != null ? BOARD_TILES[casinoTileId] : null;
  const breakdown = getCurrencyBreakdown(activePlayer?.cash ?? 0);

  let primaryLabel = 'WAIT FOR TURN';
  let primaryBg = 'bg-[#E5E7EB] text-[#111827]';

  if (isRolling) {
    primaryLabel = 'ROLLING DIE...';
    primaryBg = 'bg-[#FACC15] text-[#111827]';
  } else if (phase === 'moving') {
    primaryLabel = 'MARBLE HOPPING...';
    primaryBg = 'bg-[#93C5FD] text-[#111827]';
  } else if (waitingForMarble) {
    primaryLabel = `CLICK YOUR MARBLE (+${diceValue})`;
    primaryBg = 'bg-[#22C55E] text-[#FFFFFF]';
  } else if (phase === 'casino_roll' && isLocalTurn) {
    primaryLabel = `CASINO ROLL (WIN ₹${casinoTile?.pot || 250})`;
    primaryBg = 'bg-[#F59E0B] text-[#111827]';
  } else if (canRoll) {
    primaryLabel = 'ROLL DICE';
    primaryBg = 'bg-[#FACC15] text-[#111827]';
  } else if (activePlayer?.isBot) {
    primaryLabel = `${activePlayer.name.toUpperCase()} PLAYING...`;
    primaryBg = 'bg-[#E5E7EB] text-[#111827]';
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Compact Richup-Style 3D Dice & Action Card */}
      <div className="brutal-card rounded-xl bg-[#FFFFFF] p-3 flex flex-col items-center">
        <div className="w-full flex items-center justify-between mb-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#111827] bg-[#FEF08A] px-2 py-0.5 text-[11px] font-extrabold text-[#111827]">
            <Dices className="h-3.5 w-3.5" />
            3D DIE
          </span>
          {activePlayer && (
            <span className="text-[11px] font-extrabold text-[#111827] truncate max-w-[125px]">
              Turn: {activePlayer.name}
            </span>
          )}
        </div>

        {/* 3D Tumbling Cube Die */}
        <div className="my-1.5 flex items-center justify-center py-1 scale-90">
          <div className="dice-scene">
            <div
              className={`dice-cube ${isRolling ? 'rolling' : ''}`}
              style={{
                transform: isRolling ? undefined : FACE_ROTATIONS[diceValue] || FACE_ROTATIONS[1],
              }}
            >
              <DiceFace value={1} faceClass="dice-face-1" />
              <DiceFace value={2} faceClass="dice-face-2" />
              <DiceFace value={3} faceClass="dice-face-3" />
              <DiceFace value={4} faceClass="dice-face-4" />
              <DiceFace value={5} faceClass="dice-face-5" />
              <DiceFace value={6} faceClass="dice-face-6" />
            </div>
          </div>
        </div>

        {/* Rolled Value / Casino Prompt */}
        {phase === 'casino_roll' && (
          <div className="mb-2 w-full rounded-lg border-2 border-[#111827] bg-[#FEF3C7] px-2.5 py-1.5 text-center text-[11px] font-bold text-[#111827]">
            🎲 Casino Bonus! Roll <strong>4, 5, or 6</strong> to win{' '}
            <strong>₹{casinoTile?.pot || 250}</strong>!
          </div>
        )}

        {waitingForMarble && (
          <div className="mb-2 w-full rounded-lg border-2 border-[#111827] bg-[#DCFCE7] px-2 py-1.5 text-center text-[11px] font-bold text-[#166534] flex items-center justify-center gap-1">
            <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
            Rolled <strong>{diceValue}</strong>! Click glowing marble or Space.
          </div>
        )}

        {/* Primary Action Button */}
        <button
          type="button"
          disabled={!canRoll && !waitingForMarble}
          onClick={() => {
            if (waitingForMarble && activePlayer) {
              onMarbleClick(activePlayer.id);
            } else if (canRoll) {
              onRollDice();
            }
          }}
          className={`brutal-btn w-full rounded-xl py-2.5 px-3 font-comic text-sm font-bold tracking-wide ${primaryBg}`}
        >
          {primaryLabel}
        </button>

        <p className="mt-1.5 text-[10px] font-bold text-[#4B5563]">
          Shortcut: <kbd className="rounded border border-[#111827] bg-[#FEF08A] px-1 py-0 text-[9px] text-[#111827]">SPACE</kbd> to roll / hop
        </p>
      </div>

      {/* Compact Active 3D Landmark Tip Card */}
      <div className="brutal-card rounded-xl bg-[#FFFBEB] p-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#111827] bg-[#FACC15] text-base shadow-[2px_2px_0px_#000]">
              {activeLandmark?.emoji || '🗺️'}
            </span>
            <div className="min-w-0">
              <h3 className="font-comic text-xs font-bold text-[#111827] truncate">
                {activeLandmark?.title || 'Landmark Explorer'}
              </h3>
              <span className="inline-block rounded border border-[#111827] bg-[#FFFFFF] px-1 py-0 text-[9px] font-extrabold text-[#111827]">
                {activeLandmark?.badge || 'TAP ANY 3D PROP'}
              </span>
            </div>
          </div>
          <Sparkles className="h-3.5 w-3.5 text-[#D97706] shrink-0" />
        </div>
        <p className="text-[11px] font-semibold leading-snug text-[#374151]">
          {activeLandmark?.tip ||
            'Click any floating 3D object on the board to reveal its classic Picnic Trail rule!'}
        </p>
      </div>

      {/* Compact Children Bank Currency Breakdown */}
      <div className="brutal-card rounded-xl bg-[#FFFFFF] p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1 font-comic text-xs font-bold text-[#111827]">
            <Banknote className="h-3.5 w-3.5 text-[#16A34A]" />
            CHILDREN BANK
          </span>
          <span className="rounded-md border-2 border-[#111827] bg-[#DCFCE7] px-1.5 py-0.5 text-[11px] font-extrabold text-[#166534]">
            ₹{activePlayer?.cash ?? 0}
          </span>
        </div>

        {activePlayer && activePlayer.cash < 0 ? (
          <div className="rounded-lg border-2 border-[#111827] bg-[#FEE2E2] p-2 text-[11px] font-bold text-[#991B1B]">
            Bank IOU: -₹{Math.abs(activePlayer.cash)}. Collect rewards to clear your tab!
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {/* ₹100 Note */}
            <div className="rounded-lg border-2 border-[#111827] bg-[#DBEAFE] p-1.5 text-center shadow-[2px_2px_0px_#000]">
              <div className="text-[9px] font-extrabold text-[#1E40AF]">₹100</div>
              <div className="font-comic text-sm font-bold text-[#111827]">
                ×{breakdown.hundreds}
              </div>
            </div>
            {/* ₹50 Note */}
            <div className="rounded-lg border-2 border-[#111827] bg-[#FCE7F3] p-1.5 text-center shadow-[2px_2px_0px_#000]">
              <div className="text-[9px] font-extrabold text-[#9D174D]">₹50</div>
              <div className="font-comic text-sm font-bold text-[#111827]">
                ×{breakdown.fifties}
              </div>
            </div>
            {/* ₹10 Note */}
            <div className="rounded-lg border-2 border-[#111827] bg-[#FEF3C7] p-1.5 text-center shadow-[2px_2px_0px_#000]">
              <div className="text-[9px] font-extrabold text-[#92400E]">₹10</div>
              <div className="font-comic text-sm font-bold text-[#111827]">
                ×{breakdown.tens}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
