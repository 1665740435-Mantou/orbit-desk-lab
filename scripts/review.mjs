// SPDX-FileCopyrightText: 2026 1665740435-Mantou
// SPDX-License-Identifier: MIT
import {readFileSync} from 'node:fs'
import {checkReply} from '../src/ticket.ts'

try {
  const raw = readFileSync(process.argv[2] ?? 0, 'utf8')
  const {deliver, reply} = JSON.parse(raw.replace(/^\uFEFF/, ''))
  if (typeof deliver !== 'string' || typeof reply !== 'string') throw Error('Expected deliver and reply strings')
  const fields = checkReply(deliver, reply)
  if (!fields.length) throw Error('Specify at least one field')
  const missing = fields.filter(row => !row.text).map(row => row.name)
  console.log(JSON.stringify({fields, missing}, null, 2))
  if (missing.length) process.exitCode = 2
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
