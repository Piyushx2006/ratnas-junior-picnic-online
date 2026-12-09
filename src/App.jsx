import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Box,
  Volume2,
  VolumeX,
  BookOpen,
  Gamepad2,
  Wallet,
  ScrollText,
} from 'lucide-react';
import {
  BOARD_TILES,
  FLOATING_LANDMARKS,
  MARBLE_THEMES,
} from './data/boardTiles';
import { soundEngine } from './utils/soundEngine';
import { useGameEngine } from './hooks/useGameEngine';
import BoardArena from './components/BoardArena';
import DiceArena from './components/DiceArena';
import LobbyModal from './components/LobbyModal';
import CardModal from './components/CardModal';
import RuleBookModal from './components/RuleBookModal';
import VictoryModal from './components/VictoryModal';

export default function App() {
  const {
    gameState,
    localPlayerId,
    stats,
    hasSavedGame,
    isRollingAnim,
    onlineError,
    isSyncingOnline,
    startBotGame,
    startPassAndPlay,
    resumeSavedGame,
    createRoom,
    joinRoom,
    startOnlineMatch,
    rollDice,
    handleMarbleClick,
    applyRatnasCard,
  } = useGameEngine();

  const [initialRoomCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const queryRoom = params.get('room');
    if (queryRoom) return queryRoom.toUpperCase();
    const hashMatch = window.location.hash.match(/room=([a-zA-Z0-9]+)/i);
    return hashMatch ? hashMatch[1].toUpperCase() : '';
  });

  const [isLobbyOpen, setIsLobbyOpen] = useState(true);
  const [isRuleBookOpen, setIsRuleBookOpen] = useState(false);
  const [isTilted, setIsTilted] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [activeLandmark, setActiveLandmark] = useState(FLOATING_LANDMARKS[6]); // Sweet Home default

  // Auto-close Lobby if an online game transitions to playing
  useEffect(() => {
    if (gameState?.mode === 'online' && gameState?.status === 'playing') {
      setIsLobbyOpen(false);
    }
  }, [gameState?.mode, gameState?.status]);

  // Spacebar shortcut to roll die or hop marble
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== 'Space') return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'button') return;
      if (isLobbyOpen || isRuleBookOpen || !gameState || gameState.status !== 'playing') return;

      e.preventDefault();
      if (gameState.phase === 'await_marble_click') {
        const activeP = gameState.players[gameState.turnIndex];
        if (activeP) handleMarbleClick(activeP.id);
      } else if (gameState.phase === 'roll' || gameState.phase === 'casino_roll') {
        rollDice();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLobbyOpen, isRuleBookOpen, gameState, rollDice, handleMarbleClick]);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  const handleCopyRoomLink = () => {
    const code = gameState?.roomCode || 'SOLO';
    const shareUrl =
      gameState?.mode === 'online'
        ? `${window.location.origin}${window.location.pathname}?room=${code}`
        : window.location.href;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedRoom(true);
    setTimeout(() => setCopiedRoom(false), 1800);
  };

  const handlePlayAgain = () => {
    if (!gameState) {
      setIsLobbyOpen(true);
      return;
    }
    if (gameState.mode === 'bots') {
      const human = gameState.players.find((p) => !p.isBot);
      const bots = gameState.players.filter((p) => p.isBot).length;
      startBotGame({
        playerName: human?.name || 'Picnicker',
        botCount: bots || 2,
        themeId: human?.themeId || 'ruby',
      });
    } else if (gameState.mode === 'pass_play') {
      startPassAndPlay({
        playerNames: gameState.players.map((p) => p.name),
      });
    } else {
      setIsLobbyOpen(true);
    }
  };

  const activePlayer = gameState?.players?.[gameState?.turnIndex] || null;
  const modeLabel =
    gameState?.mode === 'online'
      ? 'Online Room'
      : gameState?.mode === 'pass_play'
      ? 'Pass & Play'
      : 'Solo vs Bots';

  const canLocalApplyCard =
    gameState?.phase === 'card_modal' &&
    activePlayer &&
    !activePlayer.isBot &&
    (gameState?.mode !== 'online' || activePlayer.id === localPlayerId);

  return (
    <div className="min-h-screen bg-[#FEF08A] text-[#111827] flex flex-col">
      {/* 1. COMPACT TOP HEADER BAR */}
      <header className="sticky top-0 z-40 border-b-[3px] border-[#111827] bg-[#FACC15] px-2.5 sm:px-4 py-1.5 shadow-[0px_3px_0px_#000000]">
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          {/* Left: Logo Badge + Room Pill + Mode Indicator */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsLobbyOpen(true)}
              className="brutal-btn flex items-center gap-1.5 rounded-lg bg-[#FFFFFF] px-2.5 py-1"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-[#111827] bg-[#EF4444] text-xs text-[#FFFFFF]">
                🧺
              </span>
              <span className="font-comic text-xs sm:text-sm font-bold tracking-tight text-[#111827]">
                Ratna&apos;s Junior Picnic
              </span>
            </button>

            {/* Room Code Pill with 1-Click Copy */}
            <button
              type="button"
              onClick={handleCopyRoomLink}
              title="Copy Invite Link"
              className="brutal-btn flex items-center gap-1 rounded-lg bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-extrabold text-[#111827]"
            >
              <span className="text-[#6B7280]">ROOM:</span>
              <span className="font-comic text-xs tracking-wider text-[#111827]">
                {gameState?.roomCode || 'SOLO'}
              </span>
              {copiedRoom ? (
                <Check className="h-3 w-3 text-[#16A34A]" />
              ) : (
                <Copy className="h-3 w-3 text-[#111827]" />
              )}
            </button>

            {/* Mode Indicator Badge */}
            <span className="hidden md:inline-flex items-center gap-1 rounded-lg border-[2.5px] border-[#111827] bg-[#DBEAFE] px-2.5 py-1 text-[11px] font-extrabold text-[#1E40AF] shadow-[2px_2px_0px_#000]">
              <Gamepad2 className="h-3.5 w-3.5" />
              {modeLabel}
            </span>
          </div>

          {/* Right: 2.5D Tilt Toggle, Sound Mute, Rule Book, Lobby */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsTilted((t) => !t)}
              className={`brutal-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                isTilted ? 'bg-[#22C55E] text-[#FFFFFF]' : 'bg-[#FFFFFF] text-[#111827]'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>2.5D Tilt: {isTilted ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              title={isMuted ? 'Unmute Web Audio' : 'Mute Web Audio'}
              className={`brutal-btn inline-flex items-center justify-center rounded-lg p-1.5 ${
                isMuted ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-[#FFFFFF] text-[#111827]'
              }`}
            >
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setIsRuleBookOpen(true)}
              className="brutal-btn inline-flex items-center gap-1 rounded-lg bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-extrabold text-[#111827]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span className="hidden sm:inline">Rule Book</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLobbyOpen(true)}
              className="brutal-btn inline-flex items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1 text-[11px] font-extrabold text-[#FEF08A]"
            >
              Modes
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAX-BOARD 3-COLUMN ARENA WITH COMPACT SIDE TABS */}
      <main className="w-full flex-1 px-2 py-1.5 grid grid-cols-1 lg:grid-cols-[210px_minmax(0,1fr)_230px] xl:grid-cols-[225px_minmax(0,1fr)_245px] gap-2 items-start">
        {/* LEFT COLUMN: Compact Players & Picnic Trail Event Log */}
        <section className="flex flex-col gap-2.5 order-2 lg:order-1 lg:max-h-[calc(100vh-58px)]">
          {/* Player Cards */}
          <div className="brutal-card rounded-xl bg-[#FFFFFF] p-2.5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-comic text-xs font-bold text-[#111827] flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-[#16A34A]" />
                PICNICKERS
              </h2>
              <span className="rounded-md border-2 border-[#111827] bg-[#FEF08A] px-1.5 py-0.5 text-[10px] font-extrabold">
                {(gameState?.players || []).length}P
              </span>
            </div>

            {!gameState || gameState.players?.length === 0 ? (
              <div className="rounded-lg border-2 border-[#111827] bg-[#FFFBEB] p-2.5 text-center text-[11px] font-bold text-[#4B5563]">
                Choose a game mode in the Lobby to start rolling!
              </div>
            ) : (
              <div className="space-y-1.5">
                {gameState.players.map((player, idx) => {
                  const isTurn = idx === gameState.turnIndex && gameState.status === 'playing';
                  const theme =
                    MARBLE_THEMES.find((t) => t.id === player.themeId) || MARBLE_THEMES[0];
                  const tile = BOARD_TILES[player.tile] || BOARD_TILES[0];

                  return (
                    <div
                      key={player.id}
                      className={`rounded-lg border-[2.5px] border-[#111827] px-2.5 py-1.5 transition-transform ${
                        isTurn
                          ? 'bg-[#FEF08A] shadow-[3px_3px_0px_#000]'
                          : 'bg-[#FFFBEB] shadow-[2px_2px_0px_#000]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {/* Glossy 3D Marble Avatar */}
                          <span
                            style={{
                              background: `radial-gradient(circle at 32% 28%, #FFF 0%, ${theme.highlight} 20%, ${theme.primary} 60%, ${theme.deep} 100%)`,
                            }}
                            className="h-6 w-6 shrink-0 rounded-full border-2 border-[#111827] shadow-[1px_1px_0px_#000]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="font-comic text-xs font-bold text-[#111827] truncate">
                                {player.name}
                              </span>
                              {player.isBot && (
                                <span className="rounded border border-[#111827] bg-[#DBEAFE] px-1 text-[8px] font-extrabold text-[#1E40AF]">
                                  BOT
                                </span>
                              )}
                              {isTurn && (
                                <span className="rounded border border-[#111827] bg-[#22C55E] px-1 text-[8px] font-extrabold text-[#FFFFFF]">
                                  TURN
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-bold text-[#4B5563] truncate">
                              #{tile.id} • {tile.name}
                            </div>
                          </div>
                        </div>

                        {/* Children Bank Cash */}
                        <div className="text-right shrink-0">
                          <div
                            className={`font-comic text-sm font-bold ${
                              player.cash >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                            }`}
                          >
                            ₹{player.cash}
                          </div>
                          {player.skipTurns > 0 && (
                            <span className="inline-block rounded border border-[#111827] bg-[#FCA5A5] px-1 text-[8px] font-extrabold text-[#7F1D1D]">
                              SKIP {player.skipTurns}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Scrollable Live Picnic Trail Event Log */}
          <div className="brutal-card rounded-xl bg-[#FFFFFF] p-2.5 flex flex-col flex-1 min-h-0">
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="font-comic text-xs font-bold text-[#111827] flex items-center gap-1.5">
                <ScrollText className="h-3.5 w-3.5 text-[#EC4899]" />
                PICNIC LOG
              </h2>
              <span className="text-[9px] font-extrabold text-[#6B7280]">LIVE</span>
            </div>

            <div className="comic-scroll max-h-[220px] lg:max-h-[calc(100vh-360px)] overflow-y-auto space-y-1.5 pr-1">
              {(gameState?.logs || []).length === 0 ? (
                <div className="rounded-lg border-2 border-[#111827] bg-[#FFFBEB] p-2 text-[11px] font-bold text-[#6B7280]">
                  Events, card flips, and Children Bank payouts appear here!
                </div>
              ) : (
                gameState.logs.map((entry) => {
                  const bg =
                    entry.tone === 'good'
                      ? 'bg-[#DCFCE7] border-[#111827]'
                      : entry.tone === 'bad'
                      ? 'bg-[#FEE2E2] border-[#111827]'
                      : entry.tone === 'win'
                      ? 'bg-[#FACC15] border-[#111827]'
                      : 'bg-[#FFFBEB] border-[#111827]';
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-lg border-2 px-2 py-1.5 text-[11px] font-bold leading-snug text-[#111827] ${bg}`}
                    >
                      {entry.text}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* CENTER COLUMN: Maximized Interactive 2.5D Board Arena */}
        <section className="order-1 lg:order-2 flex flex-col items-center justify-center w-full min-w-0">
          <BoardArena
            isTilted={isTilted}
            players={gameState?.players || []}
            turnIndex={gameState?.turnIndex || 0}
            phase={gameState?.phase || 'roll'}
            localPlayerId={localPlayerId}
            mode={gameState?.mode || 'bots'}
            activeLandmarkId={activeLandmark?.id}
            onSelectLandmark={(lm) => setActiveLandmark(lm)}
            onMarbleClick={handleMarbleClick}
          />
        </section>

        {/* RIGHT COLUMN: Compact 3D Dice, Controls, Landmark Tip & Currency Breakdown */}
        <section className="order-3">
          <DiceArena
            diceValue={gameState?.diceValue || 1}
            isRolling={isRollingAnim}
            phase={gameState?.phase || 'roll'}
            activePlayer={activePlayer}
            localPlayerId={localPlayerId}
            mode={gameState?.mode || 'bots'}
            activeLandmark={activeLandmark}
            casinoTileId={gameState?.casinoTileId}
            onRollDice={rollDice}
            onMarbleClick={handleMarbleClick}
          />
        </section>
      </main>

      {/* MODALS */}
      <LobbyModal
        isOpen={isLobbyOpen}
        gameState={gameState}
        localPlayerId={localPlayerId}
        hasSavedGame={hasSavedGame}
        stats={stats}
        onlineError={onlineError}
        isSyncingOnline={isSyncingOnline}
        initialRoomCode={initialRoomCode}
        onClose={() => setIsLobbyOpen(false)}
        onStartBots={startBotGame}
        onStartPassPlay={startPassAndPlay}
        onResumeSaved={resumeSavedGame}
        onCreateRoom={createRoom}
        onJoinRoom={joinRoom}
        onStartOnlineMatch={startOnlineMatch}
      />

      {gameState?.phase === 'card_modal' && (
        <CardModal
          cardId={gameState.activeCardId}
          activePlayer={activePlayer}
          isBotTurn={Boolean(activePlayer?.isBot) || !canLocalApplyCard}
          onApplyCard={applyRatnasCard}
        />
      )}

      <RuleBookModal
        isOpen={isRuleBookOpen}
        onClose={() => setIsRuleBookOpen(false)}
      />

      <VictoryModal
        gameState={gameState}
        onPlayAgain={handlePlayAgain}
        onOpenLobby={() => setIsLobbyOpen(true)}
      />
    </div>
  );
}
