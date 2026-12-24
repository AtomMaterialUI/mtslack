/**
 * The coding style rules that neither oxlint nor ESLint Stylistic provide, as an oxlint plugin.
 */

/**
 * The contents of an `if` go in a block, unless it only returns or continues
 */
const ifBlock = {
  meta: {
    fixable: 'code',
  },

  create(context) {
    const wrap = (node) => {
      context.report({
        node,
        message: 'Put the contents of the if in a block',

        fix: (fixer) => fixer.replaceText(node, `{\n${context.sourceCode.getText(node)}\n}`),
      });
    };

    return {
      IfStatement({ consequent, alternate }) {
        const exits = /^(Return|Continue)Statement$/.test(consequent.type) && !alternate;

        if (consequent.type !== 'BlockStatement' && !exits) {
          wrap(consequent);
        }

        if (alternate && !['BlockStatement', 'IfStatement'].includes(alternate.type)) {
          wrap(alternate);
        }
      },
    };
  },
};

/**
 * Objects and object types with several properties have one per line.
 * The formatter does the rest once the first property is on its own line.
 */
const propertyPerLine = {
  meta: {
    fixable: 'whitespace',
  },

  create(context) {
    const check = (node, items) => {
      if (items.length < 2) return;

      const open = context.sourceCode.getFirstToken(node);

      if (open.loc.end.line !== items[0].loc.start.line) return;

      context.report({
        node,
        message: 'Put one property per line',

        fix: (fixer) => fixer.insertTextAfter(open, '\n'),
      });
    };

    return {
      ObjectExpression: (node) => check(node, node.properties),

      TSTypeLiteral: (node) => check(node, node.members),

      TSInterfaceBody: (node) => check(node, node.body),
    };
  },
};

/**
 * An arrow function whose body spans several lines has braces
 */
const arrowBraces = {
  meta: {
    fixable: 'code',
  },

  create(context) {
    const source = context.sourceCode;

    return {
      ArrowFunctionExpression(node) {
        if (node.body.type === 'BlockStatement' || node.loc.start.line === node.loc.end.line) return;

        const arrow = source.getTokenBefore(node.body, (token) => token.value === '=>');
        const first = source.getTokenAfter(arrow);
        const comments = source.text.slice(arrow.range[1], first.range[0]).trim();
        // Starts at the first token, to keep the parentheses around the body
        const body = source.text.slice(first.range[0], node.range[1]);

        context.report({
          node,
          message: 'Add braces to a body that spans several lines',

          fix: (fixer) => {
            return fixer.replaceTextRange([arrow.range[1], node.range[1]], ` {\n${comments}\nreturn ${body};\n}`);
          },
        });
      },
    };
  },
};

const isFunction = (node) => /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(node?.type);

const holdsFunction = (node) => {
  if (node?.type === 'ExportNamedDeclaration') return holdsFunction(node.declaration);

  if (node?.type === 'VariableDeclaration') return node.declarations.some(({ init }) => isFunction(init));

  return isFunction(node?.type === 'Property' ? node.value : node);
};

/**
 * Functions are separated from what surrounds them, including in objects
 */
const functionSpacing = {
  meta: {
    fixable: 'whitespace',
  },

  create(context) {
    const source = context.sourceCode;

    const check = (items) => {
      items.slice(1).forEach((next, index) => {
        if (!holdsFunction(items[index]) && !holdsFunction(next)) return;

        const start = source.getCommentsBefore(next)[0] ?? next;
        const before = source.getTokenBefore(start, {
          includeComments: true,
        });

        if (start.loc.start.line - before.loc.end.line > 1) return;

        context.report({
          node: next,
          message: 'Add a blank line between functions',

          fix: (fixer) => fixer.insertTextBefore(start, '\n'),
        });
      });
    };

    return {
      Program: (node) => check(node.body),

      BlockStatement: (node) => check(node.body),

      ObjectExpression: (node) => check(node.properties),
    };
  },
};

/**
 * Functions are documented with JSDoc. Other comments, and `///` language hints, stay as they are.
 */
const jsdoc = {
  meta: {
    fixable: 'code',
  },

  create(context) {
    const source = context.sourceCode;

    const check = (node) => {
      const target = node.parent.type === 'ExportNamedDeclaration' ? node.parent : node;
      const comments = source.getCommentsBefore(target);

      if (!comments.length || comments.some(({ type, value }) => type !== 'Line' || value.startsWith('/'))) return;

      if (comments.at(-1).loc.end.line !== target.loc.start.line - 1) return;

      const lines = comments.map(({ value }) => ` *${value.trimEnd()}`).join('\n');

      context.report({
        node,
        message: 'Document functions with JSDoc',

        fix: (fixer) => {
          return fixer.replaceTextRange([comments[0].range[0], comments.at(-1).range[1]], `/**\n${lines}\n */`);
        },
      });
    };

    const checkIfFunction = (node) => {
      if (holdsFunction(node)) {
        check(node);
      }
    };

    return {
      FunctionDeclaration: check,
      MethodDefinition: check,
      VariableDeclaration: checkIfFunction,
      Property: checkIfFunction,
    };
  },
};

export default {
  meta: {
    name: 'style',
  },
  rules: {
    'if-block': ifBlock,
    'property-per-line': propertyPerLine,
    'arrow-braces': arrowBraces,
    'function-spacing': functionSpacing,
    jsdoc,
  },
};
