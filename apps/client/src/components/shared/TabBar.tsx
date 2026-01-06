import { View, Text, TouchableOpacity } from 'react-native';

export const TabBar = ({ activeTab, onTabChange }: { activeTab: string, onTabChange: (t: string) => void }) => (
    <View className="flex-row mb-4 border-b border-medieval-wood">
        {['map', 'quests', 'inventory', 'gear', 'skills', 'stats', 'journal', 'logs'].map((tab) => (
            <TouchableOpacity
                key={tab}
                onPress={() => onTabChange(tab)}
                className={`flex-1 p-2 ${activeTab === tab ? 'bg-medieval-wood' : 'bg-medieval-paper'}`}
            >
                <Text className={`text-center font-bold capitalize ${activeTab === tab ? 'text-white' : 'text-medieval-wood'} text-[10px]`}>
                    {tab}
                </Text>
            </TouchableOpacity>
        ))}
    </View>
);
