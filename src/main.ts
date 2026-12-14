import './style.css'
import './print.css'
import { renderBoard } from './board'
import { $, dialog, input, select, view } from './dom'
import { clearEditor, setupEditor } from './editor'
import { setupFiles } from './files'
import { closeOverview, setupMap } from './mapview'
import { renderPreview } from './preview'
import { change, reset, setRenderer, store, undo } from './store'

setRenderer(renderBoard)
setupEditor()
setupFiles()
setupMap()

$('search').oninput = renderBoard
$('undo').onclick = undo

$('groupCount').onchange = () => {
  const n = +select('groupCount').value
  const affected = store.plan.families.some((f) => +f.group > n)
  if (
    n < store.plan.groupCount &&
    affected &&
    !confirm(
      'Familien aus entfallenden Gruppen werden in den Pool verschoben. Fortfahren?'
    )
  ) {
    renderBoard()
    return
  }
  change(() => (store.plan.groupCount = n))
}

$('clear').onclick = () => {
  if (
    !confirm(
      'Alle Daten aus diesem Tab entfernen? Ungespeicherte Änderungen gehen verloren.'
    )
  )
    return
  reset()
  closeOverview()
  document.querySelectorAll('form').forEach((f) => f.reset())
  clearEditor()
  input('file').value = ''
  $('printGroups').replaceChildren()
  input('search').value = ''
  renderBoard()
}

// Vorschau und Druck
$('preview').onclick = () => {
  renderPreview()
  view('preview')
}
$('back').onclick = () => view('work')
$('print').onclick = () => window.print()
window.addEventListener('beforeprint', renderPreview)

// Dialoge: „×“/„Abbrechen“, Escape und Klick neben den Dialog schließen ihn.
// Nur wenn die Geste außerhalb beginnt und endet – nicht nach Ziehen aus einem Feld.
for (const d of document.querySelectorAll('dialog')) {
  let startedOutside = false
  const outside = (e: MouseEvent) => {
    const b = d.getBoundingClientRect()
    return (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
  }
  d.addEventListener('pointerdown', (e) => {
    startedOutside = e.target === d && outside(e)
  })
  d.addEventListener('click', (e) => {
    if (startedOutside && e.target === d && outside(e)) d.close()
    startedOutside = false
  })
  d.addEventListener('cancel', (e) => {
    e.preventDefault()
    e.stopPropagation()
    d.close()
  })
}
document.querySelectorAll<HTMLElement>('[data-close]').forEach((b) => {
  b.onclick = () => dialog(b.dataset.close ?? '').close()
})

// Escape außerhalb von Dialogen führt aus Vorschau und Karte zurück.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
    closeOverview()
    view('work')
  }
})

// Warnung vor ungespeicherten Änderungen (browserabhängig).
window.addEventListener('beforeunload', (e) => {
  if (!store.dirty) return
  e.preventDefault()
  e.returnValue = ''
})
// Aus dem Verlaufs-Cache wiederhergestellte Seiten neu laden: jeder Besuch startet leer.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})

renderBoard()
