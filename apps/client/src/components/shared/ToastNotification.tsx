import { View, Text } from 'react-native';

export const ToastNotification = ({ toast }: { toast: { visible: boolean, message: string } | null }) => {
    if (!toast || !toast.visible) return null;
    return (
        <View className="absolute top-12 left-0 right-0 items-center z-50">
            <View className="bg-medieval-wood/90 px-6 py-3 rounded-full border border-medieval-gold shadow-lg">
                <Text className="text-medieval-paper font-bold">{toast.message}</Text>
            </View>
        </View>
    );
};
