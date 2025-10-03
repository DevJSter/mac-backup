/**
 * SIMPLE EVENT EMITTER - React Native compatible event handling
 */
export class EventEmitter {
    constructor() {
        this.events = new Map();
    }
    /**
     * Add event listener
     */
    on(event, listener) {
        if (!this.events.has(event)) {
            this.events.set(event, []);
        }
        this.events.get(event).push(listener);
        return this;
    }
    /**
     * Add one-time event listener
     */
    once(event, listener) {
        const onceWrapper = (...args) => {
            this.off(event, onceWrapper);
            listener(...args);
        };
        return this.on(event, onceWrapper);
    }
    /**
     * Remove event listener
     */
    off(event, listener) {
        const listeners = this.events.get(event);
        if (listeners) {
            const index = listeners.indexOf(listener);
            if (index > -1) {
                listeners.splice(index, 1);
            }
            if (listeners.length === 0) {
                this.events.delete(event);
            }
        }
        return this;
    }
    /**
     * Emit event to all listeners
     */
    emit(event, ...args) {
        const listeners = this.events.get(event);
        if (listeners && listeners.length > 0) {
            listeners.forEach(listener => {
                try {
                    listener(...args);
                }
                catch (error) {
                    console.error(`Error in event listener for '${event}':`, error);
                }
            });
            return true;
        }
        return false;
    }
    /**
     * Remove all listeners for event
     */
    removeAllListeners(event) {
        if (event) {
            this.events.delete(event);
        }
        else {
            this.events.clear();
        }
        return this;
    }
    /**
     * Get listener count for event
     */
    listenerCount(event) {
        const listeners = this.events.get(event);
        return listeners ? listeners.length : 0;
    }
    /**
     * Get all event names
     */
    eventNames() {
        return Array.from(this.events.keys());
    }
}
