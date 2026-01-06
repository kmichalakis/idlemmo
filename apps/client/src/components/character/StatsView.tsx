import { View, Text } from 'react-native';

export const StatsView = ({ character }: { character: any }) => {
    const killCounts = character.killCounts || {};
    const gatherCounts = character.gatherCounts || {};

    return (
        <View>
            <Text className="text-xl font-bold text-medieval-wood mb-2">Statistics</Text>

            <View className="mb-4 bg-medieval-paper border border-medieval-stone/50 p-3 rounded">
                <Text className="font-bold text-medieval-dark mb-2">Enemies Defeated</Text>
                {Object.keys(killCounts).length > 0 ? (
                    Object.entries(killCounts).map(([key, count]: any) => (
                        <View key={key} className="flex-row justify-between border-b border-medieval-stone/10 py-1">
                            <Text className="text-medieval-wood capitalize">{key.replace('_', ' ')}</Text>
                            <Text className="font-bold text-medieval-dark">{count}</Text>
                        </View>
                    ))
                ) : <Text className="text-medieval-stone italic">No kills yet.</Text>}
            </View>

            <View className="mb-4 bg-medieval-paper border border-medieval-stone/50 p-3 rounded">
                <Text className="font-bold text-medieval-dark mb-2">Resources Gathered</Text>
                {Object.keys(gatherCounts).length > 0 ? (
                    Object.entries(gatherCounts).map(([key, count]: any) => (
                        <View key={key} className="flex-row justify-between border-b border-medieval-stone/10 py-1">
                            <Text className="text-medieval-wood capitalize">{key.replace('_', ' ')}</Text>
                            <Text className="font-bold text-medieval-dark">{count}</Text>
                        </View>
                    ))
                ) : <Text className="text-medieval-stone italic">No resources gathered yet.</Text>}
            </View>
        </View>
    )
};
