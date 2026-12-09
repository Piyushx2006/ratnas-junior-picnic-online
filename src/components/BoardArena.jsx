import React, { useState } from 'react';
import picnicBoardImg from '../assets/picnic-board.png';
import { BOARD_TILES, MARBLE_THEMES, ZONE_COLORS } from '../data/boardTiles';
import FloatingProps from './FloatingProps';

// Compute clean collision offsets when 2-4 marbles share a tile
function getMarbleOffset(slotIndex, totalOnTile) {
  if (totalOnTile <= 1) return { dx: 0, dy: 0 };
  if (totalOnTile === 2) {
    return slotIndex === 0 ? { dx: -12, dy: -6 } : { dx: 12, dy: 6 };
  }
  const offsets = [
    { dx: -13, dy: -11 },
    { dx: 13, dy: -11 },
    { dx: -13, dy: 11 },
    { dx: 13, dy: 11 },
  ];
  return offsets[slotIndex % 4];
}

export default function BoardArena({
  isTilted,
  players = [],
  turnIndex = 0,
  phase = 'roll',
  localPlayerId,
  mode = 'bots',
  activeLandmarkId,
  onSelectLandmark,
  onMarbleClick,
}) {
  const [inspectedTile, setInspectedTile] = useState(null);
  const [isBoardLoaded, setIsBoardLoaded] = useState(false);

  const activePlayer = players[turnIndex];

  // Group players by tile for collision offset calculation
  const tileOccupancy = {};
  players.forEach((p) => {
    const key = p.tile ?? 0;
    if (!tileOccupancy[key]) tileOccupancy[key] = [];
    tileOccupancy[key].push(p.id);
  });

  const canHumanClickMarble = (player) => {
    if (!player || phase !== 'await_marble_click') return false;
    if (!activePlayer || activePlayer.id !== player.id) return false;
    if (player.isBot) return false;
    if (mode === 'online' && player.id !== localPlayerId) return false;
    return true;
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      {/* Maximized Square Board Container (1:1 aspect ratio, bounded cleanly by viewport height & column width) */}
      <div className="board-perspective-wrapper w-full max-w-[min(100%,calc(100vh-58px))] mx-auto">
        <div
          className={`relative aspect-square w-full rounded-2xl border-[3px] border-[#111827] bg-[#FACC15] shadow-[6px_6px_0px_#000000] overflow-visible ${
            isTilted ? 'board-surface-tilted' : 'board-surface-flat'
          }`}
        >
          {/* Subtle Loading Skeleton while bundled asset decodes on first paint */}
          {!isBoardLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-0 rounded-xl bg-[#FACC15] animate-pulse flex items-center justify-center"
            >
              <span className="rounded-xl border-[3px] border-[#111827] bg-[#FEF08A] px-4 py-2 font-comic text-sm font-bold text-[#111827] shadow-[3px_3px_0px_#000]">
                Loading Picnic Board...
              </span>
            </div>
          )}

          {/* Permanently Embedded Static Board Artwork */}
          <img
            src={picnicBoardImg}
            alt="Ratna's Junior Picnic Game Board"
            onLoad={() => setIsBoardLoaded(true)}
            className="h-full w-full rounded-xl object-fill select-none pointer-events-none"
            draggable={false}
          />

          {/* Interactive 47-Tile Hotspots Layer */}
          <div className="absolute inset-0 z-10">
            {BOARD_TILES.map((tile) => {
              const isSelected = inspectedTile?.id === tile.id;
              const isActivePlayerHere = activePlayer?.tile === tile.id;

              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => setInspectedTile(isSelected ? null : tile)}
                  style={{
                    left: `${tile.x}%`,
                    top: `${tile.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  title={`Tile ${tile.id}: ${tile.name}`}
                  aria-label={`Tile ${tile.id}: ${tile.name}`}
                  className={`absolute h-[5.5%] w-[6.2%] rounded-md transition-all duration-150 focus:outline-none ${
                    isSelected
                      ? 'border-[3px] border-[#EF4444] bg-[#FEF08A]/40 ring-2 ring-[#111827]'
                      : isActivePlayerHere
                      ? 'border-2 border-[#FACC15] hover:border-[#111827]'
                      : 'border-2 border-transparent hover:border-[#111827] hover:bg-[#FACC15]/25'
                  }`}
                />
              );
            })}
          </div>

          {/* 7 Floating 3D Landmarks */}
          <FloatingProps
            activeLandmarkId={activeLandmarkId}
            onSelectLandmark={onSelectLandmark}
          />

          {/* Ludo-Style Clickable Glossy 3D Marbles */}
          <div className="pointer-events-none absolute inset-0 z-30">
            {players.map((player) => {
              const tile = BOARD_TILES[player.tile] || BOARD_TILES[0];
              const theme =
                MARBLE_THEMES.find((t) => t.id === player.themeId) || MARBLE_THEMES[0];
              const group = tileOccupancy[player.tile] || [player.id];
              const slotIndex = Math.max(0, group.indexOf(player.id));
              const { dx, dy } = getMarbleOffset(slotIndex, group.length);
              const isClickable = canHumanClickMarble(player);
              const isTurnOwner = activePlayer?.id === player.id;

              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isClickable) onMarbleClick(player.id);
                  }}
                  disabled={!isClickable}
                  title={`${player.name} — Tile ${tile.id}: ${tile.name}`}
                  style={{
                    left: `calc(${tile.x}% + ${dx}px)`,
                    top: `calc(${tile.y}% + ${dy}px)`,
                    transform: 'translate(-50%, -50%)',
                    transition:
                      'left 200ms cubic-bezier(0.34, 1.56, 0.64, 1), top 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                  className={`pointer-events-auto absolute flex flex-col items-center focus:outline-none ${
                    isClickable ? 'cursor-pointer z-40' : 'cursor-default z-30'
                  }`}
                >
                  {/* Glossy 3D Radial-Gradient Sphere */}
                  <div
                    style={{
                      background: `radial-gradient(circle at 32% 28%, #FFFFFF 0%, ${theme.highlight} 18%, ${theme.primary} 56%, ${theme.deep} 100%)`,
                    }}
                    className={`relative h-7 w-7 sm:h-8 sm:w-8 rounded-full border-[3px] border-[#111827] shadow-[3px_4px_0px_#000000] transition-transform ${
                      isClickable
                        ? 'marble-ready-pulse ring-4 ring-[#FACC15]'
                        : isTurnOwner
                        ? 'scale-110 ring-2 ring-[#FFFFFF]'
                        : ''
                    }`}
                  >
                    {/* Specular Glint */}
                    <span className="absolute left-1.5 top-1 h-2 w-2.5 rounded-full bg-white opacity-90 rotate-[-25deg]" />
                  </div>

                  {/* Player Initial Tag */}
                  <span
                    style={{
                      backgroundColor: isTurnOwner ? '#FACC15' : '#FFFFFF',
                    }}
                    className="mt-0.5 rounded-md border-2 border-[#111827] px-1.5 py-0 text-[9px] font-extrabold leading-tight text-[#111827] shadow-[2px_2px_0px_#000000] whitespace-nowrap"
                  >
                    {player.name.split(' ')[0].slice(0, 7)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Tile Inspector Strip (100% opaque solid card) */}
      {inspectedTile && (
        <div className="mt-2 w-full max-w-[min(100%,calc(100vh-66px))] brutal-card-sm rounded-xl bg-[#FFFBEB] px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#111827] bg-[#FACC15] text-xl shadow-[2px_2px_0px_#000]">
              {inspectedTile.icon}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="rounded border-2 border-[#111827] bg-[#111827] px-1.5 py-0.5 text-[10px] font-bold text-[#FEF08A]">
                  TILE #{inspectedTile.id}
                </span>
                <span
                  style={{
                    backgroundColor: ZONE_COLORS[inspectedTile.zone]?.bg || '#FEF08A',
                  }}
                  className="rounded border-2 border-[#111827] px-1.5 py-0.5 text-[10px] font-bold text-[#111827]"
                >
                  {ZONE_COLORS[inspectedTile.zone]?.label || 'Picnic Trail'}
                </span>
                <h4 className="font-comic text-sm font-bold text-[#111827] truncate">
                  {inspectedTile.name}
                </h4>
              </div>
              <p className="text-xs font-medium text-[#374151] mt-0.5">
                {inspectedTile.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInspectedTile(null)}
            className="brutal-btn shrink-0 rounded-lg bg-[#FFFFFF] px-2.5 py-1 text-xs font-extrabold text-[#111827]"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
