import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { SitePageLayout, PageLoading } from './legal/LegalDocument';
import { parseMarkdown, renderBlock, renderInline } from './content/markdown';
import { currentSiteLang, getHelpContactBox } from './content/siteDefaults';
import useSitePage from './content/useSitePage';

// Help Center. Text: admin-edited version (Admin → Site content) or the default in
// content/helpContent.js. "## " lines are sections and "### " lines are questions shown as
// expandable items; the "Contact us" box is always shown below the text.

/** Groups each "### question" with the blocks that follow it (its answer). */
const groupQuestions = (blocks) => {
    const groups = [];
    blocks.forEach((block) => {
        if (block.type === 'h3') {
            groups.push({ type: 'question', question: block.text, answer: [] });
        } else if (block.type !== 'h1' && block.type !== 'h2' && groups.length && groups[groups.length - 1].type === 'question') {
            groups[groups.length - 1].answer.push(block);
        } else {
            groups.push({ type: 'block', block });
        }
    });
    return groups;
};

const Question = ({ group, id }) => {
    const [open, setOpen] = useState(false);
    return (
        <div className="mb-3">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                style={{
                    background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer',
                    width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8,
                }}
            >
                <span className="fM" style={{ fontSize: '0.95rem' }}>{renderInline(group.question, `${id}-q`)}</span>
                <span style={{ flexShrink: 0, color: '#C09B4B', fontWeight: 'bold', fontSize: '1.1rem' }}>{open ? '−' : '+'}</span>
            </button>
            {open && (
                <div className="text-muted mt-2" style={{ paddingLeft: 4, lineHeight: 1.6 }}>
                    {group.answer.map((block, index) => renderBlock(block, `${id}-a${index}`))}
                </div>
            )}
        </div>
    );
};

const Help = () => {
    const { loading, page } = useSitePage('help');
    const contact = getHelpContactBox(currentSiteLang());

    return (
        <SitePageLayout active="help">
            {loading ? <PageLoading /> : (
                <React.Fragment>
                    <h1 className="fM font-xxl mb-3">{page.title}</h1>
                    {page.updated && <p className="text-muted">{page.updated}</p>}
                    {groupQuestions(parseMarkdown(page.body)).map((group, index) => (
                        group.type === 'question'
                            ? <Question key={`q${index}`} id={`q${index}`} group={group} />
                            : renderBlock(group.block, `b${index}`)
                    ))}
                </React.Fragment>
            )}

            <div className="my-card p-4 text-center mt-5" style={{ background: 'rgba(192,155,75,0.06)', border: '1px solid #e8dcc9' }}>
                <h5 className="fM mb-2">{contact.contact_heading}</h5>
                <p className="text-muted mb-4">{contact.contact_body}</p>
                <NavLink to="/contactus/form">
                    <button type="button" className="PrimaryBtn" style={{ minWidth: 160, padding: '10px 32px' }}>
                        {contact.contact_btn}
                    </button>
                </NavLink>
            </div>
        </SitePageLayout>
    );
};

export default Help;
