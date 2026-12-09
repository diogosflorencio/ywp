// Moldura de navegador para os prints.
export default function BrowserFrame({ src, alt, url, w, h }: { src: string; alt: string; url: string; w: number; h: number }) {
  return (
    <figure className="bf">
      <div className="bf-bar" aria-hidden="true">
        <span /><span /><span />
        <em>{url}</em>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={w} height={h} loading="lazy" />
    </figure>
  );
}
