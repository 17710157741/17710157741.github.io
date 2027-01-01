// The preview is read-only. Commit changes only when the player presses the price button.
function makeArmory(profile, save, note, play) {
  const $ = (id) => document.getElementById(id);
  const { gear, skins, prices } = Tide;
  const icons = [
    "M3 19h8l6-5h16v6H21l-5 4H9l-5 3z M33 16h12v2H33 M20 20l-3 7h-5l3-6 M26 20l2 5h-5l-1-5 M15 10h14v2H15z M18 12v2m8-2v2",
    "M7 17h27v6H7z M34 19h8v2h-8 M15 23l-5 6 M10 29l-3-1-1 3 4 1z M19 9h19l-4-4m4 4-4 4 M7 11h7",
    "M15 5l6 3h6l6-3 5 5-4 5 2 17H12l2-17-4-5z M16 20h16M17 25h14M21 21v8m6-8v8 M19 8v7h10V8",
    "M6 9l8-5 7 5-2 20-6 4-6-4z M8 13h11M8 24h11 M28 9l7-5 7 5-1 20-6 4-5-4z M30 13h11M30 24h11",
    "M18 5h11v8H18z M18 23h11v8H18z M4 17h17v3H4z M24 18h19m-6-6 6 6-6 6M31 13l3-5m-3 15 3 5",
  ];
  let tab = "gear",
    part = 0,
    skin = 0,
    angle = -0.95,
    drag = null;
  const button = $("purchase"),
    rack = $("rack"),
    info = $("detail"),
    stage = $("inspect");
  const level = (item, n) =>
    item.base + item.delta * n + (item.id === "bolt" || item.id === "pierce" ? "%" : "");
  function refresh() {
    $("wallet").textContent = "金币 " + profile.cash.toLocaleString("zh-CN");
    for (const n of document.querySelectorAll("#bench [data-tab]"))
      n.setAttribute("aria-pressed", n.dataset.tab === tab);
    rack.className = tab;
    let cost = 0,
      action = "",
      lock = "";
    if (tab === "gear") {
      rack.innerHTML = gear
        .map((item, i) => {
          const n = profile.kit[item.id];
          return (
            '<button data-pick="' +
            i +
            '" aria-pressed="' +
            (i === part) +
            '"><svg viewBox="0 0 48 36"><path d="' +
            icons[i] +
            '"/></svg>' +
            item.name +
            "<small>Lv." +
            (n + 1) +
            "</small></button>"
          );
        })
        .join("");
      const item = gear[part],
        n = profile.kit[item.id],
        max = n >= prices.length;
      cost = prices[n] ?? 0;
      info.innerHTML =
        "<div><strong>" +
        item.name +
        "</strong><b>" +
        item.unit +
        "　" +
        level(item, n) +
        (max ? "" : " → " + level(item, n + 1)) +
        '</b></div><div class="steps">' +
        Array.from(
          { length: prices.length + 1 },
          (_, i) => '<i class="' + (i <= n ? "done" : "") + '"></i>',
        ).join("") +
        "</div><p>" +
        (item.id === "pierce"
          ? "穿箱保留 " +
            Tide.retained("wood", n) +
            "%" +
            (max ? "" : " → " + Tide.retained("wood", n + 1) + "%") +
            "。直击不变，爆头仍一击致命。"
          : item.desc) +
        "</p>";
      if (max) lock = "已满级　Lv." + (n + 1);
      action = "升级至 Lv." + (n + 2) + "　·　" + cost + " 金币";
    } else {
      rack.innerHTML = skins
        .map((s, i) => {
          const owned = profile.owned.includes(i);
          const state =
            i === profile.kit.skin
              ? "已装备"
              : owned
                ? "已拥有"
                : s.cups
                  ? s.cups + " 杯"
                  : s.price + " 金币";
          return (
            '<button data-pick="' +
            i +
            '" aria-pressed="' +
            (i === skin) +
            '"><i style="background:linear-gradient(120deg,' +
            s.colors[0] +
            " 30%," +
            s.colors[1] +
            " 30% 55%," +
            s.colors[2] +
            " 55% 78%," +
            s.colors[3] +
            ' 78%)"></i>' +
            s.name +
            "<small>" +
            state +
            "</small></button>"
          );
        })
        .join("");
      const s = skins[skin],
        owned = profile.owned.includes(skin);
      info.innerHTML =
        "<div><strong>" +
        s.name +
        "</strong><b>已收集 " +
        profile.owned.length +
        " / " +
        skins.length +
        "</b></div><p>" +
        s.pattern +
        " · 服装、头盔与枪械同步换装，不影响属性。</p>";
      cost = owned ? 0 : s.price;
      if (profile.kit.skin === skin) lock = "已装备";
      else if (s.cups && !owned) lock = "再获得 " + (s.cups - profile.cups) + " 杯自动解锁";
      action = owned ? "装备套装" : "购买并装备　·　" + s.price + " 金币";
    }
    button.disabled = !!lock || cost > profile.cash;
    button.textContent =
      lock ||
      (button.disabled ? cost + " 金币　·　还差 " + (cost - profile.cash) + " 金币" : action);
  }
  $("bench").onclick = (e) => {
    const el = e.target.closest("button");
    if (!el) return;
    if (el.dataset.tab) {
      tab = el.dataset.tab;
      skin = profile.kit.skin;
      refresh();
      return;
    }
    if (el.dataset.pick != null) {
      if (tab === "gear") part = Number(el.dataset.pick);
      else skin = Number(el.dataset.pick);
      refresh();
      return;
    }
    if (el !== button || button.disabled) return;
    let message;
    if (tab === "gear") {
      const item = gear[part],
        n = profile.kit[item.id],
        price = prices[n];
      if (price === undefined || price > profile.cash) return;
      profile.cash -= price;
      profile.kit[item.id]++;
      message = item.name + "　Lv." + (n + 2);
    } else {
      const s = skins[skin];
      if (!profile.owned.includes(skin)) {
        if (s.cups || s.price > profile.cash) return;
        profile.cash -= s.price;
        profile.owned.push(skin);
      }
      profile.kit.skin = skin;
      message = "已装备 · " + s.name;
    }
    save();
    refresh();
    play("take", 0.68);
    note(message);
    button.animate([{ transform: "scale(.96)" }, { transform: "scale(1)" }], { duration: 220 });
  };
  stage.onpointerdown = (e) => {
    stage.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: DuelView.point(e).x };
  };
  stage.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    angle += (DuelView.point(e).x - drag.x) * 0.017;
    drag.x = DuelView.point(e).x;
  };
  stage.onpointerup = stage.onlostpointercapture = stage.onpointercancel = () => (drag = null);
  return {
    refresh,
    open() {
      tab = "gear";
      part = 0;
      skin = profile.kit.skin;
      angle = -0.95;
      drag = null;
      $("armory").hidden = false;
      $("bench").scrollTop = 0;
      refresh();
    },
    preview() {
      const r = DuelView.rect(stage),
        c = DuelView.rect($("world"));
      return {
        skin: tab === "skin" ? skin : profile.kit.skin,
        angle,
        w: r.width,
        h: r.height - 12,
        x: r.x - c.x + r.width / 2,
        y: r.y - c.y + r.height / 2 - 5,
      };
    },
  };
}
