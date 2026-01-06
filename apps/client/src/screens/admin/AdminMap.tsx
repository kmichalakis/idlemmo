import React, { useRef } from 'react';
import { View, ImageBackground, Text, Animated, PanResponder, TouchableOpacity, Pressable } from 'react-native';

type AdminMapProps = {
    mapId: string;
    locations: any[];
    onMapClick: (x: number, y: number) => void;
    onLocationClick: (location: any) => void;
};

const MAP_WIDTH = 3600;
const MAP_HEIGHT = 3600;

export const AdminMap: React.FC<AdminMapProps> = ({ mapId, locations, onMapClick, onLocationClick }) => {
    // Pan State
    const pan = useRef(new Animated.ValueXY()).current;
    const panOffset = useRef({ x: 0, y: 0 });

    const panResponder = useRef(
        PanResponder.create({
            // Don't claim touch start - let children (Pressable/TouchableOpacity) handle clicks
            onStartShouldSetPanResponder: () => false,

            // Claim touch if moved significantly (Drag)
            onMoveShouldSetPanResponder: (evt, gestureState) => {
                return Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10;
            },
            onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
                return Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10;
            },

            onPanResponderGrant: () => {
                pan.setOffset({
                    x: panOffset.current.x,
                    y: panOffset.current.y
                });
                pan.setValue({ x: 0, y: 0 });
            },

            onPanResponderMove: Animated.event(
                [null, { dx: pan.x, dy: pan.y }],
                { useNativeDriver: false }
            ),

            onPanResponderRelease: () => {
                pan.flattenOffset();
                pan.x.stopAnimation(value => panOffset.current.x = value);
                pan.y.stopAnimation(value => panOffset.current.y = value);
            }
        })
    ).current;

    const handleBackgroundPress = (evt: any) => {
        const nativeEvent = evt.nativeEvent;
        const x = nativeEvent.locationX ?? nativeEvent.offsetX ?? nativeEvent.layerX ?? 0;
        const y = nativeEvent.locationY ?? nativeEvent.offsetY ?? nativeEvent.layerY ?? 0;

        const xPercent = (x / MAP_WIDTH) * 100;
        const yPercent = (y / MAP_HEIGHT) * 100;

        onMapClick(xPercent, yPercent);
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden' }}>
            <Animated.View
                style={{
                    width: MAP_WIDTH,
                    height: MAP_HEIGHT,
                    transform: [{ translateX: pan.x }, { translateY: pan.y }]
                }}
                {...panResponder.panHandlers}
            >
                <ImageBackground
                    source={mapId === 'town' ? require('../../../assets/map_town.jpg') : require('../../../assets/map_background.jpg')}
                    style={{ width: MAP_WIDTH, height: MAP_HEIGHT }}
                    resizeMode="cover"
                >
                    {/* Background Click Handler */}
                    <Pressable
                        style={{ position: 'absolute', width: '100%', height: '100%' }}
                        onPress={handleBackgroundPress}
                    />

                    {/* POIs */}
                    {locations.map((loc) => {
                        const x = (loc.x / 100) * MAP_WIDTH;
                        const y = (loc.y / 100) * MAP_HEIGHT;

                        return (
                            <TouchableOpacity
                                key={loc.id}
                                onPress={(e) => {
                                    e.stopPropagation(); // Ensure background press doesn't fire
                                    onLocationClick(loc);
                                }}
                                activeOpacity={0.8}
                                style={{
                                    position: 'absolute',
                                    left: x - 20, // Slightly larger hit area logic if needed, but 30px visual
                                    top: y - 20,
                                    width: 40, // Increased touch target
                                    height: 40,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    zIndex: 10
                                }}
                            >
                                <View style={{
                                    width: 30,
                                    height: 30,
                                    backgroundColor: 'rgba(255, 0, 0, 0.7)',
                                    borderRadius: 15,
                                    borderColor: 'white',
                                    borderWidth: 2,
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>
                                        {loc.type.charAt(0).toUpperCase()}
                                    </Text>
                                </View>

                                <View style={{ position: 'absolute', top: 42, backgroundColor: 'rgba(0,0,0,0.8)', padding: 2, borderRadius: 4, width: 100, alignItems: 'center' }}>
                                    <Text style={{ color: 'white', fontSize: 10 }}>{loc.name}</Text>
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </ImageBackground>
            </Animated.View>
        </View>
    );
};
