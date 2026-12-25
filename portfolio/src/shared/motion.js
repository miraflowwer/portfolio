    const opening = $('#home');
    const pages = $$('.page');
    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    const flow = 'cubic-bezier(.2,.75,.2,1)';
    const reduced = () => motionQuery.matches;
    const sceneNames = ['Software Developer','Freelance Developer','Student Researcher','AI-native Engineer','Game Developer'];
    const role = $('.role');
    let page, scene = 0, autoRole, frame, elapsed = 0, lastFrame = 0;
    function animate(node,frames,duration,delay = 0,easing = flow) {
      if (reduced() || !node.animate) return;
      return node.animate(frames,{duration,delay,easing,fill:'backwards'});
    }
