// Compares two versions of the resume text, line by line, and describes the
// difference as a short list of changes a person can copy into another file.

const clean = (text) => String(text || '').split('\n').map((line) => line.trim()).filter(Boolean);

// Classic "longest common subsequence" comparison. Resumes are a few hundred
// lines at most, so the simple table version is fast enough.
function diffLines(before, after) {
  const rows = before.length;
  const cols = after.length;
  const table = Array.from({ length: rows + 1 }, () => new Uint16Array(cols + 1));
  for (let i = rows - 1; i >= 0; i -= 1) {
    for (let j = cols - 1; j >= 0; j -= 1) {
      table[i][j] = before[i] === after[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const steps = [];
  let i = 0;
  let j = 0;
  while (i < rows && j < cols) {
    if (before[i] === after[j]) { steps.push({ type: 'same', line: before[i] }); i += 1; j += 1; }
    else if (table[i + 1][j] >= table[i][j + 1]) { steps.push({ type: 'removed', line: before[i] }); i += 1; }
    else { steps.push({ type: 'added', line: after[j] }); j += 1; }
  }
  while (i < rows) { steps.push({ type: 'removed', line: before[i] }); i += 1; }
  while (j < cols) { steps.push({ type: 'added', line: after[j] }); j += 1; }
  return steps;
}

/**
 * Returns a list of changes:
 *   { kind: 'replace', oldLines, newLines, after }
 *   { kind: 'add',     newLines, after }
 *   { kind: 'remove',  oldLines }
 *   { kind: 'move',    newLines, after }   the same lines, in a new place
 * "after" is the unchanged line just above the change, to help find the spot.
 */
export function describeChanges(originalText, currentText) {
  const steps = diffLines(clean(originalText), clean(currentText));

  // Group neighbouring removed/added lines into one change.
  const groups = [];
  let lastSame = '';
  let open = null;
  steps.forEach((step) => {
    if (step.type === 'same') {
      if (open) { groups.push(open); open = null; }
      lastSame = step.line;
      return;
    }
    if (!open) open = { oldLines: [], newLines: [], after: lastSame };
    (step.type === 'removed' ? open.oldLines : open.newLines).push(step.line);
  });
  if (open) groups.push(open);

  // Lines that were removed in one place and added in another were moved.
  const removed = new Set(groups.flatMap((group) => group.oldLines));
  const added = new Set(groups.flatMap((group) => group.newLines));
  const isMoved = (line) => removed.has(line) && added.has(line);

  return groups.flatMap((group) => {
    const oldLines = group.oldLines.filter((line) => !isMoved(line));
    const newLines = group.newLines.filter((line) => !isMoved(line));
    const movedHere = group.newLines.filter(isMoved);
    const edit = oldLines.length && newLines.length ? { kind: 'replace', oldLines, newLines, after: group.after }
      : newLines.length ? { kind: 'add', newLines, after: group.after }
        : oldLines.length ? { kind: 'remove', oldLines } : null;
    if (!movedHere.length) return edit ? [edit] : [];

    // Keep the two in page order, so "after the line ..." points at the right spot.
    const movedFirst = !newLines.length || group.newLines.indexOf(movedHere[0]) < group.newLines.indexOf(newLines[0]);
    const move = { kind: 'move', newLines: movedHere, after: movedFirst ? group.after : newLines[newLines.length - 1] };
    if (!edit) return [move];
    if (movedFirst && edit.kind !== 'remove') edit.after = movedHere[movedHere.length - 1];
    return movedFirst ? [move, edit] : [edit, move];
  });
}

// The same list as plain text, for the "Copy all changes" button.
export function changesAsText(changes) {
  return changes.map((change, index) => {
    const where = change.after ? `   Where: after the line "${change.after}"` : '   Where: at the top';
    const number = `${index + 1}.`;
    if (change.kind === 'move') return `${number} MOVE these lines\n${where}\n${change.newLines.map((line) => `   ${line}`).join('\n')}`;
    if (change.kind === 'add') return `${number} ADD\n${where}\n${change.newLines.map((line) => `   + ${line}`).join('\n')}`;
    if (change.kind === 'remove') return `${number} REMOVE\n${change.oldLines.map((line) => `   - ${line}`).join('\n')}`;
    return `${number} REPLACE\n${change.oldLines.map((line) => `   - ${line}`).join('\n')}\n   with\n${change.newLines.map((line) => `   + ${line}`).join('\n')}`;
  }).join('\n\n');
}
