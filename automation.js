/**
 * AUTOMATION.JS
 * Handles automation mechanics for passive gameplay
 */

class AutomationTask {
    constructor(id, name, description, baseRate = 0, layer = 1) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.baseRate = baseRate; // Actions per second
        this.level = 0;
        this.maxLevel = 10;
        this.layer = layer;
        this.unlocked = false;
        this.progress = 0;
        this.enabled = true;
    }

    /**
     * Get current rate based on level
     */
    getRate() {
        return this.baseRate * (1 + (this.level * 0.5));
    }

    /**
     * Upgrade this automation
     */
    upgrade(currencies) {
        if (this.level >= this.maxLevel) return false;

        const cost = this.getUpgradeCost();
        if (currencies.canAfford(cost)) {
            currencies.spendPoints(cost);
            this.level++;
            return true;
        }
        return false;
    }

    /**
     * Get cost for next upgrade
     */
    getUpgradeCost() {
        return new DecimalNumber(Math.pow(10, 5 + this.level), 0, 0);
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            id: this.id,
            level: this.level,
            enabled: this.enabled,
            unlocked: this.unlocked
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        this.level = state.level || 0;
        this.enabled = state.enabled !== false;
        this.unlocked = state.unlocked || false;
    }
}

class AutomationManager {
    constructor() {
        this.tasks = this.createTasks();
        this.offlineTime = 0;
        this.offlineProgress = new DecimalNumber(0);
    }

    /**
     * Create all automation tasks
     */
    createTasks() {
        const tasks = {};

        // Clicker automation
        tasks['auto_click'] = new AutomationTask(
            'auto_click',
            'Auto Clicker',
            'Automatically click for points',
            0.05,
            1
        );

        // Generator acceleration
        tasks['accelerate_mills'] = new AutomationTask(
            'accelerate_mills',
            'Accelerate Generators',
            'Boost all generators\' output',
            0.01,
            1
        );

        // Prestige automation
        tasks['auto_prestige'] = new AutomationTask(
            'auto_prestige',
            'Auto Prestige',
            'Automatically prestige when ready',
            0,
            5
        );

        // Offline progression
        tasks['offline_power'] = new AutomationTask(
            'offline_power',
            'Offline Progression',
            'Gain points while offline',
            0.1,
            2
        );

        // Upgrade automation
        tasks['auto_upgrade'] = new AutomationTask(
            'auto_upgrade',
            'Auto Upgrade',
            'Automatically purchase upgrades',
            0,
            3
        );

        // Layer progression
        tasks['auto_ascend'] = new AutomationTask(
            'auto_ascend',
            'Auto Ascend',
            'Automatically advance to next layer',
            0,
            10
        );

        // Point investment
        tasks['smart_invest'] = new AutomationTask(
            'smart_invest',
            'Smart Investment',
            'Intelligently allocate points',
            0,
            7
        );

        return tasks;
    }

    /**
     * Get available automation tasks
     */
    getAvailableTasks() {
        return Object.values(this.tasks).filter(task => task.layer <= game.layers.currentLayer);
    }

    /**
     * Execute automation
     */
    executeAutomation(deltaTime, gameState) {
        for (let task of this.getAvailableTasks()) {
            if (task.enabled && task.unlocked) {
                this.executeTask(task, deltaTime, gameState);
            }
        }
    }

    /**
     * Execute a single automation task
     */
    executeTask(task, deltaTime, gameState) {
        const rate = task.getRate();
        task.progress += (rate * deltaTime);

        switch (task.id) {
            case 'auto_click':
                // Execute clicks
                while (task.progress >= 1) {
                    game.currencies.addPoints(1);
                    task.progress -= 1;
                }
                break;

            case 'accelerate_mills':
                // Increase generator output slightly
                if (task.progress >= 10) {
                    const multiplier = 1 + (task.level * 0.001);
                    game.currencies.multiplyGlobally(multiplier);
                    task.progress -= 10;
                }
                break;

            case 'auto_prestige':
                // Check if should prestige
                if (task.progress >= 5 && this.shouldPrestige()) {
                    game.prestige();
                    task.progress = 0;
                }
                break;

            case 'offline_power':
                // Add bonus points offline
                if (task.progress >= 1) {
                    const bonusPoints = game.currencies.pointsPerSecond.multiply(0.1);
                    game.currencies.addPoints(bonusPoints);
                    task.progress -= 1;
                }
                break;

            case 'auto_upgrade':
                // Automatically buy affordable upgrades
                if (task.progress >= 2) {
                    this.purchaseAffordableUpgrades();
                    task.progress -= 2;
                }
                break;

            case 'auto_ascend':
                // Automatically ascend to next layer
                if (task.progress >= 30 && this.shouldAscend()) {
                    game.ascendLayer();
                    task.progress = 0;
                }
                break;

            case 'smart_invest':
                // Intelligently invest points
                if (task.progress >= 5) {
                    this.smartInvest();
                    task.progress -= 5;
                }
                break;
        }
    }

    /**
     * Check if should prestige
     */
    shouldPrestige() {
        const gain = game.currencies.calculatePrestigeCurrencyGain();
        // Prestige if gain is at least 10
        return gain.toNumber() >= 10;
    }

    /**
     * Check if should ascend to next layer
     */
    shouldAscend() {
        if (game.layers.currentLayer >= 150) return false;

        const requirement = game.layers.getAscensionRequirement(game.layers.currentLayer + 1);
        return game.currencies.points.greaterThanOrEqual(requirement);
    }

    /**
     * Purchase affordable upgrades automatically
     */
    purchaseAffordableUpgrades() {
        const upgrades = game.upgrades.getAvailableUpgrades('unpurchased');
        
        for (let upgrade of upgrades) {
            // Prioritize lower cost upgrades
            if (game.currencies.canAfford(upgrade.cost)) {
                upgrade.purchase(game.currencies);
            }
        }
    }

    /**
     * Intelligently allocate points
     */
    smartInvest() {
        // Calculate cost-benefit of different investments
        const generators = game.upgrades.getAvailableGenerators();
        let bestGenerator = null;
        let bestRatio = 0;

        for (let gen of generators) {
            const cost = gen.getCost().toNumber();
            const output = gen.getOutputPerSecond(game.currencies).toNumber();
            const ratio = output / (cost || 1);

            if (ratio > bestRatio && game.currencies.canAfford(gen.getCost())) {
                bestRatio = ratio;
                bestGenerator = gen;
            }
        }

        if (bestGenerator) {
            bestGenerator.buy(game.currencies);
        }
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            tasks: Object.fromEntries(
                Object.entries(this.tasks).map(([id, task]) => [id, task.getState()])
            ),
            offlineTime: this.offlineTime
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        if (state.tasks) {
            for (let [id, taskState] of Object.entries(state.tasks)) {
                if (this.tasks[id]) {
                    this.tasks[id].loadState(taskState);
                }
            }
        }

        this.offlineTime = state.offlineTime || 0;
    }

    /**
     * Calculate offline progression
     */
    calculateOfflineProgress(secondsOffline) {
        const autoTask = this.tasks['offline_power'];
        if (autoTask && autoTask.unlocked && autoTask.enabled) {
            // Gain points based on offline time
            const rate = game.currencies.pointsPerSecond.multiply(0.5);
            const gain = rate.multiply(secondsOffline);
            return gain;
        }
        return new DecimalNumber(0);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AutomationTask, AutomationManager };
}
