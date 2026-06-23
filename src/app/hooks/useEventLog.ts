'use client';

import { useState, useEffect } from 'react';

export type EventSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export type AppEvent = {
  id: string;
  type: string;
  severity: EventSeverity;
  message: string;
  timestamp: number;
  runId: string | null;
};

// ─── module-level store (persists across re-renders & navigations) ──
const _events: AppEvent[] = [];
const _listeners = new Set<(events: AppEvent[]) => void>();

export function emitEvent(
  event: Omit<AppEvent, 'id' | 'timestamp'> & { timestamp?: number }
): AppEvent {
  const full: AppEvent = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: event.timestamp ?? Date.now(),
    ...event,
  };
  _events.unshift(full);
  if (_events.length > 500) _events.length = 500;
  _listeners.forEach((fn) => fn([..._events]));
  return full;
}

export function useEventLog() {
  const [events, setEvents] = useState<AppEvent[]>([..._events]);

  useEffect(() => {
    // Sync in case events arrived before mount
    setEvents([..._events]);
    _listeners.add(setEvents);
    return () => {
      _listeners.delete(setEvents);
    };
  }, []);

  return events;
}
