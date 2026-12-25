    const films = new Map();
    // Phones can only decode a few films at once, so one plays at a time: the one most in view.
    const clips = new Set(), inSight = new Map();
    const filmObserver = new IntersectionObserver(entries => {
      for (const entry of entries) inSight.set(entry.target,entry.isIntersecting && entry.intersectionRatio>.16 ? entry.intersectionRatio : 0);
      syncFilms();
    }, {threshold:[0,.16,.4,.6,.8,1]});
    function watchFilm(clip) {
      clips.add(clip);
      filmObserver.observe(clip);
    }
    // Walkthroughs have a compact copy for Low and for narrow screens.
    const narrow = matchMedia(PHONE);
    const compactFilm = () => quality.tier === 'low' || narrow.matches;
    const stillOnly = () => reduced() || saver || still();
    // Load a chapter's opening pictures as the visitor heads there.
    const warmed = new Map();
    function warm(section) {
      if (warmed.has(section)) return warmed.get(section);
      const jobs = $$('.vista img,.bank img',section).map(image => { image.loading = 'eager'; return image.decode(); });
      if (section===about) {
        const style = getComputedStyle(document.documentElement);
        for (const name of ['--lotus-field','--willow']) {
          const image = new Image();
          image.src = pondAddress(style,name);
          jobs.push(image.decode());
        }
      }
      const ready = Promise.allSettled(jobs);
      warmed.set(section,ready);
      return ready;
    }
    function videoURL(key) {
      if (mediaLow[key] && compactFilm()) return mediaLow[key];
      if (!media[key].startsWith('data:')) return media[key];
      if (films.has(key)) return films.get(key);
      const payload = media[key].split(',')[1];
      let buffer;
      if (Uint8Array.fromBase64) buffer=Uint8Array.fromBase64(payload);
      else {
        const bytes=atob(payload);
        buffer=new Uint8Array(bytes.length);
        for (let i=0;i<bytes.length;i++) buffer[i]=bytes.charCodeAt(i);
      }
      const url=URL.createObjectURL(new Blob([buffer],{type:'video/mp4'}));
      films.set(key,url);
      return url;
    }
    function runClip(clip) {
      if (!clip.hasAttribute('src')) clip.src=videoURL(clip.dataset.film);
      if (!clip.ended && clip.paused) clip.play().catch(() => {});
    }
    function syncFilms() {
      let lead, most = 0;
      for (const clip of clips) {
        const share = page?.contains(clip) ? inSight.get(clip) || 0 : 0;
        if (share>most+.05) { lead = clip; most = share; }
      }
      if (viewer.open) lead = $('video',viewer);
      for (const clip of clips) {
        if (clip===lead && !document.hidden && (clip.dataset.started || !stillOnly() && !clip.dataset.waits)) runClip(clip);
        else if (!clip.paused) clip.pause();
      }
    }
    // A page that was left gives its decoders back. Its posters stay.
    function releaseFilms() {
      for (const clip of clips) {
        if (page.contains(clip) || !clip.hasAttribute('src')) continue;
        clip.removeAttribute('src');
        clip.muted = true;
        delete clip.dataset.started;
        clip.load();
      }
    }
    onDetailChange(syncFilms);
    function syncMotion() { syncSky(); syncFilms(); }
    document.addEventListener('visibilitychange',syncMotion);
    motionQuery.addEventListener('change',syncMotion);
