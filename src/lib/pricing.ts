export const pricingServices = {
  diagnosis: 'Diagnoza startowa',
  therapy: 'Sesja terapeutyczna',
} as const

const defaultPrices = { diagnosis: 250, therapy: 250 }
type Prices = typeof defaultPrices

function parsePrices(csv: string): Prices | undefined {
  // shortcut: the published range has fixed labels and integer values, use a CSV parser if it gains free-text fields
  const [header, ...rows] = csv.trim().split(/\r?\n/)
  if (!/^(?:Usługa|"Usługa"),(?:Cena PLN|"Cena PLN")$/.test(header) || rows.length !== 2) {
    return
  }

  const prices = new Map<string, number>()
  for (const row of rows) {
    const match = /^(?:"([^",]+)"|([^",]+)),(?:"(\d+)"|(\d+))$/.exec(row)
    if (!match) return

    const service = match[1] ?? match[2]
    const price = Number(match[3] ?? match[4])
    if (!Number.isSafeInteger(price) || price <= 0 || prices.has(service)) return

    prices.set(service, price)
  }

  const diagnosis = prices.get(pricingServices.diagnosis)
  const therapy = prices.get(pricingServices.therapy)
  if (diagnosis !== undefined && therapy !== undefined) return { diagnosis, therapy }
}

export async function getPrices(
  url = process.env.PRICING_SHEET_CSV_URL,
  fetchCsv = fetch,
): Promise<Prices> {
  if (!url) return defaultPrices

  try {
    const response = await fetchCsv(url, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    })
    if (response.ok) return parsePrices(await response.text()) ?? defaultPrices
  } catch {
    return defaultPrices
  }

  return defaultPrices
}
{"bytes_in":1549,"bytes_out":1549,"ratio":0,"basis":"inferred","token_count_basis":"unavailable","note":"engine unavailable; passthrough — run `caveman setup`"}
