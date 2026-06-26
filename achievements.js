/**
 * ACHIEVEMENTS.JS
 * Achievement system and conditions
 */

class Achievement {
    constructor(id, name, description, icon, condition, reward = null) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.icon = icon; // Emoji or text representation
        this.condition = condition; // Function that returns true when unlocked
        this.reward = reward; // Optional reward function
        this.unlocked = false;
        this.unlockedTime = 0;
        this.secret = false;
    }

    /**
     * Check if unlocked
     */
    check(gameState) {
        if (this.unlocked) return false; // Already unlocked

        if (this.condition(gameState)) {
            this.unlocked = true;
            this.unlockedTime = Date.now();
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
            unlocked: this.unlocked,
            unlockedTime: this.unlockedTime
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        this.unlocked = state.unlocked || false;
        this.unlockedTime = state.unlockedTime || 0;
    }
}

class AchievementManager {
    constructor() {
        this.achievements = this.createAchievements();
        this.notificationQueue = [];
    }

    /**
     * Create all achievements
     */
    createAchievements() {
        const achievements = {};

        // Progression Achievements
        achievements['first_click'] = new Achievement(
            'first_click',
            'First Step',
            'Click for your first point',
            '👆',
            (game) => game.currencies.points.toNumber() >= 1
        );

        achievements['thousand_points'] = new Achievement(
            'thousand_points',
            'Accumulator',
            'Reach 1,000 points',
            '💯',
            (game) => game.currencies.points.toNumber() >= 1000
        );

        achievements['million_points'] = new Achievement(
            'million_points',
            'Millionaire',
            'Reach 1,000,000 points',
            '💰',
            (game) => game.currencies.points.toNumber() >= 1000000
        );

        achievements['billion_points'] = new Achievement(
            'billion_points',
            'Billionaire',
            'Reach 1,000,000,000 points',
            '💵',
            (game) => game.currencies.points.toNumber() >= 1000000000
        );

        // Generator Achievements
        achievements['first_generator'] = new Achievement(
            'first_generator',
            'Automation Begins',
            'Purchase your first generator',
            '🏭',
            (game) => {
                const generators = game.upgrades.getAvailableGenerators();
                return generators.some(gen => gen.count.toNumber() > 0);
            }
        );

        achievements['ten_generators'] = new Achievement(
            'ten_generators',
            'Production Line',
            'Have 10 total generators',
            '🏗️',
            (game) => {
                const generators = game.upgrades.getAvailableGenerators();
                const total = generators.reduce((sum, gen) => sum + gen.count.toNumber(), 0);
                return total >= 10;
            }
        );

        achievements['hundred_generators'] = new Achievement(
            'hundred_generators',
            'Industrial Complex',
            'Have 100 total generators',
            '🏢',
            (game) => {
                const generators = game.upgrades.getAvailableGenerators();
                const total = generators.reduce((sum, gen) => sum + gen.count.toNumber(), 0);
                return total >= 100;
            }
        );

        // Upgrade Achievements
        achievements['first_upgrade'] = new Achievement(
            'first_upgrade',
            'Enhanced',
            'Purchase your first upgrade',
            '⬆️',
            (game) => game.upgrades.getAvailableUpgrades().some(up => up.purchased)
        );

        achievements['ten_upgrades'] = new Achievement(
            'ten_upgrades',
            'Upgraded',
            'Purchase 10 upgrades',
            '🔧',
            (game) => {
                const purchased = game.upgrades.getAvailableUpgrades().filter(up => up.purchased).length;
                return purchased >= 10;
            }
        );

        achievements['all_starter_upgrades'] = new Achievement(
            'all_starter_upgrades',
            'Fully Equipped',
            'Purchase all starter upgrades',
            '🎯',
            (game) => {
                const starterUpgrades = game.upgrades.getAvailableUpgrades().filter(up => up.layer === 1);
                return starterUpgrades.length > 0 && starterUpgrades.every(up => up.purchased);
            }
        );

        // Prestige Achievements
        achievements['first_prestige'] = new Achievement(
            'first_prestige',
            'Reborn',
            'Prestige for the first time',
            '✨',
            (game) => game.currencies.totalPrestigeCurrencyEarned.toNumber() > 0
        );

        achievements['ten_prestige'] = new Achievement(
            'ten_prestige',
            'Ascendant',
            'Earn 10 prestige currency',
            '🌟',
            (game) => game.currencies.totalPrestigeCurrencyEarned.toNumber() >= 10
        );

        achievements['hundred_prestige'] = new Achievement(
            'hundred_prestige',
            'Divine',
            'Earn 100 prestige currency',
            '👑',
            (game) => game.currencies.totalPrestigeCurrencyEarned.toNumber() >= 100
        );

        // Layer Achievements
        achievements['layer_2'] = new Achievement(
            'layer_2',
            'Transcendence',
            'Reach layer 2',
            '🔮',
            (game) => game.layers.currentLayer >= 2
        );

        achievements['layer_5'] = new Achievement(
            'layer_5',
            'Five Fold',
            'Reach layer 5',
            '🔅',
            (game) => game.layers.currentLayer >= 5
        );

        achievements['layer_10'] = new Achievement(
            'layer_10',
            'Complete First Tier',
            'Reach layer 10',
            '🔟',
            (game) => game.layers.currentLayer >= 10
        );

        achievements['layer_25'] = new Achievement(
            'layer_25',
            'Quarter Way',
            'Reach layer 25',
            '¼',
            (game) => game.layers.currentLayer >= 25
        );

        achievements['layer_50'] = new Achievement(
            'layer_50',
            'Halfway There',
            'Reach layer 50',
            '½',
            (game) => game.layers.currentLayer >= 50
        );

        achievements['layer_75'] = new Achievement(
            'layer_75',
            'Three Quarters',
            'Reach layer 75',
            '¾',
            (game) => game.layers.currentLayer >= 75
        );

        achievements['layer_100'] = new Achievement(
            'layer_100',
            'Century',
            'Reach layer 100',
            '💯',
            (game) => game.layers.currentLayer >= 100
        );

        achievements['layer_150'] = new Achievement(
            'layer_150',
            'ASCENSION COMPLETE',
            'Reach layer 150 - the final layer',
            '🏆',
            (game) => game.layers.currentLayer >= 150
        );

        // Automation Achievements
        achievements['unlock_automation'] = new Achievement(
            'unlock_automation',
            'Set and Forget',
            'Unlock automation',
            '⚙️',
            (game) => {
                const autoTask = game.automation.tasks['auto_click'];
                return autoTask && autoTask.unlocked;
            }
        );

        achievements['offline_hour'] = new Achievement(
            'offline_hour',
            'Patient Player',
            'Gain offline progression',
            '😴',
            (game) => {
                const autoTask = game.automation.tasks['offline_power'];
                return autoTask && autoTask.unlocked;
            }
        );

        // Statistics Achievements
        achievements['production_milestone'] = new Achievement(
            'production_milestone',
            'Producer',
            'Produce 1 trillion points total',
            '📊',
            (game) => {
                const total = game.currencies.points.toNumber();
                return total >= 1e12;
            }
        );

        achievements['speed_runner'] = new Achievement(
            'speed_runner',
            'Quick Ascender',
            'Reach layer 5 in under an hour of play',
            '⚡',
            (game) => {
                // This would require tracking actual play time
                return false;
            },
            true // Secret achievement
        );

        // Hidden/Secret Achievements
        achievements['secret_multiplier'] = new Achievement(
            'secret_multiplier',
            'Hidden Power',
            'Unlock a secret multiplier',
            '🔍',
            (game) => game.currencies.globalMultiplier.toNumber() > 1000,
            true // Secret
        );

        return achievements;
    }

    /**
     * Check all achievements
     */
    checkAll(gameState) {
        const newAchievements = [];

        for (let achievement of Object.values(this.achievements)) {
            if (achievement.check(gameState)) {
                newAchievements.push(achievement);
                this.notify(achievement);
            }
        }

        return newAchievements;
    }

    /**
     * Add notification
     */
    notify(achievement) {
        this.notificationQueue.push({
            achievement: achievement,
            timestamp: Date.now()
        });

        // Remove notification after 5 seconds
        setTimeout(() => {
            this.notificationQueue = this.notificationQueue.filter(
                n => n.achievement.id !== achievement.id
            );
        }, 5000);
    }

    /**
     * Get unlocked achievements
     */
    getUnlockedAchievements() {
        return Object.values(this.achievements).filter(ach => ach.unlocked);
    }

    /**
     * Get all non-secret achievements
     */
    getVisibleAchievements() {
        return Object.values(this.achievements).filter(ach => !ach.secret);
    }

    /**
     * Get completion percentage
     */
    getCompletionPercentage() {
        const visible = this.getVisibleAchievements();
        const unlocked = visible.filter(ach => ach.unlocked).length;
        return Math.round((unlocked / visible.length) * 100);
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            achievements: Object.fromEntries(
                Object.entries(this.achievements).map(([id, ach]) => [id, ach.getState()])
            )
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        if (state.achievements) {
            for (let [id, achState] of Object.entries(state.achievements)) {
                if (this.achievements[id]) {
                    this.achievements[id].loadState(achState);
                }
            }
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Achievement, AchievementManager };
}
