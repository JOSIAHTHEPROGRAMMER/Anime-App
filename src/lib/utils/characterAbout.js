/**
 * @typedef {{ label: string, value: string }} Fact
 * @typedef {{ text: string, heading: boolean }} Paragraph
 * @typedef {{ spoiler: boolean, paragraphs: Paragraph[] }} Block
 * @typedef {{ facts: Fact[], blocks: Block[] }} ParsedAbout
 */

const SPOILER_OPEN = /\[spoiler\]/i;
const SPOILER_CLOSE = /\[\/spoiler\]/i;
const STRAY_TAG = /\[\/?spoiler\]/gi;

// "Age: 17", "Height: 178 cm (5'10\")". Short label, short single-line value.
const FACT_LINE = /^([A-Za-z][A-Za-z '’\-/&]{0,29}):[ \t]+(\S[^\n]{0,159})$/;

const MAX_FACTS = 12;
const MAX_HEADING_LENGTH = 60;

/**
 * Splits text on [Spoiler] tags. An unclosed tag hides the rest of the text,
 * which is the safe failure direction.
 *
 * @param {string} text
 * @returns {{ spoiler: boolean, text: string }[]}
 */
function splitSegments(text) {
    const segments = [];
    let rest = text;
    let spoiler = false;

    while (rest.length > 0) {
        const match = (spoiler ? SPOILER_CLOSE : SPOILER_OPEN).exec(rest);

        if (!match) {
            segments.push({ spoiler, text: rest });
            break;
        }

        segments.push({ spoiler, text: rest.slice(0, match.index) });
        rest = rest.slice(match.index + match[0].length);
        spoiler = !spoiler;
    }

    return segments;
}

/**
 * @param {string} text
 * @returns {Paragraph[]}
 */
function toParagraphs(text) {
    return text
        .replace(STRAY_TAG, '')
        .split(/\n{2,}/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => ({
            text: part,
            // "Background (as Lelouch):" or "Geass:" on a line of its own.
            heading: !part.includes('\n') && part.length <= MAX_HEADING_LENGTH && part.endsWith(':')
        }));
}

/**
 * Takes the run of "Label: value" paragraphs at the very start of the
 * visible text. Stops at the first paragraph that isn't one.
 *
 * @param {Block[]} blocks
 * @returns {{ facts: Fact[], blocks: Block[] }}
 */
function extractFacts(blocks) {
    const [first, ...others] = blocks;

    if (!first || first.spoiler) {
        return { facts: [], blocks };
    }

    /** @type {Fact[]} */
    const facts = [];
    let consumed = 0;

    for (const paragraph of first.paragraphs) {
        const lines = paragraph.text.split('\n');
        const matches = lines.map((line) => FACT_LINE.exec(line.trim()));

        // All lines must look like facts, and labels must be at most four words.
        if (matches.some((match) => !match || match[1].trim().split(/\s+/).length > 4)) {
            break;
        }

        for (const match of matches) {
            facts.push({ label: match?.[1].trim() ?? '', value: match?.[2].trim() ?? '' });
        }

        consumed += 1;
    }

    const remaining = { ...first, paragraphs: first.paragraphs.slice(consumed) };

    return {
        facts: facts.slice(0, MAX_FACTS),
        blocks: [remaining, ...others].filter((block) => block.paragraphs.length > 0)
    };
}

/**
 * Splits a MAL character biography into key facts, prose and spoilers.
 *
 * @param {string | null | undefined} about
 * @returns {ParsedAbout}
 */
export function parseCharacterAbout(about) {
    if (typeof about !== 'string' || !about.trim()) {
        return { facts: [], blocks: [] };
    }

    const blocks = splitSegments(about.replace(/\r\n?/g, '\n'))
        .map((segment) => ({ spoiler: segment.spoiler, paragraphs: toParagraphs(segment.text) }))
        .filter((block) => block.paragraphs.length > 0);

    return extractFacts(blocks);
}