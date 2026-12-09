import { ref, set, get, update, onValue, off } from 'firebase/database';
import { db, ensureAnonAuth, isFirebaseConfigured } from './firebaseConfig';
import { MARBLE_THEMES, RATNAS_CARDS, STARTING_CASH } from '../data/boardTiles';

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createOnlineRoom({ hostName, maxPlayers = 4 }) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* env keys or use Local / Bot mode.');
  }

  const user = await ensureAnonAuth();
  const roomCode = generateRoomCode();
  const deckOrder = shuffleArray(RATNAS_CARDS.map((c) => c.id));

  const hostPlayer = {
    id: user.uid,
    name: hostName.trim() || 'Player 1',
    isBot: false,
    themeId: MARBLE_THEMES[0].id,
    tile: 0,
    cash: STARTING_CASH,
    skipTurns: 0,
    finished: false,
    finishOrder: null,
  };

  const roomPayload = {
    roomCode,
    hostId: user.uid,
    maxPlayers,
    status: 'waiting', // 'waiting' | 'playing' | 'finished'
    turnIndex: 0,
    phase: 'roll', // 'roll' | 'await_marble_click' | 'moving' | 'casino_roll' | 'card_modal' | 'finished'
    diceValue: 1,
    casinoTileId: null,
    activeCardId: null,
    deckOrder,
    deckPointer: 0,
    players: [hostPlayer],
    logs: [
      {
        id: `log-${Date.now()}`,
        text: `Room ${roomCode} created by ${hostPlayer.name}. Waiting for picnickers!`,
        tone: 'info',
        ts: Date.now(),
      },
    ],
    updatedAt: Date.now(),
  };

  await set(ref(db, `rooms/${roomCode}`), roomPayload);
  return { roomCode, uid: user.uid, roomData: roomPayload };
}

export async function joinOnlineRoom({ roomCode, playerName }) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* env keys or use Local / Bot mode.');
  }

  const normalizedCode = roomCode.trim().toUpperCase();
  const user = await ensureAnonAuth();
  const roomRef = ref(db, `rooms/${normalizedCode}`);
  const snap = await get(roomRef);

  if (!snap.exists()) {
    throw new Error(`Room "${normalizedCode}" was not found.`);
  }

  const room = snap.val();
  const players = Array.isArray(room.players) ? room.players : [];
  const existing = players.find((p) => p.id === user.uid);

  if (!existing) {
    if (room.status !== 'waiting') {
      throw new Error('This picnic match has already started.');
    }
    if (players.length >= (room.maxPlayers || 4)) {
      throw new Error('This room is already full (max 4 players).');
    }

    const theme = MARBLE_THEMES[players.length % MARBLE_THEMES.length];
    const newPlayer = {
      id: user.uid,
      name: playerName.trim() || `Player ${players.length + 1}`,
      isBot: false,
      themeId: theme.id,
      tile: 0,
      cash: STARTING_CASH,
      skipTurns: 0,
      finished: false,
      finishOrder: null,
    };

    const nextPlayers = [...players, newPlayer];
    const nextLogs = [
      {
        id: `log-${Date.now()}`,
        text: `${newPlayer.name} hopped into the picnic room!`,
        tone: 'good',
        ts: Date.now(),
      },
      ...(Array.isArray(room.logs) ? room.logs.slice(0, 35) : []),
    ];

    await update(roomRef, {
      players: nextPlayers,
      logs: nextLogs,
      updatedAt: Date.now(),
    });
  }

  return { roomCode: normalizedCode, uid: user.uid };
}

export function subscribeToRoom(roomCode, callback) {
  if (!isFirebaseConfigured || !db || !roomCode) return () => {};
  const roomRef = ref(db, `rooms/${roomCode.toUpperCase()}`);
  onValue(roomRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.val());
    }
  });
  return () => off(roomRef);
}

export async function pushRoomState(roomCode, partialState) {
  if (!isFirebaseConfigured || !db || !roomCode) return;
  const roomRef = ref(db, `rooms/${roomCode.toUpperCase()}`);
  await update(roomRef, {
    ...partialState,
    updatedAt: Date.now(),
  });
}
