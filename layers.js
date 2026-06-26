/**
 * LAYERS.JS
 * Prestige layer system with 150 unique layers
 * Each layer resets progress but unlocks new mechanics
 */

class PrestigeLayer {
    constructor(id, name, description, theme = 'default') {
        this.id = id;
        this.name = name;
        this.description = description;
        this.theme = theme;
        this.unlocked = id === 1;
        this.completed = false;
        this.progressToNext = 0;
    }
}

class LayerManager {
    constructor() {
        this.currentLayer = 1;
        this.layers = this.generateLayers();
    }

    /**
     * Generate all 150 prestige layers
     */
    generateLayers() {
        const layers = {};

        // Layer 1-10: Prestige Foundation
        for (let i = 1; i <= 10; i++) {
            const themes = ['Prestige', 'Ascension', 'Elevation', 'Promotion', 'Enhancement', 'Refinement', 'Advancement', 'Improvement', 'Elevation', 'Ascendancy'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-1]} ${i}`,
                this.getLayerDescription(i),
                'prestige'
            );
        }

        // Layer 11-20: Transcendence
        for (let i = 11; i <= 20; i++) {
            const themes = ['Transcendence', 'Sublimation', 'Transformation', 'Evolution', 'Metamorphosis', 'Transcension', 'Surpass', 'Breakthrough', 'Liberation', 'Awakening'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-11]} ${i}`,
                this.getLayerDescription(i),
                'transcendence'
            );
        }

        // Layer 21-30: Reality Manipulation
        for (let i = 21; i <= 30; i++) {
            const themes = ['Reality', 'Existence', 'Causality', 'Dimension', 'Nexus', 'Plane', 'Realm', 'Domain', 'Universe', 'Cosmos'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-21]} ${i}`,
                this.getLayerDescription(i),
                'reality'
            );
        }

        // Layer 31-40: Infinity
        for (let i = 31; i <= 40; i++) {
            const themes = ['Infinity', 'Eternity', 'Perpetuity', 'Infinitum', 'Boundless', 'Limitless', 'Endless', 'Eternal', 'Timeless', 'Ageless'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-31]} ${i}`,
                this.getLayerDescription(i),
                'infinity'
            );
        }

        // Layer 41-50: Dimensional
        for (let i = 41; i <= 50; i++) {
            const themes = ['Dimensional', 'Planar', 'Multiversal', 'Hyperspace', 'Tesseract', 'Calabi-Yau', 'Fractal', 'Recursive', 'Holographic', 'Quantum'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-41]} ${i}`,
                this.getLayerDescription(i),
                'dimensional'
            );
        }

        // Layer 51-60: Cosmic
        for (let i = 51; i <= 60; i++) {
            const themes = ['Cosmic', 'Galactic', 'Stellar', 'Celestial', 'Astral', 'Celestium', 'Heavenly', 'Sublime', 'Exalted', 'Divine'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-51]} ${i}`,
                this.getLayerDescription(i),
                'cosmic'
            );
        }

        // Layer 61-70: Omniversal
        for (let i = 61; i <= 70; i++) {
            const themes = ['Omniversal', 'Absolute', 'Supreme', 'Ultimate', 'Paramount', 'Sovereign', 'Transcendent', 'Perfected', 'Apotheosis', 'Ascended'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-61]} ${i}`,
                this.getLayerDescription(i),
                'omniversal'
            );
        }

        // Layer 71-80: Temporal
        for (let i = 71; i <= 80; i++) {
            const themes = ['Temporal', 'Chronological', 'Temporal', 'Chronos', 'Timestorm', 'Chronosphere', 'Temporal Vortex', 'Time Loop', 'Temporal Flux', 'Timeweaver'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-71]} ${i}`,
                this.getLayerDescription(i),
                'temporal'
            );
        }

        // Layer 81-90: Existential
        for (let i = 81; i <= 90; i++) {
            const themes = ['Existential', 'Ontological', 'Phenomenal', 'Noumenal', 'Platonic', 'Archetypal', 'Primordial', 'Fundamental', 'Essential', 'Intrinsic'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-81]} ${i}`,
                this.getLayerDescription(i),
                'existential'
            );
        }

        // Layer 91-100: Computational
        for (let i = 91; i <= 100; i++) {
            const themes = ['Computational', 'Algorithmic', 'Recursive', 'Fractal', 'Neural', 'Matrix', 'Digital', 'Virtual', 'Simulated', 'Encoded'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-91]} ${i}`,
                this.getLayerDescription(i),
                'computational'
            );
        }

        // Layer 101-110: Meta
        for (let i = 101; i <= 110; i++) {
            const themes = ['Meta', 'Metameta', 'Abstract', 'Conceptual', 'Archetypal', 'Ideal', 'Transcendental', 'Noumenal', 'Hyperreal', 'Surreal'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-101]} ${i}`,
                this.getLayerDescription(i),
                'meta'
            );
        }

        // Layer 111-120: Quantum
        for (let i = 111; i <= 120; i++) {
            const themes = ['Quantum', 'Superposition', 'Entangled', 'Probability', 'Wave Function', 'Measurement', 'Uncertainty', 'Decoherence', 'Superfluid', 'Bosonic'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-111]} ${i}`,
                this.getLayerDescription(i),
                'quantum'
            );
        }

        // Layer 121-130: Beyond
        for (let i = 121; i <= 130; i++) {
            const themes = ['Beyond', 'Transcendental', 'Extradimensional', 'Unreachable', 'Ineffable', 'Unknowable', 'Incomprehensible', 'Unknowable', 'Impenetrable', 'Inscrutable'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-121]} ${i}`,
                this.getLayerDescription(i),
                'beyond'
            );
        }

        // Layer 131-140: Finality
        for (let i = 131; i <= 140; i++) {
            const themes = ['Finality', 'Terminus', 'Apocalypse', 'Eschaton', 'Singularity', 'Omega', 'Alpha & Omega', 'Convergence', 'Unification', 'Totality'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-131]} ${i}`,
                this.getLayerDescription(i),
                'finality'
            );
        }

        // Layer 141-150: The Final Frontier
        for (let i = 141; i <= 150; i++) {
            const themes = ['Absolute', 'Perfection', 'Godhood', 'Omniscience', 'Omnipotence', 'Eternity', 'Infinity', 'Reality', 'Truth', 'Ascension Complete'];
            layers[i] = new PrestigeLayer(
                i,
                `${themes[i-141]} ${i}`,
                this.getLayerDescription(i),
                'ultimate'
            );
        }

        return layers;
    }

    /**
     * Get description for each layer
     */
    getLayerDescription(layerId) {
        const descriptions = {
            1: 'Your first step into the world of prestige. Reset your progress to gain Prestige Currency and unlock new mechanics.',
            2: 'Prestige multipliers unlock, providing permanent bonuses to point generation.',
            3: 'Multiple generators become available, allowing diverse progression paths.',
            5: 'Automation unlocks - slowly gain points even while offline.',
            10: 'You\'ve mastered the basics. Layer 11 awaits with new challenges.',
            11: 'Transcendence begins. You gain access to exotic currencies and new upgrades.',
            20: 'Transcendence complete. Reality itself begins to bend to your will.',
            21: 'Reality layers unlock. Bend the fundamental laws of the game.',
            30: 'You comprehend reality. Prepare for infinity...',
            31: 'Infinity unlocks. The true test begins.',
            40: 'Infinite in nature, limited in scope. More layers await.',
            41: 'Dimensional manipulation becomes possible.',
            50: 'Ten dimensions conquered. Thirty more to explore.',
            51: 'Cosmic power awakens within you.',
            60: 'The cosmos bends to your will.',
            61: 'Omniversal power - nearly unlimited in scope.',
            70: 'Nine layers remain before ultimate godhood.',
            71: 'Temporal manipulation unlocks.',
            80: 'Time itself is your plaything.',
            81: 'Existential truths reveal themselves.',
            90: 'The boundary between real and unreal blurs.',
            91: 'You perceive the underlying code of existence.',
            100: 'Computational layers achieved.',
            101: 'Meta-awareness of the game itself deepens.',
            110: 'Four layers from supremacy.',
            111: 'Quantum superposition of all layers.',
            120: 'You exist in all states simultaneously.',
            121: 'Beyond the reach of normal comprehension.',
            130: 'The abyss looks back at you.',
            131: 'Finality approaches. The end is near.',
            140: 'One layer remains. The ultimate prestige.',
            150: 'ASCENSION COMPLETE. You have conquered Point Ascension.'
        };

        return descriptions[layerId] || `Layer ${layerId}: Continue your journey through the layers.`;
    }

    /**
     * Get current layer
     */
    getCurrentLayer() {
        return this.layers[this.currentLayer];
    }

    /**
     * Get next layer
     */
    getNextLayer() {
        if (this.currentLayer >= 150) return null;
        return this.layers[this.currentLayer + 1];
    }

    /**
     * Check if layer is unlocked
     */
    isUnlocked(layerId) {
        return this.layers[layerId].unlocked;
    }

    /**
     * Unlock a layer
     */
    unlock(layerId) {
        if (this.layers[layerId]) {
            this.layers[layerId].unlocked = true;
        }
    }

    /**
     * Ascend to next layer
     */
    ascend() {
        if (this.currentLayer < 150) {
            this.currentLayer++;
            this.unlock(this.currentLayer);
            return true;
        }
        return false;
    }

    /**
     * Get all unlocked layers
     */
    getUnlockedLayers() {
        return Object.values(this.layers).filter(layer => layer.unlocked);
    }

    /**
     * Calculate requirements for ascension
     */
    getAscensionRequirement(layerId) {
        // Base requirement: 1e10 * (layer * 2)^2
        // So layer 1 needs 1e10, layer 2 needs 4e10, layer 3 needs 9e10, etc.
        const multiplier = (layerId * 2) ** 2;
        return new DecimalNumber(1e10 * multiplier, 0, 0);
    }

    /**
     * Get prestige currency multiplier for current layer
     */
    getPrestigeCurrencyMultiplier() {
        // Each layer increases prestige currency gain
        return 1 + (this.currentLayer - 1) * 0.5;
    }

    /**
     * Get layer-specific bonus
     */
    getLayerBonus() {
        // Progressive bonuses every 10 layers
        const tier = Math.floor(this.currentLayer / 10);
        return 1 + (tier * 0.1); // 10%, 20%, 30% etc.
    }

    /**
     * Get state for saving
     */
    getState() {
        return {
            currentLayer: this.currentLayer,
            layers: Object.fromEntries(
                Object.entries(this.layers).map(([id, layer]) => [
                    id,
                    { unlocked: layer.unlocked, completed: layer.completed }
                ])
            )
        };
    }

    /**
     * Load state from save
     */
    loadState(state) {
        if (state.currentLayer) {
            this.currentLayer = state.currentLayer;
        }

        if (state.layers) {
            for (let [id, data] of Object.entries(state.layers)) {
                if (this.layers[id]) {
                    this.layers[id].unlocked = data.unlocked;
                    this.layers[id].completed = data.completed;
                }
            }
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PrestigeLayer, LayerManager };
}
