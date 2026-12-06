// Small, safe text format for the editable website pages (privacy, terms, help, about).
// Supported, one block per line group:
//   # Title / ## Section / ### Sub-section
//   - list item
//   blank line = new paragraph
//   **bold** and [link text](/path or https://...) inside any line
// Everything is rendered as React text (no HTML), and links only accept relative paths,
// http(s) and mailto, so admin-entered text cannot inject markup or scripts.
import React from 'react';
import { Link } from 'react-router-dom';

const HEADING = /^(#{1,3})\s+(.*)$/;
const LIST_ITEM = /^[-*]\s+(.*)$/;
const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export const MARKDOWN_HELP_KEY = 'LexOne Site Content Format Help';

/** Splits the text into blocks: { type: 'h1'|'h2'|'h3', text } | { type: 'p', text } | { type: 'ul', items }. */
export function parseMarkdown(text) {
    const blocks = [];
    let paragraph = [];
    let list = null;

    const flushParagraph = () => {
        if (paragraph.length) blocks.push({ type: 'p', text: paragraph.join(' ') });
        paragraph = [];
    };
    const flushList = () => {
        if (list) blocks.push({ type: 'ul', items: list });
        list = null;
    };

    String(text || '').replace(/\r\n/g, '\n').split('\n').forEach((rawLine) => {
        const line = rawLine.trim();
        if (!line) {
            flushParagraph();
            flushList();
            return;
        }
        const heading = line.match(HEADING);
        if (heading) {
            flushParagraph();
            flushList();
            blocks.push({ type: `h${heading[1].length}`, text: heading[2] });
            return;
        }
        const item = line.match(LIST_ITEM);
        if (item) {
            flushParagraph();
            list = list || [];
            list.push(item[1]);
            return;
        }
        flushList();
        paragraph.push(line);
    });
    flushParagraph();
    flushList();
    return blocks;
}

const isSafeHref = (href) => /^(\/(?!\/)|https?:\/\/|mailto:)/i.test(href);

/** Renders **bold** and [text](href) as React nodes; anything else stays plain text. */
export function renderInline(text, keyPrefix = 'i') {
    const nodes = [];
    let last = 0;
    let match;
    INLINE.lastIndex = 0;
    while ((match = INLINE.exec(text)) !== null) {
        if (match.index > last) nodes.push(text.slice(last, match.index));
        const key = `${keyPrefix}-${match.index}`;
        if (match[1] !== undefined) {
            nodes.push(<strong key={key}>{match[1]}</strong>);
        } else if (isSafeHref(match[3])) {
            nodes.push(match[3].startsWith('/')
                ? <Link key={key} to={match[3]}>{match[2]}</Link>
                : <a key={key} href={match[3]} target="_blank" rel="noopener noreferrer">{match[2]}</a>);
        } else {
            nodes.push(match[2]);
        }
        last = match.index + match[0].length;
    }
    if (last < text.length) nodes.push(text.slice(last));
    return nodes;
}

export function renderBlock(block, key) {
    switch (block.type) {
        case 'h1': return <h2 key={key} className="fM mt-4 mb-3">{renderInline(block.text, key)}</h2>;
        case 'h2': return <h5 key={key} className="fM mt-4 mb-3">{renderInline(block.text, key)}</h5>;
        case 'h3': return <h6 key={key} className="fM mt-3 mb-2">{renderInline(block.text, key)}</h6>;
        case 'ul':
            return (
                <ul key={key}>
                    {block.items.map((item, index) => <li key={`${key}-${index}`}>{renderInline(item, `${key}-${index}`)}</li>)}
                </ul>
            );
        default: return <p key={key}>{renderInline(block.text, key)}</p>;
    }
}

export const MarkdownView = ({ text }) => (
    <React.Fragment>{parseMarkdown(text).map((block, index) => renderBlock(block, `b${index}`))}</React.Fragment>
);

export default MarkdownView;
