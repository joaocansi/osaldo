import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { isEditableField, scrollFieldIntoView } from './useMobileViewport';

/** Returns all visible, enabled, non-readonly text/numeric inputs inside a container in DOM order. */
export function getFocusableFormFields(container: ParentNode | null): Array<HTMLInputElement | HTMLTextAreaElement> {
  if (!container) return [];
  const candidates = container.querySelectorAll('input, textarea');
  const fields: Array<HTMLInputElement | HTMLTextAreaElement> = [];
  for (const el of Array.from(candidates)) {
    if (!isEditableField(el)) continue;
    if (el.getAttribute('aria-hidden') === 'true') continue;
    // Skip hidden/collapsed inputs (offsetParent === null except fixed elements).
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    fields.push(el);
  }
  return fields;
}

/** Moves focus to the previous (-1) or next (+1) editable field inside the closest form/container. */
export function focusSiblingField(
  currentEl: Element | null,
  direction: 1 | -1,
  rootOverride?: ParentNode | null,
): boolean {
  if (!currentEl) return false;
  const container =
    rootOverride ??
    currentEl.closest('form') ??
    currentEl.closest('[role="dialog"]') ??
    currentEl.closest('.MuiDrawer-paper') ??
    document.body;

  const fields = getFocusableFormFields(container);
  const idx = fields.indexOf(currentEl as HTMLInputElement | HTMLTextAreaElement);
  if (idx < 0) return false;

  const next = fields[idx + direction];
  if (!next) return false;

  next.focus({ preventScroll: true });
  // Place caret at the end so editing continues naturally on mobile WebViews.
  if (next instanceof HTMLInputElement && next.type !== 'number' && next.type !== 'date') {
    const len = next.value.length;
    try {
      next.setSelectionRange(len, len);
    } catch {
      // Some input types do not support selection ranges.
    }
  }
  scrollFieldIntoView(next);
  return true;
}

/**
 * Form-level `onKeyDown` handler that makes mobile virtual keyboard `Next` / `Done` keys
 * actually advance focus instead of prematurely submitting `<form>` on intermediate fields.
 * Desktop keeps standard Enter-to-submit behavior untouched.
 */
export function handleAdaptiveFormKeyDown(
  e: ReactKeyboardEvent<HTMLElement>,
  options: {
    isMobile: boolean;
    onSubmit?: () => void;
  },
): void {
  if (!options.isMobile) return;
  if (e.key !== 'Enter') return;
  if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;

  const target = e.target as Element | null;
  if (!(target instanceof HTMLInputElement)) return;

  const hint = (target.enterKeyHint || target.getAttribute('enterkeyhint') || '').toLowerCase();

  // Explicit search / send actions should trigger their native form submit directly.
  if (hint === 'search' || hint === 'send') {
    return;
  }

  // Explicit 'next' advances focus when another input exists; otherwise dismisses keyboard.
  if (hint === 'next') {
    e.preventDefault();
    const moved = focusSiblingField(target, 1, e.currentTarget);
    if (!moved) {
      target.blur();
    }
    return;
  }

  // Explicit 'done' or 'go' closes keyboard and submits when a submit handler exists.
  if (hint === 'done' || hint === 'go') {
    e.preventDefault();
    target.blur();
    options.onSubmit?.();
    return;
  }

  // Default mobile fallback: if there is a next field inside the form, advance to it instead
  // of prematurely triggering form validation errors.
  const moved = focusSiblingField(target, 1, e.currentTarget);
  if (moved) {
    e.preventDefault();
  }
}
