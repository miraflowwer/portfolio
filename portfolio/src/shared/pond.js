    // Every page looks at the same painting of a pond. The page only chooses the framing.
    // The back plate holds the picture. The front plate repeats its geometry above the title,
    // so the pads and the frog stay in register with it.
    const vistas = $$('.vista');
    function layerNode(name,tag = 'div') {
      const node = element(tag,'',name);
      node.setAttribute('aria-hidden','true');
      return node;
    }
    function fillPond(view) {
      const light = layerNode('light'), plate = layerNode('pond-plate');
      plate.append(layerNode('photo'));
      light.append(plate,layerNode('clouds'));
      view.light = light; view.plate = plate;
      view.prepend(light);
      let front = view.nextElementSibling;
      if (!front?.matches('.front')) {
        front = layerNode('screen front');
        front.dataset.pond = view.dataset.pond;
        const stage = element('div','','pond-plate perches');
        stage.append(element('span','','pad perch'));
        front.append(stage);
      }
      view.air = layerNode('air','canvas');
      view.append(view.air);
      view.front = front;
      if (view.parentNode) view.after(front);
      return view;
    }
    vistas.forEach(fillPond);

    // One canvas paints the whole scene behind a page: the picture, its clouds, the hour's light and the moving water.
    // Until it is ready, or without WebGL, the same layers in pond.css show the same picture, only still.
    const RIPPLES = 5, RIPPLE_LIFE = 4.2, HOUR_FADE = 1800;
    const water = layerNode('water','canvas');
    const drops = new Float32Array(RIPPLES*3).fill(-99);
    let nextDrop = 0, surface;
    const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|basic render|software/i;
    const STRONG_GPU = /apple (m\d|gpu)|geforce|\brtx\b|radeon (rx|pro)|\barc\b/i;
    function openWater() {
      const gl = water.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if (!gl) return;
      const program = gl.createProgram();
      const add = (type,source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        gl.attachShader(program,shader);
      };
      add(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 at; void main(){ at=vec2(p.x+1.,1.-p.y)*.5; gl_Position=vec4(p,0.,1.); }');
      // "at" runs across the page's scene and "uv" across the picture, which may be larger than the scene.
      // Rings are flattened to the camera's angle and shrink with distance, like the pads do.
      add(gl.FRAGMENT_SHADER,`
        precision highp float;
        varying vec2 at;
        uniform sampler2D photo, open, clouds;
        uniform float time, aspect, shore, drift;
        uniform vec4 frame;
        uniform vec3 drops[${RIPPLES}], high, mid, low, glow;
        uniform vec2 tone;
        void main() {
          vec2 uv = at*frame.xy+frame.zw;
          float free = texture2D(open,uv).r, glint = 0.;
          vec2 from = uv;
          if (free>.004 && time>=0.) {
            float near = .05+max(uv.y-.44,0.)*1.7;
            vec2 move = vec2(sin(uv.y*120./near+time*1.1)+sin(uv.y*52./near-time*.7+uv.x*9.), sin(uv.x*23.+time*.7)*.5)*.0021*near;
            for (int i=0;i<${RIPPLES};i++) {
              float age = time-drops[i].z;
              if (age<=0. || age>=${RIPPLE_LIFE.toFixed(1)}) continue;
              float depth = .05+max(drops[i].y-.44,0.)*1.7;
              vec2 away = (uv-drops[i].xy)*vec2(aspect,2.6)/depth;
              float r = length(away), gap = r-age*.085-.03;
              float ring = sin(gap*210.)*exp(-gap*gap*1500.)*pow(max(1.-age/${RIPPLE_LIFE.toFixed(1)},.0001),1.6);
              move += away/max(r,.001)*ring*.0055*depth;
              glint += ring;
            }
            // Water never borrows color from the pad beside it.
            from += move*free*texture2D(open,uv+move*free).r;
          }
          vec3 color = clamp(texture2D(photo,from).rgb+glint*free*vec3(.16,.17,.14),0.,1.);
          float rise = at.y/(shore*.86);
          if (rise<1.) {
            float veil = rise<.2 ? 1. : rise<.55 ? mix(1.,.667,(rise-.2)/.35) : mix(.667,0.,(rise-.55)/.45);
            color += texture2D(clouds,vec2((at.x+.2)/1.4-drift,rise)).rgb*(1.-color)*veil*.62;
          }
          color *= at.y<shore ? mix(high,mid,at.y/shore) : mix(mid,low,(at.y-shore)/max(1.-shore,.001));
          color += glow*(1.-min(1.,length((at-vec2(.5,shore))/vec2(.75,.46))))*(1.-color);
          color = clamp(mix(vec3(dot(color,vec3(.213,.715,.072))),color,tone.x),0.,1.)*tone.y;
          gl_FragColor = vec4(color,1.);
        }`);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(gl.getAttribLocation(program,'p'),2,gl.FLOAT,false,0,0);
      const at = {};
      for (const name of ['time','aspect','shore','drift','frame','drops','high','mid','low','glow','tone']) at[name] = gl.getUniformLocation(program,name);
      ['photo','open','clouds'].forEach((name,unit) => gl.uniform1i(gl.getUniformLocation(program,name),unit));
      const names = gl.getExtension('WEBGL_debug_renderer_info');
      return {gl,at,textures:[],ready:false,name:String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),limit:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
    }
    let loads = 0;
    async function loadWater() {
      if (!surface) {
        surface = openWater();
        if (!surface) return;
        judgeDevice(SOFTWARE_GPU.test(surface.name),STRONG_GPU.test(surface.name));
      }
      const own = surface, {gl} = own, turn = ++loads, style = getComputedStyle(document.documentElement);
      try {
        const images = await Promise.all(['--pond','--open-water','--cloud-map'].map(async name => {
          const image = new Image();
          image.src = pondAddress(style,name);
          await image.decode();
          return image;
        }));
        if (turn!==loads || own!==surface) return;
        images.forEach((image,unit) => {
          gl.activeTexture(gl.TEXTURE0+unit);
          gl.deleteTexture(own.textures[unit] || null);
          gl.bindTexture(gl.TEXTURE_2D,own.textures[unit] = gl.createTexture());
          for (const [key,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,key,value);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        });
        own.ready = true;
        syncScene();
      } catch {}
    }
    // Phones may take the graphics context back. The still layers show until it returns.
    water.addEventListener('webglcontextlost',event => {
      event.preventDefault();
      surface = undefined;
      mounted?.classList.remove('live');
    });
    water.addEventListener('webglcontextrestored',loadWater);

    function ripple(u,v) {
      drops.set([u,v,elapsed],nextDrop++%budget().ripples*3);
    }
    // Pads and perches are placed inside a plate that matches the picture, so their layout is already in its terms.
    function rippleUnder(pad) {
      const stage = pad.offsetParent;
      if (stage) ripple(pad.offsetLeft/stage.offsetWidth,pad.offsetTop/stage.offsetHeight);
    }
    function measure(view) {
      const {plate} = view;
      view.size = {W:view.clientWidth, H:view.clientHeight, x:plate.offsetLeft, y:plate.offsetTop, w:plate.offsetWidth, h:plate.offsetHeight};
      return view.size;
    }
    function sizeWater(view) {
      const {W,H} = view.size, scale = Math.min(liveScale(W,H),surface.limit/W,surface.limit/H);
      const wide = Math.max(1,Math.round(W*scale)), tall = Math.max(1,Math.round(H*scale));
      if (water.width===wide && water.height===tall) return;
      water.width = wide;
      water.height = tall;
      surface.gl.viewport(0,0,wide,tall);
    }
    // The hours are written once, as custom properties in pond.css. This reads the page's own.
    const hour = new Float32Array(14), hourFrom = new Float32Array(14), hourTo = new Float32Array(14);
    let hourAt = 0;
    function readHour(view) {
      const style = getComputedStyle(view.light), read = name => style.getPropertyValue(name).trim();
      const color = (name,none) => {
        const text = read(name), hex = text.match(/^#(\w\w)(\w\w)(\w\w)$/);
        const parts = hex ? hex.slice(1).map(pair => parseInt(pair,16)) : text.match(/[\d.]+/g);
        return parts?.length>=3 && !text.startsWith('#') || hex ? parts.slice(0,3).map(part => part/255) : [none,none,none];
      };
      return [...color('--high',1),...color('--mid',1),...color('--low',1),...color('--glow',0),Number(read('--rich')) || 1,Number(read('--lit')) || 1];
    }
    function shiftHour() {
      if (!mounted || !surface?.ready) return;
      hourFrom.set(hour);
      hourTo.set(readHour(mounted));
      hourAt = performance.now();
      if (reduced()) { hour.set(hourTo); hourAt = 0; drawWater(mounted); }
      else if (!frame) frame = requestAnimationFrame(paintTime);
    }
    function passHour(stamp) {
      if (!hourAt) return;
      const t = Math.min(1,Math.max(0,(stamp-hourAt)/HOUR_FADE)), ease = t*t*(3-2*t);
      for (let i=0;i<14;i++) hour[i] = hourFrom[i]+(hourTo[i]-hourFrom[i])*ease;
      if (t===1) hourAt = 0;
    }
    function drawWater(view) {
      if (!surface?.ready || !view.size?.W) return;
      const {gl,at} = surface, {W,H,x,y,w,h} = view.size;
      gl.uniform1f(at.time,resting() ? -1 : elapsed);
      gl.uniform1f(at.aspect,w/h);
      gl.uniform1f(at.shore,Math.min(1,Math.max(.01,(y+h*.44)/H)));
      gl.uniform1f(at.drift,-.13*Math.cos(elapsed*Math.PI/70));
      gl.uniform4f(at.frame,W/w,H/h,-x/w,-y/h);
      gl.uniform3fv(at.drops,drops);
      gl.uniform3f(at.high,hour[0],hour[1],hour[2]);
      gl.uniform3f(at.mid,hour[3],hour[4],hour[5]);
      gl.uniform3f(at.low,hour[6],hour[7],hour[8]);
      gl.uniform3f(at.glow,hour[9],hour[10],hour[11]);
      gl.uniform2f(at.tone,hour[12],hour[13]);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }

    // The canvas moves to whichever pond is on screen. The pond it leaves keeps a copy of its last frame,
    // so both sides of a page change stay exactly as they were.
    let mounted;
    function freeze(view) {
      if (!view.light.offsetWidth || !water.width) return;
      const copy = view.frost ||= layerNode('water','canvas');
      copy.width = water.width; copy.height = water.height;
      drawWater(view);
      copy.getContext('2d',{alpha:false}).drawImage(water,0,0);
      view.light.append(copy);
      view.classList.add('frozen');
    }
    function thaw(view) {
      if (!view.frost) return;
      view.frost.width = 0;
      view.frost.remove();
      view.frost = undefined;
      view.classList.remove('frozen');
    }
    function thawPonds() { vistas.forEach(thaw); }
    function mount(view) {
      measure(view);
      if (!surface?.ready || !view.size.W) return;
      const arriving = mounted!==view;
      if (arriving && mounted?.classList.contains('live')) {
        freeze(mounted);
        mounted.classList.remove('live');
      }
      mounted = view;
      view.classList.add('live');
      if (arriving) { hour.set(readHour(view)); hourAt = 0; }
      if (water.parentNode!==view.light) view.light.append(water);
      sizeWater(view);
      drawWater(view);
      thaw(view);
    }

    // Petals and birds cross every page on the same wind. Each petal is a small stamp, painted once.
    const TAU = Math.PI*2, STAMP = 3;
    const petals = Array.from({length:18},() => Array.from({length:4},Math.random));
    const flock = Array.from({length:9},() => Array.from({length:3},Math.random));
    const stamps = ['#f0628c','#ffd3cf','#fff6e2'].map(color => {
      const stamp = element('canvas'), c = stamp.getContext('2d');
      stamp.width = 24*STAMP; stamp.height = 16*STAMP;
      c.setTransform(STAMP,0,0,STAMP,12*STAMP,8*STAMP);
      c.fillStyle = color; c.strokeStyle = '#b02a5c'; c.lineWidth = .7;
      c.beginPath(); c.moveTo(-9,1); c.quadraticCurveTo(0,-8,10,-1); c.quadraticCurveTo(1,6,-9,1); c.fill(); c.stroke();
      return stamp;
    });
    function sizeAir(view) {
      const {air,size:{W,H}} = view, scale = Math.min(devicePixelRatio,budget().airScale), wide = Math.round(W*scale), tall = Math.round(H*scale);
      if (air.width!==wide || air.height!==tall) { air.width = wide; air.height = tall; view.spots = []; }
      view.sky ||= air.getContext('2d');
      view.airScale = scale;
    }
    function drawAir(view) {
      const c = view.sky, {W,H} = view.size, scale = view.airScale;
      if (!c || !W) return;
      const spots = view.spots ||= [];
      c.setTransform(scale,0,0,scale,0,0);
      // Only the places drawn last time need wiping.
      for (let i=0;i<spots.length;i+=3) c.clearRect(spots[i]-spots[i+2],spots[i+1]-spots[i+2],spots[i+2]*2,spots[i+2]*2);
      spots.length = 0;
      if (resting()) return;
      const place = (x,y,angle,wide,tall,reach) => {
        const cos = Math.cos(angle)*scale, sin = Math.sin(angle)*scale;
        c.setTransform(cos*wide,sin*wide,-sin*tall,cos*tall,x*scale,y*scale);
        spots.push(x,y,reach);
      };
      if (budget().birds && W>760 && page.dataset.scene!=='4') {
        c.fillStyle = '#17434b';
        c.globalAlpha = .7;
        for (const [a,b,d] of flock) {
          const u = (elapsed*(.017+d*.002)+a*.3)%1.5-.2, flap = Math.sin(elapsed*(4+b*2)+a*21), size = (.4+.5*d)*Math.min(W/1000,1.3);
          place(W*(1-u),H*(.2+.07*b+.02*Math.sin(5*u+a*6)),-.2+d*.4,size,size,16*size+3);
          c.beginPath(); c.moveTo(-10,-4-flap*5); c.quadraticCurveTo(-3,-5-flap*4,0,-.6); c.quadraticCurveTo(3,-6-flap*4,11,-3-flap*5);
          c.quadraticCurveTo(5,-4-flap*2,1,1.7); c.lineTo(-1,2); c.quadraticCurveTo(-4,-3-flap*2,-10,-4-flap*5); c.fill();
        }
      }
      const count = budget().petals, near = Math.min(Math.max(W/900,.62),1.4);
      for (let i=0;i<count;i++) {
        const [a,b,d,v] = petals[i], u = (a+elapsed*(.016+.035*d))%1, size = (.45+1.05*d*d)*near;
        c.globalAlpha = Math.min(1,8*u,8*(1-u));
        place((1.06-1.13*u)*W,H*(.12+.75*b+.16*u+.035*Math.sin(11*u+v*16)),-u*TAU*1.6+v*17,size,(.2+.8*Math.abs(Math.cos(elapsed*1.5+v*TAU)))*size,12*size+3);
        c.drawImage(stamps[Math.floor(v*3)],-12,-8,24,16);
      }
      c.globalAlpha = 1;
    }

    // On About, near things follow the pointer a little further than far ones.
    const about = $('#about'), depths = [['.lotus-field',6.4],['.me',9.6],['.stand',25.6]].map(([name,reach]) => [$(name,about),reach]);
    let aim = 0, leaning = 0;
    document.addEventListener('pointermove',event => { if (event.pointerType==='mouse') aim = .5-event.clientX/innerWidth; },{passive:true});
    function lean() {
      if (page!==about || !budget().sway || Math.abs(aim-leaning)<.0015) return;
      leaning += (aim-leaning)*.05;
      for (const [node,reach] of depths) node.style.translate = (leaning*reach).toFixed(2)+'px 0';
    }
    function straighten() {
      leaning = 0;
      for (const [node] of depths) node.style.removeProperty('translate');
    }

    const visibleScenes = new Set();
    const resting = () => still() || reduced();
    let activeVista, dueAt = 0, dropAt = 3, beat = 1000/60, lastStamp = 0;
    // Open patches of water where a stray drop can land.
    const patches = [[.3,.68],[.52,.8],[.2,.82],[.56,.74],[.42,.6],[.88,.8]];
    function syncScene() {
      cancelAnimationFrame(frame);
      frame = 0;
      activeVista = vistas.find(view => page?.contains(view) && visibleScenes.has(view));
      const running = !document.hidden && Boolean(activeVista) && !resting();
      for (const section of pages) section.classList.toggle('resting',!running || section!==page);
      if (document.hidden || !activeVista) return;
      mount(activeVista);
      sizeAir(activeVista);
      drawAir(activeVista);
      if (!running) return;
      settlePace();
      lastFrame = dueAt = lastStamp = performance.now();
      frame = requestAnimationFrame(paintTime);
    }
    // A page that is opening is measured at once. Waiting for the observer would show it a frame late.
    function enterScene(section) {
      const view = vistas.find(view => section.contains(view)), box = view?.getBoundingClientRect();
      if (box?.width && box.bottom>0 && box.top<innerHeight) visibleScenes.add(view);
    }
    const inView = new IntersectionObserver(entries => {
      for (const entry of entries) visibleScenes[entry.isIntersecting ? 'add' : 'delete'](entry.target);
      const next = vistas.find(view => page?.contains(view) && visibleScenes.has(view));
      if (next!==activeVista) syncScene();
    });
    // This runs after layout and before paint, so the canvas is never seen stretched or blank.
    const pondResize = new ResizeObserver(entries => {
      for (const {target} of entries) {
        if (target!==activeVista) continue;
        measure(target);
        if (!target.size.W) continue;
        if (target===mounted && surface?.ready) { sizeWater(target); drawWater(target); }
        sizeAir(target);
        drawAir(target);
      }
    });
    function watchPond(view) {
      inView.observe(view);
      pondResize.observe(view);
    }
    vistas.forEach(watchPond);
    function paintTime(stamp) {
      frame = requestAnimationFrame(paintTime);
      // Learn the display's own rhythm, and only skip a frame when it runs faster than the budget.
      beat += (Math.min(50,Math.max(4,stamp-lastStamp))-beat)*.08;
      lastStamp = stamp;
      if (resting()) {
        passHour(stamp);
        if (mounted) drawWater(mounted);
        if (!hourAt) { cancelAnimationFrame(frame); frame = 0; }
        return;
      }
      watchPace(stamp);
      const gap = 1000/budget().vistaFps;
      if (stamp<dueAt-beat*.5) return;
      dueAt = Math.max(dueAt+gap,stamp+gap-beat*.5);
      elapsed += Math.min(70,Math.max(0,stamp-lastFrame))*.001;
      lastFrame = stamp;
      if (elapsed>dropAt) {
        ripple(...patches[Math.floor(Math.random()*patches.length)]);
        dropAt = elapsed+3.5+Math.random()*4;
      }
      passHour(stamp);
      if (mounted===activeVista) drawWater(mounted);
      drawAir(activeVista);
      lean();
    }
    // Touching the water leaves a ring.
    document.addEventListener('pointerdown',event => {
      if (!activeVista || event.target.closest('a,button,input,textarea,.sheet-frame')) return;
      const view = activeVista.getBoundingClientRect(), plate = activeVista.plate.getBoundingClientRect();
      if (event.clientY>view.bottom || event.clientY<view.top) return;
      ripple((event.clientX-plate.left)/plate.width,(event.clientY-plate.top)/plate.height);
    },{passive:true});
    function syncSky() {
      syncScene();
      planRole();
    }
    loadWater();
    onDetailChange(() => { if (!budget().sway) straighten(); syncScene(); });
    // An upright screen has its own upright picture.
    matchMedia(UPRIGHT).addEventListener('change',loadWater);
