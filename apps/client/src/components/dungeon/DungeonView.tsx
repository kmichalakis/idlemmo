import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, PanResponder, Animated, Dimensions } from 'react-native';

const TILE_SIZE = 40;
const SCREEN_WIDTH = Dimensions.get('window').width;

type DungeonViewProps = {
    dungeon: any;
    character: any;
    onMove: (x: number, y: number) => void;
    onExit: () => void;
    onFlee: () => void;
};

export const DungeonView: React.FC<DungeonViewProps> = ({ dungeon, character, onMove, onExit, onFlee }) => {
    let grid: any[] = [];
    try {
        grid = typeof dungeon.grid === 'string' ? JSON.parse(dungeon.grid) : dungeon.grid;
    } catch (e) {
        console.error("Grid parse error", e);
    }

    const [selectedTile, setSelectedTile] = useState<any>(null);
    const lastPressTime = useRef(0);

    if (!Array.isArray(grid) || grid.length === 0) {
        return <View className="flex-1 bg-black justify-center items-center"><Text className="text-white">Dungeon Generation Error. Grid invalid.</Text><TouchableOpacity onPress={onExit}><Text className="text-red-500 font-bold mt-4">Force Exit</Text></TouchableOpacity></View>;
    }

    const width = (dungeon.width || 10) * TILE_SIZE;
    const height = (dungeon.height || 10) * TILE_SIZE;

    // Pan State
    const pan = useRef(new Animated.ValueXY()).current;

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
                pan.setOffset({ x: (pan.x as any)._value, y: (pan.y as any)._value });
                pan.setValue({ x: 0, y: 0 });
            },
            onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
            onPanResponderRelease: () => {
                pan.flattenOffset();
            }
        })
    ).current;

    const handleTilePress = (x: number, y: number, tile: any) => {
        if (dungeon.status === 'failed' || dungeon.status === 'completed') return;

        const now = Date.now();
        const DOUBLE_PRESS_DELAY = 300;

        if (now - lastPressTime.current < DOUBLE_PRESS_DELAY) {
            // Double Click -> Move
            const dx = Math.abs(dungeon.currentX - x);
            const dy = Math.abs(dungeon.currentY - y);
            if (dx + dy === 1) { // Adjacent
                onMove(x, y);
                setSelectedTile(null); // Clear selection on move
            }
        } else {
            // Single Click -> Select/Inspect
            if (tile.type !== 'unknown') {
                setSelectedTile({ x, y, ...tile });
            }
        }
        lastPressTime.current = now;
    };



    return (
        <View className="flex-1 bg-black overflow-hidden relative">

            {/* Top HUD: Resources */}
            <View className="absolute top-4 left-0 right-0 z-50 items-center pointer-events-none">
                <View className="flex-row bg-black/80 px-4 py-2 rounded-full border border-gray-600 gap-4">
                    <Text className="text-yellow-400 font-bold text-sm">⚡ {dungeon.stamina}</Text>
                    <Text className="text-blue-400 font-bold text-sm">🔮 {dungeon.battlePoints}</Text>
                    <Text className="text-gray-300 font-bold text-sm">🎒 {dungeon.currentWeight}/{dungeon.maxWeight}</Text>
                </View>
            </View>

            {/* Death Overlay */}
            {dungeon.status === 'failed' && (
                <View className="absolute inset-0 bg-black/95 justify-center items-center z-[100]">
                    <Text className="text-red-600 text-3xl font-bold mb-2">YOU DIED</Text>
                    <Text className="text-gray-400 mb-8">You ran out of stamina and collapsed.</Text>
                    <TouchableOpacity onPress={onFlee} className="bg-red-800 px-6 py-3 rounded border border-red-500">
                        <Text className="text-white font-bold text-lg">Return to Town</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Victory Overlay */}
            {dungeon.status === 'completed' && (
                <View className="absolute inset-0 bg-black/95 justify-center items-center z-[100]">
                    <Text className="text-yellow-500 text-3xl font-bold mb-2">VICTORY!</Text>
                    <Text className="text-gray-400 mb-4">You found the exit safely.</Text>
                    {dungeon.locationId && character.clearedLocationIds?.includes(dungeon.locationId) ? (
                        <Text className="text-gray-500 mb-4 text-center italic">Rewards previously collected.</Text>
                    ) : (
                        <Text className="text-green-400 mb-4 text-center">Stats Upgraded! (+1 All Attributes)</Text>
                    )}

                    {/* Loot Summary */}
                    {(() => {
                        let loot = [];
                        try { loot = typeof dungeon.loot === 'string' ? JSON.parse(dungeon.loot) : dungeon.loot; } catch (e) { }
                        const gold = Array.isArray(loot) ? loot.filter((i: any) => i.slug === 'gold').reduce((acc: number, i: any) => acc + i.quantity, 0) : 0;

                        return (
                            <View className="bg-gray-900 border border-gray-700 p-4 rounded mb-6 w-64 items-center">
                                <Text className="text-white font-bold mb-2 underline">Rewards Pending</Text>
                                {gold > 0 && <Text className="text-yellow-400">💰 {gold} Gold</Text>}
                                {loot.length === 0 && <Text className="text-gray-500 italic">No loot found.</Text>}
                            </View>
                        );
                    })()}

                    <TouchableOpacity onPress={onExit} className="bg-yellow-700 px-6 py-3 rounded border border-yellow-500">
                        <Text className="text-white font-bold text-lg">Collect Rewards & Leave</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Bottom Left: Attributes */}
            <View className="absolute bottom-4 left-4 z-50 bg-black/80 p-3 rounded border border-gray-600 shadow-lg w-32">
                <Text className="text-medieval-stone text-xs font-bold mb-1 underline">Attributes</Text>
                <Text className="text-gray-300 text-[10px]">Endurance: <Text className="text-white">{character.dungeonEndurance ?? 1}</Text></Text>
                <Text className="text-gray-300 text-[10px]">Spirit: <Text className="text-white">{character.dungeonSpirit ?? 1}</Text></Text>
                <Text className="text-gray-300 text-[10px]">Recall: <Text className="text-white">{character.dungeonRecall ?? 1}</Text></Text>
                <Text className="text-gray-300 text-[10px]">Capacity: <Text className="text-white">{character.dungeonCapacity ?? 1}</Text></Text>
            </View>

            {/* Bottom Right: Legend */}
            <View className="absolute bottom-4 right-4 z-50 bg-black/80 p-2 rounded border border-gray-600 shadow-lg pointer-events-none">
                <Text className="text-white font-bold mb-1 text-[10px] underline">Legend</Text>
                <View className="flex-row items-center mb-1"><View className="w-3 h-3 bg-[#a8a29e] mr-2 border border-gray-600" /><Text className="text-gray-300 text-[10px]"> Floor</Text></View>
                <View className="flex-row items-center mb-1"><View className="w-3 h-3 bg-[#3f3f46] mr-2 border border-gray-600" /><Text className="text-gray-300 text-[10px]"> Wall</Text></View>
                <View className="flex-row items-center mb-1"><View className="w-3 h-3 bg-blue-500 rounded-full mr-2" /><Text className="text-gray-300 text-[10px]"> You</Text></View>
                <View className="flex-row items-center"><Text className="mr-2 text-[10px]">🚪</Text><Text className="text-gray-300 text-[10px]"> Exit</Text></View>
            </View>

            {/* Selected Tile Popup (Bottom Center, Fixed Width) */}
            {selectedTile && (
                <View className="absolute bottom-8 left-[50%] -translate-x-24 w-48 z-[60] bg-medieval-wood p-3 rounded-lg border-2 border-medieval-gold shadow-lg">
                    <View className="flex-row justify-between mb-1">
                        <Text className="text-medieval-paper font-bold text-sm capitalize">{selectedTile.content !== 'none' ? selectedTile.content : selectedTile.type}</Text>
                        <TouchableOpacity onPress={() => setSelectedTile(null)}><Text className="text-gray-400 text-[10px]">X</Text></TouchableOpacity>
                    </View>

                    <Text className="text-gray-300 text-[10px] mb-2 leading-tight">
                        {selectedTile.content === 'enemy' ? "A hostile creature." :
                            selectedTile.content === 'loot' ? "Treasure pile." :
                                selectedTile.content === 'apple' ? "Food." :
                                    selectedTile.content === 'exit' ? "Exit." :
                                        "Empty floor."}
                    </Text>

                    <View className="flex-row flex-wrap gap-1">
                        {selectedTile.content === 'enemy' && <Text className="text-blue-400 font-bold text-[10px]">-2 BP</Text>}
                        {selectedTile.content === 'loot' && <Text className="text-yellow-400 font-bold text-[10px]">+2kg</Text>}
                        <Text className="text-yellow-600 text-[10px]">-1 Stam</Text>
                    </View>
                    <Text className="text-gray-500 text-[8px] mt-1 italic text-center">Double Tap to Move</Text>
                </View>
            )}

            {/* Flee Button */}
            <TouchableOpacity onPress={onFlee} className="absolute top-4 right-4 z-50 bg-red-900/90 p-2 rounded border border-red-500 shadow-lg">
                <Text className="text-white font-bold text-xs">FLEE</Text>
            </TouchableOpacity>

            <Animated.View
                style={{
                    width: width,
                    height: height,
                    transform: [{ translateX: pan.x }, { translateY: pan.y }]
                }}
                {...panResponder.panHandlers}
            >
                {grid.map((row: any[], y: number) => (
                    <View key={y} style={{ flexDirection: 'row' }}>
                        {row.map((tile: any, x: number) => {
                            const isPlayer = x === dungeon.currentX && y === dungeon.currentY;
                            const isSelected = selectedTile?.x === x && selectedTile?.y === y;
                            const isUnknown = tile.type === 'unknown';

                            // Colors
                            let bg = '#a8a29e'; // Floor
                            if (isUnknown) bg = '#000000';
                            else if (tile.type === 'wall') bg = '#3f3f46';

                            // Highlight selection
                            let borderColor = '#222';
                            if (isSelected) borderColor = '#fbbf24'; // Gold border

                            // Content Icons
                            let contentDisplay = null;
                            if (!isUnknown && !isPlayer) {
                                if (tile.content === 'exit') contentDisplay = <Text>🚪</Text>;
                                if (tile.content === 'apple') contentDisplay = <Text>🍎</Text>;
                                if (tile.content === 'loot') contentDisplay = <Text>💰</Text>;
                                if (tile.content === 'enemy') contentDisplay = <Text>🐔</Text>;
                            }

                            return (
                                <TouchableOpacity
                                    key={`${x}-${y}`}
                                    onPress={() => handleTilePress(x, y, tile)}
                                    activeOpacity={0.8}
                                    style={{
                                        width: TILE_SIZE,
                                        height: TILE_SIZE,
                                        backgroundColor: bg,
                                        borderWidth: isSelected ? 2 : 0.5,
                                        borderColor: borderColor,
                                        justifyContent: 'center',
                                        alignItems: 'center'
                                    }}
                                >
                                    {isPlayer && <View className="w-6 h-6 bg-blue-500 rounded-full shadow-lg shadow-blue-500" />}
                                    {contentDisplay}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                ))}
            </Animated.View>
        </View>
    );
};
