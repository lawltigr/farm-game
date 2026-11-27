export const CROPS = {
    wheat: { name: 'Wheat', emoji: '🌾', time: 10, price: 2, seedCost: 1, lvl: 1, xp: 1 },
    corn: { name: "Corn", emoji: '🌽', time: 20, price: 5, seedCost: 2, lvl: 2, xp: 3 },
    carrot: { name: 'Carrot', emoji: '🥕', time: 30, price: 8, seedCost: 3, lvl: 3, xp: 5 },
};

export const GOODS = {
    ...CROPS,
    egg: { name: 'Egg', emoji: '🥚', price: 6 }
};

export const COOP_TIME = 20;
export const COOP_FEED = 'wheat';