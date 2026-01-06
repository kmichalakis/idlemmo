import { View, Text, Button, TouchableOpacity, FlatList } from 'react-native';

export const EquipModal = ({ modal, onClose, onEquip, inventory }: any) => {
    if (!modal || !modal.visible) return null;
    const { slot, characterId } = modal;

    // Filter inventory for equippable items for this slot
    const equippable = inventory.filter((i: any) =>
        !i.isEquipped &&
        i.item.slot === slot
    );

    return (
        <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
            <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl h-3/4">
                <Text className="text-2xl font-bold text-medieval-wood mb-4 text-center">Equip {slot}</Text>

                {equippable.length === 0 ? (
                    <Text className="text-medieval-stone text-center italic mt-4">No gear found for this slot.</Text>
                ) : (
                    <FlatList
                        data={equippable}
                        keyExtractor={i => i.id}
                        renderItem={({ item }) => (
                            <View className="flex-row justify-between items-center bg-white/50 p-3 rounded mb-2 border border-medieval-stone/20">
                                <View>
                                    <Text className="font-bold text-medieval-dark">{item.item.name}</Text>
                                    {item.item.stats && (
                                        <Text className="text-xs text-medieval-stone">
                                            {Object.entries(item.item.stats).map(([k, v]) => `+${v} ${k}`).join(', ')}
                                        </Text>
                                    )}
                                </View>
                                <TouchableOpacity
                                    onPress={() => { onEquip(characterId, item.item.id); onClose(); }}
                                    className="bg-green-700 px-3 py-1 rounded"
                                >
                                    <Text className="text-white font-bold">Equip</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    />
                )}
                <Button title="Close" onPress={onClose} color="#666" />
            </View>
        </View>
    );
};
