import { View, Text } from 'react-native';

export const ProgressBar = ({ current, max, label, color = 'bg-medieval-gold', suffix = 'XP' }: any) => {
    const pct = Math.min(100, Math.max(0, (current / max) * 100));
    return (
        <View className="w-full mt-1">
            <View className="flex-row justify-between mb-1">
                <Text className="text-xs text-medieval-wood font-bold">{label}</Text>
                <Text className="text-xs text-medieval-stone">{current} / {max} {suffix}</Text>
            </View>
            <View className="h-2 bg-medieval-stone/30 rounded overflow-hidden border border-medieval-stone/20">
                <View className={`h-full ${color}`} style={{ width: `${pct}%` }} />
            </View>
        </View>
    );
};
