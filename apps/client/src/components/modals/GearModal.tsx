import { View, Text, Button } from 'react-native';

export const GearModal = ({ modal, onClose, onUnequip }: any) => {
    if (!modal || !modal.visible) return null;
    const { item } = modal;

    return (
        <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
            <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl">
                <Text className="text-2xl font-bold text-medieval-wood mb-2 text-center">{item.item.name}</Text>
                <Text className="text-medieval-stone text-center mb-4 capitalize">Slot: {item.item.slot}</Text>

                <View className="mb-6 bg-medieval-stone/10 p-3 rounded">
                    <Text className="font-bold text-medieval-dark mb-1">Attributes:</Text>
                    {item.item.stats ? Object.entries(item.item.stats).map(([key, val]) => (
                        <Text key={key} className="text-medieval-wood capitalize">- {String(val)} {key}</Text>
                    )) : <Text className="text-medieval-stone text-xs">No stats</Text>}
                </View>

                <View className="flex-row justify-center space-x-4">
                    <Button title="Close" onPress={onClose} color="#666" />
                    <Button title="Unequip" onPress={() => { onUnequip(item.characterId, item.item.id); onClose(); }} color="#c53030" />
                </View>
            </View>
        </View>
    );
};
