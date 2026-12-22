/**
 * Webhook events the agency (retail) partner API sends, as built in the retail API (ShopApiWebhooks.cs and
 * ShopApiIntegrationService.cs). The sample bodies copy the real field names; values are examples.
 *
 * MaxiLotto chooses which events an agency receives (Retail Admin, API Access tab). The agency sees its list as
 * view.permissions.webhookEvents. account.switched_off and webhook.test are always sent.
 *
 * A test of any type can be sent from the Try it tab (or POST /webhooks/test). It has made-up data in the same
 * shape (ids 0, references starting "test-"), "test": true in the body and the header X-MaxiLotto-Test: true.
 */

export interface ApiEventInfo {
  type: string
  /** Short name for menus and lists */
  label: string
  /** When it is sent, in plain words */
  when: string
  /** What the agency's server should usually do */
  todo: string
  /** Sent whether or not it is chosen */
  always?: boolean
  /** Off unless MaxiLotto switches it on */
  offByDefault?: boolean
  /** The `data` object of the event */
  sample: Record<string, unknown>
}

const customer = { id: 7781, externalReference: 'CUST-10045' }

export const API_EVENTS: ApiEventInfo[] = [
  {
    type: 'ticket.placed',
    label: 'Ticket placed',
    when: 'A ticket you placed through the API was booked. Your POST /tickets reply already says this, so most agencies leave it off. gameType is lotto or sureballs; Sure Balls tickets also carry roundCode and jackpotCode.',
    todo: 'Nothing, unless you want a second confirmation.',
    offByDefault: true,
    sample: { ticketId: 918273, reference: 'order-10045', customer, dailyGameId: 5120, gameType: 'lotto', type: 'single', roundCode: null, jackpotCode: null, stake: 1000, commission: 150, placedAt: '2026-12-21T13:58:02+01:00' },
  },
  {
    type: 'ticket.won',
    label: 'Ticket won',
    when: 'A ticket won after the draw. paid tells you whether the winnings are already in your agency wallet (automatic settlement) or you still need to cash it out. A Sure Balls ticket\'s event comes once its draw has played on screen, with roundCode, jackpotCode, jackpotWonAmount and the 35 balls in draw order.',
    todo: 'Pay your customer on your side. If paid is false, call POST /tickets/{id}/cashout first.',
    sample: { ticketId: 918273, reference: 'order-10045', customer, dailyGameId: 5120, gameType: 'lotto', type: 'single', roundCode: null, jackpotCode: null, jackpotWonAmount: null, stake: 1000, wonAmount: 24000, paid: true, result: { winning: [12, 34, 71, 5, 88], machine: [3, 19, 44, 60, 81], extra: null, jackpotCode: null } },
  },
  {
    type: 'ticket.lost',
    label: 'Ticket lost',
    when: 'A ticket lost after the draw. Off unless MaxiLotto switches it on, because most tickets lose.',
    todo: 'Mark the order as settled on your side.',
    offByDefault: true,
    sample: { ticketId: 918274, reference: 'order-10046', customer, dailyGameId: 5120, gameType: 'lotto', type: 'accumulator', roundCode: null, jackpotCode: null, jackpotWonAmount: null, stake: 500, wonAmount: 0, paid: false, result: { winning: [12, 34, 71, 5, 88], machine: [3, 19, 44, 60, 81], extra: null, jackpotCode: null } },
  },
  {
    type: 'ticket.cancelled',
    label: 'Ticket cancelled',
    when: 'A ticket was cancelled, by you through the API (cancelledBy: partner) or by MaxiLotto (cancelledBy: maxilotto). The stake is back in your wallet and the commission on it was taken back.',
    todo: 'Refund your customer on your side.',
    sample: { ticketId: 918275, reference: 'order-10047', customer, dailyGameId: 5120, stake: 1000, refund: 1000, commissionReversed: 150, cancelledBy: 'partner' },
  },
  {
    type: 'ticket.result_changed',
    label: 'Result changed',
    when: 'MaxiLotto corrected a draw result after tickets were settled, and this ticket\'s outcome changed. current is the outcome now.',
    todo: 'Update the order and your customer\'s balance to match current.',
    sample: { ticketId: 918273, reference: 'order-10045', customer, dailyGameId: 5120, gameType: 'lotto', roundCode: null, current: { status: 'lost', wonAmount: 0, paid: false }, result: { winning: [12, 30, 71, 5, 88], machine: [3, 19, 44, 60, 81], extra: null, jackpotCode: null } },
  },
  {
    type: 'draw.payouts_held',
    label: 'Draw payouts held',
    when: 'MaxiLotto paused payouts for a draw while it checks something. Winning tickets in that draw are not paid until the hold is released.',
    todo: 'Tell customers with tickets in that draw that payment is delayed.',
    sample: { dailyGameId: 5120, game: 'Lucky Tuesday', held: true, at: '2026-12-21T19:05:00+01:00' },
  },
  {
    type: 'draw.payouts_released',
    label: 'Draw payouts released',
    when: 'A held draw was released; its winning tickets are paid as usual.',
    todo: 'Nothing; the ticket.won events follow.',
    sample: { dailyGameId: 5120, game: 'Lucky Tuesday', held: false, at: '2026-12-21T21:40:00+01:00' },
  },
  {
    type: 'payout.requested',
    label: 'Withdrawal requested',
    when: 'A withdrawal to your settlement bank account was requested (through POST /payouts or the Payouts page).',
    todo: 'Record it. If a transfer fails, MaxiLotto sends it again; you hear only when it is paid.',
    sample: { payoutId: 33012, reference: 'wd-2026-12-21-1', amount: 250000, status: 'Payout requested', statusCode: 'PR', paid: false, requestedAt: '2026-12-21T10:15:00+01:00' },
  },
  {
    type: 'payout.completed',
    label: 'Withdrawal paid',
    when: 'The money for a withdrawal was paid to your bank account.',
    todo: 'Mark the withdrawal as paid.',
    sample: { payoutId: 33012, reference: 'wd-2026-12-21-1', amount: 250000, status: 'Reimbursed', statusCode: 'PAP', paid: true, requestedAt: '2026-12-21T10:15:00+01:00' },
  },
  {
    type: 'deposit.received',
    label: 'Deposit received',
    when: 'Money reached your agency wallet: a transfer to your virtual account or a lodgement posted by MaxiLotto.',
    todo: 'Update your view of the balance.',
    sample: { depositId: 50211, amount: 100000, source: 'SarePay', reference: 'TRF-88213', isReversal: false, balanceAfter: 145000, date: '2026-12-21T09:02:00+01:00' },
  },
  {
    type: 'deposit.reversed',
    label: 'Deposit reversed',
    when: 'MaxiLotto took a deposit back out of your wallet, for example a transfer your bank reversed.',
    todo: 'Update your view of the balance.',
    sample: { depositId: 50219, amount: 100000, source: 'Lodgement reversal', reference: 'TRF-88213', isReversal: true, balanceAfter: 45000, date: '2026-12-21T11:30:00+01:00' },
  },
  {
    type: 'wallet.low_balance',
    label: 'Low balance',
    when: 'What you can still stake (wallet balance + credit limit) fell below the alert amount you set on the Keys & Webhook tab. Sent once until it goes back up.',
    todo: 'Fund your wallet before tickets start failing with insufficient_balance.',
    sample: { availableToPlay: 42000, threshold: 50000, balance: 17000, creditLimit: 25000 },
  },
  {
    type: 'account.permissions_changed',
    label: 'Permissions changed',
    when: 'MaxiLotto changed what your API access allows: playing, cancelling and its window, withdrawals, stake limits, or the events you receive.',
    todo: 'Read permissions and adjust what your site offers.',
    sample: { permissions: { createCustomers: true, play: true, cancel: true, cancelWindowMinutes: 5, requestPayouts: true, autoSettleWinningsToWallet: true, maxStakePerTicket: null, dailyStakeLimit: 2000000, webhookEvents: ['ticket.won', 'ticket.cancelled', 'payout.completed'] } },
  },
  {
    type: 'customer.blocked',
    label: 'Customer blocked',
    when: 'MaxiLotto blocked one of your API customers. New tickets for them are refused with customer_blocked; their existing tickets still settle.',
    todo: 'Stop offering play to that customer.',
    sample: { customer, status: 'blocked', reason: 'Checking a payment dispute' },
  },
  {
    type: 'customer.unblocked',
    label: 'Customer unblocked',
    when: 'MaxiLotto unblocked one of your API customers; they can play again.',
    todo: 'Offer play to that customer again.',
    sample: { customer, status: 'active', reason: null },
  },
  {
    type: 'account.switched_off',
    label: 'API access switched off',
    when: 'MaxiLotto switched your API access off. Logins and calls are refused from now on. Always sent.',
    todo: 'Stop sending tickets and contact MaxiLotto.',
    always: true,
    sample: { reason: 'Paused while we review the account' },
  },
  {
    type: 'webhook.test',
    label: 'Test event',
    when: 'You sent a plain test from the agency web (Keys & Webhook, or Try it) or POST /webhooks/test without a type. Always sent, with "test": true.',
    todo: 'Check that your server verified the signature and answered 2xx. Change nothing on your side.',
    always: true,
    sample: { shopId: 204, shopCode: 'ABC001', message: 'MaxiLotto Retail API webhook test attempt.' },
  },
]

const byType = new Map(API_EVENTS.map((e) => [e.type, e]))

export function eventInfo(type: string): ApiEventInfo | undefined {
  return byType.get(type)
}

export function eventLabel(type: string): string {
  return byType.get(type)?.label ?? type
}

/** A whole webhook body as your server receives it. test is true only on a test notification. */
export function sampleBody(e: ApiEventInfo): string {
  return JSON.stringify(
    { id: 'evt_5f2c9a1b7d3e4f60a1b2c3d4', type: e.type, test: false, createdAt: '2026-12-21T14:02:11+01:00', data: e.sample },
    null,
    2,
  )
}
