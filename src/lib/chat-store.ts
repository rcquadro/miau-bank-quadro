// Único módulo que lê/grava o histórico de conversas (navegador). Etapa 2 pode mover para o servidor.
import type { Block } from "./mia-service";

export interface ChatMessage { id: string; role: "user" | "assistant"; text: string; blocks?: Block[]; source?: string; error?: boolean; at: number }
export interface Conversation { id: string; title: string; createdAt: number; messages: ChatMessage[] }

const KEY = "mia-bank:conversations:v1";

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

export function saveConversations(list: Conversation[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.filter((c) => c.messages.length > 0).slice(0, 30)));
  } catch {
    /* armazenamento indisponível */
  }
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
