import {CROPS, GOODS, ANIMALS, RECIPES, MILL_LVL, MILL_SLOTS} from './data.js';
import {state, save, resetGame} from './state.js';
import {sfx, isMuted, toggleMute} from './sound.js';

const fieldEl = document.getElementById('field');
const plotRefs = [];

const animalRefs = {};

function paintPlot(ref, plot){
    const { el, plant, timer } = ref;
    el.classList.remove('ready');
    el.title = '';
    timer.textContent = '';

    if (!plot){
        plant.textContent = '';
        return;
    }
    const left = timeLeft(plot);
    if (left <= 0){
        plant.textContent = CROPS[plot.crop].emoji;
        el.classList.add('ready');
    } else{
        plant.textContent = left > CROPS[plot.crop].time / 2 ? '🌱' : '🌿';
        timer.textContent = Math.ceil(left) + 's';
        el.title = Math.ceil(left) + 's left';
    }
}

function paintMill(){
    millRefs.forEach((slot, i) => {
        const item = state.mill.queue[i];
        slot.disabled = true;

        if (!item){
            slot.textContent = '--';
            return;
        }
        const out = GOODS[RECIPES[item.recipe].out].emoji;
        const left = millLeft(item);

        if (left>0){
            slot.textContent = out + ' ' + Math.ceil(left) + 's';
        } else{
            slot.textContent = out + '✅';
            slot.disabled = (i !== 0);
        }
    })
}

function paintAnimal(key, btn){
    const a = ANIMALS[key];
    const s = state.animals[key];
    btn.disabled = false;
    if (a.lvl > level()){
        btn.textContent = '🔒 Level '+a.lvl;
        btn.disabled = true;
    } else if (s.status === 'empty'){
        btn.textContent = 'Feed (1 ' + GOODS[a.feed].emoji + ')';
    } else if(animalLeft(key) > 0){
        btn.textContent = 'Busy... ' + Math.ceil(animalLeft(key)) + 's';
        btn.disabled = true;
    } else{
        btn.textContent = 'Collect ' + GOODS[a.product].emoji;
    }
}

function takeItem(key, n){
    state.items[key] = (state.items[key] || 0) - n;
    if (state.items[key] <= 0) delete state.items[key];
}

function addItem(key){
    if(stored()>=state.capacity) return false;
    state.items[key] = (state.items[key] || 0) + 1;
    return true;
}

function level(){
    return Math.floor(Math.sqrt(state.xp / 8)) + 1;
}

function addXp(n){
    const before = level();
    state.xp += n;
    if (level() > before) {showMSG('🎉 Level ' + level() + '!'); sfx.levelUp();}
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

function selectSeed(key){
    if (CROPS[key].lvl > level()) return;
    state.selected = key;
    render();
}

function genOrder(){
    const pool = Object.keys(CROPS).filter(k=> CROPS[k].lvl <= level());
    Object.values(ANIMALS).forEach(a => {
        if (a.lvl <= level()) pool.push(a.product);
    });
    Object.values(RECIPES).forEach(r => {
        if (r.lvl <= level()) pool.push(r.out);
    });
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
    sfx.sell();
    render();
}

// function coopLeft(){
//     return COOP_TIME - (Date.now() - state.coop.at) / 1000;
// }

// function tapCoop(){
//     const c = state.coop;
//     if (c.status === 'empty'){
//         if((state.items[COOP_FEED] || 0) < 1){
//             showMSG('Need ' + GOODS[COOP_FEED].emoji + ' to feed');
//             sfx.error();
//             return;
//         }
//         takeItem(COOP_FEED, 1);
//         c.status = 'laying';
//         c.at = Date.now();
//         sfx.feed();
//     }
//     else if (c.status === 'laying' && coopLeft() <= 0){
//         if (addItem('egg')){
//             sfx.egg();
//             addXp(2);
//             c.status = 'empty';
//         }
//     }
//     render();
// }

const millRefs = [];

function millReadyAt(item){
    return item.at + RECIPES[item.recipe].time * 1000;
}

function millLeft(item){
    return (millReadyAt(item) - Date.now()) / 1000;
}

function canCraft(key){
    return Object.entries(RECIPES[key].in).every(([k, n]) => (state.items[k] || 0) >= n);
}

function queueRecipe(key){
    const r = RECIPES[key];
    const q = state.mill.queue;
    if (MILL_LVL > level() || r.lvl > level()) { sfx.error(); return; }
    if (q.length >= MILL_SLOTS) { showMSG('Queue is full'); sfx.error(); return; }
    if (!canCraft(key)) { showMSG('Not enough ingredients'); sfx.error(); return; }
    for (const [k, n] of Object.entries(r.in)) takeItem(k, n);
    const last = q[q.length - 1];
    const at = last ? Math.max(Date.now(), millReadyAt(last)) : Date.now();
    q.push({ recipe: key, at });
    sfx.feed();
    render();
}

function collectMill(){
    const q = state.mill.queue;
    const head = q[0];
    if (!head || millLeft(head) > 0) return;
    const r = RECIPES[head.recipe];
    if (!addItem(r.out)) { sfx.error(); return; }
    q.shift();
    addXp(r.xp);
    sfx.egg();
    render();
}

function animalLeft(key){
    return ANIMALS[key].time - (Date.now() - state.animals[key].at) / 1000;
}

function tapAnimal(key){
    const a = ANIMALS[key];
    const s = state.animals[key];
    if (a.lvl > level()){ sfx.error(); return; }
    if (s.status === 'empty'){
        if ((state.items[a.feed] || 0) < 1){
            showMSG('Need '+ GOODS[a.feed].emoji + ' to feed');
            sfx.error();
            return;
        }
        takeItem(a.feed, 1);
        s.status = 'busy';
        s.at = Date.now();
        sfx.feed();
    }
    else if (animalLeft(key) <=0 ){
        if (addItem(a.product)){
            sfx.egg();
            addXp(a.xp);
            s.status='empty';
        }else{
            sfx.error();
        }
    }
    render();
}

function render(){
    const seedsEl = document.getElementById('seeds');
    seedsEl.innerHTML = '';
    Object.entries(CROPS).forEach(([key, c]) => {
        const locked = c.lvl > level();
        const card = document.createElement('div');
        card.className = 'seed' + (state.selected === key ? ' sel' : '') + (locked ? ' lock' : '');
        card.innerHTML = `${locked ? '🔒' : c.emoji} ${c.name} <br>
            <small>${locked ? 'Level ' + c.lvl : c.seedCost + '🪙 ; ' + c.time + 's'}</small>`;
        card.onpointerdown = () => selectSeed(key);
        seedsEl.appendChild(card);
    });
    
    document.getElementById('coins').textContent = state.coins;
    document.getElementById('barn').textContent = stored() + ' / ' + state.capacity;
    document.getElementById('lvl').textContent = level();
    document.getElementById('xp').textContent = state.xp;
    const itemsEl = document.getElementById('items');
    itemsEl.innerHTML = '';
    const keys = Object.keys(state.items);
    if (keys.length === 0){
        itemsEl.textContent = "Barn is empty";
    }

    const ordersEl = document.getElementById('orders');
    ordersEl.innerHTML = '';
    state.orders.forEach((o,i) => {
        const box = document.createElement('div');
        box.className = 'order';
        const need = Object.entries(o.need).map(([k,n]) => GOODS[k].emoji + ' ' + (state.items[k] || 0) + '/' + n).join(' ');
        box.textContent = need + ' --> +' + o.coins + '🪙 +' + o.xp + '⭐️';
        const btn = document.createElement('button');
        btn.textContent = 'Deliver';
        btn.disabled = !canDeliver(o);
        btn.onpointerdown = () => delivery(i);
        box.appendChild(btn);
        ordersEl.appendChild(box);
    })

    const animalsEl = document.getElementById('animals');
    animalsEl.innerHTML = '';
    Object.entries(ANIMALS).forEach(([key, a]) => {
        const row = document.createElement('div');
        const btn = document.createElement('button'); 
        let label;

        

        row.textContent = a.emoji + ' ' + a.name + '';
        btn.textContent = label;
        btn.onpointerdown = () => tapAnimal(key);
        row.appendChild(btn);
        animalsEl.appendChild(row);
        animalRefs[key] = btn;
        paintAnimal(key, btn);
    })
    
    const millEl = document.getElementById('mill');
    millEl.innerHTML = '';
    millRefs.length = 0;
    if (MILL_LVL > level()){
        millEl.textContent = '🔒 Level' + MILL_LVL;
    } else{
        Object.entries(RECIPES).forEach(([key, r]) => {
            const row = document.createElement('div');
            const btn = document.createElement('button');
            const ins = Object.entries(r.in).map(([k, n]) => n + GOODS[k].emoji).join(' + ');
            btn.textContent = ins + ' -> ' + GOODS[r.out].emoji + '(' + r.time + 's)';
            btn.disabled = r.lvl > level() || !canCraft(key);
            btn.onpointerdown = () => queueRecipe(key);
            row.appendChild(btn);
            millEl.appendChild(row);
        })
        const qRow = document.createElement('div');
        qRow.append('Queue: ');
        for (let i = 0; i < MILL_SLOTS; i++){
            const slot = document.createElement('button');
            slot.className = 'slot';
            slot.onpointerdown = collectMill;
            qRow.appendChild(slot);
            millRefs.push(slot);
        }
        millEl.appendChild(qRow);
    }

    paintMill();

    keys.forEach(key => {
        const c = GOODS[key];
        const row = document.createElement('div');
        row.textContent = c.emoji + ' ' + c.name + ' x' + state.items[key] + ' ';
        const one = document.createElement('button');
        one.textContent = 'Sell 1 (' + c.price + '🪙)';
        one.onpointerdown = () => sell(key, false);
        const all = document.createElement('button');
        all.textContent = 'Sell all';
        all.onpointerdown = () => sell(key, true);
        row.appendChild(one);
        row.appendChild(all);
        itemsEl.appendChild(row);
    })
    fieldEl.innerHTML = ``;
    plotRefs.length = 0;
    state.plots.forEach((plot, i) =>{
        const el = document.createElement('div');
        const plant = document.createElement('div');
        const timer = document.createElement('small');
        el.className = 'plot';
        timer.className = 'timer';
        plant.className = 'plant';

        
        el.append(plant, timer);
        el.onpointerdown = () => tapPlot(i);
        fieldEl.appendChild(el);
        const ref = { el, plant, timer };
        plotRefs.push(ref);
        paintPlot(ref, plot);
    });
    save();
}

function tick(){
    state.plots.forEach((plot, i) => paintPlot(plotRefs[i], plot));
    Object.keys(ANIMALS).forEach(key => paintAnimal(key, animalRefs[key]));
    paintMill();
}

function tapPlot(i){
    const plot = state.plots[i];
    if (!plot){
        const crop = CROPS[state.selected];
        if (crop.lvl > level()) return;

        if (state.coins < crop.seedCost) return;
        state.coins -= crop.seedCost;
        state.plots[i] = { crop: state.selected, plantedAt: Date.now() };
        sfx.plant();
    } else if (timeLeft(plot) <= 0){
        sfx.harvest();
        // state.plots[i] = null;
        // state.coins += CROPS[plot.crop].price;
        if (addItem(plot.crop)){
            addXp(CROPS[plot.crop].xp);
            state.plots[i] = null;
        }
        else { sfx.error(); }
    }
    render();
}

function stored(){
    return Object.values(state.items).reduce((a,b) => a+b, 0);
}

document.getElementById('reset').onclick = () => {
    if (confirm('Delete all progress?')) resetGame();
}

const muteBtn = document.getElementById('mute');
function updateMuteBtn(){muteBtn.textContent = isMuted()? '🔇':'🔈';}
muteBtn.onclick = () => {
    toggleMute();
    updateMuteBtn();
    sfx.plant();
};
updateMuteBtn();
ensureOrders();
render();
const readyCount = state.plots.filter(p => p && timeLeft(p) <= 0).length;
if (readyCount > 0) showMSG('🌾 ' + readyCount + ' crops are ready!');
setInterval(tick, 1000);