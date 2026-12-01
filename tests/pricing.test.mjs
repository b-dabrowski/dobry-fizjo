import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getPrices } from '../src/lib/pricing.ts'

const diagnosis = 'Diagnoza startowa'
const therapy = 'Sesja terapeutyczna'
const header = 'Usługa,Cena PLN'
const url = 'https://docs.google.com/spreadsheets/d/e/test/pub?gid=0&single=true&output=csv'
const defaults = { diagnosis: 250, therapy: 250 }
const csv = (...rows) => [header, ...rows].join('\n')
const fetchCsv = (body) => async () => new Response(body)

test('reads both prices and revalidates the fetch every five minutes', async () => {
  const prices = await getPrices(url, async (input, options) => {
    assert.equal(input, url)
    assert.equal(options.next.revalidate, 300)
    return new Response(csv(`${diagnosis},275`, `${therapy},310`))
  })
  assert.deepEqual(prices, { diagnosis: 275, therapy: 310 })
})

test('matches reordered rows with CSV quotes, BOM and Windows line endings', async () => {
  const body = `\uFEFF"Usługa","Cena PLN"\r\n"${therapy}","310"\r\n"${diagnosis}",275\r\n`
  assert.deepEqual(await getPrices(url, fetchCsv(body)), { diagnosis: 275, therapy: 310 })
})

test('uses both defaults for missing, unknown or duplicate services', async () => {
  for (const body of [
    csv(`${diagnosis},275`),
    csv(`${diagnosis},275`, 'Other,300'),
    csv(`${diagnosis},275`, `${diagnosis},300`, `${therapy},310`),
  ]) {
    assert.deepEqual(await getPrices(url, fetchCsv(body)), defaults)
  }
})

test('uses both defaults for invalid prices or malformed CSV', async () => {
  for (const price of ['', '0', '-1', '2.5', '2e2', '250 zł', '9007199254740992', '"275', '275,0']) {
    assert.deepEqual(await getPrices(url, fetchCsv(csv(`${diagnosis},${price}`, `${therapy},310`))), defaults)
  }
  assert.deepEqual(await getPrices(url, fetchCsv('<html>Unavailable</html>')), defaults)
})

test('uses both defaults without a URL or when the CSV is unavailable', async () => {
  let fetched = false
  assert.deepEqual(await getPrices('', async () => { fetched = true }), defaults)
  assert.equal(fetched, false)
  assert.deepEqual(await getPrices(url, async () => new Response('', { status: 503 })), defaults)
  assert.deepEqual(await getPrices(url, async () => { throw new Error('offline') }), defaults)
})
{"bytes_in":2266,"bytes_out":2266,"ratio":0,"basis":"inferred","token_count_basis":"unavailable","note":"engine unavailable; passthrough — run `caveman setup`"}
