import type { NivelUrgencia } from "./chat-regras";

export function mensagemAcolhimento(nivel: NivelUrgencia): string {
  return nivel === "iminente"
    ? "Sinto muito que você esteja passando por isso. Sua vida importa. Se você corre risco agora, ligue imediatamente para os números abaixo. Você não precisa enfrentar isso sozinho(a)."
    : "Obrigada por me contar. Sinto muito que esteja sendo tão difícil. Vamos pausar as dúvidas acadêmicas por um momento. Posso pedir que a equipe de acolhimento entre em contato com você com prioridade, se você concordar.";
}