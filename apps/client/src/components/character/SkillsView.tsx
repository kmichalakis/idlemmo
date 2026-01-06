import { View, Text, ScrollView } from 'react-native';
import { ProgressBar } from '../shared/ProgressBar';
import { getXpForNextLevel } from '../../utils/gameHelpers';

export const SkillsView = ({ skills, inventory, buffs, character }: { skills: any[], inventory: any[], buffs: any[], character: any }) => {
    // Helper to find bonuses from Gear AND Buffs
    const getBonus = (skillType: string) => {
        let bonus = 0;

        // 1. Gear Bonuses
        if (inventory) {
            const equipped = inventory.filter((i: any) => i.isEquipped);
            for (const eq of equipped) {
                if (eq.item.stats && eq.item.stats[skillType]) {
                    bonus += eq.item.stats[skillType];
                }
            }
        }

        // 2. Buff Bonuses
        if (buffs) {
            for (const buff of buffs) {
                if (buff.stat === skillType) {
                    bonus += buff.val;
                }
            }
        }

        return bonus;
    };

    return (
        <ScrollView className="flex-1">
            <Text className="text-xl font-bold text-medieval-wood mb-2">Skills</Text>

            {/* Battle Attributes */}
            <View className="bg-medieval-paper p-3 rounded mb-4 border border-medieval-wood">
                <Text className="font-bold text-medieval-wood mb-2 border-b border-medieval-stone/20 pb-1">Battle Attributes</Text>

                {/* Helper Stats Comp */}
                {[
                    { label: 'Attack', val: character.attack, icon: '⚔️' },
                    { label: 'Defense', val: character.defense, icon: '🛡️' },
                    { label: 'Vitality', val: character.vitality, icon: '❤️' },
                    { label: 'Speed', val: character.speed, icon: '👟' },
                    { label: 'Luck', val: character.luck, icon: '🍀' },
                ].map((stat) => (
                    <View key={stat.label} className="flex-row justify-between items-center mb-1">
                        <Text className="text-medieval-dark">{stat.icon} {stat.label}</Text>
                        <Text className="font-bold text-medieval-wood">{stat.val}</Text>
                    </View>
                ))}
            </View>

            <Text className="text-xl font-bold text-medieval-wood mb-2">Gathering Skills</Text>

            {/* Skills List */}
            {skills && skills.length > 0 ? (
                skills.map((skill: any) => {
                    const bonus = getBonus(skill.type);
                    return (
                        <View key={skill.id} className="bg-medieval-paper border border-medieval-stone/50 p-3 mb-2 rounded">
                            <View className="flex-row justify-between mb-1">
                                <Text className="text-medieval-dark font-bold capitalize">{skill.type}</Text>
                                <View className="flex-row">
                                    <Text className="text-medieval-wood font-bold">Lvl {skill.level}</Text>
                                    {bonus > 0 && <Text className="text-green-700 ml-1">(+{bonus})</Text>}
                                </View>
                            </View>
                            <ProgressBar
                                current={skill.experience}
                                max={getXpForNextLevel(skill.level)}
                                label="Experience"
                                color="bg-blue-600"
                            />
                        </View>
                    );
                })
            ) : (
                <Text className="text-medieval-stone italic">No gathering skills learned yet.</Text>
            )}

            {/* Active Buffs (Requested to be seen here) */}
            {buffs && buffs.length > 0 && (
                <View className="bg-blue-900/10 p-3 rounded mb-4 border border-blue-900/30 mt-4">
                    <Text className="font-bold text-blue-900 mb-2 border-b border-blue-900/20 pb-1">Active Potions</Text>
                    {buffs.map((buff: any, i: number) => (
                        <Text key={i} className="text-medieval-wood text-xs mb-1">
                            • {buff.name || 'Effect'}: +{buff.val} {buff.stat} ({buff.duration} battles left)
                        </Text>
                    ))}
                </View>
            )}
        </ScrollView>
    );
};
