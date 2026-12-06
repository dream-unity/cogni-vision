/**
 * MazeVision v5 — 36 Zero-Trust-Verified Worked Examples across all 12 Area-Free Levels.
 * Never mentions IQ anywhere; zero artificial area boxes or area maps.
 */

import {
  MIN_LEVEL, MAX_LEVEL, createPatternMaze, extractPattern, patternsMatch,
  getLevelRule, describePattern, inspectMaze, createInitialPlayState,
} from './relational.mjs?v=cv8';
import { mazeSvg } from './drawing.mjs?v=cv8';
import { MazeStage } from './maze-stage.mjs?v=cv8';

const galleries = new WeakMap();
const LEVEL_COUNT = MAX_LEVEL;
const KINDS = ['match', 'near', 'different'];

function detailRows(first, second, rule) {
  const firstDesc = describePattern(first);
  const secondDesc = describePattern(second);
  return first.features.map((feature, index) => ({
    id: feature.id,
    label: rule.parts[index] || `Part ${index + 1}`,
    earlier: firstDesc[index] || String(feature.value),
    current: secondDesc[index] || String(second.features[index]?.value ?? ''),
    same: feature.id === second.features[index]?.id
      && JSON.stringify(feature.value) === JSON.stringify(second.features[index]?.value),
  }));
}

/** Every worked example is zero-trust verified directly from the generated boards. */
export function createWorkedExamples(options = {}) {
  const selected = typeof options === 'number' ? options : options.level;
  const levels = selected === undefined
    ? Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1)
    : [selected];
  if (levels.some(lv => !Number.isInteger(lv) || lv < MIN_LEVEL || lv > MAX_LEVEL)) {
    throw new RangeError(`Choose an example level from ${MIN_LEVEL} to ${MAX_LEVEL}.`);
  }

  return levels.flatMap(level => KINDS.map((kind, index) => {
    const seed = `mv5-example-L${level}-${kind}`;
    const earlier = createPatternMaze({ level, seed: `${seed}-earlier` });
    const earlierPattern = extractPattern(earlier);

    const buildOpts = { level, seed: `${seed}-current`, sourceMaze: earlier };
    if (kind === 'match') {
      buildOpts.matchPattern = earlierPattern;
    } else {
      buildOpts.avoidPattern = earlierPattern;
      buildOpts.nearMiss = kind === 'near';
      if (kind === 'near' && earlierPattern.features.length > 1) {
        buildOpts.differenceIndex = earlierPattern.features.length - 1;
      }
    }

    const current = createPatternMaze(buildOpts);
    const currentPattern = extractPattern(current);
    const isMatch = patternsMatch(earlierPattern, currentPattern);
    if (isMatch !== (kind === 'match')) {
      throw new Error(`Example level ${level} (${kind}) contradicts the live matching rule.`);
    }

    const rule = getLevelRule(level);
    const earlierDetails = inspectMaze(earlier);
    const currentDetails = inspectMaze(current);
    const parts = detailRows(earlierPattern, currentPattern, rule);
    const differences = parts.filter(part => !part.same);

    const title = kind === 'match'
      ? (level === 1
        ? 'Same Orb path and same winning trick!'
        : level === 12
          ? 'Different surface physics, identical deep strategic isomorphism'
          : 'New living board, exact same strategic-relational pattern')
      : kind === 'near'
        ? (level === 1
          ? 'Look closely: the Orb path or trick changed!'
          : 'Close call: one required strategic relation changed')
        : (level === 1
          ? 'A totally different Orb adventure'
          : 'A distinct strategic pattern');

    const explanation = isMatch
      ? (level === 1
        ? 'Both mazes use the exact same upright steps (up, down, left, right) and the same winning trick. Even if the colors look new, they match!'
        : level === 12
          ? 'Notice how the physical mechanisms swapped completely between boards—yet both instantiate the exact same abstract Constraint-Symmetry Class and macro turn skeleton.'
          : 'Every required strategic and relational feature agrees. Rotating or mirroring the board—or changing the animated world skin—never breaks a true match.')
      : (level === 1
        ? 'The safe path or winning trick is different here, so do not press Pattern.'
        : 'At least one required strategic or relational component differs between the earlier and current boards, so leave Pattern untouched.');

    return {
      id: `level-${level}-${kind}`,
      level,
      number: index + 1,
      kind,
      earlier,
      current,
      earlierPattern,
      currentPattern,
      earlierDetails,
      currentDetails,
      rule,
      parts,
      differences,
      isMatch,
      title,
      verdict: isMatch ? 'Match — press Pattern' : 'No match — leave Pattern untouched',
      explanation,
    };
  }));
}

export function exampleMazeSvg(maze, number = 1, options = {}) {
  return mazeSvg(maze, { idPrefix: `example-maze-${number}`, showSolution: true, explain: true, ...options });
}

function element(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function mountMiniBoard(doc, container, maze, pattern, showPaths, idSuffix, miniStages) {
  const canCanvas = typeof HTMLCanvasElement !== 'undefined' && typeof doc.createElement === 'function';
  if (canCanvas && Array.isArray(miniStages)) {
    const canvas = doc.createElement('canvas');
    canvas.className = 'example-canvas';
    canvas.width = 240;
    canvas.height = 240;
    canvas.setAttribute('aria-label', `Animated 3D preview for ${idSuffix}`);
    container.append(canvas);
    if (canvas.getContext?.('2d')) {
      const stage = new MazeStage(canvas, { mini: true });
      const solved = pattern?.solved || null;
      stage.setState({
        maze,
        playState: createInitialPlayState(maze),
        demoPath: showPaths && solved?.path ? solved.path : null,
        demoPartnerPath: showPaths && solved?.partnerPath ? solved.partnerPath : null,
        phase: 'playing',
        morphMode: 'living',
        level: maze.level || 1,
      });
      stage.start();
      miniStages.push(stage);
      return;
    }
  }
  container.innerHTML = exampleMazeSvg(maze, idSuffix, { showSolution: showPaths });
}

function createPair(doc, example, showPaths, miniStages) {
  const article = element(doc, 'article', 'worked-pair');
  article.dataset.exampleId = example.id;

  const heading = element(doc, 'div', 'worked-pair-heading');
  heading.append(
    element(doc, 'h4', '', `Comparison ${example.number}`),
    element(doc, 'span', `example-verdict ${example.isMatch ? 'match' : 'different'}`, example.isMatch ? 'Match' : 'No match'),
  );

  const purpose = element(doc, 'p', 'pair-purpose', example.title);
  const boards = element(doc, 'div', 'pair-boards');

  const entries = [
    ['Earlier maze', example.earlier, example.earlierPattern, 'earlier'],
    ['Current maze', example.current, example.currentPattern, 'current'],
  ];
  for (const [label, maze, pat, suffix] of entries) {
    const figure = element(doc, 'figure', 'pair-board');
    figure.append(element(doc, 'figcaption', '', label));
    const drawing = element(doc, 'div', 'example-board');
    mountMiniBoard(doc, drawing, maze, pat, showPaths, `${example.id}-${suffix}`, miniStages);
    figure.append(drawing);
    boards.append(figure);
  }

  const answer = element(doc, 'p', `pair-answer ${example.isMatch ? 'is-match' : 'is-different'}`, example.verdict);
  const explanation = element(doc, 'p', 'pair-explanation', example.explanation);

  const reasons = element(doc, 'div', 'pair-reasons');
  if (!example.isMatch) {
    for (const diff of example.differences) {
      const box = element(doc, 'div', 'pair-difference');
      box.append(element(doc, 'strong', '', diff.label));
      const p1 = element(doc, 'p');
      p1.append(element(doc, 'b', '', 'Earlier: '), doc.createTextNode(diff.earlier));
      const p2 = element(doc, 'p');
      p2.append(element(doc, 'b', '', 'Current: '), doc.createTextNode(diff.current));
      box.append(p1, p2);
      reasons.append(box);
    }
  }

  const details = element(doc, 'details', 'pair-parts');
  if (example.level <= 2 || example.isMatch) details.open = true;
  details.append(element(doc, 'summary', '', example.isMatch ? 'Why both boards match' : 'Compare every required part'));
  const list = element(doc, 'ol');
  for (const part of example.parts) {
    const item = element(doc, 'li', part.same ? 'same-part' : 'different-part');
    item.append(element(doc, 'strong', '', `${part.same ? 'Same' : 'Different'} · ${part.label}`));
    if (part.same) {
      item.append(element(doc, 'p', '', part.earlier));
    } else {
      item.append(element(doc, 'p', '', `Earlier: ${part.earlier}`));
      item.append(element(doc, 'p', '', `Current: ${part.current}`));
    }
    list.append(item);
  }
  details.append(list);

  article.append(heading, purpose, boards, answer, explanation, reasons, details);
  return article;
}

/** One gallery per help dialog; never modifies live session state. */
export function renderWorkedExamples(container, options = {}) {
  if (!container) return;
  const level = typeof options === 'number' ? options : options.level || 1;
  if (!Number.isInteger(level) || level < MIN_LEVEL || level > MAX_LEVEL) {
    throw new RangeError(`Choose an example level from ${MIN_LEVEL} to ${MAX_LEVEL}.`);
  }
  const existing = galleries.get(container);
  if (existing) { existing.select(level); return; }

  const doc = container.ownerDocument;
  const state = { level, showPaths: true, cache: new Map(), miniStages: [] };
  container.classList.add('layered-gallery');

  const stopStages = () => {
    for (const s of state.miniStages) s.destroy();
    state.miniStages.length = 0;
  };

  const parentDialog = typeof container.closest === 'function' ? container.closest('dialog') : null;
  if (parentDialog) {
    parentDialog.addEventListener('close', () => stopStages());
  }

  const picker = element(doc, 'div', 'example-level-picker');
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Choose a level to learn');
  const buttons = [];

  const lesson = element(doc, 'div', 'example-level-lesson');
  const title = element(doc, 'h4');
  const description = element(doc, 'p');
  const parts = element(doc, 'ol');
  lesson.append(title, description, parts);

  const toolbar = element(doc, 'div', 'example-toolbar');
  const toggleLabel = element(doc, 'label', 'example-route-toggle');
  const toggle = element(doc, 'input');
  toggle.type = 'checkbox';
  toggle.checked = true;
  toggleLabel.append(toggle, doc.createTextNode('Animate winning route'));
  const total = element(doc, 'span', 'example-total', '36 live 3D comparisons across 12 levels');
  toolbar.append(toggleLabel, total);

  const routeLegend = element(doc, 'p', 'example-path-key');
  const cards = element(doc, 'div', 'example-pairs');
  cards.setAttribute('aria-live', 'polite');

  function render() {
    stopStages();
    const rule = getLevelRule(state.level);
    title.textContent = `Level ${state.level} · ${rule.name}`;
    description.textContent = rule.description;
    parts.replaceChildren(...rule.parts.map(p => element(doc, 'li', '', p)));
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.level) === state.level));
    }
    routeLegend.textContent = state.showPaths
      ? (state.level === 1
        ? 'Watch the glowing Explorer Orb glide safely around the Ember. Compare whether the Star Shortcut (★) or Golden Key wins.'
        : state.level === 10
          ? 'Watch Alpha (green) and Beta (magenta) move together across the shared arena under their coupling law.'
          : 'Watch the live 3D ghost Orb trace the optimal winning strategy across each morphing world.')
      : 'Routes are hidden so you can solve each 3D strategy yourself first. Tick “Animate winning route” to reveal them.';

    if (!state.cache.has(state.level)) {
      state.cache.set(state.level, createWorkedExamples({ level: state.level }));
    }
    cards.replaceChildren(...state.cache.get(state.level).map(ex => createPair(doc, ex, state.showPaths, state.miniStages)));
    container.dataset.exampleLevel = String(state.level);
    container.dataset.examplesReady = 'true';
  }

  function select(next) {
    state.level = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, next));
    render();
  }

  for (let lv = MIN_LEVEL; lv <= MAX_LEVEL; lv += 1) {
    const button = element(doc, 'button', 'example-level-button', `L${lv}`);
    button.type = 'button';
    button.dataset.level = String(lv);
    button.setAttribute('aria-label', `Level ${lv} · ${getLevelRule(lv).name}`);
    button.addEventListener('click', () => select(lv));
    buttons.push(button);
    picker.append(button);
  }

  toggle.addEventListener('change', () => { state.showPaths = toggle.checked; render(); });
  container.replaceChildren(picker, lesson, toolbar, routeLegend, cards);
  galleries.set(container, { select, stop: stopStages });
  render();
}

/**
 * Render a compact Visual N-Back Relational Diff Card comparing `earlierMaze` (N mazes ago)
 * against `currentMaze`, pinpointing every matched vs. diverged relational component!
 */
export function buildNbackDiffMarkup(earlierMaze, currentMaze, earlierLabel = 'N mazes ago', currentLabel = 'Current maze') {
  if (!earlierMaze || !currentMaze) return null;
  const first = extractPattern(earlierMaze);
  const second = extractPattern(currentMaze);
  if (!first || !second) return null;
  const rule = getLevelRule(currentMaze.level || 1);
  const rows = detailRows(first, second, rule);
  const isMatch = patternsMatch(first, second);
  return {
    isMatch,
    rows,
    earlierLabel,
    currentLabel,
    earlierSvg: mazeSvg(earlierMaze, { idPrefix: 'diff-prev', showSolution: true, explain: false }),
    currentSvg: mazeSvg(currentMaze, { idPrefix: 'diff-curr', showSolution: true, explain: false }),
  };
}
