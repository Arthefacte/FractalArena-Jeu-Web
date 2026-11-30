/* Généré par tools/precompile.mjs depuis campaign-story.jsx — NE PAS ÉDITER. */
(function () {
/* Standalone archive reader. No combat, wallet or save actions. */
const {
  useState,
  useEffect,
  useRef
} = React;
const I = window.FA_I18N,
  book = window.FA_CAMPAIGN_CHRONICLE;
const order = ["prologue", "ledger", "blocks", "refuge"];
const titles = {
  prologue: "CAMP_STORY_PROLOGUE",
  ledger: "CAMP_STORY_LEDGER",
  blocks: "CAMP_STORY_BLOCKS",
  refuge: "REF_CHAPTER"
};
const coverPages = {
  prologue: 0,
  ledger: 1,
  blocks: 1,
  refuge: 0
};
function tr(key, ...args) {
  const entry = book.text[key],
    lang = I.getLang();
  let i = 0;
  return (entry?.[lang] || entry?.FR || "").replace(/%[sd]/g, () => String(args[i++] ?? ""));
}
const langCode = () => ({
  FR: "fr",
  EN: "en",
  ZH: "zh-CN"
})[I.getLang()] || "fr";
function StoryImage({
  panel,
  hero = false
}) {
  const lang = I.getLang();
  const desktop = panel.imagesByLang?.[lang] || panel.image;
  const mobile = panel.mobileImagesByLang?.[lang] || panel.mobileImage;
  return /*#__PURE__*/React.createElement("picture", null, mobile && /*#__PURE__*/React.createElement("source", {
    media: "(max-width:600px)",
    srcSet: mobile
  }), /*#__PURE__*/React.createElement("img", {
    src: desktop,
    alt: hero ? "" : panel.descriptionKey ? tr(panel.descriptionKey) : panel.description || "",
    loading: hero ? "lazy" : "eager",
    decoding: "async"
  }));
}
function StoryReader({
  chapter,
  onClose,
  onContinue
}) {
  const [page, setPage] = useState(0);
  const panels = book.chapters[chapter],
    panel = panels[page],
    heading = useRef(null);
  const last = page === panels.length - 1,
    chapterTitle = tr(titles[chapter]);
  const name = p => p.titleKey ? tr(p.titleKey) : p.title;
  const move = delta => setPage(n => Math.max(0, Math.min(n + delta, panels.length - 1)));
  useEffect(() => {
    heading.current?.focus({
      preventScroll: true
    });
    heading.current?.closest(".chronicle-reader")?.scrollIntoView({
      block: "start"
    });
  }, [page]);
  return /*#__PURE__*/React.createElement("section", {
    className: "chronicle-reader",
    lang: langCode(),
    "aria-label": chapterTitle,
    onKeyDown: e => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
  }, /*#__PURE__*/React.createElement("header", {
    className: "story-reader-head"
  }, /*#__PURE__*/React.createElement("span", null, chapterTitle), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "story-button",
    onClick: onClose
  }, I.t("NAV_HISTOIRE"))), /*#__PURE__*/React.createElement("article", {
    className: "story-page"
  }, /*#__PURE__*/React.createElement("div", {
    className: "story-page-art"
  }, /*#__PURE__*/React.createElement(StoryImage, {
    key: chapter + page,
    panel: panel
  }), /*#__PURE__*/React.createElement("span", null, panel.locationKey ? tr(panel.locationKey) : panel.location)), /*#__PURE__*/React.createElement("div", {
    className: "story-page-copy"
  }, /*#__PURE__*/React.createElement("span", {
    className: "story-label"
  }, tr("CAMP_STORY_PAGE_COUNT", page + 1, panels.length)), /*#__PURE__*/React.createElement("h2", {
    ref: heading,
    tabIndex: -1
  }, name(panel)), page === 0 && chapter === "ledger" && /*#__PURE__*/React.createElement("p", {
    className: "story-context"
  }, tr("CAMP_LEDGER_TIME")), page === 0 && chapter === "refuge" && /*#__PURE__*/React.createElement("p", {
    className: "story-context"
  }, tr("CHRONICLE_REFUGE_CONTEXT")), (panel.captionKey || panel.caption) && /*#__PURE__*/React.createElement("p", null, panel.captionKey ? tr(panel.captionKey) : panel.caption), panel.lines.map((line, j) => /*#__PURE__*/React.createElement("blockquote", {
    key: j
  }, /*#__PURE__*/React.createElement("cite", null, line.speakerKey ? tr(line.speakerKey) : line.speaker), /*#__PURE__*/React.createElement("p", null, tr("CAMP_STORY_QUOTE", line.textKey ? tr(line.textKey) : line.text)))), last && !onContinue && /*#__PURE__*/React.createElement("p", {
    className: "story-context"
  }, tr("CHRONICLE_END")))), /*#__PURE__*/React.createElement("div", {
    className: "story-reader-nav"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "story-button",
    disabled: page === 0,
    onClick: () => move(-1)
  }, tr("CAMP_STORY_PREVIOUS")), /*#__PURE__*/React.createElement("nav", {
    "aria-label": tr("CAMP_STORY_PAGES", chapterTitle)
  }, panels.map((p, j) => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: j,
    "aria-current": page === j ? "step" : undefined,
    "aria-label": tr("CAMP_STORY_PAGE_LABEL", j + 1, name(p)),
    onClick: () => setPage(j)
  }, j + 1))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "story-button story-button-primary",
    onClick: last ? onContinue || onClose : () => move(1)
  }, last ? onContinue ? tr("CHRONICLE_CONTINUE") : I.t("NAV_HISTOIRE") : tr("CAMP_STORY_NEXT"))));
}
function ChronicleStory() {
  const [chapter, setChapter] = useState(null),
    focusReturn = useRef(null),
    grid = useRef(null);
  const open = id => {
    focusReturn.current = id;
    setChapter(id);
  };
  useEffect(() => {
    if (!chapter && focusReturn.current) grid.current?.querySelector('[data-chapter="' + focusReturn.current + '"]')?.focus();
  }, [chapter]);
  if (chapter) {
    const next = order[order.indexOf(chapter) + 1];
    return /*#__PURE__*/React.createElement(StoryReader, {
      key: chapter,
      chapter: chapter,
      onClose: () => setChapter(null),
      onContinue: next ? () => setChapter(next) : undefined
    });
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "chronicle-library",
    lang: langCode(),
    "aria-label": tr("CHRONICLE_TITLE")
  }, /*#__PURE__*/React.createElement("header", {
    className: "story-cover-new"
  }, /*#__PURE__*/React.createElement("div", {
    className: "story-cover-art"
  }, /*#__PURE__*/React.createElement(StoryImage, {
    panel: book.chapters.prologue[0],
    hero: true
  })), /*#__PURE__*/React.createElement("div", {
    className: "story-cover-copy"
  }, /*#__PURE__*/React.createElement("span", {
    className: "story-label"
  }, tr("CAMP_STORY_KICKER")), /*#__PURE__*/React.createElement("h2", null, tr("CAMP_COVER_TITLE")), /*#__PURE__*/React.createElement("p", null, tr("CAMP_COVER_DESC")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "story-button story-button-primary",
    onClick: () => open("prologue")
  }, tr("CAMP_STORY_READ")))), /*#__PURE__*/React.createElement("div", {
    className: "story-library-head"
  }, /*#__PURE__*/React.createElement("h2", null, tr("CHRONICLE_MORE")), /*#__PURE__*/React.createElement("span", null, tr("CHRONICLE_WIP"))), /*#__PURE__*/React.createElement("div", {
    className: "story-chapter-grid",
    ref: grid
  }, order.map(id => /*#__PURE__*/React.createElement("button", {
    type: "button",
    "data-chapter": id,
    key: id,
    onClick: () => open(id)
  }, /*#__PURE__*/React.createElement("span", {
    className: "story-chapter-art"
  }, /*#__PURE__*/React.createElement(StoryImage, {
    panel: book.chapters[id][coverPages[id]],
    hero: true
  })), /*#__PURE__*/React.createElement("strong", null, tr(titles[id])), /*#__PURE__*/React.createElement("small", null, tr("CAMP_STORY_LENGTH", book.chapters[id].length))))));
}
window.ChronicleStory = ChronicleStory;
})();
