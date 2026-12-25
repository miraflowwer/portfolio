    function swipe(region,step) {
      let start;
      region.addEventListener('touchstart',event => {
        start = event.touches.length === 1 ? event.touches[0] : null;
      },{passive:true});
      region.addEventListener('touchcancel',() => start = null);
      region.addEventListener('touchend',event => {
        if (!start) return;
        const end = event.changedTouches[0];
        const dx = end.clientX - start.clientX;
        if (Math.abs(dx) > 48 && Math.abs(dx) > 1.75 * Math.abs(end.clientY - start.clientY)) step(dx < 0 ? 1 : -1);
        start = null;
      },{passive:true});
    }
