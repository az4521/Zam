import { describe, expect, it } from "vitest";
import {
    THEME_CSS_MAX,
    sanitizeThemeCss,
    themeCssWasChanged,
} from "./themeCss";

const s = (css: unknown): string => sanitizeThemeCss(css);

describe("sanitizeThemeCss: basic input", () => {
    it("returns empty string for non-strings", () => {
        expect(s(undefined)).toBe("");
        expect(s(null)).toBe("");
        expect(s(42)).toBe("");
        expect(s({ css: "a{color:red}" })).toBe("");
    });

    it("returns empty string for empty or whitespace-only input", () => {
        expect(s("")).toBe("");
        expect(s("   \n\t ")).toBe("");
    });

    it("keeps plain variable overrides with !important", () => {
        expect(s(":root{--zam-accent:#f00 !important}")).toBe(
            ":root{--zam-accent:#f00 !important}",
        );
    });

    it("keeps ordinary selectors and declarations", () => {
        expect(s(".msg > .body{color:red;font-weight:700}")).toBe(
            ".msg > .body{color:red;font-weight:700}",
        );
    });

    it("keeps original whitespace inside kept rules", () => {
        expect(s("a {\n\tcolor: red;\n}")).toBe("a {\n\tcolor: red;\n}");
    });

    it("drops control characters but keeps the rest", () => {
        expect(s("a{color:\u0000red}")).toBe("a{color:red}");
        expect(s("a{\u0007color:red}")).toBe("a{color:red}");
    });

    it("keeps multiple top-level rules in order", () => {
        expect(s("a{color:red} b{color:blue}")).toBe(
            "a{color:red} b{color:blue}",
        );
    });
});

describe("sanitizeThemeCss: length limit", () => {
    it("returns empty string when input is longer than THEME_CSS_MAX", () => {
        const padded = ":root{--a:red}" + " ".repeat(THEME_CSS_MAX);
        expect(padded.length).toBeGreaterThan(THEME_CSS_MAX);
        expect(s(padded)).toBe("");
    });

    it("accepts input of exactly THEME_CSS_MAX characters", () => {
        const head = "@layer ";
        const tail = ";";
        const css =
            head + "x".repeat(THEME_CSS_MAX - head.length - tail.length) + tail;
        expect(css.length).toBe(THEME_CSS_MAX);
        expect(s(css)).toBe(css);
    });
});

describe("sanitizeThemeCss: comments", () => {
    it("keeps comments (they are inert)", () => {
        expect(s("/* hi */a{color:red /* x */}")).toBe(
            "/* hi */a{color:red /* x */}",
        );
    });

    it("does not let a comment hide a forbidden function", () => {
        expect(s("a{background:url/**/(x)}")).toBe("");
        expect(s("a{background:ur/**/l(x); color:red}")).toBe("a{ color:red}");
    });

    it("keeps comment-like text inside strings", () => {
        expect(s('a{content:"/* not a comment */"}')).toBe(
            'a{content:"/* not a comment */"}',
        );
    });
});

describe("sanitizeThemeCss: forbidden functions", () => {
    it("drops url() in a declaration and keeps sibling declarations", () => {
        expect(
            s("body{background:url(https://x.example/a.png);color:red}"),
        ).toBe("body{color:red}");
    });

    it("drops url() case-insensitively", () => {
        expect(s("a{background:URL(x)}")).toBe("");
        expect(s("a{background:Url(x)}")).toBe("");
    });

    it("drops image-set() with a string argument", () => {
        expect(s('a{background-image: image-set("x.png" 1x)}')).toBe("");
    });

    it("drops vendor-prefixed forbidden functions", () => {
        expect(
            s('a{background:-webkit-image-set("x.png" 1x); color:red}'),
        ).toBe("a{ color:red}");
        expect(s("a{background:-webkit-cross-fade(url(a),url(b),50%)}")).toBe(
            "",
        );
        expect(s("a{background:-moz-element(#x)}")).toBe("");
    });

    it("drops image(), cross-fade(), element(), expression(), paint() and src()", () => {
        for (const fn of [
            "image(a.png)",
            "cross-fade(a,b,50%)",
            "element(#x)",
            "expression(alert(1))",
            "paint(x)",
            "src(a)",
        ]) {
            expect(s(`a{background:${fn}}`)).toBe("");
        }
    });

    it("drops a declaration whose function is written with spaces before the paren", () => {
        expect(s("a{background:url (x)}")).toBe("");
    });

    it("drops custom properties that carry a url", () => {
        expect(s("--a: url(x)")).toBe("");
        expect(s(":root{--a: url(x); --b: red}")).toBe(":root{ --b: red}");
    });

    it("keeps forbidden-looking text inside strings", () => {
        expect(s('a{content:"url(x)"}')).toBe('a{content:"url(x)"}');
        expect(s("a{content:'image-set(1)'}")).toBe(
            "a{content:'image-set(1)'}",
        );
    });

    it("keeps a string containing an escaped quote followed by url(", () => {
        expect(s('a{content:"a\\"url(x)"}')).toBe('a{content:"a\\"url(x)"}');
    });

    it("drops a whole rule when a forbidden function is in the selector", () => {
        expect(s("a[href^=url(]{color:red}")).toBe("");
        expect(s("b{color:blue} a[href^=url(x)]{color:red}")).toBe(
            "b{color:blue}",
        );
        // With no closing parenthesis anywhere, the whole input is rejected.
        expect(s("b{color:blue} a[href^=url(]{color:red}")).toBe("");
    });
});

describe("sanitizeThemeCss: forbidden properties", () => {
    it("drops behavior and -moz-binding declarations", () => {
        expect(s("a{behavior:x.htc; color:red}")).toBe("a{ color:red}");
        expect(s("a{-moz-binding:x; color:red}")).toBe("a{ color:red}");
    });

    it("drops vendor-prefixed and case-variant forbidden properties", () => {
        expect(s("a{-ms-BEHAVIOR:x; color:red}")).toBe("a{ color:red}");
    });
});

describe("sanitizeThemeCss: escapes", () => {
    it("drops a declaration containing a backslash escape outside strings", () => {
        expect(s("a{background:u\\72l(x); color:red}")).toBe("a{ color:red}");
    });

    it("drops a rule whose selector contains a backslash escape", () => {
        expect(s("a\\:hover{color:red}")).toBe("");
    });

    it("keeps backslash escapes inside strings", () => {
        expect(s('a{content:"\\201C"}')).toBe('a{content:"\\201C"}');
    });
});

describe("sanitizeThemeCss: at-rules", () => {
    it("drops @import in statement form", () => {
        expect(s('@import "x.css";')).toBe("");
        expect(s('a{color:red} @import "x.css";')).toBe("a{color:red}");
    });

    it("drops @import with url()", () => {
        expect(s("@import url(x);")).toBe("");
        expect(
            s("@import url(https://x.example/a.css) screen; :root{--a:red}"),
        ).toBe(":root{--a:red}");
    });

    it("keeps @font-face but drops a non-data src", () => {
        expect(s("@font-face{font-family:x;src:url(x)}")).toBe(
            "@font-face{font-family:x;}",
        );
        expect(
            s(
                "@font-face{font-family:x;src:url(https://e/f.woff2)} a{color:red}",
            ),
        ).toBe("@font-face{font-family:x;} a{color:red}");
        expect(s("@font-face{src:url(x)} a{color:red}")).toBe("a{color:red}");
    });

    it("keeps @font-face with a data: src and local()", () => {
        const css =
            '@font-face{font-family:x;src:url(data:font/woff2;base64,AAAA) format("woff2"),local(Foo)}';
        expect(s(css)).toBe(css);
    });

    it("drops @namespace, @charset, @document, @-moz-document and unknown at-rules", () => {
        expect(s("@namespace svg url(http://www.w3.org/2000/svg);")).toBe("");
        expect(s('@charset "utf-8";')).toBe("");
        expect(s("@document url-prefix(){a{color:red}}")).toBe("");
        expect(s("@-moz-document url-prefix(){a{color:red}}")).toBe("");
        expect(s("@wibble{a{color:red}}")).toBe("");
    });

    it("drops @font-feature-values (not on the allow list)", () => {
        expect(s("@font-feature-values Font{@styleset{x:1}}")).toBe("");
    });

    it("keeps nested @media and drops a bad declaration inside it", () => {
        expect(
            s(
                "@media (prefers-color-scheme: dark){ a{color:red; background:url(x)} }",
            ),
        ).toBe("@media (prefers-color-scheme: dark){ a{color:red;} }");
    });

    it("drops @supports whose prelude contains a forbidden function", () => {
        expect(s("@supports (background: url(x)){a{color:red}}")).toBe("");
    });

    it("keeps @supports, @container and @layer blocks", () => {
        expect(s("@supports (display:grid){a{color:red}}")).toBe(
            "@supports (display:grid){a{color:red}}",
        );
        expect(s("@container (min-width: 10px){a{color:red}}")).toBe(
            "@container (min-width: 10px){a{color:red}}",
        );
        expect(s("@layer base{a{color:red}}")).toBe(
            "@layer base{a{color:red}}",
        );
    });

    it("keeps the @layer statement form", () => {
        expect(s("@layer a, b;")).toBe("@layer a, b;");
    });

    it("keeps @keyframes and -webkit-keyframes", () => {
        expect(s("@keyframes x{from{opacity:0}to{opacity:1}}")).toBe(
            "@keyframes x{from{opacity:0}to{opacity:1}}",
        );
        expect(s("@-webkit-keyframes x{from{opacity:0}}")).toBe(
            "@-webkit-keyframes x{from{opacity:0}}",
        );
    });

    it("keeps @property, @page, @counter-style, @scope and @starting-style blocks", () => {
        expect(s("@property --x{syntax:'<length>';inherits:false}")).toBe(
            "@property --x{syntax:'<length>';inherits:false}",
        );
        expect(s("@page{margin:1cm}")).toBe("@page{margin:1cm}");
        expect(s("@counter-style x{system:cyclic}")).toBe(
            "@counter-style x{system:cyclic}",
        );
        expect(s("@scope (.a){a{color:red}}")).toBe(
            "@scope (.a){a{color:red}}",
        );
        expect(s("@starting-style{a{opacity:0}}")).toBe(
            "@starting-style{a{opacity:0}}",
        );
    });

    it("keeps nested rules (CSS nesting) and drops empty blocks", () => {
        expect(s("a{color:red; &:hover{color:blue}}")).toBe(
            "a{color:red; &:hover{color:blue}}",
        );
        expect(s("a{}")).toBe("");
    });
});

describe("sanitizeThemeCss: data: URLs", () => {
    it("keeps an unquoted data: URL, including the ; inside it", () => {
        const css = "a{background:url(data:image/png;base64,AAAA)}";
        expect(s(css)).toBe(css);
    });

    it("keeps a quoted data: URL whose body contains quotes and http text", () => {
        const css =
            "a{background:url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>\")}";
        expect(s(css)).toBe(css);
    });

    it("keeps the data: scheme case-insensitively", () => {
        const css = "a{background:url(DATA:image/png;base64,AA)}";
        expect(s(css)).toBe(css);
    });

    it("keeps a quoted data: URL with whitespace around the argument", () => {
        const css = 'a{background:url(  "data:x" )}';
        expect(s(css)).toBe(css);
    });

    it("drops a rule when any url() in the value is not data:", () => {
        expect(s("a{background:url(data:x) , url(https://e)}")).toBe("");
    });

    it("drops a url() whose scheme is escaped", () => {
        expect(s('a{background:url("\\64 ata:x")}')).toBe("");
    });

    it("drops a url() whose host only mentions data:", () => {
        expect(s("a{background:url(https://data:x)}")).toBe("");
    });

    it("drops an unquoted url() containing a quote", () => {
        expect(s('a{background:url(data:a"b)}')).toBe("");
    });

    it("drops url() with whitespace before the parenthesis", () => {
        expect(s("a{background:url (data:x)}")).toBe("");
    });

    it("drops an empty url()", () => {
        expect(s("a{background:url()}")).toBe("");
    });

    it("treats a ; { } inside an unquoted data: url as part of one token", () => {
        const css = "a{background:url(data:a;}b{c)} b{color:red}";
        expect(s(css)).toBe(css);
    });

    it("rejects the whole input when a url( has no closing parenthesis", () => {
        expect(s("a{background:url(data:x")).toBe("");
        expect(s('a{background:url("data:x"')).toBe("");
    });

    it("keeps image-set() forbidden even with data: arguments", () => {
        expect(
            s('a{background:image-set("data:image/png;base64,AA" 1x)}'),
        ).toBe("");
    });
});

describe("sanitizeThemeCss: malformed input", () => {
    it("returns empty string for an unclosed block", () => {
        expect(s("a{color:red")).toBe("");
    });

    it("returns empty string for a stray closing brace", () => {
        expect(s("a{color:red}}")).toBe("");
        expect(s("}")).toBe("");
    });

    it("returns empty string for an unterminated string", () => {
        expect(s('a{content:"red}')).toBe("");
        expect(s("a{content:'red}")).toBe("");
    });

    it("returns empty string for an unterminated comment", () => {
        expect(s("a{color:red} /* oops")).toBe("");
    });

    it("returns empty string for a string broken by a newline", () => {
        expect(s('a{content:"red\n"}')).toBe("");
    });
});

describe("sanitizeThemeCss: formatted CSS", () => {
    const formatted = [
        "/* Theme: midnight */",
        ":root {",
        "  --zam-accent: #f00 !important; /* accent */",
        "  --zam-bg: #111;",
        "}",
        "",
        "/* messages */",
        ".msg {",
        "  color: var(--zam-accent);",
        "}",
    ].join("\n");

    it("round-trips clean multi-line CSS with comments unchanged", () => {
        expect(s(formatted)).toBe(formatted);
        expect(themeCssWasChanged(formatted)).toBe(false);
    });

    it("removes only the one bad declaration line", () => {
        const input = [
            ".msg {",
            "  color: red;",
            "  background: url(https://x.example/a.png);",
            "  font-weight: 700;",
            "}",
        ].join("\n");
        const expected = [
            ".msg {",
            "  color: red;",
            "  font-weight: 700;",
            "}",
        ].join("\n");
        expect(s(input)).toBe(expected);
        expect(themeCssWasChanged(input)).toBe(true);
    });

    it("removes a bad last declaration without its semicolon and keeps the line break before the brace", () => {
        const input = [
            ".msg {",
            "  color: red;",
            "  background: url(x)",
            "}",
        ].join("\n");
        expect(s(input)).toBe([".msg {", "  color: red;", "}"].join("\n"));
    });

    it("removes a bad rule with its block and keeps the rest of the formatting", () => {
        const input = [
            "a {",
            "  color: red;",
            "}",
            "",
            "a[href^=url(x)] {",
            "  color: blue;",
            "}",
            "",
            "b {",
            "  margin: 0;",
            "}",
        ].join("\n");
        const expected = [
            "a {",
            "  color: red;",
            "}",
            "",
            "b {",
            "  margin: 0;",
            "}",
        ].join("\n");
        expect(s(input)).toBe(expected);
    });
});

describe("themeCssWasChanged", () => {
    it("is false for canonical CSS", () => {
        expect(themeCssWasChanged(":root{--zam-accent:#f00}")).toBe(false);
    });

    it("is true when a declaration was removed", () => {
        expect(themeCssWasChanged("a{color:red;background:url(x)}")).toBe(true);
    });

    it("is true when control characters were stripped", () => {
        expect(themeCssWasChanged("a{color:red}\u0000")).toBe(true);
    });

    it("is true when the whole input was rejected", () => {
        expect(themeCssWasChanged("a{color:red")).toBe(true);
    });

    it("is false for empty input", () => {
        expect(themeCssWasChanged("")).toBe(false);
    });
});

describe("sanitizeThemeCss: idempotency", () => {
    const fixtures = [
        ":root{--zam-accent:#f00 !important}",
        "@media (prefers-color-scheme: dark){ a{color:red; background:url(x)} }",
        "@import url(x); @import 'y'; a{color:red}",
        "@font-face{src:url(x)} b{color:blue}",
        "body{background:url(https://x.example/a.png);color:red}",
        'a{background-image: image-set("x.png" 1x)}',
        "a{background:u\\72l(x); color:red}",
        'a{content:"\\201C"}',
        "--a: url(x)",
        "a[href^=url(]{color:red} b{color:blue}",
        "a{behavior:x.htc; color:red}",
        "@layer a, b; @layer x{a{color:red}}",
        "@keyframes x{from{opacity:0}to{opacity:1}}",
        "@supports (display:grid){a{color:red;@media (min-width:1px){b{color:blue}}}}",
        '/* c */ a{content:"/* kept */"; color:red /* x */}',
        "a{color:red}\u0000 b{color:blue}",
        "a{color:red; &:hover{color:blue}} b{color:green}",
        "a{}",
        "@media print{}",
        "a{color:red",
        "@page{margin:1cm; @top-left{content:'x'}}",
        "a{x:1}b{y:2}c{z:3}",
        ".msg {\n  color: red;\n  background: url(x);\n  font-weight: 700;\n}\n",
        "a {\n  color: red;\n  background: url(x)\n}\n",
    ];

    it.each(fixtures)("sanitising twice equals sanitising once: %s", (css) => {
        const once = s(css);
        expect(s(once)).toBe(once);
    });

    it("stays idempotent for input right at the size limit", () => {
        const head = "@layer ";
        const tail = ";";
        const css =
            head + "x".repeat(THEME_CSS_MAX - head.length - tail.length) + tail;
        const once = s(css);
        expect(s(once)).toBe(once);
    });
});
