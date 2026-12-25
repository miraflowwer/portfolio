    function recording(index) {
      const data=projects[index];
      const still=data.reel.replace('film','frame');
      const fig=element('figure','','clip');
      const holder=element('div','','reel-holder');
      const frame=element('div','','demo-frame');
      const video=element('video');
      video.muted=true;
      video.playsInline=true;
      video.preload='none';
      video.dataset.film=data.reel;
      video.poster=narrow.matches && mediaSmall[still]?.[0] || media[still];
      [video.width,video.height]=mediaSizes[still];
      video.setAttribute('aria-label',data.title+' walkthrough');
      frame.style.setProperty('--ratio',video.width/video.height);
      frame.style.setProperty('--native',video.width+'px');
      const tray=element('div','','demo-tools');
      const play=element('button','','replay');
      play.append(icon('play'),element('span','Play'));
      // Browsers only allow sound after a press. A narrated film waits on its poster, and any press that starts it brings the sound.
      const narrated=data.film==='narrated';
      let sound, start;
      if (narrated) {
        video.dataset.waits='yes';
        start=element('button','','start-film');
        start.append(icon('play'),element('span','Watch with sound'));
        sound=element('button','','sound');
        const label=element('span','','sr');
        sound.append(icon('sound'),label);
        const show=()=>{ label.textContent=video.muted ? 'Turn sound on' : 'Mute'; $('use',sound).setAttribute('href',video.muted ? '#muted' : '#sound') };
        sound.onclick=()=>{ video.muted=!video.muted };
        start.onclick=()=>{ play.click(); play.focus({preventScroll:true}) };
        // Loading a film drops its pending volume event, so the icon is checked again once it plays.
        video.onvolumechange=show;
        video.addEventListener('playing',show);
        video.addEventListener('emptied',()=>{ frame.classList.remove('begun'); play.lastChild.textContent='Play'; show() });
        show();
      }
      const expand=element('button','','expand-demo');
      expand.append(icon('zoom'));
      expand.setAttribute('aria-label','Enlarge '+data.title+' walkthrough');
      const seek=element('input');
      seek.type='range';seek.step='.05';seek.min=0;seek.value='0';seek.disabled=true;
      seek.setAttribute('aria-label','Walkthrough timeline');
      const clock=element('span','0:00','elapsed');
      const format=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
      video.onloadedmetadata=()=>{ seek.max=video.duration;seek.disabled=false; };
      video.ontimeupdate=()=>{
        seek.value=video.currentTime;
        const now=format(video.currentTime);
        if (clock.textContent===now) return;
        clock.textContent=now;
        seek.setAttribute('aria-valuetext',now+' of '+format(video.duration));
      };
      video.onemptied=()=>{ seek.value=0;seek.disabled=true;clock.textContent='0:00'; };
      seek.oninput=()=>{video.currentTime=Number(seek.value)};
      video.onplay=()=>{play.lastChild.textContent='Replay'};
      play.onclick=()=>{
        video.dataset.started='yes';
        if (narrated) { video.muted=false; frame.classList.add('begun') }
        if (video.src) video.currentTime=0;
        runClip(video);
      };
      expand.onclick=()=>viewMedia(frame,data.title+' walkthrough',expand);
      tray.append(...[play,sound,seek,clock,expand].filter(Boolean));
      frame.append(video);
      if (start) frame.append(start);
      frame.append(tray); holder.append(frame);
      fig.append(holder,element('figcaption',data.parts[1][3]));
      watchFilm(video);
      return fig;
    }
    function prepareCase(index) {
      const study=$('.case-study[data-project="'+index+'"]');
      if (study.firstElementChild) return;
      const p=projects[index];
      const banner=element('div','','case-banner');
      const backdrop=element('div','','screen vista');
      backdrop.setAttribute('aria-hidden','true');
      backdrop.dataset.pond='project';
      if (p.scene===4) backdrop.append(element('div','','moon'));
      vistas.push(fillPond(backdrop));
      const lead=element('div','','inner case-lead');
      const intro=element('div','','case-intro');
      const back=element('a','All work','back-work');
      back.prepend(icon('arrow','left'));
      back.href='#work';
      const title=element('h2',p.title);
      title.id='case-title-'+index;
      const byline=element('p',p.role,'byline');
      byline.append(element('span',p.tag+' · '+p.outcome));
      const links=element('div','','links');
      if(p.demo) links.append(readLink('Live demo',p.demo.startsWith('https://')?p.demo:'https://miraflowwer.github.io/'+p.demo+'/', 'live',true));
      if(p.repo) {
        const source=readLink('GitHub','https://github.com/'+p.repo,'',true);
        const mark=element('span','','brand-icon github-mark');
        mark.setAttribute('aria-hidden','true');
        source.prepend(mark);
        links.append(source);
      }
      else links.append(element('p','Public release planned.'));
      const cover=element('div','','case-cover');
      if (p.film || p.parts[1][2]===p.reel) {
        const hero=recording(index);
        $('video',hero).loop=p.film!=='narrated';
        cover.append(hero);
      } else cover.append(illustration(p.cover,p.parts[0][3]));
      $$('img',cover).forEach(image=>image.loading='eager');
      intro.append(back,title,element('p',p.hook,'hook'),byline,links);
      lead.append(intro,cover);
      banner.append(backdrop,backdrop.front,lead);
      const article=element('div','','inner case-body');
      p.parts.forEach(([heading,copy,key,caption],step)=>{
        const chapter=element('section','','chapter');
        const text=element('div','','chapter-text');
        text.append(element('h3',heading),element('p',copy));
        let visual;
        if (step===0) visual=detail(index);
        else if (step===1 && key===p.reel) visual=recording(index);
        else visual=illustration(key,caption);
        chapter.append(text);
        if (visual) chapter.append(visual);
        else chapter.classList.add('interlude');
        article.append(chapter);
      });
      const end=element('div','','inner onward case-next');
      const next=wrap(index+1,projects.length);
      const more=readLink(projects[next].title,'#work/'+slugs[next],'line-link');
      more.setAttribute('aria-label','Next project, '+projects[next].title);
      const home=element('a','All work','back-work'); home.href='#work';
      end.append(home,more);
      study.append(banner,article,end);
      watchPond(backdrop);
    }
