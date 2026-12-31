(() => {
  const region = document.getElementById('sponsor')
  if (!region || !['odigallae.com','www.odigallae.com'].includes(location.hostname)) return
  const slot = region.querySelector('ins')
  let started = false
  function sync() {
    const home = !['#saved','#map'].includes(location.hash)
    region.hidden = !home || slot.dataset.adStatus === 'unfilled'
    if (region.hidden || started || !region.clientWidth) return
    started = true
    const sdk = document.createElement('script')
    sdk.async = true
    sdk.crossOrigin = 'anonymous'
    sdk.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + slot.dataset.adClient
    sdk.onerror = () => { region.remove() }
    sdk.onload = () => {
      function display() {
        if (region.hidden || !region.clientWidth) return
        window.removeEventListener('hashchange',display)
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}) }
        catch { region.remove() }
      }
      window.addEventListener('hashchange',display)
      display()
    }
    document.head.append(sdk)
  }
  new MutationObserver(sync).observe(slot,{attributes:true,attributeFilter:['data-ad-status']})
  window.addEventListener('hashchange',sync)
  sync()
})()
