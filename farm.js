

// document.getElementById('reset').onclick = () => {
//     if (confirm('Delete all progress?')){
//         resetting = true;
//         localStorage.removeItem(SAVE_KEY);
//         location.reload();
//     }
// };


const fieldEl = document.getElementById('field');




function coopLeft(){
    return COOP_TIME - (Date.now() - state.coop.at) / 1000;
}

function tapCoop(){
    const c = state.coop;
    if (c.status === 'empty'){
        if((state.items[COOP_FEED] || 0) < 1){
            showMSG('Need ' + GOODS[COOP_FEED].emoji + ' to feed');
            return;
        }
        takeItem(COOP_FEED, 1);
        c.status = 'laying';
        c.at = Date.now();
    }
    else if (c.status === 'laying' && coopLeft() <= 0){
        if (addItem('egg')){
            addXp(2);
            c.status = 'empty';
        }
    }
    render();
}

function selectSeed(key){
    if (CROPS[key].lvl > level()) return;
    state.selected = key;
    render();
}

function stored(){
    return Object.values(state.items).reduce((a,b) => a+b, 0);
}

function addItem(key){
    if(stored()>=state.capacity) return false;
    state.items[key] = (state.items[key] || 0) + 1;
    return true;
}

function level(){
    return Math.floor(Math.sqrt(state.xp / 8)) + 1;
}

function genOrder(){
    const pool = Object.keys(CROPS).filter(k=> CROPS[k].lvl <= level());
    if (level() >= 2) pool.push('egg');
    const need = {};
    const kinds = 1 + Math.floor(Math.random()*2);
    for (let j = 0; j < kinds; j++){
        const key = pool[Math.floor(Math.random()*pool.length)];
        need[key] = (need[key] || 0) + 1 + Math.floor(Math.random()*3);
    }
    let value = 0, qty = 0;
    for (const key in need){
        value += GOODS[key].price * need[key];
        qty += need[key];
    }
    return {need, coins: Math.ceil(value * 1.4), xp: qty * 2};
}

function ensureOrders(){
    while (state.orders.length < 3) state.orders.push(genOrder());
}

function addXp(n){
    const before = level();
    state.xp += n;
    if (level() > before) showMSG('🎉 Level ' + level() + '!');
}

function canDeliver(o){
    return Object.keys(o.need).every(k => (state.items[k] || 0) >= o.need[k]);
}

function delivery(i){
    const o = state.orders[i];
    if (!canDeliver(o)) return;
    for (const key in o.need){
        state.items[key] -= o.need[key];
        if (state.items[key] <= 0) delete state.items[key];
    }
    state.coins += o.coins;
    addXp(o.xp);
    state.orders[i] = genOrder();
    render();
}

function sell(key, all){
    const n = all ? state.items[key] : 1;
    takeItem(key, n);
    state.coins += GOODS[key].price * n;
    render();
}

function timeLeft(plot){
    const crop = CROPS[plot.crop]; 
    return crop.time - (Date.now() - plot.plantedAt) / 1000;
}




function showMSG(text){
    const el = document.getElementById('msg');
    el.textContent = text;
    setTimeout(() => el.textContent = '', 2500);
}

ensureOrders();
render();
const readyCount = state.plots.filter(p => p && timeLeft(p) <= 0).length;
if (readyCount > 0) showMSG('🌾 ' + readyCount + ' crops are ready!');
setInterval(render, 1000);