import { Client } from '@stomp/stompjs';
import { getAuthToken } from '../utils/authStorage';
let client;
export function getClient() {
  if (!client) {
    client = new Client({
      brokerURL: import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws',
      connectHeaders: { Authorization: `Bearer ${getAuthToken() || ''}` },
      reconnectDelay: 5000 });
    client.activate();
  }
  return client;
}
