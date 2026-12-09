import React from 'react';
import { RATNAS_CARDS } from '../data/boardTiles';

export default function CardModal({ cardId, activePlayer, isBotTurn, onApplyCard }) {
  if (!cardId) return null;
  const card = RATNAS_CARDS.find((c) => c.id === cardId);
  if (!card) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#111827] opacity-80" />

      <div className="relative z-10 w-full max-w-md brutal-card rounded-3xl bg-[#FFFBEB] p-6 text-center">
        <div
          style={{ backgroundColor: card.color }}
          className="mx-auto inline-block rounded-xl border-[3px] border-[#111827] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#111827] shadow-[3px_3px_0px_#000]"
        >
          RATNA&apos;S CARD • {card.badge}
        </div>

        <div className="mx-auto my-4 flex h-20 w-20 items-center justify-center rounded-2xl border-[3px] border-[#111827] bg-[#FFFFFF] text-5xl shadow-[4px_4px_0px_#000]">
          {card.icon}
        </div>

        <h3 className="font-comic text-2xl font-bold text-[#111827]">{card.title}</h3>

        <p className="mt-2 rounded-2xl border-2 border-[#111827] bg-[#FFFFFF] p-4 text-sm font-bold leading-relaxed text-[#374151]">
          {card.text}
        </p>

        <div className="mt-3 text-xs font-extrabold text-[#6B7280]">
          Drawn by {activePlayer?.name}
        </div>

        <button
          type="button"
          disabled={isBotTurn}
          onClick={onApplyCard}
          className="brutal-btn mt-4 w-full rounded-xl bg-[#FACC15] py-3 font-comic text-base font-bold text-[#111827]"
        >
          {isBotTurn ? `${activePlayer?.name} is applying card...` : 'APPLY CARD EFFECT'}
        </button>
      </div>
    </div>
  );
}
