import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { parseMarkdown, MarkdownView } from './markdown';
import { getDefaultPage, SITE_LANGS, SITE_PAGES } from './siteDefaults';

const render = (text) => renderToStaticMarkup(<MemoryRouter><MarkdownView text={text} /></MemoryRouter>);

it('parses headings, paragraphs and lists', () => {
    const blocks = parseMarkdown('# Title\n\nFirst line\nsame paragraph\n\n## Section\n- one\n- two\nAfter list');
    expect(blocks).toEqual([
        { type: 'h1', text: 'Title' },
        { type: 'p', text: 'First line same paragraph' },
        { type: 'h2', text: 'Section' },
        { type: 'ul', items: ['one', 'two'] },
        { type: 'p', text: 'After list' },
    ]);
});

it('renders bold and safe links, and keeps unsafe links and HTML as text', () => {
    const html = render('**Bold** [Help](/help) [Site](https://lex-one.online) [Bad](javascript:alert(1)) <script>x</script>');
    expect(html).toContain('<strong>Bold</strong>');
    expect(html).toContain('href="/help"');
    expect(html).toContain('href="https://lex-one.online"');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('&lt;script&gt;');
});

it('has default text for every page and language', () => {
    SITE_PAGES.forEach(({ slug }) => {
        SITE_LANGS.forEach((lang) => {
            const page = getDefaultPage(slug, lang);
            expect(page.title.length).toBeGreaterThan(0);
            expect(page.body.length).toBeGreaterThan(200);
            expect(page.body.length).toBeLessThanOrEqual(40000);
        });
    });
});

it('help text links to the contact page in every language', () => {
    SITE_LANGS.forEach((lang) => {
        expect(getDefaultPage('help', lang).body).toContain('(/contactus/form)');
    });
});
