/**
 * MAIN.JS
 * Game loop, UI updates, and event handling
 */

let game = {
    // Game state
    currencies: null,
    layers: null,
    upgrades: null,
    automation: null,
    achievements: null,
    saves: null,

    // Settings
    settings: {
        useScientificNotation: true,
        enableAnimations: true,
        enableSounds: false,
        enableOfflineProgression: true,
        enableNotifications: true,
        autoSave: true
    },

    // Statistics
    playtime: 0,
    totalClicks: 0,
    totalPointsEarned: new DecimalNumber(0),
    lastFrameTime: 0,
    deltaTime: 0,

    // UI
    currentTab: 'main',
    selectedFilter: 'all'
};

/**
 * Initialize the game
 */
function initializeGame() {
    try {
        // Create managers in order
        game.currencies = new CurrencyManager();
        game.layers = new LayerManager();
        game.upgrades = new UpgradeManager();
        game.automation = new AutomationManager();
        game.achievements = new AchievementManager();
        game.saves = new SaveManager();

        // Load save or start new game
        const hasSave = GameStateManager.initializeFromSave(game.saves, game);
// Initial build
updateUI(true);
        // Unlock initial automation
        if (game.automation.tasks['auto_click']) {
            game.automation.tasks['auto_click'].unlocked = true;
        }
        if (game.automation.tasks['offline_power']) {
            game.automation.tasks['offline_power'].unlocked = true;
        }

        // Load settings from localStorage if they exist
        const savedSettings = localStorage.getItem('pointAscensionSettings');
        if (savedSettings) {
            try {
                game.settings = { ...game.settings, ...JSON.parse(savedSettings) };
            } catch (e) {
                console.warn('Failed to load settings:', e);
            }
        }

        // Apply settings to UI
        applySettings();

        // Setup event listeners
        setupEventListeners();

        // Setup auto-save
        setupAutoSave(game, game.saves);

        // Initial UI update BEFORE starting loop
        updateUI();

        // Start game loop
        game.lastFrameTime = performance.now();
        requestAnimationFrame(gameLoop);

        console.log('✅ Game initialized successfully', { hasSave });
    } catch (e) {
        console.error('❌ Failed to initialize game:', e);
        alert('Error initializing game: ' + e.message);
    }
}

/**
 * Main game loop
 */

function updateGeneratorButtons() {
    const generators = game.upgrades.getAvailableGenerators();

    document.querySelectorAll('.generator-card').forEach((card, index) => {
        const generator = generators[index];
        if (!generator) return;

        const button = card.querySelector('.generator-button');
        if (!button) return;

        const cost = generator.getCost();
        const canAfford = game.currencies.canAfford(cost);

        // Actual clickability
        button.disabled = !canAfford;

        // Visual state
        button.classList.toggle('disabled', !canAfford);

        // Update displayed cost
        const costLabel = card.querySelector('.generator-cost');
        if (costLabel) {
            costLabel.textContent = formatNumber(cost);
        }
    });
}

function updateUpgradeButtons() {
    const upgrades = game.upgrades.getAvailableUpgrades();

    document.querySelectorAll('.upgrade-card').forEach((card, index) => {
        const upgrade = upgrades[index];
        if (!upgrade || upgrade.purchased) return;

        const button = card.querySelector('.upgrade-button');
        if (!button) return;

        const canAfford = game.currencies.canAfford(upgrade.cost);

        // Actual clickability
        button.disabled = !canAfford;

        // Visual state
        button.classList.toggle('disabled', !canAfford);
    });
}

function updateAutomationButtons() {
    const tasks = game.automation.getAvailableTasks();

    document.querySelectorAll('.automation-card').forEach((card, index) => {
        const task = tasks[index];
        if (!task) return;

        const button = card.querySelector('.automation-button');
        if (!button) return;

        const canAfford =
            task.level < task.maxLevel &&
            game.currencies.canAfford(task.getUpgradeCost());

        // Actual clickability
        button.disabled = !canAfford;

        // Visual state
        button.classList.toggle('disabled', !canAfford);
    });
}

function updateLayerButtons() {
    const cards = document.querySelectorAll('.layer-card');
    let visibleIndex = 0;

    for (let i = 1; i <= 150; i++) {
        const layer = game.layers.layers[i];
        if (!layer.unlocked) continue;

        const card = cards[visibleIndex++];
        if (!card) continue;

        const button = card.querySelector('.layer-button');
        if (!button) continue;

        const requirement =
            game.layers.getAscensionRequirement(layer.id);

        const canAscend =
            game.layers.currentLayer >= layer.id - 1 &&
            game.currencies.points.greaterThanOrEqual(requirement);

        button.disabled =
            !canAscend ||
            layer.id === game.layers.currentLayer;

        button.classList.toggle(
            'disabled',
            button.disabled
        );
    }
}
// Put near your game object
let needsUIRebuild = true;
let uiRefreshTimer = 0;

function gameLoop(currentTime) {
    game.deltaTime = Math.min(
        (currentTime - game.lastFrameTime) / 1000,
        0.1
    );

    game.lastFrameTime = currentTime;

    update(game.deltaTime);

    // Live values
    updateResourceDisplay();
    updateLayerInfo();
    updatePrestigeDisplay();

    // Live button states
    updateGeneratorButtons();
    updateUpgradeButtons();
    updateAutomationButtons();
    updateLayerButtons();

    // Rebuild only when unlocks/purchases happen
    if (needsUIRebuild) {
        updateGeneratorsList();
        updateUpgradesList();
        updateAutomationList();
        updateAchievementsDisplay();
        updateStatistics();
        updateLayerCards();

        needsUIRebuild = false;
    }

    requestAnimationFrame(gameLoop);
}/**
 * Update game state
 */
function update(deltaTime) {
    // Calculate points per second
    game.currencies.calculatePointsPerSecond(
        game.upgrades.getAvailableGenerators()
    );

    // Add points
    const pointsThisFrame =
        game.currencies.pointsPerSecond.multiply(deltaTime);

    game.currencies.addPoints(pointsThisFrame);

    // Track total earned
    game.totalPointsEarned =
        game.totalPointsEarned.add(pointsThisFrame);

    // Update playtime
    game.playtime += deltaTime;

    // Execute automation
    game.automation.executeAutomation(deltaTime, game);

    // Check achievements
    game.achievements.checkAll(game);

    // See if anything unlocked
    const unlockedSomething = unlockContent();

    if (unlockedSomething) {
        needsUIRebuild = true;
    }


}/**
 * Unlock content based on progression
 */
function unlockContent() {
    const points = game.currencies.points.toNumber();
    let changed = false;

    // Unlock generators
    if (points >= 100 &&
        !game.upgrades.generators['mill'].unlocked) {
        game.upgrades.generators['mill'].unlocked = true;
        changed = true;
    }

    if (points >= 1000 &&
        !game.upgrades.generators['factory'].unlocked) {
        game.upgrades.generators['factory'].unlocked = true;
        changed = true;
    }

    if (points >= 10000 &&
        !game.upgrades.generators['reactor'].unlocked) {
        game.upgrades.generators['reactor'].unlocked = true;
        changed = true;
    }

    if (points >= 100000 &&
        !game.upgrades.generators['accelerator'].unlocked) {
        game.upgrades.generators['accelerator'].unlocked = true;
        changed = true;
    }

    if (game.layers.currentLayer >= 2 &&
        !game.upgrades.generators['matrix'].unlocked) {
        game.upgrades.generators['matrix'].unlocked = true;
        changed = true;
    }

    if (game.layers.currentLayer >= 3) {
        if (!game.upgrades.generators['singularity'].unlocked) {
            game.upgrades.generators['singularity'].unlocked = true;
            changed = true;
        }

        if (!game.upgrades.generators['dimension'].unlocked) {
            game.upgrades.generators['dimension'].unlocked = true;
            changed = true;
        }
    }

    // Unlock automation
    if (points >= 1e6 &&
        !game.automation.tasks['accelerate_mills'].unlocked) {
        game.automation.tasks['accelerate_mills'].unlocked = true;
        changed = true;
    }

    if (game.layers.currentLayer >= 5 &&
        !game.automation.tasks['auto_prestige'].unlocked) {
        game.automation.tasks['auto_prestige'].unlocked = true;
        changed = true;
    }

    if (game.layers.currentLayer >= 3 &&
        !game.automation.tasks['auto_upgrade'].unlocked) {
        game.automation.tasks['auto_upgrade'].unlocked = true;
        changed = true;
    }

    return changed;
}/**
 * Format number for display
 */
function formatNumber(num) {
    if (!(num instanceof DecimalNumber)) {
        num = DecimalNumber.from(num);
    }

    if (game.settings.useScientificNotation) {
        return num.toString();
    }

    const value = num.toNumber();
    if (value === 0) return '0';
    if (!isFinite(value)) return 'Infinity';
    if (value < 1000) {
        return value.toFixed(2);
    }
    if (value < 1e6) {
        return (value / 1000).toFixed(2) + 'K';
    }
    if (value < 1e9) {
        return (value / 1e6).toFixed(2) + 'M';
    }
    if (value < 1e12) {
        return (value / 1e9).toFixed(2) + 'B';
    }

    return num.toString();
}

/**
 * Update all UI elements
 */
function updateUI(full = false) {
    updateResourceDisplay();
    updateLayerInfo();
    updatePrestigeDisplay();

    if (full) {
        updateGeneratorsList();
        updateUpgradesList();
        updateAutomationList();
        updateAchievementsDisplay();
        updateStatistics();
    }
}

/**
 * Update resource display
 */
function updateResourceDisplay() {
    const pointsEl = document.getElementById('points-display');
    const ppsEl = document.getElementById('pps-display');
    const prestigeEl = document.getElementById('prestige-currency-display');
    const multiplierEl = document.getElementById('multiplier-display');
    const clickAmountEl = document.getElementById('click-amount');

    if (pointsEl) pointsEl.textContent = formatNumber(game.currencies.points);
    if (ppsEl) ppsEl.textContent = ppsEl.textContent = formatNumber(game.currencies.pointsPerSecond) + '/s';
    if (prestigeEl) prestigeEl.textContent = formatNumber(game.currencies.prestigeCurrency);
    if (multiplierEl) multiplierEl.textContent = game.currencies.getMultiplierDisplay();
    if (clickAmountEl) clickAmountEl.textContent = formatNumber(game.currencies.pointsMultiplier);
}

/**
 * Update generators list
 */
function updateGeneratorsList() {
    const container = document.getElementById('generators-grid');
    const quickContainer = document.getElementById('generator-quick-list');

    if (!container) return;

    container.innerHTML = '';

    const generators = game.upgrades.getAvailableGenerators();

    for (let gen of generators) {
        const card = createGeneratorCard(gen);
        container.appendChild(card);
    }

    // Quick list
    if (quickContainer) {
        quickContainer.innerHTML = '';
        const topGenerators = generators.filter(g => g.count.toNumber() > 0).slice(0, 3);
        for (let gen of topGenerators) {
            const item = document.createElement('div');
            item.className = 'generator-quick-item';
            item.innerHTML = `
                <span class="name">${gen.name}</span>
                <span class="count">${formatNumber(gen.count)}</span>
            `;
            quickContainer.appendChild(item);
        }
    }
}

/**
 * Create a generator card element
 */
function createGeneratorCard(generator) {
    try {
        const card = document.createElement('div');
        card.className = 'generator-card';

        const cost = generator.getCost();
        const canAfford = game.currencies.canAfford(cost);
        const output = generator.getOutputPerSecond(game.currencies);

        card.innerHTML = `
            <h3>${generator.name}</h3>
            <div class="generator-stat">
                <span class="label">Owned:</span>
                <span class="value">${formatNumber(generator.count)}</span>
            </div>
            <div class="generator-stat">
                <span class="label">Output/sec:</span>
                <span class="value">${formatNumber(output)}</span>
            </div>
            <div class="generator-stat">
                <span class="label">Cost:</span>
                <span class="value">${formatNumber(cost)}</span>
            </div>
            <button class="generator-button ${!canAfford ? 'disabled' : ''}" 
                    ${!canAfford ? 'disabled' : ''}>
                Buy Generator
            </button>
        `;

        const button = card.querySelector('.generator-button');

if (button) {
    button.addEventListener('click', () => {
        if (generator.buy(game.currencies)) {
            needsUIRebuild = true;
        }
    });
}

        return card;
    } catch (e) {
        console.error('Error creating generator card:', e);
        const card = document.createElement('div');
        card.className = 'generator-card';
        card.innerHTML = `<p>Error loading generator</p>`;
        return card;
    }
}

/**
 * Update upgrades list
 */
function updateUpgradesList() {
    const container = document.getElementById('upgrades-grid');
    if (!container) return;

    const filter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    const upgrades = game.upgrades.getAvailableUpgrades(filter);

    container.innerHTML = '';

    for (let upgrade of upgrades) {
        const card = createUpgradeCard(upgrade);
        container.appendChild(card);
    }
}

/**
 * Create an upgrade card element
 */
function createUpgradeCard(upgrade) {
    try {
        const card = document.createElement('div');
        card.className = 'upgrade-card' + (upgrade.purchased ? ' purchased' : '');

        const canAfford = !upgrade.purchased && game.currencies.canAfford(upgrade.cost);

        card.innerHTML = `
            <h3>${upgrade.name}</h3>
            <div class="upgrade-description">${upgrade.description}</div>
            <div class="upgrade-cost">${upgrade.purchased ? 'PURCHASED' : 'Cost: ' + formatNumber(upgrade.cost)}</div>
            <button class="upgrade-button ${!canAfford && !upgrade.purchased ? 'disabled' : ''}" 
                    ${upgrade.purchased ? 'disabled' : ''}>
                ${upgrade.purchased ? '✓ Purchased' : 'Buy'}
            </button>
        `;

const button = card.querySelector('.upgrade-button');

if (button) {
    button.addEventListener('click', () => {
        if (upgrade.purchase(game.currencies)) {
            needsUIRebuild = true;
        }
    });
}

        return card;
    } catch (e) {
        console.error('Error creating upgrade card:', e);
        const card = document.createElement('div');
        card.className = 'upgrade-card';
        card.innerHTML = `<p>Error loading upgrade</p>`;
        return card;
    }
}

/**
 * Update automation list
 */
function updateAutomationList() {
    const container = document.getElementById('automation-grid');
    if (!container) return;

    container.innerHTML = '';

    const tasks = game.automation.getAvailableTasks();

    for (let task of tasks) {
        const card = createAutomationCard(task);
        container.appendChild(card);
    }
}

/**
 * Create an automation card element
 */
function createAutomationCard(task) {
    try {
        const card = document.createElement('div');
        card.className = 'automation-card';

        const upgradeCost = task.getUpgradeCost();
        const canAfford = game.currencies.canAfford(upgradeCost);
        const canUpgrade = task.level < task.maxLevel && canAfford;

        card.innerHTML = `
            <h3>${task.name}</h3>
            <div class="automation-description">${task.description}</div>
            <div class="automation-cost">Level: ${task.level}/${task.maxLevel}</div>
            <div class="automation-cost">Rate: ${task.getRate().toFixed(2)}/sec</div>
            <div class="automation-cost">Next upgrade: ${formatNumber(upgradeCost)}</div>
            <button class="automation-button ${!canUpgrade ? 'disabled' : ''}" 
                    ${!canUpgrade ? 'disabled' : ''}>
                ${task.level >= task.maxLevel ? 'MAX' : 'Upgrade'}
            </button>
        `;

const button = card.querySelector('.automation-button');

if (button) {
    button.addEventListener('click', () => {
        if (task.upgrade(game.currencies)) {
            needsUIRebuild = true;
        }
    });
}

        return card;
    } catch (e) {
        console.error('Error creating automation card:', e);
        const card = document.createElement('div');
        card.className = 'automation-card';
        card.innerHTML = `<p>Error loading automation</p>`;
        return card;
    }
}

/**
 * Update layer info
 */
function updateLayerInfo() {
    const layerEl = document.getElementById('current-layer');
    const layerNameEl = document.getElementById('current-layer-name');
    const progressEl = document.getElementById('layer-progress');
    const descEl = document.getElementById('layer-description');

    const currentLayer = game.layers.getCurrentLayer();
    const nextLayer = game.layers.getNextLayer();

    if (layerEl) layerEl.textContent = game.layers.currentLayer;
    if (layerNameEl) layerNameEl.textContent = currentLayer.name;
    if (descEl) descEl.textContent = currentLayer.description;

    // Calculate progress to next layer
    let progress = 0;
    if (nextLayer) {
        const requirement = game.layers.getAscensionRequirement(game.layers.currentLayer + 1);
        const current = game.currencies.points.toNumber();
        progress = Math.min(100, (current / requirement.toNumber()) * 100);
    } else {
        progress = 100;
    }

    if (progressEl) progressEl.textContent = Math.floor(progress) + '%';
}

/**
 * Update prestige display
 */
function updatePrestigeDisplay() {
    const layerEl = document.getElementById('prestige-layer-display');
    const totalEl = document.getElementById('prestige-total-display');
    const gainEl = document.getElementById('prestige-gain-display');

    if (layerEl) layerEl.textContent = game.layers.currentLayer;
    if (totalEl) totalEl.textContent = formatNumber(game.currencies.totalPrestigeCurrencyEarned);

    const gain = game.currencies.calculatePrestigeCurrencyGain();
    if (gainEl) gainEl.textContent = formatNumber(gain);

    // Update layer cards
    updateLayerCards();
}

/**
 * Update layer cards
 */
function updateLayerCards() {
    const container = document.getElementById('layers-grid');
    if (!container) return;

    container.innerHTML = '';

    for (let i = 1; i <= 150; i++) {
        const layer = game.layers.layers[i];
        if (!layer.unlocked) continue;

        const card = createLayerCard(layer);
        container.appendChild(card);
    }
}

/**
 * Create a layer card element
 */
function createLayerCard(layer) {
    try {
        const card = document.createElement('div');
        card.className = 'layer-card' + (layer.id === game.layers.currentLayer ? ' current' : '');

        const requirement = game.layers.getAscensionRequirement(layer.id);
        const canAscend = game.layers.currentLayer >= layer.id - 1 && game.currencies.points.greaterThanOrEqual(requirement);

        card.innerHTML = `
            <h3>${layer.name}</h3>
            <div class="layer-info-text">${layer.description}</div>
            <div class="layer-cost">Requirement: ${formatNumber(requirement)}</div>
            <button class="layer-button ${!canAscend ? 'disabled' : ''}" 
                    ${!canAscend || layer.id === game.layers.currentLayer ? 'disabled' : ''}>
                ${layer.id === game.layers.currentLayer ? 'Current' : 'Ascend'}
            </button>
        `;

        const button = card.querySelector('.layer-button');
        if (button && layer.id !== game.layers.currentLayer && canAscend) {
            button.addEventListener('click', () => {
                ascendToLayer(layer.id);
            });
        }

        return card;
    } catch (e) {
        console.error('Error creating layer card:', e);
        const card = document.createElement('div');
        card.className = 'layer-card';
        card.innerHTML = `<p>Error loading layer</p>`;
        return card;
    }
}

/**
 * Update achievements display
 */
function updateAchievementsDisplay() {
    const container = document.getElementById('achievements-grid');
    const countEl = document.getElementById('achievement-count');
    const completionEl = document.getElementById('achievement-completion');

    if (countEl) countEl.textContent = game.achievements.getUnlockedAchievements().length;
    if (completionEl) completionEl.textContent = game.achievements.getCompletionPercentage() + '%';

    if (!container) return;

    container.innerHTML = '';

    const achievements = game.achievements.getVisibleAchievements();

    for (let achievement of achievements) {
        const card = createAchievementCard(achievement);
        container.appendChild(card);
    }
}

/**
 * Create an achievement card element
 */
function createAchievementCard(achievement) {
    const card = document.createElement('div');
    card.className = 'achievement-card' + (achievement.unlocked ? ' unlocked' : '');

    card.innerHTML = `
        <div class="achievement-icon">${achievement.icon}</div>
        <h3>${achievement.name}</h3>
        <div class="achievement-description">${achievement.description}</div>
        ${achievement.unlocked ? `<div class="unlock-time">${new Date(achievement.unlockedTime).toLocaleDateString()}</div>` : '<div style="color: var(--color-text-secondary);">Locked</div>'}
    `;

    return card;
}

/**
 * Update statistics display
 */
function updateStatistics() {
    updateGeneralStats();
    updateProgressStats();
    updatePerformanceStats();
}

function updateGeneralStats() {
    const container = document.getElementById('general-stats');
    if (!container) return;

    container.innerHTML = `
        <div class="stat-item">
            <span class="label">Current Points:</span>
            <span class="value">${formatNumber(game.currencies.points)}</span>
        </div>
        <div class="stat-item">
            <span class="label">Points/Second:</span>
            <span class="value">${formatNumber(game.currencies.pointsPerSecond)}</span>
        </div>
        <div class="stat-item">
            <span class="label">Prestige Currency:</span>
            <span class="value">${formatNumber(game.currencies.prestigeCurrency)}</span>
        </div>
        <div class="stat-item">
            <span class="label">Total Points Earned:</span>
            <span class="value">${formatNumber(game.totalPointsEarned)}</span>
        </div>
        <div class="stat-item">
            <span class="label">Total Clicks:</span>
            <span class="value">${game.totalClicks}</span>
        </div>
    `;
}

function updateProgressStats() {
    const container = document.getElementById('progress-stats');
    if (!container) return;

    const generators = game.upgrades.getAvailableGenerators();
    const totalGenerators = generators.reduce((sum, gen) => sum + gen.count.toNumber(), 0);
    const totalUpgrades = game.upgrades.getAvailableUpgrades().filter(up => up.purchased).length;

    container.innerHTML = `
        <div class="stat-item">
            <span class="label">Current Layer:</span>
            <span class="value">${game.layers.currentLayer}/150</span>
        </div>
        <div class="stat-item">
            <span class="label">Total Generators:</span>
            <span class="value">${totalGenerators}</span>
        </div>
        <div class="stat-item">
            <span class="label">Total Upgrades:</span>
            <span class="value">${totalUpgrades}</span>
        </div>
        <div class="stat-item">
            <span class="label">Achievements Unlocked:</span>
            <span class="value">${game.achievements.getUnlockedAchievements().length}</span>
        </div>
        <div class="stat-item">
            <span class="label">Next Prestige Gain:</span>
            <span class="value">${formatNumber(game.currencies.calculatePrestigeCurrencyGain())}</span>
        </div>
    `;
}

function updatePerformanceStats() {
    const container = document.getElementById('performance-stats');
    if (!container) return;

    const playtimeHours = (game.playtime / 3600).toFixed(2);
    const playtimeDays = (game.playtime / 86400).toFixed(3);

    container.innerHTML = `
        <div class="stat-item">
            <span class="label">Playtime (Hours):</span>
            <span class="value">${playtimeHours}</span>
        </div>
        <div class="stat-item">
            <span class="label">Playtime (Days):</span>
            <span class="value">${playtimeDays}</span>
        </div>
        <div class="stat-item">
            <span class="label">Global Multiplier:</span>
            <span class="value">${game.currencies.globalMultiplier.toNumber().toFixed(2)}x</span>
        </div>
        <div class="stat-item">
            <span class="label">Points Multiplier:</span>
            <span class="value">${game.currencies.pointsMultiplier.toNumber().toFixed(2)}x</span>
        </div>
    `;
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Click button
    const clickButton = document.getElementById('click-button');
    if (clickButton) {
        clickButton.addEventListener('click', () => {
            game.currencies.addPoints(1);
            game.totalClicks++;
        });
    }

    // Prestige button
    const prestigeButton = document.getElementById('prestige-button');
    if (prestigeButton) {
        prestigeButton.addEventListener('click', prestige);
    }

    // Tab navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            switchTab(tab);
        });
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            updateUpgradesList();
        });
    });

    // Settings
    document.getElementById('setting-notation')?.addEventListener('change', (e) => {
        game.settings.useScientificNotation = e.target.checked;
        saveSetting();
    });

    document.getElementById('setting-animations')?.addEventListener('change', (e) => {
        game.settings.enableAnimations = e.target.checked;
        saveSetting();
    });

    document.getElementById('setting-sounds')?.addEventListener('change', (e) => {
        game.settings.enableSounds = e.target.checked;
        saveSetting();
    });

    document.getElementById('setting-offline')?.addEventListener('change', (e) => {
        game.settings.enableOfflineProgression = e.target.checked;
        saveSetting();
    });

    document.getElementById('setting-notifications')?.addEventListener('change', (e) => {
        game.settings.enableNotifications = e.target.checked;
        saveSetting();
    });

    document.getElementById('setting-autosave')?.addEventListener('change', (e) => {
        game.settings.autoSave = e.target.checked;
        saveSetting();
    });

    // Save/Load buttons
    document.getElementById('export-button')?.addEventListener('click', () => {
        game.saves.export();
    });

    document.getElementById('import-button')?.addEventListener('click', () => {
        document.getElementById('hidden-import-file').click();
    });

    document.getElementById('hidden-import-file')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            game.saves.import(file).then((saveData) => {
                alert('Save imported successfully! Refreshing page...');
                location.reload();
            }).catch((err) => {
                alert('Failed to import save: ' + err.message);
            });
        }
    });

    document.getElementById('reset-button')?.addEventListener('click', () => {
        if (confirm('Are you sure? This will reset your entire progress.')) {
            game.saves.deleteSave();
            location.reload();
        }
    });
}

/**
 * Switch to a different tab
 */
function switchTab(tabName) {
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        }
    });

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) {
        targetTab.classList.add('active');
    }

    game.currentTab = tabName;
}

/**
 * Handle prestige
 */
function prestige() {
    const gain = game.currencies.calculatePrestigeCurrencyGain();

    if (gain.toNumber() > 0) {
        game.currencies.setPrestigeCurrency(gain);
        game.currencies.reset(true);
        game.upgrades = new UpgradeManager();
        game.automation = new AutomationManager();
        
        // Unlock automation again
        game.automation.tasks['auto_click'].unlocked = true;
        game.automation.tasks['offline_power'].unlocked = true;

        needsUIRebuild = true;
    }
}

/**
 * Ascend to a specific layer
 */
function ascendToLayer(layerId) {
    const requirement = game.layers.getAscensionRequirement(layerId);

    if (game.currencies.points.greaterThanOrEqual(requirement)) {
        game.layers.currentLayer = layerId;
        game.currencies.reset(true);
        needsUIRebuild = true;
    }
}

/**
 * Apply settings
 */
function applySettings() {
    document.getElementById('setting-notation').checked = game.settings.useScientificNotation;
    document.getElementById('setting-animations').checked = game.settings.enableAnimations;
    document.getElementById('setting-sounds').checked = game.settings.enableSounds;
    document.getElementById('setting-offline').checked = game.settings.enableOfflineProgression;
    document.getElementById('setting-notifications').checked = game.settings.enableNotifications;
    document.getElementById('setting-autosave').checked = game.settings.autoSave;
}

/**
 * Save settings to localStorage
 */
function saveSetting() {
    localStorage.setItem('pointAscensionSettings', JSON.stringify(game.settings));
}

/**
 * Initialize game on page load
 */
document.addEventListener('DOMContentLoaded', initializeGame);