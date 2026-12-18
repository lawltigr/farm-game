const SAVE_KEY = 'farm_save_v1';

function defaultState() {
    return{
        coins: 20,
        xp: 0,
        selected: 'wheat',
        items: {},
        capacity: 10,
        orders: [],
        animals: {
            chicken: { status: 'empty', at: 0 },
            cow: { status: 'empty', at: 0 },
            pig: { status: 'empty', at: 0 },
        },
        plots: [null, null, null, null, null, null, null, null, null, null, null, null],
        mill: { queue: [] },
    };
};

function load(){
    try{
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw){
            const saved = JSON.parse(raw);
            const base = defaultState();
            return{
                ...base,
                ...saved,
                animals: { ...base.animals, ...saved.animals },
            };
        }
    }
    catch (e){
        console.warn('Save is broken, starting fresh', e);
    }
    return defaultState();
}

export const state = load();
let resetting = false;

export function save(){
    if(resetting){
        return;}
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e){
        console.warn('Cannot save', e);
    }
    
}


export function resetGame(){
    resetting = true;
    localStorage.removeItem(SAVE_KEY);
    location.reload();
}