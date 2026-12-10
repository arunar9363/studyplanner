const languageLabels = {
  bash: 'Bash', css: 'CSS', dockerfile: 'Dockerfile', html: 'HTML', java: 'Java', javascript: 'JavaScript',
  js: 'JavaScript', json: 'JSON', jsx: 'JSX', python: 'Python', py: 'Python', sql: 'SQL',
  ts: 'TypeScript', tsx: 'TSX', typescript: 'TypeScript', xml: 'XML', yaml: 'YAML', yml: 'YAML',
}

export function handbookCodeLabel(className) {
  const language = /(?:^|\s)language-([\w+-]+)/i.exec(className ?? '')?.[1].toLowerCase()
  if (!language || ['plain', 'text', 'txt'].includes(language)) return 'Code example'
  return languageLabels[language] ?? language.charAt(0).toUpperCase() + language.slice(1)
}
