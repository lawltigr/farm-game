export const CROPS = {
    wheat: { name: 'Wheat', emoji: '🌾', time: 10, price: 2, seedCost: 1, lvl: 1, xp: 1 },
    corn: { name: "Corn", emoji: '🌽', time: 20, price: 5, seedCost: 2, lvl: 2, xp: 3 },
    carrot: { name: 'Carrot', emoji: '🥕', time: 30, price: 8, seedCost: 3, lvl: 3, xp: 5 },
};

export const GOODS = {
    ...CROPS,
    egg: { name: 'Egg', emoji: '🥚', price: 6 },
    milk: { name: 'Milk', emoji: '🥛', price: 8 },
    bacon: { name: 'Bacon', emoji: '🥓', price: 6},
    flour: { name: 'Flour', emoji: '🥣', price: 7 },
    bread: { name: 'Bread', emoji: '🍞', price: 30 },
};

export const ANIMALS = {
    chicken: { name: 'Chicken', emoji: '🐔', feed: 'wheat', product: 'egg', time: 20, lvl: 1, xp: 2 },
    cow: { name: 'Cow', emoji: '🐄', feed: 'corn', product: 'milk', time: 40, lvl: 3, xp: 4 },
    pig: { name: 'Pig', emoji: '🐖', feed: 'carrot', product: 'bacon', time: 30, lvl: 2, xp: 3 },
};

export const MILL_LVL = 2;
export const MILL_SLOTS = 3;

export const RECIPES = {
    flour: { 
        in: { wheat: 2 },
        out: 'flour', time: 15, xp: 2, lvl: 2
    },
    bread: {
        in: { flour: 2, egg: 1 },
        out: 'bread', time: 30, xp: 5, lvl: 3
    },
};

export const COOP_TIME = 20;
export const COOP_FEED = 'wheat';