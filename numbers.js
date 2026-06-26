/**
 * NUMBERS.JS
 * Fixed Decimal Number System
 *
 * Supports:
 * - Scientific notation
 * - Numbers beyond 1e308 using layers
 * - Safe normalization
 * - Proper arithmetic
 */

class DecimalNumber {
    constructor(mantissa = 0, exponent = 0, layer = 0) {
        this.mantissa = Number(mantissa);
        this.exponent = Number(exponent);
        this.layer = Number(layer);

        this.normalize();
    }

    normalize() {
        // invalid values
        if (
            !isFinite(this.mantissa) ||
            isNaN(this.mantissa) ||
            !isFinite(this.exponent) ||
            isNaN(this.exponent)
        ) {
            this.mantissa = 0;
            this.exponent = 0;
            this.layer = 0;
            return;
        }

        // zero
        if (this.mantissa === 0) {
            this.exponent = 0;
            this.layer = 0;
            return;
        }

        // keep mantissa in [1,10)
        if (this.layer === 0) {
            const shift = Math.floor(Math.log10(Math.abs(this.mantissa)));

            if (isFinite(shift)) {
                this.mantissa /= Math.pow(10, shift);
                this.exponent += shift;
            }
        }

        // move to next layer after JS number limits
        while (this.exponent >= 308) {
            this.layer++;
            this.exponent = Math.log10(this.exponent);
            this.mantissa = 1;
        }

        return this;
    }

    clone() {
        return new DecimalNumber(
            this.mantissa,
            this.exponent,
            this.layer
        );
    }

    isZero() {
        return this.mantissa === 0;
    }

    equals(other) {
        other = DecimalNumber.from(other);

        return (
            this.layer === other.layer &&
            this.exponent === other.exponent &&
            this.mantissa === other.mantissa
        );
    }

    lessThan(other) {
        other = DecimalNumber.from(other);

        if (this.layer !== other.layer)
            return this.layer < other.layer;

        if (this.exponent !== other.exponent)
            return this.exponent < other.exponent;

        return this.mantissa < other.mantissa;
    }

    lessThanOrEqual(other) {
        return this.lessThan(other) || this.equals(other);
    }

    greaterThan(other) {
        return !this.lessThanOrEqual(other);
    }

    greaterThanOrEqual(other) {
        return !this.lessThan(other);
    }

    add(other) {
        other = DecimalNumber.from(other);

        // larger layer wins
        if (this.layer > other.layer) return this.clone();
        if (other.layer > this.layer) return other.clone();

        // layered numbers ignore tiny additions
        if (this.layer > 0) {
            return this.greaterThan(other)
                ? this.clone()
                : other.clone();
        }

        const diff = Math.abs(
            this.exponent - other.exponent
        );

        // if difference is huge, smaller number doesn't matter
        if (diff > 15) {
            return this.exponent > other.exponent
                ? this.clone()
                : other.clone();
        }

        const a =
            this.mantissa *
            Math.pow(10, this.exponent);

        const b =
            other.mantissa *
            Math.pow(10, other.exponent);

        return DecimalNumber.from(a + b);
    }

    subtract(other) {
        other = DecimalNumber.from(other);

        if (this.lessThan(other))
            return new DecimalNumber(0);

        if (this.layer > 0)
            return this.clone();

        const a =
            this.mantissa *
            Math.pow(10, this.exponent);

        const b =
            other.mantissa *
            Math.pow(10, other.exponent);

        return DecimalNumber.from(a - b);
    }

    multiply(other) {
        other = DecimalNumber.from(other);

        if (this.isZero() || other.isZero())
            return new DecimalNumber(0);

        return new DecimalNumber(
            this.mantissa * other.mantissa,
            this.exponent + other.exponent,
            Math.max(this.layer, other.layer)
        );
    }

    divide(other) {
        other = DecimalNumber.from(other);

        if (other.isZero())
            return new DecimalNumber(0);

        if (this.isZero())
            return new DecimalNumber(0);

        return new DecimalNumber(
            this.mantissa / other.mantissa,
            this.exponent - other.exponent,
            Math.max(0, this.layer - other.layer)
        );
    }

    power(power) {
        if (this.isZero())
            return new DecimalNumber(0);

        if (power === 0)
            return new DecimalNumber(1);

        if (this.layer > 0) {
            return new DecimalNumber(
                this.mantissa,
                this.exponent * power,
                this.layer
            );
        }

        const log =
            Math.log10(this.mantissa) +
            this.exponent;

        const result = log * power;

        const whole = Math.floor(result);
        const frac = result - whole;

        return new DecimalNumber(
            Math.pow(10, frac),
            whole,
            0
        );
    }

    floor() {
        if (this.layer > 0)
            return this.clone();

        return DecimalNumber.from(
            Math.floor(this.toNumber())
        );
    }

    toNumber() {
        if (this.layer > 0)
            return Infinity;

        return (
            this.mantissa *
            Math.pow(10, this.exponent)
        );
    }

    toString() {
        if (this.isZero())
            return "0";

        if (this.layer > 0) {
            return "e".repeat(this.layer + 1) +
                this.exponent.toFixed(0);
        }

        if (
            this.exponent >= -3 &&
            this.exponent <= 6
        ) {
            return this.toNumber().toLocaleString();
        }

        return (
            this.mantissa.toFixed(2) +
            "e" +
            this.exponent
        );
    }

    toCompact() {
        const suffixes = [
            "",
            "K",
            "M",
            "B",
            "T",
            "Qa",
            "Qi",
            "Sx",
            "Sp",
            "Oc",
            "No",
            "Dc"
        ];

        if (
            this.layer === 0 &&
            this.exponent < suffixes.length * 3
        ) {
            const idx =
                Math.floor(this.exponent / 3);

            const value =
                this.mantissa *
                Math.pow(
                    10,
                    this.exponent % 3
                );

            return (
                value.toFixed(2) +
                suffixes[idx]
            );
        }

        return this.toString();
    }

    static from(value) {
        if (value instanceof DecimalNumber)
            return value.clone();

        value = Number(value);

        if (!isFinite(value))
            return new DecimalNumber(
                1,
                308,
                1
            );

        if (value === 0)
            return new DecimalNumber(0);

        const exponent =
            Math.floor(Math.log10(
                Math.abs(value)
            ));

        const mantissa =
            value /
            Math.pow(10, exponent);

        return new DecimalNumber(
            mantissa,
            exponent,
            0
        );
    }
}

if (typeof module !== "undefined") {
    module.exports = DecimalNumber;
}
