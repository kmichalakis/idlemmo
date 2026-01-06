import { View, Text, Button, TouchableOpacity } from 'react-native';
import { useState, useEffect } from 'react';

export const ItemActionModal = ({ modal, onClose, onAction }: any) => {
    const [dropQty, setDropQty] = useState(1);

    useEffect(() => {
        if (modal?.quantity) setDropQty(1);
    }, [modal]);

    if (!modal || !modal.visible) return null;
    const { item, characterId, quantity } = modal;

    const increment = () => setDropQty(prev => Math.min(quantity, prev + 1));
    const decrement = () => setDropQty(prev => Math.max(1, prev - 1));
    const setMax = () => setDropQty(quantity);

    return (
        <View className="absolute inset-0 z-50 bg-black/60 items-center justify-center p-4">
            <View className="bg-medieval-paper w-72 border-2 border-medieval-wood rounded p-4 shadow-xl">
                <Text className="text-lg font-bold text-medieval-wood text-center mb-1">{item.name}</Text>
                <Text className="text-xs text-medieval-stone text-center mb-4 italic">{item.type} (Owned: {quantity})</Text>

                {/* Actions based on type */}
                {item.type === 'equipment' && (
                    <TouchableOpacity
                        onPress={() => onAction('equip', characterId, item.id)}
                        className="bg-green-700 p-2 rounded mb-2"
                    >
                        <Text className="text-white text-center font-bold">Equip</Text>
                    </TouchableOpacity>
                )}

                {(item.type === 'consumable' || item.type === 'potion') && (
                    <TouchableOpacity
                        onPress={() => onAction('use', characterId, item.id)}
                        className="bg-blue-700 p-2 rounded mb-2"
                    >
                        <Text className="text-white text-center font-bold">Use / Drink</Text>
                    </TouchableOpacity>
                )}

                {/* Stats / Modifiers Section */}
                {item.stats && (
                    <View className="bg-medieval-stone/10 p-2 rounded mb-2 border border-medieval-stone/30">
                        <Text className="text-medieval-dark font-bold text-center text-xs mb-1">Modifiers</Text>
                        {Object.entries(item.stats).map(([key, val]: any) => {
                            // Handle complex buff object
                            if (key === 'buff' && typeof val === 'object') {
                                return (
                                    <Text key={key} className="text-medieval-wood text-xs text-center">
                                        Buffers: +{val.val} {val.stat.toUpperCase()} ({val.duration} turns)
                                    </Text>
                                );
                            }
                            // Handle flat stats
                            return (
                                <Text key={key} className="text-medieval-wood text-xs text-center capitalize">
                                    {key}: +{val}
                                </Text>
                            );
                        })}
                    </View>
                )}

                {/* Drop Section */}
                <View className="bg-red-900/10 p-2 rounded mb-2 border border-red-900/30">
                    <Text className="text-red-900 font-bold text-center text-xs mb-2">Drop Amount</Text>
                    <View className="flex-row justify-center items-center mb-2 space-x-2">
                        <TouchableOpacity onPress={decrement} className="bg-medieval-wood p-2 rounded w-8 items-center"><Text className="text-white font-bold">-</Text></TouchableOpacity>
                        <Text className="text-medieval-wood font-bold text-lg w-12 text-center">{dropQty}</Text>
                        <TouchableOpacity onPress={increment} className="bg-medieval-wood p-2 rounded w-8 items-center"><Text className="text-white font-bold">+</Text></TouchableOpacity>
                        <TouchableOpacity onPress={setMax} className="bg-red-800 p-2 rounded ml-2"><Text className="text-white text-xs font-bold">MAX</Text></TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        onPress={() => onAction('drop', characterId, item.id, dropQty)}
                        className="bg-red-800 p-2 rounded"
                    >
                        <Text className="text-white text-center font-bold">Drop {dropQty} Item(s)</Text>
                    </TouchableOpacity>
                </View>

                <Button title="Cancel" onPress={onClose} color="#666" />
            </View>
        </View>
    );
};
