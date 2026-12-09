import Link from "next/link";
import Logo from "./Logo";

export default function SiteHeader() {
  return (
    <div className="container">
      <div className="nav nav-solid">
        <Logo />
        <div className="nav-links">
          <Link href="/#empresa">Empresa</Link>
          <Link href="/sistemas/">Sistemas</Link>
          <Link href="/#equipe" className="hide-sm">Equipe</Link>
          <a href="#contato" className="hide-sm">Contato</a>
        </div>
      </div>
    </div>
  );
}
