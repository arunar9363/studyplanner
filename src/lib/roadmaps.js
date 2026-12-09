function readPlan(headings, title, length) {
  const heading = headings.find((element) => element.textContent.trim() === title)
  const next = heading?.nextElementSibling
  const note = next?.matches('p') ? next.textContent.trim() : ''
  const table = (note ? next.nextElementSibling : next)?.querySelector('table')
  const days = Array.from(table?.rows || []).slice(1).map(({ cells }) => ({
    number: Number(cells[0]?.textContent.trim()),
    focus: cells[1]?.textContent.trim(),
  }))

  if (days.length !== length || days.some((day, index) => day.number !== index + 1 || !day.focus)) {
    throw new Error('Incomplete handbook schedule: ' + title)
  }
  return { title, length, note, days }
}

export function readHandbookSchedule(source) {
  const document = new DOMParser().parseFromString(source, 'text/html')
  const headings = Array.from(document.querySelectorAll('#schedule > h3'))
  const routine = headings.find((heading) => heading.textContent.trim() === 'Daily routine')?.nextElementSibling
  return {
    full: readPlan(headings, '21-day plan', 21),
    short: readPlan(headings, 'Emergency 7-day plan', 7),
    routine: routine?.textContent.trim() || '',
  }
}
