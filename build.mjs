import { readFileSync, writeFileSync } from 'node:fs'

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
