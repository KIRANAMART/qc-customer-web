/** Structured data for search engines. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />
  );
}

/** Names come from staff and vendors: "<" is escaped so that no text can end the script tag. */
export const jsonLdText = (data: object) => JSON.stringify(data).replaceAll('<', '\\u003c');
