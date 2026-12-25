    const gallery = $('#projects');
    const categories = $$('[data-cat]');
    const views = $$('[data-view]');
    const items = $$('.project',gallery);
    const preview = $('.preview');
    const projectImage = element('img');
    projectImage.loading = 'lazy';
    projectImage.decoding = 'async';
    const story = $('.read');
    const visibleItems = () => items.filter(item => !item.hidden);
    let selected = 0;
    function feature(index) {
      selected = index;
      const project = projects[index];
      const image = projectImage;
      const eligible = visibleItems();
      items.forEach((item,i) => item.classList.toggle('active',i===index));
      [image.width,image.height] = mediaSizes[project.cover];
      const copy = mediaSmall[project.cover];
      image.sizes = '(max-width:760px) 88vw, 45vw';
      image.srcset = copy ? copy[0]+' '+copy[1]+'w, '+media[project.cover]+' '+image.width+'w' : '';
      image.src = media[project.cover];
      image.alt = project.parts[0][3];
      preview.href = story.href = items[index].href;
      preview.dataset.project = index;
      preview.dataset.scene = project.scene;
      preview.replaceChildren(image);
      preview.setAttribute('aria-label','Open ' + project.title);
      $('.summary h3').textContent = project.title;
      $('.result').textContent = $('.project-win',items[index]).textContent + ' · ' + project.role;
      $('.question').textContent = project.hook;
      $('.position').textContent = (eligible.indexOf(items[index])+1) + ' / ' + eligible.length;
      $('.paging').hidden = eligible.length < 2;
      if (!gallery.offsetWidth) return;
      image.getAnimations().forEach(anim => anim.cancel());
      animate(image,[{clipPath:'inset(45% 0 45% 0)'},{clipPath:'inset(0)'}],360);
      animate($('.summary'),[{opacity:.35},{opacity:1}],250);
    }
    function stepProject(step) {
      const eligible = visibleItems();
      if (eligible.length < 2) return;
      const target = eligible[wrap(eligible.indexOf(items[selected]) + step,eligible.length)];
      feature(items.indexOf(target));
      if (items.includes(document.activeElement)) target.focus();
    }
    items.forEach((button,i) => {
      button.addEventListener('pointerenter',event => {
        if (event.pointerType === 'mouse' && gallery.classList.contains('showcase') && i !== selected) feature(i);
      });
      button.addEventListener('focus',() => { if (i !== selected) feature(i); });
    });
    $$('[data-project-step]').forEach(button => button.addEventListener('click',() => stepProject(Number(button.dataset.projectStep))));
    swipe($('.feature'),stepProject);
    categories.forEach((button,category) => button.addEventListener('click',() => {
      press(categories,category);
      items.forEach((item,i) => item.hidden = category !== 0 && projects[i].cat !== category);
      const eligible = visibleItems();
      feature(items.indexOf(eligible[0]));
      $('#matches').textContent = eligible.length + (eligible.length === 1 ? ' project' : ' projects');
    }));
    views.forEach((button,i) => button.addEventListener('click',() => {
      press(views,i);
      gallery.className = button.dataset.view;
      animate(gallery,[{opacity:.3},{opacity:1}],280);
    }));
    feature(0);
