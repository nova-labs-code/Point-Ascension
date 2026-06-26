/**
 * UPGRADES.JS
 * Manages all upgrades and generators in the game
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
     * Get current cost (increases with each purchase)
     */
    getCost() {
        // Cost scales exponentially: baseCost * 1.15^count
        const scaling = Math.pow(1.15, this.count.toNumber());
        return this.baseCost.multiply(scaling);
    }

    /**
     * Buy one generator
     */
    buy(currencies) {
        const cost = this.getCost();
        if (currencies.canAfford(cost)) {
            currencies.spendPoints(cost);
            this.count = this.count.add(1);
            return true;
        }
        return false;
    }

    /**
     * Get output per second
     */
    getOutputPerSecond(currencyManager) {
        let output = this.baseOutput.multiply(this.count);
        const multiplier = currencyManager.getGeneratorMultiplier(this.id);
        output = output.multiply(multiplier);
        return output;
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            id: this.id,
            count: { m: this.count.mantissa, e: this.count.exponent, l: this.count.layer },
            totalProduced: { m: this.totalProduced.mantissa, e: this.totalProduced.exponent, l: this.totalProduced.layer },
            unlocked: this.unlocked
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        if (state.count) {
            this.count = new DecimalNumber(state.count.m, state.count.e, state.count.l);
        }
        if (state.totalProduced) {
            this.totalProduced = new DecimalNumber(state.totalProduced.m, state.totalProduced.e, state.totalProduced.l);
        }
        if (state.unlocked !== undefined) {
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
        this.effect = effect; // Function that applies the upgrade
        this.category = category; // 'multiplier', 'generator', 'automation', etc.
        this.purchased = false;
        this.layer = layer;
    }

    /**
     * Purchase this upgrade
     */
    purchase(currencies) {
        if (this.purchased) return false;
        if (currencies.canAfford(this.cost)) {
            currencies.spendPoints(this.cost);
            this.purchased = true;
            this.effect();
            return true;
        }
        return false;
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            id: this.id,
            purchased: this.purchased
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        this.purchased = state.purchased || false;
    }
}

class UpgradeManager {
    constructor() {
        this.generators = this.createGenerators();
        this.upgrades = this.createUpgrades();
    }

    /**
     * Create all generators
     */
    createGenerators() {
        const generators = {};

        // Tier 1 Generators
        generators['clicker'] = new Generator('clicker', 'Clicker', 10, 0.1, 1);
        generators['mill'] = new Generator('mill', 'Mill', 100, 1, 1);
        generators['factory'] = new Generator('factory', 'Factory', 1000, 10, 1);

        // Tier 2 Generators
        generators['reactor'] = new Generator('reactor', 'Reactor', 10000, 100, 1);
        generators['accelerator'] = new Generator('accelerator', 'Accelerator', 100000, 1000, 1);
        
        // Tier 3 Generators  
        generators['matrix'] = new Generator('matrix', 'Matrix', 1000000, 10000, 2);
        generators['singularity'] = new Generator('singularity', 'Singularity', 10000000, 100000, 2);
        
        // Tier 4 Generators
        generators['dimension'] = new Generator('dimension', 'Dimension', 100000000, 1000000, 3);
        generators['universe'] = new Generator('universe', 'Universe', 1000000000, 10000000, 3);

        return generators;
    }

    /**
     * Create all upgrades
     */
    createUpgrades() {
        const upgrades = {};
        let upgradeId = 1;

        // Multiplier Upgrades - Layer 1
        for (let i = 0; i < 10; i++) {
            const id = `mult_${upgradeId}`;
            upgrades[id] = new Upgrade(
                id,
                `Point Multiplier +${i+1}`,
                `Increases point gain by ${(i+1)*10}%`,
                new DecimalNumber(100 * Math.pow(2, i), 0, 0),
                () => {
                    game.currencies.multiplyGlobally(1 + (i+1)*0.1);
                },
                'multiplier',
                1
            );
            upgradeId++;
        }

        // Generator Efficiency Upgrades
        for (let i = 0; i < 8; i++) {
            const generatorIds = ['clicker', 'mill', 'factory', 'reactor', 'accelerator', 'matrix', 'singularity', 'dimension'];
            const id = `gen_eff_${upgradeId}`;
            upgrades[id] = new Upgrade(
                id,
                `${this.generators[generatorIds[i]].name} Efficiency`,
                `Doubles ${generatorIds[i]} output`,
                new DecimalNumber(Math.pow(10, i+1), 0, 0),
                (() => {
                    const genId = generatorIds[i];
                    return () => {
                        game.currencies.multiplyGenerator(genId, 2);
                    };
                })(),
                'multiplier',
                1
            );
            upgradeId++;
        }

        // Tier unlock upgrades
        for (let i = 2; i <= 5; i++) {
            const id = `unlock_tier_${i}`;
            upgrades[id] = new Upgrade(
                id,
                `Unlock Tier ${i}`,
                `Unlock new generators`,
                new DecimalNumber(Math.pow(10, 3*i-1), 0, 0),
                () => {
                    // Will unlock new generators when purchased
                },
                'unlock',
                1
            );
        }

        // Layer 2 specific upgrades
        for (let i = 0; i < 5; i++) {
            const id = `layer2_up_${i}`;
            upgrades[id] = new Upgrade(
                id,
                `Ascension Boost ${i+1}`,
                `Increase prestige currency gain by 20%`,
                new DecimalNumber(1e6 * Math.pow(10, i), 0, 0),
                () => {
                    game.currencies.multiplyGlobally(1.2);
                },
                'multiplier',
                2
            );
        }

        // Automation unlocks
        for (let i = 1; i <= 5; i++) {
            const id = `auto_${i}`;
            upgrades[id] = new Upgrade(
                id,
                `Automation Level ${i}`,
                `Auto-click ${i*20}% per second`,
                new DecimalNumber(Math.pow(10, i+2), 0, 0),
                () => {
                    // Automation handled in automation.js
                },
                'automation',
                1
            );
        }

        // Prestige multiplier upgrades
        for (let i = 1; i <= 10; i++) {
            const id = `prestige_mult_${i}`;
            upgrades[id] = new Upgrade(
                id,
                `Prestige Power ${i}`,
                `Permanently increase point multiplier by ${i*5}%`,
                new DecimalNumber(1e10 * Math.pow(2, i-1), 0, 0),
                () => {
                    game.currencies.multiplyPointsMultiplier(1 + (i*0.05));
                },
                'multiplier',
                Math.ceil(i / 2)
            );
        }

        return upgrades;
    }

    /**
     * Get generators for current layer
     */
    getAvailableGenerators() {
        return Object.values(this.generators).filter(gen => gen.layer <= game.layers.currentLayer);
    }

    /**
     * Get upgrades for current layer
     */
    getAvailableUpgrades(filter = 'all') {
        let filtered = Object.values(this.upgrades).filter(up => up.layer <= game.layers.currentLayer);

        if (filter === 'purchased') {
            filtered = filtered.filter(up => up.purchased);
        } else if (filter === 'unpurchased') {
            filtered = filtered.filter(up => !up.purchased);
        } else if (filter !== 'all') {
            filtered = filtered.filter(up => up.category === filter);
        }

        return filtered;
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            generators: Object.fromEntries(
                Object.entries(this.generators).map(([id, gen]) => [id, gen.getState()])
            ),
            upgrades: Object.fromEntries(
                Object.entries(this.upgrades).map(([id, up]) => [id, up.getState()])
            )
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        if (state.generators) {
            for (let [id, genState] of Object.entries(state.generators)) {
                if (this.generators[id]) {
                    this.generators[id].loadState(genState);
                }
            }
        }

        if (state.upgrades) {
            for (let [id, upState] of Object.entries(state.upgrades)) {
                if (this.upgrades[id]) {
                    this.upgrades[id].loadState(upState);
                }
            }
        }
    }
}

// Helper to extend multiplier
CurrencyManager.prototype.multiplyPointsMultiplier = function(multiplier) {
    if (!(multiplier instanceof DecimalNumber)) {
        multiplier = DecimalNumber.from(multiplier);
    }
    this.pointsMultiplier = this.pointsMultiplier.multiply(multiplier);
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Generator, Upgrade, UpgradeManager };
}
