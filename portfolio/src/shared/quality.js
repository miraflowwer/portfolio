    // Each tier draws the same scene with a different budget.
    // The live picture is limited by its number of pixels, so a small sharp screen and a large plain one cost the same.
    const budgets = {
      max:{vistaFps:60, liveScale:2, livePixels:3.2e6, airScale:1.5, petals:18, birds:true, ripples:5, sway:true},
      high:{vistaFps:60, liveScale:1.5, livePixels:1.6e6, airScale:1, petals:12, birds:true, ripples:4, sway:true},
      low:{vistaFps:30, liveScale:1, livePixels:.6e6, airScale:.75, petals:6, birds:false, ripples:2, sway:false}
    };
    const coarse = matchMedia('(pointer: coarse)').matches;
    if (coarse) for (const tier of ['max','high']) Object.assign(budgets[tier],{vistaFps:30,sway:false});
    const budget = () => budgets[quality.tier];
    const liveScale = (w,h) => { const b = budget(); return Math.min(devicePixelRatio,b.liveScale,Math.sqrt(b.livePixels/(w*h))); };
    // Below Low, Auto stops the motion altogether. Choosing a level by hand always brings it back.
    let stopped = false;
    const still = () => stopped && quality.choice === 'auto';
    const tierNames = {max:'Max',high:'High',low:'Low'};
    const detailBox = $('.detail-ctl');
    const detailMenu = $('.detail-menu');
    const detailToggle = $('.detail-toggle');
    const detailWatchers = [];
    const onDetailChange = watcher => detailWatchers.push(watcher);
    function labelDetail() {
      const automatic = quality.choice === 'auto';
      const label = automatic ? 'Auto, ' + tierNames[quality.tier] : tierNames[quality.tier];
      detailToggle.setAttribute('aria-label','Visual detail: ' + label);
      detailToggle.title = 'Visual detail: ' + label;
      $('small',detailMenu).textContent = (automatic ? tierNames[quality.tier] : tierNames[quality.guess]) + ' on this device';
      $('[value="' + quality.choice + '"]',detailMenu).checked = true;
    }
    function applyDetail(tier) {
      if (tier !== quality.tier) {
        quality.tier = tier;
        document.documentElement.dataset.detail = tier;
        detailWatchers.forEach(watcher => watcher());
      }
      labelDetail();
    }
    function chooseDetail(choice) {
      quality.choice = choice;
      try { localStorage.setItem('folio-detail',choice); } catch {}
      if (choice === 'auto' && stopped) stopStill();
      else document.documentElement.classList.remove('still');
      const same = (choice === 'auto' ? quality.guess : choice) === quality.tier;
      applyDetail(choice === 'auto' ? quality.guess : choice);
      if (same) detailWatchers.forEach(watcher => watcher());
      $('[role=status]',detailBox).textContent = detailToggle.title;
    }

    let menuMotion;
    function toggleDetail(open,refocus = true) {
      if (open === (detailToggle.getAttribute('aria-expanded') === 'true')) return;
      detailToggle.setAttribute('aria-expanded',open);
      menuMotion?.cancel();
      detailMenu.hidden = false;
      menuMotion = animate(detailMenu,[{opacity:open ? 0 : 1,transform:open ? 'translateY(6px)' : 'none'},{opacity:open ? 1 : 0,transform:open ? 'none' : 'translateY(6px)'}],180);
      if (open) $('input:checked',detailMenu).focus({preventScroll:true});
      else {
        if (menuMotion) menuMotion.onfinish = () => detailMenu.hidden = true;
        else detailMenu.hidden = true;
        if (refocus) detailToggle.focus({preventScroll:true});
      }
    }
    detailToggle.addEventListener('click',() => toggleDetail(detailToggle.getAttribute('aria-expanded') !== 'true'));
    detailMenu.addEventListener('change',event => chooseDetail(event.target.value));
    document.addEventListener('pointerdown',event => { if (!detailBox.contains(event.target)) toggleDetail(false,false); });
    detailBox.addEventListener('focusout',event => { if (event.relatedTarget && !detailBox.contains(event.relatedTarget)) toggleDetail(false,false); });
    // Escape closes this menu before it closes a project.
    addEventListener('keydown',event => {
      if (event.key !== 'Escape' || detailToggle.getAttribute('aria-expanded') !== 'true') return;
      event.preventDefault();
      event.stopPropagation();
      toggleDetail(false);
    },true);
    labelDetail();

    // In Auto, a very slow stretch, or two slow ones in a row, lowers the tier. It never climbs back during a visit.
    const slowest = {max:28, high:44, low:62}, STRETCH = 1200, STALLED = 90;
    const pace = {gaps:[], since:0, slow:0, quietUntil:1500, last:0};
    function settlePace(ms = 1500) {
      pace.quietUntil = Math.max(pace.quietUntil,performance.now() + ms);
      pace.gaps.length = 0;
    }
    function stopStill() {
      stopped = true;
      document.documentElement.classList.toggle('still',still());
    }
    function stepDown() {
      pace.slow = 0;
      settlePace(1200);
      if (quality.tier === 'low') { stopStill(); detailWatchers.forEach(watcher => watcher()); return; }
      quality.guess = quality.tier === 'max' ? 'high' : 'low';
      applyDetail(quality.guess);
    }
    function watchPace(stamp) {
      const gap = stamp - pace.last;
      pace.last = stamp;
      if (quality.choice !== 'auto' || stamp < pace.quietUntil) return;
      if (!pace.gaps.length) pace.since = stamp;
      pace.gaps.push(gap);
      if (stamp - pace.since < STRETCH) return;
      const sorted = pace.gaps.sort((a,b) => a-b), median = sorted[sorted.length >> 1];
      pace.gaps.length = 0;
      pace.slow = median > slowest[quality.tier] ? pace.slow + 1 : 0;
      if (pace.slow > 1 || median > STALLED) stepDown();
    }
    // Called once the graphics chip is known. A chip drawn in software cannot animate a full screen at all.
    function judgeDevice(software,strong) {
      if (software) {
        quality.guess = 'low';
        stopStill();
      } else if (strong && !coarse && !saver && innerWidth >= 1024 && quality.guess === 'high') quality.guess = 'max';
      if (quality.choice === 'auto') applyDetail(quality.guess);
      else labelDetail();
    }
