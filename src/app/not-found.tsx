import Link from "next/link";

export default function NotFound() {
  return (
    <div className="login-wrap">
      <div className="login-box">
        <Link href="/" className="logo">YWP</Link>
        <h1 style={{ fontSize: 28, margin: "18px 0 10px" }}>Página não encontrada</h1>
        <p className="muted" style={{ marginBottom: 22 }}>O endereço pode ter mudado ou nunca ter existido.</p>
        <Link href="/" className="btn btn-primary">Voltar ao início</Link>
      </div>
    </div>
  );
}
