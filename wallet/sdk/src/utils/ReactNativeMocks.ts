/**
 * MOCK REACT NATIVE MODULES - For development without React Native dependencies
 */

// Mock AsyncStorage
export const AsyncStorage = {
  async getItem(key: string): Promise<string | null> {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
    return null;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  },

  async getAllKeys(): Promise<string[]> {
    if (typeof localStorage !== 'undefined') {
      return Object.keys(localStorage);
    }
    return [];
  },

  async multiRemove(keys: string[]): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      keys.forEach(key => localStorage.removeItem(key));
    }
  }
};

// Mock Platform
export const Platform = {
  OS: 'web' as 'ios' | 'android' | 'web',
  select: <T>(options: { ios?: T; android?: T; web?: T; default?: T }): T => {
    return options.web || options.default as T;
  }
};

// Mock Linking
export const Linking = {
  async canOpenURL(url: string): Promise<boolean> {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  },

  async openURL(url: string): Promise<void> {
    if (typeof window !== 'undefined' && window.open) {
      window.open(url, '_blank');
    } else {
      // For React Native environment, we need the app to handle this
      console.log('📱 Would open URL:', url);
      // The React Native app should handle the actual opening via its own Linking API
    }
  },

  async getInitialURL(): Promise<string | null> {
    if (typeof window !== 'undefined') {
      return window.location.href;
    }
    return null;
  },

  addEventListener(type: string, listener: (event: { url: string }) => void) {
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
  addEventListener(type: string, listener: (state: string) => void) {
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