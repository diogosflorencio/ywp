import type { Metadata } from "next";
import Link from "next/link";
import Entrar from "./Entrar";

export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: false } };

export default function Login() {
  return (
    <div className="login-wrap">
      <div className="login-box card">
        <Link href="/" className="logo">YWP</Link>
        <Entrar />
      </div>
    </div>
  );
}
