import { ThreeDFlatList } from '@/components/3DFlatlist';
import { images } from '@/constants/images';
import { Image, ImageBackground, Text, View } from 'react-native';

const WeatherCard = ({
  image,
  high,
  low,
  location,
}: {
  image: any;
  high: string;
  low: string;
  location: string;
}) => {
  return (
    <View className="flex justify-start items-center mt-12">
      <ImageBackground
        source={images.weatherCard}
        className="w-11/12 max-w-[360px] h-[180px] rounded-xl overflow-hidden"
        imageStyle={{ resizeMode: 'contain', alignSelf: 'center' }}
      >
        <View className="absolute left-4 top-16">
          <Text className="text-5xl font-extrabold text-text_primary leading-none">
            28°
          </Text>
          <Text className="text-xl relative bottom-8 text-text_secondary mt-8 font-semibold pr-2">
            H:{high}° L:{low}°
          </Text>
          <Text className="text-xl relative bottom-5 text-text_secondary font-semibold">
            {location}
          </Text>
        </View>

        <Image source={image} className="absolute right-4 top-6 w-32 h-24" />

        {/* weather status centered at the bottom inside the card */}
        <Text className="absolute bottom-6 right-10 text-left text-text_secondary text-xl font-semibold">
          Rainy
        </Text>
      </ImageBackground>
    </View>
  );
};

export default function Index() {
  return (
    <View
      style={{
        flex: 1,
      }}
      className="bg-background"
    >
      <WeatherCard
        image={images.threed_sun_rain}
        location="Goregaon , Mumbai"
        high="31"
        low="28"
      />

      <Text className="p-2 text-xl font-bold text-text_primary px-6">
        Take a Quick Look : 
      </Text>
      
      <View className='flex items-center justify-center'>
        <ThreeDFlatList topOffset={-12} />
      </View>
    </View>
  );
}
