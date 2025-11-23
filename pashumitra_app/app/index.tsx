import { Text, View } from 'react-native';
import './globals.css';
export default function Index() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Text className="text-xl text-green-800">
        Edit app/index.tsx to edit this screen.
      </Text>
    </View>
  );
}
