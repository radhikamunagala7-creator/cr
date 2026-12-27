const API_BASE = 'http://localhost:4000';
const WS_URL = 'ws://localhost:4000/ws';

export async function getMatches() {
  const res = await fetch(`${API_BASE}/api/matches`);
  if (!res.ok) throw new Error('Failed to load matches');
  return res.json();
}

export async function getBallsSince(matchId = 'demo', since = 0) {
  const res = await fetch(
    `${API_BASE}/api/matches/${encodeURIComponent(matchId)}/balls?since=${encodeURIComponent(since)}`
  );
  if (!res.ok) throw new Error('Failed to fetch missed balls');
  return res.json();
}

export function connectLiveMatch(matchId = 'demo', getSince, onMessage, onStatus) {
  let ws = null;
  let closedByUser = false;
  let reconnectTimer = null;

  const openSocket = () => {
    const since = typeof getSince === 'function' ? getSince() : getSince || 0;
    onStatus?.('connecting');
    ws = new WebSocket(`${WS_URL}?matchId=${encodeURIComponent(matchId)}&since=${encodeURIComponent(since)}`);

    ws.onopen = () => {
      onStatus?.('connected');
      // Catch up any missed balls via REST right after reconnect
      getBallsSince(matchId, since)
        .then((data) => {
          if (Array.isArray(data?.balls)) {
            data.balls.forEach((ball) => onMessage?.({ ...ball, type: 'ball' }));
          }
        })
        .catch(() => {});
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        onMessage?.(msg);
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    };

    ws.onclose = () => {
      if (closedByUser) return;
      onStatus?.('offline');
      // Retry every 3 seconds automatically
      reconnectTimer = setTimeout(openSocket, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };
  };

  // Reconnect immediately when the user's internet comes back
  const handleOnline = () => {
    if (!closedByUser && (!ws || ws.readyState === WebSocket.CLOSED)) {
      clearTimeout(reconnectTimer);
      openSocket();
    }
  };
  const handleOffline = () => onStatus?.('offline');

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  openSocket();

  return {
    close: () => {
      closedByUser = true;
      clearTimeout(reconnectTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (ws) ws.close();
    },
  };
}