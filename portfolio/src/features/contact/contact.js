    function initContact() {
      const email = $('.address a').textContent;
      const letter = $('#letter'), message = $('#message'), note = $('#letter-note'), room = $('#room');
      const subjects = ['A project idea for Ardee','Working together with Ardee','Hello Ardee!'];
      const prompts = ['What would you like to build?','Tell me about your team and the role.','Kumusta? What’s on your mind?'];
      const ROOM_WARNING = 120;
      const mail = $('#mail'), gmail = $('#gmail');
      const topic = () => Number(letter.elements.topic.value);
      function tell(text,wrong = false) {
        note.textContent = text;
        note.classList.toggle('wrong',wrong);
        message.toggleAttribute('aria-invalid',wrong);
        if (wrong) message.setAttribute('aria-invalid','true');
      }
      // Changing the topic changes the question and the subject line. What the visitor wrote stays.
      function address() {
        const subject = encodeURIComponent(subjects[topic()]);
        const body = encodeURIComponent(message.value.replace(/\r?\n/g,'\r\n'));
        mail.href = 'mailto:' + email + '?subject=' + subject + '&body=' + body;
        gmail.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + email + '&su=' + subject + '&body=' + body;
        $('label[for=message]',letter).textContent = prompts[topic()];
        const left = message.maxLength-message.value.length;
        room.textContent = left<=ROOM_WARNING ? left+' left' : '';
      }
      function ready(event) {
        if (message.value.trim()) return true;
        event.preventDefault();
        tell('Write a line first, then send it.',true);
        message.focus();
        return false;
      }
      async function copy(text,fallback) {
        try { await navigator.clipboard.writeText(text); return true; } catch {}
        fallback();
        try { return document.execCommand('copy'); } catch { return false; }
      }
      letter.addEventListener('submit',event => event.preventDefault());
      letter.addEventListener('change',address);
      message.addEventListener('input',() => { address(); tell(''); });
      mail.addEventListener('click',event => { if (ready(event)) tell('Press send in your email app. If nothing opened, use Gmail or copy it.'); });
      gmail.addEventListener('click',event => { if (ready(event)) tell('Press send in the Gmail tab.'); });
      $('#copy-message').addEventListener('click',async event => {
        if (!ready(event)) return;
        const copied = await copy(message.value,() => message.select());
        tell(copied ? 'Message copied. Send it to '+email+'.' : 'Message selected. Copy it from here.');
      });
      let copiedTimer;
      $('.copy').addEventListener('click',async () => {
        clearTimeout(copiedTimer);
        const copied = await copy(email,() => getSelection().selectAllChildren($('.address a')));
        $('#copied').textContent = copied ? 'Copied' : 'Email selected. Copy it from here.';
        copiedTimer = setTimeout(() => $('#copied').textContent = '',2700);
      });
      const credits = $('#credits');
      $('#open-credits').addEventListener('click',() => credits.showModal());
      credits.addEventListener('click',event => { if (event.target===credits) credits.close(); });
      // Safari does not focus a clicked button, so it cannot return there by itself.
      credits.addEventListener('close',() => $('#open-credits').focus());
      address();
    }
    initContact();
