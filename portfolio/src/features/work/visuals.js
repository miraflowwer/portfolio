    function readLink(label,href,cls='',away=false) {
      const link=element('a',label,cls);
      link.href=href;
      link.append(away?icon('external','external'):icon('arrow','right'));
      if(away) { link.target='_blank'; link.rel='noopener noreferrer' }
      return link;
    }
    function comparison(name,choices,show) {
      const box=element('div','','compare');
      const panel=element('div','','comparison-body');
      const tools=element('div','','choices');
      tools.setAttribute('role','group');
      tools.setAttribute('aria-label',name);
      const buttons=choices.map((label,index)=>{
        const button=element('button',label);
        button.onclick=()=>choose(index,true);
        tools.append(button);
        return button;
      });
      function choose(index,touched) {
        press(buttons,index);
        const next=show(index);
        panel.replaceChildren(next);
        if(touched) animate(next,[{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}],350);
      }
      panel.setAttribute('aria-live','polite');
      box.append(tools,panel);
      choose(0,false);
      return box;
    }
    function report(index) {
      const sheet=element('div','','report');
      const herd=index===0;
      sheet.append(element('p',herd?'EVT-1042  /  Elephant herd':'EVT-1045  /  Leopard'));
      const score=element('div','','score-line');
      score.append(element('strong',herd?'87':'46'),element('span','/ 100 urgency'));
      const ruler=element('div','','ruler');
      ruler.style.setProperty('--level',herd?'87%':'46%');
      sheet.append(score,ruler,element('p',herd?'The herd is moving toward farmland 5.9 km away. The camera’s detection confidence is 91%.':'Unknown direction costs 8 points. Low confidence costs 5 more. The warning stays visible.'));
      return sheet;
    }
    function detail(index) {
      switch (projects[index].slug) {
        case 'wildsense': return comparison('Compare simulated wildlife alerts',['Elephants','Leopard'],report);
        case 'tanim': return comparison('Simulator language',['English','Tagalog'],i=>illustration(i?'tl':'en',i?'Tanim · Tagalog interface':'Tanim · English interface'));
        case 'crewsignal': return comparison('CrewSignal history view',['Chart','Table'],i=>illustration(i?'trends48':'trends30',i?'Individual entries · Synthetic data':'A week of readings · Synthetic data'));
        case 'dengue-seir-qc': return comparison('Forecast against the 2025 outbreak',['The peak','After the peak'],i=>illustration(i?'kulambo_after':'kulambo_peak',i?'March 5 to 11, 2025 · 348 forecast, 321 real':'February 19 to 25, 2025 · 266 forecast, 622 real'));
      }
    }
