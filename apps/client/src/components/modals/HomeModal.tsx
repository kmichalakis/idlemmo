import { View, Text, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useState, useEffect } from 'react';

const WORKER_INFO: Record<string, string> = {
    'dummy': 'Can only battle.',
    'lumberjack': 'Lvl 1 Woodcutting',
    'experienced_lumberjack': 'Lvl 5 Woodcutting'
};

export const HomeModal = ({
    visible, onClose, home, inventory, onBuildFurniture, onRemoveFurniture, onDismissWorker, onRecallWorker, onUpgradeHome, onFinishUpgrade
}: {
    visible: boolean,
    onClose: () => void,
    home: any,
    inventory: any[],
    onBuildFurniture: (slug: string) => void,
    onRemoveFurniture?: (furnitureId: string) => void,
    onDismissWorker: (workerId: string) => void,
    onRecallWorker: (workerId: string) => void,
    onUpgradeHome: () => void,
    onFinishUpgrade: () => void
}) => {
    const [selectedFurniture, setSelectedFurniture] = useState<any>(null);
    const [upgradeTimeLeft, setUpgradeTimeLeft] = useState(0);

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h > 0 ? h + 'hr' : ''}${m > 0 ? m + 'min' : ''}${s}sec`;
    };

    // Timer for Upgrade
    useEffect(() => {
        if (visible && home?.activeUpgrade) {
            const updateTimer = () => {
                const now = new Date().getTime();
                const start = new Date(home.activeUpgrade.startTime).getTime();
                // Duration is already in ms from server. Default 120s = 120000ms.
                const duration = home.activeUpgrade.duration || 120000;
                const end = start + duration;
                const remaining = Math.max(0, Math.ceil((end - now) / 1000));
                setUpgradeTimeLeft(remaining);
            };
            updateTimer();
            const interval = setInterval(updateTimer, 1000);
            return () => clearInterval(interval);
        }
    }, [visible, home?.activeUpgrade]);

    // Calculate Beds
    const beds = (home?.furniture || []).filter((f: any) => f.type === 'bed' || f.itemSlug === 'beginner_bed');
    const bedCount = beds.length;
    const maxBeds = (home?.level || 1) + 1;

    // Workers
    const workers = home?.workers || [];
    const workerCount = workers.length;

    // Filter Inventory for Beds
    const inventoryBeds = inventory.filter((i: any) => i.item.type === 'bed');

    const handlePlace = () => {
        if (!selectedFurniture) return;
        // Let backend handle validation for consistent error toasts
        onBuildFurniture(selectedFurniture.item.slug);
        setSelectedFurniture(null);
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-center items-center bg-black/50 p-4">
                <View className="bg-medieval-paper w-full h-[80%] border-4 border-medieval-wood rounded-lg p-4">
                    <View className="flex-row justify-between items-center mb-4 border-b border-medieval-wood/50 pb-2">
                        <Text className="text-2xl font-bold text-medieval-wood">Your Home (Lvl {home?.level || 1})</Text>
                        <TouchableOpacity onPress={onClose} className="bg-red-800 px-3 py-1 rounded">
                            <Text className="text-white font-bold">X</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView className="flex-1">
                        <Text className="text-medieval-stone italic mb-4">A humble abode in the wild.</Text>

                        {/* Status */}
                        <View className="bg-medieval-stone/10 p-3 rounded border border-medieval-wood/30 mb-4">
                            <Text className="font-bold text-medieval-wood mb-2">Comfort & Stats</Text>
                            <Text className="text-medieval-stone">• Beds: {bedCount} / {maxBeds}</Text>
                            <Text className="text-medieval-stone">• Workers: {workerCount} / {bedCount}</Text>
                            <Text className="text-medieval-stone">• Total Comfort: {beds.reduce((acc: number, b: any) => acc + (b.stats?.comfort || 1), 0)}</Text>
                        </View>

                        {/* Workers List */}
                        <Text className="text-lg font-bold text-medieval-wood mb-2">Workers</Text>
                        {workers.length === 0 ? (
                            <Text className="text-medieval-stone italic mb-4">No workers hired.</Text>
                        ) : (
                            workers.map((w: any) => {
                                // Calculate Estimate
                                let estimate = '';
                                if (w.jobType && w.jobType !== 'battle' && w.jobLocation) {
                                    const loc = w.jobLocation;
                                    const min = loc.minYield || 1;
                                    const max = loc.maxYield || 1;
                                    const cooldown = loc.cooldown || 300;

                                    const cyclesPerHour = 3600 / cooldown;
                                    const avgYield = (min + max) / 2;
                                    const baseOutput = avgYield * cyclesPerHour;

                                    // Efficiency
                                    const skillName = w.jobType;
                                    const reqs = loc.skillRequired || {};
                                    const reqLevel = reqs[skillName] || 1;

                                    // Map worker type to level (Hardcoded for now on client or duplicated config)
                                    let workerLevel = 1;
                                    if (w.type === 'experienced_lumberjack') workerLevel = 5;
                                    if (w.type === 'dummy') workerLevel = 0;

                                    const diff = workerLevel - reqLevel;
                                    const eff = 0.5 + (diff * 0.10);

                                    const totalPerHour = Math.floor(baseOutput * eff);
                                    estimate = `Est. ~${totalPerHour}/hr`;
                                }

                                return (
                                    <View key={w.id} className="bg-medieval-wood/10 p-2 rounded mb-1 flex-row justify-between items-center">
                                        <View>
                                            <Text className="font-bold text-medieval-dark">{w.name}</Text>
                                            <Text className="text-xs text-medieval-stone italic">{WORKER_INFO[w.type] || 'Unknown Worker'}</Text>
                                            <Text className="text-xs text-medieval-stone font-bold mt-1">
                                                {w.jobType ? `Status: Working (${w.jobType})` : 'Status: Idle at Home'}
                                            </Text>
                                            {w.jobLocation && (
                                                <Text className="text-xs text-amber-700 font-bold">
                                                    @ {w.jobLocation.name}
                                                </Text>
                                            )}

                                            {/* Level & XP */}
                                            <View className="w-40 mt-1">
                                                <View className="flex-row justify-between mb-1">
                                                    <Text className="text-[10px] text-medieval-stone font-bold">Lvl {w.level || 1}</Text>
                                                    <Text className="text-[10px] text-medieval-stone">{w.xp || 0}/{(w.level || 1) * 100} XP</Text>
                                                </View>
                                                <View className="h-1.5 bg-gray-300 rounded overflow-hidden">
                                                    <View
                                                        className="h-full bg-blue-600 rounded"
                                                        style={{ width: `${Math.min(100, ((w.xp || 0) / ((w.level || 1) * 100)) * 100)}%` }}
                                                    />
                                                </View>
                                            </View>

                                            {estimate ? <Text className="text-xs text-green-700 font-bold mt-1">{estimate}</Text> : null}
                                        </View>
                                        <View className="flex-row">
                                            {w.jobType && (
                                                <TouchableOpacity onPress={() => onRecallWorker(w.id)} className="bg-amber-600 px-2 py-1 rounded mr-2">
                                                    <Text className="text-white text-xs">Recall</Text>
                                                </TouchableOpacity>
                                            )}
                                            <TouchableOpacity onPress={() => onDismissWorker(w.id)} className="bg-red-700 px-2 py-1 rounded">
                                                <Text className="text-white text-xs">Dismiss</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                );
                            })
                        )}

                        {/* Furniture List */}
                        <Text className="text-lg font-bold text-medieval-wood mb-2 mt-4">Furniture Placed</Text>
                        {(!home?.furniture || home.furniture.length === 0) ? (
                            <Text className="text-medieval-stone italic mb-4">Empty.</Text>
                        ) : (
                            home.furniture.map((f: any, idx: number) => (
                                <View key={idx} className="bg-medieval-wood/10 p-2 rounded mb-1 flex-row justify-between items-center">
                                    <View>
                                        <Text className="font-bold capitalize">{f.itemSlug.replace(/_/g, ' ')}</Text>
                                        <Text className="text-xs text-medieval-stone">Comfort: {f.stats?.comfort || 1}</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => onRemoveFurniture && onRemoveFurniture(f.id)} className="bg-red-700 px-2 py-1 rounded">
                                        <Text className="text-white text-xs">Remove</Text>
                                    </TouchableOpacity>
                                </View>
                            ))
                        )}

                        {/* Build Section */}
                        <Text className="text-lg font-bold text-medieval-wood mt-4 mb-2">Place Furniture</Text>
                        {inventoryBeds.length === 0 ? (
                            <Text className="text-medieval-stone italic">You have no furniture to place.</Text>
                        ) : (
                            <View>
                                {inventoryBeds.map((invItem: any) => (
                                    <TouchableOpacity
                                        key={invItem.id}
                                        onPress={() => setSelectedFurniture(invItem)}
                                        className={`p-3 mb-2 rounded border ${selectedFurniture?.id === invItem.id ? 'bg-medieval-gold border-medieval-wood' : 'bg-medieval-paper border-medieval-stone/30'}`}
                                    >
                                        <Text className="font-bold">{invItem.item.name} (x{invItem.quantity})</Text>
                                    </TouchableOpacity>
                                ))}
                                {selectedFurniture && (
                                    <TouchableOpacity onPress={handlePlace} className="bg-green-700 py-3 rounded mt-2 border border-green-900">
                                        <Text className="text-white text-center font-bold">Place {selectedFurniture.item.name}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                    </ScrollView>

                    {/* Upgrade Section */}
                    <View className="mt-4 p-3 bg-medieval-stone/10 border border-medieval-wood/50 rounded">
                        <Text className="font-bold text-lg text-medieval-wood mb-1">Home Improvement</Text>
                        {home?.activeUpgrade ? (

                            <View>
                                <Text className="text-medieval-dark font-bold mb-2">
                                    Expansion in progress: {formatTime(upgradeTimeLeft)} remaining
                                </Text>
                                {upgradeTimeLeft === 0 ? (
                                    <TouchableOpacity onPress={onFinishUpgrade} className="bg-green-700 py-2 rounded">
                                        <Text className="text-white text-center font-bold">Finish Upgrade</Text>
                                    </TouchableOpacity>
                                ) : (
                                    <Text className="text-xs text-medieval-stone italic text-center">Work in progress...</Text>
                                )}
                            </View>
                        ) : (
                            <View>
                                <Text className="text-medieval-stone mb-1">Upgrade to Level {(home?.level || 1) + 1} (+2 Beds)</Text>
                                <Text className="text-xs text-medieval-stone mb-2 italic">Requires: {
                                    (home?.level || 1) < 2
                                        ? '2 Oak Planks, 2 Slate Walls'
                                        : '500 Pine Planks, 500 Sandstone Walls'
                                }</Text>
                                <TouchableOpacity onPress={onUpgradeHome} className="bg-medieval-gold py-2 rounded border border-medieval-wood">
                                    <Text className="text-medieval-dark text-center font-bold">
                                        Upgrade Home ({(home?.level || 1) < 2 ? '2m' : '1h'})
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </View>
        </Modal>
    );
};
