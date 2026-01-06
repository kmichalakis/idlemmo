import { View, Text, Button } from 'react-native';

export const QuestModal = ({ modal, onClose, onAction }: any) => {
    if (!modal || !modal.visible) return null;
    const { quest, characterId, accepted, completed } = modal;

    return (
        <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
            <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl">
                <Text className="text-2xl font-bold text-medieval-wood mb-2">{quest.title}</Text>
                <Text className="text-medieval-stone italic mb-4">{quest.description}</Text>

                <View className="mb-4 bg-medieval-stone/10 p-3 rounded">
                    <Text className="font-bold text-medieval-dark mb-1">Requirements:</Text>
                    {quest.requirements ? Object.entries(quest.requirements).map(([key, val]) => (
                        <Text key={key} className="text-medieval-wood capitalize">- {String(val)} {key.replace('_', ' ')}</Text>
                    )) : <Text className="text-medieval-stone text-xs">None</Text>}
                </View>

                <View className="mb-6 bg-medieval-stone/10 p-3 rounded">
                    <Text className="font-bold text-medieval-dark mb-1">Rewards:</Text>
                    {quest.rewards ? Object.entries(quest.rewards).map(([key, val]) => (
                        <Text key={key} className="text-medieval-wood capitalize">- {String(val)} {key.replace('_', ' ')}</Text>
                    )) : <Text className="text-medieval-stone text-xs">Nothing</Text>}
                </View>

                <View className="flex-row justify-end space-x-2">
                    <Button title="Close" onPress={onClose} color="#666" />
                    {completed ? (
                        <Text className="text-green-700 font-bold self-center ml-2">Completed</Text>
                    ) : accepted ? (
                        <Button title="Complete" onPress={() => onAction(characterId, 'complete', quest.id)} color="#2f855a" />
                    ) : (
                        <Button title="Accept" onPress={() => onAction(characterId, 'accept', quest.id)} color="#8b5a2b" />
                    )}
                </View>
            </View>
        </View>
    );
};
