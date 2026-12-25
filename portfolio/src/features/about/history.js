    function initHistory() {
      const groups = $$('[data-group]');
      const entries = $('.entries');
      const record = $('#record');
      const positions = [0,experienceCount];
      function showRecord(index,group,fromClick = false) {
        positions[group] = index;
        const [logo,title,role,date,description,key,caption,project] = records[index];
        const emblem = mediaImage(logo,'','emblem');
        const words = element('div');
        record.replaceChildren(words);
        record.classList.toggle('pictured',Boolean(key));
        if (logo !== key) words.append(emblem);
        words.append(element('h3',role),element('p',title + ' · ' + date,'record-meta'),element('p',description));
        if (project !== undefined) {
          const link = element('a','View ' + projects[project].title,'text-link');
          link.append(icon('arrow','right'));
          link.href = '#work/' + slugs[project];
          words.append(link);
        }
        if (key) record.append(illustration(key,caption));
        const position = index - (group === 0 ? 0 : experienceCount);
        press($$('button',entries),position);
        $('.record-number').textContent=(position+1)+' / '+entries.childElementCount;
        if (fromClick) animate(record,[{opacity:.25},{opacity:1}],290);
        if (fromClick && matchMedia(PHONE).matches) record.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});
      }
      const tabs = $('.groups'), history = $('.history');
      let shown, leaving;
      // One underline serves both tabs, so it can travel from word to word.
      function placeLine() {
        const tab = groups[shown];
        tabs.style.setProperty('--line-x',tab.offsetLeft + 'px');
        tabs.style.setProperty('--line-y',tab.offsetTop + tab.offsetHeight + 'px');
        tabs.style.setProperty('--line-width',tab.offsetWidth + 'px');
      }
      function fillGroup(group) {
        entries.replaceChildren();
        records.forEach((row,index) => {
          if ((index < experienceCount) !== (group === 0)) return;
          const button = element('button',row[1]);
          button.append(icon('arrow'));
          button.setAttribute('aria-controls','record');
          button.addEventListener('click',() => showRecord(index,group,true));
          entries.append(button);
        });
        showRecord(positions[group],group);
      }
      function showGroup(group) {
        if (group === shown) return;
        const first = shown === undefined;
        shown = group;
        press(groups,group);
        if (first) return fillGroup(group);
        tabs.classList.add('gliding');
        placeLine();
        leaving?.cancel();
        if (reduced() || !history.animate) return fillGroup(group);
        // A wipe that follows the underline: the old list closes toward one side and the new one opens from the other.
        const whole = 'inset(0 0 0 0)', leftEdge = 'inset(0 100% 0 0)', rightEdge = 'inset(0 0 0 100%)';
        const [exit,enter] = group === 1 ? [leftEdge,rightEdge] : [rightEdge,leftEdge];
        leaving = history.animate([{clipPath:whole},{clipPath:exit}],{duration:400,easing:'cubic-bezier(.55,0,1,.45)',fill:'forwards'});
        leaving.onfinish = () => {
          fillGroup(group);
          leaving.cancel();
          animate(history,[{clipPath:enter},{clipPath:whole}],640);
        };
      }
      groups.forEach((button,i) => button.addEventListener('click',() => showGroup(i)));
      $('.return-list').addEventListener('click',()=>{
        const active=$('[aria-pressed=true]',entries);
        active.focus({preventScroll:true});
        $('.groups').scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});
      });
      $$('[data-record-step]').forEach(button=>button.addEventListener('click',()=>{
        const options=$$('button',entries);
        const current=options.indexOf($('[aria-pressed=true]',entries));
        options[wrap(current+Number(button.dataset.recordStep),options.length)].click();
      }));
      showGroup(0);
      // Also measures once the hidden page opens and when the fonts or window change.
      const watcher = new ResizeObserver(placeLine);
      [tabs,...groups].forEach(node => watcher.observe(node));
    }
    initHistory();
