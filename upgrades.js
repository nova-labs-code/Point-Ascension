/**
 * UPGRADES.JS
 * Fixed version - stable incremental system
 */

class Generator {
    constructor(id, name, baseCost, baseOutput, layer = 1) {
        this.id = id;
        this.name = name;

        this.baseCost = DecimalNumber.from(baseCost);
        this.baseOutput = DecimalNumber.from(baseOutput);

        this.count = new DecimalNumber(0);
        this.totalProduced = new DecimalNumber(0);

        this.layer = layer;
        this.unlocked = layer === 1;
    }

    /**
     * Safe exponential scaling cost
     */
    getCost() {
        const n = this.count.toNumber();

        // HARD SAFETY LIMIT (prevents Infinity / NaN collapse)
        const safeCount = Math.min(n, 1e6);

        const scaling = DecimalNumber.from(1.15).power(safeCount);

        return this.baseCost.multiply(scaling);
    }

    buy(currencies) {
        const cost = this.getCost();

        if (currencies.canAfford(cost)) {
            currencies.spendPoints(cost);
            this.count = this.count.add(1);
            return true;
        }
        return false;
    }

    getOutputPerSecond(currencyManager) {
        let output = this.baseOutput.multiply(this.count);
        const multiplier = currencyManager.getGeneratorMultiplier(this.id);
        return output.multiply(multiplier);
    }

    getState() {
        return {
            id: this.id,
            count: {
                m: this.count.mantissa,
                e: this.count.exponent,
                l: this.count.layer
            },
            totalProduced: {
                m: this.totalProduced.mantissa,
                e: this.totalProduced.exponent,
                l: this.totalProduced.layer
            },
            unlocked: this.unlocked
        };
    }

    loadState(state) {
        if (!state) return;

        if (state.count) {
            this.count = new DecimalNumber(state.count.m, state.count.e, state.count.l);
        }

        if (state.totalProduced) {
            this.totalProduced = new DecimalNumber(state.totalProduced.m, state.totalProduced.e, state.totalProduced.l);
        }

        if (typeof state.unlocked === "boolean") {
            this.unlocked = state.unlocked;
        }
    }
}

class Upgrade {
    constructor(id, name, description, cost, effect, category = 'multiplier', layer = 1) {
        this.id = id;
        this.name = name;
        this.description = description;

        this.cost = DecimalNumber.from(cost);
        this.effect = effect;

        this.category = category;
        this.layer = layer;

        this.purchased = false;
    }

    purchase(currencies) {
        if (this.purchased) return false;

        if (currencies.canAfford(this.cost)) {
            currencies.spendPoints(this.cost);

            this.purchased = true;

            if (typeof this.effect === "function") {
                this.effect();
            }

            return true;
        }

        return false;
    }

    getState() {
        return {
            id: this.id,
            purchased: this.purchased
        };
    }

    loadState(state) {
        this.purchased = !!state?.purchased;
    }
}

class UpgradeManager {
    constructor() {
        this.generators = this.createGenerators();
        this.upgrades = this.createUpgrades();
    }

    createGenerators() {
        const g = {};

        g.clicker = new Generator('clicker', 'Clicker', 10, 0.1, 1);
        g.mill = new Generator('mill', 'Mill', 100, 1, 1);
        g.factory = new Generator('factory', 'Factory', 1000, 10, 1);

        g.reactor = new Generator('reactor', 'Reactor', 10000, 100, 1);
        g.accelerator = new Generator('accelerator', 'Accelerator', 100000, 1000, 1);

        g.matrix = new Generator('matrix', 'Matrix', 1e6, 10000, 2);
        g.singularity = new Generator('singularity', 'Singularity', 1e7, 100000, 2);

        g.dimension = new Generator('dimension', 'Dimension', 1e8, 1e6, 3);
        g.universe = new Generator('universe', 'Universe', 1e9, 1e7, 3);

        return g;
    }

    createUpgrades() {
        const u = {};
        let id = 1;

        // multipliers
        for (let i = 0; i < 12; i++) {
            const key = `mult_${id}`;

            u[key] = new Upgrade(
                key,
                `Multiplier ${i + 1}`,
                `+${(i + 1) * 10}% gain`,
                100 * Math.pow(2, i),
                () => {
                    game.currencies.multiplyGlobally(1 + (i + 1) * 0.1);
                },
                'multiplier',
                1
            );

            id++;
        }

        // generator boosts
        const genKeys = Object.keys(this.generators);

        for (let i = 0; i < genKeys.length; i++) {
            const genId = genKeys[i];

            const key = `gen_${id}`;

            u[key] = new Upgrade(
                key,
                `${this.generators[genId].name} Boost`,
                `Double ${genId} output`,
                Math.pow(10, i + 1),
                () => {
                    game.currencies.multiplyGenerator(genId, 2);
                },
                'multiplier',
                1
            );

            id++;
        }

        return u;
    }

    getAvailableGenerators() {
        const layer = game.layers?.currentLayer ?? 1;

        return Object.values(this.generators).filter(g => g.layer <= layer);
    }

    getAvailableUpgrades(filter = 'all') {
        const layer = game.layers?.currentLayer ?? 1;

        let list = Object.values(this.upgrades).filter(u => u.layer <= layer);

        if (filter === 'purchased') {
            list = list.filter(u => u.purchased);
        } else if (filter === 'unpurchased') {
            list = list.filter(u => !u.purchased);
        } else if (filter !== 'all') {
            list = list.filter(u => u.category === filter);
        }

        return list;
    }

    getState() {
        return {
            generators: Object.fromEntries(
                Object.entries(this.generators).map(([k, v]) => [k, v.getState()])
            ),
            upgrades: Object.fromEntries(
                Object.entries(this.upgrades).map(([k, v]) => [k, v.getState()])
            )
        };
    }

    loadState(state) {
        if (!state) return;

        if (state.generators) {
            for (const [id, data] of Object.entries(state.generators)) {
                if (this.generators[id]) {
                    this.generators[id].loadState(data);
                }
            }
        }

        if (state.upgrades) {
            for (const [id, data] of Object.entries(state.upgrades)) {
                if (this.upgrades[id]) {
                    this.upgrades[id].loadState(data);
                }
            }
        }
    }
}

/**
 * Safe currency extension
 */
CurrencyManager.prototype.multiplyPointsMultiplier = function (mult) {
    mult = DecimalNumber.from(mult);
    this.pointsMultiplier = this.pointsMultiplier.multiply(mult);
};

// export
if (typeof module !== "undefined" && module.exports) {
    module.exports = { Generator, Upgrade, UpgradeManager };
}