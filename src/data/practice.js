// Coding challenges are validated in the browser.
// HTML: parsed with DOMParser. CSS: parsed with CSSStyleSheet. JS: executed with Function + test cases.

const parseHTML = (code) => new DOMParser().parseFromString(code, 'text/html');

const cssRules = (code) => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(code);
  return [...sheet.cssRules];
};

const runJS = (code, fnName) => {
  // eslint-disable-next-line no-new-func
  const fn = new Function(`${code}\n;return typeof ${fnName} === 'function' ? ${fnName} : undefined;`)();
  if (typeof fn !== 'function') throw new Error(`Function "${fnName}" was not found.`);
  return fn;
};

const jsTests = (fnName, cases) => (code) => {
  const fn = runJS(code, fnName);
  for (const [args, expected] of cases) {
    const got = fn(...args);
    if (JSON.stringify(got) !== JSON.stringify(expected)) {
      return { ok: false, message: `${fnName}(${args.map((a) => JSON.stringify(a)).join(', ')}) returned ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}.` };
    }
  }
  return { ok: true, message: `All ${cases.length} tests passed.` };
};

export const CHALLENGES = [
  {
    id: 'ch-html-link',
    courseId: 'html',
    title: 'Build a link',
    task: 'Create a link to https://example.com with the text "Visit".',
    starter: '<!-- write your link here -->\n',
    check: (code) => {
      const a = parseHTML(code).querySelector('a');
      if (!a) return { ok: false, message: 'No <a> element found.' };
      if (a.getAttribute('href') !== 'https://example.com') return { ok: false, message: 'The href must be exactly https://example.com' };
      if (a.textContent.trim() !== 'Visit') return { ok: false, message: 'The link text must be "Visit".' };
      return { ok: true, message: 'Perfect link!' };
    },
  },
  {
    id: 'ch-html-list',
    courseId: 'html',
    title: 'Shopping list',
    task: 'Create an unordered list (<ul>) with at least 3 items.',
    starter: '<ul>\n  \n</ul>\n',
    check: (code) => {
      const ul = parseHTML(code).querySelector('ul');
      if (!ul) return { ok: false, message: 'No <ul> found.' };
      const n = ul.querySelectorAll(':scope > li').length;
      if (n < 3) return { ok: false, message: `Found ${n} <li> item(s); you need at least 3.` };
      return { ok: true, message: `Great list with ${n} items.` };
    },
  },
  {
    id: 'ch-css-color',
    courseId: 'css',
    title: 'Color the title',
    task: 'Write a CSS rule that makes elements with class "title" have the color red.',
    starter: '/* your CSS */\n',
    check: (code) => {
      const r = cssRules(code).find((x) => x.selectorText === '.title');
      if (!r) return { ok: false, message: 'No rule with the selector .title found.' };
      const c = r.style.color.replace(/\s/g, '');
      if (!['red', 'rgb(255,0,0)', '#f00', '#ff0000'].includes(c)) return { ok: false, message: `color is "${r.style.color || 'not set'}"; it should be red.` };
      return { ok: true, message: 'The title is red!' };
    },
  },
  {
    id: 'ch-css-flex',
    courseId: 'css',
    title: 'Center with Flexbox',
    task: 'Make .box a flex container with justify-content: center and align-items: center.',
    starter: '.box {\n  \n}\n',
    check: (code) => {
      const r = cssRules(code).find((x) => x.selectorText === '.box');
      if (!r) return { ok: false, message: 'No .box rule found.' };
      if (r.style.display !== 'flex') return { ok: false, message: 'display must be flex.' };
      if (r.style.justifyContent !== 'center') return { ok: false, message: 'justify-content must be center.' };
      if (r.style.alignItems !== 'center') return { ok: false, message: 'align-items must be center.' };
      return { ok: true, message: 'Perfectly centered.' };
    },
  },
  {
    id: 'ch-js-sum',
    courseId: 'js',
    title: 'Sum two numbers',
    task: 'Write a function sum(a, b) that returns a + b.',
    starter: 'function sum(a, b) {\n  \n}\n',
    check: jsTests('sum', [[[1, 2], 3], [[-5, 5], 0], [[10, 32], 42]]),
  },
  {
    id: 'ch-js-even',
    courseId: 'js',
    title: 'Even or odd',
    task: 'Write a function isEven(n) that returns true for even numbers and false otherwise.',
    starter: 'function isEven(n) {\n  \n}\n',
    check: jsTests('isEven', [[[2], true], [[7], false], [[0], true], [[-3], false]]),
  },
  {
    id: 'ch-js-reverse',
    courseId: 'js',
    title: 'Reverse a string',
    task: 'Write a function reverse(str) that returns the string reversed.',
    starter: 'function reverse(str) {\n  \n}\n',
    check: jsTests('reverse', [[['abc'], 'cba'], [['IT'], 'TI'], [[''], '']]),
  },
];

// "Code Sprint" game: true/false statements against the clock.
export const GAME_BANK = [
  ['<br> is a self-closing (void) element.', true],
  ['CSS stands for Creative Style Sheets.', false],
  ['=== compares both value and type.', true],
  ['An id can be used by many elements on one page.', false],
  ['let variables can be reassigned.', true],
  ['<ul> creates a numbered list.', false],
  ['display: grid creates a two-dimensional layout.', true],
  ['typeof null returns "null".', false],
  ['The alt attribute is used on images.', true],
  ['rem units are relative to the parent element.', false],
  ['Array.prototype.map returns a new array.', true],
  ['<section> is a semantic HTML element.', true],
  ['const objects can never have their properties changed.', false],
  ['Media queries help build responsive layouts.', true],
  ['JavaScript and Java are the same language.', false],
  ['addEventListener can listen for "click" events.', true],
];

export const GAME = { id: 'code-sprint', title: 'Code Sprint', rounds: 8, seconds: 40, winAt: 6 };
