import { View, Text, Button, TouchableOpacity, FlatList } from 'react-native';

export const MerchantModal = ({ modal, onClose, onBuy }: any) => {
    if (!modal || !modal.visible) return null;
    const { items, characterId } = modal;

    return (
        <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
            <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl h-3/4">
                <Text className="text-2xl font-bold text-medieval-wood mb-4 text-center">General Store</Text>
                <FlatList
                    data={items}
                    keyExtractor={i => i.id}
                    renderItem={({ item }) => (
                        <View className="flex-row justify-between items-center bg-white/50 p-3 rounded mb-2 border border-medieval-stone/20">
                            <View>
                                <Text className="font-bold text-medieval-dark">{item.name}</Text>
                                <Text className="text-xs text-medieval-stone">Price: {item.price}g</Text>
                                {item.stats && <Text className="text-xs text-blue-800">Stats: {JSON.stringify(item.stats)}</Text>}
                            </View>
                            <TouchableOpacity
                                onPress={() => onBuy(characterId, item.slug)}
                                className="bg-yellow-600 px-3 py-1 rounded"
                            >
                                <Text className="text-white font-bold">Buy</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                />
                <Button title="Close" onPress={onClose} color="#666" />
            </View>
        </View>
    );
};
