import {CROPS, GOODS, COOP_TIME, COOP_FEED} from './data.js';
import {state, save, resetGame} from './state.js';

export function takeItem(key, n){
    state.items[key] = (state.items[key] || 0) - n;
    if (state.items[key] <= 0) delete state.items[key];
}

function render(){
    const seedsEl = document.getElementById('seeds');
    seedsEl.innerHTML = '';
    Object.entries(CROPS).forEach(([key, c]) => {
        const locked = c.lvl > level();
        const card = document.createElement('div');
        card.className = 'seed' + (state.selected === key ? 'sel' : '') + (locked ? 'lock': '');
        card.innerHTML = `${locked ? '🔒' : c.emoji} ${c.name} <br>
            <small>${locked ? 'Level ' + c.lvl : c.seedCost + '🪙 ;' + c.time + 's'}</small>`;
            card.onpointerdon = () => selectSeed(key);
            seedsEl.appendChild(card);

    })
    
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

    const coopEl = document.getElementById('coop');
    coopEl.innerHTML = '';
    const c = state.coop;
    const btn = document.createElement('button');
    let label;
    if(c.status === 'empty'){
        label = 'Feed (1 ' + GOODS[COOP_FEED].emoji + ')';
    } else if(coopLeft()> 0){
        label = '🐔 Laying...' + Math.ceil(coopLeft()) + 's';
        btn.disabled = true;
    } else{
        label = '🥚 Collect egg';
    }
    btn.textContent = label;
    btn.onpointerdown = tapCoop;
    coopEl.appendChild(btn);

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
    state.plots.forEach((plot, i) =>{
        const el = document.createElement('div');
        const plant = document.createElement('div');
        const timer = document.createElement('small');
        el.className = 'plot';
        timer.className = 'timer';
        plant.className = 'plant';

        if (plot){
            const left = timeLeft(plot);

            if (left <= 0) {
                plant.textContent = CROPS[plot.crop].emoji;
                el.classList.add('ready');
            } else{
                plant.textContent = left > CROPS[plot.crop].time / 2 ? '🌱' : '🌿';
                timer.textContent = Math.ceil(left) + "s";
                el.title = Math.ceil(left) + "s Left";
            }
        }
        el.appendChild(plant);
        if (timer.textContent) el.appendChild(timer);
        el.onclick = () => tapPlot(i);
        fieldEl.appendChild(el);
    });
    save();
}

function tapPlot(i){
    const plot = state.plots[i];
    if (!plot){
        const crop = CROPS[state.selected];
        if (crop.lvl > level()) return;
        if (state.coins < crop.seedCost) return;
        state.coins -= crop.seedCost;
        state.plots[i] = { crop: state.selected, plantedAt: Date.now() };
    } else if (timeLeft(plot) <= 0){
        // state.plots[i] = null;
        // state.coins += CROPS[plot.crop].price;
        if (addItem(plot.crop)){
            addXp(CROPS[plot.crop].xp);
            state.plots[i] = null;
        }
    }
    render();
}

document.getElementById('reset').onclick = () => {
    if (confirm('Delete all progress?')) resetGame();
}