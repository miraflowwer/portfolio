    // Keep a separate reading position for every visit, including filtered lists.
    const titles = {home:'Software Developer',work:'Selected work',about:'About',resume:'Résumé',contact:'Contact'};
    const mast = $('.mast');
    const navLinks = $$('header a[href^="#"]');
    const positionsByVisit = new Map();
    // Navigation stays above the aperture and changes ink as the new sky reaches it.
    let finishCut;
    function colorMast() {
      // Over the pond the header is bare. Over the page it gets paper behind it and the frog returns.
      const overPond=page===opening || page.id==='resume' || page.id==='contact' || scrollY<20;
      mast.classList.toggle('clear',overPond);
      const night=overPond && page.dataset.scene==='4';
      mast.classList.toggle('night',night);
      detailBox.classList.toggle('on-paper',!night);
    }
    let scrolled;
    const eachFrame=work=>{ scrolled ||= requestAnimationFrame(()=>{ scrolled=0; work(); }) };
    addEventListener('scroll',()=>{ if (!finishCut) eachFrame(()=>{ if (!finishCut) colorMast() }) },{passive:true});
    motionQuery.addEventListener('change',() => { if (reduced()) finishCut?.(); });
    const reveals=new Map();
    const duration=1220, glide='cubic-bezier(.38,.04,.3,1)';
    function spreadRing(x,y,reach) {
      const node=element('i','','ring');
      node.setAttribute('aria-hidden','true');
      node.style.translate=x+'px '+y+'px';
      document.body.append(node);
      node.animate([{transform:'scale(0)',opacity:.75},{transform:'scale('+reach/100+')',opacity:0}],{duration:720,easing:glide,fill:'both'}).finished.finally(()=>node.remove());
    }
    function reveal(to,top) {
      const effects=[];
      const frames=$$('.screen',to);
      // A growing clip has to be painted again on every frame. Phones and low tiers get a ring of light and a fade instead.
      const light=quality.tier==='low' || still() || coarse;
      function add(target,keys,duration,delay,easing) {
        effects.push(target.animate(keys,{duration,delay,easing,fill:'both'}));
      }
      const height=innerHeight;
      // The page opens as a ripple from the last touched spot. The final circle reaches the furthest corner.
      const [x,y]=rippleFrom || [innerWidth/2,height*.7];
      const reach=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,height-y))+20;
      if (light) {
        add(to,[{opacity:0},{opacity:1}],480,0,'ease-out');
        spreadRing(x,y,reach);
      } else {
        const ring=r=>'circle('+r+'px at '+x+'px '+(top+y)+'px)';
        add(to,[{clipPath:ring(0)},{clipPath:ring(reach)}],duration,0,glide);
      }
      if (!top && !light) for (const frame of frames) {
        const bounds=frame.getBoundingClientRect();
        if (bounds.bottom>0 && bounds.width) {
          const dy=(height-bounds.height)/2-bounds.top;
          add(frame,[{transform:'translateY('+dy+'px) scale(1.06)'},{transform:'none'}],duration,0,glide);
        }
      }
      // What lies under a banner is there from the start, so the ring never opens on blank paper.
      if (!light) for (const body of $$('.collection,.about-body,.case-body',to)) add(body,[{translate:'0 22px'},{translate:'0 0'}],duration,0,glide);
      const layers=['.banner h2,.contact h2,.bio,.resume-side,.sheet-frame,.opening-type,.case-intro','#letter,.address,.portrait,.roles,.case-cover','.elsewhere,.onward'];
      layers.forEach((selector,index)=>{
        for (const child of $$(selector,to)) {
          if (light) add(child,[{opacity:0},{opacity:1}],320,top ? 40 : 160,'ease-out');
          else add(child,[{opacity:0,translate:'0 22px'},{opacity:1,translate:'0 0'}],590,(top ? 60 : 390)+100*index,'cubic-bezier(.24,.12,.23,1)');
        }
      });
      return effects;
    }
    function cut(from,to) {
      const start=scrollY;
      // The opening is fixed to the page, so scrolling far during it would run past its edge.
      const onScroll=()=>{ if (finishCut===end && Math.abs(scrollY-start)>60) end() };
      if (from && !reveals.has(from)) reveals.set(from,[]);
      const end=(interrupted=false)=>{
        mast.style.removeProperty('transition-delay');
        removeEventListener('scroll',onScroll);
        to.classList.remove('arriving');
        finishCut=null;
        if (interrupted) return;
        for (const [view,effects] of reveals) {
          for (const effect of effects) effect.cancel();
          view.hidden=view!==to;
          view.classList.remove('out');
          for (const prop of ['top','z-index']) view.style.removeProperty(prop);
          view.inert=false;
        }
        reveals.clear();
        thawPonds();
        colorMast();
        releaseFilms();
      };
      finishCut=end;
      if (!from || reduced() || !to.animate) { end(); return }
      settlePace(duration+300);
      addEventListener('scroll',onScroll,{passive:true});
      if (!reveals.has(to)) reveals.set(to,reveal(to,scrollY));
      // A second click can reverse a partial opening, or open a third view over it.
      const stack=[...reveals.keys()], target=stack.indexOf(to);
      const wipes=[];
      let remaining=0;
      stack.forEach((view,i)=>{
        view.style.zIndex=i+1;
        const effects=reveals.get(view);
        const direction=i===target ? 1 : -1;
        for (const effect of effects) {
          const time=effect.currentTime || 0;
          const left=direction>0 ? effect.effect.getComputedTiming().endTime-time : time;
          if (i<target || left<=0) {
            effect.pause();
            continue;
          }
          if (effect.playbackRate!==direction) effect.playbackRate=direction;
          if (effect.playState!=='running') effect.play();
          if (effect===effects[0]) {
            remaining=Math.max(remaining,left);
            wipes.push(effect.finished);
          }
        }
      });
      mast.style.transitionDelay=remaining*.49+'ms';
      colorMast();
      Promise.all(wipes).then(()=>{ if (finishCut===end) end() },()=>{});
    }
    if ('scrollRestoration' in history) history.scrollRestoration='manual';
    let entry=history.state?.folio || 0, counter=entry;
    if (history.state?.folio == null) history.replaceState({folio:entry},'');
    const routeID=() => location.hash.slice(1) || 'home';
    const state=() => ({top:scrollY, focus:document.activeElement});
    const remember=() => positionsByVisit.set(entry,state());
    function go(hash) {
      const path=hash.slice(1);
      if (path === routeID()) {
        scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
        return;
      }
      remember();
      const next={folio:++counter, parent:routeID()};
      history.pushState(next,'',hash);
      present(next.folio);
    }
    function present(key) {
      const name=routeID(), [base,slug] = name.split('/');
      const index=base==='work' && slug ? slugs.indexOf(slug) : -1;
      const dest=index>=0 ? pages.find(section=>section.dataset.project===String(index)) : pages.find(section=>section.id===base);
      const to=dest || opening, from=page;
      const saved=positionsByVisit.get(key);
      entry=key;
      if (viewer.open) closeViewer();
      if (from!==to) {
        finishCut?.(true);
        to.classList.remove('out');
        to.style.removeProperty('top');
        to.inert=false;
      }
      if (from === to) { scrollTo(0,saved?.top||0); return }
      const offset=scrollY;
      if (from) {
        from.inert=true;
        from.style.top=-offset+'px';
        from.classList.add('out');
      }
      page=to;
      if (index>=0) prepareCase(index);
      warm(to);
      to.hidden=false;
      to.classList.add('arriving');
      document.title='Ardee Laraño | '+(index>=0?projects[index].title:titles[to.id]);
      for (const link of navLinks) {
        if (link.hash.slice(1)===to.dataset.page) link.setAttribute('aria-current','page');
        else link.removeAttribute('aria-current');
      }
      const focus=saved?.focus && to.contains(saved.focus) ? saved.focus : to;
      if (from) focus.focus({preventScroll:true});
      scrollTo(0,saved?.top || 0);
      document.documentElement.dataset.page=to.id;
      enterScene(to);
      syncMotion();
      cut(from,to);
      frogArrives(to);
    }
    document.addEventListener('click',event => {
      const link=event.target.closest('a[href^="#"]');
      if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      if (link.classList.contains('back-work') && history.state?.parent==='work') history.back();
      else go(link.hash);
    });
    addEventListener('popstate',event => {
      remember();
      const key=event.state?.folio ?? ++counter;
      if (event.state?.folio == null) history.replaceState({folio:key},'');
      present(key);
    });
    addEventListener('hashchange',() => {
      if ((page.dataset.project!==undefined ? 'work/'+slugs[page.dataset.project] : page.id) !== routeID()) present(history.state?.folio ?? ++counter);
    });
    document.addEventListener('keydown',event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || viewer.open || event.target.closest('dialog')) return;
      if (event.key==='Escape') {
        if (page.matches('.case-study')) {
          if (history.state?.parent && history.state.parent.indexOf('work/')!==0) history.back();
          else go('#work');
        }
        return;
      }
      if (event.target.matches('textarea,input,[contenteditable]')) return;
      const step=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
      if (step && page===opening) { event.preventDefault(); selectScene(scene+step) }
      if (step && page.id==='work' && gallery.classList.contains('showcase')) { event.preventDefault(); stepProject(step) }
    });
    for (const type of ['pointerover','touchstart','focusin']) document.addEventListener(type,event => {
      const target=event.target.closest?.('a[href^="#"]')?.hash.slice(1);
      const section=target && !target.includes('/') && pages.find(section=>section.id===target);
      if (section) warm(section);
    },{passive:true});
    // Once Home has settled, fetch the other chapters' first pictures, unless the visitor is saving data.
    addEventListener('load',()=>{
      if (saver) return;
      (window.requestIdleCallback || setTimeout)(async ()=>{ for (const section of pages) await warm(section) });
    });
    if (routeID() !== 'home') opening.hidden=true;
    present(entry);
    firstLook.then(() => {
      clearTimeout(startupFallback);
      document.documentElement.classList.remove('starting');
      if (page === opening && !finishCut && !reduced())
        for (const layer of $$('.screen',opening)) animate(layer,[{transform:'scale(1.065)'},{transform:'scale(1)'}],2150);
    });
