import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { slugify } from "@/lib/slugify";

/**
 * Shows article text with simple marks: "## Heading", "- list", "1. list", "| table |", "**bold**",
 * "[link](/page)" and "![photo](/image)". Everything is built as React text, so no HTML from the post can run.
 */
const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)/g;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    out.push(text.slice(last, m.index));
    const cls = "font-medium text-primary underline underline-offset-4";
    if (m[1]) out.push(<strong key={m.index}>{m[1]}</strong>);
    else if (m[3].startsWith("/")) out.push(<Link key={m.index} to={m[3] as "/"} className={cls}>{m[2]}</Link>);
    else out.push(<a key={m.index} href={m[3]} target="_blank" rel="noreferrer" className={cls}>{m[2]}</a>);
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

function Block({ text }: Readonly<{ text: string }>) {
  const lines = text.split("\n");
  const heading = /^(#{2,3}) (.+)$/.exec(text);
  if (heading) {
    const id = slugify(heading[2]);
    return heading[1].length === 2 ? (
      <h2 id={id} className="scroll-mt-24 pt-5 font-display text-2xl font-bold">{heading[2]}</h2>
    ) : (
      <h3 id={id} className="scroll-mt-24 pt-2 font-display text-xl font-semibold">{heading[2]}</h3>
    );
  }
  const photo = /^!\[([^\]]*)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)$/.exec(text);
  if (photo) return <img src={photo[2]} alt={photo[1]} loading="lazy" className="aspect-video w-full rounded-xl bg-muted object-cover" />;
  if (lines.every((l) => l.startsWith("- "))) return <ul className="list-disc space-y-2 pl-6">{lines.map((l, i) => <li key={i}>{inline(l.slice(2))}</li>)}</ul>;
  if (lines.every((l) => /^\d+\. /.test(l))) return <ol className="list-decimal space-y-2 pl-6">{lines.map((l, i) => <li key={i}>{inline(l.replace(/^\d+\. /, ""))}</li>)}</ol>;
  if (lines.length > 2 && lines.every((l) => l.startsWith("|"))) {
    const [head, , ...rows] = lines.map(cells);
    return (
      <div className="overflow-x-auto rounded-xl border border-border" tabIndex={0} role="region" aria-label={`Table: ${head.join(", ")}`}>
        <table className="w-full min-w-[30rem] text-left text-base">
          <thead className="bg-secondary"><tr>{head.map((c, i) => <th key={i} scope="col" className="px-4 py-3 font-semibold">{c}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">{rows.map((r, i) => <tr key={i}>{r.map((c, n) => <td key={n} className="px-4 py-3 align-top">{inline(c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  return <p className="whitespace-pre-line">{inline(text)}</p>;
}

export function BlogBody({ content }: Readonly<{ content: string }>) {
  const blocks = content.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return <div className="mb-10 space-y-5 text-[1.0625rem] leading-[1.75]">{blocks.map((b, i) => <Block key={i} text={b} />)}</div>;
}
