    document.documentElement.classList.add('starting');
    // A direct link should open on its own page, so it waits longer for the script.
    const startupFallback = setTimeout(() => document.documentElement.classList.remove('starting'), /^#(?!home$)./.test(location.hash) ? 2000 : 900);
    const detailChoices = ['auto','max','high','low'];
    const saver = Boolean(navigator.connection?.saveData) || matchMedia('(prefers-reduced-data: reduce)').matches;
    function guessDetail() {
      const memory = navigator.deviceMemory, cores = navigator.hardwareConcurrency || 4;
      const coarse = matchMedia('(pointer: coarse)').matches;
      if (saver || /^(slow-2g|2g|3g)$/.test(navigator.connection?.effectiveType)) return 'low';
      // Nothing here reveals the graphics chip, so a desktop starts on High. pond.js moves it once the chip is known.
      return memory <= 2 || cores <= 2 || coarse && (memory <= 4 || cores <= 4 && memory !== undefined) ? 'low' : 'high';
    }
    // An address such as ?detail=low applies to this load only. A choice in the menu is remembered.
    const quality = {choice:'auto', guess:guessDetail(), tier:''};
    try {
      const saved = localStorage.getItem('folio-detail');
      if (detailChoices.includes(saved)) quality.choice = saved;
    } catch {}
    const requested = new URLSearchParams(location.search).get('detail');
    if (detailChoices.includes(requested)) quality.choice = requested;
    quality.tier = quality.choice === 'auto' ? quality.guess : quality.choice;
    document.documentElement.dataset.detail = quality.tier;
    // The size of the picture is settled here, once. Changing it later would make the pond blink.
    const sharp = quality.tier === 'max' || quality.tier === 'high' && matchMedia('(pointer: fine)').matches && innerWidth*devicePixelRatio > 2200 && navigator.hardwareConcurrency >= 8;
    document.documentElement.dataset.picture = quality.tier === 'low' ? 'small' : sharp ? 'full' : 'mid';
    // Ask for the photograph before the page body arrives, so the pond never blinks in.
    const pondAddress = (style,name) => style.getPropertyValue(name).match(/url\(["']?(.+?)["']?\)/)?.[1];
    function loadPond(node) {
      const address = pondAddress(getComputedStyle(node),'--pond');
      if (!address) return Promise.resolve();
      const image = new Image();
      image.fetchPriority = 'high';
      image.src = address;
      return image.decode();
    }
