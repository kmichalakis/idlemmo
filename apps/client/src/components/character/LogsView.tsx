import { View, Text, FlatList } from 'react-native';

export const LogsView = ({ logs }: { logs: any[] }) => (
    <View className="flex-1">
        <Text className="text-xl font-bold text-medieval-wood mb-2">Adventure Log</Text>
        <FlatList
            data={logs}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
                <Text className="text-medieval-stone mb-1 text-xs">
                    {new Date(item.createdAt).toLocaleTimeString()} - {item.message}
                </Text>
            )}
            ListEmptyComponent={<Text className="text-medieval-stone italic">No history yet.</Text>}
        />
    </View>
);
