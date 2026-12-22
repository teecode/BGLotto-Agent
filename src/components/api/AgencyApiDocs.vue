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
        <ol class="mt-3 space-y-4">
          <li v-for="(s, i) in quickStart" :key="s.title" class="flex gap-3">
            <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">{{ i + 1 }}</span>
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-navy-700 dark:text-white">{{ s.title }}</p>
              <p class="doc-p">{{ s.text }}</p>
              <CodeBlock v-if="s.endpoint" :code="example(s.endpoint)" class="mt-2" @copy="copy" />
            </div>
          </li>
        </ol>
      </section>

      <!-- Rules -->
      <section id="api-doc-rules" class="doc-card">
        <h2 class="doc-h2">How it works</h2>
        <div class="mt-3 grid gap-4 md:grid-cols-2">
          <div v-for="r in rules" :key="r.title" class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
            <p class="font-semibold text-navy-700 dark:text-white">{{ r.title }}</p>
            <p v-for="(line, i) in r.lines" :key="i" class="mt-1.5 text-sm text-navy-500 dark:text-navy-300">{{ line }}</p>
          </div>
        </div>
      </section>

      <!-- Endpoints -->
      <section v-for="g in groups" :id="`api-doc-${g.id}`" :key="g.id" class="doc-card">
        <h2 class="doc-h2">{{ g.title }}</h2>
        <p class="doc-p">{{ g.about }}</p>
        <div class="mt-4 space-y-6">
          <article v-for="e in g.endpoints" :id="`api-doc-ep-${e.id}`" :key="e.id" class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-md px-2 py-0.5 font-mono text-xs font-bold" :class="e.method === 'GET' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200'">{{ e.method }}</span>
              <code class="font-mono text-sm font-semibold text-navy-700 dark:text-white">{{ e.path }}</code>
              <span class="text-sm text-navy-400">· {{ e.title }}</span>
            </div>
            <p class="doc-p mt-2">{{ e.about }}</p>
            <ul v-if="e.notes?.length" class="mt-2 list-disc space-y-1 pl-5 text-sm text-navy-500 dark:text-navy-300">
              <li v-for="(n, i) in e.notes" :key="i">{{ n }}</li>
            </ul>
            <div v-if="e.params?.length" class="mt-3 overflow-x-auto">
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
                  <tr v-for="p in e.params" :key="p.name">
                    <td class="py-1.5 pr-3 font-mono font-semibold text-navy-700 dark:text-white">{{ p.name }}</td>
                    <td class="py-1.5 pr-3 text-navy-400">{{ p.in }}</td>
                    <td class="py-1.5 pr-3" :class="p.required ? 'font-semibold text-navy-700 dark:text-white' : 'text-navy-400'">{{ p.required ? 'yes' : 'no' }}</td>
                    <td class="py-1.5 text-navy-500 dark:text-navy-300">{{ p.about }}</td>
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
            <p v-if="e.errors?.length" class="mt-2 text-xs text-navy-400">
              Errors you may get:
              <code v-for="(c, i) in e.errors" :key="c" class="font-mono text-navy-600 dark:text-navy-200">{{ c }}{{ i < e.errors.length - 1 ? ', ' : '' }}</code>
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
                <td class="py-1.5 text-navy-500 dark:text-navy-300">{{ er.about }}</td>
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
import { partnerApiBase, type ShopApiAccessView } from '@/services/apiAccess'
import { API_EVENTS, sampleBody } from '@/services/apiEvents'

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
            class: 'absolute right-2 top-2 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-gray-200 hover:bg-white/20',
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
const activeKey = computed(() => props.view.keys.find((k) => k.active)?.keyId ?? 'mxk_your_key_id')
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

// ------------------------------------------------------------------ endpoints

interface Param {
  name: string
  in: 'body' | 'query' | 'path'
  required?: boolean
  about: string
}

interface Endpoint {
  id: string
  method: 'GET' | 'POST'
  path: string
  title: string
  about: string
  query?: string
  body?: Record<string, unknown>
  params?: Param[]
  notes?: string[]
  status: string
  response: unknown
  errors?: string[]
}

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
  updatedAt: '2026-12-21T13:58:02+01:00',
}
const totals = { tickets: 14, staked: 21000, won: 24000, commission: 3150, net: -3000, lastPlayedAt: '2026-12-21T14:02:11+01:00' }
// Commission in the samples is worked out from this agency's own rates, rounded down to the kobo as the API pays it
const kobo = (n: number) => Math.floor(Math.round(n * 1000) / 10) / 100
const commissionOn = (stake: number, percent: number | null | undefined) => kobo((stake * (percent ?? 10)) / 100)
const singleCommission = commissionOn(1000, props.view.commissions.lotto590Percent)
const accumulatorCommission = commissionOn(1000, props.view.commissions.accumulatorPercent)
const sureBallsCommission = commissionOn(1500, props.view.commissions.sureBallsPercent)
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
  refund: null,
}
const page = <T,>(data: T[]) => ({ data, page: 1, pageSize: 25, total: data.length, hasMore: false })
const accumulatorTicket = {
  ...ticket,
  ticketId: 918280,
  reference: 'order-10051',
  type: 'accumulator',
  possibleWin: 8550,
  bets: [
    { betTypeId: 101, betType: 'FB_HI', numbers: [], againstNumbers: null, drawSet: 'winning', lines: 1, stakePerLine: 1000, stake: 1000, possibleWin: 1900, wonAmount: 0, status: 'pending' },
    { betTypeId: 103, betType: 'SUM_HI', numbers: [], againstNumbers: null, drawSet: 'winning', lines: 1, stakePerLine: 1000, stake: 1000, possibleWin: 1800, wonAmount: 0, status: 'pending' },
    { betTypeId: 107, betType: 'COL_RED', numbers: [], againstNumbers: null, drawSet: 'machine', lines: 1, stakePerLine: 1000, stake: 1000, possibleWin: 2500, wonAmount: 0, status: 'pending' },
  ],
  commission: accumulatorCommission,
  balanceAfter: 145000 - 1000 + accumulatorCommission,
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
  bets: [{ betTypeId: 2, betType: 'PERM 2', numbers: [12, 34, 71], againstNumbers: null, drawSet: 'winning', lines: 3, stakePerLine: 100, stake: 300 }],
}
const bookedTicketCommission = commissionOn(300, props.view.commissions.lotto590Percent)
const sureBallsMain = { id: 301, name: '6', code: 'SB', description: 'Sure Balls 6/48', gameType: 'sureballs', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 6, maxNumbers: 10, needsAgainstNumbers: false, winFactor: 10000, minStake: 50, maxStake: 500, stakeLimitPer: 'line' }
const sureBallsSide = { id: 311, name: 'F5U', code: 'SB_F5_UNDER', description: 'First 5 sum under 122.5', gameType: 'sureballs', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 0, maxNumbers: 0, needsAgainstNumbers: false, winFactor: 1.86, minStake: 50, maxStake: 500, stakeLimitPer: 'line' }
const sureBallsRound = { id: 88412, gameId: 99, name: 'SURE BALLS', gameType: 'sureballs', drawDate: '2026-12-21', roundCode: 'SUREBALLS-21-12-2026-037', opensAt: '2026-12-21T14:00:00+01:00', closesAt: '2026-12-21T14:10:00+01:00', machineNumbersAllowed: false, accumulatorAllowed: false }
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
    { betTypeId: 311, betType: 'F5U', numbers: [], againstNumbers: null, drawSet: 'winning', lines: 1, stakePerLine: 100, stake: 100, possibleWin: 186, wonAmount: 0, status: 'pending' },
  ],
  commission: sureBallsCommission,
  balanceAfter: 145000 - 1500 + sureBallsCommission,
}
// 27, 31, 40 and 48 are not drawn, so no line of the main bet completes; the first five add up to 83, under 122.5
const sureBallsResult = { winning: [17, 4, 33, 20, 9, 21, 18, 2, 29, 12, 45, 6, 38, 14, 30, 1, 25, 43, 11, 36, 19, 7, 46, 23, 34, 3, 28, 41, 15, 10, 39, 26, 5, 47, 22], machine: null, extra: [31, 8, 44, 16, 13], jackpotCode: '7310' }
const payout = { payoutId: 33012, reference: 'wd-2026-12-21-1', amount: 250000, status: 'Payout requested', statusCode: 'PR', paid: false, requestedAt: '2026-12-21T10:15:00+01:00', bankName: 'Wema Bank', accountNumber: '0123456789' }
const eventView = { id: 'evt_5f2c9a1b7d3e4f60a1b2c3d4', type: 'ticket.won', test: false, createdAt: '2026-12-21T21:40:00+01:00', status: 'delivered', attempts: 1, lastAttemptAt: '2026-12-21T21:40:01+01:00', lastStatusCode: 200, lastError: null, deliveredAt: '2026-12-21T21:40:01+01:00', nextAttemptAt: null, customerId: 7781, ticketId: 918273, resendCount: 0, lastResentAt: null, lastResentBy: null }

const groups = computed<Array<{ id: string; title: string; about: string; endpoints: Endpoint[] }>>(() => [
  {
    id: 'auth',
    title: 'Signing in and your account',
    about: 'Every call except /login needs the header Authorization: Bearer <accessToken>. When a call answers 401 invalid_token, log in again.',
    endpoints: [
      {
        id: 'login',
        method: 'POST',
        path: '/login',
        title: 'Get an access token',
        about: `Swap your API key and secret for a token that works for ${props.view.tokenMinutes} minutes.`,
        body: { apiKey: activeKey.value, apiSecret: 'mxs_your_secret' },
        params: [
          { name: 'apiKey', in: 'body', required: true, about: 'Your key id (mxk_…), from the Keys & Webhook tab.' },
          { name: 'apiSecret', in: 'body', required: true, about: 'The secret shown once when the key was made. Lost it? Make a new key and revoke the old one.' },
        ],
        notes: ['Logins are limited per minute; keep the token and reuse it until it runs out instead of logging in before every call.'],
        status: '200 OK',
        response: { accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…', tokenType: 'Bearer', expiresIn: props.view.tokenMinutes * 60, expiresAt: '2026-12-21T15:02:11+01:00', account: { shopId: props.view.shopId, shopCode: props.view.shopCode, shopName: props.view.shopName, principalAgentCustomerId: props.view.principalAgentCustomerId, principalAgentUsername: props.view.principalAgentUsername } },
        errors: ['invalid_credentials (401)', 'ip_not_allowed (403)', 'api_access_inactive (403)', 'rate_limited (429)'],
      },
      {
        id: 'account',
        method: 'GET',
        path: '/account',
        title: 'Your agency, terms and money',
        about: 'Commission rates, what MaxiLotto allows you, and your wallet in one call. Good for a dashboard on your side.',
        status: '200 OK',
        response: { shopId: props.view.shopId, shopCode: props.view.shopCode, shopName: props.view.shopName, principalAgentUsername: props.view.principalAgentUsername, commissions: props.view.commissions, permissions: perms.value ?? {}, creditLimit: 25000, balance: 145000, creditUsed: 0, availableToPlay: 170000, withdrawable: 145000, stakedToday: 21000, commissionToday: 3150, virtualAccount: props.view.virtualAccount ?? { bank: 'Wema Bank', accountNumber: '9000112233' } },
      },
      {
        id: 'balance',
        method: 'GET',
        path: '/balance',
        title: 'Wallet balance',
        about: 'availableToPlay is what tickets can still use (balance plus credit limit); withdrawable is what POST /payouts can take (never below zero).',
        status: '200 OK',
        response: { currency: 'NGN', balance: 145000, withdrawable: 145000, creditLimit: 25000, creditUsed: 0, availableToPlay: 170000, asOf: '2026-12-21T14:05:00+01:00' },
      },
    ],
  },
  {
    id: 'customers',
    title: 'Your customers',
    about: 'Record each of your players once, then send their id with every ticket. MaxiLotto never contacts them and webhooks name them only by id and your reference.',
    endpoints: [
      {
        id: 'customer-create',
        method: 'POST',
        path: '/customers',
        title: 'Record a customer',
        about: 'Email is unique within your agency. Asking again for an email you already recorded answers 409 customer_exists with the existing id in error.customerId, so you can safely retry.',
        body: { firstName: 'Ada', lastName: 'Obi', email: 'ada.obi@example.com', phone: '08031234567', externalReference: 'CUST-10045' },
        params: [
          { name: 'firstName, lastName', in: 'body', required: true, about: 'Up to 100 characters each.' },
          { name: 'email', in: 'body', required: true, about: 'Unique within your agency; compared without regard to case.' },
          { name: 'phone', in: 'body', about: 'Nigerian number in any usual form; stored as 234…' },
          { name: 'externalReference', in: 'body', about: 'Your own id for this customer (up to 100 characters), unique within your agency. Shown in webhooks.' },
        ],
        status: '201 Created',
        response: customer,
        errors: ['invalid_customer', 'customer_exists (409)', 'reference_in_use (409)', 'permission_denied (403)'],
      },
      {
        id: 'customer-list',
        method: 'GET',
        path: '/customers',
        title: 'List customers',
        about: 'Newest first. search matches name, email or externalReference.',
        query: 'search=ada&status=active&page=1&pageSize=25',
        params: [
          { name: 'search', in: 'query', about: 'Part of a name, email or externalReference.' },
          { name: 'status', in: 'query', about: 'active or blocked.' },
          { name: 'page, pageSize', in: 'query', about: 'page starts at 1; pageSize up to 100 (default 25).' },
        ],
        status: '200 OK',
        response: page([customer]),
      },
      {
        id: 'customer-email',
        method: 'GET',
        path: '/customers/by-email',
        title: 'Find a customer by email',
        about: 'Handy when your own records lost the MaxiLotto id.',
        query: 'email=ada.obi%40example.com',
        status: '200 OK',
        response: customer,
        errors: ['customer_not_found (404)'],
      },
      {
        id: 'customer-get',
        method: 'GET',
        path: '/customers/{id}',
        title: 'One customer with totals',
        about: 'Totals cover all time, or from–to when you send them (dates, Nigeria time).',
        query: 'from=2026-12-01&to=2026-12-21',
        status: '200 OK',
        response: { ...customer, totals },
        errors: ['customer_not_found (404)'],
      },
      {
        id: 'customer-update',
        method: 'POST',
        path: '/customers/{id}',
        title: 'Change a customer',
        about: 'Send only the fields that change. Email and externalReference must stay unique within your agency.',
        body: { phone: '08099990000' },
        status: '200 OK',
        response: { ...customer, phone: '2348099990000', updatedAt: '2026-12-21T15:10:00+01:00' },
        errors: ['customer_exists (409)', 'reference_in_use (409)', 'customer_not_found (404)'],
      },
    ],
  },
  {
    id: 'games',
    title: 'Draws, bet types and game rules',
    about: 'Read these before building a ticket. Bet types and betting rules change rarely; cache them for a few minutes. A new Sure Balls round opens every few minutes, so read GET /daily-games?gameType=sureballs (or GET /sureballs) for the round open now.',
    endpoints: [
      {
        id: 'daily-games',
        method: 'GET',
        path: '/daily-games',
        title: 'Draws open for tickets',
        about: 'Use id as dailyGameId. Without gameType you get the 5/90 draws only: each takes tickets until closesAt, machineNumbersAllowed says whether drawSet machine or double may be used, and accumulatorAllowed whether accumulators are taken now. Ask for gameType=sureballs to get the Sure Balls round open now (single tickets only; the next round has a new id).',
        params: [
          { name: 'gameType', in: 'query', about: 'lotto (5/90 draws, the default), sureballs (the Sure Balls round open now: one item, or none between rounds) or all (both, by closing time). Any other value is invalid_request.' },
        ],
        notes: [
          '?gameType=sureballs answers a list with the one round open now (gameType sureballs, with its roundCode), or [] between rounds and while Sure Balls is off. Read it again for each new ticket: a round lasts a few minutes.',
        ],
        status: '200 OK',
        response: [{ id: 5120, gameId: 12, name: 'Lucky Tuesday', gameType: 'lotto', drawDate: '2026-12-21', roundCode: null, opensAt: '2026-12-21T08:00:00+01:00', closesAt: '2026-12-21T19:45:00+01:00', machineNumbersAllowed: true, accumulatorAllowed: true }],
        errors: ['invalid_request (400)'],
      },
      {
        id: 'bet-types',
        method: 'GET',
        path: '/bet-types',
        title: 'Bet types',
        about: 'gameType says which draws a bet type is for (lotto or sureballs); ticketType whether it is for single tickets or accumulator selections. minNumbers–maxNumbers is how many numbers it takes; needsAgainstNumbers means it also needs againstNumbers. minStake–maxStake applies per stakeLimitPer: bet (the bet\'s whole stake) or line (Sure Balls: each line). An accumulator selection\'s group and groupMaxPicks say how many from its group one ticket may have. Leave the filters out for every bet type.',
        query: 'gameType=lotto&ticketType=accumulator',
        params: [
          { name: 'gameType', in: 'query', about: 'lotto (5/90 draws) or sureballs. Any other value is invalid_request.' },
          { name: 'ticketType', in: 'query', about: 'single or accumulator. Any other value is invalid_request.' },
        ],
        status: '200 OK',
        response: [
          { id: 2, name: 'PERM 2', code: 'P2', description: 'Two of your numbers among the five drawn', gameType: 'lotto', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 2, maxNumbers: 10, needsAgainstNumbers: false, winFactor: 240, minStake: 10, maxStake: 100000, stakeLimitPer: 'bet' },
          { id: 101, name: 'FB_HI', code: 'FB_HI', description: 'First ball high', gameType: 'lotto', ticketType: 'accumulator', group: 'FIRST_BALL', groupMaxPicks: 1, minNumbers: 0, maxNumbers: 0, needsAgainstNumbers: false, winFactor: 1.9, minStake: 10, maxStake: 100000, stakeLimitPer: 'bet' },
          sureBallsMain,
          sureBallsSide,
        ],
      },
      {
        id: 'betting-rules',
        method: 'GET',
        path: '/betting-rules',
        title: 'Betting rules',
        about: 'Every rule a ticket is checked against, in one call: the same rules the agency counters apply, and the limits MaxiLotto set for your agency. Check a ticket against them before you send it, so your customer sees the reason straight away.',
        notes: [
          'playEnabled is false while MaxiLotto has stopped all play; tickets are then refused with play_disabled.',
          'ticket: a ticket\'s total (stakePerLine × lines over its bets) must be from minTotal to maxTotal, and each bet within its bet type\'s minStake–maxStake (GET /bet-types); otherwise invalid_stake or invalid_ticket. On an accumulator every selection counts the stake toward the total, as at the counters: ₦20,000 on 3 selections counts ₦60,000 and is refused, although the ticket costs ₦20,000.',
          'agency: canPlay, and the most one ticket and one day of API tickets may cost (null: no limit). leftToday is what you can still stake through the API today.',
          'lotto.drawSets: machine and double only on a draw whose machineNumbersAllowed is true; double puts half the stake on each set of numbers and is not offered on accumulators.',
          'accumulator.groups: at most maxPicks selections from one group (0: none of them). A pick on the machine numbers counts toward its group like one on the winning numbers. Bet types in no group have no limit, and a selection can be on a ticket once per draw set.',
          'sureBalls: the booking limits (GET /sureballs also has the rounds, paytable and jackpot); null if Sure Balls is not offered.',
        ],
        status: '200 OK',
        response: {
          playEnabled: true,
          currency: 'NGN',
          ticket: { minTotal: 5, maxTotal: 50000, accumulatorStakeCountsPerSelection: true },
          agency: {
            canPlay: perms.value?.play ?? true,
            maxStakePerTicket: perms.value?.maxStakePerTicket ?? null,
            dailyStakeLimit: perms.value?.dailyStakeLimit ?? null,
            stakedToday: 21000,
            leftToday: perms.value?.dailyStakeLimit != null ? Math.max(0, perms.value.dailyStakeLimit - 21000) : null,
          },
          lotto: {
            numbersFrom: 1,
            numbersTo: 90,
            repeatNumbersAllowed: false,
            drawSets: [
              { drawSet: 'winning', needsMachineNumbers: false, onAccumulators: true, splitsStake: false },
              { drawSet: 'machine', needsMachineNumbers: true, onAccumulators: true, splitsStake: false },
              { drawSet: 'double', needsMachineNumbers: true, onAccumulators: false, splitsStake: true },
            ],
          },
          accumulator: { enabled: true, minSelections: 2, repeatSelectionsAllowed: false, doubleChanceAllowed: false, machineSelectionsNeedMachineDraw: true, groups: [{ group: 'FIRST_BALL', maxPicks: 1, betTypeIds: [101, 102] }, { group: 'SUM', maxPicks: 1, betTypeIds: [103, 104] }, { group: 'PRIME', maxPicks: 0, betTypeIds: [106] }] },
          sureBalls: { enabled: true, numbersFrom: 1, numbersTo: 48, singlesOnly: true, minStakePerLine: 50, maxStakePerLine: 500, minTicketStake: 50, maxTicketStake: 50000, maxPayout: 2000000 },
        },
      },
      {
        id: 'sureballs',
        method: 'GET',
        path: '/sureballs',
        title: 'Sure Balls rules and rounds',
        about: '48 balls, 35 drawn in order, sometimes 5 extra balls; a round every few minutes through the day. currentRound is the round taking tickets now (null between rounds); nextRound the one after. The paytable is what a main-game line pays, by the draw position (6 to 35) at which the last of its six numbers comes out; markets are the Sure Balls entries of GET /bet-types.',
        status: '200 OK',
        response: { enabled: true, roundMinutes: 10, dayStartsAt: '05:00', dayEndsAt: '24:00', totalBalls: 48, drawnBalls: 35, minStakePerLine: 50, maxStakePerLine: 500, minTicketStake: 50, maxTicketStake: 50000, maxPayout: 2000000, paytable: [{ position: 6, multiplier: 10000 }, { position: 7, multiplier: 7500 }, { position: 35, multiplier: 1 }], markets: [sureBallsMain, sureBallsSide], jackpot: { pool: 125000, minTicketStake: 200, codeDigits: 4 }, currentRound: { dailyGameId: sureBallsRound.id, roundCode: sureBallsRound.roundCode, opensAt: sureBallsRound.opensAt, closesAt: sureBallsRound.closesAt, resultAt: '2026-12-21T14:10:40+01:00' }, nextRound: { dailyGameId: 88413, roundCode: 'SUREBALLS-21-12-2026-038', opensAt: '2026-12-21T14:10:00+01:00', closesAt: '2026-12-21T14:20:00+01:00', resultAt: '2026-12-21T14:20:40+01:00' } },
        errors: ['not_available (503)'],
      },
    ],
  },
  {
    id: 'tickets',
    title: 'Tickets',
    about: 'Every ticket is paid from your agency wallet (with your credit limit) and earns your commission straight away.',
    endpoints: [
      {
        id: 'ticket-place',
        method: 'POST',
        path: '/tickets',
        title: 'Place a ticket',
        about: 'Sending the same reference and the same ticket again returns the first ticket (200) instead of booking twice, so retry freely after a timeout.',
        body: { reference: 'order-10045', customerId: 7781, dailyGameId: 5120, type: 'single', bets: [{ betTypeId: 2, numbers: [12, 34, 71], stakePerLine: 100, drawSet: 'winning' }] },
        params: [
          { name: 'reference', in: 'body', required: true, about: 'Your order id, up to 64 characters, unique per ticket.' },
          { name: 'customerId', in: 'body', required: true, about: 'The MaxiLotto id from POST /customers.' },
          { name: 'dailyGameId', in: 'body', required: true, about: 'An id from GET /daily-games.' },
          { name: 'type', in: 'body', about: 'single (default) or accumulator. Sure Balls tickets are always single.' },
          { name: 'bets[].betTypeId', in: 'body', required: true, about: 'From GET /bet-types, with the same gameType as the draw.' },
          { name: 'bets[].numbers', in: 'body', about: 'Each number once. 5/90: 1–90. Sure Balls: 1–48 (main game 6 to 10 numbers, exact first/last ball 1, other markets none). Accumulator selections take none.' },
          { name: 'bets[].againstNumbers', in: 'body', about: 'Only for bet types with needsAgainstNumbers; no number in both lists.' },
          { name: 'bets[].stakePerLine', in: 'body', about: 'Single tickets: naira per line. The stake is lines × stakePerLine (Sure Balls main game: one line per set of six numbers, so 8 numbers are 28 lines). The whole ticket must come to ₦5–₦50,000 (GET /betting-rules).' },
          { name: 'bets[].drawSet', in: 'body', about: 'winning (default), machine or double (half on each). Sure Balls has only winning; accumulators cannot use double.' },
          { name: 'stake', in: 'body', about: 'Accumulators only: one stake for the whole ticket, charged once; bets are the selections (at least 2, no numbers).' },
        ],
        status: '201 Created',
        response: ticket,
        errors: ['customer_required', 'invalid_customer', 'customer_blocked (403)', 'game_closed', 'invalid_ticket', 'invalid_stake', 'invalid_numbers', 'invalid_bet_type', 'invalid_draw_set', 'duplicate_selection', 'selection_limit_exceeded', 'stake_limit_exceeded', 'daily_limit_exceeded', 'insufficient_balance (402)', 'play_disabled (403)', 'accumulator_disabled (403)', 'reference_reused (409)', 'request_in_progress (409)', 'permission_denied (403)', 'ticket_failed (500)'],
      },
      {
        id: 'ticket-place-accumulator',
        method: 'POST',
        path: '/tickets',
        title: 'Place an accumulator',
        about: 'One stake for the whole ticket, charged once, on at least 2 selections; it wins when every selection wins, paying stake × the win factors multiplied together. The ids here are examples: take yours from GET /bet-types?ticketType=accumulator and check them against GET /betting-rules.',
        body: { reference: 'order-10051', customerId: 7781, dailyGameId: 5120, type: 'accumulator', stake: 1000, bets: [{ betTypeId: 101, drawSet: 'winning' }, { betTypeId: 103, drawSet: 'winning' }, { betTypeId: 107, drawSet: 'machine' }] },
        notes: [
          'The same selection twice on one draw set is refused with duplicate_selection; the same selection on winning and on machine is two selections.',
          'Too many picks from one group (accumulator.groups in GET /betting-rules) is refused with selection_limit_exceeded, naming the group.',
          'Each selection counts the stake toward the ₦50,000 ticket total, as at the counters, so the largest stake is ₦50,000 ÷ the number of selections (₦16,666.66 on 3); more is refused with invalid_stake.',
          'drawSet machine needs a draw with machineNumbersAllowed; double is not offered on accumulators.',
          'While MaxiLotto has accumulators switched off, they are refused with accumulator_disabled and GET /daily-games shows accumulatorAllowed: false.',
        ],
        status: '201 Created',
        response: accumulatorTicket,
        errors: ['duplicate_selection', 'selection_limit_exceeded', 'invalid_numbers', 'invalid_bet_type', 'invalid_draw_set', 'invalid_stake', 'accumulator_disabled (403)'],
      },
      {
        id: 'ticket-place-sureballs',
        method: 'POST',
        path: '/tickets',
        title: 'Place a Sure Balls ticket',
        about: 'On the round open now (GET /daily-games?gameType=sureballs). Single tickets only, one draw. A ticket of at least the jackpot minimum gets a jackpotCode. The ids here are examples: take yours from GET /bet-types (gameType sureballs).',
        body: { reference: 'order-10052', customerId: 7781, dailyGameId: sureBallsRound.id, bets: [{ betTypeId: 301, numbers: [3, 9, 14, 22, 27, 31, 40, 48], stakePerLine: 50 }, { betTypeId: 311, stakePerLine: 100 }] },
        notes: [
          'stakePerLine must be within the per-line limits (minStake–maxStake of the bet type), and the whole ticket within minTicketStake–maxTicketStake of GET /sureballs.',
          'A round stops taking tickets at closesAt; one that has not opened yet, or Sure Balls switched off, answers game_closed.',
          'The result shows on GET /tickets/{id}, and ticket.won / ticket.lost are sent, only once the draw has played on screen, never before.',
        ],
        status: '201 Created',
        response: sureBallsTicket,
        errors: ['game_closed', 'invalid_ticket', 'invalid_bet_type', 'invalid_numbers', 'invalid_draw_set', 'invalid_stake'],
      },
      {
        id: 'ticket-list',
        method: 'GET',
        path: '/tickets',
        title: 'List tickets',
        about: 'Only tickets placed through the API. Newest first.',
        query: 'from=2026-12-21&to=2026-12-21&status=won&customerId=7781&page=1',
        params: [
          { name: 'from, to', in: 'query', about: 'Dates in Nigeria time.' },
          { name: 'status', in: 'query', about: 'pending, won, lost or cancelled.' },
          { name: 'customerId, dailyGameId', in: 'query', about: 'Narrow to one customer or one draw.' },
        ],
        status: '200 OK',
        response: page([{ ...ticket, bets: undefined, result: undefined, balanceAfter: undefined, refund: undefined }]),
      },
      {
        id: 'ticket-get',
        method: 'GET',
        path: '/tickets/{id}',
        title: 'One ticket',
        about: 'Bets, result and status. Use it when a webhook was missed. For Sure Balls, result is null until the draw has played on screen; then winning is the 35 balls in the order drawn, with extra (the 5 extra balls, or null) and the jackpotCode drawn.',
        status: '200 OK',
        response: { ...ticket, status: 'won', wonAmount: 24000, paid: true, settledAt: '2026-12-21T21:40:00+01:00', result: { winning: [12, 34, 71, 5, 88], machine: [3, 19, 44, 60, 81], extra: null, jackpotCode: null } },
        errors: ['ticket_not_found (404)'],
      },
      {
        id: 'ticket-get-sureballs',
        method: 'GET',
        path: '/tickets/{id}',
        title: 'One Sure Balls ticket, after its draw',
        about: 'winning is the 35 balls in the order drawn, extra the 5 extra balls (null when the round drew none) and jackpotCode the code drawn. Here no line of the main bet completed, the first five balls added up to 83 (under 122.5) so the side bet won, and the jackpot code did not match.',
        status: '200 OK',
        response: { ...sureBallsTicket, status: 'won', wonAmount: 186, paid: true, settledAt: '2026-12-21T14:11:20+01:00', bets: [{ ...sureBallsTicket.bets[0], status: 'lost' }, { ...sureBallsTicket.bets[1], wonAmount: 186, status: 'won' }], result: sureBallsResult },
        errors: ['ticket_not_found (404)'],
      },
      {
        id: 'ticket-cancel',
        method: 'POST',
        path: '/tickets/{id}/cancel',
        title: 'Cancel a ticket',
        about: perms.value?.cancel
          ? `Allowed within ${perms.value.cancelWindowMinutes} minutes of placing it, and never after the draw closes. The stake comes back; the commission on it is taken back.`
          : 'MaxiLotto has not allowed your agency to cancel tickets through the API.',
        body: { reason: 'Customer changed their mind' },
        status: '200 OK',
        response: { ...ticket, status: 'cancelled', commissionReversed: singleCommission, refund: 1000, balanceAfter: 145000 },
        errors: ['cancel_window_passed (409)', 'ticket_settled (409)', 'not_cancellable (409)', 'game_closed (409)', 'permission_denied (403)'],
      },
      {
        id: 'ticket-cashout',
        method: 'POST',
        path: '/tickets/{id}/cashout',
        title: 'Cash out a winning ticket',
        about: perms.value?.autoSettleWinningsToWallet
          ? 'Not needed for you: winnings are paid into your wallet automatically and ticket.won arrives with paid: true.'
          : 'Moves the winnings of a won ticket into your wallet. Needed for you, because automatic settlement is off.',
        status: '200 OK',
        response: { ...ticket, status: 'won', wonAmount: 24000, paid: true },
        errors: ['ticket_not_won (409)', 'not_cancellable (409)', 'ticket_not_found (404)'],
      },
    ],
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
        about: 'The same body as POST /tickets, without customerId, checked by the same rules. Nothing is charged and no commission is paid until the booking is placed. The same reference and the same bets again return the first booking (200).',
        body: { reference: 'book-2041', dailyGameId: 5120, type: 'single', bets: [{ betTypeId: 2, numbers: [12, 34, 71], stakePerLine: 100, drawSet: 'winning' }] },
        params: [
          { name: 'reference', in: 'body', required: true, about: 'Your id for this booking, up to 64 characters. Bookings and tickets can use the same reference.' },
          { name: 'dailyGameId, type, stake, bets', in: 'body', required: true, about: 'As on POST /tickets: singles, accumulators and Sure Balls can all be booked.' },
          { name: 'customerId', in: 'body', about: 'Not used: a booking is nobody\'s until it is placed. Name the customer when you place it.' },
        ],
        notes: [
          'Your own limits (most per ticket, most per day) and your wallet are checked when the booking is placed, not when it is made.',
          'possibleWin is worked out when it is booked; placing it works it out again.',
        ],
        status: '201 Created',
        response: booking,
        errors: ['game_closed', 'invalid_ticket', 'invalid_stake', 'invalid_numbers', 'invalid_bet_type', 'invalid_draw_set', 'duplicate_selection', 'selection_limit_exceeded', 'invalid_reference', 'play_disabled (403)', 'accumulator_disabled (403)', 'permission_denied (403)', 'reference_reused (409)', 'booking_failed (500)'],
      },
      {
        id: 'booking-get',
        method: 'GET',
        path: '/bookings/{code}',
        title: 'Load a booking code',
        about: 'Any booking code: made through the API, on the MaxiLotto website or at an agency. Shows the bets, the stake and whether it can be placed now (canPlace).',
        params: [{ name: 'code', in: 'path', required: true, about: 'The 8-digit booking code.' }],
        notes: [
          'A 5/90 booking can only go on the draw it was booked on. Once that draw has closed, canPlace is false and dailyGameId is null: book it again on an open draw.',
          'A Sure Balls round lasts a few minutes, so a Sure Balls booking goes on the round open now, as at the agency counters: dailyGameId and roundCode are that round, bookedDailyGameId the round it was booked on. While no round is open, canPlace is false.',
        ],
        status: '200 OK',
        response: booking,
        errors: ['invalid_booking_code', 'booking_not_found (404)'],
      },
      {
        id: 'booking-place',
        method: 'POST',
        path: '/bookings/{code}/place',
        title: 'Place a booking',
        about: 'Places the booking as a ticket for one of your customers. It is exactly POST /tickets with the booking\'s bets: the stake comes out of your wallet, your commission goes in, and the answer is the ticket.',
        body: { reference: 'order-10060', customerId: 7781 },
        params: [
          { name: 'code', in: 'path', required: true, about: 'The 8-digit booking code.' },
          { name: 'reference', in: 'body', required: true, about: 'Your order id for the ticket, unique per ticket. Retrying with it returns the same ticket, even after the draw has closed.' },
          { name: 'customerId', in: 'body', required: true, about: 'The MaxiLotto id from POST /customers.' },
        ],
        notes: [
          'A booking code can be placed more than once, as at the agency counters: each time is a new ticket and a new charge under a new reference. If one ticket per code is what you want, keep track of that on your side.',
        ],
        status: '201 Created',
        response: { ...ticket, ticketId: 918301, reference: 'order-10060', stake: 300, possibleWin: 72000, bets: [{ ...ticket.bets[0], stakePerLine: 100, stake: 300, possibleWin: 72000 }], commission: bookedTicketCommission, balanceAfter: 145000 - 300 + bookedTicketCommission },
        errors: ['invalid_booking_code', 'booking_not_found (404)', 'game_closed', 'invalid_customer', 'customer_blocked (403)', 'stake_limit_exceeded', 'daily_limit_exceeded', 'insufficient_balance (402)', 'reference_reused (409)', 'permission_denied (403)'],
      },
    ],
  },
  {
    id: 'money',
    title: 'Money',
    about: 'Lists take from and to (dates) and page / pageSize like the others.',
    endpoints: [
      {
        id: 'transactions',
        method: 'GET',
        path: '/transactions',
        title: 'Wallet statement',
        about: 'Every movement on your agency wallet, with the balance after it.',
        query: 'from=2026-12-01&to=2026-12-21',
        status: '200 OK',
        response: page([{ id: 880112, date: '2026-12-21T14:02:11+01:00', type: 'Bet placed', code: 'BP', direction: 'debit', amount: 1000, balanceAfter: 144000, ticketId: 918273, description: 'Ticket 918273' }]),
      },
      {
        id: 'commissions',
        method: 'GET',
        path: '/commissions',
        title: 'Commission earned',
        about: 'Each commission and each reversal (cancelled tickets), with totals for the period. gameType and type say which game a commission was paid on, and so at which of your rates; byGame splits the totals the same way. ratePercent is what that ticket was paid at, and a cancellation takes back exactly what was paid, even if your rates have changed since. rates are your rates now.',
        query: 'from=2026-12-01&to=2026-12-21&customerId=7781',
        status: '200 OK',
        response: {
          ...page([
            { id: 880113, date: '2026-12-21T14:02:11+01:00', ticketId: 918273, customer: customerRef, gameType: 'lotto', type: 'single', stake: 1000, ratePercent: props.view.commissions.lotto590Percent, amount: singleCommission, isReversal: false },
            { id: 880121, date: '2026-12-21T14:05:40+01:00', ticketId: 918280, customer: customerRef, gameType: 'lotto', type: 'accumulator', stake: 1000, ratePercent: props.view.commissions.accumulatorPercent, amount: accumulatorCommission, isReversal: false },
            { id: 880125, date: '2026-12-21T14:06:02+01:00', ticketId: 918280, customer: customerRef, gameType: 'lotto', type: 'accumulator', stake: 1000, ratePercent: props.view.commissions.accumulatorPercent, amount: accumulatorCommission, isReversal: true },
            { id: 880131, date: '2026-12-21T14:07:15+01:00', ticketId: 918290, customer: customerRef, gameType: 'sureballs', type: 'single', stake: 1500, ratePercent: props.view.commissions.sureBallsPercent ?? 10, amount: sureBallsCommission, isReversal: false },
          ]),
          from: '2026-12-01',
          to: '2026-12-21',
          totalEarned: kobo(singleCommission + accumulatorCommission + sureBallsCommission),
          totalReversed: accumulatorCommission,
          netCommission: kobo(singleCommission + sureBallsCommission),
          rates: { lotto590Percent: props.view.commissions.lotto590Percent, accumulatorPercent: props.view.commissions.accumulatorPercent, sureBallsPercent: props.view.commissions.sureBallsPercent ?? 10 },
          byGame: {
            lotto590: { earned: singleCommission, reversed: 0, net: singleCommission },
            accumulator: { earned: accumulatorCommission, reversed: accumulatorCommission, net: 0 },
            sureBalls: { earned: sureBallsCommission, reversed: 0, net: sureBallsCommission },
          },
        },
      },
      {
        id: 'deposits',
        method: 'GET',
        path: '/deposits',
        title: 'Money paid in',
        about: 'Transfers to your virtual account and lodgements, including reversals (isReversal: true).',
        status: '200 OK',
        response: page([{ id: 50211, date: '2026-12-21T09:02:00+01:00', amount: 100000, source: 'SarePay', reference: 'TRF-88213', isReversal: false, balanceAfter: 145000 }]),
      },
      {
        id: 'payout-request',
        method: 'POST',
        path: '/payouts',
        title: 'Withdraw to your bank',
        about: perms.value?.requestPayouts
          ? 'Pays out to your agency\'s settlement bank account. The amount cannot be more than withdrawable. The same reference returns the first request.'
          : 'MaxiLotto has not allowed your agency to request withdrawals through the API; use the Payouts page instead.',
        body: { reference: 'wd-2026-12-21-1', amount: 250000 },
        params: [
          { name: 'reference', in: 'body', required: true, about: 'Your id for this withdrawal, up to 64 characters.' },
          { name: 'amount', in: 'body', required: true, about: 'Naira, at most 2 decimals.' },
        ],
        status: '201 Created',
        response: payout,
        errors: ['insufficient_balance (402)', 'payout_refused', 'permission_denied (403)', 'reference_reused (409)', 'invalid_reference', 'payout_failed (500)'],
      },
      {
        id: 'payout-list',
        method: 'GET',
        path: '/payouts',
        title: 'Your withdrawals',
        about: 'paid turns true when the money reaches your bank; payout.completed is sent at the same time.',
        status: '200 OK',
        response: page([payout]),
      },
      {
        id: 'payout-get',
        method: 'GET',
        path: '/payouts/{id}',
        title: 'One withdrawal',
        about: 'The same fields as the list.',
        status: '200 OK',
        response: { ...payout, status: 'Reimbursed', statusCode: 'PAP', paid: true },
        errors: ['payout_not_found (404)'],
      },
    ],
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
          { name: 'status', in: 'query', about: 'pending, retrying, delivered or failed.' },
          { name: 'type, customerId, from, to', in: 'query', about: 'Narrow the list.' },
        ],
        status: '200 OK',
        response: page([eventView]),
      },
      {
        id: 'events-get',
        method: 'GET',
        path: '/webhooks/events/{id}',
        title: 'One event, with its body',
        about: 'The genuine body as MaxiLotto sent it, and every delivery attempt. Use it to check a webhook you are unsure of.',
        status: '200 OK',
        response: { ...eventView, body: '{"id":"evt_5f2c9a1b7d3e4f60a1b2c3d4","type":"ticket.won",…}', attemptHistory: [{ at: '2026-12-21T21:40:01+01:00', httpStatus: 200, durationMs: 182, error: null, responseSnippet: 'ok' }] },
        errors: ['event_not_found (404)'],
      },
      {
        id: 'events-resend',
        method: 'POST',
        path: '/webhooks/events/{id}/resend',
        title: 'Send an event again',
        about: 'Sends it again with the same id. Once a minute per event at most.',
        status: '200 OK',
        response: { ...eventView, status: 'pending', resendCount: 1, lastResentAt: '2026-12-21T22:00:00+01:00', lastResentBy: 'API' },
        errors: ['resend_too_soon (429)', 'event_expired (410)'],
      },
      {
        id: 'events-resend-failed',
        method: 'POST',
        path: '/webhooks/events/resend-failed',
        title: 'Send every failed event again',
        about: 'After fixing your server. Without from/to it takes the last 30 days (up to 500 events).',
        body: { from: '2026-12-20T00:00:00+01:00', to: null },
        status: '200 OK',
        response: { queued: 12, totalFailed: 12 },
      },
      {
        id: 'events-verify',
        method: 'POST',
        path: '/webhooks/verify',
        title: 'Check a signature for you',
        about: 'Send the three things you received; MaxiLotto says whether they are genuine.',
        body: { timestamp: '1766325731', signature: 'v1=3f1c…', body: '{"id":"evt_5f2c…","type":"ticket.won",…}' },
        status: '200 OK',
        response: { valid: true, timestampValid: true, reason: 'ok' },
      },
      {
        id: 'events-test',
        method: 'POST',
        path: '/webhooks/test',
        title: 'Send yourself a test notification',
        about: 'Queues a test of any event type to your webhook address, sent within a few seconds. Leave type out (or send {}) for webhook.test. The data has the real event\'s fields with made-up values, the body has "test": true and the header X-MaxiLotto-Test: true; nothing is charged, paid or changed. Read how your server answered with GET /webhooks/events/{id}.',
        body: { type: 'ticket.won' },
        params: [
          { name: 'type', in: 'body', about: 'Any event in the Events list, including ones MaxiLotto has not switched on for you, account.switched_off and webhook.test.' },
        ],
        notes: ['Your access must be on and a webhook address set. The test is listed with your other events, with test: true.'],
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
          attemptHistory: [],
        },
        errors: ['invalid_request (400)', 'no_webhook (400)', 'api_access_inactive (403)'],
      },
    ],
  },
])

const quickStart = computed(() => {
  const all = groups.value.flatMap((g) => g.endpoints)
  const find = (id: string) => all.find((e) => e.id === id)
  return [
    { title: 'Make an API key', text: 'On the Keys & Webhook tab. Copy the secret straight away: it is shown once. Add your server\'s IP to the whitelist if you want only it to be able to call.', endpoint: undefined },
    { title: 'Log in', text: 'Keep the accessToken; send it as Authorization: Bearer <token> on every other call.', endpoint: find('login') },
    { title: 'Find an open draw and a bet type', text: 'GET /daily-games for a 5/90 dailyGameId (?gameType=sureballs for the Sure Balls round), GET /bet-types for betTypeId, and GET /betting-rules for the limits a ticket must keep.', endpoint: find('daily-games') },
    { title: 'Record your customer', text: 'Once per player. Keep the id it returns.', endpoint: find('customer-create') },
    { title: 'Place the ticket', text: 'With your own reference, so a retry never books it twice. The stake comes out of your agency wallet and your commission goes in.', endpoint: find('ticket-place') },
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

const example = (e: Endpoint) => {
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
      'Every ticket is paid from your agency wallet. When it runs out, your credit limit lets you keep playing down to minus the limit; past that, tickets fail with insufficient_balance.',
      `Commission (${props.view.commissions.lotto590Percent}% on 5/90, ${props.view.commissions.accumulatorPercent}% on accumulators${props.view.commissions.sureBallsPercent != null ? `, ${props.view.commissions.sureBallsPercent}% on Sure Balls` : ''}) is paid into your wallet when the ticket is placed, rounded down to the kobo, and taken back if it is cancelled. These are the rates the agency counters are paid at.`,
      'A ticket keeps the commission paid when it was placed. GET /commissions shows which game each was paid on and the totals per game.',
      'Amounts are naira with up to 2 decimals.',
    ],
  },
  {
    title: 'Customers',
    lines: [
      'Every ticket names one of your customers (customerId). Record them with POST /customers first.',
      'MaxiLotto never contacts your customers. If MaxiLotto blocks one, their new tickets are refused with customer_blocked and you get customer.blocked.',
    ],
  },
  {
    title: 'Ticket rules',
    lines: [
      'GET /betting-rules has every rule a ticket is checked against, the same ones the agency counters apply, and the limits MaxiLotto set for your agency. Read it with GET /bet-types.',
      'A ticket\'s total (stakePerLine × lines over its bets) is ₦5 to ₦50,000, and each bet keeps its bet type\'s minStake–maxStake.',
    ],
  },
  {
    title: 'Accumulators',
    lines: [
      'One stake on at least 2 selections, charged once. Every selection must win; the win is the stake times the selections\' win factors multiplied together.',
      'Each selection once per draw set, and no more picks from a group than GET /betting-rules allows; the same rules as at the counters.',
      'Each selection counts the stake toward the ₦50,000 ticket total, as at the counters, so the largest stake is ₦50,000 ÷ the number of selections.',
    ],
  },
  {
    title: 'Sure Balls',
    lines: [
      'A round every few minutes: 35 of 48 balls drawn in order. Single tickets on the round open now (GET /daily-games?gameType=sureballs); stakes are limited per line.',
      'Results and the win or loss event come once the draw has played on screen. Winnings are paid like any other ticket\'s.',
    ],
  },
  {
    title: 'Booking a bet',
    lines: [
      'POST /bookings saves a ticket under an 8-digit code without charging anything. The customer pays at any MaxiLotto agency counter with the code, or you place it with POST /bookings/{code}/place.',
      'Codes booked on the MaxiLotto website work here too. A code can be placed again; each time is a new ticket.',
    ],
  },
  {
    title: 'Retries are safe',
    lines: [
      'Tickets, bookings and withdrawals carry your own reference. The same reference with the same content returns the first result instead of booking again.',
      'The same reference with different content is refused (reference_reused). While the first request is still running you get request_in_progress: ask again a moment later.',
    ],
  },
  {
    title: 'Winnings',
    lines: perms.value?.autoSettleWinningsToWallet
      ? ['Winnings are paid into your agency wallet automatically after the draw, then ticket.won is sent with paid: true. You pay your customer on your side.']
      : ['After the draw ticket.won arrives with paid: false. Call POST /tickets/{id}/cashout to move the winnings into your wallet, then pay your customer.'],
  },
  {
    title: 'Limits',
    lines: [
      `${props.view.requestsPerMinute} requests a minute per agency; more answer 429 rate_limited. Logins have a lower limit.`,
      `Tokens last ${props.view.tokenMinutes} minutes. Lists return up to 100 rows a page (pageSize, default 25).`,
      props.view.allowedIps.length ? `Calls are accepted only from: ${props.view.allowedIps.join(', ')}.` : 'Calls are accepted from any IP address until you set a whitelist.',
    ],
  },
  {
    title: 'Times',
    lines: ['Times are Nigeria time with the offset written in (2026-12-21T14:02:11+01:00). from and to filters are dates in Nigeria time.'],
  },
])

const errors = [
  { http: 400, code: 'invalid_request', about: 'The body is not JSON (send Content-Type: application/json), or a value is not one the call takes (for example gameType on GET /daily-games or GET /bet-types, or type on POST /webhooks/test).' },
  { http: 400, code: 'no_webhook', about: 'Set a webhook address on the Keys & Webhook tab first (POST /webhooks/test and resending events need one).' },
  { http: 400, code: 'invalid_customer / invalid_ticket / invalid_stake / invalid_reference', about: 'A field is missing or wrong, or the ticket total is outside ₦5–₦50,000; message says which.' },
  { http: 401, code: 'invalid_credentials / invalid_token', about: 'Wrong key or secret, or the token ran out: log in again.' },
  { http: 402, code: 'insufficient_balance', about: 'Wallet plus credit limit cannot cover it. Fund your wallet.' },
  { http: 403, code: 'ip_not_allowed', about: 'The call came from an IP outside your whitelist.' },
  { http: 403, code: 'api_access_inactive', about: 'MaxiLotto switched your API access off.' },
  { http: 403, code: 'permission_denied', about: 'MaxiLotto has not allowed this action (play, cancel or withdraw) for your agency.' },
  { http: 403, code: 'customer_blocked', about: 'MaxiLotto blocked this customer.' },
  { http: 403, code: 'account_not_verified', about: 'Your agency account still needs verifying by MaxiLotto.' },
  { http: 400, code: 'customer_required', about: 'Send customerId; record the customer with POST /customers first.' },
  { http: 400, code: 'game_closed', about: 'The draw or Sure Balls round does not take tickets now (closed, not open yet, or switched off).' },
  { http: 400, code: 'invalid_numbers / invalid_bet_type / invalid_draw_set', about: 'The bet does not fit its bet type or its draw; message says how.' },
  { http: 400, code: 'duplicate_selection / selection_limit_exceeded', about: 'The accumulator breaks a rule of GET /betting-rules: a selection twice, or too many from one group.' },
  { http: 403, code: 'play_disabled / accumulator_disabled', about: 'MaxiLotto has switched all play, or accumulators, off for now. Try again later.' },
  { http: 400, code: 'stake_limit_exceeded / daily_limit_exceeded', about: 'Over the per-ticket or per-day limit MaxiLotto set for you.' },
  { http: 404, code: 'customer_not_found / ticket_not_found / payout_not_found', about: 'No such item in your agency.' },
  { http: 400, code: 'invalid_booking_code', about: 'A booking code is the 8-digit number the bet was booked under.' },
  { http: 404, code: 'booking_not_found', about: 'No bet was booked under that code.' },
  { http: 409, code: 'customer_exists', about: 'That email is already recorded; error.customerId is its id.' },
  { http: 409, code: 'reference_reused', about: 'That reference was used for a different ticket, booking or withdrawal. Use a new reference.' },
  { http: 409, code: 'request_in_progress', about: 'The first request with this reference is still running. Ask again shortly.' },
  { http: 409, code: 'cancel_window_passed / ticket_settled / not_cancellable', about: 'The ticket can no longer be cancelled (or cashed out).' },
  { http: 409, code: 'ticket_not_won', about: 'Only a winning ticket can be cashed out.' },
  { http: 400, code: 'payout_refused', about: 'The withdrawal cannot be made (for example, no settlement bank account); message says why.' },
  { http: 429, code: 'rate_limited', about: 'Too many requests; wait a moment.' },
  { http: 503, code: 'not_available', about: 'Sure Balls is not offered on this server.' },
  { http: 500, code: 'ticket_failed / payout_failed / booking_failed', about: 'Nothing was charged. Retry with the same reference.' },
]

const goLive = computed(() => [
  { text: 'An API key made and its secret stored on your server only', done: props.view.keys.some((k) => k.active) },
  { text: 'Your server\'s IP addresses in the whitelist', done: props.view.allowedIps.length > 0 },
  { text: 'Webhook address set and the signing secret stored', done: Boolean(props.view.webhookUrl && props.view.webhookSecretHint) },
  { text: 'Test event sent and shown as delivered on the Deliveries tab', done: false },
  { text: 'Your server ignores an X-MaxiLotto-Delivery id it has already handled', done: false },
  { text: 'A customer recorded and a ticket placed, cancelled and checked with GET /tickets/{id}', done: props.view.apiCustomers > 0 },
  { text: 'Low-balance alert set so you hear before tickets start failing', done: props.view.lowBalanceAlert != null },
])

const contents = computed(() => [
  { id: 'api-doc-details', label: 'Your details' },
  { id: 'api-doc-start', label: 'Quick start' },
  { id: 'api-doc-rules', label: 'How it works' },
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
