import type { EditorialDocument, InlineSegment } from '../types/editorial';

function renderCleanSegments(segments: InlineSegment[]): string {
  return segments
    .map((seg) => {
      switch (seg.type) {
        case 'bold':
          return `**${seg.content}**`;
        case 'italic':
          return `*${seg.content}*`;
        case 'highlight':
          return `**${seg.content}**`;
        case 'code':
          return `\`${seg.content}\``;
        case 'link':
          return seg.url ? `[${seg.content}](${seg.url})` : seg.content;
        default:
          return seg.content;
      }
    })
    .join('');
}

/**
 * Export clean, micro-typography-normalized Markdown for Zhihu / Feishu / Notion / Blogs.
 */
export function compileCleanMarkdown(doc: EditorialDocument): string {
  const lines: string[] = [];

  lines.push(`# ${doc.title}`);
  lines.push('');
  if (doc.standfirst) {
    lines.push(`> ${doc.standfirst}`);
    lines.push('');
  }

  for (const block of doc.blocks) {
    switch (block.type) {
      case 'heading':
        lines.push(`${block.level === 2 ? '##' : '###'} ${block.text}`);
        lines.push('');
        break;
      case 'paragraph':
        lines.push(renderCleanSegments(block.segments));
        lines.push('');
        break;
      case 'pullquote':
        lines.push(`> 「${block.text}」${block.attribution ? `\n>\n> —— ${block.attribution}` : ''}`);
        lines.push('');
        break;
      case 'blockquote':
        for (const p of block.paragraphs) {
          lines.push(`> ${renderCleanSegments(p)}`);
        }
        lines.push('');
        break;
      case 'figure':
        lines.push(`![${block.caption}](${block.src})`);
        lines.push('');
        break;
      case 'list':
        block.items.forEach((item, idx) => {
          lines.push(`${block.ordered ? `${idx + 1}. ` : '- '}${renderCleanSegments(item)}`);
        });
        lines.push('');
        break;
      case 'code':
        lines.push(`\`\`\`${block.language}`);
        lines.push(block.code);
        lines.push('```');
        lines.push('');
        break;
      case 'divider':
        lines.push('---');
        lines.push('');
        break;
    }
  }

  if (doc.footnotes.length > 0) {
    lines.push('---');
    lines.push('');
    lines.push('### 参考与注释');
    lines.push('');
    for (const f of doc.footnotes) {
      lines.push(`${f.index}. [${f.label}](${f.url})`);
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}
