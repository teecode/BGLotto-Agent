<template>
  <div class="grid gap-6 xl:grid-cols-12">
    <!-- Contents -->
    <nav class="xl:col-span-3" aria-label="Documentation contents">
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800 xl:sticky xl:top-4">
        <p class="eyebrow">Contents</p>
        <ul class="mt-2 space-y-0.5 text-sm">
          <li v-for="item in contents" :key="item.id">
            <a
              :href="`#${item.id}`"
              class="block rounded-lg px-2 py-1 text-navy-600 hover:bg-navy-50 hover:text-navy-800 dark:text-navy-200 dark:hover:bg-navy-700"
              :class="{ 'pl-5 text-xs': item.sub }"
              @click.prevent="jump(item.id)"
            >
              {{ item.label }}
            </a>
          </li>
        </ul>
        <div class="mt-4 border-t border-gray-100 pt-3 dark:border-navy-700">
          <p class="text-xs font-semibold text-navy-500">Examples in</p>
          <div class="mt-1.5 flex flex-wrap gap-1">
            <button
              v-for="l in langs"
              :key="l.id"
              type="button"
              class="rounded-md px-2.5 py-1 text-xs font-semibold"
              :class="lang === l.id ? 'bg-brand-500 text-white' : 'bg-gray-100 text-navy-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-navy-200'"
              @click="lang = l.id"
            >
              {{ l.label }}
            </button>
          </div>
        </div>
      </div>
    </nav>

    <div class="space-y-6 xl:col-span-9">
      <!-- Your details -->
      <section id="api-doc-details" class="doc-card">
        <h2 class="doc-h2">Your details</h2>
        <p class="doc-p">Everything below is filled in with your own values. Keep your API secret on your server: never put it in a web page or a phone app.</p>
        <dl class="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div v-for="d in details" :key="d.label" class="flex items-baseline justify-between gap-3 border-b border-gray-100 py-1.5 dark:border-navy-700">
            <dt class="text-navy-400">{{ d.label }}</dt>
            <dd class="flex items-center gap-1.5 text-right font-semibold text-navy-700 dark:text-white">
              <span :class="{ 'font-mono text-xs': d.mono }">{{ d.value }}</span>
              <button v-if="d.copy" type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="copy(d.value)">Copy</button>
            </dd>
          </div>
        </dl>
      </section>

      <!-- Quick start -->
      <section id="api-doc-start" class="doc-card">
        <h2 class="doc-h2">Quick start: your first ticket in five calls</h2>
        <p class="doc-p">
          Prefer clicking to coding first?
          <button type="button" class="font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="jump('api-doc-postman')">Get the Postman collection</button>:
          the same five calls, ready to send.
        </p>
        <ol class="mt-3 space-y-4">
          <li v-for="(s, i) in quickStart" :key="s.title" class="flex gap-3">
            <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">{{ i + 1 }}</span>
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-navy-700 dark:text-white">{{ s.title }}</p>
              <p class="doc-p"><DocText :text="s.text" /></p>
              <CodeBlock v-if="s.endpoint" :code="example(s.endpoint)" class="mt-2" @copy="copy" />
            </div>
          </li>
        </ol>
      </section>

      <!-- Postman -->
      <section id="api-doc-postman" class="doc-card">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <h2 class="doc-h2">Postman collection</h2>
            <p class="doc-p">
              Every call on this page in one file, ready to send from Postman (Insomnia, Bruno and Hoppscotch import it too), with your API address{{
                hasKey ? ' and key id' : ''
              }}
              filled in and each call's fields explained beside it.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-600"
            @click="downloadPostman"
          >
            <AppIcon name="download" class="size-4" />
            Download collection
          </button>
        </div>
        <ol class="mt-3 list-decimal space-y-1 pl-5 text-sm text-navy-500 dark:text-navy-300">
          <li>In Postman choose <strong class="text-navy-700 dark:text-white">Import</strong> and pick the downloaded file.</li>
          <li v-for="(step, i) in postmanSteps" :key="i"><DocText :text="step" /></li>
        </ol>
        <p class="mt-3 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300">
          <AppIcon name="warning" class="mt-px size-4 shrink-0" />
          There is no test mode: calls marked Real money charge your agency wallet or pay out to your bank, from Postman as from your own server.
        </p>
      </section>

      <!-- Words -->
      <section id="api-doc-terms" class="doc-card">
        <h2 class="doc-h2">Words used here</h2>
        <p class="doc-p">Each word, and the field it shows up as.</p>
        <dl class="mt-3 grid gap-3 sm:grid-cols-2">
          <div v-for="t in API_TERMS" :key="t.term" class="rounded-xl border border-gray-100 p-3 dark:border-navy-700">
            <dt class="flex flex-wrap items-center gap-2 text-sm font-semibold text-navy-700 dark:text-white">
              {{ t.term }}
              <code :class="CODE_CLASS">{{ t.field }}</code>
            </dt>
            <dd class="mt-1 text-sm text-navy-500 dark:text-navy-300"><DocText :text="t.about" /></dd>
          </div>
        </dl>
      </section>

      <!-- Rules -->
      <section id="api-doc-rules" class="doc-card">
        <h2 class="doc-h2">How it works</h2>
        <div class="mt-3 grid gap-4 md:grid-cols-2">
          <div v-for="r in rules" :key="r.title" class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
            <p class="font-semibold text-navy-700 dark:text-white">{{ r.title }}</p>
            <p v-for="(line, i) in r.lines" :key="i" class="mt-1.5 text-sm text-navy-500 dark:text-navy-300"><DocText :text="line" /></p>
          </div>
        </div>
      </section>

      <!-- Every call -->
      <section id="api-doc-calls" class="doc-card">
        <h2 class="doc-h2">Every call at a glance</h2>
        <p class="doc-p">
          Each address is <code :class="CODE_CLASS">{{ base }}</code> followed by the path. Pick a call to read about it.
        </p>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full text-left text-xs">
            <tbody>
              <template v-for="g in groups" :key="g.id">
                <tr>
                  <td colspan="3" class="pb-1 pt-3 text-[11px] font-bold uppercase tracking-wide text-navy-400">{{ g.title }}</td>
                </tr>
                <tr v-for="e in g.endpoints" :key="e.id" class="border-t border-gray-50 hover:bg-navy-50/60 dark:border-navy-700/60 dark:hover:bg-navy-700/40">
                  <td class="w-14 py-1.5 pr-2">
                    <span class="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold" :class="methodClass(e.method)">{{ e.method }}</span>
                  </td>
                  <td class="py-1.5 pr-3">
                    <a :href="`#api-doc-ep-${e.id}`" class="font-mono font-semibold text-navy-700 hover:text-brand-600 hover:underline dark:text-white" @click.prevent="jump(`api-doc-ep-${e.id}`)">{{ e.path }}{{ e.id === 'daily-games-sureballs' ? `?${e.query}` : '' }}</a>
                  </td>
                  <td class="py-1.5 text-navy-500 dark:text-navy-300">
                    {{ e.title }}
                    <span v-if="e.money" class="ml-1 rounded-full bg-amber-50 px-1.5 py-px text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30">Real money</span>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Endpoints -->
      <section v-for="g in groups" :id="`api-doc-${g.id}`" :key="g.id" class="doc-card">
        <h2 class="doc-h2">{{ g.title }}</h2>
        <p class="doc-p"><DocText :text="g.about" /></p>
        <div class="mt-4 space-y-6">
          <article v-for="e in g.endpoints" :id="`api-doc-ep-${e.id}`" :key="e.id" class="scroll-mt-4 rounded-xl border border-gray-100 p-4 dark:border-navy-700">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-md px-2 py-0.5 font-mono text-xs font-bold" :class="methodClass(e.method)">{{ e.method }}</span>
              <code class="font-mono text-sm font-semibold text-navy-700 dark:text-white">{{ e.path }}{{ e.id === 'daily-games-sureballs' ? `?${e.query}` : '' }}</code>
              <span class="text-sm text-navy-400">· {{ e.title }}</span>
              <span
                v-if="e.money"
                class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30"
              >
                <AppIcon name="cash" class="size-3.5" />
                Real money: {{ e.money }}
              </span>
            </div>
            <p class="doc-p mt-2"><DocText :text="e.about" /></p>
            <ul v-if="e.notes?.length" class="mt-2 list-disc space-y-1 pl-5 text-sm text-navy-500 dark:text-navy-300">
              <li v-for="(n, i) in e.notes" :key="i"><DocText :text="n" /></li>
            </ul>
            <div v-if="e.params?.length" class="mt-3 overflow-x-auto">
              <p class="doc-label">What you send</p>
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="border-b border-gray-100 uppercase text-navy-400 dark:border-navy-700">
                    <th class="py-1.5 pr-3">Field</th>
                    <th class="py-1.5 pr-3">Where</th>
                    <th class="py-1.5 pr-3">Required</th>
                    <th class="py-1.5">Meaning</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
                  <tr v-for="p in e.params" :key="p.name" class="align-top">
                    <td class="py-1.5 pr-3 font-mono font-semibold text-navy-700 dark:text-white">{{ p.name }}</td>
                    <td class="py-1.5 pr-3 text-navy-400">{{ p.in }}</td>
                    <td class="py-1.5 pr-3" :class="p.required ? 'font-semibold text-navy-700 dark:text-white' : 'text-navy-400'">{{ p.required ? 'yes' : 'no' }}</td>
                    <td class="py-1.5 text-navy-500 dark:text-navy-300">
                      <DocText :text="p.about" />
                      <DocValues v-if="p.values?.length" :values="p.values" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-if="e.fields?.length" class="mt-3 overflow-x-auto">
              <p class="doc-label">In the answer</p>
              <table class="w-full text-left text-xs">
                <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
                  <tr v-for="f in e.fields" :key="f.name" class="align-top">
                    <td class="w-1/4 py-1.5 pr-3 font-mono font-semibold text-navy-700 dark:text-white">{{ f.name }}</td>
                    <td class="py-1.5 text-navy-500 dark:text-navy-300">
                      <DocText :text="f.about" />
                      <DocValues v-if="f.values?.length" :values="f.values" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="mt-3 grid gap-3 lg:grid-cols-2">
              <div>
                <p class="doc-label">Request</p>
                <CodeBlock :code="example(e)" @copy="copy" />
              </div>
              <div>
                <p class="doc-label">Response · {{ e.status }}</p>
                <CodeBlock :code="json(e.response)" @copy="copy" />
              </div>
            </div>
            <p v-if="e.errors?.length" class="mt-2 flex flex-wrap items-center gap-1 text-xs text-navy-400">
              Errors you may get:
              <code v-for="c in e.errors" :key="c" :class="CODE_CLASS">{{ c }}</code>
            </p>
          </article>
        </div>
      </section>

      <!-- Webhooks -->
      <section id="api-doc-webhooks" class="doc-card">
        <h2 class="doc-h2">Webhooks</h2>
        <p class="doc-p">
          MaxiLotto tells your server when something happens (a ticket wins, a withdrawal is paid…) by sending a POST with a JSON body to your webhook
          address, set on the Keys &amp; Webhook tab{{ view.webhookUrl ? ` (now ${view.webhookUrl})` : ' (not set yet)' }}.
        </p>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <div class="rounded-xl border border-gray-100 p-4 text-sm dark:border-navy-700">
            <p class="font-semibold text-navy-700 dark:text-white">What arrives</p>
            <ul class="mt-2 space-y-1 font-mono text-xs text-navy-600 dark:text-navy-200">
              <li>X-MaxiLotto-Event: ticket.won</li>
              <li>X-MaxiLotto-Delivery: evt_5f2c… (same id on every retry)</li>
              <li>X-MaxiLotto-Timestamp: 1766325731 (Unix seconds)</li>
              <li>X-MaxiLotto-Signature: v1=&lt;64 hex characters&gt;</li>
              <li>X-MaxiLotto-Test: true (only on a test notification)</li>
            </ul>
            <p class="mt-2 text-xs text-navy-400">The body is <code class="font-mono">{ id, type, test, createdAt, data }</code>. Customers appear only as <code class="font-mono">{ id, externalReference }</code>: never a name, email or phone.</p>
          </div>
          <div class="rounded-xl border border-gray-100 p-4 text-sm dark:border-navy-700">
            <p class="font-semibold text-navy-700 dark:text-white">What your server must do</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5 text-navy-500 dark:text-navy-300">
              <li>Check the signature (below) before trusting anything in the body.</li>
              <li>Answer any 2xx within 10 seconds; do slow work afterwards.</li>
              <li>Keep the X-MaxiLotto-Delivery id and ignore an id you have already handled: retries and resends reuse it.</li>
              <li>When <code class="font-mono">test</code> is true, change nothing: no payout, no balance change.</li>
            </ol>
            <p class="mt-2 text-xs text-navy-400">
              No 2xx? MaxiLotto tries again after 30 s, 2 min, 10 min, 30 min, 1 h, 3 h, 6 h and 12 h, then marks the event failed and emails
              {{ view.noticesGoTo || 'your notification address' }}. Events are kept 30 days and can be resent from the Deliveries tab or the API.
            </p>
          </div>
        </div>

        <h3 id="api-doc-webhook-tests" class="doc-h3">Test notifications</h3>
        <p class="doc-p">
          Send yourself a test of any event from the Try it tab (Webhooks) or with <code class="font-mono">POST /webhooks/test</code>, even an event
          MaxiLotto has not switched on for you yet. It is signed and delivered like a real one, with the same fields, made-up values (ids are 0,
          references start with <code class="font-mono">test-</code>), <code class="font-mono">"test": true</code> in the body and the header
          <code class="font-mono">X-MaxiLotto-Test: true</code>. Real events always have <code class="font-mono">"test": false</code> and no such header.
          Tests are on the Deliveries tab marked Test, and you can send them again to check that your server ignores a repeated delivery id.
        </p>

        <h3 id="api-doc-signature" class="doc-h3">Checking the signature</h3>
        <p class="doc-p">
          Take the timestamp header, a dot, and the body exactly as received (before any JSON parsing). Its HMAC-SHA256 with your signing secret, in
          lower-case hex after <code class="font-mono">v1=</code>, must equal the signature header. Refuse a timestamp more than 5 minutes away from now.
        </p>
        <div class="mt-3 flex flex-wrap gap-1">
          <button
            v-for="l in verifyLangs"
            :key="l.id"
            type="button"
            class="rounded-md px-2.5 py-1 text-xs font-semibold"
            :class="verifyLang === l.id ? 'bg-brand-500 text-white' : 'bg-gray-100 text-navy-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-navy-200'"
            @click="verifyLang = l.id"
          >
            {{ l.label }}
          </button>
        </div>
        <CodeBlock :code="verifySnippets[verifyLang]" class="mt-2" @copy="copy" />
        <p class="mt-2 text-xs text-navy-400">
          Cannot do the maths on your side? <code class="font-mono">GET /webhooks/events/{id}</code> returns the genuine event from MaxiLotto, and
          <code class="font-mono">POST /webhooks/verify</code> checks a signature for you (both below, under Webhook events).
        </p>

        <div class="mt-4 space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-500/30 dark:bg-brand-500/5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-bold text-navy-700 dark:text-white">Try the check in your browser</p>
            <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="fillSample">Fill in a signed sample</button>
          </div>
          <p class="text-xs text-navy-400">Nothing you type here leaves this page.</p>
          <div class="grid gap-2 sm:grid-cols-2">
            <input v-model="check.secret" type="password" autocomplete="off" placeholder="Signing secret (whsec_…)" class="doc-input" aria-label="Signing secret" />
            <input v-model="check.timestamp" type="text" placeholder="X-MaxiLotto-Timestamp" class="doc-input" aria-label="Timestamp" />
          </div>
          <input v-model="check.signature" type="text" placeholder="X-MaxiLotto-Signature (v1=…)" class="doc-input w-full" aria-label="Signature" />
          <textarea v-model="check.body" rows="3" placeholder="The body exactly as received" class="doc-input w-full" aria-label="Body" />
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600" @click="runCheck">Check signature</button>
            <span v-if="check.result" class="text-xs font-semibold" :class="check.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'">{{ check.result }}</span>
          </div>
        </div>
      </section>

      <!-- Events -->
      <section id="api-doc-events" class="doc-card">
        <h2 class="doc-h2">Events</h2>
        <p class="doc-p">
          MaxiLotto chooses which events your agency receives; the ones marked <strong>On for you</strong> are sent now. To change the list, ask your
          MaxiLotto account manager.
        </p>
        <div class="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-100 dark:divide-navy-700 dark:border-navy-700">
          <details v-for="ev in API_EVENTS" :key="ev.type" class="group p-3">
            <summary class="flex cursor-pointer list-none flex-wrap items-center gap-2">
              <code class="font-mono text-sm font-semibold text-navy-700 dark:text-white">{{ ev.type }}</code>
              <span class="text-sm text-navy-500 dark:text-navy-300">{{ ev.label }}</span>
              <span class="ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="eventOn(ev.type) ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-gray-100 text-gray-500 dark:bg-navy-700 dark:text-navy-300'">
                {{ ev.always ? 'Always sent' : eventOn(ev.type) ? 'On for you' : 'Off' }}
              </span>
            </summary>
            <div class="mt-2 space-y-2 text-sm">
              <p class="text-navy-500 dark:text-navy-300"><strong class="text-navy-700 dark:text-white">When:</strong> {{ ev.when }}</p>
              <p class="text-navy-500 dark:text-navy-300"><strong class="text-navy-700 dark:text-white">What to do:</strong> {{ ev.todo }}</p>
              <CodeBlock :code="sampleBody(ev)" @copy="copy" />
            </div>
          </details>
        </div>
      </section>

      <!-- Live Draw Iframe -->
      <section id="api-doc-embed" class="doc-card">
        <h2 class="doc-h2">Live Sure Balls Draw Window (<code class="font-mono">&lt;iframe&gt;</code>)</h2>
        <p class="doc-p">
          Drop MaxiLotto's official synchronized Sure Balls 6/48 studio draw directly onto your website or betslip sidebar. It signs no secrets in the
          browser, stays synced to the draw clock automatically, supports your brand label, highlights a player's chosen numbers in real time, and
          talks to your page through <code class="font-mono">postMessage</code>.
        </p>

        <!-- Configurator -->
        <div class="mt-4 rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-navy-700 dark:bg-navy-900/50">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-bold text-navy-700 dark:text-white">Configure &amp; preview your embed</p>
            <button
              type="button"
              class="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
              @click="toggleEmbedPreview"
            >
              {{ embedPreviewOpen ? 'Hide live preview' : 'Open live preview' }}
            </button>
          </div>

          <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label class="block text-xs">
              <span class="doc-label block">Layout</span>
              <select v-model="embedCfg.layout" class="doc-input w-full">
                <option value="full">full (header + stage + recent)</option>
                <option value="compact">compact (sidebar / betslip)</option>
                <option value="tv">tv (fullscreen stage only)</option>
              </select>
            </label>

            <label class="block text-xs">
              <span class="doc-label block">Theme</span>
              <select v-model="embedCfg.theme" class="doc-input w-full">
                <option value="dark">dark (studio default)</option>
                <option value="light">light (chrome wrapper)</option>
              </select>
            </label>

            <label class="block text-xs">
              <span class="doc-label block">Picked / Highlighted balls</span>
              <input v-model="embedCfg.picked" type="text" placeholder="5,12,24,33" class="doc-input w-full" />
            </label>

            <label class="block text-xs">
              <span class="doc-label block">Brand label (optional)</span>
              <input v-model="embedCfg.brand" type="text" maxlength="32" :placeholder="view.shopName || 'PartnerBet'" class="doc-input w-full" />
            </label>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-4 text-xs text-navy-600 dark:text-navy-200">
            <label class="inline-flex items-center gap-1.5">
              <input v-model="embedCfg.controls" type="checkbox" class="rounded border-gray-300" />
              <span>Show controls toolbar (sound, replay, rules)</span>
            </label>
            <label class="inline-flex items-center gap-1.5">
              <input v-model="embedCfg.history" type="checkbox" class="rounded border-gray-300" />
              <span>Show recent results strip</span>
            </label>
          </div>

          <div class="mt-3">
            <p class="doc-label">Embed HTML</p>
            <CodeBlock :code="embedHtml" @copy="copy" />
          </div>

          <!-- Interactive Live Iframe Preview & postMessage Tester -->
          <div v-if="embedPreviewOpen" class="mt-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs font-semibold text-navy-600 dark:text-navy-200">
                Live preview · <code class="font-mono">{{ embedUrl }}</code>
              </p>
              <div class="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  class="rounded-md bg-gray-200 px-2.5 py-1 text-[11px] font-semibold text-navy-700 hover:bg-gray-300 dark:bg-navy-700 dark:text-white"
                  @click="sendSampleHighlightToPreview"
                >
                  Send random 6 picks (postMessage)
                </button>
                <button
                  type="button"
                  class="rounded-md bg-gray-200 px-2.5 py-1 text-[11px] font-semibold text-navy-700 hover:bg-gray-300 dark:bg-navy-700 dark:text-white"
                  @click="sendToPreview({ type: 'maxilotto:sureballs:replay' })"
                >
                  Replay draw
                </button>
                <button
                  type="button"
                  class="rounded-md bg-gray-200 px-2.5 py-1 text-[11px] font-semibold text-navy-700 hover:bg-gray-300 dark:bg-navy-700 dark:text-white"
                  @click="sendToPreview({ type: 'maxilotto:sureballs:live' })"
                >
                  Back to live
                </button>
              </div>
            </div>

            <iframe
              ref="embedIframeRef"
              :src="embedUrl"
              title="Sure Balls Live Draw Preview"
              class="w-full rounded-xl border border-gray-200 dark:border-navy-700"
              :style="{ height: `${embedPreviewHeight}px` }"
              allow="autoplay"
            />

            <div v-if="embedEventLog.length" class="rounded-lg bg-navy-900 p-2.5 font-mono text-[11px] text-emerald-300">
              <p class="mb-1 font-sans text-[10px] font-bold uppercase tracking-wide text-gray-400">Events emitted by iframe (latest first)</p>
              <div v-for="(line, i) in embedEventLog" :key="i" class="truncate">{{ line }}</div>
            </div>
          </div>
        </div>

        <!-- Query Parameters -->
        <h3 class="doc-h3">URL parameters</h3>
        <div class="mt-2 overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-gray-100 uppercase text-navy-400 dark:border-navy-700">
                <th class="py-1.5 pr-3">Parameter</th>
                <th class="py-1.5 pr-3">Default</th>
                <th class="py-1.5">What it does</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="qp in embedParams" :key="qp.name">
                <td class="py-1.5 pr-3 font-mono font-semibold text-navy-700 dark:text-white">{{ qp.name }}</td>
                <td class="py-1.5 pr-3 font-mono text-navy-400">{{ qp.def }}</td>
                <td class="py-1.5 text-navy-500 dark:text-navy-300">{{ qp.about }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Two-way postMessage API -->
        <h3 class="doc-h3">Highlighting picks &amp; listening to draw events (<code class="font-mono">postMessage</code>)</h3>
        <p class="doc-p">
          When a player picks numbers on your site, highlight them inside the running draw without reloading the iframe. Listen for
          <code class="font-mono">maxilotto:sureballs:*</code> messages from the iframe to auto-resize height, lock betting when a round closes, or
          flash live hit indicators as each ball drops.
        </p>
        <CodeBlock :code="embedPostMessageSnippet" class="mt-2" @copy="copy" />

        <p class="mt-3 text-xs text-navy-400">
          No API token or secret is required inside the iframe: it consumes only public draw telemetry. If your site restricts third-party frames
          via <code class="font-mono">Content-Security-Policy</code>, whitelist <code class="font-mono">{{ embedOrigin }}</code> in your page's
          <code class="font-mono">frame-src</code> directive.
        </p>
      </section>

      <!-- Errors -->
      <section id="api-doc-errors" class="doc-card">
        <h2 class="doc-h2">Errors</h2>
        <p class="doc-p">Every error has the same shape. Act on <code class="font-mono">code</code>; <code class="font-mono">message</code> is for people and may change.</p>
        <CodeBlock :code="json({ error: { code: 'customer_blocked', message: 'MaxiLotto has blocked this customer from placing tickets.' } })" class="mt-2" @copy="copy" />
        <div class="mt-3 overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-gray-100 uppercase text-navy-400 dark:border-navy-700">
                <th class="py-1.5 pr-3">HTTP</th>
                <th class="py-1.5 pr-3">code</th>
                <th class="py-1.5">What it means / what to do</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="er in errors" :key="er.code">
                <td class="py-1.5 pr-3 font-mono text-navy-500">{{ er.http }}</td>
                <td class="py-1.5 pr-3 font-mono font-semibold text-navy-700 dark:text-white">{{ er.code }}</td>
                <td class="py-1.5 text-navy-500 dark:text-navy-300"><DocText :text="er.about" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Go live -->
      <section id="api-doc-golive" class="doc-card">
        <h2 class="doc-h2">Before you go live</h2>
        <ul class="mt-3 space-y-2 text-sm">
          <li v-for="c in goLive" :key="c.text" class="flex items-start gap-2">
            <AppIcon :name="c.done ? 'check' : 'clock'" class="mt-0.5 size-4 shrink-0" :class="c.done ? 'text-emerald-500' : 'text-navy-300'" />
            <span :class="c.done ? 'text-navy-700 dark:text-white' : 'text-navy-500 dark:text-navy-300'">{{ c.text }}</span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onUnmounted, reactive, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { CODE_CLASS, DocText, DocValues } from '@/components/api/DocText'
import { API_TERMS, PLACEHOLDER_KEY, activeKeyId, apiDocGroups, type DocEndpoint } from '@/services/agencyApiCatalog'
import { partnerApiBase, type ShopApiAccessView } from '@/services/apiAccess'
import { API_EVENTS, sampleBody } from '@/services/apiEvents'
import { downloadPostmanCollection } from '@/services/postmanCollection'

const props = defineProps<{ view: ShopApiAccessView }>()
const emit = defineEmits<{ notify: [type: 'ok' | 'error', text: string] }>()

/** A dark code box with a Copy button */
const CodeBlock = defineComponent({
  props: { code: { type: String, required: true } },
  emits: ['copy'],
  setup(p, { emit: e }) {
    return () =>
      h('div', { class: 'relative' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'absolute right-2 top-2 rounded-md bg-navy-700 px-2 py-0.5 text-[11px] font-semibold text-gray-100 shadow ring-1 ring-inset ring-white/10 hover:bg-navy-600',
            onClick: () => e('copy', p.code),
          },
          'Copy',
        ),
        h('pre', { class: 'max-h-96 overflow-auto rounded-lg bg-navy-900 p-3 pr-14 font-mono text-[11px] leading-relaxed text-gray-100' }, p.code),
      ])
  },
})

// ------------------------------------------------------------------ values of this agency

const base = computed(() => partnerApiBase())
const activeKey = computed(() => activeKeyId(props.view))
const hasKey = computed(() => activeKey.value !== PLACEHOLDER_KEY)
const perms = computed(() => props.view.permissions)
const naira = (n: number | null | undefined) => (n == null ? 'No limit' : `₦${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`)

const details = computed(() => [
  { label: 'API address', value: base.value, mono: true, copy: true },
  { label: 'API key', value: activeKey.value, mono: true, copy: props.view.keys.some((k) => k.active) },
  { label: 'Tokens last', value: `${props.view.tokenMinutes} minutes` },
  { label: 'Requests allowed', value: `${props.view.requestsPerMinute} a minute` },
  { label: 'IP whitelist', value: props.view.allowedIps.length ? props.view.allowedIps.join(', ') : 'Off: any IP may call' },
  { label: 'Webhook address', value: props.view.webhookUrl || 'Not set' },
  { label: '5/90 commission', value: `${props.view.commissions.lotto590Percent}%` },
  { label: 'Accumulator commission', value: `${props.view.commissions.accumulatorPercent}%` },
  ...(props.view.commissions.sureBallsPercent != null ? [{ label: 'Sure Balls commission', value: `${props.view.commissions.sureBallsPercent}%` }] : []),
  { label: 'Cancelling', value: perms.value?.cancel ? `Within ${perms.value.cancelWindowMinutes} minutes, while the draw is open` : 'Not allowed' },
  { label: 'Winnings', value: perms.value?.autoSettleWinningsToWallet ? 'Paid into your wallet automatically' : 'Cash out each winning ticket' },
  { label: 'Withdrawals through the API', value: perms.value?.requestPayouts ? 'Allowed' : 'Not allowed' },
  { label: 'Most per ticket', value: naira(perms.value?.maxStakePerTicket) },
  { label: 'Most per day', value: naira(perms.value?.dailyStakeLimit) },
])

const eventOn = (type: string) => {
  const ev = API_EVENTS.find((e) => e.type === type)
  return Boolean(ev?.always) || (perms.value?.webhookEvents ?? []).includes(type)
}

// ------------------------------------------------------------------ endpoints (services/agencyApiCatalog.ts)

const groups = computed(() => apiDocGroups(props.view))

const methodClass = (method: string) =>
  method === 'GET'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
    : 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200'

// ------------------------------------------------------------------ Postman

const postmanSteps = computed(() => [
  hasKey.value
    ? "Open the collection's Variables tab and put your API secret in `apiSecret`. Your key id is filled in; the secret is never in the file."
    : "Open the collection's Variables tab and put your key id in `apiKey` and your API secret in `apiSecret`. The secret is never in the file.",
  'Send any request: the collection logs in by itself and keeps the token. Send them from the top and each keeps the ids the next one needs (`customerId`, `dailyGameId`, `ticketId`, `bookingCode`…).'
])

const downloadPostman = () => {
  try {
    downloadPostmanCollection(groups.value, {
      baseUrl: base.value,
      apiKey: activeKey.value,
      shopCode: props.view.shopCode,
      shopName: props.view.shopName,
      tokenMinutes: props.view.tokenMinutes
    })
    emit('notify', 'ok', "Postman collection downloaded. In Postman choose Import, then put your API secret in the collection's Variables tab.")
  } catch {
    emit('notify', 'error', 'Could not make the Postman collection in this browser.')
  }
}

const quickStart = computed(() => {
  const all = groups.value.flatMap((g) => g.endpoints)
  const find = (id: string) => all.find((e) => e.id === id)
  return [
    { title: 'Make an API key', text: 'On the Keys & Webhook tab. Copy the secret straight away: it is shown once. Add your server\'s IP to the whitelist if you want only it to be able to call.', endpoint: undefined },
    { title: 'Log in', text: 'Keep the `accessToken` and send it as `Authorization: Bearer <accessToken>` on every other call.', endpoint: find('login') },
    { title: 'Pick a draw and a bet type', text: '`GET /daily-games` lists today\'s 5/90 draws: take the `id` of one with `isOpen: true` as `dailyGameId` (`?gameType=sureballs` gives the Sure Balls round). `GET /bet-types` gives the `betTypeId`, and `GET /betting-rules` the limits a ticket must keep.', endpoint: find('daily-games') },
    { title: 'Record your customer', text: 'Once per player. Keep the `id` it returns: it is the `customerId` on their tickets.', endpoint: find('customer-create') },
    { title: 'Place the ticket', text: 'With your own `reference`, so a retry never places it twice. The stake comes out of your agency wallet and your commission goes in.', endpoint: find('ticket-place') },
  ]
})

// ------------------------------------------------------------------ examples

type Lang = 'curl' | 'js' | 'python'
const langs: Array<{ id: Lang; label: string }> = [
  { id: 'curl', label: 'cURL' },
  { id: 'js', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
]
const lang = ref<Lang>('curl')

const pathWithIds = (path: string) => path.replace('/customers/{id}', '/customers/7781').replace('/tickets/{id}', '/tickets/918273').replace('/bookings/{code}', '/bookings/10482214').replace('/payouts/{id}', '/payouts/33012').replace('/events/{id}', '/events/evt_5f2c9a1b7d3e4f60a1b2c3d4')

const example = (e: DocEndpoint) => {
  const url = `${base.value}${pathWithIds(e.path)}${e.query ? `?${e.query}` : ''}`
  const auth = e.path !== '/login'
  const body = e.body ? JSON.stringify(e.body, null, 2) : ''
  if (lang.value === 'js') {
    const opts = [`  method: '${e.method}',`]
    const headers = [auth ? "Authorization: `Bearer ${token}`" : '', e.body ? "'Content-Type': 'application/json'" : ''].filter(Boolean)
    if (headers.length) opts.push(`  headers: { ${headers.join(', ')} },`)
    if (e.body) opts.push(`  body: JSON.stringify(${body.replace(/\n/g, '\n  ')}),`)
    return `const res = await fetch('${url}', {\n${opts.join('\n')}\n})\nconst data = await res.json()\nif (!res.ok) throw new Error(data.error.code)`
  }
  if (lang.value === 'python') {
    const args = [`"${url}"`]
    if (auth) args.push('headers={"Authorization": f"Bearer {token}"}')
    if (e.body) args.push(`json=${body.replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None').replace(/\n/g, '\n    ')}`)
    args.push('timeout=30')
    return `import requests\n\nr = requests.${e.method.toLowerCase()}(\n    ${args.join(',\n    ')},\n)\ndata = r.json()\nif not r.ok:\n    raise Exception(data["error"]["code"])`
  }
  const lines = [`curl -X ${e.method} "${url}"`]
  if (auth) lines.push('  -H "Authorization: Bearer $TOKEN"')
  if (e.body) {
    lines.push('  -H "Content-Type: application/json"')
    lines.push(`  -d '${JSON.stringify(e.body)}'`)
  }
  return lines.join(' \\\n')
}

const json = (v: unknown) => JSON.stringify(v, null, 2)

// ------------------------------------------------------------------ rules, errors, go-live

const rules = computed(() => [
  {
    title: 'Money',
    lines: [
      'Every ticket is paid from your agency wallet. When it runs out, your credit limit lets you keep playing down to minus the limit; past that, tickets fail with `insufficient_balance`.',
      `Commission (${props.view.commissions.lotto590Percent}% on 5/90, ${props.view.commissions.accumulatorPercent}% on accumulators${props.view.commissions.sureBallsPercent != null ? `, ${props.view.commissions.sureBallsPercent}% on Sure Balls` : ''}) is paid into your wallet when the ticket is placed, rounded down to the kobo, and taken back if it is cancelled. These are the rates the agency counters are paid at.`,
      'A ticket keeps the commission paid when it was placed. `GET /commissions` shows which game each was paid on and the totals per game.',
      'Amounts are naira with up to 2 decimals.',
    ],
  },
  {
    title: 'Customers',
    lines: [
      'Every ticket names one of your customers (`customerId`). Record them with `POST /customers` first.',
      'MaxiLotto never contacts your customers. If MaxiLotto blocks one, their new tickets are refused with `customer_blocked` and you get `customer.blocked`.',
    ],
  },
  {
    title: 'Draws',
    lines: [
      '`GET /daily-games` is the list the agency counters show: today\'s 5/90 draws, the open ones first. Only a draw with `isOpen: true` takes tickets; after the day\'s last draw the list is tomorrow\'s.',
      'Sure Balls rounds are asked for separately (`?gameType=sureballs`), so a 5/90 list never has one in it.',
    ],
  },
  {
    title: 'Ticket rules',
    lines: [
      '`GET /betting-rules` has every rule a ticket is checked against, the same ones the agency counters apply, and the limits MaxiLotto set for your agency. Read it with `GET /bet-types`.',
      'A ticket\'s total (`stakePerLine` × lines over its bets; an accumulator\'s `stake` once) is ₦5 to ₦50,000, and each bet keeps its bet type\'s `minStake`–`maxStake`.',
    ],
  },
  {
    title: 'Accumulators',
    lines: [
      'One `stake` on at least 2 selections, charged once. Every selection must win; the win is the stake times the selections\' win factors multiplied together.',
      'Each selection once per draw set, and no more picks from a group than `GET /betting-rules` allows: the same rules as at the counters.',
      'The stake counts once toward the ₦50,000 ticket total, however many selections, so any accumulator can be staked up to ₦50,000.',
    ],
  },
  {
    title: 'Sure Balls',
    lines: [
      'A round every few minutes: 35 of 48 balls drawn in order. Single tickets on the round open now (`GET /daily-games?gameType=sureballs`); stakes are limited per line.',
      'Results and the win or loss event come once the draw has played on screen. Winnings are paid like any other ticket\'s.',
    ],
  },
  {
    title: 'Booking a bet',
    lines: [
      '`POST /bookings` saves a ticket under an 8-digit code without charging anything. The customer pays at any MaxiLotto agency counter with the code, or you place it with `POST /bookings/{code}/place`.',
      'Codes booked on the MaxiLotto website work here too. A code can be placed again; each time is a new ticket.',
    ],
  },
  {
    title: 'Retries are safe',
    lines: [
      'Tickets, bookings and withdrawals carry your own `reference`. The same reference with the same content returns the first result instead of placing it again.',
      'The same reference with different content is refused (`reference_reused`). While the first request is still running you get `request_in_progress`: ask again a moment later.',
    ],
  },
  {
    title: 'Winnings',
    lines: perms.value?.autoSettleWinningsToWallet
      ? ['Winnings are paid into your agency wallet automatically after the draw, then `ticket.won` is sent with `paid: true`. You pay your customer on your side.']
      : ['After the draw `ticket.won` arrives with `paid: false`. Call `POST /tickets/{id}/cashout` to move the winnings into your wallet, then pay your customer.'],
  },
  {
    title: 'Limits',
    lines: [
      `${props.view.requestsPerMinute} requests a minute per agency; more answer \`429 rate_limited\`. Logins have a lower limit.`,
      `Tokens last ${props.view.tokenMinutes} minutes. Lists return up to 100 rows a page (\`pageSize\`, default 25).`,
      props.view.allowedIps.length ? `Calls are accepted only from: ${props.view.allowedIps.join(', ')}.` : 'Calls are accepted from any IP address until you set a whitelist.',
    ],
  },
  {
    title: 'Times',
    lines: ['Times are Nigeria time with the offset written in (`2026-12-21T14:02:11+01:00`). The `from` and `to` filters are dates in Nigeria time.'],
  },
])

const errors = [
  { http: 400, code: 'invalid_request', about: 'The body is not JSON (send `Content-Type: application/json`), or a value is not one the call takes (for example `gameType` on `GET /daily-games` or `GET /bet-types`, or `type` on `POST /webhooks/test`).' },
  { http: 400, code: 'no_webhook', about: 'Set a webhook address on the Keys & Webhook tab first (`POST /webhooks/test` and resending events need one).' },
  { http: 400, code: 'invalid_customer / invalid_ticket / invalid_stake / invalid_reference', about: 'A field is missing or wrong, or the ticket total is outside ₦5–₦50,000; `message` says which.' },
  { http: 401, code: 'invalid_credentials / invalid_token', about: 'Wrong key or secret, or the token ran out: log in again.' },
  { http: 402, code: 'insufficient_balance', about: 'Wallet plus credit limit cannot cover it. Fund your wallet.' },
  { http: 403, code: 'ip_not_allowed', about: 'The call came from an IP outside your whitelist.' },
  { http: 403, code: 'api_access_inactive', about: 'MaxiLotto switched your API access off.' },
  { http: 403, code: 'permission_denied', about: 'MaxiLotto has not allowed this action (play, cancel or withdraw) for your agency.' },
  { http: 403, code: 'customer_blocked', about: 'MaxiLotto blocked this customer.' },
  { http: 403, code: 'account_not_verified', about: 'Your agency account still needs verifying by MaxiLotto.' },
  { http: 400, code: 'customer_required', about: 'Send `customerId`; record the customer with `POST /customers` first.' },
  { http: 400, code: 'game_closed', about: 'The draw or Sure Balls round does not take tickets now (closed, not open yet, or switched off). Pick one with `isOpen: true` from `GET /daily-games`.' },
  { http: 400, code: 'invalid_numbers / invalid_bet_type / invalid_draw_set', about: 'The bet does not fit its bet type or its draw; `message` says how.' },
  { http: 400, code: 'duplicate_selection / selection_limit_exceeded', about: 'The accumulator breaks a rule of `GET /betting-rules`: a selection twice, or too many from one group.' },
  { http: 403, code: 'play_disabled / accumulator_disabled', about: 'MaxiLotto has switched all play, or accumulators, off for now. Try again later.' },
  { http: 400, code: 'stake_limit_exceeded / daily_limit_exceeded', about: 'Over the per-ticket or per-day limit MaxiLotto set for you.' },
  { http: 404, code: 'customer_not_found / ticket_not_found / payout_not_found', about: 'No such item in your agency.' },
  { http: 400, code: 'invalid_booking_code', about: 'A booking code is the 8-digit number the bet was booked under.' },
  { http: 404, code: 'booking_not_found', about: 'No bet was booked under that code.' },
  { http: 409, code: 'customer_exists', about: 'That email is already recorded; `error.customerId` is its id.' },
  { http: 409, code: 'reference_reused', about: 'That `reference` was used for a different ticket, booking or withdrawal. Use a new one.' },
  { http: 409, code: 'request_in_progress', about: 'The first request with this `reference` is still running. Ask again shortly.' },
  { http: 409, code: 'cancel_window_passed / ticket_settled / not_cancellable', about: 'The ticket can no longer be cancelled (or cashed out).' },
  { http: 409, code: 'ticket_not_won', about: 'Only a winning ticket can be cashed out.' },
  { http: 400, code: 'payout_refused', about: 'The withdrawal cannot be made (for example, no settlement bank account); `message` says why.' },
  { http: 429, code: 'rate_limited', about: 'Too many requests; wait a moment.' },
  { http: 503, code: 'not_available', about: 'Sure Balls is not offered on this server.' },
  { http: 500, code: 'ticket_failed / payout_failed / booking_failed', about: 'Nothing was charged. Retry with the same `reference`.' },
]

const goLive = computed(() => [
  { text: 'An API key made and its secret stored on your server only', done: props.view.keys.some((k) => k.active) },
  { text: 'Your server\'s IP addresses in the whitelist', done: props.view.allowedIps.length > 0 },
  { text: 'Webhook address set and the signing secret stored', done: Boolean(props.view.webhookUrl && props.view.webhookSecretHint) },
  { text: 'Test event sent and shown as delivered on the Deliveries tab', done: false },
  { text: 'Your server ignores an X-MaxiLotto-Delivery id it has already handled', done: false },
  { text: 'A customer recorded and a ticket placed, cancelled and checked with GET /tickets/{id}', done: props.view.apiCustomers > 0 },
  { text: 'Only draws with isOpen: true offered to your customers', done: false },
  { text: 'Low-balance alert set so you hear before tickets start failing', done: props.view.lowBalanceAlert != null },
])

const contents = computed(() => [
  { id: 'api-doc-details', label: 'Your details' },
  { id: 'api-doc-start', label: 'Quick start' },
  { id: 'api-doc-postman', label: 'Postman collection' },
  { id: 'api-doc-terms', label: 'Words used here' },
  { id: 'api-doc-rules', label: 'How it works' },
  { id: 'api-doc-calls', label: 'Every call at a glance' },
  ...groups.value.map((g) => ({ id: `api-doc-${g.id}`, label: g.title })),
  { id: 'api-doc-webhooks', label: 'Webhooks' },
  { id: 'api-doc-signature', label: 'Checking the signature', sub: true },
  { id: 'api-doc-events', label: 'Events' },
  { id: 'api-doc-embed', label: 'Live Draw Iframe' },
  { id: 'api-doc-errors', label: 'Errors' },
  { id: 'api-doc-golive', label: 'Before you go live' },
])

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    emit('notify', 'ok', 'Copied.')
  } catch {
    emit('notify', 'error', 'Could not copy automatically; select the text and copy it.')
  }
}

// ------------------------------------------------------------------ signature check

type VerifyLang = 'node' | 'python' | 'php' | 'csharp'
const verifyLangs: Array<{ id: VerifyLang; label: string }> = [
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'php', label: 'PHP' },
  { id: 'csharp', label: 'C#' },
]
const verifyLang = ref<VerifyLang>('node')

const verifySnippets: Record<VerifyLang, string> = {
  node: `const crypto = require('crypto')

// Read the raw body: app.post('/maxilotto/webhook', express.raw({ type: 'application/json' }), handler)
function isFromMaxiLotto(req, secret) {
  const ts = req.header('X-MaxiLotto-Timestamp') || ''
  const sig = req.header('X-MaxiLotto-Signature') || ''
  if (!/^\\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false

  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body)
  const expected = 'v1=' + crypto.createHmac('sha256', secret).update(ts + '.' + raw).digest('hex')
  return expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
}`,
  python: `import hmac, hashlib, time

def is_from_maxilotto(headers, raw_body: bytes, secret: str) -> bool:
    ts = headers.get("X-MaxiLotto-Timestamp", "")
    sig = headers.get("X-MaxiLotto-Signature", "")
    if not ts.isdigit() or abs(time.time() - int(ts)) > 300:
        return False
    expected = "v1=" + hmac.new(secret.encode(), ts.encode() + b"." + raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)`,
  php: `<?php
function isFromMaxiLotto(string $secret): bool {
    $ts = $_SERVER['HTTP_X_MAXILOTTO_TIMESTAMP'] ?? '';
    $sig = $_SERVER['HTTP_X_MAXILOTTO_SIGNATURE'] ?? '';
    if (!ctype_digit($ts) || abs(time() - (int)$ts) > 300) return false;

    $raw = file_get_contents('php://input');
    $expected = 'v1=' . hash_hmac('sha256', $ts . '.' . $raw, $secret);
    return hash_equals($expected, $sig);
}`,
  csharp: `using System.Security.Cryptography;
using System.Text;

static bool IsFromMaxiLotto(string ts, string sig, string rawBody, string secret)
{
    if (!long.TryParse(ts, out var unix) || Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - unix) > 300)
        return false;
    var mac = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(ts + "." + rawBody));
    var expected = "v1=" + Convert.ToHexString(mac).ToLowerInvariant();
    return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(expected), Encoding.ASCII.GetBytes(sig));
}`,
}

const check = reactive({ secret: '', timestamp: '', signature: '', body: '', valid: false, result: '' })

const hmacHex = async (secret: string, message: string) => {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

const fillSample = async () => {
  const ts = String(Math.floor(Date.now() / 1000))
  const secret = check.secret || 'whsec_sample_secret'
  const ev = API_EVENTS.find((e) => e.type === 'ticket.won')!
  const body = JSON.stringify({ id: 'evt_5f2c9a1b7d3e4f60a1b2c3d4', type: ev.type, createdAt: new Date().toISOString(), data: ev.sample })
  Object.assign(check, { secret, timestamp: ts, body, signature: `v1=${await hmacHex(secret, `${ts}.${body}`)}` })
  await runCheck()
}

const runCheck = async () => {
  const ts = check.timestamp.trim()
  if (!check.secret || !/^\d+$/.test(ts)) {
    Object.assign(check, { valid: false, result: 'Enter the signing secret and the timestamp header.' })
    return
  }
  const expected = `v1=${await hmacHex(check.secret, `${ts}.${check.body}`)}`
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(ts))
  if (expected !== check.signature.trim()) Object.assign(check, { valid: false, result: 'Does not match: wrong secret, or the body was changed (even a space counts).' })
  else if (age > 300) Object.assign(check, { valid: false, result: `Signature matches, but the timestamp is ${age} s old: refuse it (over 300 s).` })
  else Object.assign(check, { valid: true, result: `Genuine: signature matches and the timestamp is ${age} s old.` })
}

// ------------------------------------------------------------------ Sure Balls live draw iframe

const embedOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://agents.maxilotto.ng'
const embedCfg = reactive({
  layout: 'full' as 'full' | 'compact' | 'tv',
  theme: 'dark' as 'dark' | 'light',
  picked: '5,12,24,33',
  brand: '',
  controls: true,
  history: true,
})

const embedUrl = computed(() => {
  const qs = new URLSearchParams()
  if (embedCfg.layout !== 'full') qs.set('layout', embedCfg.layout)
  if (embedCfg.theme !== 'dark') qs.set('theme', embedCfg.theme)
  const picks = embedCfg.picked
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 48)
  if (picks.length) qs.set('picked', [...new Set(picks)].join(','))
  const brand = embedCfg.brand.trim().slice(0, 32)
  if (brand) qs.set('brand', brand)
  if (!embedCfg.controls) qs.set('controls', '0')
  if (!embedCfg.history && embedCfg.layout !== 'tv') qs.set('history', '0')
  if (embedCfg.history && embedCfg.layout === 'tv') qs.set('history', '1')
  const q = qs.toString()
  return `${embedOrigin}/embed/sureballs${q ? `?${q}` : ''}`
})

const embedHtml = computed(() => {
  const height = embedCfg.layout === 'compact' ? 500 : embedCfg.layout === 'tv' ? 600 : 680
  return `<iframe
  id="maxilotto-sureballs"
  src="${embedUrl.value}"
  title="MaxiLotto Sure Balls Live Draw"
  style="width:100%;height:${height}px;border:0;border-radius:16px;overflow:hidden;"
  allow="autoplay"
  loading="lazy"
></iframe>`
})

const embedParams = [
  { name: 'layout', def: 'full', about: 'full (header, toolbar, stage & recent draws), compact (narrow sidebar/betslip), or tv (fullscreen canvas).' },
  { name: 'theme', def: 'dark', about: 'dark or light wrapper around the #13072E broadcast canvas.' },
  { name: 'picked', def: '(none)', about: 'Comma-separated balls 1–48 (alias highlight) ringed live on the drum & grid with hit checkmarks.' },
  { name: 'controls', def: '1', about: '1 shows Sound, Replay, 1x/2x, My Numbers picker & Paytable; 0 hides the toolbar.' },
  { name: 'history', def: '1 (0 in tv)', about: '1 shows clickable recent settled draws with replay drawer; 0 hides it.' },
  { name: 'sound', def: '0', about: '1 arms studio audio as soon as the viewer clicks anywhere inside the frame.' },
  { name: 'speed', def: '1', about: 'Initial replay playback speed (1 or 2).' },
  { name: 'brand', def: '(none)', about: 'Optional short plain-text label (up to 32 chars) shown in the top-left pill.' },
  { name: 'round', def: '(none)', about: 'Optional roundCode (e.g. SB-20261221-042) to open straight into replaying a settled draw.' },
]

const embedPostMessageSnippet = `<script>
  const frame = document.getElementById('maxilotto-sureballs');

  // 1. Dynamically ring the customer's selected numbers as they build a betslip
  function highlightCustomerPicks(balls) {
    frame?.contentWindow?.postMessage({ type: 'maxilotto:sureballs:highlight', balls }, '${embedOrigin}');
  }

  // Optional commands: replay current/past round, return to live, or mute audio
  // frame.contentWindow.postMessage({ type: 'maxilotto:sureballs:replay', roundCode: 'SB-20261221-042' }, '${embedOrigin}');
  // frame.contentWindow.postMessage({ type: 'maxilotto:sureballs:live' }, '${embedOrigin}');
  // frame.contentWindow.postMessage({ type: 'maxilotto:sureballs:mute', muted: true }, '${embedOrigin}');

  // 2. Listen for auto-height, round closes, revealed balls, and settlement
  window.addEventListener('message', (event) => {
    if (event.origin !== '${embedOrigin}') return;
    const msg = event.data;
    if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith('maxilotto:sureballs:')) return;

    if (msg.type === 'maxilotto:sureballs:resize' && msg.height > 200) {
      frame.style.height = msg.height + 'px';
    }
    if (msg.type === 'maxilotto:sureballs:round_closed') {
      console.log('Betting closed for', msg.roundCode);
    }
    if (msg.type === 'maxilotto:sureballs:ball_revealed') {
      console.log(\`Ball #\${msg.position}: \${msg.ball} (\${msg.colour})\`, msg.matchedHighlight ? 'HIT!' : '');
    }
    if (msg.type === 'maxilotto:sureballs:round_settled') {
      console.log('Round settled:', msg.roundCode, '2X:', msg.isYellowScreen, '+5:', msg.extra5Balls);
    }
  });
<\/script>`

const embedPreviewOpen = ref(false)
const embedPreviewHeight = ref(640)
const embedIframeRef = ref<HTMLIFrameElement | null>(null)
const embedEventLog = ref<string[]>([])

function onPreviewWindowMessage(ev: MessageEvent) {
  if (ev.origin !== embedOrigin) return
  const msg = ev.data as Record<string, unknown> | null
  if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith('maxilotto:sureballs:')) return
  if (msg.type === 'maxilotto:sureballs:resize' && typeof msg.height === 'number' && msg.height > 200) {
    embedPreviewHeight.value = Math.min(920, Math.round(msg.height))
    return
  }
  embedEventLog.value = [JSON.stringify(msg), ...embedEventLog.value].slice(0, 6)
}

function toggleEmbedPreview() {
  embedPreviewOpen.value = !embedPreviewOpen.value
  if (embedPreviewOpen.value) {
    embedEventLog.value = []
    window.addEventListener('message', onPreviewWindowMessage)
  } else {
    window.removeEventListener('message', onPreviewWindowMessage)
  }
}

function sendToPreview(payload: Record<string, unknown>) {
  embedIframeRef.value?.contentWindow?.postMessage(payload, embedOrigin)
}

function sendSampleHighlightToPreview() {
  const pool = Array.from({ length: 48 }, (_, i) => i + 1)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const picks = pool.slice(0, 6).sort((a, b) => a - b)
  embedCfg.picked = picks.join(',')
  sendToPreview({ type: 'maxilotto:sureballs:highlight', balls: picks })
}

onUnmounted(() => {
  window.removeEventListener('message', onPreviewWindowMessage)
})
</script>

<style scoped>
.doc-card {
  @apply scroll-mt-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800;
}
.doc-h2 {
  @apply text-base font-bold text-navy-700 dark:text-white;
}
.doc-h3 {
  @apply mt-5 scroll-mt-4 text-sm font-bold text-navy-700 dark:text-white;
}
.doc-p {
  @apply mt-1 text-sm text-navy-500 dark:text-navy-300;
}
.doc-label {
  @apply mb-1 text-[11px] font-bold uppercase tracking-wide text-navy-400;
}
.doc-input {
  @apply rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-navy-700 dark:border-navy-600 dark:bg-navy-900 dark:text-white;
}
</style>
