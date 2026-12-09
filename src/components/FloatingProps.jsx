import React, { useState } from 'react';
import { FLOATING_LANDMARKS } from '../data/boardTiles';
import { soundEngine } from '../utils/soundEngine';

export default function FloatingProps({ activeLandmarkId, onSelectLandmark }) {
  const [bouncingId, setBouncingId] = useState(null);

  const handleClick = (landmark) => {
    soundEngine.playLandmarkBounce();
    setBouncingId(landmark.id);
    onSelectLandmark(landmark);
    setTimeout(() => {
      setBouncingId((prev) => (prev === landmark.id ? null : prev));
    }, 480);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {FLOATING_LANDMARKS.map((lm, idx) => {
        const isActive = activeLandmarkId === lm.id;
        const isBouncing = bouncingId === lm.id;

        return (
          <button
            key={lm.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClick(lm);
            }}
            style={{
              left: `${lm.x}%`,
              top: `${lm.y}%`,
              animationDelay: isBouncing ? '0ms' : `${idx * 220}ms`,
            }}
            title={`${lm.title} — Click for rule tip`}
            className={`pointer-events-auto group absolute flex flex-col items-center focus:outline-none ${
              isBouncing ? 'landmark-spring' : 'landmark-bob'
            }`}
          >
            {/* 3D Floating Token Badge */}
            <div
              style={{ backgroundColor: isActive ? '#FACC15' : '#FFFFFF' }}
              className={`relative flex items-center gap-1 rounded-lg border-2 border-[#111827] px-1.5 py-0.5 shadow-[3px_3px_0px_#000000] transition-transform duration-150 group-hover:scale-110 group-hover:-translate-y-0.5 ${
                isActive ? 'ring-2 ring-[#EF4444]' : ''
              }`}
            >
              <span className="text-sm leading-none drop-shadow-sm">
                {lm.emoji}
              </span>
              <span className="hidden md:inline font-comic text-[9px] font-bold tracking-tight text-[#111827] whitespace-nowrap">
                {lm.title}
              </span>
            </div>
            {/* Hard Ground Shadow Ellipse */}
            <div className="mt-0.5 h-1 w-6 rounded-full bg-[#111827] opacity-80 transition-transform duration-200 group-hover:scale-75" />
          </button>
        );
      })}
    </div>
  );
}
