    const PHONE = '(max-width:760px),(max-aspect-ratio:11/20)', UPRIGHT = '(max-aspect-ratio:5/6)';
    const $ = (selector, parent = document) => parent.querySelector(selector);
    const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
    const wrap = (n, size) => (n % size + size) % size;
    const icon = (name, extra = '') => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('class', 'icon ' + extra);
      svg.setAttribute('aria-hidden','true');
      const use = document.createElementNS(svg.namespaceURI,'use');
      use.setAttribute('href','#' + name);
      svg.append(use);
      return svg;
    };
    function element(tag, text, className) {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      if (className) node.className = className;
      return node;
    }
    // A fixed layer always matches the visible area, whatever a browser counts in its height units.
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      const probe = element('i');
      probe.setAttribute('aria-hidden','true');
      probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none';
      document.body.append(probe);
      let seen;
      const measureView = () => {
        const height = probe.offsetHeight;
        if (height && height !== seen) document.documentElement.style.setProperty('--view',(seen = height) + 'px');
      };
      measureView();
      new ResizeObserver(measureView).observe(probe);
    }
    function press(buttons, active) {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === active));
    }

    const manila = new Intl.DateTimeFormat('en-US', {
      timeZone:'Asia/Manila', hour:'numeric', minute:'2-digit', hour12:true
    });
