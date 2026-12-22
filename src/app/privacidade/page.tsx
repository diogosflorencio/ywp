import type { Metadata } from "next";
import Link from "next/link";
import Documento from "@/components/Documento";
import { empresa } from "@/lib/empresa";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Como a YWP (YourWebPlace) trata dados pessoais neste site, em linha com a LGPD.",
  alternates: { canonical: "/privacidade/" },
};

const email = <a href={`mailto:${empresa.email}`}>{empresa.email}</a>;

export default function Privacidade() {
  return (
    <Documento
      titulo="Política de Privacidade"
      resumo="Como a YWP trata dados pessoais neste site, em linha com a Lei Geral de Proteção de Dados (LGPD)."
      atualizado="22 de dezembro de 2026"
      secoes={[
        { titulo: "Quem somos", corpo: <p>Este site é da {empresa.nome} ({empresa.nomeCompleto}), CNPJ {empresa.cnpj}. Para qualquer assunto sobre os seus dados, escreva para {email}.</p> },
        { titulo: "O que este site coleta", corpo: <>
          <p>As páginas públicas não têm cadastro nem formulário, e não usamos cookies de publicidade ou de medição de audiência.</p>
          <p>A Cloudflare, que hospeda o site, registra dados técnicos de acesso, como endereço IP, navegador e horário, para entregar as páginas e protegê-las contra abuso.</p>
          <p>Se você nos escrever, recebemos o seu e-mail e o que estiver na mensagem, e usamos isso para responder.</p>
        </> },
        { titulo: "Área interna e conta Google", corpo: <>
          <p>A área interna é restrita à equipe autorizada, que entra com a conta Google. Recebemos do Google o nome, o e-mail e o identificador da conta, usados somente para confirmar quem está entrando. O e-mail fica em um cookie de sessão, necessário para manter o login.</p>
          <p>O uso das informações recebidas das APIs do Google segue a <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Política de Dados do Usuário dos Serviços de API do Google</a>, incluindo os requisitos de Uso Limitado.</p>
        </> },
        { titulo: "Nossos produtos", corpo: <p>Cada produto trata os dados dos próprios usuários e tem as suas regras: <a href="https://www.agenndo.com.br/politicas" target="_blank" rel="noopener">política do Agenndo</a> e <a href="https://catallogo.com.br" target="_blank" rel="noopener">site do Catallogo</a>.</p> },
        { titulo: "Compartilhamento", corpo: <p>Não vendemos dados. Eles passam apenas pelos fornecedores que fazem o site e o e-mail funcionarem, ou são entregues quando a lei exigir.</p> },
        { titulo: "Por quanto tempo guardamos", corpo: <p>Mensagens ficam guardadas enquanto o assunto estiver em andamento ou pelo prazo que a lei exigir. O cookie de sessão da área interna expira sozinho.</p> },
        { titulo: "Seus direitos", corpo: <p>Você pode pedir para confirmar, ver, corrigir ou apagar os seus dados, além dos demais direitos previstos na LGPD. Escreva para {email}. Veja também os <Link href="/termos/">Termos de Uso</Link>.</p> },
      ]}
    />
  );
}
