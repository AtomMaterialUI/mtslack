# Coding style

`npm run format` applies most of these, and `npm run lint` checks them. The custom rules are in `lint/style.js`.

- Put the contents of an `if` on a new line within braces, unless it is only a `return` or a `continue`.
- Put one property per line in objects and object types with several properties.
- Add a blank line after a return, an if-else, a while, a for, a try-catch, or a list of variables.
- Add blank lines between functions.
- Add braces to a function body that spans more than one line.
- Document functions with JSDoc rather than `//` comments.
- Never nest ternaries.

The tools cannot check these:

- Use guards instead of nesting `if`s.
- Add a language hint, such as `/// language=JavaScript`, before a template string holding JavaScript, HTML or CSS.
