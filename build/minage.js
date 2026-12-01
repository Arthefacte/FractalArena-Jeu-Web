/* Généré par tools/precompile.mjs depuis minage.jsx — NE PAS ÉDITER. */
(function () {
/* Minage : flux en lecture seule de l'explorateur Fractal Mempool. */
const {
  useFA
} = window;
const I18N = window.FA_I18N;
const feed = window.FA_CHAIN_LIVE;
const locale = {
  FR: "fr-FR",
  EN: "en-GB",
  ZH: "zh-CN"
};
function ChainCore() {
  return /*#__PURE__*/React.createElement("svg", {
    className: "chain-core",
    viewBox: "0 0 112 108",
    fill: "none",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    className: "chain-core-base",
    d: "M32 80h48l16 12-16 10H32L16 92Z M23 94h67"
  }), /*#__PURE__*/React.createElement("path", {
    className: "chain-core-side",
    d: "m56 78 35-19V32L56 51Z"
  }), /*#__PURE__*/React.createElement("path", {
    className: "chain-core-front",
    d: "M21 32v27l35 19V51Z"
  }), /*#__PURE__*/React.createElement("path", {
    className: "chain-core-top",
    d: "M21 32 56 13l35 19-35 19Z"
  }), /*#__PURE__*/React.createElement("path", {
    className: "chain-core-grooves",
    d: "m36 32 20-11 20 11-20 11Zm-6 13 16 9v8l-16-9Zm35 9 17-9m-17 15 17-9m-17 15 13-7M56 51v27"
  }), /*#__PURE__*/React.createElement("path", {
    className: "chain-core-lamp",
    d: "m49 32 7-4 7 4-7 4Zm-16 17 8 5v3l-8-5Z"
  }));
}
function MiningHardware({
  lang
}) {
  const [hardware, setHardware] = React.useState(undefined);
  React.useEffect(() => {
    const gpu = window.FA_GPU_HASHRATE;
    const raw = gpu?.detectGpu();
    const detected = gpu?.resolveGpu(raw);
    setHardware(detected ? {
      ...detected,
      memory: detected.nom ? gpu.rendererMemory(raw) : null
    } : null);
  }, []);
  const estimate = Number.isFinite(hardware?.gh) ? window.FA_MINAGE_UI?.formaterGh(hardware.gh, lang) : null;
  const hasGpu = Boolean(hardware?.nom);
  const origin = estimate ? hardware.mesure ? "minage.qualityReference" : "minage.qualityEstimated" : hardware === undefined ? "REF_LOADING" : hasGpu ? "minage.qualityNoReference" : "minage.gpuUnavailable";
  return /*#__PURE__*/React.createElement("section", {
    className: "mining-hardware mining-dossier",
    "aria-labelledby": "mining-hardware-title"
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "mining-dossier-kicker"
  }, I18N.t("minage.localReadout")), /*#__PURE__*/React.createElement("h2", {
    id: "mining-hardware-title"
  }, I18N.t("minage.machine"))), /*#__PURE__*/React.createElement("span", {
    className: "mining-dossier-status",
    "data-quality": estimate ? hardware.mesure ? "reference" : "estimate" : "none",
    role: "status"
  }, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }), I18N.t(origin))), /*#__PURE__*/React.createElement("div", {
    className: "mining-dossier-body"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mining-dossier-art",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 180 93",
    fill: "none"
  }, /*#__PURE__*/React.createElement("path", {
    className: "mining-gpu-edge",
    d: "M17 69V25l10-10h130l11 11v44l-8 9H29Zm-4-48v51l11 12h137l13-13V22l-12-12H24zM40 79v7h53v-7m-50 3v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4M13 28H6v35h7m-7-30H2m4 10H2m4 10H2"
  }), /*#__PURE__*/React.createElement("path", {
    className: "mining-gpu-circuit",
    d: "M30 24h47l8 7h21l8-7h37m-121 46h46l9-7h21l8 7h36m-76-51h33m-39 55h44M153 32h9m-9 6h9m-9 6h9m-9 6h9m-9 6h9"
  }), /*#__PURE__*/React.createElement("g", {
    className: "mining-gpu-fans"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "53",
    cy: "47",
    r: "18"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "127",
    cy: "47",
    r: "18"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "53",
    cy: "47",
    r: "4"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "127",
    cy: "47",
    r: "4"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m53 43-7-9m11 13 10-6m-14 10 7 10m-11-14-10 6m88-10-7-9m11 13 10-6m-14 10 7 10m-11-14-10 6"
  })), /*#__PURE__*/React.createElement("path", {
    className: "mining-gpu-light",
    d: "M89 39h8v16h-8zm-60 32h20m85-47h16"
  }))), /*#__PURE__*/React.createElement("dl", null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I18N.t("minage.gpuLabel")), /*#__PURE__*/React.createElement("dd", null, hardware === undefined ? I18N.t("REF_LOADING") : hardware?.nom || I18N.t("minage.gpuUnavailable"))), /*#__PURE__*/React.createElement("div", {
    className: "mining-dossier-rate"
  }, /*#__PURE__*/React.createElement("dt", null, I18N.t("minage.hashrateLabel")), /*#__PURE__*/React.createElement("dd", null, estimate || I18N.t("minage.indisponible"))), /*#__PURE__*/React.createElement("div", {
    className: "mining-dossier-memory"
  }, /*#__PURE__*/React.createElement("dt", null, I18N.t("minage.vramLabel")), /*#__PURE__*/React.createElement("dd", null, hardware?.memory ? hardware.memory.value + " " + I18N.t("minage.vram" + hardware.memory.unit) : I18N.t("minage.vramUnknown"))))), /*#__PURE__*/React.createElement("p", null, I18N.t("minage.hardwareNote")));
}
function Minage() {
  const {
    g
  } = useFA();
  const [data, setData] = React.useState({
    status: "loading",
    newId: null,
    updatedAt: 0,
    blocks: []
  });
  React.useEffect(() => {
    if (!feed) {
      setData(s => ({
        ...s,
        status: "offline"
      }));
      return;
    }
    let previousTip = null;
    return feed.subscribe(next => {
      const tip = next.blocks.at(-1);
      if (previousTip && tip && tip.height > previousTip.height && next.newId === tip.id && next.status !== "offline") window.FA_SFX?.play("block");
      if (tip) previousTip = tip;
      setData(next);
    });
  }, []);
  const lang = locale[g.lang] || locale.FR;
  const num = new Intl.NumberFormat(lang);
  const tip = data.blocks.at(-1);
  return /*#__PURE__*/React.createElement("section", {
    className: "container minage",
    "aria-label": I18N.t("minage.titre")
  }, /*#__PURE__*/React.createElement("section", {
    className: "chain-observatory chain-live",
    "aria-labelledby": "chain-observatory-title",
    "data-reduced-motion": g.options?.reducedMotion ? "true" : undefined
  }, /*#__PURE__*/React.createElement("header", {
    className: "chain-observatory-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "chain-observatory-crest",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/fb-badge.webp",
    alt: "",
    width: "58",
    height: "58"
  })), /*#__PURE__*/React.createElement("div", {
    className: "chain-observatory-name"
  }, /*#__PURE__*/React.createElement("span", null, "Fractal Bitcoin"), /*#__PURE__*/React.createElement("h2", {
    id: "chain-observatory-title"
  }, I18N.t("CHAIN_CREATION_TITLE"))), /*#__PURE__*/React.createElement("span", {
    className: "chain-observatory-mode",
    "data-state": data.status,
    role: "status"
  }, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }), I18N.t("CHAIN_" + data.status.toUpperCase()))), /*#__PURE__*/React.createElement("div", {
    className: "chain-observatory-track"
  }, data.blocks.length > 0 ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "chain-track-caption",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("CHAIN_RECENT")), /*#__PURE__*/React.createElement("span", null, "SHA-256")), data.newId && /*#__PURE__*/React.createElement("div", {
    key: data.newId,
    className: "chain-propagation",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("ol", {
    className: "chain-block-list",
    "aria-label": I18N.t("CHAIN_RECENT")
  }, data.blocks.map((block, i) => /*#__PURE__*/React.createElement("li", {
    key: block.id,
    "data-older": i < data.blocks.length - 4 ? "true" : undefined,
    "data-tip": block.id === tip.id ? "true" : undefined,
    "data-new": block.id === data.newId ? "true" : undefined
  }, /*#__PURE__*/React.createElement("a", {
    href: feed.origin + "/block/" + block.id,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": I18N.t("CHAIN_OPEN_BLOCK", num.format(block.height))
  }, /*#__PURE__*/React.createElement(ChainCore, null), /*#__PURE__*/React.createElement("span", {
    className: "chain-block-number"
  }, "#", block.height), block.id === data.newId && /*#__PURE__*/React.createElement("span", {
    className: "chain-lock-ring",
    "aria-hidden": "true"
  })))))) : /*#__PURE__*/React.createElement("p", {
    className: "chain-live-empty"
  }, I18N.t(data.status === "offline" ? "CHAIN_UNAVAILABLE" : "CHAIN_WAITING"))), /*#__PURE__*/React.createElement("footer", {
    className: "chain-observatory-key"
  }, tip && /*#__PURE__*/React.createElement("div", {
    className: "chain-tip-data"
  }, /*#__PURE__*/React.createElement("span", {
    className: "chain-tip-height"
  }, I18N.t("CHAIN_TIP", num.format(tip.height))), /*#__PURE__*/React.createElement("span", {
    className: "chain-tip-time"
  }, /*#__PURE__*/React.createElement("small", null, I18N.t(data.status === "offline" ? "CHAIN_STALE" : "CHAIN_BLOCK_TIME")), /*#__PURE__*/React.createElement("time", {
    dateTime: new Date(tip.timestamp * 1000).toISOString()
  }, new Intl.DateTimeFormat(lang, {
    dateStyle: "short",
    timeStyle: "medium"
  }).format(tip.timestamp * 1000))), /*#__PURE__*/React.createElement("span", {
    className: "chain-tip-hash"
  }, /*#__PURE__*/React.createElement("small", null, I18N.t("CHAIN_HASH")), /*#__PURE__*/React.createElement("code", {
    title: tip.id
  }, tip.id.slice(0, 6), "\u2026", tip.id.slice(-8)))), /*#__PURE__*/React.createElement("a", {
    className: "chain-explorer-link",
    href: "https://mempool.fractalbitcoin.io/blocks",
    target: "_blank",
    rel: "noopener noreferrer"
  }, "Mempool ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2197")))), /*#__PURE__*/React.createElement(MiningHardware, {
    lang: g.lang
  }));
}
Object.assign(window, {
  Minage
});
})();
