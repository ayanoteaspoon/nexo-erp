import type { ChatTurnData, RunSettings, SavedPrompt } from '@/types/studio'

/**
 * Lightweight shared state bridge between ChatWorkbenchView (lazy),
 * GetCodeDialog (lazy), and App (shell). Keeps `presets.ts` completely out of
 * the first-paint bundle while preserving state across view switches and
 * letting TokenMeter subscribe to keystroke token deltas with zero parent
 * re-renders.
 */
export interface ChatSnapshot {
  promptTitle: string
  systemInstruction: string
  turns: ChatTurnData[]
  settings: RunSettings
}

let snapshot: ChatSnapshot | null = null
let draftTokenCount = 0
const draftListeners = new Set<() => void>()

export function getChatSnapshot(): ChatSnapshot | null {
  return snapshot
}

export function setChatSnapshot(next: ChatSnapshot): void {
  snapshot = next
}

export function getDraftTokens(): number {
  return draftTokenCount
}

export function setDraftTokens(next: number): void {
  if (next === draftTokenCount) return
  draftTokenCount = next
  for (const fn of draftListeners) fn()
}

export function subscribeDraftTokens(listener: () => void): () => void {
  draftListeners.add(listener)
  return () => draftListeners.delete(listener)
}

export type PendingChatAction =
  | { type: 'new'; seq: number }
  | { type: 'load'; preset: SavedPrompt; seq: number }
