/* Standalone archive reader. No combat, wallet or save actions. */
const {useState,useEffect,useRef}=React;
const I=window.FA_I18N, book=window.FA_CAMPAIGN_CHRONICLE;
const order=["prologue","ledger","blocks","refuge"];
const titles={prologue:"CAMP_STORY_PROLOGUE",ledger:"CAMP_STORY_LEDGER",blocks:"CAMP_STORY_BLOCKS",refuge:"REF_CHAPTER"};
const coverPages={prologue:0,ledger:1,blocks:1,refuge:0};
function tr(key,...args){
 const entry=book.text[key],lang=I.getLang();let i=0;
 return (entry?.[lang]||entry?.FR||"").replace(/%[sd]/g,()=>String(args[i++]??""));
}
const langCode=()=>({FR:"fr",EN:"en",ZH:"zh-CN"})[I.getLang()]||"fr";
function StoryImage({panel,hero=false}){
 const lang=I.getLang();
 const desktop=panel.imagesByLang?.[lang]||panel.image;
 const mobile=panel.mobileImagesByLang?.[lang]||panel.mobileImage;
 return <picture>
  {mobile&&<source media="(max-width:600px)" srcSet={mobile} />}
  <img src={desktop} alt={hero?"":panel.descriptionKey?tr(panel.descriptionKey):panel.description||""} loading={hero?"lazy":"eager"} decoding="async" />
 </picture>;
}
function StoryReader({chapter,onClose,onContinue}){
 const [page,setPage]=useState(0);
 const panels=book.chapters[chapter], panel=panels[page], heading=useRef(null);
 const last=page===panels.length-1, chapterTitle=tr(titles[chapter]);
 const name=p=>p.titleKey?tr(p.titleKey):p.title;
 const move=delta=>setPage(n=>Math.max(0,Math.min(n+delta,panels.length-1)));
 useEffect(()=>{heading.current?.focus({preventScroll:true});heading.current?.closest(".chronicle-reader")?.scrollIntoView({block:"start"});},[page]);
 return <section className="chronicle-reader" lang={langCode()} aria-label={chapterTitle} onKeyDown={e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}
  if(e.key==="Escape"){e.preventDefault();onClose();}
 }}>
  <header className="story-reader-head"><span>{chapterTitle}</span><button type="button" className="story-button" onClick={onClose}>{I.t("NAV_HISTOIRE")}</button></header>
  <article className="story-page">
   <div className="story-page-art"><StoryImage key={chapter+page} panel={panel}/><span>{panel.locationKey?tr(panel.locationKey):panel.location}</span></div>
   <div className="story-page-copy">
    <span className="story-label">{tr("CAMP_STORY_PAGE_COUNT",page+1,panels.length)}</span>
    <h2 ref={heading} tabIndex={-1}>{name(panel)}</h2>
    {page===0&&chapter==="ledger"&&<p className="story-context">{tr("CAMP_LEDGER_TIME")}</p>}
    {page===0&&chapter==="refuge"&&<p className="story-context">{tr("CHRONICLE_REFUGE_CONTEXT")}</p>}
    {(panel.captionKey||panel.caption)&&<p>{panel.captionKey?tr(panel.captionKey):panel.caption}</p>}
    {panel.lines.map((line,j)=><blockquote key={j}><cite>{line.speakerKey?tr(line.speakerKey):line.speaker}</cite><p>{tr("CAMP_STORY_QUOTE",line.textKey?tr(line.textKey):line.text)}</p></blockquote>)}
    {last&&!onContinue&&<p className="story-context">{tr("CHRONICLE_END")}</p>}
   </div>
  </article>
  <div className="story-reader-nav">
   <button type="button" className="story-button" disabled={page===0} onClick={()=>move(-1)}>{tr("CAMP_STORY_PREVIOUS")}</button>
   <nav aria-label={tr("CAMP_STORY_PAGES",chapterTitle)}>{panels.map((p,j)=><button type="button" key={j} aria-current={page===j?"step":undefined} aria-label={tr("CAMP_STORY_PAGE_LABEL",j+1,name(p))} onClick={()=>setPage(j)}>{j+1}</button>)}</nav>
   <button type="button" className="story-button story-button-primary" onClick={last?(onContinue||onClose):()=>move(1)}>{last?(onContinue?tr("CHRONICLE_CONTINUE"):I.t("NAV_HISTOIRE")):tr("CAMP_STORY_NEXT")}</button>
  </div>
 </section>;
}
function ChronicleStory(){
 const [chapter,setChapter]=useState(null), focusReturn=useRef(null), grid=useRef(null);
 const open=id=>{focusReturn.current=id;setChapter(id);};
 useEffect(()=>{if(!chapter&&focusReturn.current)grid.current?.querySelector('[data-chapter="'+focusReturn.current+'"]')?.focus();},[chapter]);
 if(chapter){
  const next=order[order.indexOf(chapter)+1];
  return <StoryReader key={chapter} chapter={chapter} onClose={()=>setChapter(null)} onContinue={next?()=>setChapter(next):undefined}/>;
 }
 return <section className="chronicle-library" lang={langCode()} aria-label={tr("CHRONICLE_TITLE")}>
  <header className="story-cover-new">
   <div className="story-cover-art"><StoryImage panel={book.chapters.prologue[0]} hero/></div>
   <div className="story-cover-copy"><span className="story-label">{tr("CAMP_STORY_KICKER")}</span>
    <h2>{tr("CAMP_COVER_TITLE")}</h2><p>{tr("CAMP_COVER_DESC")}</p>
    <button type="button" className="story-button story-button-primary" onClick={()=>open("prologue")}>{tr("CAMP_STORY_READ")}</button>
   </div>
  </header>
  <div className="story-library-head"><h2>{tr("CHRONICLE_MORE")}</h2><span>{tr("CHRONICLE_WIP")}</span></div>
  <div className="story-chapter-grid" ref={grid}>{order.map(id=><button type="button" data-chapter={id} key={id} onClick={()=>open(id)}>
   <span className="story-chapter-art"><StoryImage panel={book.chapters[id][coverPages[id]]} hero/></span>
   <strong>{tr(titles[id])}</strong><small>{tr("CAMP_STORY_LENGTH",book.chapters[id].length)}</small>
  </button>)}</div>
 </section>;
}
window.ChronicleStory=ChronicleStory;
