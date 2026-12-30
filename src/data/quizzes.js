const Q = (id, question, options, answer, explanation) => ({ id, question, options, answer, explanation });

export const QUIZZES = [
  {
    id: 'quiz-html',
    courseId: 'html',
    title: 'HTML Fundamentals',
    questions: [
      Q('qh1', 'Which tag creates a hyperlink?', ['<link>', '<a>', '<href>', '<url>'], 1, 'The <a> (anchor) tag creates links; the destination goes in its href attribute. <link> connects external resources like stylesheets.'),
      Q('qh2', 'Which attribute describes an image for screen readers?', ['title', 'src', 'alt', 'desc'], 2, 'alt provides alternative text. It is read by screen readers and shown if the image fails to load.'),
      Q('qh3', 'Which element is used for the most important heading?', ['<head>', '<h6>', '<header>', '<h1>'], 3, '<h1> is the top-level heading. <head> holds metadata and <header> is a semantic page section.'),
      Q('qh4', 'Which tag creates a numbered list?', ['<ol>', '<ul>', '<li>', '<dl>'], 0, '<ol> is an ordered (numbered) list. <ul> shows bullets, and <li> is an item inside either.'),
      Q('qh5', 'Which element should wrap the main content of a page?', ['<section>', '<main>', '<body>', '<div>'], 1, '<main> marks the dominant content of the page and should appear once.'),
      Q('qh6', 'What connects a <label> to an <input>?', ['label name = input name', 'label for = input id', 'label id = input for', 'They connect automatically'], 1, 'The label\'s for attribute must match the input\'s id. Clicking the label then focuses the field.'),
    ],
  },
  {
    id: 'quiz-css',
    courseId: 'css',
    title: 'CSS Essentials',
    questions: [
      Q('qc1', 'How do you select an element with class="card"?', ['#card', 'card', '.card', '*card'], 2, 'A dot selects classes (.card). A hash selects ids (#card).'),
      Q('qc2', 'Which property changes text color?', ['font-color', 'text-color', 'color', 'foreground'], 2, 'The color property sets text color. background-color sets the background.'),
      Q('qc3', 'What does box-sizing: border-box do?', ['Adds a border', 'Includes padding and border in width', 'Removes margins', 'Centers the box'], 1, 'With border-box, width and height include padding and border, which makes sizing predictable.'),
      Q('qc4', 'Which value turns an element into a flex container?', ['display: block', 'display: flex', 'position: flex', 'flex: 1'], 1, 'display: flex makes the element a flex container and its children flex items.'),
      Q('qc5', 'Which unit is relative to the root font size?', ['em', 'px', 'rem', 'vh'], 2, 'rem = root em; it scales with the <html> font-size. em is relative to the parent.'),
      Q('qc6', 'How do you define a CSS variable?', ['$primary: blue;', '--primary: blue;', 'var primary = blue;', '@primary: blue;'], 1, 'Custom properties start with two dashes and are read with var(--primary).'),
    ],
  },
  {
    id: 'quiz-js',
    courseId: 'js',
    title: 'JavaScript Basics',
    questions: [
      Q('qj1', 'Which keyword declares a value that cannot be reassigned?', ['let', 'var', 'const', 'static'], 2, 'const creates a binding that cannot be reassigned. let can be reassigned.'),
      Q('qj2', 'What does typeof 42 return?', ['"integer"', '"number"', '"digit"', '"float"'], 1, 'JavaScript has a single number type for integers and decimals.'),
      Q('qj3', 'Which operator checks value AND type equality?', ['=', '==', '===', '=>'], 2, '=== is strict equality: no type conversion. == converts types first, which causes surprises.'),
      Q('qj4', 'What does [1, 2, 3].map(n => n * 2) return?', ['[1, 2, 3]', '[2, 4, 6]', '12', 'undefined'], 1, 'map returns a new array where each item has been transformed by the function.'),
      Q('qj5', 'Which method finds the first element matching a CSS selector?', ['getElement()', 'querySelector()', 'findElement()', 'select()'], 1, 'document.querySelector(selector) returns the first matching element, or null.'),
      Q('qj6', 'How do you run code when a button is clicked?', ['button.onClick = run()', 'button.addEventListener("click", run)', 'button.click(run)', 'button.on("click")'], 1, 'addEventListener registers a handler. Pass the function itself, not its result.'),
    ],
  },
];
