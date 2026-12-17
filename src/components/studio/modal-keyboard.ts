/** Native dialogs make the page inert, but browser keyboard settings differ:
 * Safari may skip non-input controls and Chrome may tab into browser chrome.
 * Own the complete modal sequence so all its controls remain reachable. */
export function wrapModalTab(event: KeyboardEvent, root: HTMLElement) {
  if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  const controls = [...root.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex]')]
    .filter(element => element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[inert]') && element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden')
  if (!controls.length) return
  const current = controls.findIndex(element => element === document.activeElement)
  const next = event.shiftKey
    ? (current <= 0 ? controls.length - 1 : current - 1)
    : (current + 1) % controls.length
  event.preventDefault()
  controls[next].focus()
}
