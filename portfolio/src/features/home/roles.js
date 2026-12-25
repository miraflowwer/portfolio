    function planRole() {
      clearTimeout(autoRole);
      if (!document.hidden && page === opening && !reduced())
        autoRole = setTimeout(() => selectScene(scene+1,true),6800);
    }
    function selectScene(index,automatic=false) {
      const next = wrap(index,sceneNames.length);
      if (next === scene) return;
      const sign = index > scene ? 1 : -1;
      scene = next;
      opening.dataset.scene = scene;
      colorMast();
      shiftHour();
      const slot = role.parentElement;
      slot.querySelector('[aria-hidden]')?.remove();
      const outgoing = role.cloneNode(true);
      outgoing.removeAttribute('aria-live');
      outgoing.setAttribute('aria-hidden','true');
      role.getAnimations().forEach(a => a.cancel());
      role.setAttribute('aria-live',automatic?'off':'polite');
      role.textContent = sceneNames[scene];
      if (!reduced() && role.animate) {
        slot.append(outgoing);
        const shift = y => ({transform:'translateY('+sign*y+'%)',opacity:y ? 0 : 1});
        const exit = animate(outgoing,[shift(0),shift(-95)],420,0,'ease-in');
        exit.effect.updateTiming({fill:'forwards'});
        exit.onfinish = () => outgoing.remove();
        animate(role,[shift(95),shift(0)],720,290);
      }
      hopHome();
      planRole();
    }
    $$('[data-dir]').forEach(button => button.addEventListener('click',() => selectScene(scene+Number(button.dataset.dir))));
