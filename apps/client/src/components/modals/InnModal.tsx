
import { View, Text, TouchableOpacity, Modal, ScrollView, Alert } from 'react-native';
import { useState } from 'react';

const WORKERS = [
    { type: 'dummy', name: 'Dummy Fighter', comfort: 1, desc: 'Lvl 1 Battle. Needs Comfort 1.' },
    { type: 'lumberjack', name: 'Lumberjack', comfort: 1, desc: 'Lvl 1 Woodcutting. Needs Comfort 1.' },
    { type: 'experienced_lumberjack', name: 'Exp. Lumberjack', comfort: 2, desc: 'Lvl 5 Woodcutting. Needs Comfort 2.' }
];

export const InnModal = ({ visible, onClose, onHire }: any) => {

    const handleHire = (type: string) => {
        onHire(type);
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-center items-center bg-black/50 p-4">
                <View className="bg-medieval-paper w-full h-[60%] border-4 border-medieval-wood rounded-lg p-4">
                    <View className="flex-row justify-between items-center mb-4 border-b border-medieval-wood/50 pb-2">
                        <Text className="text-2xl font-bold text-medieval-wood">The Inn</Text>
                        <TouchableOpacity onPress={onClose} className="bg-red-800 px-3 py-1 rounded">
                            <Text className="text-white font-bold">X</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView className="flex-1">
                        <Text className="text-medieval-stone italic mb-4">
                            "Looking for work? Or looking to hire?"
                        </Text>

                        {WORKERS.map((w) => (
                            <View key={w.type} className="bg-medieval-wood/10 p-3 rounded mb-2 border border-medieval-wood/30">
                                <View className="flex-row justify-between items-center mb-1">
                                    <Text className="font-bold text-lg text-medieval-wood">{w.name}</Text>
                                    <Text className="text-sm font-bold text-medieval-gold">Free</Text>
                                </View>
                                <Text className="text-medieval-stone text-xs mb-2">{w.desc}</Text>
                                <TouchableOpacity
                                    onPress={() => handleHire(w.type)}
                                    className="bg-green-700 p-2 rounded border border-green-900"
                                >
                                    <Text className="text-white text-center font-bold">Hire</Text>
                                </TouchableOpacity>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};
