import { View, Text, TouchableOpacity, ScrollView } from 'react-native';

export const QuestsView = ({ quests, inventory, onTeleport }: { quests: any[], inventory: any[], onTeleport: (x: number, y: number) => void }) => {
    return (
        <ScrollView className="flex-1">
            <Text className="text-xl font-bold text-medieval-wood mb-2">Active Quests</Text>
            {(!quests || quests.length === 0) ? (
                <Text className="text-medieval-stone italic">No active quests.</Text>
            ) : (
                quests.map((cq: any) => {
                    const quest = cq.quest;
                    const npc = quest.npcs?.[0]; // Assuming 1 NPC for now
                    const location = npc?.locations?.[0]?.location;

                    return (
                        <View key={cq.id} className="bg-medieval-paper border border-medieval-stone/50 p-3 mb-2 rounded">
                            <Text className="text-lg font-bold text-medieval-dark">{quest.title}</Text>
                            <Text className="text-medieval-stone text-xs mb-2 italic">{quest.description}</Text>

                            {/* Requirements */}
                            {quest.requirements && (
                                <View className="mb-2 bg-medieval-stone/10 p-2 rounded">
                                    <Text className="font-bold text-medieval-wood text-xs mb-1">Requirements:</Text>
                                    {Object.entries(quest.requirements).map(([slug, qty]: any) => {
                                        const itemInBag = inventory.find((i: any) => i.item.slug === slug);
                                        const currentQty = itemInBag ? itemInBag.quantity : 0;
                                        const isMet = currentQty >= qty;
                                        return (
                                            <Text key={slug} className={`text-xs ${isMet ? 'text-green-700' : 'text-red-700'}`}>
                                                • {slug.replace('_', ' ')}: {currentQty}/{qty} {isMet ? '✔' : ''}
                                            </Text>
                                        );
                                    })}
                                </View>
                            )}

                            {/* Turn-in Info */}
                            {npc && (
                                <View className="mt-1 flex-row justify-between items-center">
                                    <Text className="text-xs text-blue-800 font-bold flex-1">
                                        Turn in to: {npc.name} {location ? `at ${location.name} (${location.x}, ${location.y})` : ''}
                                    </Text>
                                    {location && (
                                        <TouchableOpacity
                                            onPress={() => onTeleport(location.x, location.y)}
                                            className="bg-medieval-wood px-2 py-1 rounded ml-2"
                                        >
                                            <Text className="text-xs text-white">Teleport</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            )}
                        </View>
                    );
                })
            )}
        </ScrollView>
    );
};
