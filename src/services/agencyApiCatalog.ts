// Every call of the agency partner API (api/integration/v1), with its fields, a sample request and answer, and the
// errors it can give. The Documentation tab draws from this, and so does the Postman collection, so the two never
// disagree. Text between backticks is shown as code: field names, values, paths and error codes.

import type { ShopApiAccessView } from '@/services/apiAccess'

/** One accepted value of a field: shown as code, the default marked */
export interface DocValue {
  value: string
  about?: string
  isDefault?: boolean
}

export interface DocParam {
  name: string
  in: 'body' | 'query' | 'path'
  required?: boolean
  about: string
  values?: DocValue[]
}

/** A field of the answer, explained */
export interface DocField {
  name: string
  about: string
  values?: DocValue[]
}

export interface DocEndpoint {
  id: string
  method: 'GET' | 'POST'
  path: string
  title: string
  about: string
  query?: string
  body?: Record<string, unknown>
  params?: DocParam[]
  fields?: DocField[]
  notes?: string[]
  /** Set on calls that charge or pay out real money */
  money?: string
  status: string
  response: unknown
  errors?: string[]
}

export interface DocGroup {
  id: string
  title: string
  about: string
  endpoints: DocEndpoint[]
}

export interface DocTerm {
  term: string
  field: string
  about: string
}

export const PLACEHOLDER_KEY = 'mxk_your_key_id'

/** The agency's active key id, or a placeholder */
export const activeKeyId = (view: ShopApiAccessView) => view.keys.find((k) => k.active)?.keyId ?? PLACEHOLDER_KEY

/** The words this API uses, each with the field it shows up as */
export const API_TERMS: DocTerm[] = [
  {
    term: 'Draw',
    field: 'dailyGameId',
    about: 'One game on one day, such as Lucky Tuesday on 21 December, or one Sure Balls round. Every ticket is on one draw. `GET /daily-games` lists them; its `id` is the `dailyGameId`.'
  },
  {
    term: 'Bet type',
    field: 'betTypeId',
    about: 'What is being bet on: PERM 2, first ball high, the Sure Balls main game… `GET /bet-types` lists them with how many numbers each takes and its stake limits.'
  },
  {
    term: 'Line',
    field: 'stakePerLine',
    about: 'One combination of the customer\'s numbers. PERM 2 on 12, 34 and 71 is 3 lines (12-34, 12-71, 34-71), so ₦100 a line costs ₦300.'
  },
  {
    term: 'Draw set',
    field: 'drawSet',
    about: 'Which drawn numbers a bet plays on: the 5 `winning` numbers, the 5 `machine` numbers, or `double` (half the stake on each).'
  },
  {
    term: 'Single ticket',
    field: 'type: single',
    about: 'Bets with numbers. Each bet wins or loses on its own.'
  },
  {
    term: 'Accumulator',
    field: 'type: accumulator',
    about: 'Two or more selections (first ball high, sum low…) and one stake. It pays only when every selection wins.'
  },
  {
    term: 'Sure Balls',
    field: 'gameType: sureballs',
    about: 'MaxiLotto\'s 6/48 game: a round every few minutes, 35 of 48 balls drawn in order. Single tickets only.'
  },
  {
    term: 'Reference',
    field: 'reference',
    about: 'Your own id for a ticket, booking or withdrawal. Sending the same one again returns the first result, so a retry never charges twice.'
  },
  {
    term: 'Booking code',
    field: 'bookingCode',
    about: 'An 8-digit code for a ticket saved without paying. It can be paid at any agency counter or placed through the API.'
  },
  {
    term: 'Wallet and credit',
    field: 'balance, creditLimit',
    about: 'Your agency wallet pays every stake. The credit limit lets it go below zero by up to that amount.'
  },
  {
    term: 'Commission',
    field: 'commission',
    about: 'Your share of each stake, paid into your wallet when the ticket is placed and taken back if it is cancelled.'
  },
  {
    term: 'Webhook',
    field: 'X-MaxiLotto-Event',
    about: 'A POST that MaxiLotto sends your server when something happens: a ticket wins, a withdrawal is paid…'
  }
]

const statusValues: DocValue[] = [
  { value: 'pending', about: 'Not settled yet.' },
  { value: 'won', about: 'At least one bet won.' },
  { value: 'lost', about: 'Settled and nothing won.' },
  { value: 'cancelled', about: 'Cancelled: the stake came back.' }
]

const pageParams: DocParam = { name: 'page, pageSize', in: 'query', about: '`page` starts at 1; `pageSize` is up to 100 (default 25).' }
const dateParams: DocParam = { name: 'from, to', in: 'query', about: 'Dates such as `2026-12-21`, Nigeria time. The last 30 days when left out; at most 92 days.' }

export function apiDocGroups(view: ShopApiAccessView): DocGroup[] {
  const perms = view.permissions
  const key = activeKeyId(view)

  const customerRef = { id: 7781, externalReference: 'CUST-10045', name: 'Ada Obi' }
  const customer = {
    id: 7781,
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada.obi@example.com',
    phone: '2348031234567',
    externalReference: 'CUST-10045',
    status: 'active',
    createdAt: '2026-12-21T13:58:02+01:00',
    updatedAt: '2026-12-21T13:58:02+01:00'
  }
  const totals = { tickets: 14, staked: 21000, won: 24000, commission: 3150, net: -3000, lastPlayedAt: '2026-12-21T14:02:11+01:00' }
  // Commission in the samples is worked out from this agency's own rates, rounded down to the kobo as the API pays it
  const kobo = (n: number) => Math.floor(Math.round(n * 1000) / 10) / 100
  const commissionOn = (stake: number, percent: number | null | undefined) => kobo((stake * (percent ?? 10)) / 100)
  const singleCommission = commissionOn(1000, view.commissions.lotto590Percent)
  const accumulatorCommission = commissionOn(1000, view.commissions.accumulatorPercent)
  const sureBallsCommission = commissionOn(1500, view.commissions.sureBallsPercent)
  const ticket = {
    ticketId: 918273,
    reference: 'order-10045',
    dailyGameId: 5120,
    game: 'Lucky Tuesday',
    gameType: 'lotto',
    drawDate: '2026-12-21',
    roundCode: null,
    jackpotCode: null,
    jackpotWonAmount: null,
    type: 'single',
    status: 'pending',
    stake: 1000,
    possibleWin: 240000,
    wonAmount: 0,
    paid: false,
    placedAt: '2026-12-21T14:02:11+01:00',
    settledAt: null,
    customer: customerRef,
    commission: singleCommission,
    commissionReversed: 0,
    bets: [{ betTypeId: 2, betType: 'PERM 2', numbers: [12, 34, 71], againstNumbers: null, drawSet: 'winning', lines: 3, stakePerLine: 333.33, stake: 1000, possibleWin: 240000, wonAmount: 0, status: 'pending' }],
    result: null,
    balanceAfter: 145000 - 1000 + singleCommission,
    refund: null
  }
  const page = <T>(data: T[]) => ({ data, page: 1, pageSize: 25, total: data.length, hasMore: false })
  const accumulatorTicket = {
    ...ticket,
    ticketId: 918280,
    reference: 'order-10051',
    type: 'accumulator',
    possibleWin: 8550,
    bets: [
      { betTypeId: 101, betType: 'FB_HI', numbers: [], againstNumbers: null, drawSet: 'winning', lines: 1, stakePerLine: 1000, stake: 1000, possibleWin: 1900, wonAmount: 0, status: 'pending' },
      { betTypeId: 103, betType: 'SUM_HI', numbers: [], againstNumbers: null, drawSet: 'winning', lines: 1, stakePerLine: 1000, stake: 1000, possibleWin: 1800, wonAmount: 0, status: 'pending' },
      { betTypeId: 107, betType: 'COL_RED', numbers: [], againstNumbers: null, drawSet: 'machine', lines: 1, stakePerLine: 1000, stake: 1000, possibleWin: 2500, wonAmount: 0, status: 'pending' }
    ],
    commission: accumulatorCommission,
    balanceAfter: 145000 - 1000 + accumulatorCommission
  }
  const booking = {
    bookingCode: '10482214',
    bookedAt: '2026-12-21T13:40:05+01:00',
    bookedDailyGameId: 5120,
    dailyGameId: 5120,
    game: 'Lucky Tuesday',
    gameType: 'lotto',
    drawDate: '2026-12-21',
    roundCode: null,
    closesAt: '2026-12-21T19:45:00+01:00',
    canPlace: true,
    type: 'single',
    stake: 300,
    possibleWin: 72000,
    bets: [{ betTypeId: 2, betType: 'PERM 2', numbers: [12, 34, 71], againstNumbers: null, drawSet: 'winning', lines: 3, stakePerLine: 100, stake: 300 }]
  }
  const bookedTicketCommission = commissionOn(300, view.commissions.lotto590Percent)
  const sureBallsMain = { id: 301, name: '6', code: 'SB', description: 'Sure Balls 6/48', gameType: 'sureballs', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 6, maxNumbers: 10, needsAgainstNumbers: false, winFactor: 10000, minStake: 50, maxStake: 500, stakeLimitPer: 'line' }
  const sureBallsSide = { id: 311, name: 'F5U', code: 'SB_F5_UNDER', description: 'First 5 sum under 122.5', gameType: 'sureballs', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 0, maxNumbers: 0, needsAgainstNumbers: false, winFactor: 1.86, minStake: 50, maxStake: 500, stakeLimitPer: 'line' }
  const lottoDraw = { id: 5120, gameId: 12, name: 'Lucky Tuesday', gameType: 'lotto', drawDate: '2026-12-21', roundCode: null, opensAt: '2026-12-21T08:00:00+01:00', closesAt: '2026-12-21T19:45:00+01:00', isOpen: true, machineNumbersAllowed: true, accumulatorAllowed: true }
  const closedDraw = { id: 5117, gameId: 9, name: 'Tuesday Morning', gameType: 'lotto', drawDate: '2026-12-21', roundCode: null, opensAt: '2026-12-21T06:00:00+01:00', closesAt: '2026-12-21T10:45:00+01:00', isOpen: false, machineNumbersAllowed: true, accumulatorAllowed: false }
  const sureBallsRound = { id: 88412, gameId: 99, name: 'SURE BALLS', gameType: 'sureballs', drawDate: '2026-12-21', roundCode: 'SUREBALLS-21-12-2026-037', opensAt: '2026-12-21T14:00:00+01:00', closesAt: '2026-12-21T14:10:00+01:00', isOpen: true, machineNumbersAllowed: false, accumulatorAllowed: false }
  const sureBallsTicket = {
    ...ticket,
    ticketId: 918290,
    reference: 'order-10052',
    dailyGameId: sureBallsRound.id,
    game: 'SURE BALLS',
    gameType: 'sureballs',
    roundCode: sureBallsRound.roundCode,
    jackpotCode: '4821',
    jackpotWonAmount: 0,
    stake: 1500,
    possibleWin: 2000000,
    bets: [
      { betTypeId: 301, betType: '6', numbers: [3, 9, 14, 22, 27, 31, 40, 48], againstNumbers: null, drawSet: 'winning', lines: 28, stakePerLine: 50, stake: 1400, possibleWin: 2000000, wonAmount: 0, status: 'pending' },
      { betTypeId: 311, betType: 'F5U', numbers: [], againstNumbers: null, drawSet: 'winning', lines: 1, stakePerLine: 100, stake: 100, possibleWin: 186, wonAmount: 0, status: 'pending' }
    ],
    commission: sureBallsCommission,
    balanceAfter: 145000 - 1500 + sureBallsCommission
  }
  // 27, 31, 40 and 48 are not drawn, so no line of the main bet completes; the first five add up to 83, under 122.5
  const sureBallsResult = { winning: [17, 4, 33, 20, 9, 21, 18, 2, 29, 12, 45, 6, 38, 14, 30, 1, 25, 43, 11, 36, 19, 7, 46, 23, 34, 3, 28, 41, 15, 10, 39, 26, 5, 47, 22], machine: null, extra: [31, 8, 44, 16, 13], jackpotCode: '7310' }
  const payout = { payoutId: 33012, reference: 'wd-2026-12-21-1', amount: 250000, status: 'Payout requested', statusCode: 'PR', paid: false, requestedAt: '2026-12-21T10:15:00+01:00', bankName: 'Wema Bank', accountNumber: '0123456789' }
  const eventView = { id: 'evt_5f2c9a1b7d3e4f60a1b2c3d4', type: 'ticket.won', test: false, createdAt: '2026-12-21T21:40:00+01:00', status: 'delivered', attempts: 1, lastAttemptAt: '2026-12-21T21:40:01+01:00', lastStatusCode: 200, lastError: null, deliveredAt: '2026-12-21T21:40:01+01:00', nextAttemptAt: null, customerId: 7781, ticketId: 918273, resendCount: 0, lastResentAt: null, lastResentBy: null }

  const drawSetValues: DocValue[] = [
    { value: 'winning', about: 'The 5 winning numbers.', isDefault: true },
    { value: 'machine', about: 'The 5 machine numbers. Only on a draw with `machineNumbersAllowed: true`.' },
    { value: 'double', about: 'Half the stake on each set. Only on a draw with `machineNumbersAllowed: true`, and not on accumulators.' }
  ]
  const ticketTypeValues: DocValue[] = [
    { value: 'single', about: 'Bets with numbers, each paid on its own.', isDefault: true },
    { value: 'accumulator', about: 'One stake on 2 or more selections (see Place an accumulator).' }
  ]
  const customerParam: DocParam = { name: 'customerId', in: 'body', required: true, about: 'The customer\'s `id` from `POST /customers`.' }
  const referenceParam = (what: string): DocParam => ({ name: 'reference', in: 'body', required: true, about: `Your id for this ${what}: up to 64 letters, digits or \`- _ . :\`. Sending it again returns the first result.` })
  const ticketFields: DocField[] = [
    { name: 'ticketId', about: 'MaxiLotto\'s ticket number: use it with `GET /tickets/{id}`.' },
    { name: 'status', about: 'Where the ticket is now.', values: statusValues },
    { name: 'stake, possibleWin', about: 'What it cost, and the most it can pay.' },
    { name: 'commission', about: 'What your wallet earned on it (`commissionReversed` once cancelled).' },
    { name: 'balanceAfter', about: 'Your wallet after the stake and the commission.' },
    { name: 'bets[].lines', about: 'How many lines each bet came to.' }
  ]

  return [
    {
      id: 'auth',
      title: 'Signing in and your account',
      about: 'Every call except `POST /login` needs the header `Authorization: Bearer <accessToken>`. When a call answers `401 invalid_token`, log in again.',
      endpoints: [
        {
          id: 'login',
          method: 'POST',
          path: '/login',
          title: 'Get an access token',
          about: `Swap your API key and secret for an access token. It works for ${view.tokenMinutes} minutes.`,
          body: { apiKey: key, apiSecret: 'mxs_your_secret' },
          params: [
            { name: 'apiKey', in: 'body', required: true, about: 'Your key id (it starts with `mxk_`), from the Keys & Webhook tab.' },
            { name: 'apiSecret', in: 'body', required: true, about: 'The secret shown once when the key was made (it starts with `mxs_`). Lost it? Make a new key and revoke the old one.' }
          ],
          fields: [
            { name: 'accessToken', about: 'Send it as `Authorization: Bearer <accessToken>` on every other call.' },
            { name: 'expiresIn, expiresAt', about: 'Seconds the token lasts, and when it runs out.' }
          ],
          notes: ['Logins are limited per minute. Keep the token and reuse it until `expiresAt`, instead of logging in before every call.'],
          status: '200 OK',
          response: { accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…', tokenType: 'Bearer', expiresIn: view.tokenMinutes * 60, expiresAt: '2026-12-21T15:02:11+01:00', account: { shopId: view.shopId, shopCode: view.shopCode, shopName: view.shopName, principalAgentCustomerId: view.principalAgentCustomerId, principalAgentUsername: view.principalAgentUsername } },
          errors: ['invalid_credentials (401)', 'ip_not_allowed (403)', 'api_access_inactive (403)', 'rate_limited (429)']
        },
        {
          id: 'account',
          method: 'GET',
          path: '/account',
          title: 'Your agency, terms and money',
          about: 'Your commission rates, what MaxiLotto allows you (`permissions`) and your wallet, in one call. Good for a dashboard on your side.',
          status: '200 OK',
          response: { shopId: view.shopId, shopCode: view.shopCode, shopName: view.shopName, principalAgentUsername: view.principalAgentUsername, commissions: view.commissions, permissions: perms ?? {}, creditLimit: 25000, balance: 145000, creditUsed: 0, availableToPlay: 170000, withdrawable: 145000, stakedToday: 21000, commissionToday: 3150, virtualAccount: view.virtualAccount ?? { bank: 'Wema Bank', accountNumber: '9000112233' } }
        },
        {
          id: 'balance',
          method: 'GET',
          path: '/balance',
          title: 'Wallet balance',
          about: 'What your agency wallet holds now.',
          fields: [
            { name: 'balance', about: 'The wallet itself; below zero while you use your credit.' },
            { name: 'availableToPlay', about: 'What tickets can still use: `balance` plus `creditLimit`.' },
            { name: 'withdrawable', about: 'What `POST /payouts` can take (never below zero).' },
            { name: 'creditLimit, creditUsed', about: 'How far below zero the wallet may go, and how much of that is used.' }
          ],
          status: '200 OK',
          response: { currency: 'NGN', balance: 145000, withdrawable: 145000, creditLimit: 25000, creditUsed: 0, availableToPlay: 170000, asOf: '2026-12-21T14:05:00+01:00' }
        }
      ]
    },
    {
      id: 'customers',
      title: 'Your customers',
      about: 'Record each of your players once, then send their `id` as `customerId` with every ticket. MaxiLotto never contacts them, and webhooks name them only by `id` and your `externalReference`.',
      endpoints: [
        {
          id: 'customer-create',
          method: 'POST',
          path: '/customers',
          title: 'Record a customer',
          about: 'Email is unique within your agency. Recording an email again answers `409 customer_exists` with the existing id in `error.customerId`, so a retry is safe.',
          body: { firstName: 'Ada', lastName: 'Obi', email: 'ada.obi@example.com', phone: '08031234567', externalReference: 'CUST-10045' },
          params: [
            { name: 'firstName, lastName', in: 'body', required: true, about: 'Up to 100 characters each.' },
            { name: 'email', in: 'body', required: true, about: 'Unique within your agency, whatever the case of the letters.' },
            { name: 'phone', in: 'body', about: 'A Nigerian number in any usual form (`08031234567`, `+2348031234567`); stored as `234…`.' },
            { name: 'externalReference', in: 'body', about: 'Your own id for this customer (up to 100 characters), unique within your agency. Webhooks show it.' }
          ],
          status: '201 Created',
          response: customer,
          errors: ['invalid_customer', 'customer_exists (409)', 'reference_in_use (409)', 'permission_denied (403)']
        },
        {
          id: 'customer-list',
          method: 'GET',
          path: '/customers',
          title: 'List customers',
          about: 'Your customers, newest first.',
          query: 'search=ada&status=active&page=1&pageSize=25',
          params: [
            { name: 'search', in: 'query', about: 'Part of a name, email or `externalReference`.' },
            {
              name: 'status',
              in: 'query',
              about: 'Only customers in this state.',
              values: [
                { value: 'active', about: 'Can play.' },
                { value: 'blocked', about: 'MaxiLotto blocked them: their new tickets are refused.' }
              ]
            },
            pageParams
          ],
          status: '200 OK',
          response: page([customer])
        },
        {
          id: 'customer-email',
          method: 'GET',
          path: '/customers/by-email',
          title: 'Find a customer by email',
          about: 'Handy when your own records lost the MaxiLotto id.',
          query: 'email=ada.obi%40example.com',
          params: [{ name: 'email', in: 'query', required: true, about: 'The email, URL-encoded (`@` is `%40`).' }],
          status: '200 OK',
          response: customer,
          errors: ['customer_not_found (404)']
        },
        {
          id: 'customer-get',
          method: 'GET',
          path: '/customers/{id}',
          title: 'One customer with totals',
          about: 'One customer, with what they staked, won and earned you: for all time, or from `from` to `to`.',
          query: 'from=2026-12-01&to=2026-12-21',
          params: [
            { name: 'id', in: 'path', required: true, about: 'The customer\'s MaxiLotto `id`.' },
            { name: 'from, to', in: 'query', about: 'Dates such as `2026-12-01`, Nigeria time. Leave them out for all time.' }
          ],
          status: '200 OK',
          response: { ...customer, totals },
          errors: ['customer_not_found (404)']
        },
        {
          id: 'customer-update',
          method: 'POST',
          path: '/customers/{id}',
          title: 'Change a customer',
          about: 'Send only the fields that change. `email` and `externalReference` must stay unique within your agency.',
          body: { phone: '08099990000' },
          params: [
            { name: 'id', in: 'path', required: true, about: 'The customer\'s MaxiLotto `id`.' },
            { name: 'firstName, lastName, email, phone, externalReference', in: 'body', about: 'As on `POST /customers`; any you leave out stay as they are.' }
          ],
          status: '200 OK',
          response: { ...customer, phone: '2348099990000', updatedAt: '2026-12-21T15:10:00+01:00' },
          errors: ['customer_exists (409)', 'reference_in_use (409)', 'customer_not_found (404)']
        }
      ]
    },
    {
      id: 'games',
      title: 'Draws, bet types and game rules',
      about: 'Read these before building a ticket. Bet types and betting rules rarely change: cache them for a few minutes. Draws change through the day, and a new Sure Balls round opens every few minutes.',
      endpoints: [
        {
          id: 'daily-games',
          method: 'GET',
          path: '/daily-games',
          title: 'Today\'s draws',
          about: 'The same list the agency counters show: today\'s 5/90 draws, the open ones first. Put a draw\'s `id` on a ticket as `dailyGameId`, but only a draw with `isOpen: true`: the closed ones stay in the list, after the open ones, until the day is over. Once today\'s last draw has closed, the list is tomorrow\'s draws.',
          params: [
            {
              name: 'gameType',
              in: 'query',
              about: 'Which game\'s draws. Any other value is `invalid_request`.',
              values: [
                { value: 'lotto', about: 'Today\'s 5/90 draws: open ones first, then closed ones.', isDefault: true },
                { value: 'sureballs', about: 'The Sure Balls round open now: one item, or `[]` between rounds.' },
                { value: 'all', about: 'Both, open ones first.' }
              ]
            }
          ],
          fields: [
            { name: 'id', about: 'Send it as `dailyGameId`.' },
            { name: 'isOpen', about: 'Whether the draw takes tickets now. A ticket on a closed draw is refused with `game_closed`.' },
            { name: 'opensAt, closesAt', about: 'Tickets are taken until `closesAt`.' },
            { name: 'gameType', about: 'Which game it is.', values: [{ value: 'lotto', about: '5/90.' }, { value: 'sureballs', about: 'A Sure Balls round.' }] },
            { name: 'machineNumbersAllowed', about: 'Whether bets may use `drawSet` `machine` or `double`.' },
            { name: 'accumulatorAllowed', about: 'Whether an accumulator can be placed on it now (`false` once it has closed).' },
            { name: 'roundCode', about: 'Sure Balls only: the round\'s code, as printed on its tickets.' }
          ],
          status: '200 OK',
          response: [lottoDraw, closedDraw],
          errors: ['invalid_request (400)']
        },
        {
          id: 'daily-games-sureballs',
          method: 'GET',
          path: '/daily-games',
          title: 'The Sure Balls round open now',
          about: 'A list with the one Sure Balls round taking tickets now, or `[]` between rounds and while Sure Balls is off. A round lasts a few minutes and the next one has a new `id`, so read it again for each new ticket.',
          query: 'gameType=sureballs',
          status: '200 OK',
          response: [sureBallsRound],
          errors: ['invalid_request (400)']
        },
        {
          id: 'bet-types',
          method: 'GET',
          path: '/bet-types',
          title: 'Bet types',
          about: 'What a customer can bet on. Leave the filters out for every bet type.',
          query: 'gameType=lotto&ticketType=accumulator',
          params: [
            {
              name: 'gameType',
              in: 'query',
              about: 'Only the bet types of one game. Any other value is `invalid_request`.',
              values: [
                { value: 'lotto', about: '5/90 draws.' },
                { value: 'sureballs', about: 'Sure Balls rounds.' }
              ]
            },
            {
              name: 'ticketType',
              in: 'query',
              about: 'Only the bet types of one kind of ticket. Any other value is `invalid_request`.',
              values: [
                { value: 'single', about: 'Bets on a single ticket.' },
                { value: 'accumulator', about: 'Selections on an accumulator.' }
              ]
            }
          ],
          fields: [
            { name: 'id', about: 'Send it as `bets[].betTypeId`.' },
            { name: 'minNumbers, maxNumbers', about: 'How many `numbers` a bet of this type takes (`0`: none).' },
            { name: 'needsAgainstNumbers', about: 'The bet also needs `againstNumbers`.' },
            { name: 'minStake, maxStake', about: 'The stake limits, applied per `stakeLimitPer`.' },
            {
              name: 'stakeLimitPer',
              about: 'What the stake limits apply to.',
              values: [
                { value: 'bet', about: 'The bet\'s whole stake.' },
                { value: 'line', about: 'Each line (Sure Balls).' }
              ]
            },
            { name: 'group, groupMaxPicks', about: 'Accumulator selections: how many from this group one ticket may have.' },
            { name: 'winFactor', about: 'How many times its stake a winning line pays. An accumulator multiplies its selections\' factors; the Sure Balls main game pays by the paytable of `GET /sureballs`.' }
          ],
          status: '200 OK',
          response: [
            { id: 2, name: 'PERM 2', code: 'P2', description: 'Two of your numbers among the five drawn', gameType: 'lotto', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 2, maxNumbers: 10, needsAgainstNumbers: false, winFactor: 240, minStake: 10, maxStake: 100000, stakeLimitPer: 'bet' },
            { id: 101, name: 'FB_HI', code: 'FB_HI', description: 'First ball high', gameType: 'lotto', ticketType: 'accumulator', group: 'FIRST_BALL', groupMaxPicks: 1, minNumbers: 0, maxNumbers: 0, needsAgainstNumbers: false, winFactor: 1.9, minStake: 10, maxStake: 100000, stakeLimitPer: 'bet' },
            sureBallsMain,
            sureBallsSide
          ],
          errors: ['invalid_request (400)']
        },
        {
          id: 'betting-rules',
          method: 'GET',
          path: '/betting-rules',
          title: 'Betting rules',
          about: 'Every rule a ticket is checked against, in one call: the rules the agency counters apply, and the limits MaxiLotto set for your agency. Check a ticket against them before you send it, so your customer sees the reason at once.',
          notes: [
            '`playEnabled` is `false` while MaxiLotto has stopped all play; tickets are then refused with `play_disabled`.',
            '`ticket`: a ticket\'s total (`stakePerLine` × lines, over its bets) must be from `minTotal` to `maxTotal`, and each bet within its bet type\'s `minStake`–`maxStake`; otherwise `invalid_stake` or `invalid_ticket`. An accumulator\'s stake counts once, however many selections it has: ₦20,000 on 3 selections is a ₦20,000 ticket. `accumulatorStakeCountsPerSelection` is always `false` (it was `true` before 23 December 2026).',
            '`agency`: `canPlay`, and the most one ticket (`maxStakePerTicket`) and one day (`dailyStakeLimit`) of API tickets may cost (`null`: no limit). `leftToday` is what you can still stake through the API today.',
            '`lotto.drawSets`: `machine` and `double` only on a draw whose `machineNumbersAllowed` is `true`; `double` puts half the stake on each set of numbers and is not offered on accumulators.',
            '`accumulator.groups`: at most `maxPicks` selections from one group (`0`: none of them). A pick on the machine numbers counts toward its group like one on the winning numbers. Bet types in no group have no limit, and a selection can be on a ticket once per draw set.',
            '`sureBalls`: the booking limits (`GET /sureballs` also has the rounds, paytable and jackpot); `null` if Sure Balls is not offered.'
          ],
          status: '200 OK',
          response: {
            playEnabled: true,
            currency: 'NGN',
            ticket: { minTotal: 5, maxTotal: 50000, accumulatorStakeCountsPerSelection: false },
            agency: {
              canPlay: perms?.play ?? true,
              maxStakePerTicket: perms?.maxStakePerTicket ?? null,
              dailyStakeLimit: perms?.dailyStakeLimit ?? null,
              stakedToday: 21000,
              leftToday: perms?.dailyStakeLimit != null ? Math.max(0, perms.dailyStakeLimit - 21000) : null
            },
            lotto: {
              numbersFrom: 1,
              numbersTo: 90,
              repeatNumbersAllowed: false,
              drawSets: [
                { drawSet: 'winning', needsMachineNumbers: false, onAccumulators: true, splitsStake: false },
                { drawSet: 'machine', needsMachineNumbers: true, onAccumulators: true, splitsStake: false },
                { drawSet: 'double', needsMachineNumbers: true, onAccumulators: false, splitsStake: true }
              ]
            },
            accumulator: { enabled: true, minSelections: 2, repeatSelectionsAllowed: false, doubleChanceAllowed: false, machineSelectionsNeedMachineDraw: true, groups: [{ group: 'FIRST_BALL', maxPicks: 1, betTypeIds: [101, 102] }, { group: 'SUM', maxPicks: 1, betTypeIds: [103, 104] }, { group: 'PRIME', maxPicks: 0, betTypeIds: [106] }] },
            sureBalls: { enabled: true, numbersFrom: 1, numbersTo: 48, singlesOnly: true, minStakePerLine: 50, maxStakePerLine: 500, minTicketStake: 50, maxTicketStake: 50000, maxPayout: 2000000 }
          }
        },
        {
          id: 'sureballs',
          method: 'GET',
          path: '/sureballs',
          title: 'Sure Balls rules and rounds',
          about: '48 balls, 35 drawn in order, sometimes 5 extra balls; a round every few minutes through the day.',
          fields: [
            { name: 'currentRound', about: 'The round taking tickets now (`null` between rounds). Its `dailyGameId` goes on the ticket.' },
            { name: 'nextRound', about: 'The round after it.' },
            { name: 'paytable', about: 'What a main-game line pays, by the draw position (6 to 35) at which the last of its six numbers comes out.' },
            { name: 'markets', about: 'The Sure Balls entries of `GET /bet-types`.' },
            { name: 'jackpot', about: 'The pool, the smallest ticket that gets a `jackpotCode`, and how many digits the code has.' }
          ],
          status: '200 OK',
          response: { enabled: true, roundMinutes: 10, dayStartsAt: '05:00', dayEndsAt: '24:00', totalBalls: 48, drawnBalls: 35, minStakePerLine: 50, maxStakePerLine: 500, minTicketStake: 50, maxTicketStake: 50000, maxPayout: 2000000, paytable: [{ position: 6, multiplier: 10000 }, { position: 7, multiplier: 7500 }, { position: 35, multiplier: 1 }], markets: [sureBallsMain, sureBallsSide], jackpot: { pool: 125000, minTicketStake: 200, codeDigits: 4 }, currentRound: { dailyGameId: sureBallsRound.id, roundCode: sureBallsRound.roundCode, opensAt: sureBallsRound.opensAt, closesAt: sureBallsRound.closesAt, resultAt: '2026-12-21T14:10:40+01:00' }, nextRound: { dailyGameId: 88413, roundCode: 'SUREBALLS-21-12-2026-038', opensAt: '2026-12-21T14:10:00+01:00', closesAt: '2026-12-21T14:20:00+01:00', resultAt: '2026-12-21T14:20:40+01:00' } },
          errors: ['not_available (503)']
        }
      ]
    },
    {
      id: 'tickets',
      title: 'Tickets',
      about: 'Tickets are real: the stake comes out of your agency wallet (with your credit limit) and your commission goes in at once.',
      endpoints: [
        {
          id: 'ticket-place',
          method: 'POST',
          path: '/tickets',
          title: 'Place a ticket',
          about: 'Places a single ticket for one of your customers. Sending the same `reference` with the same ticket again returns the first ticket (`200`) instead of placing it twice, so retry freely after a timeout.',
          body: { reference: 'order-10045', customerId: 7781, dailyGameId: 5120, type: 'single', bets: [{ betTypeId: 2, numbers: [12, 34, 71], stakePerLine: 100, drawSet: 'winning' }] },
          params: [
            referenceParam('ticket'),
            customerParam,
            { name: 'dailyGameId', in: 'body', required: true, about: 'A draw\'s `id` from `GET /daily-games`: one with `isOpen: true`.' },
            { name: 'type', in: 'body', about: 'The kind of ticket. Sure Balls tickets are always `single`.', values: ticketTypeValues },
            { name: 'bets[].betTypeId', in: 'body', required: true, about: 'From `GET /bet-types`, with the same `gameType` as the draw.' },
            { name: 'bets[].numbers', in: 'body', about: 'The customer\'s numbers, each once. 5/90: `1`–`90`. Sure Balls: `1`–`48` (main game 6 to 10 numbers, exact first or last ball 1, other markets none).' },
            { name: 'bets[].againstNumbers', in: 'body', about: 'Only for bet types with `needsAgainstNumbers`; no number may be in both lists.' },
            { name: 'bets[].stakePerLine', in: 'body', required: true, about: 'Naira per line. The bet costs lines × `stakePerLine`: PERM 2 on 3 numbers is 3 lines, and the Sure Balls main game has a line per set of six, so 8 numbers are 28 lines. The whole ticket must come to ₦5–₦50,000.' },
            { name: 'bets[].drawSet', in: 'body', about: 'Which drawn numbers the bet plays on. Sure Balls has only `winning`.', values: drawSetValues }
          ],
          fields: ticketFields,
          money: 'Charges your agency wallet.',
          status: '201 Created',
          response: ticket,
          errors: ['customer_required', 'invalid_customer', 'customer_blocked (403)', 'game_closed', 'invalid_ticket', 'invalid_stake', 'invalid_numbers', 'invalid_bet_type', 'invalid_draw_set', 'stake_limit_exceeded', 'daily_limit_exceeded', 'insufficient_balance (402)', 'play_disabled (403)', 'reference_reused (409)', 'request_in_progress (409)', 'permission_denied (403)', 'ticket_failed (500)']
        },
        {
          id: 'ticket-place-accumulator',
          method: 'POST',
          path: '/tickets',
          title: 'Place an accumulator',
          about: 'One stake for the whole ticket, charged once, on at least 2 selections. It wins only when every selection wins, and pays the stake × the selections\' win factors multiplied together. The ids here are examples: take yours from `GET /bet-types?ticketType=accumulator`.',
          body: { reference: 'order-10051', customerId: 7781, dailyGameId: 5120, type: 'accumulator', stake: 1000, bets: [{ betTypeId: 101, drawSet: 'winning' }, { betTypeId: 103, drawSet: 'winning' }, { betTypeId: 107, drawSet: 'machine' }] },
          params: [
            referenceParam('ticket'),
            customerParam,
            { name: 'dailyGameId', in: 'body', required: true, about: 'A 5/90 draw with `isOpen: true` and `accumulatorAllowed: true`.' },
            { name: 'type', in: 'body', required: true, about: 'Send `accumulator`.' },
            { name: 'stake', in: 'body', required: true, about: 'Naira for the whole ticket, charged once.' },
            { name: 'bets[].betTypeId', in: 'body', required: true, about: 'A selection: a bet type with `ticketType` `accumulator`. Selections take no numbers.' },
            {
              name: 'bets[].drawSet',
              in: 'body',
              about: 'Which drawn numbers the selection plays on.',
              values: [
                { value: 'winning', about: 'The 5 winning numbers.', isDefault: true },
                { value: 'machine', about: 'The 5 machine numbers. Only on a draw with `machineNumbersAllowed: true`.' }
              ]
            }
          ],
          notes: [
            'The same selection twice on one draw set is refused with `duplicate_selection`; the same selection on `winning` and on `machine` is two selections.',
            'Too many picks from one group (`accumulator.groups` in `GET /betting-rules`) is refused with `selection_limit_exceeded`, naming the group.',
            'The stake counts once toward the ₦5–₦50,000 ticket total, however many selections, so any accumulator can be staked up to ₦50,000; more is refused with `invalid_stake`.',
            'While MaxiLotto has accumulators switched off, they are refused with `accumulator_disabled` and `GET /daily-games` shows `accumulatorAllowed: false`.'
          ],
          money: 'Charges your agency wallet.',
          status: '201 Created',
          response: accumulatorTicket,
          errors: ['duplicate_selection', 'selection_limit_exceeded', 'invalid_numbers', 'invalid_bet_type', 'invalid_draw_set', 'invalid_stake', 'accumulator_disabled (403)']
        },
        {
          id: 'ticket-place-sureballs',
          method: 'POST',
          path: '/tickets',
          title: 'Place a Sure Balls ticket',
          about: 'On the round open now (`GET /daily-games?gameType=sureballs`). Single tickets only, on one round. A ticket of at least the jackpot minimum gets a `jackpotCode`. The ids here are examples: take yours from `GET /bet-types?gameType=sureballs`.',
          body: { reference: 'order-10052', customerId: 7781, dailyGameId: sureBallsRound.id, bets: [{ betTypeId: 301, numbers: [3, 9, 14, 22, 27, 31, 40, 48], stakePerLine: 50 }, { betTypeId: 311, stakePerLine: 100 }] },
          params: [
            referenceParam('ticket'),
            customerParam,
            { name: 'dailyGameId', in: 'body', required: true, about: 'The `id` of the round open now.' },
            { name: 'bets[].betTypeId', in: 'body', required: true, about: 'A Sure Balls market from `GET /bet-types?gameType=sureballs`.' },
            { name: 'bets[].numbers', in: 'body', about: '`1`–`48`, each once: 6 to 10 for the main game, 1 for an exact first or last ball, none for the other markets.' },
            { name: 'bets[].stakePerLine', in: 'body', required: true, about: 'Naira per line, within the bet type\'s `minStake`–`maxStake`. The main game has a line per set of six numbers.' }
          ],
          notes: [
            'The whole ticket must be within `minTicketStake`–`maxTicketStake` of `GET /sureballs`.',
            'A round stops taking tickets at `closesAt`; one that has not opened yet, or Sure Balls switched off, answers `game_closed`.',
            'The result shows on `GET /tickets/{id}`, and `ticket.won` / `ticket.lost` are sent, only once the draw has played on screen, never before.'
          ],
          money: 'Charges your agency wallet.',
          status: '201 Created',
          response: sureBallsTicket,
          errors: ['game_closed', 'invalid_ticket', 'invalid_bet_type', 'invalid_numbers', 'invalid_draw_set', 'invalid_stake']
        },
        {
          id: 'ticket-list',
          method: 'GET',
          path: '/tickets',
          title: 'List tickets',
          about: 'Tickets placed through the API, newest first.',
          query: 'from=2026-12-21&to=2026-12-21&status=won&customerId=7781&page=1',
          params: [
            dateParams,
            { name: 'status', in: 'query', about: 'Only tickets in this state.', values: statusValues },
            { name: 'customerId, dailyGameId', in: 'query', about: 'Only one customer\'s tickets, or one draw\'s.' },
            pageParams
          ],
          status: '200 OK',
          response: page([{ ...ticket, bets: undefined, result: undefined, balanceAfter: undefined, refund: undefined }])
        },
        {
          id: 'ticket-get',
          method: 'GET',
          path: '/tickets/{id}',
          title: 'One ticket',
          about: 'Bets, result and status. Use it when a webhook was missed.',
          params: [{ name: 'id', in: 'path', required: true, about: 'The `ticketId`.' }],
          fields: [
            { name: 'result', about: 'The draw\'s numbers once it is in (`null` before): `winning` and `machine` for 5/90.' },
            { name: 'bets[].status, bets[].wonAmount', about: 'How each bet did.' },
            { name: 'paid', about: 'Whether the winnings are in your wallet.' }
          ],
          status: '200 OK',
          response: { ...ticket, status: 'won', wonAmount: 24000, paid: true, settledAt: '2026-12-21T21:40:00+01:00', result: { winning: [12, 34, 71, 5, 88], machine: [3, 19, 44, 60, 81], extra: null, jackpotCode: null } },
          errors: ['ticket_not_found (404)']
        },
        {
          id: 'ticket-get-sureballs',
          method: 'GET',
          path: '/tickets/{id}',
          title: 'One Sure Balls ticket, after its draw',
          about: 'For Sure Balls, `result` is `null` until the draw has played on screen. Then `winning` is the 35 balls in the order drawn, `extra` the 5 extra balls (`null` when the round drew none) and `jackpotCode` the code drawn. Here no line of the main bet completed, the first five balls added up to 83 (under 122.5) so the side bet won, and the jackpot code did not match.',
          params: [{ name: 'id', in: 'path', required: true, about: 'The `ticketId`.' }],
          status: '200 OK',
          response: { ...sureBallsTicket, status: 'won', wonAmount: 186, paid: true, settledAt: '2026-12-21T14:11:20+01:00', bets: [{ ...sureBallsTicket.bets[0], status: 'lost' }, { ...sureBallsTicket.bets[1], wonAmount: 186, status: 'won' }], result: sureBallsResult },
          errors: ['ticket_not_found (404)']
        },
        {
          id: 'ticket-cancel',
          method: 'POST',
          path: '/tickets/{id}/cancel',
          title: 'Cancel a ticket',
          about: perms?.cancel
            ? `Allowed within ${perms.cancelWindowMinutes} minutes of placing it, and never after the draw closes. The stake comes back and the commission on it is taken back.`
            : 'MaxiLotto has not allowed your agency to cancel tickets through the API.',
          body: { reason: 'Customer changed their mind' },
          params: [
            { name: 'id', in: 'path', required: true, about: 'The `ticketId`.' },
            { name: 'reason', in: 'body', about: 'Why, for your records.' }
          ],
          money: 'Refunds the stake to your wallet and takes the commission back.',
          status: '200 OK',
          response: { ...ticket, status: 'cancelled', commissionReversed: singleCommission, refund: 1000, balanceAfter: 145000 },
          errors: ['cancel_window_passed (409)', 'ticket_settled (409)', 'not_cancellable (409)', 'game_closed (409)', 'permission_denied (403)']
        },
        {
          id: 'ticket-cashout',
          method: 'POST',
          path: '/tickets/{id}/cashout',
          title: 'Cash out a winning ticket',
          about: perms?.autoSettleWinningsToWallet
            ? 'Not needed for you: winnings are paid into your wallet automatically and `ticket.won` arrives with `paid: true`.'
            : 'Moves the winnings of a won ticket into your wallet. Needed for you, because automatic settlement is off.',
          params: [{ name: 'id', in: 'path', required: true, about: 'The `ticketId` of a won ticket.' }],
          money: 'Pays the winnings into your wallet.',
          status: '200 OK',
          response: { ...ticket, status: 'won', wonAmount: 24000, paid: true },
          errors: ['ticket_not_won (409)', 'not_cancellable (409)', 'ticket_not_found (404)']
        }
      ]
    },
    {
      id: 'bookings',
      title: 'Book a bet',
      about: 'A booking is a ticket saved under an 8-digit code and not paid for. Your customer can take the code to any MaxiLotto agency counter, or you place it through the API when they pay you. Codes your customers booked on the MaxiLotto website can be placed here too.',
      endpoints: [
        {
          id: 'booking-create',
          method: 'POST',
          path: '/bookings',
          title: 'Book a bet',
          about: 'The same body as `POST /tickets`, without `customerId`, checked by the same rules. Nothing is charged and no commission is paid until the booking is placed. The same `reference` and the same bets again return the first booking (`200`).',
          body: { reference: 'book-2041', dailyGameId: 5120, type: 'single', bets: [{ betTypeId: 2, numbers: [12, 34, 71], stakePerLine: 100, drawSet: 'winning' }] },
          params: [
            { name: 'reference', in: 'body', required: true, about: 'Your id for this booking: up to 64 letters, digits or `- _ . :`. Bookings and tickets can use the same reference.' },
            { name: 'dailyGameId, type, stake, bets', in: 'body', required: true, about: 'As on `POST /tickets`: singles, accumulators and Sure Balls can all be booked.' },
            { name: 'customerId', in: 'body', about: 'Not used: a booking is nobody\'s until it is placed. Name the customer when you place it.' }
          ],
          fields: [
            { name: 'bookingCode', about: 'The 8-digit code to give your customer.' },
            { name: 'canPlace', about: 'Whether it can be placed now.' }
          ],
          notes: [
            'Your own limits (most per ticket, most per day) and your wallet are checked when the booking is placed, not when it is made.',
            '`possibleWin` is worked out when it is booked; placing it works it out again.'
          ],
          status: '201 Created',
          response: booking,
          errors: ['game_closed', 'invalid_ticket', 'invalid_stake', 'invalid_numbers', 'invalid_bet_type', 'invalid_draw_set', 'duplicate_selection', 'selection_limit_exceeded', 'invalid_reference', 'play_disabled (403)', 'accumulator_disabled (403)', 'permission_denied (403)', 'reference_reused (409)', 'booking_failed (500)']
        },
        {
          id: 'booking-get',
          method: 'GET',
          path: '/bookings/{code}',
          title: 'Load a booking code',
          about: 'Any booking code: made through the API, on the MaxiLotto website or at an agency. Shows the bets, the stake and whether it can be placed now (`canPlace`).',
          params: [{ name: 'code', in: 'path', required: true, about: 'The 8-digit booking code.' }],
          notes: [
            'A 5/90 booking can only go on the draw it was booked on. Once that draw has closed, `canPlace` is `false` and `dailyGameId` is `null`: book it again on an open draw.',
            'A Sure Balls round lasts a few minutes, so a Sure Balls booking goes on the round open now, as at the agency counters: `dailyGameId` and `roundCode` are that round, `bookedDailyGameId` the round it was booked on. While no round is open, `canPlace` is `false`.'
          ],
          status: '200 OK',
          response: booking,
          errors: ['invalid_booking_code', 'booking_not_found (404)']
        },
        {
          id: 'booking-place',
          method: 'POST',
          path: '/bookings/{code}/place',
          title: 'Place a booking',
          about: 'Places the booking as a ticket for one of your customers. It is exactly `POST /tickets` with the booking\'s bets: the stake comes out of your wallet, your commission goes in, and the answer is the ticket.',
          body: { reference: 'order-10060', customerId: 7781 },
          params: [
            { name: 'code', in: 'path', required: true, about: 'The 8-digit booking code.' },
            { name: 'reference', in: 'body', required: true, about: 'Your order id for the ticket, unique per ticket. Retrying with it returns the same ticket, even after the draw has closed.' },
            customerParam
          ],
          notes: ['A booking code can be placed more than once, as at the agency counters: each time is a new ticket and a new charge under a new `reference`. If one ticket per code is what you want, keep track of that on your side.'],
          money: 'Charges your agency wallet.',
          status: '201 Created',
          response: { ...ticket, ticketId: 918301, reference: 'order-10060', stake: 300, possibleWin: 72000, bets: [{ ...ticket.bets[0], stakePerLine: 100, stake: 300, possibleWin: 72000 }], commission: bookedTicketCommission, balanceAfter: 145000 - 300 + bookedTicketCommission },
          errors: ['invalid_booking_code', 'booking_not_found (404)', 'game_closed', 'invalid_customer', 'customer_blocked (403)', 'stake_limit_exceeded', 'daily_limit_exceeded', 'insufficient_balance (402)', 'reference_reused (409)', 'permission_denied (403)']
        }
      ]
    },
    {
      id: 'money',
      title: 'Money',
      about: 'The lists take `from` and `to` (dates, Nigeria time: the last 30 days when left out, at most 92 days) and `page` / `pageSize` (up to 100, default 25).',
      endpoints: [
        {
          id: 'transactions',
          method: 'GET',
          path: '/transactions',
          title: 'Wallet statement',
          about: 'Every movement on your agency wallet, with the balance after it.',
          query: 'from=2026-12-01&to=2026-12-21',
          params: [dateParams, pageParams],
          fields: [
            {
              name: 'direction',
              about: 'Which way the money went.',
              values: [
                { value: 'credit', about: 'Into your wallet (commission, winnings, deposits).' },
                { value: 'debit', about: 'Out of it (stakes, withdrawals).' }
              ]
            },
            { name: 'type, code', about: 'What the movement was, in words and as a short code.' }
          ],
          status: '200 OK',
          response: page([{ id: 880112, date: '2026-12-21T14:02:11+01:00', type: 'Bet placed', code: 'BP', direction: 'debit', amount: 1000, balanceAfter: 144000, ticketId: 918273, description: 'Ticket 918273' }])
        },
        {
          id: 'commissions',
          method: 'GET',
          path: '/commissions',
          title: 'Commission earned',
          about: 'Each commission and each reversal (cancelled tickets), with totals for the period.',
          query: 'from=2026-12-01&to=2026-12-21&customerId=7781',
          params: [dateParams, { name: 'customerId', in: 'query', about: 'Only one customer\'s tickets.' }, pageParams],
          fields: [
            { name: 'gameType, type', about: 'Which game a commission was paid on, and so at which of your rates.' },
            { name: 'ratePercent', about: 'What that ticket was paid at. A cancellation takes back exactly what was paid, even if your rates have changed since.' },
            { name: 'byGame', about: 'The totals split the same way: `lotto590`, `accumulator`, `sureBalls`.' },
            { name: 'rates', about: 'Your rates now.' }
          ],
          status: '200 OK',
          response: {
            ...page([
              { id: 880113, date: '2026-12-21T14:02:11+01:00', ticketId: 918273, customer: customerRef, gameType: 'lotto', type: 'single', stake: 1000, ratePercent: view.commissions.lotto590Percent, amount: singleCommission, isReversal: false },
              { id: 880121, date: '2026-12-21T14:05:40+01:00', ticketId: 918280, customer: customerRef, gameType: 'lotto', type: 'accumulator', stake: 1000, ratePercent: view.commissions.accumulatorPercent, amount: accumulatorCommission, isReversal: false },
              { id: 880125, date: '2026-12-21T14:06:02+01:00', ticketId: 918280, customer: customerRef, gameType: 'lotto', type: 'accumulator', stake: 1000, ratePercent: view.commissions.accumulatorPercent, amount: accumulatorCommission, isReversal: true },
              { id: 880131, date: '2026-12-21T14:07:15+01:00', ticketId: 918290, customer: customerRef, gameType: 'sureballs', type: 'single', stake: 1500, ratePercent: view.commissions.sureBallsPercent ?? 10, amount: sureBallsCommission, isReversal: false }
            ]),
            from: '2026-12-01',
            to: '2026-12-21',
            totalEarned: kobo(singleCommission + accumulatorCommission + sureBallsCommission),
            totalReversed: accumulatorCommission,
            netCommission: kobo(singleCommission + sureBallsCommission),
            rates: { lotto590Percent: view.commissions.lotto590Percent, accumulatorPercent: view.commissions.accumulatorPercent, sureBallsPercent: view.commissions.sureBallsPercent ?? 10 },
            byGame: {
              lotto590: { earned: singleCommission, reversed: 0, net: singleCommission },
              accumulator: { earned: accumulatorCommission, reversed: accumulatorCommission, net: 0 },
              sureBalls: { earned: sureBallsCommission, reversed: 0, net: sureBallsCommission }
            }
          }
        },
        {
          id: 'deposits',
          method: 'GET',
          path: '/deposits',
          title: 'Money paid in',
          about: 'Transfers to your virtual account and lodgements, including reversals (`isReversal: true`).',
          params: [dateParams, pageParams],
          status: '200 OK',
          response: page([{ id: 50211, date: '2026-12-21T09:02:00+01:00', amount: 100000, source: 'Bank transfer', reference: 'TRF-88213', isReversal: false, balanceAfter: 145000 }])
        },
        {
          id: 'payout-request',
          method: 'POST',
          path: '/payouts',
          title: 'Withdraw to your bank',
          about: perms?.requestPayouts
            ? 'Pays out to your agency\'s settlement bank account. The amount cannot be more than `withdrawable` (`GET /balance`). The same `reference` returns the first request.'
            : 'MaxiLotto has not allowed your agency to request withdrawals through the API; use the Payouts page instead.',
          body: { reference: 'wd-2026-12-21-1', amount: 250000 },
          params: [
            referenceParam('withdrawal'),
            { name: 'amount', in: 'body', required: true, about: 'Naira, at most 2 decimals.' }
          ],
          money: 'Takes the amount out of your wallet and pays it to your bank account.',
          status: '201 Created',
          response: payout,
          errors: ['insufficient_balance (402)', 'payout_refused', 'permission_denied (403)', 'reference_reused (409)', 'invalid_reference', 'payout_failed (500)']
        },
        {
          id: 'payout-list',
          method: 'GET',
          path: '/payouts',
          title: 'Your withdrawals',
          about: '`paid` turns `true` when the money reaches your bank; `payout.completed` is sent at the same time.',
          params: [dateParams, pageParams],
          status: '200 OK',
          response: page([payout])
        },
        {
          id: 'payout-get',
          method: 'GET',
          path: '/payouts/{id}',
          title: 'One withdrawal',
          about: 'The same fields as the list.',
          params: [{ name: 'id', in: 'path', required: true, about: 'The `payoutId`.' }],
          status: '200 OK',
          response: { ...payout, status: 'Reimbursed', statusCode: 'PAP', paid: true },
          errors: ['payout_not_found (404)']
        }
      ]
    },
    {
      id: 'events-api',
      title: 'Webhook events',
      about: 'The same list as the Deliveries tab, for your own systems.',
      endpoints: [
        {
          id: 'events-list',
          method: 'GET',
          path: '/webhooks/events',
          title: 'List events',
          about: 'Events of the last 30 days and how their delivery went.',
          query: 'status=failed&type=ticket.won&page=1',
          params: [
            {
              name: 'status',
              in: 'query',
              about: 'Only events whose delivery is in this state.',
              values: [
                { value: 'pending', about: 'Waiting to be sent.' },
                { value: 'retrying', about: 'Your server did not answer `2xx`; MaxiLotto will try again.' },
                { value: 'delivered', about: 'Your server answered `2xx`.' },
                { value: 'failed', about: 'Every try failed.' }
              ]
            },
            { name: 'type', in: 'query', about: 'One event type, such as `ticket.won`.' },
            { name: 'customerId', in: 'query', about: 'Only one customer\'s events.' },
            { name: 'from, to', in: 'query', about: 'Dates, Nigeria time.' },
            pageParams
          ],
          status: '200 OK',
          response: page([eventView])
        },
        {
          id: 'events-get',
          method: 'GET',
          path: '/webhooks/events/{id}',
          title: 'One event, with its body',
          about: 'The genuine body as MaxiLotto sent it, and every delivery attempt. Use it to check a webhook you are unsure of.',
          params: [{ name: 'id', in: 'path', required: true, about: 'The event id (`X-MaxiLotto-Delivery`).' }],
          status: '200 OK',
          response: { ...eventView, body: '{"id":"evt_5f2c9a1b7d3e4f60a1b2c3d4","type":"ticket.won",…}', attemptHistory: [{ at: '2026-12-21T21:40:01+01:00', httpStatus: 200, durationMs: 182, error: null, responseSnippet: 'ok' }] },
          errors: ['event_not_found (404)']
        },
        {
          id: 'events-resend',
          method: 'POST',
          path: '/webhooks/events/{id}/resend',
          title: 'Send an event again',
          about: 'Sends it again with the same id. Once a minute per event at most.',
          params: [{ name: 'id', in: 'path', required: true, about: 'The event id.' }],
          status: '200 OK',
          response: { ...eventView, status: 'pending', resendCount: 1, lastResentAt: '2026-12-21T22:00:00+01:00', lastResentBy: 'API' },
          errors: ['resend_too_soon (429)', 'event_expired (410)']
        },
        {
          id: 'events-resend-failed',
          method: 'POST',
          path: '/webhooks/events/resend-failed',
          title: 'Send every failed event again',
          about: 'After fixing your server. Without `from` / `to` it takes the last 30 days (up to 500 events).',
          body: { from: '2026-12-20T00:00:00+01:00', to: null },
          params: [{ name: 'from, to', in: 'body', about: 'Times with their offset, or `null`.' }],
          status: '200 OK',
          response: { queued: 12, totalFailed: 12 }
        },
        {
          id: 'events-verify',
          method: 'POST',
          path: '/webhooks/verify',
          title: 'Check a signature for you',
          about: 'Send the three things you received; MaxiLotto says whether they are genuine.',
          body: { timestamp: '1766325731', signature: 'v1=3f1c…', body: '{"id":"evt_5f2c…","type":"ticket.won",…}' },
          params: [
            { name: 'timestamp', in: 'body', required: true, about: 'The `X-MaxiLotto-Timestamp` header.' },
            { name: 'signature', in: 'body', required: true, about: 'The `X-MaxiLotto-Signature` header.' },
            { name: 'body', in: 'body', required: true, about: 'The body exactly as received, as a string.' }
          ],
          status: '200 OK',
          response: { valid: true, timestampValid: true, reason: 'ok' }
        },
        {
          id: 'events-test',
          method: 'POST',
          path: '/webhooks/test',
          title: 'Send yourself a test notification',
          about: 'Queues a test of any event type to your webhook address, sent within a few seconds. It has the real event\'s fields with made-up values, `"test": true` in the body and the header `X-MaxiLotto-Test: true`; nothing is charged, paid or changed. Read how your server answered with `GET /webhooks/events/{id}`.',
          body: { type: 'ticket.won' },
          params: [{ name: 'type', in: 'body', about: 'Any event in the Events list, including ones MaxiLotto has not switched on for you. Left out (or `{}`): `webhook.test`.' }],
          notes: ['Your access must be on and a webhook address set. The test is listed with your other events, with `test: true`.'],
          status: '200 OK',
          response: {
            ...eventView,
            id: 'evt_9a7d0c3e5b1f42d8a6c4e2f0',
            test: true,
            status: 'pending',
            attempts: 0,
            lastAttemptAt: null,
            lastStatusCode: null,
            deliveredAt: null,
            nextAttemptAt: '2026-12-21T22:05:00+01:00',
            customerId: null,
            ticketId: null,
            body: '{"id":"evt_9a7d0c3e5b1f42d8a6c4e2f0","type":"ticket.won","test":true,"createdAt":"2026-12-21T22:05:00+01:00","data":{"ticketId":0,"reference":"test-ticket",…}}',
            attemptHistory: []
          },
          errors: ['invalid_request (400)', 'no_webhook (400)', 'api_access_inactive (403)']
        }
      ]
    }
  ]
}
