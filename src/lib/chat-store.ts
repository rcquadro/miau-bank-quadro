// Único módulo que lê/grava o histórico; a chave por usuário impede mistura entre sessões.
import type { Block } from "./mia-service";

export interface ChatMessage { id: string; role: "user" | "assistant"; text: string; blocks?: Block[]; source?: string; ai?: boolean; error?: boolean; at: number }
export interface Conversation { id: string; title: string; createdAt: number; messages: ChatMessage[] }

const keyFor = (userId: string) => `miau-bank:conversations:${userId}:v1`;

export function loadConversations(userId: string): Conversation[] {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

export function saveConversations(userId: string, list: Conversation[]) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(list.filter((c) => c.messages.length > 0).slice(0, 30)));
  } catch {
    /* armazenamento indisponível */
  }
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
