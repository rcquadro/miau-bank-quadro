import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

/** A IA só acrescenta linguagem: números e fatores de cálculo permanecem no código. */
export function safeExplanation(value: string): string | null {
  const text = value.replace(/\s+/g, " ").trim();
  if (!text || text.length > 280 || /[\d$€£%]/.test(text)) return null;
  return text;
}

export async function explainCalculatedReply(question: string, calculatedText: string): Promise<string | null> {
  let output = "";
  let refused = false;
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: "Você é Mia, assistente educacional do mIAu Bank. Escreva em português brasileiro. O código já calculou e redigiu a resposta factual. Produza apenas uma frase curta e acolhedora que explique o significado dessa resposta, sem repetir a pergunta. Não use dígitos, datas, valores, percentuais ou símbolos de moeda. Não acrescente fatos, categorias, recomendações financeiras, transações nem operações bancárias. Não execute ações.",
      input: `Pergunta do usuário: ${question}\nResposta factual calculada pelo código: ${calculatedText}`,
    });
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") output += event.delta;
      if (event.type === "response.refusal.delta") refused = true;
    }
    return refused ? null : safeExplanation(output);
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AI Gateway", error.code, error.httpStatus, error.outcome, error.ids);
    } else {
      console.error("AI explanation failed", error);
    }
    return null;
  }
}
