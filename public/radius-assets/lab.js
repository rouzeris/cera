(() => {
  const host = document.querySelector("#dials");
  if (!window.DialKit) {
    host.textContent = "Nie udało się otworzyć suwaków DialKit.";
    return;
  }
  const { createDialKit, createDialRoot } = window.DialKit;
  const frame = document.querySelector("#app");
  const presets = {
    soft: { Przyciski: 16, Kategorie: 18, "Pola tekstowe": 14 },
    round: { Przyciski: 24, Kategorie: 24, "Pola tekstowe": 20 },
  };
  let original = false,
    applyingPreset = false;
  const choose = (id) =>
    ["original", "soft", "round"].forEach((x) =>
      document.getElementById(x).setAttribute("aria-pressed", String(x === id)),
    );
  const panel = createDialKit("Promień narożników (px)", {
    Przyciski: [16, 0, 28, 1],
    Kategorie: [18, 0, 28, 1],
    "Pola tekstowe": [14, 0, 28, 1],
  });
  createDialRoot({
    target: host,
    mode: "inline",
    theme: "dark",
    defaultOpen: true,
  });
  const summary = (v) =>
    Object.entries(v)
      .map(([k, n]) => k + ": " + n + " px")
      .join(" · ");
  function render(v) {
    document.getElementById("values").textContent = original
      ? "Oryginalne zaokrąglenia w Cera"
      : summary(v);
    const doc = frame.contentDocument;
    if (!doc?.head) return;
    let style = doc.getElementById("cera-radius-lab");
    if (!style) {
      style = doc.createElement("style");
      style.id = "cera-radius-lab";
      doc.head.append(style);
    }
    style.textContent = original
      ? ""
      : [
          "button:not([role=tab]),[role=button]:not([role=tab]) {border-radius:" +
            v.Przyciski +
            "px!important}",
          "[aria-pressed]:is(button,[role=button]):not([role=tab]) {border-radius:" +
            v.Kategorie +
            "px!important}",
          "textarea,input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]) {border-radius:" +
            v["Pola tekstowe"] +
            "px!important}",
          '[aria-pressed]:is(button,[role=button])[data-testid^="journal-track-"] {border-radius:' +
            v.Przyciski +
            "px!important}",
        ].join("\n");
  }
  panel.subscribe((v) => {
    if (!applyingPreset) {
      original = false;
      choose("");
    }
    render(v);
  });
  choose("soft");
  frame.addEventListener("load", () => render(panel.getValues()));
  document.getElementById("original").onclick = () => {
    original = true;
    choose("original");
    render(panel.getValues());
  };
  for (const [id, values] of Object.entries(presets)) {
    document.getElementById(id).onclick = () => {
      applyingPreset = true;
      original = false;
      panel.setValues(values);
      applyingPreset = false;
      choose(id);
      render(panel.getValues());
    };
  }
  document.getElementById("copy").onclick = async () => {
    const status = document.getElementById("copy-status");
    if (original) {
      status.textContent = "Aktualnie oglądasz oryginał.";
      return;
    }
    try {
      await navigator.clipboard.writeText(summary(panel.getValues()));
      status.textContent = "Skopiowano.";
    } catch {
      status.textContent = "Zaznacz wartości powyżej, żeby je skopiować.";
    }
  };
})();
