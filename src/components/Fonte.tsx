// De onde vem cada número da tela.
export default function Fonte({ itens }: { itens: [string, string][] }) {
  return (
    <details className="fonte card">
      <summary>De onde vêm estes dados</summary>
      <dl>{itens.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </details>
  );
}
