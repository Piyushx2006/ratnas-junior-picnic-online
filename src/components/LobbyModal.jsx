import React, { useState, useEffect } from 'react';
import {
  Bot,
  Users,
  Globe,
  RotateCcw,
  Play,
  Copy,
  Check,
  Trophy,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { MARBLE_THEMES } from '../data/boardTiles';
import { isFirebaseConfigured } from '../services/firebaseConfig';

export default function LobbyModal({
  isOpen,
  gameState,
  localPlayerId,
  hasSavedGame,
  stats,
  onlineError,
  isSyncingOnline,
  initialRoomCode = '',
  onClose,
  onStartBots,
  onStartPassPlay,
  onResumeSaved,
  onCreateRoom,
  onJoinRoom,
  onStartOnlineMatch,
}) {
  const [tab, setTab] = useState(initialRoomCode ? 'online' : 'bots');
  const [soloName, setSoloName] = useState('Picnicker');
  const [botCount, setBotCount] = useState(2);
  const [selectedTheme, setSelectedTheme] = useState('ruby');

  const [couchNames, setCouchNames] = useState(['Arjun', 'Ananya', 'Kabir']);
  const [couchCount, setCouchCount] = useState(2);

  const [onlineName, setOnlineName] = useState('Picnicker');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [copiedInvite, setCopiedInvite] = useState(false);

  useEffect(() => {
    if (initialRoomCode) {
      setTab('online');
      setJoinCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  if (!isOpen) return null;

  const isWaitingOnline =
    gameState?.mode === 'online' && gameState?.status === 'waiting';
  const isHost = gameState?.hostId === localPlayerId;

  const handleCopyInvite = () => {
    if (!gameState?.roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${gameState.roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Scrim */}
      <div className="fixed inset-0 bg-[#111827] opacity-80" />

      {/* 100% Opaque Solid Comic Modal */}
      <div className="relative z-10 w-full max-w-2xl brutal-card rounded-3xl bg-[#FFFBEB] p-5 sm:p-7 max-h-[92vh] overflow-y-auto comic-scroll">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b-[3px] border-[#111827] pb-4">
          <div>
            <span className="inline-block rounded-lg border-2 border-[#111827] bg-[#FACC15] px-2.5 py-0.5 text-xs font-extrabold text-[#111827] shadow-[2px_2px_0px_#000]">
              CLASSIC INDIAN BOARD GAME
            </span>
            <h2 className="mt-2 font-comic text-2xl sm:text-3xl font-bold text-[#111827]">
              Ratna&apos;s Junior Picnic Online
            </h2>
          </div>

          {gameState && gameState.status === 'playing' && (
            <button
              type="button"
              onClick={onClose}
              className="brutal-btn rounded-xl bg-[#FFFFFF] px-3 py-1.5 text-sm font-extrabold text-[#111827]"
            >
              ✕ Back to Game
            </button>
          )}
        </div>

        {/* Lifetime Stats Strip */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border-2 border-[#111827] bg-[#FFFFFF] px-3 py-2 text-center shadow-[3px_3px_0px_#000]">
            <div className="text-[10px] font-extrabold text-[#6B7280]">MATCHES</div>
            <div className="font-comic text-lg font-bold text-[#111827]">
              {stats?.gamesPlayed || 0}
            </div>
          </div>
          <div className="rounded-xl border-2 border-[#111827] bg-[#DCFCE7] px-3 py-2 text-center shadow-[3px_3px_0px_#000]">
            <div className="text-[10px] font-extrabold text-[#166534]">WINS</div>
            <div className="font-comic text-lg font-bold text-[#111827]">
              {stats?.wins || 0}
            </div>
          </div>
          <div className="rounded-xl border-2 border-[#111827] bg-[#FEF08A] px-3 py-2 text-center shadow-[3px_3px_0px_#000]">
            <div className="text-[10px] font-extrabold text-[#92400E]">BEST BANK</div>
            <div className="font-comic text-lg font-bold text-[#111827]">
              ₹{stats?.highestCash || 0}
            </div>
          </div>
        </div>

        {/* Resume Saved Game Banner */}
        {hasSavedGame && !isWaitingOnline && (
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border-[3px] border-[#111827] bg-[#DBEAFE] p-3.5 shadow-[4px_4px_0px_#000]">
            <div className="flex items-center gap-2.5">
              <RotateCcw className="h-5 w-5 text-[#1E40AF] shrink-0" />
              <div>
                <div className="font-comic text-sm font-bold text-[#111827]">
                  Saved Picnic Match Found!
                </div>
                <div className="text-xs font-semibold text-[#1E3A8A]">
                  Pick up right where you left off in local storage.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onResumeSaved();
                onClose();
              }}
              className="brutal-btn shrink-0 rounded-xl bg-[#22C55E] px-4 py-2 font-comic text-sm font-bold text-[#FFFFFF]"
            >
              Resume Saved Game
            </button>
          </div>
        )}

        {/* Online Waiting Room View */}
        {isWaitingOnline ? (
          <div className="mt-5 rounded-2xl border-[3px] border-[#111827] bg-[#FFFFFF] p-5 shadow-[4px_4px_0px_#000]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold text-[#6B7280]">ROOM CODE</span>
                <div className="font-comic text-3xl font-bold tracking-widest text-[#111827]">
                  {gameState.roomCode}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="brutal-btn inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-extrabold text-[#111827]"
              >
                {copiedInvite ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedInvite ? 'Copied Invite Link!' : 'Copy Invite Link'}
              </button>
            </div>

            <div className="mt-4">
              <div className="text-xs font-extrabold text-[#111827] mb-2">
                PICNICKERS IN LOBBY ({gameState.players?.length || 0}/4)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(gameState.players || []).map((p) => {
                  const theme =
                    MARBLE_THEMES.find((t) => t.id === p.themeId) || MARBLE_THEMES[0];
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-xl border-2 border-[#111827] bg-[#FEF9C3] px-3 py-2"
                    >
                      <span
                        style={{
                          background: `radial-gradient(circle at 32% 28%, #FFF 0%, ${theme.highlight} 20%, ${theme.primary} 60%, ${theme.deep} 100%)`,
                        }}
                        className="h-6 w-6 rounded-full border-2 border-[#111827] shrink-0"
                      />
                      <span className="font-comic text-sm font-bold text-[#111827] truncate">
                        {p.name}
                      </span>
                      {p.id === gameState.hostId && (
                        <span className="ml-auto rounded border border-[#111827] bg-[#FACC15] px-1.5 py-0.5 text-[10px] font-extrabold">
                          HOST
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              {isHost ? (
                <button
                  type="button"
                  disabled={(gameState.players?.length || 0) < 2}
                  onClick={() => {
                    onStartOnlineMatch();
                    onClose();
                  }}
                  className="brutal-btn w-full rounded-xl bg-[#22C55E] py-3 font-comic text-base font-bold text-[#FFFFFF]"
                >
                  {(gameState.players?.length || 0) < 2
                    ? 'Waiting for at least 2 players...'
                    : 'START ONLINE PICNIC!'}
                </button>
              ) : (
                <div className="w-full rounded-xl border-2 border-[#111827] bg-[#DBEAFE] py-3 text-center text-sm font-bold text-[#1E40AF]">
                  Waiting for Host to start the picnic...
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Mode Tabs */}
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setTab('bots')}
                className={`brutal-btn flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 font-comic text-xs sm:text-sm font-bold ${
                  tab === 'bots' ? 'bg-[#FACC15] text-[#111827]' : 'bg-[#FFFFFF] text-[#111827]'
                }`}
              >
                <Bot className="h-4 w-4" />
                Solo vs Bots
              </button>
              <button
                type="button"
                onClick={() => setTab('couch')}
                className={`brutal-btn flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 font-comic text-xs sm:text-sm font-bold ${
                  tab === 'couch' ? 'bg-[#FACC15] text-[#111827]' : 'bg-[#FFFFFF] text-[#111827]'
                }`}
              >
                <Users className="h-4 w-4" />
                Pass &amp; Play
              </button>
              <button
                type="button"
                onClick={() => setTab('online')}
                className={`brutal-btn flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 font-comic text-xs sm:text-sm font-bold ${
                  tab === 'online' ? 'bg-[#FACC15] text-[#111827]' : 'bg-[#FFFFFF] text-[#111827]'
                }`}
              >
                <Globe className="h-4 w-4" />
                Online Room
              </button>
            </div>

            {/* Tab 1: Single Player vs Smart Bots */}
            {tab === 'bots' && (
              <div className="mt-4 rounded-2xl border-[3px] border-[#111827] bg-[#FFFFFF] p-4 sm:p-5 shadow-[4px_4px_0px_#000] space-y-4">
                <div>
                  <label htmlFor="solo-player-name" className="block text-xs font-extrabold text-[#111827] mb-1">
                    YOUR PICNICKER NAME
                  </label>
                  <input
                    id="solo-player-name"
                    name="soloPlayerName"
                    type="text"
                    maxLength={16}
                    value={soloName}
                    onChange={(e) => setSoloName(e.target.value)}
                    className="w-full rounded-xl border-[3px] border-[#111827] bg-[#FFFBEB] px-3 py-2 text-sm font-bold text-[#111827] focus:outline-none focus:bg-[#FEF08A]"
                    placeholder="Enter your name"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-[#111827] mb-1.5">
                      SMART AI BOTS
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setBotCount(count)}
                          className={`brutal-btn rounded-xl py-2 font-comic text-sm font-bold ${
                            botCount === count
                              ? 'bg-[#3B82F6] text-[#FFFFFF]'
                              : 'bg-[#FFFFFF] text-[#111827]'
                          }`}
                        >
                          {count} Bot{count > 1 ? 's' : ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#111827] mb-1.5">
                      CHOOSE GLOSSY MARBLE
                    </label>
                    <div className="flex items-center gap-2.5">
                      {MARBLE_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setSelectedTheme(theme.id)}
                          title={theme.name}
                          style={{
                            background: `radial-gradient(circle at 32% 28%, #FFF 0%, ${theme.highlight} 20%, ${theme.primary} 60%, ${theme.deep} 100%)`,
                          }}
                          className={`h-9 w-9 rounded-full border-[3px] border-[#111827] transition-transform ${
                            selectedTheme === theme.id
                              ? 'scale-115 ring-4 ring-[#FACC15]'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onStartBots({
                      playerName: soloName,
                      botCount,
                      themeId: selectedTheme,
                    });
                    onClose();
                  }}
                  className="brutal-btn w-full flex items-center justify-center gap-2 rounded-xl bg-[#22C55E] py-3 font-comic text-base font-bold text-[#FFFFFF]"
                >
                  <Play className="h-5 w-5 fill-current" />
                  START SOLO PICNIC (OFFLINE-READY)
                </button>
              </div>
            )}

            {/* Tab 2: Pass & Play */}
            {tab === 'couch' && (
              <div className="mt-4 rounded-2xl border-[3px] border-[#111827] bg-[#FFFFFF] p-4 sm:p-5 shadow-[4px_4px_0px_#000] space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#111827] mb-1.5">
                    NUMBER OF HUMAN PLAYERS
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          setCouchCount(num);
                          if (couchNames.length < num) {
                            setCouchNames((prev) => [
                              ...prev,
                              ...Array.from(
                                { length: num - prev.length },
                                (_, i) => `Player ${prev.length + i + 1}`
                              ),
                            ]);
                          }
                        }}
                        className={`brutal-btn rounded-xl py-2 font-comic text-sm font-bold ${
                          couchCount === num
                            ? 'bg-[#EC4899] text-[#FFFFFF]'
                            : 'bg-[#FFFFFF] text-[#111827]'
                        }`}
                      >
                        {num} Players
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Array.from({ length: couchCount }).map((_, idx) => {
                    const theme = MARBLE_THEMES[idx];
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <span
                          style={{
                            background: `radial-gradient(circle at 32% 28%, #FFF 0%, ${theme.highlight} 20%, ${theme.primary} 60%, ${theme.deep} 100%)`,
                          }}
                          className="h-7 w-7 rounded-full border-2 border-[#111827] shrink-0"
                        />
                        <input
                          id={`couch-player-${idx + 1}`}
                          name={`couchPlayer${idx + 1}`}
                          aria-label={`Player ${idx + 1} name`}
                          type="text"
                          maxLength={15}
                          value={couchNames[idx] || ''}
                          onChange={(e) => {
                            const next = [...couchNames];
                            next[idx] = e.target.value;
                            setCouchNames(next);
                          }}
                          placeholder={`Player ${idx + 1}`}
                          className="w-full rounded-xl border-2 border-[#111827] bg-[#FFFBEB] px-3 py-1.5 text-sm font-bold text-[#111827]"
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onStartPassPlay({
                      playerNames: couchNames.slice(0, couchCount),
                    });
                    onClose();
                  }}
                  className="brutal-btn w-full flex items-center justify-center gap-2 rounded-xl bg-[#22C55E] py-3 font-comic text-base font-bold text-[#FFFFFF]"
                >
                  <Sparkles className="h-5 w-5" />
                  START PASS &amp; PLAY
                </button>
              </div>
            )}

            {/* Tab 3: Online Room */}
            {tab === 'online' && (
              <div className="mt-4 rounded-2xl border-[3px] border-[#111827] bg-[#FFFFFF] p-4 sm:p-5 shadow-[4px_4px_0px_#000] space-y-4">
                {!isFirebaseConfigured && (
                  <div className="flex items-start gap-2.5 rounded-xl border-2 border-[#111827] bg-[#FEF3C7] p-3 text-xs font-bold text-[#92400E]">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      Firebase Spark keys are not configured in <code>.env</code> yet. You can add{' '}
                      <code>VITE_FIREBASE_*</code> variables to enable live online rooms, or switch to{' '}
                      <strong>Solo vs Bots</strong> / <strong>Pass &amp; Play</strong> right away!
                    </div>
                  </div>
                )}

                {onlineError && (
                  <div className="rounded-xl border-2 border-[#111827] bg-[#FEE2E2] p-3 text-xs font-extrabold text-[#991B1B]">
                    {onlineError}
                  </div>
                )}

                <div>
                  <label htmlFor="online-display-name" className="block text-xs font-extrabold text-[#111827] mb-1">
                    YOUR DISPLAY NAME
                  </label>
                  <input
                    id="online-display-name"
                    name="onlineDisplayName"
                    type="text"
                    maxLength={16}
                    value={onlineName}
                    onChange={(e) => setOnlineName(e.target.value)}
                    className="w-full rounded-xl border-[3px] border-[#111827] bg-[#FFFBEB] px-3 py-2 text-sm font-bold text-[#111827]"
                    placeholder="Your nickname"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isSyncingOnline || !isFirebaseConfigured}
                    onClick={() => onCreateRoom({ playerName: onlineName })}
                    className="brutal-btn rounded-xl bg-[#3B82F6] py-3 px-4 font-comic text-sm font-bold text-[#FFFFFF]"
                  >
                    {isSyncingOnline ? 'Connecting...' : '+ Create Room'}
                  </button>

                  <div className="flex gap-2">
                    <input
                      id="online-room-code"
                      name="onlineRoomCode"
                      aria-label="Room code"
                      type="text"
                      maxLength={4}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="CODE"
                      className="w-24 rounded-xl border-[3px] border-[#111827] bg-[#FFFBEB] px-2.5 py-2 text-center font-comic text-base font-bold uppercase tracking-widest text-[#111827]"
                    />
                    <button
                      type="button"
                      disabled={isSyncingOnline || !isFirebaseConfigured || joinCode.trim().length < 4}
                      onClick={async () => {
                        const joined = await onJoinRoom({
                          roomCode: joinCode,
                          playerName: onlineName,
                        });
                        if (joined) {
                          // If game is already playing, modal can close; otherwise shows Waiting Room
                        }
                      }}
                      className="brutal-btn flex-1 rounded-xl bg-[#22C55E] py-2 px-3 font-comic text-sm font-bold text-[#FFFFFF]"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer Tip */}
        <div className="mt-4 flex items-center justify-between text-[11px] font-bold text-[#4B5563]">
          <span className="inline-flex items-center gap-1">
            <Trophy className="h-3.5 w-3.5 text-[#D97706]" />
            Start with ₹500 • Reach HOME Finish (+₹300)
          </span>
          <span>Zero-Cost Local + Firebase Sync</span>
        </div>
      </div>
    </div>
  );
}
