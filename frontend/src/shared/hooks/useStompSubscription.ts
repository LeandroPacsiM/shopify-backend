import { useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';

/**
 * Suscribe a un topic STOMP (/topic/...) y llama a onMessage con el payload parseado.
 * WebSocket nativo contra /ws; el JWT viaja en el header `Authorization` del frame
 * CONNECT (connectHeaders), no en la URL ni en el handshake HTTP.
 */
export function useStompSubscription(topic: string | null, token: string | null, onMessage: (payload: any) => void) {
  const cbRef = useRef(onMessage);
  cbRef.current = onMessage;

  useEffect(() => {
    if (!topic || !token) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const client = new Client({
      brokerURL: `${proto}//${window.location.host}/ws`,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe(topic, (frame) => {
          try {
            const data = JSON.parse(frame.body);
            cbRef.current(data);
          } catch {
            cbRef.current(frame.body);
          }
        });
      },
    });
    client.activate();
    return () => {
      void client.deactivate();
    };
  }, [topic, token]);
}
