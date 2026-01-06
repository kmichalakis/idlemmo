import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';

type PlayerAvatarProps = {
    x: number; // Target X %
    y: number; // Target Y %
    movementSpeed?: number;
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({ x, y, movementSpeed = 1.0 }) => {
    // Shared values for position
    const svX = useSharedValue(x);
    const svY = useSharedValue(y);

    useEffect(() => {
        // Calculate Distance in "Map Pixels" (assuming 3600x3600 map)
        const currentX = svX.value;
        const currentY = svY.value;

        // Convert % difference to approx pixels (Map size 3600)
        const dxPct = Math.abs(x - currentX);
        const dyPct = Math.abs(y - currentY);

        const dxPx = (dxPct / 100) * 3600;
        const dyPx = (dyPct / 100) * 3600;

        const distancePx = Math.sqrt(dxPx * dxPx + dyPx * dyPx);

        // Speed Logic: movementSpeed * 50 pixels per second
        const speedPxPerSec = movementSpeed * 50;

        // Duration in ms
        // If distance is 0, duration 0.
        // Safety check for min duration to avoid NaN or Infinity
        let duration = 0;
        // Don't animate if distance is tiny or zero (less than 1px)
        if (distancePx > 1) {
            duration = (distancePx / speedPxPerSec) * 1000;
        }

        // Animate to new position
        svX.value = withTiming(x, { duration, easing: Easing.linear });
        svY.value = withTiming(y, { duration, easing: Easing.linear });
    }, [x, y, movementSpeed]);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            left: `${svX.value}%`,
            top: `${svY.value}%`,
        };
    });

    return (
        <Animated.View
            className="absolute items-center justify-center z-30 pointer-events-none"
            style={[
                {
                    width: 32,
                    height: 32,
                    transform: [{ translateX: -16 }, { translateY: -16 }] // Center
                },
                animatedStyle
            ]}
        >
            {/* Avatar Visual */}
            <View className="w-6 h-6 bg-yellow-500 rounded-full border-2 border-black shadow-lg" />

            {/* Name Label */}
            <View className="absolute -bottom-4 bg-black/60 px-1 rounded">
                <Text className="text-[10px] text-white font-bold">Hero</Text>
            </View>
        </Animated.View>
    );
};

// Simple Text component for Web/Native compat if needed, but NativeWind handles View/Text fine.
import { Text } from 'react-native';
