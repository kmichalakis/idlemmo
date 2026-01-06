import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useState } from 'react';

const JournalItem = ({ item }: { item: any }) => {
    const [expanded, setExpanded] = useState(false);

    return (
        <TouchableOpacity
            onPress={() => setExpanded(!expanded)}
            className="bg-white/40 p-3 rounded mb-2 border border-medieval-wood/20"
        >
            <View className="flex-row justify-between items-center">
                <Text className="font-bold text-medieval-dark text-lg">{item.quest.title}</Text>
                <Text className="text-xs text-medieval-stone">{expanded ? '▲' : '▼'}</Text>
            </View>

            {expanded && (
                <View className="mt-2">
                    <Text className="text-xs text-medieval-stone italic mb-2">Completed on {new Date(item.completedAt).toLocaleDateString()}</Text>
                    <Text className="text-sm text-medieval-wood mb-2">{item.quest.description}</Text>

                    {item.quest.rewards && (
                        <View className="bg-medieval-gold/10 p-2 rounded">
                            <Text className="text-xs font-bold text-medieval-gold">Rewards Earned:</Text>
                            <Text className="text-xs text-medieval-stone">
                                {Object.entries(item.quest.rewards).map(([k, v]) => `${v} ${k}`).join(', ')}
                            </Text>
                        </View>
                    )}
                </View>
            )}
        </TouchableOpacity>
    );
};

export const JournalView = ({ completedQuests }: { completedQuests: any[] }) => {
    return (
        <View className="flex-1 p-2">
            <Text className="text-xl font-bold text-medieval-wood mb-2 text-center">Quest Journal</Text>
            <Text className="text-xs text-medieval-stone text-center italic mb-4">Chronicles of your Heroic Deeds</Text>

            {completedQuests.length === 0 ? (
                <Text className="text-medieval-stone text-center italic mt-10">No completed quests yet.</Text>
            ) : (
                <FlatList
                    data={completedQuests}
                    keyExtractor={(item: any) => item.id}
                    renderItem={({ item }) => <JournalItem item={item} />}
                    contentContainerStyle={{ paddingBottom: 20 }}
                />
            )}
        </View>
    );
};
