(() => {
  if (!['odigallae.com','www.odigallae.com'].includes(location.hostname)) return
  const regions = [...document.querySelectorAll('.sponsor')]
  const requested = new Set()
  let loaded = false, loading = false, failed = false
  function sync() {
    for (const region of regions) {
      const slot = region.querySelector('ins')
      const pos = Number(region.dataset.after)
      const eligible = !pos || (!['#map','#saved'].includes(location.hash) &&
        document.querySelectorAll('.directory .card').length >= pos)
      region.hidden = failed || !eligible || slot.dataset.adStatus === 'unfilled'
      if (region.hidden || !region.clientWidth || requested.has(slot)) continue
      if (!loading) {
        loading = true
        const sdk = document.createElement('script')
        sdk.async = true
        sdk.crossOrigin = 'anonymous'
        sdk.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + slot.dataset.adClient
        sdk.onerror = () => { failed = true; sync() }
        sdk.onload = () => { loaded = true; sync() }
        document.head.append(sdk)
      }
      if (loaded && !requested.has(slot)) {
        requested.add(slot)
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}) }
        catch { region.remove() }
      }
    }
  }
  const observer = new MutationObserver(sync)
  regions.forEach(r=>observer.observe(r.querySelector('ins'),{attributes:true,attributeFilter:['data-ad-status']}))
  window.addEventListener('directory-render',sync)
  sync()
})()
