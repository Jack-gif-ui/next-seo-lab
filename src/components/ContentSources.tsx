import type { ContentSource } from "@/data/types";

export function ContentSources({ sources }: { sources?: ContentSource[] }) {
  if (!sources?.length) return null;

  return (
    <section>
      <h2>Sources</h2>
      <ul>
        {sources.map(({ label, url }) => (
          <li key={url}>
            <a href={url}>{label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
