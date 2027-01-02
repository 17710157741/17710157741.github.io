// The site export supplies only the public slugs and display titles.
(() => {
  const games = [{"slug":"rotating-tetris","title":"旋转方块"},{"slug":"summer-valley","title":"画境"},{"slug":"trident-fighter","title":"极域战机"},{"slug":"backyard","title":"我的后院"},{"slug":"chai","title":"拆"},{"slug":"poop-riot","title":"便便大轰炸"},{"slug":"skyhook","title":"GOAT"},{"slug":"beachcomber","title":"赶海模拟器"},{"slug":"space-telescope","title":"太空望远镜模拟器"},{"slug":"breach-line","title":"破城火线"},{"slug":"tide-duel","title":"隔海狙击"},{"slug":"tofu-duel","title":"豆腐快跑！"},{"slug":"puff-rapids","title":"喷射战士"},{"slug":"gem-run","title":"宝石跑酷"},{"slug":"quick-dodge","title":"闪开啦！"}]
  const slug = location.pathname.split('/')[2]
  if (!games.some(game => game.slug === slug) || document.querySelector('lab-switcher')) return

  const host = document.createElement('lab-switcher')
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = `
    <style>
      :host { all:initial; position:fixed; z-index:2147483647; right:env(safe-area-inset-right,0px);
        top:clamp(54px,38%,calc(100% - 54px)); transform:translateY(-50%);
        font:500 14px/1.4 system-ui,"Microsoft YaHei",sans-serif; color:white; pointer-events:auto }
      * { box-sizing:border-box }
      button,a { color:inherit; font:inherit; cursor:pointer; text-decoration:none; -webkit-tap-highlight-color:transparent }
      button { border:0; background:none; padding:0 }
      :focus-visible { outline:2px solid #d5ff4f; outline-offset:-3px }
      #open { display:flex; flex-direction:column; gap:6px; align-items:center; justify-content:center;
        width:40px; height:94px; border:1px solid #ffffff47; border-right:0; border-radius:16px 0 0 16px;
        background:#0b1528db; box-shadow:0 3px 14px #0003; touch-action:none; user-select:none }
      #open span { writing-mode:vertical-rl; letter-spacing:2px }
      svg { display:block; width:18px; height:18px; color:#d5ff4f }
      dialog { width:min(660px,94vw); max-width:none; max-height:88vh; max-height:88dvh;
        padding:0; border:1px solid #ffffff29; border-radius:22px; background:#10141e;
        color:white; box-shadow:0 20px 70px #0009; overflow:hidden; margin:auto }
      dialog[open] { display:flex; flex-direction:column }
      dialog::backdrop { background:#020510ac; backdrop-filter:blur(5px) }
      header,footer { display:flex; align-items:center; justify-content:space-between; padding:8px 18px; flex:none }
      h2 { font-size:18px; margin:0 }
      #close { width:42px; height:42px; border-radius:50%; font:26px/1 system-ui; margin-right:-8px }
      nav { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); grid-auto-rows:max-content; gap:10px;
        overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:4px 16px 12px }
      nav a { position:relative; border-radius:12px; overflow:hidden; background:#202633; display:block }
      img { display:block; width:100%; aspect-ratio:2.35; object-fit:cover; pointer-events:none }
      b { display:block; padding:8px 10px; font-size:14px; font-weight:550 }
      [aria-current] { cursor:default; color:#d5ff4f }
      [aria-current]::before { content:"当前"; position:absolute; top:6px; left:6px; font-size:12px;
        color:#10141e; background:#d5ff4f; padding:2px 7px; border-radius:10px }
      footer { border-top:1px solid #ffffff1a; padding-block:0; color:#c8d2de }
      footer a { padding:13px 0 }
      @media(hover:hover) { nav a[href]:hover,#close:hover,#open:hover { background:#334056; color:#d5ff4f } }
      @media(max-width:520px) { nav { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; padding-inline:12px } }
      @media(max-height:500px) { dialog { max-height:96dvh } header { padding-block:0 } img { aspect-ratio:3.5 } }
    </style>
    <button id="open" type="button" aria-haspopup="dialog" aria-label="换游戏">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="2" y="2" width="6" height="6" rx="1.5"/><rect x="12" y="2" width="6" height="6" rx="1.5"/>
        <rect x="2" y="12" width="6" height="6" rx="1.5"/><rect x="12" y="12" width="6" height="6" rx="1.5"/>
      </svg><span>换游戏</span>
    </button>
    <dialog aria-labelledby="heading">
      <header><h2 id="heading">换游戏</h2><button id="close" aria-label="关闭" autofocus>×</button></header>
      <nav aria-label="游戏列表"></nav>
      <footer><a href="/#lab">返回游戏实验室</a></footer>
    </dialog>`
  document.body.append(host)
  const open = root.querySelector('#open')
  const dialog = root.querySelector('dialog')
  const nav = root.querySelector('nav')
  function populate() {
    for (const game of games) {
      const item = document.createElement('a')
      const url = '/lab/' + game.slug + '/'
      if (game.slug === slug) item.setAttribute('aria-current', 'page')
      else item.href = url
      const cover = new Image()
      cover.alt = ''
      cover.src = url + 'cover.webp'
      const title = document.createElement('b')
      title.textContent = game.title
      item.append(cover, title)
      nav.append(item)
    }
  }

  // Keep the game’s global input handlers out of menu interactions.
  for (const type of ['pointerdown','pointermove','pointerup','mousedown','mouseup','click',
    'touchstart','touchmove','touchend','wheel','keydown','keyup','keypress']) {
    root.addEventListener(type, event => event.stopPropagation())
  }
  let drag
  let moved = false
  // Keep the game canvas focused when moving the handle or opening via mouse.
  open.onmousedown = event => event.preventDefault()
  open.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return
    moved = false
    drag = { id:event.pointerId, y:event.clientY, center:host.getBoundingClientRect().top + open.offsetHeight/2 }
    open.setPointerCapture(event.pointerId)
  }
  open.onpointermove = event => {
    if (!drag || drag.id !== event.pointerId) return
    const dy = event.clientY - drag.y
    if (Math.abs(dy) < 6 && !moved) return
    moved = true
    host.style.top = 'clamp(54px,' + (100*(drag.center+dy)/innerHeight) + '%,calc(100% - 54px))'
  }
  open.onlostpointercapture = () => { drag = null }
  open.onclick = event => {
    if (moved && event.detail) return
    if (!nav.children.length) populate()
    dialog.showModal()
  }
  root.querySelector('#close').onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close()
  }
  dialog.onclose = () => {
    if (document.activeElement === host || document.activeElement === document.body) {
      const canvas = document.querySelector('canvas[tabindex]')
      if (canvas) canvas.focus({preventScroll:true})
      else open.blur()
    }
  }
})()
