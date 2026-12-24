import type { Metadata } from "next";
import Link from "next/link";
import Documento from "@/components/Documento";
import { empresa } from "@/lib/empresa";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: "Condições de uso do site da YWP (YourWebPlace).",
  alternates: { canonical: "/termos/" },
};

export default function Termos() {
  return (
    <Documento
      titulo="Termos de Uso"
      resumo="Condições de uso do site da YWP e regras de cancelamento e reembolso das assinaturas."
      atualizado="24 de dezembro de 2026"
      secoes={[
        { titulo: "Aceitação", corpo: <p>Ao usar este site, da {empresa.nome} ({empresa.nomeCompleto}), CNPJ {empresa.cnpj}, você concorda com estes termos e com a <Link href="/privacidade/">Política de Privacidade</Link>.</p> },
        { titulo: "O que é este site", corpo: <p>Ele apresenta a empresa e os seus sistemas. O conteúdo é informativo e não é uma oferta com preço ou prazo. Algumas telas e números são ilustrativos.</p> },
        { titulo: "Produtos", corpo: <p>Planos, pagamento e uso são tratados nos termos de cada produto, como os <a href="https://www.agenndo.com.br/termos" target="_blank" rel="noopener">termos do Agenndo</a> e os disponíveis no <a href="https://catallogo.com.br" target="_blank" rel="noopener">Catallogo</a>.</p> },
        { titulo: "Assinaturas, cancelamento e reembolso", corpo: (
          <>
            <p>As assinaturas do Agenndo e do Catallogo são vendidas pela {empresa.nome}, CNPJ {empresa.cnpj}. Você pode cancelar quando quiser, pela sua conta ou pelo e-mail <a href={`mailto:${empresa.suporte}`}>{empresa.suporte}</a>. O cancelamento encerra as próximas cobranças, e o acesso pago continua até o fim do período já quitado.</p>
            <p>Nos 7 primeiros dias após a contratação, você pode desistir e receber o valor de volta (Código de Defesa do Consumidor, art. 49). Depois disso, não há reembolso do período já pago, salvo cobrança indevida, falha nossa ou quando a lei exigir.</p>
            <p>Pedidos de reembolso vão para o mesmo e-mail e são respondidos em até 5 dias úteis.</p>
          </>
        ) },
        { titulo: "Área interna", corpo: <p>O acesso interno é só para pessoas autorizadas. Tentar entrar sem autorização ou prejudicar o funcionamento do site é proibido.</p> },
        { titulo: "Marcas e conteúdo", corpo: <p>Os textos, imagens, nomes e marcas exibidos aqui pertencem à {empresa.nome} ou aos seus titulares e não podem ser copiados para uso comercial sem autorização.</p> },
        { titulo: "Disponibilidade e mudanças", corpo: <p>Cuidamos para o site ficar no ar, sem garantia de funcionamento ininterrupto. Estes termos podem mudar, e a versão publicada nesta página é a que vale.</p> },
        { titulo: "Contato", corpo: <p>Dúvidas: <a href={`mailto:${empresa.email}`}>{empresa.email}</a>.</p> },
      ]}
    />
  );
}
