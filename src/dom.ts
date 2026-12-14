/** Kleine DOM-Helfer, Ansichtswechsel und Hinweismeldung. */

/** Element per ID; fehlende IDs im Markup sind ein Programmierfehler. */
export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw Error(`#${id} fehlt im Markup`)
  return node as T
}

export const input = (id: string) => $<HTMLInputElement>(id)
export const select = (id: string) => $<HTMLSelectElement>(id)
export const dialog = (id: string) => $<HTMLDialogElement>(id)

/** Erzeugt ein Element; Text immer als textContent, nie als HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = '',
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text !== undefined) node.textContent = text
  return node
}

export function option(value: string, text: string) {
  const node = el('option', '', text)
  node.value = value
  return node
}

let toastTimer = 0
export function toast(text: string) {
  $('toast').textContent = text
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => ($('toast').textContent = ''), 5500)
}

export type View = 'work' | 'preview' | 'map'

/** Zeigt Planung, Vorschau oder Karte; die Kopfzeile nur bei der Planung. */
export function view(which: View) {
  $('workspace').hidden = which !== 'work'
  document.querySelector<HTMLElement>('.top')!.hidden = which !== 'work'
  $('presentation').hidden = which !== 'preview'
  $('mapView').hidden = which !== 'map'
  window.scrollTo(0, 0)
}
