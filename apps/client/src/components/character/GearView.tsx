import { View, Text, ScrollView, TouchableOpacity } from 'react-native';

export const GearView = ({ inventory, onOpenGear, onOpenEquip, character }: { inventory: any[], onOpenGear: (item: any) => void, onOpenEquip: (slot: string) => void, character: any }) => {
    const equipped = inventory.filter((i: any) => i.isEquipped);

    // Helper to find item in slot
    const getItem = (slot: string) => equipped.find((i: any) => i.item.slot === slot);

    // Calculate Total Stats
    const baseStats = {
        vitality: character.vitality || 1,
        attack: character.attack || 1,
        defense: character.defense || 1,
        luck: character.luck || 1,
        speed: character.speed || 1,
        maxHp: character.maxHp || 15
    };

    const bonusStats: any = { vitality: 0, attack: 0, defense: 0, luck: 0, speed: 0 };

    equipped.forEach((eq: any) => {
        if (eq.item.stats) {
            Object.entries(eq.item.stats).forEach(([key, val]) => {
                if (bonusStats[key] !== undefined) bonusStats[key] += (val as number);
            });
        }
    });

    // Add Active Buffs to Stats
    if (character.buffs) {
        character.buffs.forEach((buff: any) => {
            if (buff.stat && buff.val) {
                if (bonusStats[buff.stat] !== undefined) bonusStats[buff.stat] += buff.val;
            }
        });
    }

    const totalStats = {
        vitality: baseStats.vitality + bonusStats.vitality,
        attack: baseStats.attack + bonusStats.attack,
        defense: baseStats.defense + bonusStats.defense,
        luck: baseStats.luck + bonusStats.luck,
        speed: baseStats.speed + bonusStats.speed,
    };

    // Render a Slot Box
    const Slot = ({ label, slotName }: { label: string, slotName: string }) => {
        const item = getItem(slotName);
        return (
            <TouchableOpacity
                onPress={() => item ? onOpenGear(item) : onOpenEquip(slotName)}
                className={`w-[30%] h-24 bg-medieval-paper border m-1 items-center justify-center relative ${item ? 'border-medieval-gold' : 'border-medieval-stone/50'}`}
            >
                <Text className="text-[10px] text-medieval-stone absolute top-1">{label}</Text>
                {item ? (
                    <View className="items-center w-full px-1">
                        <Text className="text-xs text-medieval-wood font-bold text-center" numberOfLines={2}>{item.item.name}</Text>
                        <Text className="text-[8px] text-blue-800 mt-1">Info</Text>
                    </View>
                ) : (
                    <Text className="text-medieval-stone/30 text-2xl font-bold">+</Text>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <ScrollView>
            <Text className="text-xl font-bold text-medieval-wood mb-2">Equipment</Text>

            {/* Stats Panel */}
            <View className="bg-medieval-stone/10 p-3 rounded mb-4 border border-medieval-stone/30">
                <Text className="font-bold text-medieval-dark mb-2 border-b border-medieval-stone/20 pb-1">Attributes</Text>
                <View className="flex-row flex-wrap">
                    <View className="w-1/2 mb-1"><Text>❤️ Vit: {totalStats.vitality} <Text className="text-xs text-green-700">({baseStats.vitality}+{bonusStats.vitality})</Text></Text></View>
                    <View className="w-1/2 mb-1"><Text>⚔️ Atk: {totalStats.attack} <Text className="text-xs text-green-700">({baseStats.attack}+{bonusStats.attack})</Text></Text></View>
                    <View className="w-1/2 mb-1"><Text>🛡️ Def: {totalStats.defense} <Text className="text-xs text-green-700">({baseStats.defense}+{bonusStats.defense})</Text></Text></View>
                    <View className="w-1/2 mb-1"><Text>🍀 Lck: {totalStats.luck} <Text className="text-xs text-green-700">({baseStats.luck}+{bonusStats.luck})</Text></Text></View>
                    <View className="w-1/2 mb-1"><Text>⚡ Spd: {totalStats.speed} <Text className="text-xs text-green-700">({baseStats.speed}+{bonusStats.speed})</Text></Text></View>
                </View>
            </View>

            {/* Active Buffs */}
            {character.buffs && character.buffs.length > 0 && (
                <View className="bg-blue-900/10 p-3 rounded mb-4 border border-blue-900/30">
                    <Text className="font-bold text-blue-900 mb-2 border-b border-blue-900/20 pb-1">Active Effects</Text>
                    {character.buffs.map((buff: any, i: number) => (
                        <Text key={i} className="text-medieval-wood text-xs mb-1">
                            • {buff.name || 'Unknown Effect'}: +{buff.val} {buff.stat} ({buff.duration} battles left)
                        </Text>
                    ))}
                </View>
            )}

            {/* Paper Doll */}
            <View className="items-center">
                {/* Head */}
                <View className="flex-row justify-center w-full mb-1">
                    <Slot label="Head" slotName="head" />
                </View>

                {/* Upper Body Row */}
                <View className="flex-row justify-center w-full mb-1">
                    <Slot label="Left Hand" slotName="left_hand" />
                    <Slot label="Torso" slotName="torso" />
                    <Slot label="Right Hand" slotName="right_hand" />
                </View>

                {/* Lower Body Row */}
                <View className="flex-row justify-center w-full mb-1">
                    <Slot label="Hands" slotName="hands" />
                    <Slot label="Legs" slotName="legs" />
                    <Slot label="Feet" slotName="feet" />
                </View>

                {/* Accessories Row */}
                <View className="flex-row justify-center w-full mb-1">
                    <Slot label="Necklace" slotName="necklace" />
                    <Slot label="Pendant" slotName="pendant" />
                    <Slot label="Ring" slotName="ring" />
                </View>

                {/* Tools */}
                <View className="flex-row justify-center w-full mt-2 border-t border-medieval-stone/20 pt-2">
                    <Slot label="Tool" slotName="tool" />
                </View>
            </View>

        </ScrollView>
    );
}
