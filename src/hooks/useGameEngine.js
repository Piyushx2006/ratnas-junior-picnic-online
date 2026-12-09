import { useState, useEffect, useRef, useCallback } from 'react';
import {
  BOARD_TILES,
  MARBLE_THEMES,
  RATNAS_CARDS,
  STARTING_CASH,
} from '../data/boardTiles';
import { soundEngine } from '../utils/soundEngine';
import {
  createOnlineRoom,
  joinOnlineRoom,
  subscribeToRoom,
  pushRoomState,
} from '../services/multiplayerSync';

const SAVE_KEY = 'picnic_save_v1';
const STATS_KEY = 'picnic_stats_v1';

const BOT_NAMES = ['Chintu Bot', 'Meera Bot', 'Raju Bot', 'Sona Bot'];

function shuffleIds(items) {
  const arr = items.map((c) => c.id);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getCurrencyBreakdown(amount) {
  const safe = Math.max(0, Math.floor(amount));
  const hundreds = Math.floor(safe / 100);
  const remAfter100 = safe % 100;
  const fifties = Math.floor(remAfter100 / 50);
  const remAfter50 = remAfter100 % 50;
  const tens = Math.floor(remAfter50 / 10);
  const ones = remAfter50 % 10;
  return { hundreds, fifties, tens, ones };
}

function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { gamesPlayed: 0, wins: 0, highestCash: 0 };
}

function saveStats(stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

export function loadSavedMatch() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.players) && parsed.players.length >= 2) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function persistSavedMatch(state) {
  try {
    if (!state || state.mode === 'online' || state.phase === 'finished') return;
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function clearSavedMatch() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function useGameEngine() {
  const [gameState, setGameState] = useState(null);
  const [localPlayerId, setLocalPlayerId] = useState('local-p1');
  const [stats, setStats] = useState(() => loadStats());
  const [hasSavedGame, setHasSavedGame] = useState(() => Boolean(loadSavedMatch()));
  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [onlineError, setOnlineError] = useState('');
  const [isSyncingOnline, setIsSyncingOnline] = useState(false);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const animLockRef = useRef(false);
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Persist local/bot games automatically
  useEffect(() => {
    if (gameState && gameState.mode !== 'online') {
      if (gameState.phase === 'finished') {
        clearSavedMatch();
        setHasSavedGame(false);
      } else if (gameState.players?.length >= 2) {
        persistSavedMatch(gameState);
        setHasSavedGame(true);
      }
    }
  }, [gameState]);

  // Subscribe to Firebase Realtime DB when in online mode
  useEffect(() => {
    if (!gameState || gameState.mode !== 'online' || !gameState.roomCode) return;
    const unsub = subscribeToRoom(gameState.roomCode, (remote) => {
      setGameState((prev) => ({
        ...remote,
        mode: 'online',
        logs: Array.isArray(remote.logs) ? remote.logs : prev?.logs || [],
        players: Array.isArray(remote.players) ? remote.players : prev?.players || [],
      }));
    });
    return () => unsub();
  }, [gameState?.mode, gameState?.roomCode]);

  const commitState = useCallback((updater) => {
    setGameState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next && next.mode === 'online' && next.roomCode) {
        pushRoomState(next.roomCode, {
          status: next.status,
          turnIndex: next.turnIndex,
          phase: next.phase,
          diceValue: next.diceValue,
          casinoTileId: next.casinoTileId ?? null,
          activeCardId: next.activeCardId ?? null,
          deckOrder: next.deckOrder,
          deckPointer: next.deckPointer,
          players: next.players,
          logs: next.logs,
          winnerId: next.winnerId ?? null,
        }).catch(() => {});
      }
      return next;
    });
  }, []);

  // Start Single Player vs Bots
  const startBotGame = useCallback(({ playerName = 'You', botCount = 2, themeId = 'ruby' }) => {
    clearTimers();
    animLockRef.current = false;
    const clampedBots = Math.max(1, Math.min(3, botCount));
    const chosenTheme = MARBLE_THEMES.find((t) => t.id === themeId) || MARBLE_THEMES[0];
    const remainingThemes = MARBLE_THEMES.filter((t) => t.id !== chosenTheme.id);

    const players = [
      {
        id: 'local-p1',
        name: playerName.trim() || 'Picnicker 1',
        isBot: false,
        themeId: chosenTheme.id,
        tile: 0,
        cash: STARTING_CASH,
        skipTurns: 0,
        finished: false,
        finishOrder: null,
      },
    ];

    for (let i = 0; i < clampedBots; i++) {
      players.push({
        id: `bot-${i + 1}`,
        name: BOT_NAMES[i],
        isBot: true,
        themeId: remainingThemes[i % remainingThemes.length].id,
        tile: 0,
        cash: STARTING_CASH,
        skipTurns: 0,
        finished: false,
        finishOrder: null,
      });
    }

    setLocalPlayerId('local-p1');
    setOnlineError('');
    setGameState({
      mode: 'bots',
      roomCode: 'SOLO',
      status: 'playing',
      turnIndex: 0,
      phase: 'roll',
      diceValue: 1,
      casinoTileId: null,
      activeCardId: null,
      deckOrder: shuffleIds(RATNAS_CARDS),
      deckPointer: 0,
      players,
      winnerId: null,
      logs: [
        {
          id: `log-${Date.now()}`,
          text: `Picnic started! ${players[0].name} vs ${clampedBots} Smart Bot(s). Everyone starts at HOME with ₹500.`,
          tone: 'info',
          ts: Date.now(),
        },
      ],
    });
  }, [clearTimers]);

  // Start Pass & Play (Local Couch Multiplayer)
  const startPassAndPlay = useCallback(({ playerNames = ['Player 1', 'Player 2'] }) => {
    clearTimers();
    animLockRef.current = false;
    const validNames = playerNames.slice(0, 4).map((n, idx) => n.trim() || `Player ${idx + 1}`);
    const players = validNames.map((name, idx) => ({
      id: `local-p${idx + 1}`,
      name,
      isBot: false,
      themeId: MARBLE_THEMES[idx % MARBLE_THEMES.length].id,
      tile: 0,
      cash: STARTING_CASH,
      skipTurns: 0,
      finished: false,
      finishOrder: null,
    }));

    setLocalPlayerId('local-p1');
    setOnlineError('');
    setGameState({
      mode: 'pass_play',
      roomCode: 'COUCH',
      status: 'playing',
      turnIndex: 0,
      phase: 'roll',
      diceValue: 1,
      casinoTileId: null,
      activeCardId: null,
      deckOrder: shuffleIds(RATNAS_CARDS),
      deckPointer: 0,
      players,
      winnerId: null,
      logs: [
        {
          id: `log-${Date.now()}`,
          text: `Pass & Play match started with ${players.length} picnickers! Everyone begins with ₹500.`,
          tone: 'info',
          ts: Date.now(),
        },
      ],
    });
  }, [clearTimers]);

  // Resume saved local/bot match
  const resumeSavedGame = useCallback(() => {
    const saved = loadSavedMatch();
    if (!saved) return false;
    clearTimers();
    animLockRef.current = false;
    setLocalPlayerId('local-p1');
    // Ensure we don't resume mid-animation lock
    const safePhase =
      saved.phase === 'moving' || saved.phase === 'rolling' ? 'roll' : saved.phase;
    setGameState({ ...saved, phase: safePhase });
    return true;
  }, [clearTimers]);

  // Create Online Room
  const createRoom = useCallback(async ({ playerName }) => {
    setIsSyncingOnline(true);
    setOnlineError('');
    try {
      const { roomCode, uid, roomData } = await createOnlineRoom({ hostName: playerName });
      setLocalPlayerId(uid);
      setGameState({ ...roomData, mode: 'online' });
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomCode);
      window.history.replaceState({}, '', url.toString());
      return roomCode;
    } catch (err) {
      setOnlineError(err.message || 'Failed to create online room.');
      return null;
    } finally {
      setIsSyncingOnline(false);
    }
  }, []);

  // Join Online Room
  const joinRoom = useCallback(async ({ roomCode, playerName }) => {
    setIsSyncingOnline(true);
    setOnlineError('');
    try {
      const { roomCode: code, uid } = await joinOnlineRoom({ roomCode, playerName });
      setLocalPlayerId(uid);
      setGameState({
        mode: 'online',
        roomCode: code,
        status: 'waiting',
        turnIndex: 0,
        phase: 'roll',
        diceValue: 1,
        players: [],
        logs: [],
      });
      const url = new URL(window.location.href);
      url.searchParams.set('room', code);
      window.history.replaceState({}, '', url.toString());
      return code;
    } catch (err) {
      setOnlineError(err.message || 'Failed to join online room.');
      return null;
    } finally {
      setIsSyncingOnline(false);
    }
  }, []);

  // Start Online Match (Host only)
  const startOnlineMatch = useCallback(() => {
    commitState((prev) => {
      if (!prev || prev.mode !== 'online') return prev;
      return {
        ...prev,
        status: 'playing',
        phase: 'roll',
        logs: [
          {
            id: `log-${Date.now()}`,
            text: `Host started the picnic! ${prev.players[0]?.name} rolls first.`,
            tone: 'info',
            ts: Date.now(),
          },
          ...(prev.logs || []).slice(0, 35),
        ],
      };
    });
  }, [commitState]);

  // Helper to advance turn & handle skipped turns cleanly
  const advanceTurnInState = useCallback((draftState) => {
    const players = draftState.players;
    const total = players.length;
    if (total === 0) return draftState;

    const nextIdx = (draftState.turnIndex + 1) % total;
    return {
      ...draftState,
      turnIndex: nextIdx,
      phase: 'roll',
      casinoTileId: null,
      activeCardId: null,
    };
  }, []);

  // Finish match & update lifetime stats
  const finalizeVictory = useCallback((draftState, finisherId) => {
    soundEngine.playVictoryFanfare();
    const sorted = [...draftState.players].sort((a, b) => b.cash - a.cash);
    const richest = sorted[0];
    const currentStats = loadStats();
    const localPlayer = draftState.players.find((p) => p.id === localPlayerId);
    const updatedStats = {
      gamesPlayed: currentStats.gamesPlayed + 1,
      wins: currentStats.wins + (richest?.id === localPlayerId ? 1 : 0),
      highestCash: Math.max(currentStats.highestCash, localPlayer?.cash || 0),
    };
    saveStats(updatedStats);
    setStats(updatedStats);

    const finisher = draftState.players.find((p) => p.id === finisherId);
    return {
      ...draftState,
      status: 'finished',
      phase: 'finished',
      winnerId: richest?.id || finisherId,
      logs: [
        {
          id: `log-${Date.now()}`,
          text: `🏆 ${finisher?.name} reached HOME Finish (+₹300)! ${richest?.name} wins the picnic with ₹${richest?.cash}!`,
          tone: 'win',
          ts: Date.now(),
        },
        ...(draftState.logs || []).slice(0, 35),
      ],
    };
  }, [localPlayerId]);

  // Resolve landing on a tile after hop animation ends
  const resolveLanding = useCallback((tileIndex) => {
    const current = stateRef.current;
    if (!current) return;
    const player = current.players[current.turnIndex];
    const tile = BOARD_TILES[tileIndex];
    if (!player || !tile) return;

    const addLog = (logs, text, tone = 'info') => [
      { id: `log-${Date.now()}-${Math.random()}`, text, tone, ts: Date.now() },
      ...(logs || []).slice(0, 35),
    ];

    // Tile 46: HOME Finish +₹300 Victory Bonus
    if (tile.type === 'finish') {
      soundEngine.playCoinCollect();
      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex
          ? { ...p, tile: 46, cash: p.cash + tile.delta, finished: true, finishOrder: 1 }
          : p
      );
      const nextState = finalizeVictory(
        {
          ...current,
          players: updatedPlayers,
          logs: addLog(
            current.logs,
            `🏡 ${player.name} arrived at HOME Finish and collected +₹300 Victory Bonus!`,
            'good'
          ),
        },
        player.id
      );
      commitState(nextState);
      return;
    }

    // Card draw tile
    if (tile.type === 'card') {
      soundEngine.playCardFlip();
      const deckOrder = current.deckOrder?.length ? current.deckOrder : shuffleIds(RATNAS_CARDS);
      const ptr = current.deckPointer % deckOrder.length;
      const cardId = deckOrder[ptr];
      commitState({
        ...current,
        phase: 'card_modal',
        activeCardId: cardId,
        deckOrder,
        deckPointer: (ptr + 1) % deckOrder.length,
        logs: addLog(current.logs, `🃏 ${player.name} landed on "${tile.name}" and drew a Ratna's Card!`, 'info'),
      });
      return;
    }

    // Casino Dice Throw tile (rolling 4, 5, 6 wins the pot)
    if (tile.type === 'casino_roll') {
      soundEngine.playCardFlip();
      commitState({
        ...current,
        phase: 'casino_roll',
        casinoTileId: tile.id,
        logs: addLog(
          current.logs,
          `🎲 ${player.name} entered "${tile.name}"! Roll 4, 5, or 6 to win ₹${tile.pot}!`,
          'info'
        ),
      });
      return;
    }

    // Move back (Tile 4: Forgot Mobile: Back 2)
    if (tile.type === 'move_back') {
      soundEngine.playExpenseBuzz();
      const target = Math.max(0, tileIndex - (tile.steps || 2));
      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex ? { ...p, tile: target } : p
      );
      const nextState = advanceTurnInState({
        ...current,
        players: updatedPlayers,
        logs: addLog(
          current.logs,
          `📱 ${player.name} forgot their mobile! Moved back ${tile.steps} spaces to ${BOARD_TILES[target].name}.`,
          'bad'
        ),
      });
      commitState(nextState);
      return;
    }

    // Jump (Tile 29: Puncture! Go to Fred's Garage Tile 35)
    if (tile.type === 'jump') {
      soundEngine.playExpenseBuzz();
      const target = tile.targetTile ?? 35;
      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex ? { ...p, tile: target } : p
      );
      const nextState = advanceTurnInState({
        ...current,
        players: updatedPlayers,
        logs: addLog(
          current.logs,
          `🛞 ${player.name} had a puncture! Towed straight to ${BOARD_TILES[target].name} (Tile ${target}).`,
          'bad'
        ),
      });
      commitState(nextState);
      return;
    }

    // Miss turn tile (Cow, Traffic, Car-Sick)
    if (tile.type === 'miss_turn') {
      soundEngine.playExpenseBuzz();
      const turns = tile.turns || 1;
      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex ? { ...p, skipTurns: p.skipTurns + turns } : p
      );
      const nextState = advanceTurnInState({
        ...current,
        players: updatedPlayers,
        logs: addLog(
          current.logs,
          `${tile.icon} ${player.name} hit "${tile.name}" — will miss ${turns} turn!`,
          'bad'
        ),
      });
      commitState(nextState);
      return;
    }

    // Money delta tile
    if (tile.type === 'money') {
      if (tile.delta >= 0) soundEngine.playCoinCollect();
      else soundEngine.playExpenseBuzz();
      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex ? { ...p, cash: p.cash + tile.delta } : p
      );
      const signStr = tile.delta >= 0 ? `+₹${tile.delta}` : `-₹${Math.abs(tile.delta)}`;
      const nextState = advanceTurnInState({
        ...current,
        players: updatedPlayers,
        logs: addLog(
          current.logs,
          `${tile.icon} ${player.name} landed on ${tile.name} (${signStr}).`,
          tile.delta >= 0 ? 'good' : 'bad'
        ),
      });
      commitState(nextState);
      return;
    }

    // Neutral resting tile
    soundEngine.playMarbleHop(2);
    const nextState = advanceTurnInState({
      ...current,
      logs: addLog(
        current.logs,
        `${tile.icon} ${player.name} stopped safely at ${tile.name}.`,
        'info'
      ),
    });
    commitState(nextState);
  }, [advanceTurnInState, commitState, finalizeVictory]);

  // Step-by-step 220ms Ludo marble hop animation
  const animateMarbleHop = useCallback((steps) => {
    const current = stateRef.current;
    if (!current || animLockRef.current) return;
    animLockRef.current = true;

    const playerIdx = current.turnIndex;
    const startTile = current.players[playerIdx]?.tile ?? 0;
    const targetTile = Math.min(BOARD_TILES.length - 1, startTile + steps);
    const totalHops = Math.max(0, targetTile - startTile);

    commitState((prev) => ({ ...prev, phase: 'moving' }));

    if (totalHops === 0) {
      animLockRef.current = false;
      resolveLanding(targetTile);
      return;
    }

    let hop = 0;
    const stepNext = () => {
      hop += 1;
      const nextTilePos = startTile + hop;
      soundEngine.playMarbleHop(hop);

      commitState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p, idx) =>
            idx === playerIdx ? { ...p, tile: nextTilePos } : p
          ),
        };
      });

      if (hop < totalHops) {
        const tid = setTimeout(stepNext, 220);
        timersRef.current.push(tid);
      } else {
        const tid = setTimeout(() => {
          animLockRef.current = false;
          resolveLanding(nextTilePos);
        }, 240);
        timersRef.current.push(tid);
      }
    };

    const firstTid = setTimeout(stepNext, 140);
    timersRef.current.push(firstTid);
  }, [commitState, resolveLanding]);

  // Roll the 3D Die
  const rollDice = useCallback(() => {
    const current = stateRef.current;
    if (!current || isRollingAnim || animLockRef.current) return;
    if (current.phase !== 'roll' && current.phase !== 'casino_roll') return;

    const activePlayer = current.players[current.turnIndex];
    if (!activePlayer) return;

    // In online mode, enforce turn ownership
    if (current.mode === 'online' && activePlayer.id !== localPlayerId) return;

    soundEngine.playDiceRattle();
    setIsRollingAnim(true);
    const rolled = Math.floor(Math.random() * 6) + 1;

    const tid = setTimeout(() => {
      setIsRollingAnim(false);
      const latest = stateRef.current;
      if (!latest) return;

      // Casino bonus roll resolution
      if (latest.phase === 'casino_roll') {
        const casinoTile = BOARD_TILES[latest.casinoTileId];
        const won = casinoTile?.winFaces?.includes(rolled);
        const pot = casinoTile?.pot || 250;
        if (won) soundEngine.playCoinCollect();
        else soundEngine.playExpenseBuzz();

        const updatedPlayers = latest.players.map((p, idx) =>
          idx === latest.turnIndex ? { ...p, cash: p.cash + (won ? pot : 0) } : p
        );

        const nextState = advanceTurnInState({
          ...latest,
          diceValue: rolled,
          players: updatedPlayers,
          logs: [
            {
              id: `log-${Date.now()}`,
              text: won
                ? `🎰 ${activePlayer.name} rolled a ${rolled} at the Casino and WON +₹${pot}!`
                : `🎲 ${activePlayer.name} rolled a ${rolled} at the Casino (needed 4, 5, or 6) — no payout.`,
              tone: won ? 'good' : 'bad',
              ts: Date.now(),
            },
            ...(latest.logs || []).slice(0, 35),
          ],
        });
        commitState(nextState);
        return;
      }

      // Normal roll -> Bot auto-hops, Human waits for Ludo marble click!
      if (activePlayer.isBot) {
        commitState({
          ...latest,
          diceValue: rolled,
          phase: 'await_marble_click',
          logs: [
            {
              id: `log-${Date.now()}`,
              text: `🎲 ${activePlayer.name} rolled a ${rolled}!`,
              tone: 'info',
              ts: Date.now(),
            },
            ...(latest.logs || []).slice(0, 35),
          ],
        });
        const hopTid = setTimeout(() => {
          animateMarbleHop(rolled);
        }, 480);
        timersRef.current.push(hopTid);
      } else {
        commitState({
          ...latest,
          diceValue: rolled,
          phase: 'await_marble_click',
          logs: [
            {
              id: `log-${Date.now()}`,
              text: `🎲 ${activePlayer.name} rolled a ${rolled} — click your glowing marble to hop!`,
              tone: 'info',
              ts: Date.now(),
            },
            ...(latest.logs || []).slice(0, 35),
          ],
        });
      }
    }, 620);
    timersRef.current.push(tid);
  }, [advanceTurnInState, animateMarbleHop, commitState, isRollingAnim, localPlayerId]);

  // Human clicks their pulsing Ludo marble (or presses Spacebar)
  const handleMarbleClick = useCallback((clickedPlayerId) => {
    const current = stateRef.current;
    if (!current || current.phase !== 'await_marble_click' || animLockRef.current) return;
    const activePlayer = current.players[current.turnIndex];
    if (!activePlayer || activePlayer.isBot) return;
    if (clickedPlayerId && clickedPlayerId !== activePlayer.id) return;
    if (current.mode === 'online' && activePlayer.id !== localPlayerId) return;

    animateMarbleHop(current.diceValue);
  }, [animateMarbleHop, localPlayerId]);

  // Apply drawn Ratna's Card effect
  const applyRatnasCard = useCallback(() => {
    const current = stateRef.current;
    if (!current || current.phase !== 'card_modal' || !current.activeCardId) return;
    const activePlayer = current.players[current.turnIndex];
    if (!activePlayer) return;

    const card = RATNAS_CARDS.find((c) => c.id === current.activeCardId);
    if (!card) {
      commitState(advanceTurnInState(current));
      return;
    }

    const addLog = (logs, text, tone = 'info') => [
      { id: `log-${Date.now()}`, text, tone, ts: Date.now() },
      ...(logs || []).slice(0, 35),
    ];

    if (card.effect.type === 'money') {
      const delta = card.effect.delta;
      if (delta >= 0) soundEngine.playCoinCollect();
      else soundEngine.playExpenseBuzz();

      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex ? { ...p, cash: p.cash + delta } : p
      );
      const signStr = delta >= 0 ? `+₹${delta}` : `-₹${Math.abs(delta)}`;
      commitState(
        advanceTurnInState({
          ...current,
          players: updatedPlayers,
          logs: addLog(
            current.logs,
            `🃏 "${card.title}": ${activePlayer.name} (${signStr}).`,
            delta >= 0 ? 'good' : 'bad'
          ),
        })
      );
      return;
    }

    if (card.effect.type === 'miss_turn') {
      soundEngine.playExpenseBuzz();
      const turns = card.effect.turns || 1;
      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex ? { ...p, skipTurns: p.skipTurns + turns } : p
      );
      commitState(
        advanceTurnInState({
          ...current,
          players: updatedPlayers,
          logs: addLog(
            current.logs,
            `🃏 "${card.title}": ${activePlayer.name} misses ${turns} turn.`,
            'bad'
          ),
        })
      );
      return;
    }

    if (card.effect.type === 'move') {
      const steps = card.effect.steps;
      const newTile = Math.max(0, Math.min(BOARD_TILES.length - 1, activePlayer.tile + steps));
      soundEngine.playMarbleHop(3);
      const updatedPlayers = current.players.map((p, idx) =>
        idx === current.turnIndex ? { ...p, tile: newTile } : p
      );

      if (newTile === 46) {
        const finPlayers = updatedPlayers.map((p, idx) =>
          idx === current.turnIndex
            ? { ...p, cash: p.cash + 300, finished: true, finishOrder: 1 }
            : p
        );
        commitState(
          finalizeVictory(
            {
              ...current,
              players: finPlayers,
              logs: addLog(
                current.logs,
                `🃏 "${card.title}": ${activePlayer.name} zoomed all the way to HOME Finish (+₹300)!`,
                'good'
              ),
            },
            activePlayer.id
          )
        );
        return;
      }

      commitState(
        advanceTurnInState({
          ...current,
          players: updatedPlayers,
          logs: addLog(
            current.logs,
            `🃏 "${card.title}": ${activePlayer.name} moved to ${BOARD_TILES[newTile].name}.`,
            steps > 0 ? 'good' : 'bad'
          ),
        })
      );
    }
  }, [advanceTurnInState, commitState, finalizeVictory]);

  // Turn Automation: handle skipped turns & Smart AI Bots
  useEffect(() => {
    if (!gameState || gameState.status !== 'playing') return;
    if (animLockRef.current || isRollingAnim) return;

    const activePlayer = gameState.players[gameState.turnIndex];
    if (!activePlayer) return;

    // Skip-turn handling (only host/local executes in online mode)
    if (gameState.phase === 'roll' && activePlayer.skipTurns > 0) {
      if (gameState.mode === 'online' && activePlayer.id !== localPlayerId && gameState.hostId !== localPlayerId) {
        return;
      }
      const tid = setTimeout(() => {
        commitState((prev) => {
          if (!prev || prev.phase !== 'roll') return prev;
          const p = prev.players[prev.turnIndex];
          if (!p || p.skipTurns <= 0) return prev;
          const updatedPlayers = prev.players.map((pl, idx) =>
            idx === prev.turnIndex ? { ...pl, skipTurns: pl.skipTurns - 1 } : pl
          );
          return advanceTurnInState({
            ...prev,
            players: updatedPlayers,
            logs: [
              {
                id: `log-${Date.now()}`,
                text: `⏭️ ${p.name} skipped this turn due to a road delay!`,
                tone: 'bad',
                ts: Date.now(),
              },
              ...(prev.logs || []).slice(0, 35),
            ],
          });
        });
      }, 750);
      timersRef.current.push(tid);
      return;
    }

    // Smart AI Bot automation
    if (activePlayer.isBot) {
      if (gameState.phase === 'roll' || gameState.phase === 'casino_roll') {
        const tid = setTimeout(() => {
          rollDice();
        }, 700);
        timersRef.current.push(tid);
      } else if (gameState.phase === 'card_modal') {
        const tid = setTimeout(() => {
          applyRatnasCard();
        }, 1450);
        timersRef.current.push(tid);
      }
    }
  }, [
    gameState,
    isRollingAnim,
    localPlayerId,
    advanceTurnInState,
    commitState,
    rollDice,
    applyRatnasCard,
  ]);

  return {
    gameState,
    localPlayerId,
    stats,
    hasSavedGame,
    isRollingAnim,
    onlineError,
    isSyncingOnline,
    setOnlineError,
    startBotGame,
    startPassAndPlay,
    resumeSavedGame,
    createRoom,
    joinRoom,
    startOnlineMatch,
    rollDice,
    handleMarbleClick,
    applyRatnasCard,
    setGameState,
  };
}
