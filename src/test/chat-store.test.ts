import { beforeEach, describe, expect, it } from "vitest";
import { loadConversations, saveConversations, type Conversation } from "@/lib/chat-store";

const conversation: Conversation = {
  id: "c1",
  title: "Saldos",
  createdAt: 1,
  messages: [{ id: "m1", role: "user", text: "Consultar meus saldos", at: 1 }],
};

describe("histórico por usuário", () => {
  beforeEach(() => localStorage.clear());

  it("não mostra a conversa de uma conta para outra", () => {
    saveConversations("usuario-a", [conversation]);
    expect(loadConversations("usuario-a")).toEqual([conversation]);
    expect(loadConversations("usuario-b")).toEqual([]);
  });
});
