// SPDX-FileCopyrightText: 2026 1665740435-Mantou
// SPDX-License-Identifier: MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {checkReply, fieldNames} from '../src/ticket.ts'

function run(file, payload) {
  const result = spawnSync(process.execPath, [file], {
    input: JSON.stringify(payload), encoding: 'utf8', timeout: 10000
  })
  assert.ifError(result.error)
  return result
}

test('phrases survive punctuation, repeated requests and line endings', () => {
  assert.deepEqual(fieldNames('Source time，Next steps;Source time\r\n备注、 '), ['Source time','Next steps','备注'])
  const rows = checkReply('Source time,Next steps,备注', 'Source time: 01:15\r\nangle B\r\n备注：虚构\nNext steps: ')
  assert.deepEqual(rows.map(v => v.text), ['01:15\nangle B', '', '虚构'])
})

test('ordinary prose cannot satisfy a label and object property names are valid', () => {
  const rows = checkReply('toString,constructor,__proto__', 'constructor text\n__proto__: ok')
  assert.deepEqual(rows.map(v => v.text), ['', '', 'ok'])
})

test('worker output is accepted by the standalone checker, with omissions visible', () => {
  const deliver = 'First draft,Materials required'
  for (const skip of [false,true]) {
    const worker = run('desktop/worker.cjs', {role:'grok',query:'Pitch',prior:[],context:'',final:false,deliver:fieldNames(deliver),skip})
    assert.equal(worker.status, 0, worker.stderr)
    const reply = worker.stdout.trim().split('\n').map(l => JSON.parse(l).chunk).join('')
    const checked = run('scripts/review.mjs', {deliver,reply})
    assert.equal(checked.status, skip ? 2 : 0, checked.stderr)
    assert.deepEqual(JSON.parse(checked.stdout).missing, skip ? ['Materials required'] : [])
  }
})

test('empty specifications and malformed worker packets fail', () => {
  assert.equal(run('scripts/review.mjs', {deliver:' , ',reply:''}).status,1)
  assert.equal(run('desktop/worker.cjs',{role:'other',query:'Pitch',prior:[]}).status,1)
})
