let ctx = null;
let muted = localStorage.getItem('farm_muted') === '1';

function getCtx(){
    if (!ctx){
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
}
function tone( freq, start, dur, type='sine', vol=0.15){
    if (muted) return;
    const c = getCtx();
    if(!c) return;
    const t0 = c.currentTime + start;

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);


}

export const sfx = {
    plant: () => tone(200,0,0.12, 'sine', 0.2),
    harvest: () => {tone(523,0,0.1); tone(659,0.08,0.14);},
    sell: ()=> {tone(880, 0, 0.08, 'square', 0.07); tone(1320, 0.07,0.14,'square', 0.07);},
    feed: ()=> {tone(300,0,0.06, 'triangle'); tone(340,0.07,0.06,'triangle');},
    egg: ()=>{tone(700,0,0.08,'triangle'); tone(940,0.07,0.12, 'triangle');},
    error: ()=> tone(140,0,0.18, 'sawtooth',0.1),
    levelUp: ()=>[523,659,784,1047].forEach((f,i) => tone(f, 0.2 + i*0.1, 0.22)),
}

export function isMuted(){return muted;}
export function toggleMute(){
    muted = !muted;
    localStorage.setItem('farm_muted', muted ? '1':'0');
}


['pointerup', 'keydown'].forEach(ev => document.addEventListener(ev, getCtx, {once:true}));