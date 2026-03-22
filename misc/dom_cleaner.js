(function () {
  // === TAGS & ATTRIBUTES ===
  const REMOVE_TAGS = [
    'script', 'style', 'link', 'meta', 'noscript',
    'svg', 'path', 'defs', 'symbol', 'use',
    'iframe', 'video', 'audio', 'canvas', 'picture',
    'source', 'track', 'object', 'embed',
    'head', 'br', 'hr', 'wbr',
    'b', 'i', 'em', 'strong', 'span', 'small',
    'abbr', 'cite', 'code', 'kbd', 'samp', 'var',
    'sup', 'sub', 'mark', 'bdi', 'bdo', 'ruby', 'rp', 'rt',
  ];

  const KEEP_ATTRS = [
    'data-test-automation-id',
    'test-automation-id',
    'aria-label',
    'aria-labelledby',
    'aria-describedby',
    'aria-role',
    'role',
    'id',
    'name',
    'type',
    'placeholder',
    'href',
    'for',
  ];

  const INTERACTIVE_TAGS = new Set([
    'a', 'button', 'input', 'select', 'textarea',
    'form', 'label', 'fieldset', 'legend', 'option', 'optgroup',
    'details', 'summary', 'dialog',
  ]);

  const STRUCTURAL_TAGS = new Set([
    'html', 'body', 'main', 'header', 'footer', 'nav',
    'section', 'article', 'aside', 'div', 'ul', 'ol',
    'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p',
  ]);

  // === FUNCTIONS ===  
  function hasAutomationAttr(el) {
    return (
      el.hasAttribute('data-test-automation-id') ||
      el.hasAttribute('test-automation-id')
    );
  }

  function hasAnyKeepAttr(el) {
    return KEEP_ATTRS.some(attr => el.hasAttribute(attr));
  }

  function isInteractive(el) {
    return INTERACTIVE_TAGS.has(el.tagName.toLowerCase());
  }

  function shouldKeepElement(el) {
    return isInteractive(el) || hasAnyKeepAttr(el);
  }

  function cleanAttrs(el) {
    const toRemove = [];
    for (const attr of el.attributes) {
      if (!KEEP_ATTRS.includes(attr.name)) {
        toRemove.push(attr.name);
      }
    }
    toRemove.forEach(attr => el.removeAttribute(attr));
  }

  function cleanDOM(root) {
    const clone = root.cloneNode(true);

    // Remove unwanted tags entirely
    REMOVE_TAGS.forEach(tag => {
      clone.querySelectorAll(tag).forEach(el => el.remove());
    });

    // Remove comments
    const walker = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT);
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach(c => c.remove());

    // Remove all text nodes that are just whitespace
    const textWalker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (textWalker.nextNode()) textNodes.push(textWalker.currentNode);
    textNodes.forEach(t => {
      if (!t.textContent.trim()) t.remove();
    });

    // Strip non-essential attributes from every remaining element
    clone.querySelectorAll('*').forEach(el => cleanAttrs(el));

    // Remove structural elements that have no interactive descendants
    // and no automation attrs themselves — bottom-up
    let changed = true;
    while (changed) {
      changed = false;
      const allEls = [...clone.querySelectorAll('*')].reverse();
      for (const el of allEls) {
        const tag = el.tagName.toLowerCase();
        if (INTERACTIVE_TAGS.has(tag)) continue; // never remove interactive
        if (hasAnyKeepAttr(el)) continue;         // keep if it has useful attrs
        if (el.children.length === 0 && !shouldKeepElement(el)) {
          el.remove();
          changed = true;
        }
      }
    }

    return clone;
  }

  const cleaned = cleanDOM(document.documentElement);

  // Pretty-print with indentation
  function serialize(el, depth = 0) {
    const indent = '  '.repeat(depth);
    const tag = el.tagName.toLowerCase();
    const attrs = Array.from(el.attributes)
      .map(a => `${a.name}="${a.value}"`)
      .join(' ');
    const openTag = attrs ? `<${tag} ${attrs}>` : `<${tag}>`;

    const children = Array.from(el.childNodes).filter(n =>
      n.nodeType === Node.ELEMENT_NODE ||
      (n.nodeType === Node.TEXT_NODE && n.textContent.trim())
    );

    if (children.length === 0) {
      const text = el.textContent.trim();
      return text
        ? `${indent}${openTag}${text}</${tag}>`
        : `${indent}<${tag}${attrs ? ' ' + attrs : ''} />`;
    }

    const childLines = children.map(child =>
      child.nodeType === Node.TEXT_NODE
        ? `${indent}  ${child.textContent.trim()}`
        : serialize(child, depth + 1)
    );

    return `${indent}${openTag}\n${childLines.join('\n')}\n${indent}</${tag}>`;
  }

  const output = serialize(cleaned.querySelector('body') || cleaned);

  console.log('=== CLEANED DOM ===');
  console.log(output);
  console.log('=== END CLEANED DOM ===');

  // Also copy to clipboard
  navigator.clipboard.writeText(output).then(
    () => console.log('✅ Copied to clipboard!'),
    () => console.log('⚠️ Clipboard write failed — copy from above manually.')
  );
})();