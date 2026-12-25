// Renders the GitHub profile's banner and the scene behind its contribution calendar from the portfolio's own pond.
// Needs a Chromium build (CHROME, or Playwright's cached one), cwebp and webpmux.
// node portfolio/render-profile.mjs [--preview]   Previews go to PREVIEW_DIR as single frames.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, homedir, tmpdir } from 'node:os';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import { LOOP, landings, poseAt, touchdowns, ROUTES } from './profile-loop.mjs';
import { calendarScene } from './profile-calendar.mjs';

const root = dirname(fileURLToPath(import.meta.url)), out = join(root,'../github-profile/assets');
const BANNER = {wide:840,tall:446,shore:190}, CALENDAR = {wide:1080,tall:660,shore:428,scale:1.5};
const QUALITY = Number(process.env.QUALITY) || 26, FRAME_MS = Number(process.env.FRAME_MS) || 64;

// Sun and moon lie on open water only, as streaks that widen toward the viewer. Pads keep the light off themselves.
const turns = count => (count*Math.PI*2/LOOP).toFixed(6);
const GLITTER = `
        float lane(vec3 source, float free, vec2 uv, vec2 at) {
          float far = max(uv.y-.44,0.), side = (at.x-source.x)/(.026+.17*far), row = log(.02+far)*15.;
          float wave = .55*sin(row*3.1+sin(uv.x*61.+time*${turns(3)})*1.5+time*${turns(5)})+.45*sin(row*5.3-uv.x*83.-time*${turns(4)});
          return source.z*free*exp(-side*side)*exp(-far*5.2)*(.2+1.15*smoothstep(.12,.85,wave));
        }`;
// The disc shines through the sky but not through the trees in front of it, and melts softly into the mist at the shore.
const SKYLIGHT = `
          float height = (shore-at.y)/shore, low = 1.-smoothstep(.45,1.15,(shore-sun.y)/shore);
          vec3 warm = mix(vec3(1.,.86,.62),vec3(1.,.62,.3),smoothstep(.4,.7,sun.x));
          float clear = smoothstep(.36,.68,dot(texture2D(photo,uv).rgb,vec3(.213,.715,.072)))*smoothstep(.02,.16,height);
          float r = length((at-sun.xy)*vec2(1.,1./shape));
          float haze = smoothstep(-.06,.12,height);
          color += warm*(.6*exp(-r*7.)+.3*exp(-r*20.))*sun.z*disc*haze*(.25+.75*clear)*(1.-color*.72);
          if (at.y<shore) {
            color = mix(color,mix(vec3(1.,.985,.93),vec3(1.,.95,.76),smoothstep(.4,.7,sun.x)),(1.-smoothstep(.031,.035,r))*clear*sun.z*disc);
          } else {
            float waterFade = smoothstep(0.,.018,uv.y-.44);
            color += (warm*lane(vec3(sun.xy,sun.z*low),free,uv,at)*.95+vec3(1.,.93,.76)*lane(moon,free,uv,at)*.62)*waterFade;
          }
          color = clamp(color,0.,1.);
          `;
// The site's shader, with every wave turning a whole number of times per loop so the ends meet.
function loopingShader() {
  let source = readFileSync(join(root,'src/shared/pond.js'),'utf8').split('add(gl.FRAGMENT_SHADER,`')[1].split('`);')[0];
  const swap = (from,to) => { assert(source.includes(from),'pond.js no longer has: '+from); source = source.replaceAll(from,to); };
  swap('${RIPPLES}',String(landings.length));
  swap('${RIPPLE_LIFE.toFixed(1)}','4.2');
  swap('time*1.1','time*'+turns(3));
  swap('time*.7','time*'+turns(2));
  // Two passes of the same clouds trade places, so they always drift one way.
  swap('texture2D(clouds,vec2((at.x+.2)/1.4-drift,rise)).rgb','mix(texture2D(clouds,vec2((at.x+.2)/1.4+.1-fract(drift+.5)*.2,rise)).rgb,texture2D(clouds,vec2((at.x+.2)/1.4+.1-fract(drift)*.2,rise)).rgb,.5-.5*cos(drift*6.283185))');
  swap('uniform vec2 tone;','uniform vec2 tone;\n        uniform vec3 sun, moon;\n        uniform float shape, disc;'+GLITTER);
  swap('gl_FragColor = vec4(color,1.);',SKYLIGHT+'gl_FragColor = vec4(color,1.);');
  return source;
}
const types = {'.html':'text/html','.mjs':'text/javascript','.webp':'image/webp','.woff2':'font/woff2'};
const server = createServer((request,response) => {
  const path = normalize(new URL(request.url,'http://localhost').pathname);
  try {
    const body = path==='/shader' ? loopingShader() : readFileSync(join(root,path));
    response.writeHead(200,{'content-type':types[extname(path)] || 'text/plain'}).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0,'127.0.0.1',done));

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(),'Library/Caches/ms-playwright'), shell = readdirSync(cache).filter(name => name.startsWith('chromium_headless_shell')).sort().at(-1);
  return join(cache,shell,'chrome-headless-shell-mac-arm64/chrome-headless-shell');
}
const work = mkdtempSync(join(tmpdir(),'profile-'));
const chrome = spawn(findChrome(),['--remote-debugging-port=0','--use-angle=metal','--user-data-dir='+join(work,'user'),'about:blank']);
try {
  const browser = await new Promise((done,fail) => {
    let log = '';
    chrome.stderr.on('data',data => { log += data; const found = log.match(/ws:\/\/([^/]+)\//); if (found) done(found[1]); });
    chrome.on('exit',() => fail(Error(log)));
  });
  const [tab] = await (await fetch(`http://${browser}/json/list`)).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl), waiting = new Map();
  await new Promise(done => { socket.onopen = done; });
  let id = 0;
  socket.onmessage = ({data}) => { const reply = JSON.parse(data); waiting.get(reply.id)?.(reply); waiting.delete(reply.id); };
  const send = (method,params) => new Promise(done => { waiting.set(++id,done); socket.send(JSON.stringify({id,method,params})); });
  const run = async expression => {
    const {result} = await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    assert(!result.exceptionDetails,JSON.stringify(result.exceptionDetails)?.slice(0,600));
    return result.result.value;
  };
  await send('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/profile-scene.html`});
  await run('new Promise((done,fail) => { const end = Date.now()+15000; (function look() { window.ready ? done() : Date.now()>end ? fail(Error("The scene did not load")) : setTimeout(look,50); })(); })');
  const save = async (call,path) => writeFileSync(path,Buffer.from((await run(call)).split(',')[1],'base64'));
  const frame = (t,path) => save(`frame(${t},${BANNER.wide},${BANNER.tall},${BANNER.shore})`,path);

  if (process.argv.includes('--preview')) {
    const times = (process.env.TIMES || '0.6,2.2,4,5.4,7,8.6,10.4,11.9,13.6,15.4').split(',');
    for (const [i,t] of times.entries()) await frame(t,join(process.env.PREVIEW_DIR,`f${String(i).padStart(2,'0')}.png`));
  } else {
    // Uniform cadence across the whole loop eliminates 10fps/20fps stutter.
    // Every frame is stored whole so slow sky color fades never accumulate delta-block artifacts.
    const count = Math.round(LOOP*1000/FRAME_MS);
    const frames = [], lanes = Array(Math.max(1,availableParallelism()-2)).fill(Promise.resolve()), encode = promisify(execFile);
    for (let i = 0; i<count; i++) {
      const path = join(work,`${String(i).padStart(4,'0')}.png`);
      await frame(i*LOOP/count,path);
      const lane = i%lanes.length;
      lanes[lane] = lanes[lane].then(() => encode('cwebp',['-quiet','-q',String(QUALITY),'-m','6','-sharp_yuv','-sns','75','-f','55',path,'-o',path+'.webp']));
      frames.push('-frame',`${path}.webp`,`+${FRAME_MS}+0+0+0-b`);
    }
    await Promise.all(lanes);
    execFileSync('webpmux',[...frames,'-loop','0','-o',join(out,'pond.webp')],{stdio:'ignore'});
    execFileSync('cwebp',['-quiet','-q','86','-m','6','-sharp_yuv',join(work,'0000.png'),'-o',join(out,'pond-still.webp')]);
    console.log(count,'frames',Math.round(statSync(join(out,'pond.webp')).size/1024),'KB');
  }

  const {wide,tall,shore,scale} = CALENDAR, stills = [];
  for (let i=0;i<5;i++) {
    const path = join(work,`hour-${i}`);
    await save(`still(${i},${wide*scale},${tall*scale},${shore*scale})`,path+'.png');
    execFileSync('cwebp',['-quiet','-q','74','-m','6',path+'.png','-o',path+'.webp']);
    stills.push(readFileSync(path+'.webp'));
  }
  const asset = name => readFileSync(join(root,'src',name));
  const scene = calendarScene({...CALENDAR,stills,asset,poseAt:t => poseAt(t,ROUTES.calendar),touchdowns:touchdowns(ROUTES.calendar)});
  writeFileSync(join(out,'calendar-scene.svg'),scene);
  console.log('calendar scene',Math.round(scene.length/1024),'KB');
} finally {
  chrome.removeAllListeners('exit');
  const closed = new Promise(done => chrome.once('exit',done));
  chrome.kill();
  await closed;
  server.close();
  rmSync(work,{recursive:true,force:true});
}
