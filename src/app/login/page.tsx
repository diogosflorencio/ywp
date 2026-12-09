import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: false } };

export default function Login() {
  return (
    <div className="login-wrap">
      <div className="login-box card">
        <Link href="/" className="logo">YW<span>P</span></Link>
        <h1 style={{ fontSize: 22, margin: "18px 0 18px" }}>Acesso interno</h1>
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input id="email" className="input" type="email" placeholder="voce@yourwebplace.com.br" disabled />
        </div>
        <div className="field">
          <label htmlFor="senha">Senha</label>
          <input id="senha" className="input" type="password" disabled />
        </div>
        <button className="btn btn-primary" disabled style={{ width: "100%", justifyContent: "center" }}>Entrar</button>
        <p style={{ marginTop: 14, fontSize: 13, color: "var(--text-muted)" }}>
          Autenticação ainda não ligada. <Link href="/painel/">Abrir o painel de exemplo</Link>.
        </p>
      </div>
    </div>
  );
}
