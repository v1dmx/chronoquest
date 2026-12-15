export const INK_BLOT_VARIANT_COUNT = 5;

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randomInt(maxExclusive: number): number {
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Dynamically generates randomized margin-safe CSS custom properties and SVG variant
 * attributes on a .dossier-sheet element so ::before and ::after ink stains
 * age each opened investigation uniquely.
 */
export function applyDynamicInkBlots(element: HTMLElement | null): void {
  if (!element || element.classList.contains('dossier-tab-clean')) return;

  const beforeVariant = randomInt(INK_BLOT_VARIANT_COUNT);
  let afterVariant = randomInt(INK_BLOT_VARIANT_COUNT);
  if (afterVariant === beforeVariant) {
    afterVariant =
      (beforeVariant + 1 + randomInt(INK_BLOT_VARIANT_COUNT - 1)) % INK_BLOT_VARIANT_COUNT;
  }

  // Place ::before along upper horizontal margin or left vertical margin
  const beforeOnTopEdge = Math.random() < 0.58;
  const beforeTop = beforeOnTopEdge
    ? `${Math.round(randomRange(6, 26))}px`
    : `${Math.round(randomRange(14, 66))}%`;
  const beforeLeft = beforeOnTopEdge
    ? `${Math.round(randomRange(4, 78))}%`
    : `${Math.round(randomRange(4, 22))}px`;

  // Place ::after along lower horizontal margin or right vertical margin
  const afterOnBottomEdge = Math.random() < 0.58;
  const afterBottom = afterOnBottomEdge
    ? `${Math.round(randomRange(6, 26))}px`
    : `${Math.round(randomRange(14, 68))}%`;
  const afterRight = afterOnBottomEdge
    ? `${Math.round(randomRange(4, 76))}%`
    : `${Math.round(randomRange(6, 24))}px`;

  const beforeSize = `${Math.round(randomRange(54, 88))}px`;
  const beforeRotate = `${Math.round(randomRange(-165, 165))}deg`;
  const beforeScale = randomRange(0.76, 1.28).toFixed(2);
  const beforeOpacity = randomRange(0.18, 0.31).toFixed(2);

  const afterSize = `${Math.round(randomRange(58, 92))}px`;
  const afterRotate = `${Math.round(randomRange(-165, 165))}deg`;
  const afterScale = randomRange(0.74, 1.26).toFixed(2);
  const afterOpacity = randomRange(0.16, 0.28).toFixed(2);

  element.setAttribute('data-ink-blot', String(beforeVariant));
  element.setAttribute('data-ink-blot-alt', String(afterVariant));

  element.style.setProperty('--blot-b-top', beforeTop);
  element.style.setProperty('--blot-b-left', beforeLeft);
  element.style.setProperty('--blot-b-size', beforeSize);
  element.style.setProperty('--blot-b-rot', beforeRotate);
  element.style.setProperty('--blot-b-scale', beforeScale);
  element.style.setProperty('--blot-b-op', beforeOpacity);

  element.style.setProperty('--blot-a-bottom', afterBottom);
  element.style.setProperty('--blot-a-right', afterRight);
  element.style.setProperty('--blot-a-size', afterSize);
  element.style.setProperty('--blot-a-rot', afterRotate);
  element.style.setProperty('--blot-a-scale', afterScale);
  element.style.setProperty('--blot-a-op', afterOpacity);
}

/**
 * Ensures any uninitialized .dossier-sheet nodes in the DOM receive unique blot placements.
 */
export function applyInkBlotsAcrossDocument(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('.dossier-sheet').forEach((sheet) => {
    if (sheet.classList.contains('dossier-tab-clean')) return;
    if (!sheet.hasAttribute('data-ink-blot')) {
      applyDynamicInkBlots(sheet);
    }
  });
}
