import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

const PAGE_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'public, max-age=300, s-maxage=3600',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
}

const styles = `
  :root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#050505;color:#f7f7f7;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.65}
  main{max-width:760px;margin:auto;padding:48px 24px 72px}h1{font-size:2.1rem;line-height:1.2;margin:0 0 8px}h2{font-size:1.15rem;margin:30px 0 6px;color:#fff}p,li{color:#c7c9cf}ul{padding-left:22px}.date{font-size:.9rem;color:#92959f;margin-bottom:30px}.brand{color:#0788ff;font-weight:900;letter-spacing:.08em;margin-bottom:18px}a{color:#3ba2ff}
`

function page(title: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — WAITS</title><style>${styles}</style></head><body><main><div class="brand">WAITS</div><h1>${title}</h1><p class="date">Last updated: September 28, 2026</p>${body}</main></body></html>`
}

const terms = page('Terms of Service', `
  <h2>Using WAITS</h2><p>WAITS helps people coordinate workouts and communicate with other members. You must provide accurate account information, keep your account secure, and use the service only for lawful purposes.</p>
  <h2>Gym Membership and Access</h2><p>WAITS is a workout-coordination service for people who already have membership, guest access, or other lawful permission to enter the gym they select. WAITS does not sell gym memberships, provide facility access, or guarantee that a gym will admit any member. You are responsible for confirming your own access and following each facility’s rules.</p>
  <h2>Safety</h2><p>Exercise and meeting other people involve risk. WAITS does not supervise workouts, verify every member, or provide medical advice. Use good judgment, meet in appropriate public locations, and consult a qualified professional before beginning an exercise program.</p>
  <h2>Member Content</h2><p>You are responsible for workouts, messages, profile information, and images you submit. Do not post unlawful, abusive, infringing, deceptive, or unsafe content. You give WAITS permission to host and display your content as needed to operate the service.</p>
  <h2>Subscriptions and Billing</h2><p>On iOS, paid subscriptions are processed by Apple as in-app purchases. Prices and billing intervals are shown before purchase. Subscriptions renew automatically until canceled through your Apple Account subscription settings. Restore Purchases is available in WAITS Settings. Deleting a WAITS account does not automatically cancel an Apple subscription.</p>
  <h2>Acceptable Conduct</h2><p>Do not harass others, impersonate another person, interfere with the service, attempt unauthorized access, scrape member information, or use WAITS to facilitate illegal or dangerous activity.</p>
  <h2>Account Suspension or Termination</h2><p>WAITS may restrict or terminate access when reasonably necessary to protect members, enforce these terms, comply with law, or maintain the service. You may stop using WAITS at any time.</p>
  <h2>Service Availability</h2><p>The service may change, experience interruptions, or contain errors. WAITS is provided on an “as available” basis to the extent permitted by law.</p>
  <h2>Limitation of Liability</h2><p>To the extent permitted by law, WAITS is not responsible for indirect, incidental, or consequential losses, injuries arising from workouts, or conduct between members.</p>
  <h2>Changes</h2><p>These terms may be updated as the service evolves. The current version and effective date will remain available on this page.</p>
  <h2>Contact</h2><p>Questions about these terms can be sent to <a href="mailto:support@waits.app">support@waits.app</a>.</p>
`)

const privacy = page('Privacy Policy', `
  <h2>Introduction</h2><p>WAITS respects your privacy. This Privacy Policy explains how we collect, use, store, and disclose information when you use the app and related services.</p>
  <h2>Information We Collect</h2><ul><li><strong>Account and Profile Information:</strong> name, email, avatar, and other profile fields you provide.</li><li><strong>Subscription Information:</strong> On iOS, subscriptions are processed by Apple. We use Adapty to synchronize subscription status and feature access. We do not receive or store your full payment-card number.</li><li><strong>User-Provided Content:</strong> workouts, messages, profile information, and uploaded images.</li><li><strong>Usage and Device Data:</strong> logs, analytics, device metadata, and technical information used to operate and improve WAITS.</li></ul>
  <h2>How We Use Information</h2><ul><li>Provide and maintain WAITS features.</li><li>Manage subscription status and premium access.</li><li>Respond to support requests and communicate important updates.</li><li>Analyze usage, improve the service, and detect abuse.</li></ul>
  <h2>Third-Party Services</h2><p>We use Apple and Adapty for iOS subscriptions and Supabase for authentication, app data, storage, and server-side functions. These providers have their own privacy practices.</p>
  <h2>Data Security</h2><p>We implement reasonable technical and organizational measures to protect your information. However, no method of transmission over the internet is completely secure.</p>
  <h2>Your Rights and Choices</h2><p>You may access, correct, or delete your account information through WAITS or by contacting us. You can also opt out of certain communications.</p>
  <h2>Children’s Privacy</h2><p>WAITS is not directed to children under 13, and we do not knowingly collect personal information from children under 13.</p>
  <h2>Data Retention</h2><p>We retain personal data as long as necessary to provide WAITS and fulfill the purposes described in this policy, unless a longer period is required by law.</p>
  <h2>Contact</h2><p>For privacy questions or requests, email <a href="mailto:privacy@waits.app">privacy@waits.app</a>.</p>
  <h2>Changes to This Policy</h2><p>We may update this policy as WAITS evolves. The current version and effective date will remain available on this page.</p>
`)

Deno.serve((request: Request) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { ...PAGE_HEADERS, allow: 'GET, HEAD' } })
  }
  const path = new URL(request.url).pathname.replace(/\/+$/, '')
  const html = path.endsWith('/terms') ? terms : path.endsWith('/privacy') ? privacy : null
  if (!html) return new Response('Not found', { status: 404, headers: PAGE_HEADERS })
  return new Response(request.method === 'HEAD' ? null : html, { status: 200, headers: PAGE_HEADERS })
})
