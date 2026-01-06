import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const TILE_SIZE = 60;
const MAP_SIZE = 5; // 5x5 grid for demo

export default function GameMap({ character, onMove, locations }: any) {
    const { userToken } = useAuth();
    // const [locations, setLocations] = useState<any[]>([]); // Data now passed in

    // useEffect(() => {
    //    ... removed internal fetch
    // }, []);

    // Helper to find location at x,y
    const getLocationAt = (x: number, y: number) => {
        return locations.find(l => l.x === x && l.y === y);
    };

    const renderGrid = () => {
        let grid = [];
        // Coordinate system: Centered on Character
        // Show 5x5 grid around character (Range: -2 to +2 from char position)
        const range = 2; // 2 tiles each direction = 5 total

        for (let y = character.y - range; y <= character.y + range; y++) {
            let row = [];
            for (let x = character.x - range; x <= character.x + range; x++) {
                const isCharHere = character.x === x && character.y === y;
                const loc = getLocationAt(x, y);

                const isHome = loc?.type === 'home';

                row.push(
                    <TouchableOpacity
                        key={`${x},${y}`}
                        onPress={() => onMove(x, y)}
                        style={{ width: TILE_SIZE, height: TILE_SIZE }}
                        className={`border border-medieval-wood/30 items-center justify-center ${isCharHere ? 'bg-medieval-gold/50' : isHome ? 'bg-blue-200/50' : loc ? 'bg-medieval-stone/30' : 'bg-transparent'
                            }`}
                    >
                        {loc && (
                            <View className="items-center">
                                <Text className="text-[10px] text-center text-medieval-wood font-bold">{isHome ? '🏠' : ''}{loc.name}</Text>
                                {loc.skillRequired && ((loc.skillRequired as any).woodcutting || (loc.skillRequired as any).mining || (loc.skillRequired as any).stonequarry || (loc.skillRequired as any).hunting || (loc.skillRequired as any).fishing || (loc.skillRequired as any).foraging) && (
                                    <Text className="text-[8px] text-medieval-stone mt-0.5">
                                        Lvl {Object.values(loc.skillRequired as any)[0] as number}
                                    </Text>
                                )}
                            </View>
                        )}
                        {isCharHere && <View className="w-4 h-4 bg-red-600 rounded-full absolute top-1 right-1" />}
                    </TouchableOpacity>
                );
            }
            grid.push(<View key={y} className="flex-row">{row}</View>);
        }
        return grid;
    };

    return (
        <View className="bg-medieval-paper p-4 rounded-lg border-2 border-medieval-wood items-center mt-4">
            <Text className="text-medieval-wood font-bold mb-2">World Map</Text>
            <View className="bg-white/50 p-2 rounded relative">
                {renderGrid()}
            </View>
            <Text className="text-medieval-stone text-xs mt-2">Tap a tile to move</Text>
        </View>
    );
}
