    // The résumé page never scrolls. Zooming and dragging move the sheet inside its frame.
    function initResume() {
      const stacked=matchMedia(UPRIGHT);
      const PAGE_W=612, PAGE_H=792, MOST=5, STEP=1.4, CLICK_ZOOM=2.2, NUDGE=80, TAP=5, SETTLE=140;
      const view=$('#resume'), frame=$('.sheet-frame',view), sheet=$('.sheet',view), readout=$('output',view);
      const [smaller,larger]=$$('[data-zoom-step]',view);
      const touches=new Map();
      let fitted=1, rest={x:0,y:0};
      let now={zoom:1,x:0,y:0}, goal={...now}, moving, drawn=0, settling;
      const clamp=(value,low,high) => Math.min(high,Math.max(low,value));
      // A side that fits rests in place. A longer side can be dragged edge to edge, with a little air.
      function hold(place,length,first,room,home) {
        const air=24;
        return length+air*2<=room ? clamp(home-(length-first)/2,0,room-length) : clamp(place,room-length-air,air);
      }
      function bound({zoom,x,y}) {
        if (zoom<=1.001) return {zoom:1,...rest};
        const w=PAGE_W*fitted, h=PAGE_H*fitted;
        return {zoom, x:hold(x,w*zoom,w,frame.clientWidth,rest.x), y:hold(y,h*zoom,h,frame.clientHeight,rest.y)};
      }
      function place() {
        const scale=fitted*now.zoom;
        // While the zoom changes the browser only stretches the drawn page. Once it rests, the page is drawn sharp at its real size.
        if (!drawn) drawn=scale;
        frame.classList.toggle('magnified',now.zoom>1.001);
        sheet.style.transform='translate('+now.x+'px,'+now.y+'px) scale('+scale/drawn+')';
        clearTimeout(settling);
        if (Math.abs(scale/drawn-1)>1e-4) settling=setTimeout(sharpen,SETTLE,scale);
        else if (sheet.style.width==='') sharpen(scale);
      }
      function sharpen(scale) {
        drawn=scale;
        sheet.style.width=PAGE_W*scale+'px';
        sheet.style.height=PAGE_H*scale+'px';
        sheet.style.transform='translate('+now.x+'px,'+now.y+'px)';
      }
      function label() {
        readout.textContent=Math.round(goal.zoom*100)+'%';
        smaller.disabled=goal.zoom<=1.001;
        larger.disabled=goal.zoom>=MOST-.001;
        frame.classList.toggle('closer',goal.zoom>1.001);
      }
      function glideOn() {
        const far=['zoom','x','y'].some(key => Math.abs(goal[key]-now[key])>(key==='zoom'?.001:.3));
        for (const key of ['zoom','x','y']) now[key]=far ? now[key]+(goal[key]-now[key])*.2 : goal[key];
        place();
        moving=far ? requestAnimationFrame(glideOn) : 0;
      }
      function aim(spot,smooth=true) {
        goal=bound(spot);
        label();
        if (smooth && !reduced()) { moving ||= requestAnimationFrame(glideOn); return; }
        cancelAnimationFrame(moving); moving=0;
        now={...goal};
        place();
      }
      // Keep the point under the cursor still while the page grows around it.
      function zoomAt(zoom,x,y,smooth) {
        zoom=clamp(zoom,1,MOST);
        const growth=zoom/goal.zoom;
        aim({zoom, x:x-(x-goal.x)*growth, y:y-(y-goal.y)*growth},smooth);
      }
      const middle=() => [frame.clientWidth/2,frame.clientHeight/2];
      function within(event) {
        const box=frame.getBoundingClientRect();
        return [event.clientX-box.left,event.clientY-box.top];
      }
      function measure() {
        const w=frame.clientWidth, h=frame.clientHeight;
        if (!w || !h) return;
        const side=parseFloat(getComputedStyle($('.resume-side',view)).left), foot=stacked.matches && !narrow.matches ? 28 : narrow.matches ? 0 : 20;
        fitted=Math.min((w-side*(stacked.matches?2:1))/PAGE_W,(h-foot)/PAGE_H);
        const margin=stacked.matches ? w : w-side;
        rest={x:(margin-PAGE_W*fitted)/2, y:0};
        aim(goal,false);
        sharpen(fitted*now.zoom);
      }
      for (const button of [smaller,larger]) button.addEventListener('click',() =>
        zoomAt(goal.zoom*(button===larger?STEP:1/STEP),...middle()));

      // A trackpad pinch arrives as a wheel with Ctrl held, except in Safari, which sends gestures.
      frame.addEventListener('wheel',event => {
        event.preventDefault();
        const unit=event.deltaMode ? 16 : 1;
        if (event.ctrlKey || event.metaKey) zoomAt(goal.zoom*Math.exp(-clamp(event.deltaY*unit,-60,60)*.01),...within(event),false);
        else if (goal.zoom>1.001) aim({...goal, x:goal.x-event.deltaX*unit, y:goal.y-event.deltaY*unit},false);
      },{passive:false});
      let pinchFrom;
      frame.addEventListener('gesturestart',event => { event.preventDefault(); pinchFrom=goal.zoom; });
      frame.addEventListener('gesturechange',event => {
        event.preventDefault();
        if (!touches.size) zoomAt(pinchFrom*event.scale,...within(event),false);
      });

      let travelled=0;
      frame.addEventListener('pointerdown',event => {
        if (event.button) return;
        if (!touches.size) travelled=0;
        touches.set(event.pointerId,within(event));
      });
      frame.addEventListener('pointermove',event => {
        const before=touches.get(event.pointerId);
        if (!before) return;
        const after=within(event), other=[...touches].find(([id]) => id!==event.pointerId)?.[1];
        travelled+=Math.hypot(after[0]-before[0],after[1]-before[1]);
        touches.set(event.pointerId,after);
        if (travelled<=TAP) return;
        // Capturing only once a drag begins leaves plain clicks to the links.
        if (!frame.hasPointerCapture(event.pointerId)) frame.setPointerCapture(event.pointerId);
        frame.classList.add('held');
        if (other) {
          const spread=point => Math.hypot(point[0]-other[0],point[1]-other[1]);
          zoomAt(goal.zoom*spread(after)/Math.max(1,spread(before)),(after[0]+other[0])/2,(after[1]+other[1])/2,false);
        }
        if (goal.zoom>1.001) {
          const share=other ? .5 : 1;
          aim({...goal, x:goal.x+(after[0]-before[0])*share, y:goal.y+(after[1]-before[1])*share},false);
        }
      });
      for (const type of ['pointerup','pointercancel']) addEventListener(type,event => {
        if (touches.delete(event.pointerId) && !touches.size) frame.classList.remove('held');
      });
      // A click zooms to that spot, and a second one returns to the whole page.
      frame.addEventListener('click',event => {
        if (travelled>TAP) { event.preventDefault(); event.stopPropagation(); return; }
        if (event.target.closest('a') || !event.target.closest('.sheet')) return;
        if (goal.zoom>1.001) aim({zoom:1});
        else zoomAt(CLICK_ZOOM,...within(event));
      },true);
      frame.addEventListener('dragstart',event => event.preventDefault());
      view.addEventListener('keydown',event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const {key}=event;
        if (key==='+' || key==='=') zoomAt(goal.zoom*STEP,...middle());
        else if (key==='-') zoomAt(goal.zoom/STEP,...middle());
        else if (key==='0' || key==='Escape' && goal.zoom>1.001) aim({zoom:1});
        else if (key.startsWith('Arrow') && goal.zoom>1.001) {
          const x=key==='ArrowLeft' ? NUDGE : key==='ArrowRight' ? -NUDGE : 0, y=key==='ArrowUp' ? NUDGE : key==='ArrowDown' ? -NUDGE : 0;
          aim({...goal, x:goal.x+x, y:goal.y+y});
        } else return;
        event.preventDefault();
      });
      // Tabbing to a link on a zoomed sheet makes the browser scroll the frame. Bring the link in by moving the sheet.
      frame.addEventListener('scroll',() => { frame.scrollTop=frame.scrollLeft=0; });
      sheet.addEventListener('focusin',event => {
        if (goal.zoom<=1.001 || !event.target.matches(':focus-visible')) return;
        const box=event.target.getBoundingClientRect(), [x,y]=within({clientX:box.left+box.width/2,clientY:box.top+box.height/2}), [cx,cy]=middle();
        aim({...goal, x:goal.x+cx-x, y:goal.y+cy-y});
      });
      new ResizeObserver(measure).observe(frame);
    }
