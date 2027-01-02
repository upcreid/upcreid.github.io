/* ==========================================================================
   Offline Syntax Highlighter for C# / .NET, XML (.csproj/.sln), JSON & Shell
   100% file:// compatible, zero external dependencies.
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
    "while", "with", "yield", "from", "select", "orderby", "descending",
    "ascending", "group", "by", "into", "join", "on", "equals", "let"
  ]);

  var CS_BUILTINS = new Set([
    "bool", "byte", "sbyte", "char", "decimal", "double", "float", "int",
    "uint", "long", "ulong", "short", "ushort", "string", "object", "void",
    "nint", "nuint", "dynamic",
    "Task", "ValueTask", "Guid", "DateTime", "DateTimeOffset", "DateOnly",
    "TimeOnly", "TimeSpan", "CancellationToken", "Exception", "Span",
    "ReadOnlySpan", "Memory", "ReadOnlyMemory", "IAsyncEnumerable",
    "IEnumerable", "IQueryable", "IReadOnlyList", "IReadOnlyCollection",
    "IReadOnlyDictionary", "List", "Dictionary", "HashSet", "ImmutableArray",
    "Func", "Action", "Predicate", "Expression", "Result", "Error",
    "IServiceCollection", "WebApplication", "DbContext", "DbSet",
    "ILogger", "IOptions", "IOptionsSnapshot", "IOptionsMonitor",
    "HttpClient", "Channel", "ArrayPool", "StringBuilder"
  ]);

  function detectLanguage(code, explicitLang) {
    if (explicitLang) return explicitLang.toLowerCase();
    var trimmed = code.trim();
    if (!trimmed) return "csharp";
    if (/^<\s*(Project|PropertyGroup|ItemGroup|PackageReference|ProjectReference|!--|\?xml)/i.test(trimmed)) {
      return "xml";
    }
    if (/^\{\s*"[^"]+"\s*:/.test(trimmed)) {
      return "json";
    }
    if (/^(dotnet |git |cd |mkdir |ls |curl |# |\$ )/m.test(trimmed) && !/\b(class|record|interface|public|private|internal|var|async|await)\b/.test(trimmed)) {
      return "shell";
    }
    if (/^[├└│─\s]+\S/m.test(trimmed) && !/\b(class|record|interface|public|var|return)\b/.test(trimmed)) {
      return "tree";
    }
    return "csharp";
  }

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

      // Preprocessor directives at start of line
      if (ch === "#" && (i === 0 || code[i - 1] === "\n" || /^[ \t]*$/.test(code.slice(code.lastIndexOf("\n", i - 1) + 1, i)))) {
        var endPrep = code.indexOf("\n", i);
        if (endPrep === -1) endPrep = len;
        out += '<span class="hl-prep">' + escapeHtml(code.slice(i, endPrep)) + "</span>";
        i = endPrep;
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

      // Verbatim / Interpolated strings ($@"...", @$"...", @"...", $"...", "...")
      if (
        ch === '"' ||
        ((ch === "$" || ch === "@") && next === '"') ||
        (((ch === "$" && next === "@") || (ch === "@" && next === "$")) && next2 === '"')
      ) {
        var start = i;
        var isVerbatim = false;
        if (ch === "@" || next === "@") isVerbatim = true;
        if (ch === "$" || ch === "@") i++;
        if (code[i] === "$" || code[i] === "@") i++;
        i++; // skip opening quote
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

      // Numbers (hex, binary, decimals, suffixes)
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
          if ((code[i] === "e" || code[i] === "E") && /[0-9+-]/.test(code[i + 1] || "")) {
            i++;
            if (code[i] === "+" || code[i] === "-") i++;
            while (i < len && /[0-9_]/.test(code[i])) i++;
          }
        }
        while (i < len && /[fFdDmMuUlL]/.test(code[i])) i++;
        out += '<span class="hl-number">' + escapeHtml(code.slice(nStart, i)) + "</span>";
        continue;
      }

      // Attributes [HttpGet(...)] at start of line or after whitespace
      if (ch === "[") {
        var linePrefix = code.slice(code.lastIndexOf("\n", i - 1) + 1, i);
        if (/^\s*$/.test(linePrefix)) {
          var attrMatch = code.slice(i).match(/^\[([A-Za-z_][A-Za-z0-9_.:]*)/);
          if (attrMatch) {
            out += '<span class="hl-punct">[</span><span class="hl-attr">' + escapeHtml(attrMatch[1]) + "</span>";
            i += 1 + attrMatch[1].length;
            continue;
          }
        }
      }

      // Identifiers, keywords, types, methods
      if (/[A-Za-z_@]/.test(ch)) {
        var idStart = i;
        if (ch === "@") i++;
        while (i < len && /[A-Za-z0-9_]/.test(code[i])) i++;
        var word = code.slice(idStart, i);

        // Look ahead for '(' or '<' (skip spaces)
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
        } else if (/^_[a-z][A-Za-z0-9_]*$/.test(word)) {
          out += '<span class="hl-field">' + escapeHtml(word) + "</span>";
        } else {
          out += escapeHtml(word);
        }
        continue;
      }

      // Operators => ?? ?. :: ->
      if ((ch === "=" && next === ">") || (ch === "?" && (next === "?" || next === ".")) || (ch === "-" && next === ">") || (ch === ":" && next === ":")) {
        out += '<span class="hl-op">' + escapeHtml(ch + next) + "</span>";
        i += 2;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }

    return out;
  }

  function highlightXml(code) {
    return escapeHtml(code)
      .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="hl-comment">$1</span>')
      .replace(/(&lt;\/?)([\w.:-]+)([\s\S]*?)(\/?&gt;)/g, function (_, open, tag, attrs, close) {
        var styledAttrs = attrs.replace(/([\w.:-]+)(=)(&quot;[^&]*&quot;)/g,
          '<span class="hl-attr">$1</span><span class="hl-op">$2</span><span class="hl-string">$3</span>');
        return '<span class="hl-punct">' + open + '</span><span class="hl-kw">' + tag + "</span>" + styledAttrs + '<span class="hl-punct">' + close + "</span>";
      });
  }

  function highlightJson(code) {
    return escapeHtml(code)
      .replace(/(&quot;(?:\\.|[^&])*?&quot;)(\s*:)/g, '<span class="hl-attr">$1</span>$2')
      .replace(/(:\s*)(&quot;(?:\\.|[^&])*?&quot;)/g, '$1<span class="hl-string">$2</span>')
      .replace(/\b(true|false|null)\b/g, '<span class="hl-kw">$1</span>')
      .replace(/\b(-?\d+(?:\.\d+)?)\b/g, '<span class="hl-number">$1</span>');
  }

  function highlightShell(code) {
    return code.split("\n").map(function (line) {
      if (/^\s*#/.test(line)) return '<span class="hl-comment">' + escapeHtml(line) + "</span>";
      return escapeHtml(line)
        .replace(/^(\s*(?:dotnet|git|cd|mkdir|curl)\b)/, '<span class="hl-kw">$1</span>')
        .replace(/(\s--?[a-zA-Z0-9-]+)/g, '<span class="hl-attr">$1</span>');
    }).join("\n");
  }

  function highlightTree(code) {
    return code.split("\n").map(function (line) {
      var m = line.match(/^([├└│─\s]*)(.*)$/);
      if (!m) return escapeHtml(line);
      var prefix = '<span class="hl-comment">' + escapeHtml(m[1]) + "</span>";
      var rest = m[2];
      var commentIdx = rest.indexOf("//");
      var body = commentIdx >= 0 ? rest.slice(0, commentIdx) : rest;
      var cmt = commentIdx >= 0 ? '<span class="hl-comment">' + escapeHtml(rest.slice(commentIdx)) + "</span>" : "";
      var cls = /\.csproj|\.sln/.test(body) ? "hl-attr" : /\.cs\b/.test(body) ? "hl-type" : /\/$/.test(body.trim()) ? "hl-kw" : "hl-plain";
      return prefix + '<span class="' + cls + '">' + escapeHtml(body) + "</span>" + cmt;
    }).join("\n");
  }

  function highlight(code, lang) {
    var detected = detectLanguage(code, lang);
    if (detected === "xml" || detected === "csproj") return { html: highlightXml(code), lang: "XML" };
    if (detected === "json") return { html: highlightJson(code), lang: "JSON" };
    if (detected === "shell" || detected === "bash") return { html: highlightShell(code), lang: "CLI" };
    if (detected === "tree") return { html: highlightTree(code), lang: "ARBO" };
    return { html: highlightCSharp(code), lang: "C#" };
  }

  function enhanceCodeBlocks(root) {
    var container = root || document.getElementById("main-content");
    if (!container) return;

    container.querySelectorAll("pre > code").forEach(function (codeEl) {
      if (codeEl.dataset.hlDone === "1") return;
      var pre = codeEl.parentElement;
      if (pre.closest(".drill-code")) return; // handled by reading-drills.js

      var raw = codeEl.textContent || "";
      var explicit = (codeEl.className.match(/language-([a-z0-9]+)/i) || [])[1] || codeEl.getAttribute("data-lang");
      var res = highlight(raw, explicit);
      codeEl.innerHTML = res.html;
      codeEl.dataset.hlDone = "1";
      pre.classList.add("code-highlighted");

      if (!pre.querySelector(".code-toolbar")) {
        var toolbar = document.createElement("div");
        toolbar.className = "code-toolbar";
        toolbar.innerHTML =
          '<span class="code-lang-badge">' + res.lang + "</span>" +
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

    // Also highlight code-chip text in quiz code-blocks
    container.querySelectorAll(".code-chip__text").forEach(function (el) {
      if (el.dataset.hlDone === "1") return;
      el.innerHTML = highlightCSharp(el.textContent || "");
      el.dataset.hlDone = "1";
    });
  }

  window.CSharpHighlighter = {
    highlight: highlight,
    highlightCSharp: highlightCSharp,
    enhanceCodeBlocks: enhanceCodeBlocks,
    escapeHtml: escapeHtml
  };
})();
