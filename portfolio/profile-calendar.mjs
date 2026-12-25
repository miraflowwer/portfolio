// Writes the moving scene behind the contribution calendar. calendar.py puts the days in at <!--days-->.
import { LOOP, SEGMENT, SHORE } from './profile-loop.mjs';

const FADE = 1.7, SAMPLES = 240, ART = 288;
const data = (bytes,type) => `data:${type};base64,${bytes.toString('base64')}`;
const percent = t => +(t/LOOP*100).toFixed(2)+'%';
const n = value => +value.toFixed(3);

// A bell-shaped falloff, so the light around the sun has no edge.
const glow = (id,color,strength) => `<radialGradient id="${id}">${Array.from({length:13},(_,i) => `<stop offset="${n(i/12)}" stop-color="${color}" stop-opacity="${n(strength*Math.exp(-((i/12*3)**2)/1.6)*(1-i/12))}"/>`).join('')}</radialGradient>`;

export function calendarScene({wide:W,tall:H,shore,stills,asset,poseAt,touchdowns}) {
  const tall = W*.625, top = shore-tall*SHORE;
  const nightIn = 4*SEGMENT-FADE, nightOut = LOOP-FADE;
  const swap = (name,day,night) => `@keyframes ${name}{0%,${percent(nightIn)},to{${day}}${percent(4*SEGMENT)},${percent(nightOut)}{${night}}}`;
  // Hours stack in order. Each one fades in over the last, and leaves once a later one covers it.
  const hours = [1,2,3].map(i => `@keyframes h${i}{0%,${percent(i*SEGMENT-FADE)}{opacity:0}${percent(i*SEGMENT)},${percent((i+1)*SEGMENT)}{opacity:1}${percent((i+1)*SEGMENT+.02)},to{opacity:0}}`).join('\n');

  const poses = Array.from({length:SAMPLES+1},(_,i) => ({at:i/SAMPLES*100,...poseAt(i/SAMPLES*LOOP)}));
  const place = f => `translate(${n(f.x*W)}px,${n(top+f.ground*tall)}px)`;
  const steps = write => {
    const all = poses.map(f => [f.at,write(f)]);
    return all.filter(([,text],i) => !i || i===all.length-1 || text!==all[i-1][1] || text!==all[i+1][1]).map(([at,text]) => `${n(at)}%{${text}}`).join('');
  };
  const body = steps(f => `transform:${place(f)} translateY(${n(-f.lift*W)}px) scale(${n(f.facing*f.wide*f.size*W/ART)},${n(f.size*W/ART)}) rotate(${n(f.turn*180/Math.PI)}deg) scaleY(${n(f.tall)})`);
  const shade = steps(f => `transform:${place(f)} scale(${n(f.size*W/ART)});opacity:${n(f.shade)}`);

  const rings = touchdowns.map(([x,y,when,size]) => [0,.35].map(wait => `<g transform="translate(${n(x*W)} ${n(top+y*tall+4)})"><ellipse class="ring" rx="${n(size*W*1.06)}" ry="${n(size*W*.31)}" style="animation-delay:${n(when+wait-LOOP)}s"/></g>`).join('')).join('\n');
  const spread = (i,k) => (Math.sin(i*127.1+k*311.7)*43758.5453%1+1)%1;
  const petals = Array.from({length:9},(_,i) => {
    const s = n(.6+.7*spread(i,1));
    return `<g class="petal" style="animation-delay:${n(-LOOP*spread(i,2))}s"><path transform="translate(0 ${n(H*(.38+.42*spread(i,3)))}) rotate(${n(180*spread(i,4))}) scale(${s})" fill="${['#f0628c','#ffd3cf','#fff6e2'][i%3]}" d="M-9 1Q0-8 10-1 1 6-9 1Z"/></g>`;
  }).join('\n');
  const flies = Array.from({length:12},(_,i) => `<circle class="fly" cx="${n(W*(.05+.9*spread(i,5)))}" cy="${n(shore+(H-shore)*(.05+.85*spread(i,6)))}" r="9" fill="url(#glow)" style="animation-delay:${n(-4*spread(i,7))}s"/>`).join('');
  // Glints sit on water that has no pads, given as places in the picture.
  const patches = [[.3,.67],[.47,.7],[.39,.6],[.22,.62],[.55,.72],[.36,.74],[.5,.57],[.42,.53],[.9,.6],[.28,.56]];
  const glints = patches.map(([x,y],i) => `<ellipse class="glint" cx="${n(x*W)}" cy="${n(top+y*tall)}" rx="${n(120*(y-.42))}" ry="1.1" style="animation-delay:${n(-4*spread(i,11))}s"/>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="DM Sans,Arial,sans-serif">
<defs>
<style>
@font-face{font-family:"DM Sans";font-weight:100 1000;src:url(${data(asset('shared/assets/font-9fea608a94.woff2'),'font/woff2')})}
@font-face{font-family:"Instrument Serif";font-style:italic;src:url(${data(asset('shared/assets/font-5a51946dff.woff2'),'font/woff2')})}
.hour,.night,.ink,.l0,.l1,.l2,.l3,.l4,.frog,.shade,.tint{animation:${LOOP}s linear infinite}
.hour{opacity:0}
.night{opacity:0;animation-name:night}
.ink{fill:#10252d;animation-name:ink}
.l0{fill:#fbf8e8;fill-opacity:.74;animation-name:l0}.l1{fill:#f5a9bd;animation-name:l1}.l2{fill:#dd6389;animation-name:l2}.l3{fill:#b02a5c;animation-name:l3}.l4{fill:#581031;animation-name:l4}
.frog{transform:${body.match(/^0%\{transform:([^}]+)\}/)[1]};animation-name:frog}
.shade{${shade.match(/^0%\{([^}]+)\}/)[1]};animation-name:shade}
.tint{animation-name:tint}
.title{font:italic 50px "Instrument Serif",Georgia,serif;letter-spacing:-.9px}
.sunrise,.sunset{opacity:0;animation:${LOOP}s linear infinite}
.sunrise{opacity:1;animation-name:sunrise}.sunset{animation-name:sunset}
.ring{fill:none;stroke:#fff;stroke-width:1.6;opacity:0;animation:ring ${LOOP}s ease-out infinite}
.petal{animation:petal ${LOOP}s linear infinite}
.fly{animation:fly 4s ease-in-out infinite}
.glint{fill:#fff;opacity:0;animation:glint 4s ease-in-out infinite}
${hours}
${swap('night','opacity:0','opacity:1')}
@keyframes ink{0%,${percent(nightIn+FADE*.46)},to{fill:#10252d}${percent(nightIn+FADE*.58)},${percent(nightOut+FADE*.42)}{fill:#fbf8e8}${percent(nightOut+FADE*.54)}{fill:#10252d}}
${swap('l0','fill:#fbf8e8;fill-opacity:.74','fill:#8fb4e6;fill-opacity:.27')}
${swap('l1','fill:#f5a9bd','fill:#8a3a66')}
${swap('l2','fill:#dd6389','fill:#c9517d')}
${swap('l3','fill:#b02a5c','fill:#f58fac')}
${swap('l4','fill:#581031','fill:#ffe3e4')}
${swap('tint','filter:brightness(1)','filter:brightness(.74)')}
@keyframes frog{${body}}
@keyframes shade{${shade}}
@keyframes sunrise{0%{transform:translateY(25px);opacity:1}${percent(1.6)}{transform:translateY(-15px);opacity:1}${percent(3)}{transform:translateY(-50px);opacity:0}${percent(14.8)}{transform:translateY(88px);opacity:0}${percent(15.6)}{transform:translateY(45px);opacity:1}to{transform:translateY(25px);opacity:1}}
@keyframes sunset{0%,${percent(7.9)}{transform:translateY(-55px);opacity:0}${percent(9.4)}{transform:translateY(-20px);opacity:1}${percent(11.3)}{transform:translateY(24px);opacity:1}${percent(12.1)},to{transform:translateY(43px);opacity:0}}
@keyframes ring{0%{transform:scale(.3);opacity:0}2%{opacity:.75}22%{transform:scale(1.25);opacity:0}to{transform:scale(1.25);opacity:0}}
@keyframes petal{0%{transform:translate(${W+40}px,0)}25%{transform:translate(${W*.75}px,40px)}50%{transform:translate(${W/2}px,45px)}75%{transform:translate(${W*.24}px,95px)}to{transform:translate(-40px,120px)}}
@keyframes fly{0%,to{transform:translate(0,0);opacity:.15}50%{transform:translate(14px,-12px);opacity:1}}
@keyframes glint{0%,to{transform:translateX(-10px);opacity:0}50%{transform:translateX(8px);opacity:.32}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}.petal{display:none}}
</style>
<radialGradient id="glow"><stop stop-color="#fff3b0"/><stop offset=".2" stop-color="#ffe98a"/><stop offset=".3" stop-color="#ffd84d" stop-opacity=".4"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient>
${glow('dawnlight','#fff0cf',.8)}
${glow('dusklight','#ffd27a',.72)}
<radialGradient id="dawn"><stop offset=".92" stop-color="#fffbed"/><stop offset="1" stop-color="#fffbed" stop-opacity="0"/></radialGradient>
<radialGradient id="dusk"><stop offset=".92" stop-color="#fff2c2"/><stop offset="1" stop-color="#fff2c2" stop-opacity="0"/></radialGradient>
<radialGradient id="under"><stop stop-color="#1d4a2e" stop-opacity=".82"/><stop offset=".55" stop-color="#1d4a2e" stop-opacity=".44"/><stop offset="1" stop-color="#1d4a2e" stop-opacity="0"/></radialGradient>
<clipPath id="edge"><rect width="${W}" height="${H}"/></clipPath>
</defs>
<g clip-path="url(#edge)">
${stills.map((bytes,i) => `<image ${i===0 ? '' : i===4 ? 'class="night" ' : `class="hour" style="animation-name:h${i}" `}width="${W}" height="${H}" href="${data(bytes,'image/webp')}"/>`).join('\n')}
<g class="sunrise"><circle cx="${n(W*.17)}" cy="${n(shore*.73)}" r="${n(W*.3)}" fill="url(#dawnlight)"/><circle cx="${n(W*.17)}" cy="${n(shore*.73)}" r="${n(W*.034)}" fill="url(#dawn)"/></g>
<g class="sunset"><circle cx="${n(W*.765)}" cy="${n(shore*.76)}" r="${n(W*.3)}" fill="url(#dusklight)"/><circle cx="${n(W*.765)}" cy="${n(shore*.76)}" r="${n(W*.034)}" fill="url(#dusk)"/></g>
<g>${glints}</g>
${rings}
<g class="shade"><ellipse rx="${ART*.54}" ry="${ART*.2}" fill="url(#under)"/></g>
<g class="frog"><image class="tint" x="${-ART/2}" y="${-ART*.95}" width="${ART}" height="${ART}" href="${data(asset('shared/assets/frog.webp'),'image/webp')}"/></g>
<g class="night">${flies}</g>
${petals}
<!--days-->
</g>
</svg>
`;
}
