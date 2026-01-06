import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';

const API_URL = 'http://localhost:3000'; // Make sure this matches your dev env

export default function LoginScreen() {
    const { signIn } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = async () => {
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await response.json();
            if (data.token) {
                await signIn(data.token, data.user);
            } else {
                alert('Login failed');
            }
        } catch (e) {
            alert('Network error');
        }
    };

    const handleGuestLogin = async () => {
        try {
            const response = await fetch(`${API_URL}/auth/guest`, {
                method: 'POST',
            });
            const data = await response.json();
            if (data.token) {
                await signIn(data.token, data.user);
            }
        } catch (e) {
            alert('Guest login failed');
        }
    };

    return (
        <View className="flex-1 justify-center items-center bg-medieval-paper p-4">
            <Text className="text-4xl font-bold text-medieval-wood mb-8">Idle MMO</Text>

            <View className="w-full max-w-sm">
                <TextInput
                    className="bg-white border border-medieval-wood rounded p-3 mb-4 text-lg"
                    placeholder="Email"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                />
                <TextInput
                    className="bg-white border border-medieval-wood rounded p-3 mb-6 text-lg"
                    placeholder="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />

                <TouchableOpacity onPress={handleLogin} className="bg-medieval-wood p-4 rounded mb-4">
                    <Text className="text-white text-center font-bold text-lg">Login</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleGuestLogin} className="bg-medieval-stone p-4 rounded">
                    <Text className="text-white text-center font-bold text-lg">Play as Guest</Text>
                </TouchableOpacity>

                {/* Placeholder for Google Auth */}
                <View className="mt-4 border-t border-medieval-wood/30 pt-4">
                    <Text className="text-center text-medieval-dark/60 italic">Google Auth coming soon</Text>
                </View>
            </View>
        </View>
    );
}
