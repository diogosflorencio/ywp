import Calculadora from "./Calculadora";
import { receitaTotal } from "@/lib/operacao";

export default function Impostos() {
  return (
    <>
      <div className="page-head">
        <div><h1>Impostos</h1><p>Estimativa sobre o faturamento e quanto falta para o limite do ano.</p></div>
      </div>
      <Calculadora receitaInicial={receitaTotal[receitaTotal.length - 1]} acumulado={receitaTotal.reduce((a, b) => a + b, 0)} />
    </>
  );
}
