import React, { useState } from 'react';
import { 
  View, 
  Text, 
  Image, 
  ImageBackground, 
  TouchableOpacity, 
  Modal, 
  ScrollView, 
  StyleSheet, 
  Dimensions 
} from 'react-native';
import { ThreeDFlatList } from '@/components/3DFlatlist';
import { images } from '@/constants/images';
import { useLanguage } from '@/context/LanguageContext';
// Make sure mockVisitorLogs is exported from your data file
import { mockWeatherData, mockVisitorLogs } from '@/data/mockData';
import { 
  X, 
  ThermometerSun, 
  Droplets, 
  CloudRain,
  Activity,
  QrCode
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

// --- Color Constants ---
const COLORS = {
  primary: '#007E2F',
  secondary: '#F9A825',
  background: '#E8F5E9',
  text_primary: '#212121',
  text_secondary: '#424242',
  card_bg: '#B3D9B0',
  card_border: '#9CCB96',
  white: '#FFFFFF',
  success: '#388E3C',
};

// --- Helper: Visitor Log Translations ---
const getVisitorDetails = (log: any, translations: any) => {
  const purposeMap: { [key: string]: string } = {
    'Feed Delivery': translations.deliveryPurpose || 'Feed Delivery',
    'Veterinary Consultation': translations.vetVisitPurpose || 'Vet Visit',
    'Equipment Maintenance': translations.maintenancePurpose || 'Maintenance',
    'Government Inspection': translations.inspectionPurpose || 'Inspection',
    'CCTV System Check': translations.cctvCheckPurpose || 'CCTV Check',
    'Routine Health Check': translations.routineHealthCheck || 'Health Check',
  };

  const nameMap: { [key: string]: string } = {
    'Dr. Suresh (Veterinarian)': translations.drSuresh || 'Dr. Suresh',
    'Unknown': translations.unknown || 'Unknown',
  };

  return {
    name: nameMap[log.visitorName] || log.visitorName,
    purpose: purposeMap[log.purpose] || log.purpose
  };
};

// --- Component: Visitor Log Card ---
const VisitorLogCard = ({ translations }: { translations: any }) => {
  // Guard clause in case mockVisitorLogs is empty or undefined
  const logs = mockVisitorLogs || [];

  return (
    <View className="mx-5 mt-6 bg-white rounded-xl border border-card_border shadow-sm overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center justify-between p-4 bg-background/50 border-b border-card_border">
        <View className="flex-row items-center gap-2">
          <Activity size={20} color={COLORS.primary} />
          <Text className="text-lg font-bold text-text_primary">
            {translations.visitorLogs || "Recent Activity"}
          </Text>
        </View>
        <TouchableOpacity>
          <Text className="text-xs font-bold text-primary">View All</Text>
        </TouchableOpacity>
      </View>

      {/* List Items */}
      <View className="p-2">
        {logs.slice(0, 3).map((log, index) => {
          const { name, purpose } = getVisitorDetails(log, translations);
          
          return (
            <View 
              key={log.id} 
              className={`flex-row items-center p-3 ${index !== 2 ? 'border-b border-gray-100' : ''}`}
            >
              {/* Icon Avatar */}
              <View className="w-10 h-10 rounded-full bg-background items-center justify-center mr-3 border border-card_border">
                <Text className="text-lg">{index === 0 ? '👨‍⚕️' : index === 1 ? '🚛' : '👷'}</Text>
              </View>

              {/* Text Content */}
              <View className="flex-1">
                <View className="flex-row items-center">
                  <Text className="text-sm font-bold text-text_primary mr-2">
                    {name}
                  </Text>
                  {log.qrCodeScanned && (
                    <View className="bg-primary/10 px-1.5 py-0.5 rounded flex-row items-center">
                      <QrCode size={10} color={COLORS.primary} />
                      <Text className="text-[10px] text-primary font-bold ml-1">QR</Text>
                    </View>
                  )}
                </View>
                <Text className="text-xs text-text_secondary mt-0.5">
                  {purpose} {log.vehicleNumber ? `• ${log.vehicleNumber}` : ''}
                </Text>
              </View>

              {/* Time */}
              <View className="items-end">
                <Text className="text-xs text-text_secondary font-medium">
                  {new Date(log.entryTime).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
                <Text className="text-[10px] text-gray-400">
                  {new Date(log.entryTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

// --- Component: Weather Card ---
const WeatherCard = ({
  image,
  high,
  low,
  location,
  currentTemp,
  status,
  onPress
}: {
  image: any;
  high: string;
  low: string;
  location: string;
  currentTemp: string;
  status: string;
  onPress: () => void;
}) => {
  return (
    <TouchableOpacity 
      activeOpacity={0.9} 
      onPress={onPress}
      className="flex justify-start items-center mt-12"
    >
      <ImageBackground
        source={images.weatherCard}
        className="w-11/12 max-w-[360px] h-[180px] rounded-xl overflow-hidden shadow-lg shadow-primary/30"
        imageStyle={{ resizeMode: 'contain', alignSelf: 'center' }}
      >
        <View className="absolute left-4 top-16">
          <Text className="text-5xl font-extrabold text-text_primary leading-none">
            {currentTemp}°
          </Text>
          <Text className="text-xl relative bottom-8 text-text_secondary mt-8 font-semibold pr-2">
            H:{high}° L:{low}°
          </Text>
          <Text className="text-xl relative bottom-5 text-text_secondary font-semibold">
            {location}
          </Text>
        </View>

        <Image source={image} className="absolute right-4 top-6 w-32 h-24" />

        <Text className="absolute bottom-6 right-10 text-left text-text_secondary text-xl font-semibold">
          {status}
        </Text>
      </ImageBackground>
    </TouchableOpacity>
  );
};

// --- Main Screen ---
export default function Index() {
  const { translations } = useLanguage();
  const [modalVisible, setModalVisible] = useState(false);
  
  const latestWeather = mockWeatherData[mockWeatherData.length - 1];

  return (
    <View style={{ flex: 1 }} className="bg-background">
      <ScrollView 
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <WeatherCard
          image={images.threed_sun_rain}
          location="Goregaon, Mumbai"
          currentTemp={latestWeather.temperature.toString()}
          high="31"
          low="28"
          status={translations.rainy || "Rainy"}
          onPress={() => setModalVisible(true)}
        />

        {/* The New Visitor Log Card */}
        <VisitorLogCard translations={translations} />

        <Text className="p-2 text-xl font-bold text-text_primary px-6 mt-6">
          {translations.takeQuickLook || "Take a Quick Look :"} 
        </Text>
        
        {/* Container for 3D List to ensure visibility inside ScrollView */}
        <View style={{ height: 400 }}>
          <ThreeDFlatList topOffset={-12} />
        </View>

      </ScrollView>

      {/* --- Detailed Weather Modal --- */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{translations.weatherDetails || "Environmental Data"}</Text>
            <TouchableOpacity 
              style={styles.modalCloseButton}
              onPress={() => setModalVisible(false)}
            >
              <X size={24} color={COLORS.text_secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Temperature Line Chart */}
            <View style={styles.chartSection}>
              <View style={styles.chartHeader}>
                <ThermometerSun size={24} color={COLORS.secondary} />
                <Text style={styles.chartTitle}>{translations.temperature || "Temperature"}</Text>
              </View>
              <View style={styles.cardContainer}>
                {/* Current Temperature Display */}
                <View style={styles.currentTempDisplay}>
                  <Text style={styles.currentTemp}>{latestWeather.temperature}°</Text>
                  <Text style={styles.tempUnit}>C | °F</Text>
                  <View style={styles.weatherDetails}>
                    <Text style={styles.weatherDetailText}>{translations.precipitation || "Precipitation"}: 0%</Text>
                    <Text style={styles.weatherDetailText}>{translations.humidity || "Humidity"}: {latestWeather.humidity}%</Text>
                    <Text style={styles.weatherDetailText}>{translations.wind || "Wind"}: 5 km/h</Text>
                  </View>
                </View>

                {/* Tab Selection */}
                <View style={styles.tempTabs}>
                  <View style={[styles.tempTab, styles.activeTab]}>
                    <Text style={[styles.tempTabText, styles.activeTabText]}>{translations.temperature || "Temperature"}</Text>
                  </View>
                </View>

                {/* Smooth Line Chart */}
                <View style={styles.smoothLineChart}>
                  <View style={styles.tempValuesRow}>
                    {[25, 26, 28, 29, 28, 27, 26, 25].map((temp, index) => (
                      <Text key={index} style={styles.tempValueLabel}>{temp}</Text>
                    ))}
                  </View>
                  <View style={styles.tempCurveContainer}>
                    <View style={styles.tempCurve} />
                    <View style={styles.tempFilledArea} />
                  </View>
                  <View style={styles.timeLabelsRow}>
                    {['6 am', '9 am', '12 pm', '3 pm', '6 pm', '9 pm', '12 am', '3 am'].map((time, index) => (
                      <Text key={index} style={styles.timeLabel}>{time}</Text>
                    ))}
                  </View>
                </View>

                {/* Weekly Forecast */}
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.weeklyForecastScroll}
                  contentContainerStyle={styles.weeklyForecast}
                >
                  {[
                    { day: 'Sun', icon: '🌧️', high: 29, low: 24 },
                    { day: 'Mon', icon: '🌧️', high: 29, low: 24 },
                    { day: 'Tue', icon: '🌧️', high: 29, low: 24 },
                    { day: 'Wed', icon: '☀️', high: 29, low: 24 },
                    { day: 'Thu', icon: '☀️', high: 30, low: 25 },
                    { day: 'Fri', icon: '☀️', high: 31, low: 24 },
                    { day: 'Sat', icon: '⛅', high: 31, low: 24 },
                  ].map((forecast, index) => (
                    <View key={index} style={styles.forecastDay}>
                      <Text style={styles.forecastDayName}>{forecast.day}</Text>
                      <Text style={styles.forecastIcon}>{forecast.icon}</Text>
                      <Text style={styles.forecastTemp}>{forecast.high}° <Text style={styles.forecastLowTemp}>{forecast.low}°</Text></Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </View>

            {/* Humidity Area Chart */}
            <View style={styles.chartSection}>
              <View style={styles.chartHeader}>
                <Droplets size={24} color={COLORS.primary} />
                <Text style={styles.chartTitle}>{translations.humidityLevels || "Humidity Levels"}</Text>
              </View>
              <View style={styles.areaChartContainer}>
                <View style={styles.areaChart}>
                  {[65, 72, 68, 80, 75, 60, 55, 70, 85, 90, 78, 65, 72, 80].map((humidity, index) => (
                    <View key={index} style={styles.areaChartBar}>
                      <View 
                        style={[
                          styles.humidityArea,
                          { 
                            height: humidity * 1.2,
                            backgroundColor: `${COLORS.primary}80` 
                          }
                        ]} 
                      />
                      <Text style={styles.areaChartValue}>{humidity}%</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.chartLabelsRow}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'].map((day, index) => (
                    <Text key={index} style={styles.chartAxisLabel}>{index % 2 === 0 ? day : ''}</Text>
                  ))}
                </View>
              </View>
            </View>

            {/* Rainfall Column Chart */}
            <View style={styles.chartSection}>
              <View style={styles.chartHeader}>
                <CloudRain size={24} color={COLORS.text_secondary} />
                <Text style={styles.chartTitle}>{translations.rainfallDistribution || "Rainfall Distribution"}</Text>
              </View>
              <View style={styles.columnChartContainer}>
                <View style={styles.columnChart}>
                  {[0, 5, 12, 25, 18, 2, 0, 8, 35, 42, 28, 10, 3, 15].map((rainfall, index) => (
                    <View key={index} style={styles.columnChartBar}>
                      <View 
                        style={[
                          styles.rainfallBar,
                          { 
                            height: Math.max(rainfall * 2.5, 8),
                            backgroundColor: rainfall > 30 ? COLORS.primary : rainfall > 15 ? `${COLORS.primary}99` : COLORS.card_border
                          }
                        ]} 
                      />
                      <Text style={styles.columnChartValue}>{rainfall}</Text>
                      <Text style={styles.columnChartLabel}>{index + 1}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.chartSubtitle}>{translations.dailyRainfall || "Daily Rainfall (mm)"}</Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

// --- Styles using Custom Palette ---
const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background, 
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.card_border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text_primary,
  },
  modalCloseButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card_bg, 
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  chartSection: {
    marginBottom: 32,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text_primary,
    marginLeft: 8,
  },
  // Unified Card Style for all charts
  cardContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.card_bg,
  },
  currentTempDisplay: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  currentTemp: {
    fontSize: 48,
    fontWeight: '300',
    color: COLORS.text_primary,
    marginRight: 8,
  },
  tempUnit: {
    fontSize: 14,
    color: COLORS.text_secondary,
    marginTop: 8,
  },
  weatherDetails: {
    marginLeft: 16,
    flex: 1,
  },
  weatherDetailText: {
    fontSize: 12,
    color: COLORS.text_secondary,
    marginBottom: 2,
  },
  tempTabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  tempTab: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: COLORS.primary, 
  },
  tempTabText: {
    fontSize: 12,
    color: COLORS.text_secondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.white,
  },
  smoothLineChart: {
    height: 120,
    marginBottom: 16,
    position: 'relative',
  },
  tempValuesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tempValueLabel: {
    fontSize: 12,
    color: COLORS.text_secondary,
    fontWeight: '500',
  },
  tempCurveContainer: {
    height: 60,
    position: 'relative',
    marginVertical: 8,
  },
  tempCurve: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: COLORS.secondary, 
    borderRadius: 2,
    transform: [{ scaleY: 2 }],
  },
  tempFilledArea: {
    position: 'absolute',
    top: 23,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: `${COLORS.secondary}20`, 
    borderRadius: 2,
  },
  timeLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeLabel: {
    fontSize: 10,
    color: COLORS.text_secondary,
  },
  weeklyForecastScroll: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.background,
  },
  weeklyForecast: {
    flexDirection: 'row',
    paddingHorizontal: 8,
  },
  forecastDay: {
    alignItems: 'center',
    marginHorizontal: 12,
    minWidth: 50,
  },
  forecastDayName: {
    fontSize: 12,
    color: COLORS.text_secondary,
    marginBottom: 4,
  },
  forecastIcon: {
    fontSize: 16,
    marginBottom: 4,
  },
  forecastTemp: {
    fontSize: 12,
    color: COLORS.text_primary,
    fontWeight: '500',
  },
  forecastLowTemp: {
    fontSize: 12,
    color: COLORS.text_secondary,
    fontWeight: '400',
  },
  // Humidity
  areaChartContainer: {
    height: 200,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.card_bg,
  },
  areaChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
  },
  areaChartBar: {
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 1,
  },
  humidityArea: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    minHeight: 5,
  },
  areaChartValue: {
    fontSize: 8,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  chartLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  chartAxisLabel: {
    fontSize: 10,
    color: COLORS.text_secondary,
    textAlign: 'center',
  },
  // Rainfall
  columnChartContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.card_bg,
  },
  columnChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  columnChartBar: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 18,
    marginHorizontal: 2,
  },
  rainfallBar: {
    width: 16,
    borderRadius: 3,
    marginBottom: 6,
    minHeight: 8,
  },
  columnChartValue: {
    fontSize: 9,
    color: COLORS.primary,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  columnChartLabel: {
    fontSize: 8,
    color: COLORS.text_secondary,
    textAlign: 'center',
  },
  chartSubtitle: {
    fontSize: 12,
    color: COLORS.text_secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});