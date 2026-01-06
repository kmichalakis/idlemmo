
import { View, Text, Modal, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useState, useEffect, useMemo } from 'react';

export const CraftingModal = ({
    visible, onClose, skill, recipes, activeCraft, inventory, stationLevel = 1, characterLevel = 1, onStart, onCancel, onCollect
}: {
    visible: boolean, onClose: () => void, skill: string, recipes: any[], activeCraft?: any, inventory: any[], stationLevel?: number, characterLevel?: number,
    onStart: (slug: string, qty: number) => void,
    onCancel: () => void,
    onCollect: () => void
}) => {
    const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
    const [quantity, setQuantity] = useState('1');
    const [timeLeft, setTimeLeft] = useState(0);

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        // Float seconds check
        const sDisplay = Number.isInteger(s) ? s : s.toFixed(1);
        return `${h > 0 ? h + 'hr' : ''}${m > 0 ? m + 'min' : ''}${sDisplay}sec`;
    };

    // Reset selection when re-opening or changing active state
    useEffect(() => {
        if (!visible) {
            setSelectedRecipe(null);
            setQuantity('1');
        }
    }, [visible]);

    // Timer logic for active craft
    useEffect(() => {
        if (activeCraft) {
            const interval = setInterval(() => {
                const now = new Date().getTime();
                const start = new Date(activeCraft.startTime).getTime();
                const end = start + activeCraft.durationTotal;
                const remaining = Math.max(0, Math.ceil((end - now) / 1000));
                setTimeLeft(remaining);
            }, 500); // Check more frequently
            return () => clearInterval(interval);
        }
    }, [activeCraft]);

    // Helper: Progress Bar Width
    const getProgressPercent = () => {
        if (!activeCraft) return 0;
        const total = activeCraft.durationTotal / 1000;
        if (total === 0) return 100;
        return Math.min(100, ((total - timeLeft) / total) * 100);
    };

    const handleStart = () => {
        if (!selectedRecipe) return;
        const qty = parseInt(quantity);
        if (isNaN(qty) || qty < 1) return;
        onStart(selectedRecipe.slug, qty);
    };

    const calculateMax = () => {
        if (!selectedRecipe) return;
        let max = Infinity;

        Object.entries(selectedRecipe.ingredients || {}).forEach(([itemSlug, amt]: any) => {
            const requiredPerItem = parseInt(amt);
            const inInventory = (inventory || []).find((i: any) => i.item.slug === itemSlug)?.quantity || 0;
            const maxForThis = Math.floor(inInventory / requiredPerItem);
            if (maxForThis < max) max = maxForThis;
        });

        if (max === Infinity) max = 1; // Fallback
        setQuantity(String(max));
    };

    // Calculate modifiers safely
    const modifiers = useMemo(() => {
        if (!selectedRecipe) return { time: 0, xp: 0, timeLabel: '', xpLabel: '' };

        // Defaults to ensure we have numbers
        const baseTime = typeof selectedRecipe.craftTime === 'number' ? selectedRecipe.craftTime : 2;
        const baseXp = typeof selectedRecipe.xp === 'number' ? selectedRecipe.xp : 10;

        let finalTime = baseTime;
        let timeModLabel = '';

        // Time Logic: if stationLevel > recipeLevel, -10% per level
        // Default recipe level to 1 if missing
        const rLevel = selectedRecipe.level || 1;

        if (stationLevel > rLevel) {
            const diff = stationLevel - rLevel;
            const reduction = Math.min(1.0, diff * 0.10);
            finalTime = Math.max(0, baseTime * (1 - reduction));
            timeModLabel = `(-${Math.round(reduction * 100)}%)`;
        }

        // XP Logic
        let finalXp = baseXp;
        let xpModLabel = '';

        if (characterLevel >= rLevel) {
            // Penalty: -20% per level diff
            const diff = characterLevel - rLevel;
            const penalty = diff * 0.20;
            if (diff >= 5) {
                finalXp = 0;
                xpModLabel = '(Max Level Diff)';
            } else {
                finalXp = Math.floor(baseXp * (1 - penalty));
                if (penalty > 0) xpModLabel = `(-${Math.round(penalty * 100)}%)`;
            }
        } else {
            // Bonus: +100% per level diff
            const diff = rLevel - characterLevel;
            const boost = Math.min(5, 1 + (diff * 1.0));
            finalXp = Math.floor(baseXp * boost);
            if (boost > 1) xpModLabel = `(x${boost})`;
        }

        return { time: finalTime, xp: finalXp, timeLabel: timeModLabel, xpLabel: xpModLabel, baseTime, baseXp };
    }, [selectedRecipe, stationLevel, characterLevel]);


    // --- RENDER CONTENT ---
    const renderContent = () => {
        // 1. ACTIVE JOB
        if (activeCraft) {
            return (
                <View className="items-center py-4">
                    <Text className="text-xl font-bold text-medieval-wood mb-2">Current Job: {activeCraft.recipeName}</Text>
                    <Text className="text-medieval-stone mb-4">Quantity: {activeCraft.quantity}</Text>

                    {/* Progress Bar */}
                    <View className="w-full h-6 bg-medieval-stone/20 rounded-full mb-2 overflow-hidden border border-medieval-wood">
                        <View
                            className="h-full bg-green-600"
                            style={{ width: `${getProgressPercent()}%` }}
                        />
                    </View>
                    <Text className="text-medieval-wood mb-6 font-bold">
                        {timeLeft > 0 ? `${formatTime(timeLeft)} remaining` : 'Finished!'}
                    </Text>

                    {timeLeft === 0 ? (
                        <TouchableOpacity onPress={onCollect} className="bg-green-700 py-3 px-8 rounded border-2 border-green-900">
                            <Text className="text-white font-bold text-lg">Collect Items</Text>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={onCancel} className="bg-red-700 py-2 px-6 rounded border border-red-900">
                            <Text className="text-white font-bold">Cancel</Text>
                        </TouchableOpacity>
                    )}
                </View>
            );
        }

        // 2. RECIPE DETAILS (Selection)
        if (selectedRecipe) {
            const qty = parseInt(quantity) || 1;
            const { time, xp, timeLabel, xpLabel, baseTime, baseXp } = modifiers;

            return (
                <View>
                    <TouchableOpacity onPress={() => setSelectedRecipe(null)} className="mb-4">
                        <Text className="text-blue-800 underline">← Back to Recipe List</Text>
                    </TouchableOpacity>

                    <View className="flex-row items-baseline mb-1">
                        <Text className="text-xl font-bold text-medieval-wood mr-2">{selectedRecipe.name}</Text>
                        <Text className="text-medieval-stone font-bold">(Lvl {selectedRecipe.level || 1})</Text>
                    </View>

                    <Text className="text-medieval-stone italic mb-4">{selectedRecipe.description || 'A craftable item.'}</Text>

                    <View className="bg-medieval-stone/10 p-2 rounded border border-medieval-stone/20 mb-4">
                        <Text className="font-bold mb-1">Requires:</Text>
                        {Object.entries(selectedRecipe.ingredients || {}).map(([itemSlug, amt]: any) => {
                            const owned = (inventory || []).find((i: any) => i.item.slug === itemSlug)?.quantity || 0;
                            const hasEnough = owned >= (amt * qty);
                            return (
                                <Text key={itemSlug} className={hasEnough ? 'text-medieval-wood' : 'text-red-700'}>
                                    • {amt * qty}x {itemSlug} (You have {owned})
                                </Text>
                            );
                        })}

                        <View className="mt-3 border-t border-medieval-stone/20 pt-2">
                            <View className="flex-row items-center justify-start mb-1">
                                <Text className="text-xs text-medieval-stone mr-2">XP per Item:</Text>
                                <View className="flex-row items-center">
                                    <Text className={`text-xs ${baseXp === xp ? 'text-medieval-stone' : (xp > baseXp ? 'text-green-700 font-bold' : 'text-red-700')}`}>
                                        {xp} {xpLabel && <Text className="text-xs italic">{xpLabel}</Text>}
                                    </Text>
                                    {baseXp !== xp && (
                                        <Text className="text-xs text-medieval-stone/50 line-through ml-1">{baseXp}</Text>
                                    )}
                                </View>
                            </View>
                            <View className="flex-row items-center justify-start">
                                <Text className="text-xs text-medieval-stone mr-2">Time per Item:</Text>
                                <View className="flex-row items-center">
                                    <Text className={`text-xs ${baseTime === time ? 'text-medieval-stone' : 'text-green-700 font-bold'}`}>
                                        {formatTime(time)} {timeLabel && <Text className="text-xs italic">{timeLabel}</Text>}
                                    </Text>
                                    {baseTime !== time && (
                                        <Text className="text-xs text-medieval-stone/50 line-through ml-1">{formatTime(baseTime)}</Text>
                                    )}
                                </View>
                            </View>
                        </View>
                    </View>

                    <View className="flex-row items-center justify-center mb-6 space-x-2">
                        <Text className="font-bold">Quantity:</Text>
                        <TouchableOpacity onPress={() => setQuantity(String(Math.max(1, qty - 1)))} className="bg-medieval-wood p-2 rounded">
                            <Text className="text-white">-</Text>
                        </TouchableOpacity>
                        <TextInput
                            value={quantity}
                            onChangeText={setQuantity}
                            keyboardType="numeric"
                            className="border border-medieval-wood bg-white w-16 text-center p-1 rounded"
                        />
                        <TouchableOpacity onPress={() => setQuantity(String(qty + 1))} className="bg-medieval-wood p-2 rounded">
                            <Text className="text-white">+</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={calculateMax} className="bg-blue-800 p-2 rounded ml-2">
                            <Text className="text-white text-xs">Max</Text>
                        </TouchableOpacity>
                    </View>
                    <View className="items-center mb-2">
                        <Text className="text-sm font-bold text-medieval-wood">Total Time: {formatTime(time * Number(quantity || 1))}</Text>
                    </View>

                    <TouchableOpacity onPress={handleStart} className="bg-green-700 py-3 rounded border border-green-900">
                        <Text className="text-white text-center font-bold text-lg">Start Crafting</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        // 3. RECIPE LIST
        if (!recipes || recipes.length === 0) {
            return (
                <View className="items-center py-10">
                    <Text className="text-medieval-stone italic text-lg">You have not discovered any recipes for {skill} yet.</Text>
                </View>
            );
        }

        return (
            <View>
                <Text className="text-medieval-stone mb-2 italic">Select a recipe to craft:</Text>
                {recipes.map(r => (
                    <TouchableOpacity
                        key={r.id}
                        onPress={() => setSelectedRecipe(r)}
                        className="bg-medieval-stone/10 p-3 mb-2 rounded border border-medieval-wood/30 flex-row justify-between items-center"
                    >
                        <Text className="font-bold text-medieval-wood">{r.name}</Text>
                        <Text className="text-xs text-medieval-stone">Lvl {r.level}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        );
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
                        {/* Header with Level */}
                        <View className="flex-row items-baseline">
                            <Text className="text-2xl font-bold text-medieval-wood capitalize mr-2">{skill}</Text>
                            <Text className="text-sm text-medieval-stone font-bold">(Station Lvl {stationLevel})</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} className="bg-red-800 px-3 py-1 rounded">
                            <Text className="text-white font-bold">X</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView className="flex-1">
                        {renderContent()}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};
