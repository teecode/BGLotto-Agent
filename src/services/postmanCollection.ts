// A Postman collection (format v2.1, which Insomnia, Bruno and Hoppscotch import too) of every call in the
// documentation, made from the same catalogue so the two always agree. It logs in by itself with the apiKey and
// apiSecret variables, and passes ids from one call to the next (customerId, dailyGameId, ticketId…) so the calls
// can be sent top to bottom. The secret is never in the file: the agency types it into Postman.

import { PLACEHOLDER_KEY, type DocEndpoint, type DocGroup, type DocParam, type DocValue } from '@/services/agencyApiCatalog'

export const POSTMAN_SCHEMA = 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
export const POSTMAN_FILE_NAME = 'maxilotto-agency-api.postman_collection.json'

export interface PostmanOptions {
  baseUrl: string
  apiKey: string
  shopCode: string
  shopName: string
  tokenMinutes: number
}

interface PostmanVariable {
  key: string
  value: string
  type: 'string'
  description: string
}

interface PostmanQuery {
  key: string
  value: string
  disabled?: boolean
  description?: string
}

interface PostmanUrl {
  raw: string
  host: string[]
  path: string[]
  query?: PostmanQuery[]
}

interface PostmanRequest {
  method: string
  header: Array<{ key: string; value: string }>
  url: PostmanUrl
  description: string
  body?: { mode: 'raw'; raw: string; options: { raw: { language: 'json' } } }
  auth?: { type: 'noauth' }
}

interface PostmanScript {
  listen: 'prerequest' | 'test'
  script: { type: 'text/javascript'; exec: string[] }
}

export interface PostmanItem {
  name: string
  request: PostmanRequest
  event?: PostmanScript[]
  response: Array<{
    name: string
    originalRequest: PostmanRequest
    status: string
    code: number
    _postman_previewlanguage: 'json'
    header: Array<{ key: string; value: string }>
    body: string
  }>
}

export interface PostmanFolder {
  name: string
  description: string
  item: PostmanItem[]
}

export interface PostmanCollection {
  info: { _postman_id: string; name: string; description: string; schema: string }
  auth: { type: 'bearer'; bearer: Array<{ key: string; value: string; type: 'string' }> }
  event: PostmanScript[]
  variable: PostmanVariable[]
  item: PostmanFolder[]
}

const variable = (key: string, value: string, description: string): PostmanVariable => ({ key, value, type: 'string', description })

/** A path's {id} placeholders, as the collection variables the earlier calls fill in */
const PATH_VARIABLES: Array<[RegExp, string]> = [
  [/^\/customers\/\{id\}/, '/customers/{{customerId}}'],
  [/^\/tickets\/\{id\}/, '/tickets/{{ticketId}}'],
  [/^\/bookings\/\{code\}/, '/bookings/{{bookingCode}}'],
  [/^\/payouts\/\{id\}/, '/payouts/{{payoutId}}'],
  [/^\/webhooks\/events\/\{id\}/, '/webhooks/events/{{eventId}}']
]

export const postmanPath = (path: string) => PATH_VARIABLES.reduce((p, [from, to]) => p.replace(from, to), path)

// Logs in before a call when there is no token yet or it runs out within a minute. Postman waits for
// pm.sendRequest to finish before it sends the call, so the call goes out with the new token. Every script runs in
// a function of its own: Postman's sandbox has globals (data, for one) that a top-level let would clash with.
const AUTO_LOGIN = [
  "// Logs in for you: fill in apiKey and apiSecret on the collection's Variables tab.",
  '(function () {',
  "  if (/\\/login$/.test(pm.request.url.getPath())) return",
  "  const apiKey = pm.variables.get('apiKey')",
  "  const apiSecret = pm.variables.get('apiSecret')",
  "  const token = pm.variables.get('accessToken')",
  "  const expiresAt = Number(pm.variables.get('accessTokenExpiresAt') || 0)",
  '  if (!apiKey || !apiSecret || (token && Date.now() < expiresAt - 60000)) return',
  '  pm.sendRequest({',
  "    url: pm.variables.get('baseUrl') + '/login',",
  "    method: 'POST',",
  "    header: { 'Content-Type': 'application/json' },",
  "    body: { mode: 'raw', raw: JSON.stringify({ apiKey: apiKey, apiSecret: apiSecret }) }",
  '  }, function (err, res) {',
  '    if (err || res.code !== 200) {',
  "      console.warn('MaxiLotto login failed', err || res.text())",
  '      return',
  '    }',
  '    const login = res.json()',
  "    pm.collectionVariables.set('accessToken', login.accessToken)",
  "    pm.collectionVariables.set('accessTokenExpiresAt', String(Date.now() + login.expiresIn * 1000))",
  '  })',
  '})()'
]

const keep = (name: string, value: string) => `pm.collectionVariables.set('${name}', String(${value}))`

/** After a call: keep the ids the next calls need. `answer` is the answer's JSON, or null. */
const CAPTURE: Record<string, string[]> = {
  login: [
    'if (answer && answer.accessToken) {',
    `  ${keep('accessToken', 'answer.accessToken')}`,
    `  ${keep('accessTokenExpiresAt', 'Date.now() + answer.expiresIn * 1000')}`,
    '}'
  ],
  // 409 customer_exists names the customer already recorded, so sending it again still gives the id
  'customer-create': ['const id = answer && (answer.id || (answer.error && answer.error.customerId))', `if (id) ${keep('customerId', 'id')}`],
  'customer-list': [`if (answer && answer.data && answer.data.length && !Number(pm.collectionVariables.get('customerId'))) ${keep('customerId', 'answer.data[0].id')}`],
  'daily-games': [
    "const open = Array.isArray(answer) ? answer.find(function (d) { return d.isOpen && d.gameType === 'lotto' }) : null",
    `if (open) ${keep('dailyGameId', 'open.id')}`
  ],
  'daily-games-sureballs': [
    'const round = Array.isArray(answer) ? answer.find(function (d) { return d.isOpen }) : null',
    `if (round) ${keep('sureBallsRoundId', 'round.id')}`
  ],
  'ticket-place': [`if (answer && answer.ticketId) ${keep('ticketId', 'answer.ticketId')}`],
  'ticket-place-accumulator': [`if (answer && answer.ticketId) ${keep('ticketId', 'answer.ticketId')}`],
  'ticket-place-sureballs': [`if (answer && answer.ticketId) ${keep('ticketId', 'answer.ticketId')}`],
  'booking-place': [`if (answer && answer.ticketId) ${keep('ticketId', 'answer.ticketId')}`],
  'booking-create': [`if (answer && answer.bookingCode) ${keep('bookingCode', 'answer.bookingCode')}`],
  'payout-request': [`if (answer && answer.payoutId) ${keep('payoutId', 'answer.payoutId')}`],
  'events-list': [`if (answer && answer.data && answer.data.length) ${keep('eventId', 'answer.data[0].id')}`],
  'events-test': [`if (answer && answer.id) ${keep('eventId', 'answer.id')}`]
}

/** A capture script: the answer read safely, all inside a function */
const captureScript = (lines: string[]) => [
  '(function () {',
  '  let answer = null',
  '  try { answer = pm.response.json() } catch (e) { answer = null }',
  ...lines.map((l) => `  ${l}`),
  '})()'
]

// Sample values that become variables in Postman: a number with no quotes, so "{{customerId}}" is not a string
const NUMBER_VARIABLES: Record<string, string> = { customerId: 'customerId', dailyGameId: 'dailyGameId' }

/** The sample body, with ids from the earlier calls and a new reference each time it is sent */
export function postmanBody(e: DocEndpoint): string | undefined {
  if (!e.body) return undefined
  const marks = new Map<string, string>()
  const mark = (raw: string) => {
    const token = `__postman_${marks.size}__`
    marks.set(`"${token}"`, raw)
    return token
  }

  const body: Record<string, unknown> = { ...e.body }
  if (e.id === 'login') {
    body.apiKey = mark('"{{apiKey}}"')
    body.apiSecret = mark('"{{apiSecret}}"')
  }
  if (e.id === 'customer-create') {
    // a clearly-marked test customer: sending it again answers customer_exists with the same id
    Object.assign(body, { firstName: 'Test', lastName: 'Customer', email: 'test.customer@example.com', externalReference: 'POSTMAN-TEST' })
    delete body.phone
  }
  if (e.id === 'payout-request') body.amount = 1000
  for (const [field, name] of Object.entries(NUMBER_VARIABLES)) {
    if (field in body) body[field] = mark(`{{${e.id === 'ticket-place-sureballs' && field === 'dailyGameId' ? 'sureBallsRoundId' : name}}}`)
  }
  if (typeof body.reference === 'string') {
    const prefix = body.reference.split('-')[0] || 'ref'
    body.reference = mark(`"${prefix}-{{$guid}}"`)
  }

  let raw = JSON.stringify(body, null, 2)
  for (const [token, value] of marks) raw = raw.split(token).join(value)
  return raw
}

const escapeCell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')

const valuesText = (values?: DocValue[]) =>
  values?.length
    ? ' ' + values.map((v) => `\`${v.value}\`${v.isDefault ? ' (default)' : ''}${v.about ? `: ${v.about}` : ''}`).join(' · ')
    : ''

/** The request's description, in Markdown (Postman shows it beside the request) */
export function postmanDescription(e: DocEndpoint): string {
  const parts: string[] = [e.about]
  if (e.money) parts.push(`> **Real money:** ${e.money}`)
  if (e.notes?.length) parts.push(e.notes.map((n) => `- ${n}`).join('\n'))
  if (e.params?.length) {
    parts.push(
      [
        '| Field | Where | Required | Meaning |',
        '| --- | --- | --- | --- |',
        ...e.params.map((p) => `| \`${p.name}\` | ${p.in} | ${p.required ? 'yes' : 'no'} | ${escapeCell(p.about + valuesText(p.values))} |`)
      ].join('\n')
    )
  }
  if (e.fields?.length) {
    parts.push(['**In the answer**', '', ...e.fields.map((f) => `- \`${f.name}\`: ${f.about}${valuesText(f.values)}`)].join('\n'))
  }
  if (e.errors?.length) parts.push(`**Errors you may get:** ${e.errors.map((c) => `\`${c}\``).join(', ')}`)
  return parts.join('\n\n')
}

/** The query string: the sample's own values switched on, the other query fields there but switched off */
export function postmanQuery(e: DocEndpoint): PostmanQuery[] {
  const given = (e.query ?? '')
    .split('&')
    .filter(Boolean)
    .map((pair) => {
      const at = pair.indexOf('=')
      return at < 0 ? { key: pair, value: '' } : { key: pair.slice(0, at), value: pair.slice(at + 1) }
    })
  const paramOf = (key: string): DocParam | undefined =>
    e.params?.find((p) => p.in === 'query' && p.name.split(',').some((n) => n.trim() === key))
  const out: PostmanQuery[] = given.map((q) => {
    const p = paramOf(q.key)
    return p ? { ...q, description: p.about + valuesText(p.values) } : q
  })
  for (const p of e.params ?? []) {
    if (p.in !== 'query') continue
    for (const key of p.name.split(',').map((n) => n.trim())) {
      if (given.some((q) => q.key === key)) continue
      const sample = p.values?.find((v) => !v.isDefault) ?? p.values?.[0]
      out.push({ key, value: sample?.value ?? '', disabled: true, description: p.about + valuesText(p.values) })
    }
  }
  return out
}

function postmanRequest(e: DocEndpoint): PostmanRequest {
  const path = postmanPath(e.path)
  const query = postmanQuery(e)
  const enabled = query.filter((q) => !q.disabled)
  const body = postmanBody(e)
  const request: PostmanRequest = {
    method: e.method,
    header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    url: {
      raw: `{{baseUrl}}${path}${enabled.length ? `?${enabled.map((q) => `${q.key}=${q.value}`).join('&')}` : ''}`,
      host: ['{{baseUrl}}'],
      path: path.split('/').filter(Boolean),
      ...(query.length ? { query } : {})
    },
    description: postmanDescription(e)
  }
  if (body) request.body = { mode: 'raw', raw: body, options: { raw: { language: 'json' } } }
  if (e.id === 'login') request.auth = { type: 'noauth' }
  return request
}

const statusOf = (status: string) => {
  const code = Number.parseInt(status, 10) || 200
  return { code, text: status.replace(/^\d+\s*/, '') || 'OK' }
}

function postmanItem(e: DocEndpoint): PostmanItem {
  const request = postmanRequest(e)
  const { code, text } = statusOf(e.status)
  const capture = CAPTURE[e.id]
  return {
    name: e.title,
    request,
    ...(capture ? { event: [{ listen: 'test' as const, script: { type: 'text/javascript' as const, exec: captureScript(capture) } }] } : {}),
    response: [
      {
        name: `Example: ${e.status}`,
        originalRequest: request,
        status: text,
        code,
        _postman_previewlanguage: 'json',
        header: [{ key: 'Content-Type', value: 'application/json; charset=utf-8' }],
        body: JSON.stringify(e.response, null, 2)
      }
    ]
  }
}

const newId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16))

export function buildPostmanCollection(groups: DocGroup[], o: PostmanOptions): PostmanCollection {
  const apiKey = o.apiKey === PLACEHOLDER_KEY ? '' : o.apiKey
  const description = [
    `Every call of the MaxiLotto agency API for ${o.shopName} (${o.shopCode}), with sample bodies and example answers.`,
    '**Start here**',
    [
      `1. Open this collection's **Variables** tab and put your API secret in \`apiSecret\`${apiKey ? '' : ', and your key id (`mxk_…`) in `apiKey`'}. The secret is shown once, when the key is made on the Keys & Webhook tab; it is not in this file.`,
      `2. Send any request. The collection logs in by itself and keeps the token (it lasts ${o.tokenMinutes} minutes), so there is no need to send **Get an access token** first.`,
      "3. Send the requests from the top. Each one keeps the ids the next ones need: `customerId`, `dailyGameId`, `sureBallsRoundId`, `ticketId`, `bookingCode`, `payoutId` and `eventId`. You can also type your own into the Variables tab."
    ].join('\n'),
    '**Real money.** There is no test mode: placing a ticket or a booking charges your agency wallet, and a withdrawal pays out to your bank. Those requests say so. Do not run the whole collection with the Collection Runner unless that is what you want.',
    'References are new on every send (`{{$guid}}`), so sending a ticket twice places two tickets. To see a retry return the first ticket instead, put a fixed reference in the body and send it twice.'
  ].join('\n\n')

  return {
    info: { _postman_id: newId(), name: 'MaxiLotto Agency API', description, schema: POSTMAN_SCHEMA },
    auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }] },
    event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: AUTO_LOGIN } }],
    variable: [
      variable('baseUrl', o.baseUrl, 'The API address.'),
      variable('apiKey', apiKey, 'Your key id (mxk_…), from the Keys & Webhook tab.'),
      variable('apiSecret', '', 'Your API secret (mxs_…). Shown once when the key was made; never shared with anyone.'),
      variable('accessToken', '', 'Filled in by the collection when it logs in.'),
      variable('accessTokenExpiresAt', '', 'When the token runs out (milliseconds). Filled in by the collection.'),
      // ids start at 0, so a call sent before its id is known gets a clear error (invalid_customer…), not broken JSON
      variable('customerId', '0', 'Filled in by Record a customer.'),
      variable('dailyGameId', '0', "Filled in by Today's draws: the first open 5/90 draw."),
      variable('sureBallsRoundId', '0', 'Filled in by The Sure Balls round open now.'),
      variable('ticketId', '0', 'Filled in when a ticket is placed.'),
      variable('bookingCode', '00000000', 'Filled in by Book a bet.'),
      variable('payoutId', '0', 'Filled in by Withdraw to your bank.'),
      variable('eventId', '0', 'Filled in by List events and Send yourself a test notification.')
    ],
    item: groups.map((g) => ({ name: g.title, description: g.about, item: g.endpoints.map(postmanItem) }))
  }
}

/** Builds the collection and saves it as a file in the browser */
export function downloadPostmanCollection(groups: DocGroup[], o: PostmanOptions) {
  const json = JSON.stringify(buildPostmanCollection(groups, o), null, 2)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = POSTMAN_FILE_NAME
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
