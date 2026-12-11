import DOMPurify from 'dompurify';

type ShopDescriptionProps = {
  description: string | null;
};

const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'a',
  'span',
];

const ALLOWED_ATTR = ['href', 'target', 'rel', 'style', 'class', 'data-list'];

function hasText(html: string): boolean {
  return html.replace(/<[^<>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim().length > 0;
}

export function ShopDescription({ description }: ShopDescriptionProps) {
  const html = description?.trim() ?? '';

  if (html === '' || !hasText(html)) {
    return null;
  }

  const sanitized = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
  });

  if (!hasText(sanitized)) {
    return null;
  }

  return (
    <footer className="mx-auto w-full min-w-0 border-t-2 border-[#d9d3cd] px-4 py-3">
      <div
        className="shop-description break-words text-base text-muted-foreground"
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    </footer>
  );
}
