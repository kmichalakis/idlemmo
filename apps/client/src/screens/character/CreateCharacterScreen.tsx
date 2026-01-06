import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';

const API_URL = 'http://localhost:3000';

export default function CreateCharacterScreen({ onCreated }: { onCreated: () => void }) {
    const { userToken } = useAuth();
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);

    const [error, setError] = useState('');

    const handleCreate = async () => {
        if (!name.trim()) {
            setError("Enter a name!");
            return;
        }

        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_URL}/characters`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${userToken}`
                },
                body: JSON.stringify({ name })
            });

            if (response.ok) {
                onCreated();
            } else {
                try {
                    const data = await response.json();
                    setError(data.details ? `${data.error}: ${data.details}` : (data.error || 'Failed to create character'));
                } catch {
                    setError(`Server Error: ${response.status}`);
                }
            }
        } catch (e: any) {
            setError(e.message || 'Network error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View className="flex-1 bg-medieval-paper p-6 pt-12">
            <Text className="text-3xl font-bold text-medieval-wood mb-2 text-center">New Hero</Text>
            <Text className="text-medieval-stone text-center mb-8">What is your name, traveler?</Text>

            <View className="mb-8">
                <Text className="text-medieval-wood font-bold mb-2 ml-1">Name</Text>
                <TextInput
                    className="bg-white border-2 border-medieval-wood rounded p-3 text-lg"
                    placeholder="Character Name"
                    value={name}
                    onChangeText={setName}
                />
                {error ? <Text className="text-red-700 font-bold mt-2 ml-1">{error}</Text> : null}
            </View>

            <TouchableOpacity
                onPress={handleCreate}
                disabled={loading}
                className={`p-4 rounded border-b-4 border-r-4 ${loading ? 'bg-medieval-stone' : 'bg-medieval-wood border-medieval-dark'
                    }`}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text className="text-white text-center font-bold text-xl">Start Journey</Text>
                )}
            </TouchableOpacity>
        </View>
    );
}
