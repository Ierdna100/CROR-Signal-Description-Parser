// Browsable stream of an array
export class Stream<T> {
    index = 0;
    items: T[] = [];

    constructor(items: T[]) {
        this.items = items;
    }

    /**
     * Returns next item and advance pointer
     */
    public next() {
        return this.items[this.incrementPointer()];
    }

    /**
     * Returns item from an index ahead (default 0) without advancing pointer
     */
    public peek(advanceIndexBy = 0) {
        return this.items[this.index + advanceIndexBy];
    }

    /**
     * Advance pointer until specified value is reached and return everything it read over
     * @param value Value to search for
     * @returns {T[]} Array of values pointer advanced over
     */
    public readUntil(value: T | ((value: T) => boolean), readAndIncludeLast = true): T[] {
        const predicate = this.isPredicate(value) ? value : (e: T) => e == value;

        const result = [];
        while (!this.eof() && !predicate(this.peek())) {
            result.push(this.next());
        }

        if (!this.eof() && readAndIncludeLast) {
            result.push(this.next());
        }

        return result;
    }

    /**
     * Advance pointer until specified value is reached
     * @param value Predicate that returns true once value is found, or value to search for
     */
    public peekUntil(value: T | ((value: T) => boolean)): T | undefined {
        const predicate = this.isPredicate(value) ? value : (e: T) => e == value;

        let localIndex = 0;
        while (this.index + localIndex >= this.items.length) {
            const next = this.peek(localIndex);
            localIndex++;
            if (!predicate(next)) {
                continue;
            } else {
                return next;
            }
        }

        return undefined;
    }

    /**
     * Advance pointer until specified value is reached
     * @param value Predicate that returns true once value is found, or value to search for
     */
    public skipUntil(value: T | ((value: T) => boolean)): T | undefined {
        const predicate = this.isPredicate(value) ? value : (e: T) => e == value;

        while (!this.eof()) {
            const next = this.next();
            if (!predicate(next)) {
                continue;
            } else {
                return next;
            }
        }

        return undefined;
    }

    /**
     * Checks if the end of the stream is reached
     * @returns True if the end of stream is reached
     */
    public eof() {
        return this.index >= this.items.length;
    }

    /**
     * Set the pointer to the first position
     */
    public reset() {
        this.index = 0;
    }

    /**
     * Acquire items in stream
     * @returns {T[]} Array of items stream goes over
     */
    private _all() {
        return this.items;
    }

    private incrementPointer() {
        return this.index++;
    }

    private isPredicate(value: T | ((value: T) => boolean)): value is (value: T) => boolean {
        return typeof value == "function";
    }
}
