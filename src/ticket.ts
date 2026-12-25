// SPDX-FileCopyrightText: 2026 1665740435-Mantou
// SPDX-License-Identifier: MIT
/** The same field grammar is used in the local UI and in the pipe checker. */
export function fieldNames(deliver: string) {
  const labels = deliver.split(/[,;，；、\r\n]+/u).map(name => name.trim()).filter(Boolean)
  return [...new Set(labels)]
}

export function checkReply(deliver: string, reply: string) {
  const names = fieldNames(deliver)
  const requested = new Set(names)
  const values = new Map<string, string[]>()
  let active: string[] | undefined
  for (const line of reply.split(/\r?\n/)) {
    const header = line.match(/^\s*([^:：]+)[:：]\s*(.*)$/u)
    const name = header?.[1].trim()
    if (header && name && requested.has(name)) {
      active = values.get(name) ?? []
      values.set(name, active)
      active.push(header[2])
    } else {
      active?.push(line)
    }
  }
  return names.map(name => ({name, text: values.get(name)?.join('\n').trim() ?? ''}))
}
