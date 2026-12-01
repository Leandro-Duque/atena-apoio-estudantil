import { describe, expect, it } from "vitest";
import { validarPermissoes } from "./permissoes";

describe("permissões da equipe", () => {
  it("impede retirar o próprio acesso de equipe", () => {
    expect(validarPermissoes("a", "a", "estudante", [])).toBe("Você não pode retirar seu próprio acesso de equipe.");
    expect(validarPermissoes("a", "b", "estudante", [])).toBeNull();
  });
  it("aceita os três setores existentes e rejeita setores desconhecidos", () => {
    expect(validarPermissoes("a", "b", "equipe", ["Assistência Estudantil", "Acessibilidade", "Acolhimento Psicológico"])).toBeNull();
    expect(validarPermissoes("a", "b", "equipe", ["Coordenação"])).toBe("Setor inválido.");
  });
  it("não permite setores de equipe para estudantes", () => {
    expect(validarPermissoes("a", "b", "estudante", ["Acessibilidade"])).toBe("Estudantes não podem ter setores de equipe.");
  });
});