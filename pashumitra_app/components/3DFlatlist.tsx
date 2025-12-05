import { images } from '@/constants/images';
import { AntDesign } from '@expo/vector-icons';
import { faker } from '@faker-js/faker';
import { StatusBar } from 'expo-status-bar';
import * as React from 'react';

import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
const { width, height } = Dimensions.get('screen');

const IMAGE_WIDTH = width *0.8;
const IMAGE_HEIGHT = 264;
const images_1 = [
  'https://images.pexels.com/photos/1799912/pexels-photo-1799912.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1769524/pexels-photo-1769524.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1758101/pexels-photo-1758101.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1738434/pexels-photo-1738434.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1698394/pexels-photo-1698394.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1684429/pexels-photo-1684429.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1690351/pexels-photo-1690351.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1668211/pexels-photo-1668211.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1647372/pexels-photo-1647372.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1616164/pexels-photo-1616164.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1799901/pexels-photo-1799901.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1789968/pexels-photo-1789968.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1774301/pexels-photo-1774301.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1734364/pexels-photo-1734364.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
  'https://images.pexels.com/photos/1724888/pexels-photo-1724888.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500',
];

faker.seed(10);

const DATA = [...Array(images_1.length).keys()].map((_, i) => {
  return {
    key: i,
    image: images_1[i],
    title: 'Chicken',
    subtitle: 'No Action Required',
    price: faker.finance.amount({
      max: 1000,
      min: 100,
    }),
  };
});
const SPACING = 20;

const Content = ({ item }: { item: any }) => {
  return (
    <>
      <Text
        style={{
          textAlign: 'center',
          fontWeight: '800',
          fontSize: 16,
          textTransform: 'uppercase',
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {item.title}
      </Text>
      <Text style={{ fontSize: 12, opacity: 0.4 }}>{item.subtitle}</Text>
      <View style={{ flexDirection: 'row', marginTop: SPACING }}>
        {/* <Text
          style={{
            fontSize: 42,
            letterSpacing: 3,
            fontWeight: '900',
            marginRight: 8,
          }}
        >
          {item.price}
        </Text> */}
        {/* <Text
          style={{
            fontSize: 16,
            lineHeight: 36,
            fontWeight: '800',
            alignSelf: 'flex-end',
          }}
        >
          USD
        </Text> */}
      </View>
    </>
  );
};

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

export const ThreeDFlatList = ({
  backgroundColor,
  topOffset,
}: {
  backgroundColor?: string;
  topOffset?: number;
}) => {
  const scrollX = React.useRef(new Animated.Value(0)).current;
  const progress = Animated.modulo(Animated.divide(scrollX, width), width);
  const [index, setIndex] = React.useState(0);
  // console.log(index);
  return (
    <View
      style={{ backgroundColor: backgroundColor ?? 'transparent', flex: 1,  display:'flex',alignItems:'center'}}
    >
      <StatusBar hidden />
      <SafeAreaView
        style={{
          marginTop: -62,
          alignItems:'center'
        }}
      >
        <View style={{ height: IMAGE_HEIGHT * 2.1 }}>
          <AnimatedFlatList
            data={DATA}
            keyExtractor={(item: any) => String(item.key)}
            horizontal
            pagingEnabled
            onMomentumScrollEnd={(ev) => {
              setIndex(Math.floor(ev.nativeEvent.contentOffset.x / width));
            }}
            bounces={false}
            style={{ flexGrow: 0, zIndex: 100000 }}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { x: scrollX } } }],
              { useNativeDriver: true },
            )}
            scrollEventThrottle={16}
            contentContainerStyle={{
              height: IMAGE_HEIGHT + SPACING * 2,
              paddingHorizontal: SPACING * 2,
            }}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item, index }: { item: any; index: number }) => {
              const inputRange = [
                (index - 1) * width,
                index * width,
                (index + 1) * width,
              ];
              const opacity = scrollX.interpolate({
                inputRange,
                outputRange: [0, 1, 0],
              });

              const translateY = scrollX.interpolate({
                inputRange,
                outputRange: [50, 0, 20],
              });
              return (
                <Animated.View
                
                  style={{
                    width,
                    paddingVertical: 8,
                    opacity,
                    
                    transform: [{ translateY }],
                  }}
                >
                  <Image
                    source={images.threeD_chicken}
                    style={{
                      width: IMAGE_WIDTH,
                      height: IMAGE_HEIGHT,
                      resizeMode: 'cover',
                      alignSelf: 'center',
                      marginRight : '22%'
                    }}
                  />
                </Animated.View>
              );
            }}
          />
          <View
         
            style={{
              zIndex: 99,
              width: IMAGE_WIDTH,
              alignItems: 'center',
              paddingHorizontal: SPACING * 2,
              alignSelf: 'center',
            
            }}
          >
            {DATA.map((item, index) => {
              const ipRange = [
                (index - 0.2) * width,
                index * width,
                (index + 0.2) * width,
              ];
              const opacity = scrollX.interpolate({
                inputRange: ipRange,
                outputRange: [0, 1, 0],
              });

              const rotateY = scrollX.interpolate({
                inputRange: ipRange,
                outputRange: ['45deg', '0deg', '45deg'],
              });
              return (
                <Animated.View
                  key={item.key}
                  style={{
                    position: 'absolute',
                    opacity,
                    transform: [
                      {
                        perspective: IMAGE_WIDTH * 4,
                      },
                      {
                        rotateY,
                      },
                    ],
                  }}
                >
                  <Content item={item} />
                </Animated.View>
              );
            })}
          </View>
          <Animated.View
          className= 'bg-card_bg rounded-xl'
            style={{
              width: IMAGE_WIDTH + SPACING * 2,
              position: 'absolute',
              backfaceVisibility: 'visible',
              zIndex: -1,
              height:width -  15,
              top: SPACING * 2,
              alignSelf: 'center',
              bottom: 0,
              shadowColor: '#000',
              shadowOpacity: 0.2,
              shadowRadius: 24,
              shadowOffset: {
                width: 0,
                height: 0,
              },
              transform: [
                {
                  perspective: IMAGE_WIDTH * 4,
                },
                {
                  rotateY: progress.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: ['0deg', '90deg', '180deg'],
                  }),
                },
              ],
            }}
          />
        </View>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            width: IMAGE_WIDTH + SPACING * 4,
            paddingHorizontal: SPACING,
            paddingVertical: SPACING,
            alignSelf: 'center',
          }}
        >
          {/* <TouchableOpacity onPress={() => {}}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}> */}
              {/* <AntDesign name="swap-left" size={42} color="black" /> */}
              {/* <Text style={{ fontSize: 12, fontWeight: '800' }}>PREV</Text> */}
            {/* </View>
          </TouchableOpacity> */}
          {/* <TouchableOpacity onPress={() => {}}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 12, fontWeight: '800' }}>NEXT</Text>
              <AntDesign name="swap-right" size={42} color="black" />
            </View>
          </TouchableOpacity> */}
        </View>
      </SafeAreaView>
    </View>
  );
};