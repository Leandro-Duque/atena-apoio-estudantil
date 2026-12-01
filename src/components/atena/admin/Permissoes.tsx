import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { SETORES_EQUIPE, validarPermissoes, type Papel } from "@/lib/permissoes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

type Conta = Database["public"]["Functions"]["listar_permissoes"]["Returns"][number];

export function Permissoes({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [conta, setConta] = useState<Conta | null>(null);
  const [papel, setPapel] = useState<Papel>("estudante");
  const [setores, setSetores] = useState<string[]>([]);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);
  const { data = [], isPending, isError, refetch } = useQuery({
    queryKey: ["permissoes", userId],
    queryFn: async () => {
      const { data: contas, error } = await supabase.rpc("listar_permissoes");
      if (error) throw error;
      return contas;
    },
  });
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const contas = data.filter((c) => [c.nome, c.email, c.matricula].some((v) => v?.toLocaleLowerCase("pt-BR").includes(termo)));

  function editar(c: Conta) {
    setConta(c); setPapel(c.papel === "equipe" ? "equipe" : "estudante");
    setSetores(c.setores); setConfirmando(false); setErroSalvar(null);
  }
  async function salvar() {
    if (!conta || salvando) return;
    const erro = validarPermissoes(userId, conta.user_id, papel, setores);
    if (erro) { setErroSalvar(erro); return; }
    setSalvando(true); setErroSalvar(null);
    try {
      const { error } = await supabase.rpc("atualizar_permissoes", { _user_id: conta.user_id, _papel: papel, _setores: setores });
      if (error) throw error;
      await qc.invalidateQueries();
      setConta(null); toast.success("Permissões atualizadas.");
    } catch {
      setErroSalvar("Não foi possível salvar. Verifique seu acesso e tente novamente.");
    } finally { setSalvando(false); }
  }

  return <section className="space-y-5" aria-labelledby="permissoes-titulo">
    <div className="flex items-center gap-3"><ShieldCheck className="size-6 text-primary" aria-hidden="true" /><h2 id="permissoes-titulo" className="text-2xl font-bold">Gerenciamento de permissões</h2></div>
    <p className="text-muted-foreground">O papel de equipe permite acessar o painel e os testes. Protocolos e informações restritas ficam acessíveis somente aos setores vinculados.</p>
    <div className="max-w-lg space-y-2"><Label htmlFor="busca-contas">Buscar por nome, e-mail ou matrícula</Label><div className="relative"><Search className="absolute left-3 top-3 size-5 text-muted-foreground" aria-hidden="true" /><Input id="busca-contas" className="pl-10" value={busca} onChange={(e) => setBusca(e.target.value)} /></div></div>
    {isPending ? <p role="status">Carregando contas…</p> : isError ? <div role="alert" className="space-y-3"><p>Não foi possível carregar as permissões.</p><Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button></div> : <>
      <p className="text-sm text-muted-foreground" aria-live="polite">{contas.length} conta(s) encontrada(s)</p>
      <ul className="divide-y border-y">{contas.map((c) => <li key={c.user_id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2"><div className="flex flex-wrap items-center gap-2"><h3 className="break-words text-lg font-bold">{c.nome || "Conta sem nome"}</h3><Badge variant={c.papel === "equipe" ? "default" : "secondary"}>{c.papel === "equipe" ? "Equipe" : "Estudante"}</Badge>{c.user_id === userId && <span className="text-sm text-muted-foreground">Sua conta</span>}</div>
          <p className="break-all text-muted-foreground">{c.email || "Sem e-mail"}</p><p className="break-words text-sm text-muted-foreground">Matrícula: {c.matricula || "—"} · {c.curso || "Curso não informado"}</p>
          {c.papel === "equipe" && <div className="flex flex-wrap gap-2">{c.setores.length ? c.setores.map((s) => <Badge className="whitespace-normal" variant="outline" key={s}>{s}</Badge>) : <span className="text-sm text-muted-foreground">Nenhum setor vinculado</span>}</div>}
        </div><Button variant="outline" className="shrink-0 self-start" aria-label={`Editar permissões de ${c.nome || "conta sem nome"}`} onClick={() => editar(c)}><Pencil className="size-4" aria-hidden="true" />Editar</Button>
      </li>)}</ul>{contas.length === 0 && <p>Nenhuma conta encontrada.</p>}
    </>}
    <Dialog open={conta !== null} onOpenChange={(open) => { if (!open && !salvando) setConta(null); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader><DialogTitle>{confirmando ? "Confirmar alteração" : "Editar permissões"}</DialogTitle><DialogDescription className="break-words">{conta?.nome || "Conta sem nome"}</DialogDescription></DialogHeader>
        {confirmando ? <div className="space-y-3"><p>Papel: <strong>{papel === "equipe" ? "Equipe" : "Estudante"}</strong></p><p>Setores: <strong>{setores.join(", ") || "Nenhum"}</strong></p><p className="text-muted-foreground">{papel === "equipe" ? "Esta conta poderá gerenciar permissões e acessar os protocolos dos setores selecionados." : "Esta conta perderá o acesso ao painel, aos testes e aos protocolos da equipe."}</p></div> : <div className="space-y-5">
          <div className="space-y-2"><Label htmlFor="papel-conta">Papel</Label><Select value={papel} onValueChange={(v) => { if (v === "equipe" || v === "estudante") { setPapel(v); if (v === "estudante") setSetores([]); } }}><SelectTrigger id="papel-conta"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="estudante" disabled={conta?.user_id === userId}>Estudante</SelectItem><SelectItem value="equipe">Equipe</SelectItem></SelectContent></Select>{conta?.user_id === userId && <p className="text-sm text-muted-foreground">Você não pode retirar seu próprio acesso de equipe.</p>}</div>
          {papel === "equipe" && <fieldset className="space-y-3"><legend className="mb-3 font-semibold">Setores de atendimento</legend>{SETORES_EQUIPE.map((s, i) => <div className="flex items-start gap-3" key={s}><Checkbox id={`setor-${i}`} checked={setores.includes(s)} onCheckedChange={(checked) => setSetores((atuais) => checked === true ? [...atuais, s] : atuais.filter((v) => v !== s))} /><Label className="leading-6" htmlFor={`setor-${i}`}>{s}</Label></div>)}</fieldset>}
        </div>}
        {erroSalvar && <p role="alert" className="text-destructive">{erroSalvar}</p>}
        <DialogFooter className="gap-2"><Button variant="outline" disabled={salvando} onClick={() => confirmando ? setConfirmando(false) : setConta(null)}>{confirmando ? "Voltar" : "Cancelar"}</Button><Button disabled={salvando} onClick={() => confirmando ? void salvar() : setConfirmando(true)}>{salvando ? "Salvando…" : confirmando ? "Confirmar e salvar" : "Revisar alteração"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </section>;
}