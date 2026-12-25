    function tick() {
      const now = new Date();
      $('#clock').textContent = manila.format(now);
      $('#clock').dateTime = now.toISOString();
      setTimeout(tick, 60050 - now.getTime() % 60000);
    }
    tick();

{{#portable}}
    // Decode the embedded PDF when a visitor reaches for it. The browser viewer needs a real file address.
    let resumeURL;
    function openResume(event) {
      const link = event.target.closest?.('.resume-file');
      if (!link) return;
      if (!resumeURL) {
        const bytes = Uint8Array.from(atob($('#resume-data').textContent.split(',')[1]), ch => ch.charCodeAt(0));
        resumeURL = URL.createObjectURL(new Blob([bytes], {type:'application/pdf'}));
      }
      link.href = resumeURL;
    }
    for (const type of ['pointerover','pointerdown','focusin','click']) document.addEventListener(type,openResume,{capture:true,passive:true});
{{/portable}}
