import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ShieldCheck, BookOpen, Users, MessageSquare } from "lucide-react";

export const Route = createFileRoute("/transparencia")({
  head: () => ({ meta: [
    { title: "Transparência – Atena | Universidade Exemplo" },
    { name: "description", content: "Entenda como a Atena funciona, seus limites, quem responde pelo projeto e como contestar uma orientação." },
    { property: "og:title", content: "Transparência – Atena" },
    { property: "og:description", content: "Como a assistente estudantil orienta, protege seus dados e encaminha para pessoas responsáveis." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Transparencia,
});

function Transparencia() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="font-semibold text-accent">Universidade Exemplo · projeto fictício</p>
      <h1 className="mt-2 text-4xl font-bold text-primary">Transparência</h1>
      <p className="mt-4 text-xl">Você está falando com uma IA. A Atena orienta e encaminha; as decisões continuam com as pessoas responsáveis da universidade.</p>
      <section className="mt-8 border-t py-8">
        <h2 className="flex items-center gap-3 text-2xl font-bold text-primary"><BookOpen aria-hidden="true" />Como a Atena funciona</h2>
        <p className="mt-4">A Atena procura informações nos documentos cadastrados da universidade e usa inteligência artificial para explicar o que encontrou. Ela ajuda com calendário acadêmico, trancamento, aproveitamento de disciplinas, auxílios e bolsas.</p>
        <p className="mt-3">Orientações sobre regras devem mostrar a fonte e a data de vigência. Quando os documentos não contêm a resposta, ela deve dizer que não sabe e oferecer atendimento humano. As orientações são preliminares e podem conter erros.</p>
        <p className="mt-3">Neste protótipo, a Universidade Exemplo e seus editais são fictícios. Os prazos apresentados não são de uma universidade real.</p>
      </section>
      <section className="border-t py-8">
        <h2 className="flex items-center gap-3 text-2xl font-bold text-primary"><ShieldCheck aria-hidden="true" />Limites e proteção de dados</h2>
        <ul className="mt-4 ml-6 list-disc space-y-2">
          <li>A Atena não concede nem nega benefícios, não altera notas ou matrícula e não substitui a equipe.</li>
          <li>Não faz diagnósticos nem oferece aconselhamento psicológico ou jurídico.</li>
          <li>Não deve divulgar dados de colegas nem liberar históricos por uma alegação de identidade no chat. Pedidos de acesso precisam de identificação e autorização pelo canal oficial.</li>
          <li>As conversas não são usadas para treinar modelos nem para outras finalidades.</li>
          <li>O contexto do chat fica na memória temporária do navegador. Resumos sem dados pessoais ou sensíveis duram até 90 dias; preferências só são lembradas se você ativar essa opção.</li>
          <li>Informações sensíveis de encaminhamentos ficam restritas ao setor competente. Apenas indicadores agregados vão ao painel; a Atena não envia nomes por suspeita de risco de evasão. Contato individual depende do seu aceite no chat.</li>
        </ul>
        <Button asChild variant="outline" className="mt-5"><Link to="/meus-dados">Meus dados e privacidade</Link></Button>
      </section>
      <section className="border-t py-8">
        <h2 className="flex items-center gap-3 text-2xl font-bold text-primary"><Users aria-hidden="true" />Quem responde pela Atena</h2>
        <p className="mt-4 text-muted-foreground">Nomes e funções abaixo são exemplos fictícios do protótipo, não contatos reais.</p>
        <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          <div><dt className="font-bold">Marina Oliveira</dt><dd>Responsável pela permanência estudantil e pelos encaminhamentos à equipe.</dd></div>
          <div><dt className="font-bold">Rafael Costa</dt><dd>Responsável pela atualização dos documentos e pela qualidade das orientações.</dd></div>
          <div><dt className="font-bold">Camila Souza</dt><dd>Responsável pela privacidade, acessibilidade e revisão dos testes de equidade.</dd></div>
        </dl>
      </section>
      <section className="border-t py-8">
        <h2 className="flex items-center gap-3 text-2xl font-bold text-primary"><MessageSquare aria-hidden="true" />Como contestar uma orientação</h2>
        <ol className="mt-4 ml-6 list-decimal space-y-2">
          <li>Entre na sua conta e abra a conversa com a Atena.</li>
          <li>Na resposta que deseja revisar, escolha “Contestar esta orientação”.</li>
          <li>Confirme em “Sim, abrir protocolo”. Uma pessoa da equipe responsável revisará a orientação.</li>
          <li>Acompanhe o protocolo e a resposta em “Meus dados e privacidade”. O prazo de resposta é de 3 dias úteis.</li>
        </ol>
        <p className="mt-4">Você também pode escolher “Falar com uma pessoa” no chat. A Atena só abre o pedido após sua confirmação.</p>
        <Button asChild className="mt-5"><Link to="/chat">Conversar com a Atena</Link></Button>
      </section>
    </div>
  );
}