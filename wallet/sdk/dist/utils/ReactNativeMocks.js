/**
 * MOCK REACT NATIVE MODULES - For development without React Native dependencies
 */
// Mock AsyncStorage
export const AsyncStorage = {
    async getItem(key) {
        if (typeof localStorage !== 'undefined') {
            return localStorage.getItem(key);
        }
        return null;
    },
    async setItem(key, value) {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(key, value);
        }
    },
    async removeItem(key) {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(key);
        }
    },
    async getAllKeys() {
        if (typeof localStorage !== 'undefined') {
            return Object.keys(localStorage);
        }
        return [];
    },
    async multiRemove(keys) {
        if (typeof localStorage !== 'undefined') {
            keys.forEach(key => localStorage.removeItem(key));
        }
    }
};
// Mock Platform
export const Platform = {
    OS: 'web',
    select: (options) => {
        return options.web || options.default;
    }
};
// Mock Linking
export const Linking = {
    async canOpenURL(url) {
        try {
            new URL(url);
            return true;
        }
        catch {
            return false;
        }
    },
    async openURL(url) {
        if (typeof window !== 'undefined' && window.open) {
            window.open(url, '_blank');
        }
        else {
            // For React Native environment, we need the app to handle this
            console.log('📱 Would open URL:', url);
            // The React Native app should handle the actual opening via its own Linking API
        }
    },
    async getInitialURL() {
        if (typeof window !== 'undefined') {
            return window.location.href;
        }
        return null;
    },
    addEventListener(type, listener) {
        // Mock implementation - in real React Native this would handle deep links
        return {
            remove: () => {
                // Cleanup function
            }
        };
    }
};
// Mock AppState
export const AppState = {
    currentState: 'active',
    addEventListener(type, listener) {
        // Mock implementation
        return {
            remove: () => {
                // Cleanup function
            }
        };
    }
};
export default {
    AsyncStorage,
    Platform,
    Linking,
    AppState
};
