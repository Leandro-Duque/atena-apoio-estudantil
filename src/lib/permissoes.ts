export const SETORES_EQUIPE = ["Assistência Estudantil", "Acessibilidade", "Acolhimento Psicológico"] as const;
export type Papel = "estudante" | "equipe";

export function validarPermissoes(ator: string, alvo: string, papel: Papel, setores: string[]) {
  if (ator === alvo && papel !== "equipe") return "Você não pode retirar seu próprio acesso de equipe.";
  if (setores.some((setor) => !SETORES_EQUIPE.some((permitido) => permitido === setor))) return "Setor inválido.";
  if (papel === "estudante" && setores.length > 0) return "Estudantes não podem ter setores de equipe.";
  return null;
}