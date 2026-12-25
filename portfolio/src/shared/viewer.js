    const viewer=$('#viewer');
    // Set the proportions and loading hints before the address, so a hidden picture waits its turn.
    function sizePicture(picture,key) {
      const [width,height]=mediaSizes[key];
      picture.width=width; picture.height=height;
      picture.style.setProperty('--w',width+'px');
      picture.style.setProperty('--r',width/height);
    }
    function mediaImage(key,alt='',className='') {
      const picture=element('img','',className);
      picture.alt=alt;
      picture.loading='lazy';
      picture.decoding='async';
      sizePicture(picture,key);
      if (mediaSmall[key]) {
        picture.sizes='(max-width:760px) 90vw, 60vw';
        picture.srcset=mediaSmall[key][0]+' '+mediaSmall[key][1]+'w, '+media[key]+' '+mediaSizes[key][0]+'w';
      }
      picture.src=media[key];
      picture.dataset.media=key;
      return picture;
    }
    function illustration(key,caption) {
      const figure=element('figure','','plate');
      const button=element('button','','enlarge');
      const picture=mediaImage(key,caption);
      button.setAttribute('aria-label','Enlarge '+caption);
      button.append(picture,icon('zoom'));
      button.addEventListener('click',()=>viewMedia(picture,caption,button));
      figure.append(button,element('figcaption',caption));
      figure.dataset.media=key;
      return figure;
    }
    const paper=$('.paper',viewer);
    const magnify=$('.magnify',viewer);
    let source,opener;
    // Preserve playback while the same recording moves into and out of the viewer.
    function moveFrame(frame,holder) {
      if (holder.moveBefore) return holder.moveBefore(frame,null);
      const clip=$('video',frame), at=clip?.currentTime;
      holder.append(frame);
      // Browsers without moveBefore may rewind a film that changes place.
      if (at && Math.abs(clip.currentTime-at)>.1) clip.currentTime=at;
    }
    function viewMedia(item,caption,trigger) {
      opener=trigger;
      $('.viewer-bar p').textContent=caption;
      paper.classList.remove('closer');
      magnify.setAttribute('aria-label','Zoom in');
      if (item.tagName==='IMG') {
        source=null;
        // Show the copy already on the page while the original loads.
        const key=item.dataset.media, enlarged=element('img'), original=new Image();
        enlarged.alt=item.alt;
        sizePicture(enlarged,key);
        enlarged.src=item.currentSrc || media[key];
        original.src=media[key];
        if (original.src!==enlarged.src) original.decode().then(()=>enlarged.src=original.src,()=>{});
        paper.replaceChildren(enlarged);
      } else {
        source=item.parentNode;
        source.style.height=item.getBoundingClientRect().height+'px';
        moveFrame(item,paper);
      }
      viewer.showModal();
      paper.scrollTo(0,0);
      document.documentElement.classList.add('full-view');
      $('.dismiss',viewer).focus({preventScroll:true});
      syncFilms();
      requestAnimationFrame(syncFilms);
    }
    function closeViewer() {
      if (source) {
        moveFrame(paper.firstChild,source);
        source.style.removeProperty('height');
      }
      source=null;
      viewer.close();
      paper.replaceChildren();
      document.documentElement.classList.remove('full-view');
      opener?.focus({preventScroll:true});
      syncFilms();
      requestAnimationFrame(syncFilms);
    }
    function magnification() {
      const big=paper.classList.toggle('closer');
      magnify.setAttribute('aria-label',big?'Zoom out':'Zoom in');
      paper.scrollLeft=(paper.scrollWidth-paper.clientWidth)/2;
      paper.scrollTop=0;
    }
    viewer.addEventListener('cancel',event=>{event.preventDefault();closeViewer()});
    $('.dismiss',viewer).addEventListener('click',closeViewer);
    magnify.addEventListener('click',magnification);
    paper.addEventListener('click',event=>{
      if (event.target===paper) closeViewer();
      else if (event.target.tagName==='IMG') magnification();
    });
