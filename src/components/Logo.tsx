import Link from "next/link";

// "YWP" que, ao passar o mouse (ou focar), se abre em "YourWebPlace".
// Y, W e P ganham cores diferentes. O nome é sempre escrito junto.
export default function Logo({ size = 20 }: { size?: number }) {
  return (
    <Link href="/" className="logo2" style={{ fontSize: size }} aria-label="YourWebPlace, página inicial">
      <span className="lg lg-y">Y<span className="lg-x">our</span></span>
      <span className="lg lg-w">W<span className="lg-x">eb</span></span>
      <span className="lg lg-p">P<span className="lg-x">lace</span></span>
    </Link>
  );
}
