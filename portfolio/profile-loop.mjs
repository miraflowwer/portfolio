// The timing of the profile loop: one day, five hours and five leaps that end where they began.
export const SEGMENT = 3.2, LOOP = SEGMENT*5, SHORE = .44;
const FADE = 1.7, LEAP_WAIT = .25, CROUCH = .13, SETTLE = .38, SEAT = .38, ON_PAD = .5;

const rgb = hex => hex.match(/\w\w/g).map(pair => parseInt(pair,16)/255);
const light = (high,mid,low,glow = '000000',rich = 1,lit = 1) => [...rgb(high),...rgb(mid),...rgb(low),...rgb(glow),rich,lit];
// The five skies of pond.css with their roles, in the order a day brings them.
export const HOURS = [
  {role:'Student Researcher',light:light('bfb0ea','ffc3cc','d6d0f7','52301f',1.16,1.04)},
  {role:'Software Developer',light:light('ffffff','ffffff','ffffff')},
  {role:'Freelance Developer',light:light('6fb4e8','d3eefb','b9e6f2','000000',1.24,1.05)},
  {role:'AI-native Engineer',light:light('ee8f86','ffc387','e6a183','5a2a08',1.12)},
  {role:'Game Developer',light:light('17306b','3f6f9c','28577f')}
];
const wrap = (n,size) => (n%size+size)%size;
const ease = t => { const x = Math.min(1,Math.max(0,t)); return x*x*(3-2*x); };
// Each hour holds, then fades into the next at the end of its segment.
function moment(t) {
  const now = wrap(t,LOOP), index = Math.floor(now/SEGMENT), since = now-index*SEGMENT-(SEGMENT-FADE);
  return {index,next:(index+1)%5,since,mix:ease(since/FADE)};
}
export function hourAt(t) {
  const {index,next,mix} = moment(t);
  return HOURS[index].light.map((value,i) => value+(HOURS[next].light[i]-value)*mix);
}
export function nightAt(t) {
  const {index,next,mix} = moment(t);
  return index===4 ? 1-mix : next===4 ? mix : 0;
}
// The name turns cleanly as the sky crosses mid-dusk so it never fades into mid-gray.
export const inkAt = t => ease((nightAt(t)-.46)/.14);
export function roleAt(t) {
  const {index,next,since} = moment(t), out = Math.min(1,Math.max(0,(since-.35)/.42)), enter = ease((since-.65)/.72);
  return [{name:HOURS[index].role,shift:-.95*out**2,alpha:1-out},{name:HOURS[next].role,shift:.95*(1-enter),alpha:enter}].filter(role => role.alpha>0);
}

// Pads are places in the picture: center and size, in percent.
const PADS = {work:[13.5,67.2,20,8.9],about:[40,88.5,28.5,18],contact:[73.5,83.5,25,14.7],resume:[60.5,65.2,16,6.8],pine:[84.4,65.3,10.6,4.6]};
const spot = name => { const [x,y,w,h] = PADS[name]; return {x:x/100,y:(y+h*(SEAT-.5))/100,size:w*ON_PAD/100}; };
// Every banner leap stays in the foreground, so the frog never crosses the name.
export const ROUTES = {banner:['work','about','resume','contact','about'],calendar:['work','resume','pine','resume','work']};
// The highest the hat may reach, measured down from the top of the picture in shares of its width.
const CEILING = {banner:SHORE*.625+.004,calendar:SHORE*.625-.185};
function leaps(route) {
  const ceiling = CEILING[route===ROUTES.banner ? 'banner' : 'calendar'];
  return route.map((name,index) => {
    const from = spot(name), to = spot(route[(index+1)%route.length]), far = Math.hypot(to.x-from.x,(to.y-from.y)*.625);
    const start = index*SEGMENT+SEGMENT-FADE+LEAP_WAIT;
    return {from,to,start,off:start+CROUCH,time:.62+far*.62,height:Math.min(to.size*.55+Math.min(.12,far*.24),room(from,to,ceiling)),facing:to.x<from.x ? -1 : 1};
  });
}
// How far the arc can rise before the tip of the hat meets the ceiling.
function room(from,to,ceiling) {
  const highest = Array.from({length:19},(_,i) => (i+1)/20).map(t => {
    const mix = (a,b) => a+(b-a)*t;
    return (mix(from.y,to.y)*.625-mix(from.size,to.size)*1.06-ceiling)/(4*t*(1-t));
  });
  return Math.max(0,Math.min(...highest));
}
// The sun climbs out of the mist on the left, passes over the frame and sets behind the pines. Height 0 is the shore, 1 the top edge.
export function sunAt(t) {
  const now = wrap(t+FADE,LOOP)/(SEGMENT*4+FADE);
  return now>1 ? {x:.8,up:-1,light:0} : {x:.15+.65*ease(now),up:2*Math.max(0,Math.sin(Math.PI*now))**1.7-.1,light:Math.min(1,now*9,(1-now)*9)};
}
// The moon keeps rising through the night and thins out into the dawn.
export function moonAt(t) {
  const now = Math.min(1,Math.max(0,(wrap(t,LOOP)-(SEGMENT*4-FADE))/(SEGMENT+FADE)));
  return {x:.145,up:.3+.36*(1-(1-now)**2),light:nightAt(t)};
}
// Where the frog is, as shares of the picture's width. Its ground is a share of the picture's height.
export function poseAt(t,route) {
  const all = leaps(route), now = wrap(t,LOOP);
  let turn = all.findLastIndex(leap => leap.start<=now), clock = now;
  if (turn<0) { turn = all.length-1; clock += LOOP; }
  const {from,to,off,start,time,height,facing} = all[turn], before = all[wrap(turn-1,all.length)].facing;
  const air = (clock-off)/time, down = clock-off-time;
  if (clock<off) { const k = ease((clock-start)/CROUCH); return {x:from.x,ground:from.y,size:from.size,lift:0,facing:k<.5 ? before : facing,wide:1+.12*k,tall:1-.22*k,turn:0,shade:1}; }
  if (air<1) {
    const speed = Math.abs(1-2*air), mix = (a,b) => a+(b-a)*air;
    return {x:mix(from.x,to.x),ground:mix(from.y,to.y),size:mix(from.size,to.size),lift:height*4*air*(1-air),facing,wide:1.02-.1*speed,tall:.98+.14*speed,turn:(-13+26*air)*Math.PI/180,shade:Math.max(0,1-air/.15,(air-.8)/.2)};
  }
  const s = down/SETTLE, squash = s>=1 ? 0 : s<.5 ? 1-ease(s*2)*1.23 : -.23*(1-ease(s*2-1));
  return {x:to.x,ground:to.y,size:to.size,lift:0,facing,wide:1+.16*squash,tall:1-.26*squash,turn:0,shade:1};
}
export const frogAt = t => poseAt(t,ROUTES.banner);
export const touchdowns = route => leaps(route).map(({to,off,time}) => [to.x,to.y,(off+time)%LOOP,to.size]);
// Landings leave rings, and so do three stray drops on open water.
export const landings = [...touchdowns(ROUTES.banner).map(place => place.slice(0,3)),[.3,.68,.9],[.55,.76,7.1],[.42,.6,12.2]];
