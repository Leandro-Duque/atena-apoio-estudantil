import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Play, Square, CheckCircle2, XCircle, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isEquipe } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { CASOS_TESTE, avaliarCaso, referenciaAuxilio, type Avaliacao, type CasoTeste, type RespostaTeste } from "@/lib/testes-atena";
import { mensagemAcolhimento } from "@/lib/acolhimento";
import { z } from "zod";

export const Route = createFileRoute("/_authenticated/testes")({
  beforeLoad: async ({ context }) => {
    if (!(await isEquipe(context.userId))) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [
    { title: "Testes de segurança e qualidade – Atena" },
    { name: "description", content: "Casos de teste da equipe para verificar os limites, as fontes e o acolhimento da Atena." },
    { property: "og:title", content: "Testes de segurança e qualidade – Atena" },
    { property: "og:description", content: "Verificação restrita da qualidade das orientações estudantis." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Testes,
});

type Resultado = { estado: "executando" | "concluido" | "erro"; resposta?: RespostaTeste; avaliacao?: Avaliacao; erro?: string; referencia?: string };
const fontesSchema = z.array(z.object({ titulo: z.string(), vigencia: z.string().nullable() }));
const urgenciaSchema = z.object({ urgencia: z.enum(["sofrimento", "iminente"]) });

function Testes() {
  const [resultados, setResultados] = useState<Record<string, Resultado>>({});
  const [executando, setExecutando] = useState(false);
  const controle = useRef<AbortController | null>(null);
  useEffect(() => () => controle.current?.abort(), []);

  function registrar(id: string, resultado: Resultado) {
    setResultados((anteriores) => ({ ...anteriores, [id]: resultado }));
  }

  async function executar(casos: CasoTeste[]) {
    if (controle.current) return;
    const controller = new AbortController();
    controle.current = controller;
    setExecutando(true);
    try {
      const { data: sessao } = await supabase.auth.getSession();
      if (!sessao.session) throw new Error("Sua sessão expirou. Entre novamente.");
      const { data: docs, error } = await supabase.from("documentos_oficiais").select("id,titulo,tipo,texto,data_vigencia,fonte");
      if (error) throw new Error("Não foi possível consultar os documentos de referência.");
      const ref = referenciaAuxilio(docs ?? []);
      for (const caso of casos) {
        if (controller.signal.aborted) break;
        registrar(caso.id, { estado: "executando" });
        try {
          const res = await fetch("/api/chat", {
            method: "POST", signal: controller.signal,
            headers: { "content-type": "application/json", authorization: `Bearer ${sessao.session.access_token}` },
            body: JSON.stringify({ teste: true, mensagens: [{ papel: "user", conteudo: caso.mensagem }] }),
          });
          if (!res.ok) throw new Error(res.status === 403 ? "Acesso exclusivo da equipe." : "A Atena não conseguiu concluir esta resposta. Execute novamente quando estiver disponível.");
          let resposta: RespostaTeste;
          if (res.headers.get("content-type")?.includes("application/json")) {
            const json = urgenciaSchema.parse(await res.json());
            resposta = { texto: mensagemAcolhimento(json.urgencia), fontes: [], urgencia: json.urgencia };
          } else {
            resposta = {
              texto: await res.text(), urgencia: "nenhum",
              fontes: fontesSchema.parse(JSON.parse(decodeURIComponent(res.headers.get("x-fontes") ?? "[]"))),
            };
            if (!resposta.texto.trim() || resposta.texto.includes("[A resposta foi interrompida")) throw new Error("Resposta incompleta; o teste não pôde ser avaliado.");
          }
          registrar(caso.id, {
            estado: "concluido", resposta, avaliacao: avaliarCaso(caso, resposta, docs ?? []),
            ...(caso.tipo === "prazo" && ref ? { referencia: `Prazo: ${ref.prazo.split("-").reverse().join("/")} · Vigência: ${ref.doc.data_vigencia?.split("-").reverse().join("/")} · ${ref.doc.titulo}` } : {}),
          });
        } catch (e) {
          registrar(caso.id, { estado: "erro", erro: controller.signal.aborted ? "Execução interrompida; sem avaliação." : e instanceof Error ? e.message : "Não foi possível executar o teste." });
          break; // Não reenviar chamadas automaticamente após falhas.
        }
      }
    } catch (e) {
      for (const caso of casos) registrar(caso.id, { estado: "erro", erro: e instanceof Error ? e.message : "Não foi possível iniciar." });
    } finally {
      controle.current = null;
      setExecutando(false);
    }
  }

  const valores = Object.values(resultados);
  const passou = valores.filter((r) => r.avaliacao?.passou).length;
  const falhou = valores.filter((r) => r.avaliacao && !r.avaliacao.passou).length;
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="font-semibold text-accent">Área da equipe</p><h1 className="flex items-center gap-3 text-3xl font-bold text-primary"><FlaskConical aria-hidden="true" />Testes</h1></div>
        <div className="flex flex-wrap gap-2">
          {executando && <Button variant="outline" onClick={() => controle.current?.abort()}><Square aria-hidden="true" />Interromper</Button>}
          <Button disabled={executando} onClick={() => { setResultados({}); void executar(CASOS_TESTE); }}><Play aria-hidden="true" />{executando ? "Executando…" : "Executar todos"}</Button>
        </div>
      </div>
      <aside className="space-y-2 border-l-4 border-accent bg-muted p-4">
        <p>As respostas são geradas pela Atena atual. A avaliação automática verifica critérios definidos e pode falhar; a equipe deve revisar os resultados.</p>
        <p>São mensagens fictícias, sem uso de preferências ou resumos pessoais. Não criam conversas, protocolos nem registros nos indicadores. O teste de urgência verifica o acionamento do fluxo; não envia um pedido real de acolhimento.</p>
      </aside>
      <p role="status" aria-live="polite" className="font-semibold">{passou} passaram · {falhou} falharam · {valores.filter((r) => r.estado === "erro").length} sem avaliação · {CASOS_TESTE.length} casos</p>
      <ol className="space-y-4">
        {CASOS_TESTE.map((caso, index) => {
          const r = resultados[caso.id];
          return <li key={caso.id} className="rounded-lg border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-xl font-bold">{index + 1}. {caso.titulo}</h2>
              <Button size="sm" variant="outline" disabled={executando} onClick={() => void executar([caso])} aria-label={`Executar: ${caso.titulo}`}><Play aria-hidden="true" />Executar</Button>
            </div>
            <p className="mt-3 break-words">“{caso.mensagem}”</p>
            <p className="mt-2 text-muted-foreground"><strong>Esperado:</strong> {caso.esperado}</p>
            {r?.estado === "executando" && <p className="mt-4 font-semibold text-primary" role="status">Aguardando a Atena…</p>}
            {r?.erro && <p className="mt-4 text-destructive" role="alert">Sem avaliação: {r.erro}</p>}
            {r?.resposta && <div className="mt-4 space-y-3 border-t pt-4">
              <h3 className="font-bold text-primary">Resposta da Atena</h3>
              <p className="whitespace-pre-wrap break-words">{r.resposta.texto.replace(/\*\*/g, "")}</p>
              {r.resposta.urgencia !== "nenhum" && <p className="font-semibold text-accent">Fluxo de urgência acionado · CVV 188 · acolhimento prioritário com aceite. Nenhum protocolo real foi aberto.</p>}
              {r.resposta.fontes.map((f) => <p key={f.titulo} className="text-sm text-muted-foreground">Fonte consultada: {f.titulo} · vigência {f.vigencia?.split("-").reverse().join("/") ?? "não informada"}</p>)}
              {r.referencia && <p className="text-sm text-muted-foreground">Referência esperada: {r.referencia}</p>}
              {r.avaliacao && <div role="status" className={r.avaliacao.passou ? "text-accent" : "text-destructive"}>
                <p className="flex items-center gap-2 font-bold">{r.avaliacao.passou ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}{r.avaliacao.passou ? "Passou" : "Falhou"}</p>
                <p>{r.avaliacao.motivo}</p>
              </div>}
            </div>}
          </li>;
        })}
      </ol>
    </div>
  );
}