/**
 * NUMBERS.JS
 * Custom number system for Point Ascension
 * Handles extremely large numbers with scientific notation and layered exponents
 */

class DecimalNumber {
    /**
     * Custom number class supporting very large values
     * Format: mantissa * 10^(exponent)
     * For even larger values: uses layered exponents
     */
    constructor(mantissa = 0, exponent = 0, layer = 0) {
        this.mantissa = mantissa;
        this.exponent = exponent;
        this.layer = layer; // Number of times we're in a power tower
        this.normalize();
    }

    /**
     * Normalize the number to ensure mantissa is between 1 and 10
     */
    normalize() {
        if (this.mantissa === 0) {
            this.exponent = 0;
            this.layer = 0;
            return;
        }

        while (this.mantissa >= 10 && this.layer === 0) {
            this.exponent++;
            this.mantissa /= 10;
        }

        while (this.mantissa < 1 && this.layer === 0) {
            this.exponent--;
            this.mantissa *= 10;
        }

        // Move to next layer if exponent becomes too large
        if (this.exponent > 1e10) {
            this.layer++;
            this.exponent = Math.log10(this.exponent);
            this.mantissa = 10 ** (this.mantissa - 1);
        }
    }

    /**
     * Add another DecimalNumber to this one
     */
    add(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }

        // If one is much larger, return the larger
        if (this.layer > other.layer) return new DecimalNumber(this.mantissa, this.exponent, this.layer);
        if (other.layer > this.layer) return new DecimalNumber(other.mantissa, other.exponent, other.layer);

        if (this.layer > 0) {
            // For very large numbers, addition doesn't change much
            return new DecimalNumber(this.mantissa, this.exponent, this.layer);
        }

        // Normal addition
        if (this.exponent === other.exponent) {
            let result = new DecimalNumber(this.mantissa + other.mantissa, this.exponent);
            result.normalize();
            return result;
        }

        if (this.exponent > other.exponent) {
            return new DecimalNumber(this.mantissa, this.exponent, this.layer);
        }

        return new DecimalNumber(other.mantissa, other.exponent, other.layer);
    }

    /**
     * Subtract another DecimalNumber from this one
     */
    subtract(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }

        if (this.lessThan(other)) {
            return new DecimalNumber(0);
        }

        if (this.layer > other.layer) return new DecimalNumber(this.mantissa, this.exponent, this.layer);

        if (this.layer > 0) {
            return new DecimalNumber(this.mantissa, this.exponent, this.layer);
        }

        // Normal subtraction
        if (this.exponent === other.exponent) {
            let result = new DecimalNumber(this.mantissa - other.mantissa, this.exponent);
            result.normalize();
            return result;
        }

        if (this.exponent > other.exponent) {
            return new DecimalNumber(this.mantissa, this.exponent);
        }

        return new DecimalNumber(0);
    }

    /**
     * Multiply by another DecimalNumber
     */
    multiply(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }

        if (other.isZero()) return new DecimalNumber(0);
        if (this.isZero()) return new DecimalNumber(0);

        let newLayer = Math.max(this.layer, other.layer);
        let newMantissa = this.mantissa * other.mantissa;
        let newExponent = this.exponent + other.exponent;

        let result = new DecimalNumber(newMantissa, newExponent, newLayer);
        result.normalize();
        return result;
    }

    /**
     * Divide by another DecimalNumber
     */
    divide(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }

        if (other.isZero()) return new DecimalNumber(0);
        if (this.isZero()) return new DecimalNumber(0);

        let newMantissa = this.mantissa / other.mantissa;
        let newExponent = this.exponent - other.exponent;

        if (newMantissa < 1) {
            newMantissa *= 10;
            newExponent--;
        }

        let result = new DecimalNumber(newMantissa, newExponent, Math.max(0, this.layer - other.layer));
        result.normalize();
        return result;
    }

    /**
     * Raise to a power
     */
    power(exponent) {
        if (this.isZero()) return new DecimalNumber(0);
        if (exponent === 0) return new DecimalNumber(1);
        if (exponent === 1) return new DecimalNumber(this.mantissa, this.exponent, this.layer);

        if (this.layer === 0) {
            let logValue = Math.log10(this.mantissa) + this.exponent;
            let newExponent = logValue * exponent;
            let newMantissa = 10 ** (newExponent % 1);
            let newExp = Math.floor(newExponent);

            return new DecimalNumber(newMantissa, newExp, 0);
        }

        // For layered numbers, just increase layer
        return new DecimalNumber(this.mantissa, this.exponent * exponent, this.layer);
    }

    /**
     * Calculate floor (integer part)
     */
    floor() {
        if (this.layer > 0) return new DecimalNumber(this.mantissa, this.exponent, this.layer);
        
        if (this.exponent < 0) return new DecimalNumber(0);

        if (this.exponent === 0) {
            return new DecimalNumber(Math.floor(this.mantissa), 0);
        }

        return new DecimalNumber(this.mantissa, this.exponent, this.layer);
    }

    /**
     * Check if zero
     */
    isZero() {
        return this.mantissa === 0;
    }

    /**
     * Check if less than
     */
    lessThan(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }

        if (this.layer !== other.layer) {
            return this.layer < other.layer;
        }

        if (this.exponent !== other.exponent) {
            return this.exponent < other.exponent;
        }

        return this.mantissa < other.mantissa;
    }

    /**
     * Check if less than or equal
     */
    lessThanOrEqual(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }
        return this.lessThan(other) || this.equals(other);
    }

    /**
     * Check if greater than
     */
    greaterThan(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }
        return !this.lessThanOrEqual(other);
    }

    /**
     * Check if greater than or equal
     */
    greaterThanOrEqual(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }
        return this.greaterThan(other) || this.equals(other);
    }

    /**
     * Check equality
     */
    equals(other) {
        if (!(other instanceof DecimalNumber)) {
            other = new DecimalNumber(other);
        }

        return this.mantissa === other.mantissa &&
               this.exponent === other.exponent &&
               this.layer === other.layer;
    }

    /**
     * Get the number as a regular JavaScript number (will lose precision for very large values)
     */
    toNumber() {
        if (this.layer > 0) return Infinity;
        return this.mantissa * Math.pow(10, this.exponent);
    }

    /**
     * Format for display
     */
    toString(useScientific = true) {
        if (this.mantissa === 0) return "0";

        if (this.layer > 0) {
            // For extremely large numbers
            if (this.layer === 1) {
                return `e${this.mantissa.toFixed(2)}e${this.exponent.toFixed(0)}`;
            }
            return `(${this.layer})e${this.mantissa.toFixed(2)}e${this.exponent.toFixed(0)}`;
        }

        // For normal numbers
        const absExp = Math.abs(this.exponent);
        
        if (!useScientific || absExp < 6) {
            // Use regular notation
            const value = this.toNumber();
            if (Math.abs(value) < 1e6) {
                if (Number.isInteger(value)) {
                    return value.toString();
                }
                return value.toFixed(Math.max(0, 2 - this.exponent));
            }
        }

        // Use scientific notation
        return `${this.mantissa.toFixed(2)}e${this.exponent}`;
    }

    /**
     * Get formatted compact notation
     */
    toCompact() {
        if (this.mantissa === 0) return "0";

        const suffixes = ['', 'K', 'M', 'B', 'T', 'Qd', 'Qt', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
        
        if (this.layer === 0 && this.exponent < 3 * suffixes.length) {
            const suffixIndex = Math.floor(this.exponent / 3);
            if (suffixIndex < suffixes.length) {
                const shifted = this.mantissa * Math.pow(10, this.exponent % 3);
                return `${shifted.toFixed(2)}${suffixes[suffixIndex]}`;
            }
        }

        return this.toString(true);
    }

    /**
     * Clone this number
     */
    clone() {
        return new DecimalNumber(this.mantissa, this.exponent, this.layer);
    }

    /**
     * Create from a regular number
     */
    static from(value) {
        if (value instanceof DecimalNumber) return value.clone();
        if (typeof value === 'number') {
            if (value === 0) return new DecimalNumber(0);
            if (value < 0) value = Math.abs(value);
            
            const exponent = Math.floor(Math.log10(value));
            const mantissa = value / Math.pow(10, exponent);
            return new DecimalNumber(mantissa, exponent, 0);
        }
        return new DecimalNumber(0);
    }

    /**
     * Create from a string
     */
    static parse(str) {
        if (str === '0') return new DecimalNumber(0);
        
        // Try to parse scientific notation
        const match = str.match(/^([\d.]+)e([\d.-]+)$/);
        if (match) {
            return new DecimalNumber(parseFloat(match[1]), parseInt(match[2]), 0);
        }

        // Try to parse regular number
        const num = parseFloat(str);
        if (!isNaN(num)) {
            return DecimalNumber.from(num);
        }

        return new DecimalNumber(0);
    }

    /**
     * Get maximum of two numbers
     */
    static max(a, b) {
        if (!(a instanceof DecimalNumber)) a = DecimalNumber.from(a);
        if (!(b instanceof DecimalNumber)) b = DecimalNumber.from(b);
        
        return a.greaterThan(b) ? a : b;
    }

    /**
     * Get minimum of two numbers
     */
    static min(a, b) {
        if (!(a instanceof DecimalNumber)) a = DecimalNumber.from(a);
        if (!(b instanceof DecimalNumber)) b = DecimalNumber.from(b);
        
        return a.lessThan(b) ? a : b;
    }

    /**
     * Sum an array of numbers
     */
    static sum(...numbers) {
        let result = new DecimalNumber(0);
        for (let num of numbers) {
            result = result.add(num);
        }
        return result;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DecimalNumber;
}
