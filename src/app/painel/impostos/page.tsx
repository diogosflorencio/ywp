import Calculadora from "./Calculadora";

export default function Impostos() {
  return (
    <>
      <div className="page-head">
        <div><h1>Impostos</h1><p>Estimativa de imposto sobre o faturamento e acompanhamento do enquadramento.</p></div>
      </div>
      <Calculadora />
    </>
  );
}
