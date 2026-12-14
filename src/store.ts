/**
 * Flüchtiger Zustand der Planung: existiert nur im Arbeitsspeicher dieses
 * Tabs. Jede Änderung legt einen Undo-Schritt an (maximal 30).
 */
import { empty, reconcile, type Plan } from './model'

const MAX_UNDO = 30

export const store = {
  plan: empty(),
  history: [] as Plan[],
  /** Ungespeicherte Änderungen vorhanden (für die Warnung beim Schließen). */
  dirty: false
}

let onRender: () => void = () => {}

/** Wird nach jeder Änderung aufgerufen, um die Oberfläche neu zu zeichnen. */
export function setRenderer(fn: () => void) {
  onRender = fn
}

export const render = () => onRender()

/** Ändert die Planung rückgängig-fähig; `fn` darf `store.plan` ersetzen. */
export function change(fn: () => void) {
  store.history.push(structuredClone(store.plan))
  if (store.history.length > MAX_UNDO) store.history.shift()
  fn()
  reconcile(store.plan)
  store.dirty = true
  render()
}

export function undo() {
  const previous = store.history.pop()
  if (!previous) return
  store.plan = previous
  store.dirty = true
  render()
}

/** Setzt alles auf den leeren Anfangszustand zurück. */
export function reset() {
  store.plan = empty()
  store.history = []
  store.dirty = false
}
