/* ==========================================================================
   Offline Syntax Highlighter for C# / Algorithms (100% file:// compatible)
   Highlights both <pre><code> blocks and draggable .code-block-chip blocks.
   ========================================================================== */
(function () {
  "use strict";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var CS_KEYWORDS = new Set([
    "abstract", "as", "async", "await", "base", "break", "case", "catch",
    "checked", "class", "const", "continue", "default", "delegate", "do",
    "else", "enum", "event", "explicit", "extern", "false", "file", "finally",
    "fixed", "for", "foreach", "get", "global", "goto", "if", "implicit",
    "in", "init", "interface", "internal", "is", "lock", "nameof", "namespace",
    "new", "not", "null", "operator", "or", "and", "out", "override", "params",
    "partial", "private", "protected", "public", "readonly", "record", "ref",
    "required", "return", "scoped", "sealed", "set", "sizeof", "stackalloc",
    "static", "struct", "switch", "this", "throw", "true", "try", "typeof",
    "unchecked", "unsafe", "using", "value", "var", "virtual", "when", "where",
    "while", "with", "yield"
  ]);

  var CS_BUILTINS = new Set([
    "bool", "byte", "sbyte", "char", "decimal", "double", "float", "int",
    "uint", "long", "ulong", "short", "ushort", "string", "object", "void",
    "nint", "nuint", "dynamic",
    "Console", "Math", "Array", "String", "Int32", "Char", "Convert",
    "List", "Dictionary", "HashSet", "Queue", "Stack", "LinkedList",
    "PriorityQueue", "SortedSet", "SortedDictionary", "StringBuilder",
    "IEnumerable", "IList", "IReadOnlyList", "IComparable", "Tuple",
    "Span", "ReadOnlySpan", "Random", "Exception", "ArgumentException",
    "ArgumentOutOfRangeException", "InvalidOperationException", "Task"
  ]);

  function highlightCSharp(code) {
    var out = "";
    var i = 0;
    var len = code.length;

    while (i < len) {
      var ch = code[i];
      var next = i + 1 < len ? code[i + 1] : "";
      var next2 = i + 2 < len ? code[i + 2] : "";

      // Single-line & XML doc comments
      if (ch === "/" && next === "/") {
        var end = code.indexOf("\n", i);
        if (end === -1) end = len;
        var cls = next2 === "/" ? "hl-doc" : "hl-comment";
        out += '<span class="' + cls + '">' + escapeHtml(code.slice(i, end)) + "</span>";
        i = end;
        continue;
      }

      // Multi-line comments
      if (ch === "/" && next === "*") {
        var endBlock = code.indexOf("*/", i + 2);
        endBlock = endBlock === -1 ? len : endBlock + 2;
        out += '<span class="hl-comment">' + escapeHtml(code.slice(i, endBlock)) + "</span>";
        i = endBlock;
        continue;
      }

      // Raw string literals """..."""
      if (ch === '"' && next === '"' && next2 === '"') {
        var endRaw = code.indexOf('"""', i + 3);
        endRaw = endRaw === -1 ? len : endRaw + 3;
        out += '<span class="hl-string">' + escapeHtml(code.slice(i, endRaw)) + "</span>";
        i = endRaw;
        continue;
      }

      // Strings ("...", $"...", @"...", $@"...")
      if (
        ch === '"' ||
        ((ch === "$" || ch === "@") && next === '"') ||
        (((ch === "$" && next === "@") || (ch === "@" && next === "$")) && next2 === '"')
      ) {
        var start = i;
        var isVerbatim = ch === "@" || next === "@";
        if (ch === "$" || ch === "@") i++;
        if (code[i] === "$" || code[i] === "@") i++;
        i++;
        while (i < len) {
          if (isVerbatim) {
            if (code[i] === '"') {
              if (code[i + 1] === '"') { i += 2; continue; }
              i++;
              break;
            }
          } else {
            if (code[i] === "\\") { i += 2; continue; }
            if (code[i] === '"' || code[i] === "\n") {
              if (code[i] === '"') i++;
              break;
            }
          }
          i++;
        }
        out += '<span class="hl-string">' + escapeHtml(code.slice(start, i)) + "</span>";
        continue;
      }

      // Char literals
      if (ch === "'") {
        var cStart = i;
        i++;
        while (i < len) {
          if (code[i] === "\\") { i += 2; continue; }
          if (code[i] === "'" || code[i] === "\n") {
            if (code[i] === "'") i++;
            break;
          }
          i++;
        }
        out += '<span class="hl-string">' + escapeHtml(code.slice(cStart, i)) + "</span>";
        continue;
      }

      // Numbers
      if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(code[i - 1]))) {
        var nStart = i;
        if (ch === "0" && (next === "x" || next === "X" || next === "b" || next === "B")) {
          i += 2;
          while (i < len && /[0-9a-fA-F_]/.test(code[i])) i++;
        } else {
          while (i < len && /[0-9_]/.test(code[i])) i++;
          if (code[i] === "." && /[0-9]/.test(code[i + 1] || "")) {
            i++;
            while (i < len && /[0-9_]/.test(code[i])) i++;
          }
        }
        while (i < len && /[fFdDmMuUlL]/.test(code[i])) i++;
        out += '<span class="hl-number">' + escapeHtml(code.slice(nStart, i)) + "</span>";
        continue;
      }

      // Identifiers, keywords, types, methods
      if (/[A-Za-z_@]/.test(ch)) {
        var idStart = i;
        if (ch === "@") i++;
        while (i < len && /[A-Za-z0-9_]/.test(code[i])) i++;
        var word = code.slice(idStart, i);

        var look = i;
        while (look < len && (code[look] === " " || code[look] === "\t")) look++;
        var nextChar = code[look] || "";

        if (CS_KEYWORDS.has(word)) {
          out += '<span class="hl-kw">' + escapeHtml(word) + "</span>";
        } else if (CS_BUILTINS.has(word)) {
          out += '<span class="hl-type">' + escapeHtml(word) + "</span>";
        } else if (nextChar === "(") {
          out += '<span class="hl-fn">' + escapeHtml(word) + "</span>";
        } else if (/^I[A-Z][A-Za-z0-9_]*$/.test(word)) {
          out += '<span class="hl-iface">' + escapeHtml(word) + "</span>";
        } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
          out += '<span class="hl-type">' + escapeHtml(word) + "</span>";
        } else {
          out += escapeHtml(word);
        }
        continue;
      }

      // Multi-char operators (=>, ??, ?., <=, >=, ==, !=, &&, ||, ++, --)
      var two = ch + next;
      if (
        two === "=>" || two === "??" || two === "?." ||
        two === "<=" || two === ">=" || two === "==" || two === "!=" ||
        two === "&&" || two === "||" || two === "++" || two === "--"
      ) {
        out += '<span class="hl-op">' + escapeHtml(two) + "</span>";
        i += 2;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }

    return out;
  }

  function looksLikeAsciiDiagram(text) {
    var hasBox = /[┌┐└┘├┤┬┴┼─│▼▲►◄→←]/.test(text);
    var hasCsKw = /\b(public|private|static|void|int|string|bool|var|for|foreach|while|if|return|class|new|Console)\b/.test(text);
    return hasBox && !hasCsKw;
  }

  function detectLanguage(codeEl, raw) {
    var cls = (codeEl.className || "").toLowerCase();
    var m = cls.match(/language-([a-z0-9+#-]+)/);
    if (m) {
      var map = {
        cs: "C#", csharp: "C#", "c#": "C#",
        xml: "XML", csproj: "XML / .csproj",
        json: "JSON",
        sql: "SQL",
        bash: "CLI / Shell", sh: "CLI / Shell", shell: "CLI / Shell",
        dockerfile: "Dockerfile", docker: "Dockerfile",
        proto: "Protobuf", protobuf: "Protobuf",
        yaml: "YAML", yml: "YAML",
        http: "HTTP",
        ini: "Config", editorconfig: ".editorconfig"
      };
      return map[m[1]] || m[1].toUpperCase();
    }
    var trimmed = raw.trim();
    if (/^<\??[a-zA-Z]/.test(trimmed)) return "XML / .csproj";
    if (/^\{\s*"/.test(trimmed) || /^\[\s*\{/.test(trimmed)) return "JSON";
    if (/^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|WITH)\b/i.test(trimmed)) return "SQL";
    if (/^(FROM|RUN|COPY|WORKDIR|ENTRYPOINT|EXPOSE)\s/m.test(trimmed)) return "Dockerfile";
    if (/^syntax\s*=\s*"proto3"/.test(trimmed)) return "Protobuf";
    if (/^(dotnet|docker|kubectl|curl|git)\s/.test(trimmed) || /^#\s/.test(trimmed)) return "CLI / Shell";
    if (/^(GET|POST|PUT|PATCH|DELETE|HTTP\/)\s/.test(trimmed)) return "HTTP";
    if (/^root\s*=\s*true/m.test(trimmed)) return ".editorconfig";
    return "C#";
  }

  function enhanceCodeBlocks(root) {
    var container = root || document.getElementById("main-content");
    if (!container) return;

    // 1. Highlight <pre><code> blocks in lessons
    container.querySelectorAll("pre > code").forEach(function (codeEl) {
      if (codeEl.dataset.hlDone === "1") return;
      var raw = codeEl.textContent || "";
      if (!raw.trim() || looksLikeAsciiDiagram(raw)) {
        codeEl.dataset.hlDone = "1";
        return;
      }

      var pre = codeEl.parentElement;
      var lang = detectLanguage(codeEl, raw);
      if (lang === "C#") {
        codeEl.innerHTML = highlightCSharp(raw);
      }
      codeEl.dataset.hlDone = "1";
      pre.classList.add("code-highlighted");

      if (!pre.querySelector(".code-toolbar")) {
        var toolbar = document.createElement("div");
        toolbar.className = "code-toolbar";
        toolbar.innerHTML =
          '<span class="code-lang-badge">' + escapeHtml(lang) + '</span>' +
          '<button type="button" class="code-copy-btn" title="Copier le code">Copier</button>';
        pre.insertBefore(toolbar, codeEl);

        var copyBtn = toolbar.querySelector(".code-copy-btn");
        copyBtn.addEventListener("click", function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(raw).then(function () {
              copyBtn.textContent = "Copié ✓";
              setTimeout(function () { copyBtn.textContent = "Copier"; }, 1400);
            }).catch(function () {});
          }
        });
      }
    });

    // 2. Highlight draggable / clickable .code-block-chip code blocks
    container.querySelectorAll(".code-block-chip > code").forEach(function (codeEl) {
      if (codeEl.dataset.hlDone === "1") return;
      var raw = codeEl.textContent || "";
      var trimmed = raw.trim();
      if (!/^</.test(trimmed)) {
        codeEl.innerHTML = highlightCSharp(raw);
      }
      codeEl.dataset.hlDone = "1";
    });
  }

  window.CSharpHighlighter = {
    highlightCSharp: highlightCSharp,
    enhanceCodeBlocks: enhanceCodeBlocks
  };
})();
