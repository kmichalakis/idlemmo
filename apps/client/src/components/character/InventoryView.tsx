import { View, Text, FlatList, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useState } from 'react';
import { getItemIcon } from '../../utils/gameHelpers';
import { ItemActionModal } from '../modals/ItemActionModal';

export const InventoryView = ({ inventory, onEquip, onUse, onDrop }: { inventory: any[], onEquip: (c: string, i: string) => void, onUse: (c: string, i: string) => void, onDrop: (c: string, i: string, a: number) => void }) => {
    const unequipped = inventory.filter((i: any) => !i.isEquipped);
    const [actionItem, setActionItem] = useState<any>(null);

    const handleAction = (type: string, charId: string, itemId: string, amount: number = 1) => {
        if (type === 'equip') onEquip(charId, itemId);
        if (type === 'use') onUse(charId, itemId);
        if (type === 'drop') onDrop(charId, itemId, amount);
        setActionItem(null);
    };

    // Responsive Grid
    const { width } = useWindowDimensions();
    const numColumns = width > 600 ? 10 : 5; // Landscape vs Portrait
    const gap = 4;

    return (
        <View className="flex-1">
            <Text className="text-xl font-bold text-medieval-wood mb-2">Inventory</Text>

            <ItemActionModal
                modal={actionItem}
                onClose={() => setActionItem(null)}
                onAction={handleAction}
            />

            <FlatList
                key={numColumns} // Force re-render on orientation change
                data={unequipped}
                keyExtractor={(i) => i.id}
                numColumns={numColumns}
                columnWrapperStyle={{ gap }}
                renderItem={({ item }) => {
                    if (!item || !item.item) return null;
                    const bgClass = item.item.rarity === 'rare' ? 'bg-blue-100' :
                        item.item.rarity === 'legendary' ? 'bg-yellow-100' : 'bg-medieval-paper';

                    return (
                        <TouchableOpacity
                            onPress={() => setActionItem({ visible: true, item: item.item, quantity: item.quantity, characterId: item.characterId })}
                            style={{ width: `${100 / numColumns - 2}%` }} // Dynamic width style instead of class
                            className={`aspect-square mb-1 p-1 rounded border border-medieval-wood relative ${bgClass} items-center justify-between overflow-hidden`}
                        >
                            {/* Qty Badge */}
                            <View className="absolute top-0 right-0 bg-medieval-wood px-1 rounded-bl shadow-sm z-10">
                                <Text className="text-[6px] text-white font-bold">x{item.quantity}</Text>
                            </View>

                            {/* Name */}
                            <Text className="text-[6px] font-bold text-medieval-dark text-center mt-3 leading-tight" numberOfLines={1}>
                                {item.item.name}
                            </Text>

                            {/* Icon */}
                            <Text className="text-xl -my-1">{getItemIcon(item.item)}</Text>

                            {/* Type & Stats */}
                            <View className="items-center w-full">
                                <Text className="text-[5px] uppercase text-medieval-stone mb-[1px]">{item.item.type.substring(0, 4)}</Text>
                                {item.item.stats && (
                                    <Text className="text-[5px] text-medieval-wood font-bold" numberOfLines={1}>
                                        {Object.entries(item.item.stats).map(([k, v]) => `+${v} ${k.substring(0, 1)}`).join(',')}
                                    </Text>
                                )}
                            </View>
                        </TouchableOpacity>
                    );
                }}
                ListEmptyComponent={<Text className="text-center text-medieval-stone italic mt-4">Bag is empty.</Text>}
            />
        </View>
    );
};
