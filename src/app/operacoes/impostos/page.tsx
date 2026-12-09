import Calculadora from "./Calculadora";
import { meses, receitaTotal } from "@/lib/operacao";

export default function Impostos() {
  return (
    <>
      <div className="page-head">
        <div><h1>Impostos</h1><p>Compare os cenários, veja o que sobra e quanto falta para o limite do ano.</p></div>
      </div>
      <Calculadora meses={meses} historico={receitaTotal} receitaInicial={receitaTotal[receitaTotal.length - 1]} acumulado={receitaTotal.reduce((a, b) => a + b, 0)} />
    </>
  );
}
