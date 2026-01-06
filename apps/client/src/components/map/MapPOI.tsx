import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Pressable } from 'react-native';

type MapPOIProps = {
    x: number; // Percentage 0-100
    y: number; // Percentage 0-100
    name: string;
    type?: string;
    onPress: () => void;
    isActive?: boolean; // Is player here?
    isVisited?: boolean; // Has player visited?
    resources?: string[];
};

export const MapPOI: React.FC<MapPOIProps> = ({ x, y, name, type, onPress, isActive, isVisited, resources }) => {
    const [showTooltip, setShowTooltip] = useState(false);

    // Color Logic: Red (Unvisited), Green (Visited)
    // We prioritize Active (Yellow Border) over color, or combine?
    // User asked for "Green dot" vs "Red dot".
    let dotColor = isVisited ? 'bg-green-500' : 'bg-red-500';
    if (type === 'dungeon') dotColor = 'bg-purple-600 border-purple-300 w-5 h-5';

    // Optional: Keep special color for 'Current' location base? 
    // If Active, maybe we still show Green/Red but with Yellow border.
    // That's handled in the className below.

    return (
        <View
            className="absolute items-center justify-center"
            style={{
                left: `${x}%`,
                top: `${y}%`,
                width: 24,
                height: 24,
                transform: [{ translateX: -12 }, { translateY: -12 }], // Center the 24px box
                zIndex: isActive ? 20 : 10
            }}
        >
            {/* Tooltip */}
            {(showTooltip || isActive) && (
                <View className="absolute bottom-6 bg-black/80 p-1 rounded min-w-[80px] items-center z-50 pointer-events-none">
                    <Text className="text-white text-[10px] font-bold whitespace-nowrap">{name}</Text>
                    {resources && resources.length > 0 && (
                        <Text className="text-gray-300 text-[8px]">{resources.join(', ')}</Text>
                    )}
                </View>
            )}

            {/* Dot */}
            <Pressable
                onPress={onPress}
                onHoverIn={() => setShowTooltip(true)}
                onHoverOut={() => setShowTooltip(false)}
                onLongPress={() => setShowTooltip(true)}
                onPressOut={() => setShowTooltip(false)} // Hide on release of long press?
                delayLongPress={200}
                className={`w-3 h-3 rounded-full border border-white shadow-sm ${dotColor} ${isActive ? 'w-4 h-4 border-2 border-yellow-400' : ''}`}
            />
        </View>
    );
};
