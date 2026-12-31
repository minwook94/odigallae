import { readFileSync, writeFileSync, rmSync } from 'node:fs'

// Only the public, SDK-domain-restricted JavaScript key belongs in the browser.
const key = process.env.KAKAO_JS_KEY?.trim()
if (key) {
  if (!/^[a-f0-9]{32}$/i.test(key)) throw new Error('Invalid public Kakao JS key')
  const file = 'dist/map-provider.js'
  const source = readFileSync(file, 'utf8')
  const slot = /^const siteKakaoKey='[a-f0-9]*'$/im
  if (!slot.test(source)) throw new Error('Missing Kakao JS key slot')
  writeFileSync(file, source.replace(slot, "const siteKakaoKey='" + key + "'"))
}

// Give each generated map provider a content-specific URL, even when only the key changes.
const { createHash } = await import('node:crypto')
const provider = readFileSync('dist/map-provider.js')
const version = createHash('sha256').update(provider).digest('hex').slice(0, 16)
const asset = 'map-provider.' + version + '.js'
writeFileSync('dist/' + asset, provider)
const html = readFileSync('dist/index.html', 'utf8')
writeFileSync('dist/index.html', html.replace(/src="map-provider(?:\.[a-f0-9]+)?\.js"/, 'src="' + asset + '"'))

// Set the publisher first for site verification. Only add the slot after approval.
const publisher = process.env.ADSENSE_CLIENT?.trim()
const unit = process.env.ADSENSE_SLOT?.trim()
if (publisher && !/^ca-pub-\d{16}$/.test(publisher)) throw Error('Invalid ADSENSE_CLIENT')
if (unit && (!publisher || !/^\d{10}$/.test(unit))) throw Error('Invalid ADSENSE_SLOT or missing client')
const page = readFileSync('dist/index.html','utf8')
  .replace(/<!-- sponsor:start -->[\s\S]*?<!-- sponsor:end -->/g,'')
const block = value => '<!-- sponsor:start -->'+value+'<!-- sponsor:end -->'
let output = page
if (!publisher) rmSync("dist/ads.txt",{force:true})
if (publisher) {
  output = output.replace('</head>',block('<meta name="google-adsense-account" content="'+publisher+'">')+'</head>')
  writeFileSync('dist/ads.txt','google.com, '+publisher.slice(3)+', DIRECT, f08c47fec0942fa0\n')
}
if (unit) {
  const banner = `<aside id="sponsor" aria-label="광고" hidden style="margin:40px auto 0;max-width:100%;text-align:center">
    <div style="font-size:12px;color:var(--muted);margin-bottom:10px">광고</div>
    <ins class="adsbygoogle" style="display:block" data-ad-client="${publisher}" data-ad-slot="${unit}" data-ad-format="horizontal" data-full-width-responsive="true"></ins>
  </aside><script defer src="/placement.js"></script>`
  output = output.replace('</section></main>',block(banner)+'</section></main>')
}
writeFileSync('dist/index.html',output)
