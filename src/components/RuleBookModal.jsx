import React from 'react';
import { BookOpen } from 'lucide-react';

export default function RuleBookModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const sections = [
    {
      title: '1. Starting the Picnic (Tile 0 — HOME)',
      bg: '#FEF08A',
      body: 'Every picnicker begins at HOME (Start) with ₹500 in Children Bank currency (₹100, ₹50, and ₹10 notes). Roll the 3D die and click your glowing marble to hop clockwise along the 47-tile picnic trail!',
    },
    {
      title: '2. Ludo-Style Marble Hopping',
      bg: '#DBEAFE',
      body: 'After rolling the die (or pressing Spacebar), your marble pulses with a golden/red ring. Click your marble to watch it hop space-by-space along the Blue Highway, Green Resort Loop, Pink Beach Strip, Purple Race Strip, and Home Stretch.',
    },
    {
      title: '3. Expenses, Rewards & Hazards',
      bg: '#DCFCE7',
      body: 'Pay for meals, petrol, cocktails, and repairs at Toby Shop (-₹300). Collect payouts from selling a Surf Board (+₹100), winning Races (+₹100), or unlocking the Picnic Bank (+₹250). Watch out for Cow on Road, Traffic, and Car-Sick (Miss 1 Turn), Forgot Mobile (Back 2), and Puncture (tow straight to Fred’s Garage!).',
    },
    {
      title: "4. Ratna's Surprise Cards",
      bg: '#FCE7F3',
      body: "Landing on 'Take Ratna's Card' flips a card from the shuffled 12-card picnic deck—granting surprise pocket money, shortcut boosts, or funny road detours.",
    },
    {
      title: '5. Top-Left Casino & Poker Club (Tiles 37–42)',
      bg: '#FEF3C7',
      body: 'Land on a Dice Throw tile (₹250 or ₹500) to unlock a bonus Casino Throw! Roll a 4, 5, or 6 to win the entire jackpot pot into your Children Bank wallet.',
    },
    {
      title: '6. Reaching HOME Finish (Tile 46)',
      bg: '#D1FAE5',
      body: 'The first picnicker to cross the HOME Finish door collects a +₹300 Victory Bonus! Final standings are tallied by total Children Bank wealth.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#111827] opacity-80" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl brutal-card rounded-3xl bg-[#FFFFFF] p-6 max-h-[88vh] overflow-y-auto comic-scroll">
        <div className="flex items-center justify-between border-b-[3px] border-[#111827] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111827] bg-[#FACC15] shadow-[2px_2px_0px_#000]">
              <BookOpen className="h-5 w-5 text-[#111827]" />
            </span>
            <h2 className="font-comic text-2xl font-bold text-[#111827]">
              Picnic Rule Book
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="brutal-btn rounded-xl bg-[#FEF08A] px-3 py-1.5 text-sm font-extrabold text-[#111827]"
          >
            Close ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {sections.map((sec) => (
            <div
              key={sec.title}
              style={{ backgroundColor: sec.bg }}
              className="rounded-2xl border-[3px] border-[#111827] p-4 shadow-[3px_3px_0px_#000]"
            >
              <h3 className="font-comic text-base font-bold text-[#111827]">
                {sec.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm font-semibold leading-relaxed text-[#1F2937]">
                {sec.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
