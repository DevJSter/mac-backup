/**
 * MOCK REACT NATIVE MODULES - For development without React Native dependencies
 */
export declare const AsyncStorage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
    getAllKeys(): Promise<string[]>;
    multiRemove(keys: string[]): Promise<void>;
};
export declare const Platform: {
    OS: "ios" | "android" | "web";
    select: <T>(options: {
        ios?: T;
        android?: T;
        web?: T;
        default?: T;
    }) => T;
};
export declare const Linking: {
    canOpenURL(url: string): Promise<boolean>;
    openURL(url: string): Promise<void>;
    getInitialURL(): Promise<string | null>;
    addEventListener(type: string, listener: (event: {
        url: string;
    }) => void): {
        remove: () => void;
    };
};
export declare const AppState: {
    currentState: string;
    addEventListener(type: string, listener: (state: string) => void): {
        remove: () => void;
    };
};
declare const _default: {
    AsyncStorage: {
        getItem(key: string): Promise<string | null>;
        setItem(key: string, value: string): Promise<void>;
        removeItem(key: string): Promise<void>;
        getAllKeys(): Promise<string[]>;
        multiRemove(keys: string[]): Promise<void>;
    };
    Platform: {
        OS: "ios" | "android" | "web";
        select: <T>(options: {
            ios?: T;
            android?: T;
            web?: T;
            default?: T;
        }) => T;
    };
    Linking: {
        canOpenURL(url: string): Promise<boolean>;
        openURL(url: string): Promise<void>;
        getInitialURL(): Promise<string | null>;
        addEventListener(type: string, listener: (event: {
            url: string;
        }) => void): {
            remove: () => void;
        };
    };
    AppState: {
        currentState: string;
        addEventListener(type: string, listener: (state: string) => void): {
            remove: () => void;
        };
    };
};
export default _default;
//# sourceMappingURL=ReactNativeMocks.d.ts.map