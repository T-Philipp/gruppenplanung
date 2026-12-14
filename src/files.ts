/**
 * Import (Dateiauswahl oder JSON ins Fenster ziehen) und Speichern als
 * lokaler JSON-Download. Es wird nichts im Browser gespeichert.
 */
import { $, dialog, el, input, toast, view } from './dom'
import { clearEditor } from './editor'
import { closeOverview } from './mapview'
import { parsePlan } from './model'
import { change, store } from './store'

const MAX_BYTES = 10 * 1024 * 1024
/** Nur der zuletzt gestartete Import darf die Planung ersetzen. */
let importSequence = 0
let dragDepth = 0

const importNotice = () =>
  store.plan.families.length || store.dirty
    ? 'Der Import ersetzt die aktuelle Planung. Vorher bei Bedarf speichern.'
    : 'JSON-Datei hierher ziehen oder über „Importieren“ auswählen.'

async function importFile(file: File | undefined, dropped = false) {
  const sequence = ++importSequence
  try {
    if (!file) throw Error('Bitte eine Datei wählen.')
    if (!file.name.toLowerCase().endsWith('.json'))
      throw Error(
        dropped
          ? 'Bitte eine JSON-Datei ablegen.'
          : 'Bitte eine JSON-Datei wählen.'
      )
    if (file.size > MAX_BYTES) throw Error('Datei zu groß (maximal 10 MB).')
    const incoming = parsePlan(JSON.parse(await file.text()))
    if (sequence !== importSequence) return
    closeOverview()
    document
      .querySelectorAll('dialog[open]')
      .forEach((d) => (d as HTMLDialogElement).close())
    clearEditor()
    input('search').value = ''
    view('work')
    change(() => (store.plan = incoming))
    input('file').value = ''
    toast('Planung importiert. Bei Bedarf mit „Rückgängig“ zurücksetzen.')
  } catch (error) {
    if (sequence === importSequence) toast((error as Error).message)
  }
}

function save() {
  const blob = new Blob([JSON.stringify(store.plan, null, 2)], {
    type: 'application/json'
  })
  const url = URL.createObjectURL(blob)
  const a = el('a')
  a.href = url
  a.download = `gruppenplanung-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  store.dirty = false
  toast('Datei zum Download übergeben. Bitte lokal aufbewahren.')
}

const hasFiles = (e: DragEvent) =>
  Array.from(e.dataTransfer?.types || []).includes('Files')

function hideFileDrop() {
  dragDepth = 0
  $('fileDrop').hidden = true
}

/** Dateien überall im Fenster annehmen – getrennt vom Ziehen der Familienkarten. */
function setupFileDrop() {
  document.addEventListener(
    'dragenter',
    (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      dragDepth++
      $('fileDropNotice').textContent = importNotice()
      $('fileDrop').hidden = false
    },
    true
  )
  document.addEventListener(
    'dragover',
    (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      e.stopPropagation()
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
    },
    true
  )
  document.addEventListener(
    'dragleave',
    (e) => {
      if (!hasFiles(e) && !dragDepth) return
      if (--dragDepth <= 0) hideFileDrop()
    },
    true
  )
  document.addEventListener(
    'drop',
    (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      e.stopPropagation()
      hideFileDrop()
      const files = e.dataTransfer?.files
      if (files?.length !== 1) {
        toast('Bitte genau eine JSON-Datei ablegen.')
        return
      }
      void importFile(files[0], true)
    },
    true
  )
  document.addEventListener('dragend', hideFileDrop)
  window.addEventListener('blur', hideFileDrop)
}

export function setupFiles() {
  $('import').onclick = () => {
    $('importNotice').textContent = importNotice()
    dialog('importDialog').showModal()
  }
  $('readFile').onclick = () => void importFile(input('file').files?.[0])
  $('save').onclick = save
  setupFileDrop()
}
