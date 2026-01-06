import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleProp, ViewStyle, PanResponder, Animated } from 'react-native';

type FloatingWindowProps = {
    title?: string;
    onClose?: () => void;
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    className?: string;
};

export const FloatingWindow: React.FC<FloatingWindowProps> = ({ title, onClose, children, style, className }) => {
    // Draggable Logic using standard Animated API
    const pan = useRef(new Animated.ValueXY()).current;

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => true, // Capture touch
            onMoveShouldSetPanResponderCapture: () => true,

            onPanResponderGrant: () => {
                pan.setOffset({
                    x: (pan.x as any)._value,
                    y: (pan.y as any)._value
                });
                pan.setValue({ x: 0, y: 0 });
            },
            onPanResponderMove: Animated.event(
                [
                    null,
                    { dx: pan.x, dy: pan.y }
                ],
                { useNativeDriver: false } // False for layout animation compat
            ),
            onPanResponderRelease: () => {
                pan.flattenOffset();
            },
            onPanResponderTerminate: () => {
                pan.flattenOffset();
            }
        })
    ).current;

    return (
        <Animated.View
            className={`absolute bg-[#f5e4c3] p-1 rounded-lg border-2 border-medieval-wood shadow-lg z-50 ${className || ''}`}
            style={[
                style,
                { backgroundColor: '#f5e4c3' },
                { transform: [{ translateX: pan.x }, { translateY: pan.y }] }
            ]}
        >
            {/* Header (Draggable) */}
            {(title || onClose) && (
                <View
                    {...panResponder.panHandlers}
                    className="flex-row justify-between items-center bg-medieval-wood/10 p-2 mb-2 rounded border-b border-medieval-wood/30 cursor-move"
                >
                    {title && <Text className="font-bold text-medieval-wood text-lg flex-1 select-none">{title}</Text>}
                    {onClose && (
                        <TouchableOpacity
                            onPress={onClose}
                            // Prevent drag when clicking close
                            onPressIn={(e) => e.stopPropagation()}
                            className="bg-red-800 rounded-full w-6 h-6 items-center justify-center ml-2"
                        >
                            <Text className="text-white font-bold text-xs">X</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* Content */}
            <View className="p-2 flex-1 pointer-events-auto" onStartShouldSetResponder={() => true}>
                {children}
            </View>
        </Animated.View>
    );
};
