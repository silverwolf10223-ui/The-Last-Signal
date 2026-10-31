/* The Last Signal v6.4.2 — unpredictable, spoiler-free story choices.
   Presentation only: never changes branch destinations, consequences, effects,
   underlying choice count, character stats, or saved progress. */
(() => {
  'use strict';
  const container = document.getElementById('choices');
  if (!container || typeof window.render !== 'function') return;

  function hash(text) {
    let h = 2166136261;
    for (const char of String(text)) {
      h ^= char.charCodeAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function random(seed) {
    let value = seed >>> 0;
    return () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }
  function rewrite(label, pick) {
    const source = String(label || '').trim();
    let match, candidates;
    if ((match = /^Inspect the surroundings at (.+?) before moving$/i.exec(source))) {
      candidates = [source, `Look around ${match[1]} for anything unusual`, `Examine the area near ${match[1]}`, `Search ${match[1]} more carefully`];
    } else if ((match = /^Ask (.+?) what they are hiding about this scene$/i.exec(source))) {
      candidates = [source, `Ask ${match[1]} for an honest explanation`, `Press ${match[1]} about the missing details`, `Speak privately with ${match[1]}`];
    } else if (/^Return to the original (?:decision|crossroads)$/i.test(source)) {
      candidates = [source, 'Go back and weigh your options', 'Revisit the earlier crossroads', 'Return to your previous decision'];
    } else if ((match = /^Preserve the evidence and (.+)$/i.exec(source))) {
      candidates = [source, `Secure the clues, then ${match[1]}`, `Keep the evidence safe and ${match[1]}`, `Protect what you found before you ${match[1]}`];
    } else if ((match = /^Follow the new lead and (.+)$/i.exec(source))) {
      candidates = [source, `Pursue the trail, then ${match[1]}`, `Keep following the clue and ${match[1]}`, `Stay on the lead and ${match[1]}`];
    } else if ((match = /^Question (.+?) about what you noticed$/i.exec(source))) {
      candidates = [source, `Ask ${match[1]} to explain what you saw`, `Confront ${match[1]} with your observation`, `Get ${match[1]}'s account of the strange detail`];
    } else if ((match = /^Accept the explanation and (.+)$/i.exec(source))) {
      candidates = [source, `Trust their account and ${match[1]}`, `Believe them for now and ${match[1]}`, `Accept their story, then ${match[1]}`];
    } else if ((match = /^Ask for proof before you (.+)$/i.exec(source))) {
      candidates = [source, `Request evidence before you ${match[1]}`, `Insist on proof before you ${match[1]}`, `Verify their account, then ${match[1]}`];
    } else if ((match = /^Act independently: (.+)$/i.exec(source))) {
      candidates = [source, `Make the call yourself: ${match[1]}`, `Without waiting for anyone, ${match[1]}`, `Go it alone and ${match[1]}`];
    } else if ((match = /^Investigate (.+)$/i.exec(source))) {
      candidates = [source, `Explore ${match[1]}`, `Look into ${match[1]}`];
    } else if ((match = /^Check (.+)$/i.exec(source))) {
      candidates = [source, `Inspect ${match[1]}`, `Take a closer look at ${match[1]}`];
    } else if ((match = /^Follow (.+)$/i.exec(source))) {
      candidates = [source, `Pursue ${match[1]}`, `Track ${match[1]}`];
    } else if ((match = /^Hide (.+)$/i.exec(source))) {
      candidates = [source, `Keep out of sight ${match[1]}`, `Stay concealed ${match[1]}`];
    } else if (/^Continue(?: the story)?$/i.test(source)) {
      candidates = [source, 'Keep going', 'Move the story forward', 'Press onward'];
    } else if (/^Wait$/i.test(source)) {
      candidates = [source, 'Hold back for a moment', 'Pause and observe', 'Stay put'];
    } else {
      // Named actions, yes/no decisions, and unfamiliar language stay exact.
      return source;
    }
    return candidates[pick % candidates.length];
  }
  function getChoiceText(button) {
    const textNodes = [...button.childNodes].filter(node => node.nodeType === 3);
    const label = textNodes.map(node => node.textContent).join(' ').trim();
    return label || button.getAttribute('aria-label') || button.textContent.trim();
  }
  function presentChoices() {
    const buttons = [...container.querySelectorAll(':scope > button.choice')];
    if (!buttons.length) return;
    const world = typeof selected === 'undefined' ? null : selected;
    const game = typeof state === 'undefined' ? null : state;
    const slot = typeof activeSlotId === 'undefined' ? '' : activeSlotId;
    const key = [world?.id, slot, game?.scene, game?.count || 0].join('|');
    const rng = random(hash(key));
    const entries = buttons.map((button, index) => {
      // Preserve the canonical action when presentation rewrites the button.
      // The narrative engine must receive what the choice actually means.
      const source = button.dataset.nfActionLabel || getChoiceText(button);
      button.dataset.nfActionLabel = source;
      // No risk ratings, future-scene pictures, or outcome previews on choices.
      // The click listener still retains the exact authored branch and effect.
      const shown = rewrite(source, hash(key + '|' + index + '|' + source) % 12);
      button.replaceChildren(document.createTextNode(shown));
      button.setAttribute('aria-label', shown);
      return button;
    });
    for (let i = entries.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [entries[i], entries[j]] = [entries[j], entries[i]];
    }
    container.replaceChildren(...entries);
  }
  const previousRender = window.render;
  window.render = function (...args) {
    const value = previousRender.apply(this, args);
    presentChoices();
    return value;
  };
  // Expose pure helpers for automated tests and optional editor diagnostics.
  window.TLSV642Choices = {presentChoices, rewrite, hash, version:'6.4.2', noSpoilers:true};
})();
