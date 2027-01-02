/* ==========================================================================
   Offline Syntax Highlighter for Rust, TOML (Cargo.toml), JSON, Shell & Tree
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

  var RS_KEYWORDS = new Set([
    "as", "async", "await", "break", "const", "continue", "crate", "dyn",
    "else", "enum", "extern", "false", "fn", "for", "if", "impl", "in",
    "let", "loop", "match", "mod", "move", "mut", "pub", "ref", "return",
    "self", "Self", "static", "struct", "super", "trait", "true", "type",
    "unsafe", "use", "where", "while", "union", "raw", "yield", "box"
  ]);

  var RS_PRIMITIVES = new Set([
    "bool", "char", "str",
    "i8", "i16", "i32", "i64", "i128", "isize",
    "u8", "u16", "u32", "u64", "u128", "usize",
    "f32", "f64",
    "String", "Vec", "Option", "Result", "Some", "None", "Ok", "Err",
    "Box", "Rc", "Arc", "RefCell", "Cell", "Mutex", "RwLock", "OnceLock",
    "Pin", "Cow", "HashMap", "HashSet", "BTreeMap", "BTreeSet", "VecDeque",
    "PhantomData", "MaybeUninit", "NonNull", "Duration", "Instant", "Path", "PathBuf",
    "Bytes", "BytesMut", "SmallVec"
  ]);

  var RS_TRAITS = new Set([
    "Send", "Sync", "Unpin", "Sized", "Copy", "Clone", "Debug", "Display",
    "Default", "Drop", "Deref", "DerefMut", "Iterator", "IntoIterator",
    "ExactSizeIterator", "From", "Into", "TryFrom", "TryInto", "AsRef", "AsMut",
    "Borrow", "ToOwned", "PartialEq", "Eq", "PartialOrd", "Ord", "Hash",
    "Fn", "FnMut", "FnOnce", "Future", "Stream", "Error", "Read", "Write",
    "Serialize", "Deserialize", "Service", "Layer", "IntoResponse"
  ]);

  function detectLanguage(code, explicitLang) {
    if (explicitLang) return explicitLang.toLowerCase();
    var trimmed = code.trim();
    if (!trimmed) return "rust";
    if (/^\[(package|workspace|dependencies|dev-dependencies|build-dependencies|lib|bin|features|profile\.\w+)\]/m.test(trimmed)) {
      return "toml";
    }
    if (/^\{\s*"[^"]+"\s*:/.test(trimmed)) {
      return "json";
    }
    if (/^(cargo |rustc |rustup |git |cd |mkdir |ls |curl |# |\$ )/m.test(trimmed) && !/\b(fn|let|struct|enum|impl|trait|use|pub|match)\b/.test(trimmed)) {
      return "shell";
    }
    if (/^[├└│─\s]+\S/m.test(trimmed) && !/\b(fn|let|struct|enum|impl|trait|pub|return)\b/.test(trimmed)) {
      return "tree";
    }
    return "rust";
  }

  function highlightRust(code) {
    var out = "";
    var i = 0;
    var len = code.length;

    while (i < len) {
      var ch = code[i];
      var next = i + 1 < len ? code[i + 1] : "";
      var next2 = i + 2 < len ? code[i + 2] : "";

      // Single-line & doc comments (//, ///, //!)
      if (ch === "/" && next === "/") {
        var end = code.indexOf("\n", i);
        if (end === -1) end = len;
        var cls = (next2 === "/" || next2 === "!") ? "hl-doc" : "hl-comment";
        out += '<span class="' + cls + '">' + escapeHtml(code.slice(i, end)) + "</span>";
        i = end;
        continue;
      }

      // Block comments /* ... */ (supports nesting)
      if (ch === "/" && next === "*") {
        var bStart = i;
        var isDocBlock = (next2 === "*" || next2 === "!") && code[i + 3] !== "/";
        var depth = 1;
        i += 2;
        while (i < len && depth > 0) {
          if (code[i] === "/" && code[i + 1] === "*") { depth++; i += 2; }
          else if (code[i] === "*" && code[i + 1] === "/") { depth--; i += 2; }
          else { i++; }
        }
        out += '<span class="' + (isDocBlock ? "hl-doc" : "hl-comment") + '">' + escapeHtml(code.slice(bStart, i)) + "</span>";
        continue;
      }

      // Attributes #[...] and #![...]
      if (ch === "#" && (next === "[" || (next === "!" && next2 === "["))) {
        var aStart = i;
        var bracketDepth = 0;
        var inStr = false;
        while (i < len) {
          if (code[i] === '"' && code[i - 1] !== "\\") inStr = !inStr;
          if (!inStr) {
            if (code[i] === "[") bracketDepth++;
            else if (code[i] === "]") {
              bracketDepth--;
              if (bracketDepth === 0) { i++; break; }
            }
          }
          i++;
        }
        out += '<span class="hl-attr">' + escapeHtml(code.slice(aStart, i)) + "</span>";
        continue;
      }

      // Raw string literals: r"...", r#"..."#, br#"..."#
      if (
        (ch === "r" && (next === '"' || next === "#")) ||
        (ch === "b" && next === "r" && (next2 === '"' || next2 === "#"))
      ) {
        var rStart = i;
        if (code[i] === "b") i++;
        i++; // skip 'r'
        var hashes = 0;
        while (i < len && code[i] === "#") { hashes++; i++; }
        if (code[i] === '"') {
          i++;
          var closer = '"' + "#".repeat(hashes);
          var rEnd = code.indexOf(closer, i);
          i = rEnd === -1 ? len : rEnd + closer.length;
          out += '<span class="hl-string">' + escapeHtml(code.slice(rStart, i)) + "</span>";
          continue;
        } else {
          i = rStart;
        }
      }

      // Standard & byte string literals ("...", b"...")
      if (ch === '"' || (ch === "b" && next === '"')) {
        var sStart = i;
        if (ch === "b") i++;
        i++; // skip opening quote
        while (i < len) {
          if (code[i] === "\\") { i += 2; continue; }
          if (code[i] === '"') { i++; break; }
          i++;
        }
        out += '<span class="hl-string">' + escapeHtml(code.slice(sStart, i)) + "</span>";
        continue;
      }

      // Byte char literal b'x'
      if (ch === "b" && next === "'") {
        var bcStart = i;
        i += 2;
        while (i < len) {
          if (code[i] === "\\") { i += 2; continue; }
          if (code[i] === "'" || code[i] === "\n") { if (code[i] === "'") i++; break; }
          i++;
        }
        out += '<span class="hl-string">' + escapeHtml(code.slice(bcStart, i)) + "</span>";
        continue;
      }

      // Char literals vs Lifetimes ('a, 'static, '_ vs 'x', '\n', '\u{1F980}')
      if (ch === "'") {
        var charMatch = code.slice(i).match(/^'(?:\\(?:x[0-9a-fA-F]{2}|u\{[0-9a-fA-F_]+\}|[nrt0\\'"])|[^'\\\n])'/);
        if (charMatch) {
          out += '<span class="hl-string">' + escapeHtml(charMatch[0]) + "</span>";
          i += charMatch[0].length;
          continue;
        }
        var ltMatch = code.slice(i).match(/^'[A-Za-z_][A-Za-z0-9_]*/);
        if (ltMatch) {
          out += '<span class="hl-lifetime">' + escapeHtml(ltMatch[0]) + "</span>";
          i += ltMatch[0].length;
          continue;
        }
      }

      // Numbers (hex, binary, octal, floats, Rust type suffixes like 42u32, 1_000usize)
      if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(code[i - 1]))) {
        var nStart = i;
        if (ch === "0" && (next === "x" || next === "X" || next === "b" || next === "B" || next === "o" || next === "O")) {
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
        var sufMatch = code.slice(i).match(/^(?:i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize|f32|f64)\b/);
        if (sufMatch) i += sufMatch[0].length;
        out += '<span class="hl-number">' + escapeHtml(code.slice(nStart, i)) + "</span>";
        continue;
      }

      // Identifiers, keywords, macros, types, traits, functions
      if (/[A-Za-z_]/.test(ch)) {
        var idStart = i;
        while (i < len && /[A-Za-z0-9_]/.test(code[i])) i++;
        var word = code.slice(idStart, i);

        // Macro invocation: word!
        if (code[i] === "!" && code[i + 1] !== "=") {
          i++;
          out += '<span class="hl-macro">' + escapeHtml(word + "!") + "</span>";
          continue;
        }

        // Look ahead for '(' or '::<'
        var look = i;
        while (look < len && (code[look] === " " || code[look] === "\t")) look++;
        var nextChar = code[look] || "";

        if (RS_KEYWORDS.has(word)) {
          out += '<span class="hl-kw">' + escapeHtml(word) + "</span>";
        } else if (RS_TRAITS.has(word)) {
          out += '<span class="hl-trait">' + escapeHtml(word) + "</span>";
        } else if (RS_PRIMITIVES.has(word)) {
          out += '<span class="hl-type">' + escapeHtml(word) + "</span>";
        } else if (nextChar === "(" || (code[look] === ":" && code[look + 1] === ":" && code[look + 2] === "<")) {
          if (/^[A-Z]/.test(word)) {
            out += '<span class="hl-type">' + escapeHtml(word) + "</span>";
          } else {
            out += '<span class="hl-fn">' + escapeHtml(word) + "</span>";
          }
        } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
          out += '<span class="hl-type">' + escapeHtml(word) + "</span>";
        } else {
          out += escapeHtml(word);
        }
        continue;
      }

      // Multi-char operators: -> => :: ..= ..
      if (ch === "." && next === "." && next2 === "=") {
        out += '<span class="hl-op">..=</span>';
        i += 3;
        continue;
      }
      if (
        (ch === "-" && next === ">") ||
        (ch === "=" && next === ">") ||
        (ch === ":" && next === ":") ||
        (ch === "." && next === ".")
      ) {
        out += '<span class="hl-op">' + escapeHtml(ch + next) + "</span>";
        i += 2;
        continue;
      }
      if (ch === "?") {
        out += '<span class="hl-op">?</span>';
        i++;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }

    return out;
  }

  function highlightToml(code) {
    return code.split("\n").map(function (line) {
      if (/^\s*#/.test(line)) return '<span class="hl-comment">' + escapeHtml(line) + "</span>";
      if (/^\s*\[/.test(line)) return '<span class="hl-attr">' + escapeHtml(line) + "</span>";
      return escapeHtml(line)
        .replace(/^(\s*[A-Za-z0-9_.-]+)(\s*=)/, '<span class="hl-kw">$1</span><span class="hl-op">$2</span>')
        .replace(/(&quot;[^&]*&quot;)/g, '<span class="hl-string">$1</span>')
        .replace(/\b(true|false)\b/g, '<span class="hl-kw">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="hl-number">$1</span>');
    }).join("\n");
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
        .replace(/^(\s*(?:cargo|rustc|rustup|git|cd|mkdir|curl)\b)/, '<span class="hl-kw">$1</span>')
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
      var hashIdx = rest.indexOf(" #");
      var cutIdx = commentIdx >= 0 ? commentIdx : hashIdx;
      var body = cutIdx >= 0 ? rest.slice(0, cutIdx) : rest;
      var cmt = cutIdx >= 0 ? '<span class="hl-comment">' + escapeHtml(rest.slice(cutIdx)) + "</span>" : "";
      var cls = /Cargo\.toml|Cargo\.lock/.test(body) ? "hl-attr" : /\.rs\b/.test(body) ? "hl-type" : /\/$/.test(body.trim()) ? "hl-kw" : "hl-plain";
      return prefix + '<span class="' + cls + '">' + escapeHtml(body) + "</span>" + cmt;
    }).join("\n");
  }

  function highlight(code, lang) {
    var detected = detectLanguage(code, lang);
    if (detected === "toml" || detected === "cargo") return { html: highlightToml(code), lang: "TOML" };
    if (detected === "json") return { html: highlightJson(code), lang: "JSON" };
    if (detected === "shell" || detected === "bash" || detected === "cli") return { html: highlightShell(code), lang: "CLI" };
    if (detected === "tree") return { html: highlightTree(code), lang: "ARBO" };
    return { html: highlightRust(code), lang: "RUST" };
  }

  function enhanceCodeBlocks(root) {
    var container = root || document.getElementById("main-content");
    if (!container) return;

    // 1. Course & section <pre><code> blocks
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

    // 2. Interactive code-blocks quiz chips
    container.querySelectorAll(".code-chip__text").forEach(function (el) {
      if (el.dataset.hlDone === "1") return;
      el.innerHTML = highlightRust(el.textContent || "");
      el.dataset.hlDone = "1";
    });

    // 3. Expected code solution inside quiz feedback
    container.querySelectorAll(".code-expected__code").forEach(function (el) {
      if (el.dataset.hlDone === "1") return;
      el.innerHTML = highlightRust(el.textContent || "");
      el.dataset.hlDone = "1";
    });
  }

  window.RustHighlighter = {
    highlight: highlight,
    highlightRust: highlightRust,
    enhanceCodeBlocks: enhanceCodeBlocks,
    escapeHtml: escapeHtml
  };
})();
