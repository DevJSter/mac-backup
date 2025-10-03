/**
 * SIMPLE EVENT EMITTER - React Native compatible event handling
 */
type EventListener = (...args: any[]) => void;
export declare class EventEmitter {
    private events;
    /**
     * Add event listener
     */
    on(event: string, listener: EventListener): this;
    /**
     * Add one-time event listener
     */
    once(event: string, listener: EventListener): this;
    /**
     * Remove event listener
     */
    off(event: string, listener: EventListener): this;
    /**
     * Emit event to all listeners
     */
    emit(event: string, ...args: any[]): boolean;
    /**
     * Remove all listeners for event
     */
    removeAllListeners(event?: string): this;
    /**
     * Get listener count for event
     */
    listenerCount(event: string): number;
    /**
     * Get all event names
     */
    eventNames(): string[];
}
export {};
//# sourceMappingURL=EventEmitter.d.ts.map