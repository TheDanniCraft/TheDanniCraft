import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw, link, newest, update } from './blog.mjs';
import { fit, width } from './draw.mjs';

const post = { title: 'How to "automate" <b>', url: 'https://blog.test/?a=1&b="x"' };

test('the newest post is used, and nonsense stops the update', () => {
  assert.deepEqual(newest('[{"title":" How  to: ","url":"https://a.test/"},{"title":"Old","url":"https://b.test/"}]'), { title: 'How to', url: 'https://a.test/' });
  for (const bad of ['', '[]', '[{"title":"","url":"https://a.test"}]', '[{"title":"Hi","url":"javascript:alert(1)"}]'])
    assert.throws(() => newest(bad));
});

test('titles can not break out of the README or the picture', () => {
  assert.doesNotMatch(link(post), /<b>|"x"/);
  assert.doesNotMatch(draw(post, false), /<b>|NaN|undefined/);
});

test('only the part between the marks changes', () => {
  const readme = 'a $& <!-- BLOG-POST-LIST:START -->old<!-- BLOG-POST-LIST:END --> b';
  const once = update(readme, post);
  assert.ok(once.startsWith('a $& ') && once.endsWith(' b') && !once.includes('old'));
  assert.equal(update(once, post), once);
  assert.throws(() => update('no marks', post));
});

test('every title fits into the card', () => {
  const look = { sizes: [31, 27, 23], room: 376, lines: 3 };
  for (const title of ['Hi', 'word '.repeat(60), 'x'.repeat(200), 'Größe 🚀 und mehr']) {
    const { size, lines } = fit('display', title, look);
    assert.ok(lines.length <= 3);
    for (const line of lines) assert.ok(width('display', line, size) <= look.room, line);
  }
});
