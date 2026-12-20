import { readFileSync } from "node:fs";
import path from "node:path";

export const dynamic = "force-static";

// Reuse the checked-in kinematics and part placements rather than carrying a
// second copy. The project mount scopes the standalone viewer to the React
// stage. Geometry is not inlined here: the stage loads it from the compressed
// opera-hand.glb and passes it in, together with the site's own three.js.
export function GET() {
  const standalone = readFileSync(path.join(process.cwd(), "public/projects/opera/viewer.html"), "utf8");
  const scripts = [...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 2) throw new Error("Unexpected OPERA viewer source");
  const full = scripts[1][1];
  const dataStart = full.indexOf("const [assets,instances]=");
  if (dataStart < 0) throw new Error("OPERA viewer data block changed");
  const literalStart = full.indexOf("=[", dataStart) + 1;
  let depth = 0, literalEnd = literalStart;
  for (; literalEnd < full.length; literalEnd++) {
    if (full[literalEnd] === "[") depth++;
    else if (full[literalEnd] === "]" && --depth === 0) break;
  }
  const [, instances] = JSON.parse(full.slice(literalStart, literalEnd + 1)) as [unknown, unknown[]];
  const geometryBlock = /function bytes\(s\)\{[\s\S]*?geometries\[id\]=g\}/;
  const rest = full.slice(literalEnd + 1).replace(/^;/, "");
  if (!geometryBlock.test(rest)) throw new Error("OPERA geometry block changed");
  const engine = `const instances=${JSON.stringify(instances)};` + rest.replace(geometryBlock, "");
  const wheel = engine.indexOf("canvas.addEventListener('wheel'");
  const afterWheel = engine.indexOf("updateShell();new ResizeObserver", wheel);
  if (wheel < 0 || afterWheel < 0) throw new Error("OPERA wheel integration point changed");

  const source = (engine.slice(0, wheel) + `
    const wheelCamera=(event)=>{
      // Unmodified wheel events belong to the native project scroller.
      if(!event.ctrlKey && !event.metaKey && !event.shiftKey) return;
      event.preventDefault();
      if(pointers.size) return;
      const unit=event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1;
      if(event.ctrlKey||event.metaKey) zoomBy(Math.exp(-event.deltaY*unit*.003));
      else {panBy(-event.deltaX*unit,-event.deltaY*unit);draw();}
    };
    canvas.addEventListener('wheel',wheelCamera,{passive:false});
  ` + engine.slice(afterWheel))
    .replace("const T=THREE,canvas=document.querySelector('canvas'),renderer=", "const T=THREE,renderer=")
    .replace("document.querySelector('output')", "output")
    .replaceAll("zoom=1", "zoom=1.12")
    .replace("amount.value=factor*100;", "amount.value=factor*100;amount.style.setProperty('--opera-progress',(factor*100)+'%');")
    .replaceAll(/document\.getElementById\('(zoomIn|zoomOut)'\)/g, "$1")
    .replaceAll("Drag to orbit · Shift-drag to pan · Pinch or use +/− to zoom", "Drag to rotate. Click a part to name it.")
    .replace("info.textContent=selected?.userData.label||", "info.dataset.selected=selected?'true':'';info.textContent=selected?.userData.label||")
    .replace("play.textContent=factor>.5?'Collapse':'Explode'", "playLabel.textContent=factor>.5?'Collapse':'Explode';play.setAttribute('aria-pressed',String(factor>.5))")
    .replace("new ResizeObserver(draw).observe(canvas);window.OPERA=", "const resizeObserver=new ResizeObserver(draw);resizeObserver.observe(canvas);const api=");

  const body = `
  (() => {
    window.mountOperaStage=(root,THREE,geometries)=>{
      const by=name=>root.querySelector('[data-opera="'+name+'"]');
      const canvas=by('canvas'),grip=by('grip'),play=by('play'),playLabel=by('playLabel'),amount=by('amount'),info=by('info'),mode=by('mode'),output=by('output'),reset=by('reset'),zoomIn=by('zoomIn'),zoomOut=by('zoomOut');
      ${source}
      if(!info.textContent) info.textContent='Drag to rotate. Click a part to name it.';
      window.OPERA=api;
      return ()=>{
        animation++;stopGrip();clearGesture();resizeObserver.disconnect();
        canvas.removeEventListener('wheel',wheelCamera);
        for(const key of ['onpointerdown','onpointermove','onpointerup','onpointercancel','onlostpointercapture','oncontextmenu']) canvas[key]=null;
        amount.oninput=null; for(const button of [grip,play,reset,zoomIn,zoomOut])button.onclick=null;
        const disposed=new Set();
        scene.traverse(o=>{for(const resource of [o.geometry,o.material]) if(resource&&!disposed.has(resource)){disposed.add(resource);resource.dispose();}});
        renderer.dispose();
        if(window.OPERA===api) delete window.OPERA;
      };
    };
  })();`;
  return new Response(body, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
}
