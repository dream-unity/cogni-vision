/**
 * NumberVision v5 — Live-Verified 12-Level Animated X-Ray Worked Examples.
 *
 * Generates and zero-trust verifies 3 comparisons per level across all 12 levels
 * (36 verified comparisons total: 1 true match + 2 surgical non-matches/lures)
 * using the exact production engine and relational matcher.
 */

import {
  MIN_LEVEL, MAX_LEVEL, getLevelRule, createPatternSeries,
  extractRelationalPattern, patternsMatch, describeRelationalPattern,
  inspectRelationalSeries,
} from './engine.mjs?v=nv5';
import { buildXRayDiagram } from './stage.mjs?v=nv5';

const exampleCache = new Map();

function formatTerms(terms) {
  return terms.map(v => (v < 0 ? `−${Math.abs(v)}` : String(v)));
}

function buildComparisonExplanation(level, kind, earlier, current, expectedMatch) {
  const ruleInfo = getLevelRule(level);
  if (expectedMatch) {
    if (level === 1) {
      return `The towers start at a different height (${earlier.terms[0]} vs ${current.terms[0]}), yet every single hop up, down, or flat matches in exact order. Press Pattern!`;
    }
    if (level === 6) {
      return `Both the starting number and opening gap changed, yet the 2nd-order law governing how the gaps change is identical. Press Pattern.`;
    }
    if (level === 9) {
      return `Starting at a different value triggers the IF/ELSE branches in a different sequence, yet the underlying state-gated law is identical. Press Pattern.`;
    }
    if (level === 12) {
      return `Both the starting numbers AND every underlying numerical constant changed — yet the pure qualitative structural architecture is isomorphic. Press Pattern.`;
    }
    return `Starting values changed, yet the complete relational law matches in exact order (${ruleInfo.shortName}). Press Pattern.`;
  }
  if (level === 1) {
    return `Look at the stepping-stone outline: these two series make clearly different step shapes. Leave Pattern untouched.`;
  }
  const method = current.generation?.method || 'near-miss';
  if (method.includes('swap') || method.includes('shift')) {
    return `Watch the order closely (${method.replace(/-/g, ' ')}): reusing familiar ingredients in the wrong order or channel breaks the match. Leave Pattern untouched.`;
  }
  if (method.includes('polarity') || method.includes('direction')) {
    return `A flipped sign or reversed causal arrow (${method.replace(/-/g, ' ')}) creates a distinct law even when surface numbers look close. Leave Pattern untouched.`;
  }
  return `One structural part of the law differs (${method.replace(/-/g, ' ')}). Every part of the rule must agree, so leave Pattern untouched.`;
}

/**
 * Returns 3 live-verified worked comparisons (1 match, 2 non-matches) for any
 * level from 1 to 12. Every comparison is checked through extractRelationalPattern
 * and patternsMatch so UI explanations can never drift from engine truth.
 */
export function getWorkedExamplesForLevel(level) {
  const lv = Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Number(level) || 1));
  if (exampleCache.has(lv)) return exampleCache.get(lv);

  const seedBase = `nv5-worked-example:L${lv}`;
  const earlierMatch = createPatternSeries({ level: lv, seed: `${seedBase}:m0` });
  const currentMatch = createPatternSeries({
    level: lv, seed: `${seedBase}:m1`,
    matchPattern: earlierMatch.pattern, sourceSeries: earlierMatch,
  });

  const earlierLure1 = createPatternSeries({ level: lv, seed: `${seedBase}:l1a` });
  const currentLure1 = createPatternSeries({
    level: lv, seed: `${seedBase}:l1b`,
    avoidPattern: earlierLure1.pattern, sourceSeries: earlierLure1,
    nearMiss: true, lureSlot: 0,
  });

  const earlierLure2 = createPatternSeries({ level: lv, seed: `${seedBase}:l2a` });
  const currentLure2 = createPatternSeries({
    level: lv, seed: `${seedBase}:l2b`,
    avoidPattern: earlierLure2.pattern, sourceSeries: earlierLure2,
    nearMiss: true, lureSlot: 1,
  });

  const items = [
    { kind: 'match', title: 'True match · Press Pattern', earlier: earlierMatch, current: currentMatch, expectedMatch: true },
    { kind: 'lure-order', title: 'Structural lure · Do not press', earlier: earlierLure1, current: currentLure1, expectedMatch: false },
    { kind: 'lure-shift', title: 'Contrast non-match · Do not press', earlier: earlierLure2, current: currentLure2, expectedMatch: false },
  ].map(item => {
    const p1 = extractRelationalPattern(item.earlier.terms, lv);
    const p2 = extractRelationalPattern(item.current.terms, lv);
    const verified = patternsMatch(p1, p2);
    if (verified !== item.expectedMatch) {
      throw new Error(`Worked example verification mismatch on Level ${lv} (${item.kind}).`);
    }
    return {
      level: lv,
      kind: item.kind,
      title: item.title,
      expectedMatch: item.expectedMatch,
      earlier: {
        terms: item.earlier.terms,
        pattern: p1,
        label: describeRelationalPattern(p1),
        inspection: inspectRelationalSeries(item.earlier.terms, lv),
      },
      current: {
        terms: item.current.terms,
        pattern: p2,
        label: describeRelationalPattern(p2),
        inspection: inspectRelationalSeries(item.current.terms, lv),
      },
      explanation: buildComparisonExplanation(lv, item.kind, item.earlier, item.current, item.expectedMatch),
    };
  });

  exampleCache.set(lv, items);
  return items;
}

function buildSeriesMiniBlock(heading, seriesObj, level) {
  const wrap = document.createElement('div');
  wrap.className = 'xray-series-block';

  const cap = document.createElement('div');
  cap.className = 'xray-series-cap';
  const lbl = document.createElement('span');
  lbl.textContent = heading;
  const ruleText = document.createElement('strong');
  ruleText.textContent = seriesObj.label;
  cap.append(lbl, ruleText);

  const diagram = buildXRayDiagram(seriesObj.terms, level, seriesObj.pattern);

  const nums = document.createElement('p');
  nums.className = 'xray-raw-terms';
  nums.textContent = formatTerms(seriesObj.terms).join(' · ');

  wrap.append(cap, diagram, nums);
  return wrap;
}

/**
 * Renders the interactive 12-level X-ray worked examples gallery inside `container`.
 */
export function renderWorkedExamples(container, activeLevel = 1) {
  if (!container) return;
  let currentLevel = Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Number(activeLevel) || 1));

  const drawLevel = (lv) => {
    currentLevel = lv;
    container.replaceChildren();

    // Level selector strip (Levels 1–12)
    const nav = document.createElement('div');
    nav.className = 'example-level-tabs';
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', 'Choose level to inspect');
    for (let i = MIN_LEVEL; i <= MAX_LEVEL; i += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = `example-level-tab${i === currentLevel ? ' is-active' : ''}`;
      btn.setAttribute('aria-selected', String(i === currentLevel));
      btn.textContent = `L${i}`;
      btn.title = `Level ${i}: ${getLevelRule(i).name}`;
      btn.addEventListener('click', () => drawLevel(i));
      nav.append(btn);
    }

    const rule = getLevelRule(currentLevel);
    const meta = document.createElement('div');
    meta.className = 'example-level-meta';
    const metaTitle = document.createElement('h4');
    metaTitle.textContent = `Level ${currentLevel} · ${rule.name}`;
    const metaCopy = document.createElement('p');
    metaCopy.textContent = `${rule.summary} ${rule.invariance}`;
    meta.append(metaTitle, metaCopy);

    const grid = document.createElement('div');
    grid.className = 'example-cards-grid';

    const examples = getWorkedExamplesForLevel(currentLevel);
    for (const ex of examples) {
      const card = document.createElement('article');
      card.className = `worked-series ${ex.expectedMatch ? 'is-match' : 'is-nonmatch'}`;

      const header = document.createElement('div');
      header.className = 'worked-series-heading';
      const h5 = document.createElement('h5');
      h5.textContent = ex.title;
      const verdict = document.createElement('span');
      verdict.className = `example-verdict-text ${ex.expectedMatch ? 'match' : 'different'}`;
      verdict.textContent = ex.expectedMatch ? '● MATCH' : '× NON-MATCH';
      header.append(h5, verdict);

      const pair = document.createElement('div');
      pair.className = 'xray-pair';
      pair.append(
        buildSeriesMiniBlock('Earlier series', ex.earlier, currentLevel),
        buildSeriesMiniBlock('Current series', ex.current, currentLevel),
      );

      const explain = document.createElement('p');
      explain.className = 'example-explanation';
      explain.textContent = ex.explanation;

      card.append(header, pair, explain);
      grid.append(card);
    }

    container.append(nav, meta, grid);
  };

  drawLevel(currentLevel);
}
