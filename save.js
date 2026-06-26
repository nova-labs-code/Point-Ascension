/**
 * SAVE.JS
 * Game save and load functionality
 */

class SaveManager {
    constructor() {
        this.saveKey = 'pointAscensionSave';
        this.lastSaveTime = 0;
        this.autoSaveInterval = 30000; // 30 seconds
    }

    /**
     * Save the entire game state
     */
    save(gameState) {
        try {
            const saveData = {
                version: '1.0',
                timestamp: Date.now(),
                playtime: gameState.playtime || 0,
                currencies: gameState.currencies.getState(),
                layers: gameState.layers.getState(),
                upgrades: gameState.upgrades.getState(),
                automation: gameState.automation.getState(),
                achievements: gameState.achievements.getState(),
                settings: gameState.settings || {}
            };

            const jsonString = JSON.stringify(saveData);
            localStorage.setItem(this.saveKey, jsonString);
            this.lastSaveTime = Date.now();
            return true;
        } catch (e) {
            console.error('Failed to save game:', e);
            return false;
        }
    }

    /**
     * Load the entire game state
     */
    load() {
        try {
            const jsonString = localStorage.getItem(this.saveKey);
            if (!jsonString) {
                return null;
            }

            const saveData = JSON.parse(jsonString);
            
            // Version check
            if (saveData.version !== '1.0') {
                console.warn('Save file version mismatch');
            }

            return saveData;
        } catch (e) {
            console.error('Failed to load game:', e);
            return null;
        }
    }

    /**
     * Check if save exists
     */
    hasSave() {
        return localStorage.getItem(this.saveKey) !== null;
    }

    /**
     * Delete save
     */
    deleteSave() {
        localStorage.removeItem(this.saveKey);
        return true;
    }

    /**
     * Export save as JSON file
     */
    export() {
        try {
            const saveData = localStorage.getItem(this.saveKey);
            if (!saveData) {
                alert('No save data to export');
                return false;
            }

            const blob = new Blob([saveData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `point-ascension-save-${Date.now()}.json`;
            link.click();
            URL.revokeObjectURL(url);
            return true;
        } catch (e) {
            console.error('Failed to export save:', e);
            return false;
        }
    }

    /**
     * Import save from file
     */
    import(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (event) => {
                try {
                    const jsonString = event.target.result;
                    const saveData = JSON.parse(jsonString);
                    
                    // Validate save data
                    if (!saveData.version || !saveData.currencies) {
                        throw new Error('Invalid save file format');
                    }

                    localStorage.setItem(this.saveKey, jsonString);
                    resolve(saveData);
                } catch (e) {
                    reject(e);
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };

            reader.readAsText(file);
        });
    }

    /**
     * Get save file info
     */
    getSaveInfo() {
        const saveData = this.load();
        if (!saveData) {
            return null;
        }

        return {
            timestamp: saveData.timestamp,
            date: new Date(saveData.timestamp).toLocaleString(),
            playtime: saveData.playtime,
            currentLayer: saveData.layers.currentLayer,
            totalPrestige: saveData.currencies.totalPrestigeCurrencyEarned.m,
            points: saveData.currencies.points.m
        };
    }
}

class GameStateManager {
    /**
     * Initialize game from save or defaults
     */
    static initializeFromSave(saveManager, game) {
        const saveData = saveManager.load();

        if (saveData) {
            // Load existing save
            game.currencies.loadState(saveData.currencies);
            game.layers.loadState(saveData.layers);
            game.upgrades.loadState(saveData.upgrades);
            game.automation.loadState(saveData.automation);
            game.achievements.loadState(saveData.achievements);
            game.playtime = saveData.playtime || 0;
            game.settings = saveData.settings || {};

            // Calculate offline progress
            const currentTime = Date.now();
            const lastPlayTime = saveData.timestamp || currentTime;
            const offlineSeconds = (currentTime - lastPlayTime) / 1000;

            if (offlineSeconds > 5) { // Only if offline for more than 5 seconds
                const offlineGain = game.automation.calculateOfflineProgress(offlineSeconds);
                game.currencies.addPoints(offlineGain);
            }

            return true;
        } else {
            // New game
            return false;
        }
    }

    /**
     * Reset game to defaults
     */
    static resetGame(game) {
        if (confirm('Are you sure you want to reset the game? This cannot be undone.')) {
            game.currencies.reset();
            game.layers.currentLayer = 1;
            game.upgrades = new UpgradeManager();
            game.automation = new AutomationManager();
            game.achievements = new AchievementManager();
            return true;
        }
        return false;
    }
}

/**
 * Auto-save handler
 */
function setupAutoSave(gameState, saveManager) {
    setInterval(() => {
        if (document.visibilityState !== 'hidden') {
            saveManager.save(gameState);
        }
    }, saveManager.autoSaveInterval);

    // Save on window close
    window.addEventListener('beforeunload', () => {
        saveManager.save(gameState);
    });

    // Save on visibility change
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            saveManager.save(gameState);
        }
    });
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SaveManager, GameStateManager, setupAutoSave };
}
