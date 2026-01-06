import * as React from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

type AuthContextType = {
    signIn: (token: string, user?: any) => Promise<void>;
    signOut: () => Promise<void>;
    userToken: string | null;
    user: any | null;
    isLoading: boolean;
};

const AuthContext = React.createContext<AuthContextType | null>(null);

const setItem = async (key: string, value: string) => {
    if (Platform.OS === 'web') {
        localStorage.setItem(key, value);
    } else {
        await SecureStore.setItemAsync(key, value);
    }
};

const getItem = async (key: string) => {
    if (Platform.OS === 'web') {
        return localStorage.getItem(key);
    } else {
        return await SecureStore.getItemAsync(key);
    }
};

const deleteItem = async (key: string) => {
    if (Platform.OS === 'web') {
        localStorage.removeItem(key);
    } else {
        await SecureStore.deleteItemAsync(key);
    }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [userToken, setUserToken] = React.useState<string | null>(null);
    const [user, setUser] = React.useState<any | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        const restoreToken = async () => {
            let token: string | null = null;
            try {
                token = await getItem('userToken');
                const storedUser = await getItem('user');
                if (storedUser) setUser(JSON.parse(storedUser));
            } catch (e) {
                // Restoring token failed
                console.error("Failed to restore token", e);
            }
            setUserToken(token);
            setIsLoading(false);
        };

        restoreToken();
    }, []);

    const authContext = React.useMemo(
        () => ({
            signIn: async (token: string, userData?: any) => {
                await setItem('userToken', token);
                if (userData) {
                    await setItem('user', JSON.stringify(userData));
                    setUser(userData);
                }
                setUserToken(token);
            },
            signOut: async () => {
                await deleteItem('userToken');
                await deleteItem('user');
                setUserToken(null);
                setUser(null);
            },
            userToken,
            user,
            isLoading,
        }),
        [userToken, user, isLoading]
    );

    return (
        <AuthContext.Provider value={authContext}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = React.useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
