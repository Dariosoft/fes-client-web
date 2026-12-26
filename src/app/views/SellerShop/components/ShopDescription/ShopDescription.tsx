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

const RICH_TEXT_CLASS = [
  'break-words text-base text-muted-foreground',
  '[&_p]:mb-[0.5em]',
  '[&_p]:[overflow-wrap:anywhere]',
  '[&_p:last-child]:mb-0',
  '[&_ul]:my-[0.25em] [&_ul]:list-disc [&_ul]:pl-[1.25em]',
  '[&_ol]:my-[0.25em] [&_ol]:list-decimal [&_ol]:pl-[1.25em]',
  '[&_a]:text-inherit [&_a]:underline',
  '[&_.ql-align-left]:text-left',
  '[&_.ql-align-center]:text-center',
  '[&_.ql-align-right]:text-right',
  '[&_.ql-align-justify]:text-justify',
  '[&_.ql-size-small]:text-[0.75em]',
  '[&_.ql-size-large]:text-[1.5em]',
  '[&_.ql-size-huge]:text-[2.5em]',
].join(' ');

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
    <footer className="mx-auto w-full min-w-0 border-t-2 border-separator/60 px-4 py-3">
      <div
        className={RICH_TEXT_CLASS}
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    </footer>
  );
}
