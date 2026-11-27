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