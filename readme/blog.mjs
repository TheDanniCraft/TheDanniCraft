// Draws the newest blog post as a card and links it in the README.
// The posts come from blog-post-workflow: POSTS='[{"title":"…","url":"…"}]' node readme/blog.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { card, colors, escape, fit, text } from './draw.mjs';

const marks = ['<!-- BLOG-POST-LIST:START -->', '<!-- BLOG-POST-LIST:END -->'];
const label = 'Latest blog post';

export function newest(posts) {
  const post = JSON.parse(posts)[0];
  const title = post?.title?.replace(/\s+/g, ' ').trim().replace(/:$/, '');
  if (!title || !/^https:\/\//.test(post.url)) throw new Error('The blog sent no post with a title and an address.');
  return { title, url: post.url };
}

export function draw({ title }, isPhone) {
  const [w, h] = isPhone ? [320, 210] : [560, 210];
  const robot = isPhone ? 64 : 104;
  const look = isPhone ? { sizes: [24, 21, 18], room: 200, lines: 4 } : { sizes: [31, 27, 23], room: 376, lines: 3 };
  const { size, lines } = fit('display', title, look);
  const line = size * 1.16;
  // The label and the title stand together in the middle of the card.
  const top = 20 + (h - 46 - (26 + lines.length * line)) / 2;
  const content = [
    text('text', label, 40, top + 15, 16, colors.ink),
    ...lines.map((part, index) => text('display', part, 40, top + 26 + size * 0.92 + index * line, size, colors.ink)),
  ].join('');
  const corner = { name: 'robot', x: w - robot - (isPhone ? 10 : 28), y: h - robot - (isPhone ? 14 : 18), size: robot };
  return card({ title: `${label}: ${title}`, size: [w, h], angle: 1.2, color: colors.aqua, content, corner });
}

// Stands between other pictures, so there is no line break around it.
export function link({ title, url }) {
  const image = (name) => `./readme/images/${name}.svg`;
  return `<a href="${escape(url)}"><picture><source media="(max-width: 543px)" srcset="${image('blog-phone')}" width="320"><img src="${image('blog')}" width="66%" alt="${label}: ${escape(title)}" align="top"></picture></a>`;
}

export function update(readme, post) {
  const [start, end] = marks.map((mark) => readme.indexOf(mark));
  if (start < 0 || end < start) throw new Error('The README has no marks for the blog post.');
  return readme.slice(0, start + marks[0].length) + link(post) + readme.slice(end);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../README.md', import.meta.url);
  const post = newest(process.env.POSTS ?? '');
  writeFileSync(file, update(readFileSync(file, 'utf8'), post));
  writeFileSync(new URL('images/blog.svg', import.meta.url), draw(post, false));
  writeFileSync(new URL('images/blog-phone.svg', import.meta.url), draw(post, true));
}
