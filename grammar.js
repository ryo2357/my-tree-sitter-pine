const PREC = {
  assignment: 1,
  ternary: 2,
  or: 3,
  and: 4,
  equality: 5,
  comparison: 6,
  additive: 7,
  multiplicative: 8,
  unary: 9,
  call: 10,
  member: 11,
};

module.exports = grammar({
  name: "pine_script",

  extras: ($) => [
    /[ \t\r\n]/,
    $.comment,
  ],

  word: ($) => $.identifier,

  rules: {
    source_file: ($) => repeat($._statement),

    _statement: ($) => choice(
      $.version_directive,
      $.import_statement,
      $.if_statement,
      $.for_statement,
      $.while_statement,
      $.switch_statement,
      $.function_definition,
      $.type_definition,
      $.method_definition,
      $.typed_declaration,
      $.assignment,
      $.expression_statement
    ),

    version_directive: () => token(seq("//@version=", /\d+/)),

    import_statement: ($) => seq("import", field("path", $.identifier_path)),

    if_statement: ($) => seq(
      "if",
      field("condition", $._expression),
      optional(seq("else", $._expression))
    ),

    for_statement: ($) => seq(
      "for",
      field("item", $.identifier),
      "=", field("from", $._expression),
      "to", field("to", $._expression),
      optional(seq("by", field("step", $._expression)))
    ),

    while_statement: ($) => seq(
      "while",
      field("condition", $._expression)
    ),

    switch_statement: () => "switch",

    function_definition: ($) => seq(
      field("name", $.identifier),
      "(",
      optional($.argument_list),
      ")",
      "=>",
      field("body", $._expression)
    ),

    method_definition: ($) => seq(
      "method",
      field("name", $.identifier),
      "(",
      optional($.argument_list),
      ")",
      "=>",
      field("body", $._expression)
    ),

    type_definition: ($) => seq(
      "type",
      field("name", $.identifier)
    ),

    typed_declaration: ($) => seq(
      choice("var", "varip"),
      field("name", $.identifier),
      optional(seq("=", field("value", $._expression)))
    ),

    assignment: ($) => prec.right(PREC.assignment, seq(
      field("left", choice($.identifier, $.member_expression)),
      field("operator", choice("=", ":=", "+=", "-=", "*=", "/=", "%=")),
      field("right", $._expression)
    )),

    expression_statement: ($) => $._expression,

    parameter_list: ($) => seq(
      $.parameter,
      repeat(seq(",", $.parameter)),
      optional(",")
    ),

    parameter: ($) => seq(
      optional(seq(field("type", $.identifier_path), " ")),
      field("name", $.identifier),
      optional(seq("=", field("default", $._expression)))
    ),

    _expression: ($) => choice(
      $.identifier,
      $.identifier_path,
      $.number,
      $.string,
      $.quoted_string,
      $.boolean,
      $.na,
      $.function_call,
      $.member_expression,
      $.unary_expression,
      $.binary_expression,
      $.ternary_expression,
      $.parenthesized_expression,
      $.array_expression
    ),

    function_call: ($) => prec(PREC.call, seq(
      field("function", choice($.identifier, $.member_expression)),
      "(",
      optional($.argument_list),
      ")"
    )),

    argument_list: ($) => seq(
      $.argument,
      repeat(seq(",", $.argument)),
      optional(",")
    ),

    argument: ($) => choice(
      $.named_argument,
      $._expression
    ),

    named_argument: ($) => seq(
      field("name", $.identifier),
      "=",
      field("value", $._expression)
    ),

    member_expression: ($) => prec.left(PREC.member, seq(
      field("object", choice($.identifier, $.member_expression)),
      ".",
      field("property", $.identifier)
    )),

    unary_expression: ($) => prec(PREC.unary, seq(
      field("operator", choice("+", "-", "not")),
      field("argument", $._expression)
    )),

    binary_expression: ($) => choice(
      ...[
        ["or", PREC.or],
        ["and", PREC.and],
        ["==", PREC.equality],
        ["!=", PREC.equality],
        ["<", PREC.comparison],
        ["<=", PREC.comparison],
        [">", PREC.comparison],
        [">=", PREC.comparison],
        ["+", PREC.additive],
        ["-", PREC.additive],
        ["*", PREC.multiplicative],
        ["/", PREC.multiplicative],
        ["%", PREC.multiplicative],
      ].map(([operator, precedence]) => prec.left(precedence, seq(
        field("left", $._expression),
        field("operator", operator),
        field("right", $._expression)
      )))
    ),

    ternary_expression: ($) => prec.right(PREC.ternary, seq(
      field("condition", $._expression),
      "?",
      field("consequence", $._expression),
      ":",
      field("alternative", $._expression)
    )),

    parenthesized_expression: ($) => seq("(", $._expression, ")"),

    array_expression: ($) => seq(
      "[",
      optional(seq($._expression, repeat(seq(",", $._expression)), optional(","))),
      "]"
    ),

    identifier_path: ($) => seq($.identifier, repeat1(seq(".", $.identifier))),

    identifier: () => /[A-Za-z_][A-Za-z0-9_]*/,

    boolean: () => choice("true", "false"),

    na: () => "na",

    number: () => token(choice(
      /\d+\.\d+/,
      /\d+/,
      /\.\d+/
    )),

    string: () => token(seq('"', repeat(choice(/[^"\\]+/, /\\./)), '"')),

    quoted_string: () => token(seq("'", repeat(choice(/[^'\\]+/, /\\./)), "'")),

    comment: () => token(seq("//", /.*/)),
  },
});
