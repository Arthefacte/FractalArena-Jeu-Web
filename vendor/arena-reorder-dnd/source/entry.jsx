// UI-only adapter for the existing Arène defense swap callback.
import React from "react";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, pointerWithin, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, rectSwappingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const slots = Object.freeze(["arena-defense-0", "arena-defense-1", "arena-defense-2"]);
const GripContext = React.createContext(null);
const copy = {
  FR: { grip:n=>"Échanger la place de "+n, role:"poignée de déplacement", help:"Maintiens la poignée et glisse sur un autre emplacement pour échanger les places. Au clavier : Espace, flèches, Espace pour déposer, Échap pour annuler.",
    start:n=>n+" sélectionné.", over:(n,p)=>n+" vers "+p+".", end:(n,p)=>n+" échangé vers "+p+".", cancel:"Déplacement annulé. La formation ne change pas." },
  EN: { grip:n=>"Swap position of "+n, role:"drag handle", help:"Hold the handle and drag to another slot to swap. Keyboard: Space, arrow keys, Space to drop, Escape to cancel.",
    start:n=>n+" picked up.", over:(n,p)=>n+" towards "+p+".", end:(n,p)=>n+" swapped to "+p+".", cancel:"Move cancelled. Formation unchanged." },
  ZH: { grip:n=>"交换"+n+"的位置", role:"拖动手柄", help:"按住手柄拖到另一个位置即可交换。键盘：空格选中，方向键移动，空格放下，Esc 取消。",
    start:n=>"已选中"+n+"。", over:(n,p)=>n+"移向"+p+"。", end:(n,p)=>n+"已交换到"+p+"。", cancel:"移动已取消，阵型不变。" }
};
const tr=lang=>copy[lang]||copy.EN;
const same=(a,b)=>a.length===b.length&&a.every((id,i)=>Object.is(id,b[i]));
const valid=selected=>Array.isArray(selected)&&selected.length===3&&new Set(selected).size===3&&selected.every(id=>id!==null&&id!==undefined);
const reduced=()=>document.documentElement.dataset.reducedMotion==="true"||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches===true;
const detect=args=>args.pointerCoordinates?pointerWithin(args):closestCenter(args);
const idIndex=id=>slots.indexOf(id);

function Lineup({selected,canDrag,labels,names,lang,onReorder,children,as:Container="ol",direct=false,...props}) {
  const pointer=useSensor(PointerSensor,{activationConstraint:{distance:7}});
  const keyboard=useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates,...(direct?{keyboardCodes:{start:["Space"],cancel:["Escape"],end:["Space"]}}:{})});
  const sensors=useSensors(pointer,keyboard);
  const snapshot=React.useRef(null), lastDrop=React.useRef(null);
  const latest=React.useRef(null);
  latest.current={selected,canDrag,onReorder};
  const text=tr(lang);
  const name=id=>names[idIndex(id)]||"";
  const position=id=>labels[idIndex(id)]||"";
  const announcements={
    onDragStart:({active})=>text.start(name(active.id)),
    onDragOver:({active,over})=>over&&idIndex(over.id)>=0?text.over(snapshot.current?.name||name(active.id),position(over.id)):undefined,
    onDragEnd:()=>lastDrop.current?text.end(lastDrop.current.name,lastDrop.current.position):text.cancel,
    onDragCancel:()=>text.cancel
  };
  function start({active}) {
    const current=latest.current;
    snapshot.current=null; lastDrop.current=null;
    if(current.canDrag&&valid(current.selected)&&idIndex(active.id)>=0) snapshot.current={ids:[...current.selected],from:idIndex(active.id),name:name(active.id)};
  }
  function finish({active,over}) {
    // Drop is exactly one swap (never arrayMove or a chain of intermediate state changes).
    const old=snapshot.current; snapshot.current=null; lastDrop.current=null;
    const current=latest.current;
    const from=idIndex(active?.id),to=idIndex(over?.id);
    if(!old||!current.canDrag||!valid(current.selected)||!same(old.ids,current.selected)||old.from!==from||from<0||to<0||from===to)return;
    current.onReorder(from,to);
    lastDrop.current={name:old.name,position:position(over.id)};
  }
  return <DndContext sensors={sensors} collisionDetection={detect} autoScroll={false}
    accessibility={{screenReaderInstructions:{draggable:text.help},announcements}}
    onDragStart={start} onDragEnd={finish} onDragCancel={()=>{snapshot.current=null;}}>
    <SortableContext items={slots} strategy={rectSwappingStrategy}>
      <Container {...props} data-fa-arena-dnd={canDrag?"enabled":"disabled"}>{children}</Container>
    </SortableContext>
  </DndContext>;
}

function Station({slot,disabled,children,lang,as:Container="li",visualOnly=false,...props}) {
  const motionOff=reduced();
  const {setNodeRef,setActivatorNodeRef,attributes,listeners,transform,transition,isDragging,isOver}
    =useSortable({id:slots[slot],disabled,transition:motionOff?null:undefined,animateLayoutChanges:()=>false});
  const style=visualOnly?{...props.style,"--team-drag-transform":CSS.Translate.toString(transform)||"none","--team-drag-transition":motionOff?"none":transition||"none"}:{...props.style,transform:CSS.Transform.toString(transform),transition:motionOff?undefined:transition};
  return <GripContext.Provider value={{setActivatorNodeRef,attributes,listeners,disabled,lang}}>
    <Container {...props} ref={setNodeRef} style={style} data-arena-dnd-active={isDragging?"true":undefined}
      data-arena-dnd-over={isOver&&!isDragging?"true":undefined}>{children}</Container>
  </GripContext.Provider>;
}

function Grip({unitName}) {
  const grip=React.useContext(GripContext);
  if(!grip)return null;
  const text=tr(grip.lang);
  return <button type="button" className="arene-defense-dnd-grip" data-fa="arene-defense-dnd-grip"
    ref={grip.setActivatorNodeRef} disabled={grip.disabled} {...grip.attributes} {...grip.listeners}
    aria-label={text.grip(unitName)} aria-roledescription={text.role} title={text.grip(unitName)}>
    <svg viewBox="0 0 20 24" width="18" height="22" aria-hidden="true" focusable="false">
      {[4,12,20].map(y=><g key={y}><circle cx="6" cy={y} r="2.1"/><circle cx="14" cy={y} r="2.1"/></g>)}
    </svg>
  </button>;
}
function PortraitGrip({unitName,children,...props}) {
  const grip=React.useContext(GripContext);
  if(!grip)return <button {...props}>{children}</button>;
  const text=tr(grip.lang);
  return <button {...props} ref={grip.setActivatorNodeRef} {...grip.attributes} {...grip.listeners}
    data-fa="team-portrait-grip" title={text.grip(unitName)} aria-label={props["aria-label"]}>
    {children}
  </button>;
}
window.FA_ARENA_DND=Object.freeze({Lineup,Station,Grip,PortraitGrip});
