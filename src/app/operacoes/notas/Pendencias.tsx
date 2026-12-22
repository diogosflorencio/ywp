// O que falta para emitir, com o passo a passo de cada item.
const PASSOS: { se: (f: string) => boolean; titulo: string; passos: string[] }[] = [
  {
    se: (f) => /certificado|NFSE_CHAVE|NFSE_CERTIFICADO/i.test(f),
    titulo: "Certificado digital e-CNPJ A1",
    passos: [
      "Compre um certificado e-CNPJ do tipo A1 (vem em um arquivo .pfx) em uma certificadora. Vale um ano.",
      "No seu computador, na pasta do projeto, rode: powershell -File scripts/certificado.ps1 -Arquivo C:\\caminho\\certificado.pfx",
      "A senha é digitada na hora. Não envie o arquivo nem a senha para ninguém.",
      "Copie o ID que aparecer para o bloco mtls_certificates do wrangler.jsonc e publique.",
    ],
  },
  {
    se: (f) => f.includes("MUNICIPIO"),
    titulo: "Código do município",
    passos: [
      "Procure o nome da cidade do CNPJ na tabela de códigos de municípios do IBGE. São 7 números.",
      "Grave como segredo: npx wrangler pages secret put NFSE_MUNICIPIO --project-name yourwebplace",
    ],
  },
  {
    se: (f) => f.includes("SIMPLES"),
    titulo: "Percentual do Simples Nacional",
    passos: [
      "Pergunte à contabilidade qual percentual informar na nota do seu enquadramento.",
      "Grave como segredo: npx wrangler pages secret put NFSE_PERCENTUAL_SIMPLES --project-name yourwebplace",
    ],
  },
];

export default function Pendencias({ falta }: { falta: string[] }) {
  return (
    <div className="card pendencias">
      <h3>O que falta para emitir</h3>
      <p>Antes de tudo: entre no portal nacional da NFS-e (gov.br/nfse) com a conta da empresa e confirme que o seu município usa o emissor nacional.</p>
      {PASSOS.filter((p) => falta.some(p.se)).map((p) => (
        <details key={p.titulo} open>
          <summary>{p.titulo}</summary>
          <ol>{p.passos.map((x) => <li key={x}>{x}</li>)}</ol>
        </details>
      ))}
      <p>Depois, publique em modo de teste, emita uma nota e só então mude NFSE_AMBIENTE para producao.</p>
    </div>
  );
}
