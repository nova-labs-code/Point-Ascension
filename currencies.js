/**
 * CURRENCIES.JS
 * Manages all game currencies and their conversions
 */

class CurrencyManager {
    constructor() {
        // Initialize all currencies with DecimalNumber
        this.points = new DecimalNumber(0);
        this.prestigeCurrency = new DecimalNumber(0);
        this.totalPrestigeCurrencyEarned = new DecimalNumber(0);
        
        // Layer-specific currencies (unlocked as you progress)
        this.layerCurrencies = {};
        
        // Multipliers
        this.pointsMultiplier = new DecimalNumber(1);
        this.generatorMultipliers = {}; // Per-generator multipliers
        this.globalMultiplier = new DecimalNumber(1);
        
        // Generation rates
        this.pointsPerSecond = new DecimalNumber(0);
        this.generatorOutputPerSecond = {};
    }

    /**
     * Add points (primary currency)
     */
    addPoints(amount) {
        if (!(amount instanceof DecimalNumber)) {
            amount = DecimalNumber.from(amount);
        }
        
        // Apply multipliers
        let finalAmount = amount.multiply(this.pointsMultiplier).multiply(this.globalMultiplier);
        this.points = this.points.add(finalAmount);
        return finalAmount;
    }

    /**
     * Spend points
     */
    spendPoints(amount) {
        if (!(amount instanceof DecimalNumber)) {
            amount = DecimalNumber.from(amount);
        }

        if (this.points.lessThan(amount)) {
            return false;
        }

        this.points = this.points.subtract(amount);
        return true;
    }

    /**
     * Check if can afford
     */
    canAfford(amount) {
        if (!(amount instanceof DecimalNumber)) {
            amount = DecimalNumber.from(amount);
        }
        return this.points.greaterThanOrEqual(amount);
    }

    /**
     * Get prestige currency gain from resetting
     */
    calculatePrestigeCurrencyGain() {
        // Base formula: sqrt(points / 1e10) for layer 1
        // This means reaching 1e20 points gives you 1e5 prestige currency
        // Each layer multiplies this by 10
        
        let gain = new DecimalNumber(0);
        
        if (this.points.toNumber() >= 1e10) {
            gain = new DecimalNumber(
                Math.sqrt(this.points.toNumber() / 1e10),
                0,
                0
            );
        }

        // Layer modifier (each layer increases prestige gain)
        let layerBonus = game.currentLayer / 10;
        if (layerBonus > 1) {
            gain = gain.multiply(layerBonus);
        }

        return gain.floor();
    }

    /**
     * Set prestige currency (used when resetting)
     */
    setPrestigeCurrency(amount) {
        if (!(amount instanceof DecimalNumber)) {
            amount = DecimalNumber.from(amount);
        }
        
        this.totalPrestigeCurrencyEarned = this.totalPrestigeCurrencyEarned.add(amount);
        this.prestigeCurrency = this.prestigeCurrency.add(amount);
    }

    /**
     * Spend prestige currency
     */
    spendPrestigeCurrency(amount) {
        if (!(amount instanceof DecimalNumber)) {
            amount = DecimalNumber.from(amount);
        }

        if (this.prestigeCurrency.lessThan(amount)) {
            return false;
        }

        this.prestigeCurrency = this.prestigeCurrency.subtract(amount);
        return true;
    }

    /**
     * Get layer-specific currency
     */
    getLayerCurrency(layerId) {
        if (!this.layerCurrencies[layerId]) {
            this.layerCurrencies[layerId] = new DecimalNumber(0);
        }
        return this.layerCurrencies[layerId];
    }

    /**
     * Add to layer-specific currency
     */
    addLayerCurrency(layerId, amount) {
        if (!(amount instanceof DecimalNumber)) {
            amount = DecimalNumber.from(amount);
        }

        if (!this.layerCurrencies[layerId]) {
            this.layerCurrencies[layerId] = new DecimalNumber(0);
        }

        this.layerCurrencies[layerId] = this.layerCurrencies[layerId].add(amount);
    }

    /**
     * Get generator multiplier
     */
    getGeneratorMultiplier(generatorId) {
        if (!this.generatorMultipliers[generatorId]) {
            this.generatorMultipliers[generatorId] = new DecimalNumber(1);
        }
        return this.generatorMultipliers[generatorId];
    }

    /**
     * Set generator multiplier
     */
    setGeneratorMultiplier(generatorId, multiplier) {
        if (!(multiplier instanceof DecimalNumber)) {
            multiplier = DecimalNumber.from(multiplier);
        }
        this.generatorMultipliers[generatorId] = multiplier;
    }

    /**
     * Multiply generator
     */
    multiplyGenerator(generatorId, multiplier) {
        if (!(multiplier instanceof DecimalNumber)) {
            multiplier = DecimalNumber.from(multiplier);
        }

        let current = this.getGeneratorMultiplier(generatorId);
        this.setGeneratorMultiplier(generatorId, current.multiply(multiplier));
    }

    /**
     * Set global multiplier
     */
    setGlobalMultiplier(multiplier) {
        if (!(multiplier instanceof DecimalNumber)) {
            multiplier = DecimalNumber.from(multiplier);
        }
        this.globalMultiplier = multiplier;
    }

    /**
     * Multiply globally
     */
    multiplyGlobally(multiplier) {
        if (!(multiplier instanceof DecimalNumber)) {
            multiplier = DecimalNumber.from(multiplier);
        }
        this.globalMultiplier = this.globalMultiplier.multiply(multiplier);
    }

    /**
     * Calculate total points per second from all generators
     */
    calculatePointsPerSecond(generators) {
        let total = new DecimalNumber(0);

        for (let gen of generators) {
            if (gen.count && gen.count.toNumber() > 0) {
                // Calculate output per second
                let baseOutput = gen.baseOutput || new DecimalNumber(1);
                let count = DecimalNumber.from(gen.count.toNumber());
                let multiplier = this.getGeneratorMultiplier(gen.id) || new DecimalNumber(1);
                
                let output = baseOutput.multiply(count).multiply(multiplier);
                total = total.add(output);
            }
        }

        this.pointsPerSecond = total;
        return total;
    }

    /**
     * Get formatted multiplier display
     */
    getMultiplierDisplay() {
        const multi = this.pointsMultiplier.toNumber() * this.globalMultiplier.toNumber();
        return `${multi.toFixed(2)}x`;
    }

    /**
     * Reset for prestige
     */
    reset(keepPrestige = false) {
        this.points = new DecimalNumber(0);
        this.pointsMultiplier = new DecimalNumber(1);
        this.globalMultiplier = new DecimalNumber(1);
        this.pointsPerSecond = new DecimalNumber(0);
        this.generatorMultipliers = {};
        
        if (!keepPrestige) {
            this.prestigeCurrency = new DecimalNumber(0);
            this.totalPrestigeCurrencyEarned = new DecimalNumber(0);
            this.layerCurrencies = {};
        }
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            points: { m: this.points.mantissa, e: this.points.exponent, l: this.points.layer },
            prestigeCurrency: { m: this.prestigeCurrency.mantissa, e: this.prestigeCurrency.exponent, l: this.prestigeCurrency.layer },
            totalPrestigeCurrencyEarned: { m: this.totalPrestigeCurrencyEarned.mantissa, e: this.totalPrestigeCurrencyEarned.exponent, l: this.totalPrestigeCurrencyEarned.layer },
            pointsMultiplier: { m: this.pointsMultiplier.mantissa, e: this.pointsMultiplier.exponent, l: this.pointsMultiplier.layer },
            globalMultiplier: { m: this.globalMultiplier.mantissa, e: this.globalMultiplier.exponent, l: this.globalMultiplier.layer },
            layerCurrencies: this.serializeLayerCurrencies(),
            generatorMultipliers: this.serializeGeneratorMultipliers()
        };
    }

    /**
     * Serialize layer currencies for saving
     */
    serializeLayerCurrencies() {
        const result = {};
        for (let [id, value] of Object.entries(this.layerCurrencies)) {
            result[id] = { m: value.mantissa, e: value.exponent, l: value.layer };
        }
        return result;
    }

    /**
     * Serialize generator multipliers for saving
     */
    serializeGeneratorMultipliers() {
        const result = {};
        for (let [id, value] of Object.entries(this.generatorMultipliers)) {
            result[id] = { m: value.mantissa, e: value.exponent, l: value.layer };
        }
        return result;
    }

    /**
     * Load state from save
     */
    loadState(state) {
        if (state.points) {
            this.points = new DecimalNumber(state.points.m, state.points.e, state.points.l);
        }
        if (state.prestigeCurrency) {
            this.prestigeCurrency = new DecimalNumber(state.prestigeCurrency.m, state.prestigeCurrency.e, state.prestigeCurrency.l);
        }
        if (state.totalPrestigeCurrencyEarned) {
            this.totalPrestigeCurrencyEarned = new DecimalNumber(state.totalPrestigeCurrencyEarned.m, state.totalPrestigeCurrencyEarned.e, state.totalPrestigeCurrencyEarned.l);
        }
        if (state.pointsMultiplier) {
            this.pointsMultiplier = new DecimalNumber(state.pointsMultiplier.m, state.pointsMultiplier.e, state.pointsMultiplier.l);
        }
        if (state.globalMultiplier) {
            this.globalMultiplier = new DecimalNumber(state.globalMultiplier.m, state.globalMultiplier.e, state.globalMultiplier.l);
        }

        if (state.layerCurrencies) {
            this.layerCurrencies = {};
            for (let [id, value] of Object.entries(state.layerCurrencies)) {
                this.layerCurrencies[id] = new DecimalNumber(value.m, value.e, value.l);
            }
        }

        if (state.generatorMultipliers) {
            this.generatorMultipliers = {};
            for (let [id, value] of Object.entries(state.generatorMultipliers)) {
                this.generatorMultipliers[id] = new DecimalNumber(value.m, value.e, value.l);
            }
        }
    }
}

// Helper function to serialize DecimalNumber
function serializeDecimal(num) {
    return { m: num.mantissa, e: num.exponent, l: num.layer };
}

// Helper function to deserialize DecimalNumber
function deserializeDecimal(obj) {
    if (!obj) return new DecimalNumber(0);
    return new DecimalNumber(obj.m || 0, obj.e || 0, obj.l || 0);
}
