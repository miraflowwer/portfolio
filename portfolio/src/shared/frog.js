    // One frog, everywhere. It crouches, leaps along an arc and lands on a pad in the picture.
    // Its size follows the pad, so a far pad makes a small frog.
    const FROG_BASE = 160, FROG_ON_PAD = .5, FROG_SEAT = .38, LEAP_STEPS = 14, CROUCH = 130;
    const frogArt = $('.local img').dataset.frog;
    function makeFrog(stage,spots) {
      const node = layerNode('hopper','span'), shade = element('i'), body = element('img');
      body.src = frogArt; body.alt = ''; body.width = body.height = FROG_BASE;
      node.append(shade,body);
      stage.append(node);
      let at = 0, facing = 1, running = [], landed = Promise.resolve(), resting = [0,0,1];
      function spot(index) {
        // A pad is placed by its center. Its layout holds still while the page around it is moving.
        const pad = spots[index];
        return [pad.offsetLeft,pad.offsetTop+pad.offsetHeight*(FROG_SEAT-.5),pad.offsetWidth*FROG_ON_PAD/FROG_BASE];
      }
      const pose = ([x,y,size]) => 'translate('+x+'px,'+y+'px) scale('+size+')';
      const stop = () => { for (const step of running) step.cancel(); running = []; };
      // A pad's name rises to make room for the frog.
      const seat = () => spots.forEach((pad,index) => pad.classList.toggle('seated',index===at));
      function sit(index = at) {
        stop();
        at = index;
        seat();
        resting = spot(at);
        node.style.transform = pose(resting);
      }
      function leap(index,{from,wait = 0} = {}) {
        let start = from || resting;
        // Leaping again in mid-air starts from wherever the frog is now.
        if (!from && running.length) {
          const now = new DOMMatrix(getComputedStyle(node).transform);
          start = [now.e,now.f,now.a];
        }
        stop();
        at = index;
        seat();
        const end = resting = spot(index), dx = end[0]-start[0], far = Math.hypot(dx,end[1]-start[1]);
        node.style.transform = pose(end);
        if (Math.abs(dx)>4) facing = dx<0 ? -1 : 1;
        const flat = (x,y) => ({transform:'scaleX('+facing*x+') rotate(0deg) scaleY('+y+')'});
        body.style.transform = flat(1,1).transform;
        if (reduced() || !node.animate) return landed = Promise.resolve();
        const time = 520+Math.min(420,far*.55), height = FROG_BASE*end[2]*.55+Math.min(170,far*.26), path = [], air = [];
        for (let i=0;i<=LEAP_STEPS;i++) {
          const t = i/LEAP_STEPS, mix = k => start[k]+(end[k]-start[k])*t, speed = Math.abs(1-2*t);
          path.push({transform:pose([mix(0),mix(1)-height*4*t*(1-t),mix(2)])});
          // Long while climbing and falling, round at the top.
          air.push({transform:'scaleX('+facing*(1.02-.1*speed)+') rotate('+(-13+26*t)+'deg) scaleY('+(.98+.14*speed)+')'});
        }
        const play = (target,frames,options) => { const run = target.animate(frames,options); running.push(run); return run; };
        const off = wait+CROUCH, down = off+time;
        const flight = play(node,path,{duration:time,delay:off,fill:'backwards'});
        play(body,[flat(1,1),flat(1.12,.78)],{duration:CROUCH,delay:wait,easing:'ease-out'});
        play(body,air,{duration:time,delay:off});
        play(body,[flat(1.16,.74),flat(.96,1.06),flat(1,1)],{duration:380,delay:down,easing:'ease-out'});
        // The shadow belongs to the pad, so it fades while the frog is in the air.
        play(shade,[{opacity:1},{opacity:0,offset:.15},{opacity:0,offset:.8},{opacity:1}],{duration:time,delay:off});
        return landed = flight.finished.then(() => rippleUnder(spots[index]),() => {});
      }
      new ResizeObserver(() => { if (stage.offsetWidth) sit(); }).observe(stage);
      if (stage.offsetWidth) sit();
      return {leap,sit,get at() { return at; },get landed() { return landed; }};
    }

    // The next page opens like a ripple, from wherever the visitor or the frog last touched the water.
    let rippleFrom;
    const rippleAt = node => {
      const box = node.getBoundingClientRect();
      rippleFrom = [box.left+box.width/2,box.top+box.height/2];
    };
    document.addEventListener('click',event => {
      const link = event.target.closest('a[href^="#"]');
      if (link) event.detail ? rippleFrom = [event.clientX,event.clientY] : rippleAt(link);
    },true);

    // Home's four pads are its navigation. The frog lands on the one you choose, then the page follows.
    const padStage = $('.lilypads'), padLinks = $$('a',padStage);
    const homeFrog = makeFrog(padStage,padLinks);
    let chosenPad = false;
    function hopHome() {
      if (chosenPad || page!==opening || padStage.querySelector('a:hover,a:focus-visible')) return;
      homeFrog.leap(wrap(homeFrog.at+1,padLinks.length));
    }
    padLinks.forEach((link,index) => {
      const visit = () => { if (!chosenPad && homeFrog.at!==index) homeFrog.leap(index); };
      link.addEventListener('pointerenter',event => { if (event.pointerType==='mouse') visit(); });
      link.addEventListener('focus',() => { if (link.matches(':focus-visible')) visit(); });
      link.addEventListener('click',event => {
        if (chosenPad || reduced() || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        chosenPad = true;
        // Pointing at a pad may have started this leap already.
        (homeFrog.at===index ? homeFrog.landed : homeFrog.leap(index)).then(() => {
          chosenPad = false;
          rippleAt(link);
          if (page===opening) go(link.hash);
        });
      });
    });

    // On other pages the frog leaps in from the side and takes one pad.
    const perches = new Map();
    function frogArrives(view) {
      const stage = $('.perches',view);
      if (!stage || !stage.offsetWidth) return;
      const pad = $('.perch',stage);
      if (!perches.has(view)) perches.set(view,makeFrog(stage,[pad]));
      const size = pad.offsetWidth*FROG_ON_PAD/FROG_BASE;
      perches.get(view).leap(0,{from:[pad.offsetLeft-innerWidth*.3,pad.offsetTop+pad.offsetHeight,size],wait:420});
    }
