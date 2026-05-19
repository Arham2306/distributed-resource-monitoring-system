import { useState, useEffect, useRef, useCallback } from 'react';

const MAX_HISTORY = 20; // Maintain last 20 points for charts

export function useWebSocket(url) {
  const [nodes, setNodes] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const ws = useRef(null);

  const connect = useCallback(() => {
    ws.current = new WebSocket(url);

    ws.current.onopen = () => {
      console.log('WebSocket connected to', url);
      setIsConnected(true);
    };

    ws.current.onclose = () => {
      console.log('WebSocket disconnected. Reconnecting in 3 seconds...');
      setIsConnected(false);
      setTimeout(() => {
        connect();
      }, 3000);
    };

    ws.current.onerror = (err) => {
      console.error('WebSocket error:', err);
      ws.current.close();
    };

    ws.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case 'init':
            setNodes(message.data.map(n => ({ ...n, history: [n.latest_metrics].filter(Boolean) })));
            break;
            
          case 'node_status_change':
            setNodes(prevNodes => {
              const { node_id, status } = message.data;
              const exists = prevNodes.some(n => n.node_id === node_id);
              if (!exists) return prevNodes;
              return prevNodes.map(n => 
                n.node_id === node_id ? { ...n, status } : n
              );
            });
            break;
            
          case 'metrics_update':
            setNodes(prevNodes => {
              const data = message.data;
              const exists = prevNodes.some(n => n.node_id === data.node_id);
              
              if (!exists) {
                return [...prevNodes, {
                  node_id: data.node_id,
                  status: data.status,
                  latest_metrics: data,
                  history: [data]
                }];
              }
              
              return prevNodes.map(n => {
                if (n.node_id === data.node_id) {
                  const newHistory = [...(n.history || []), data];
                  if (newHistory.length > MAX_HISTORY) {
                    newHistory.shift(); // Remove oldest
                  }
                  return { ...n, status: 'online', latest_metrics: data, history: newHistory };
                }
                return n;
              });
            });
            break;
            
          default:
            break;
        }
      } catch (e) {
        console.error('Error parsing websocket message:', e);
      }
    };
  }, [url]);

  useEffect(() => {
    connect();
    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [connect]);

  return { nodes, isConnected };
}
