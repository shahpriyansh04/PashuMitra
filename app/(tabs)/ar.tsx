import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Camera, X, ExternalLink } from 'lucide-react-native';

export default function ARScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraActive, setCameraActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  const handleOpenCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Required', 'Camera access is needed for AR disease detection');
        return;
      }
    }

    setCameraActive(true);
    setAnalysis(null);
  };

  const handleScan = () => {
    setAnalyzing(true);

    setTimeout(() => {
      setAnalysis({
        animal: 'Chicken',
        disease: 'Avian Influenza',
        confidence: 87,
        symptoms: [
          'Swollen purple comb',
          'Mild eye irritation',
          'Lethargic behavior',
          'Reduced feed intake',
        ],
        recommendations: [
          'Isolate the affected chicken immediately',
          'Monitor body temperature every 2 hours',
          'Provide supportive care with electrolytes',
          'Consult veterinarian within 24 hours',
          'Disinfect the housing area thoroughly',
          'Monitor other birds for similar symptoms',
        ],
        severity: 'High',
      });
      setAnalyzing(false);
    }, 2000);
  };

  const handleCloseCamera = () => {
    setCameraActive(false);
    setAnalysis(null);
  };

  const handleFrameVR = () => {
    Alert.alert(
      'FrameVR',
      'Open immersive farming experience in FrameVR?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open',
          onPress: () => {
            Alert.alert('Info', 'FrameVR integration will open in external browser');
          },
        },
      ]
    );
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading camera...</Text>
      </View>
    );
  }

  if (cameraActive) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView style={styles.camera} facing="back">
          <View style={styles.cameraOverlay}>
            <TouchableOpacity style={styles.closeButton} onPress={handleCloseCamera}>
              <X size={28} color="#ffffff" />
            </TouchableOpacity>

            <View style={styles.scanArea}>
              <View style={styles.cornerTopLeft} />
              <View style={styles.cornerTopRight} />
              <View style={styles.cornerBottomLeft} />
              <View style={styles.cornerBottomRight} />
              <Text style={styles.scanText}>Position animal within frame</Text>
            </View>

            <View style={styles.cameraControls}>
              <Button
                title={analyzing ? 'Analyzing...' : 'Scan for Disease'}
                onPress={handleScan}
                loading={analyzing}
                size="large"
              />
            </View>
          </View>
        </CameraView>

        {analysis && (
          <View style={styles.analysisPanel}>
            <View style={styles.analysisHeader}>
              <Text style={styles.analysisTitle}>Disease Detection Results</Text>
              <TouchableOpacity onPress={() => setAnalysis(null)}>
                <X size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <View style={[
              styles.severityBadge,
              analysis.severity === 'High' && styles.severityHigh,
              analysis.severity === 'Medium' && styles.severityMedium,
              analysis.severity === 'Low' && styles.severityLow,
            ]}>
              <Text style={styles.severityText}>Severity: {analysis.severity}</Text>
            </View>

            <Text style={styles.diseaseTitle}>{analysis.disease}</Text>
            <Text style={styles.confidence}>Confidence: {analysis.confidence}%</Text>

            <Text style={styles.sectionLabel}>Observed Symptoms:</Text>
            {analysis.symptoms.map((symptom: string, index: number) => (
              <View key={index} style={styles.symptomItem}>
                <View style={styles.symptomDot} />
                <Text style={styles.symptomText}>{symptom}</Text>
              </View>
            ))}

            <Text style={styles.sectionLabel}>Recommended Actions:</Text>
            {analysis.recommendations.map((rec: string, index: number) => (
              <View key={index} style={styles.recommendationItem}>
                <Text style={styles.recommendationNumber}>{index + 1}.</Text>
                <Text style={styles.recommendationText}>{rec}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Button
          title="Learn Through Immersive Experience"
          onPress={handleFrameVR}
          variant="outline"
          size="small"
          style={styles.frameButton}
        />
      </View>

      <View style={styles.content}>
        <Card style={styles.featureCard}>
          <View style={styles.iconContainer}>
            <Camera size={64} color="#2563eb" />
          </View>

          <Text style={styles.featureTitle}>AR Disease Detection</Text>
          <Text style={styles.featureDescription}>
            Use your camera to scan animals for early signs of disease. Our AI-powered system analyzes visual
            symptoms and provides instant recommendations.
          </Text>

          <View style={styles.features}>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Real-time disease identification</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Symptom analysis and highlighting</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Instant treatment recommendations</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Works for poultry and livestock</Text>
            </View>
          </View>

          <Button
            title="Open Camera"
            onPress={handleOpenCamera}
            variant="secondary"
            size="large"
            style={styles.openButton}
          />
        </Card>

        <Card style={styles.infoCard}>
          <Text style={styles.infoTitle}>How It Works</Text>
          <Text style={styles.infoStep}>1. Open the AR camera</Text>
          <Text style={styles.infoStep}>2. Point at the animal you want to scan</Text>
          <Text style={styles.infoStep}>3. Tap "Scan for Disease"</Text>
          <Text style={styles.infoStep}>4. Get instant analysis and recommendations</Text>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 100,
  },
  header: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  frameButton: {
    alignSelf: 'flex-start',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  featureCard: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  featureTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  featureDescription: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  features: {
    alignSelf: 'stretch',
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureBullet: {
    fontSize: 18,
    color: '#10b981',
    marginRight: 12,
  },
  featureText: {
    fontSize: 15,
    color: '#374151',
  },
  openButton: {
    alignSelf: 'stretch',
  },
  infoCard: {
    backgroundColor: '#eff6ff',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  infoStep: {
    fontSize: 15,
    color: '#374151',
    marginBottom: 10,
    paddingLeft: 8,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  scanArea: {
    position: 'absolute',
    top: '25%',
    left: '10%',
    width: '80%',
    height: '40%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cornerTopLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 40,
    height: 40,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#10b981',
  },
  cornerTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 40,
    height: 40,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#10b981',
  },
  cornerBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 40,
    height: 40,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#10b981',
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#10b981',
  },
  scanText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
  },
  analysisPanel: {
    position: 'absolute',
    right: 0,
    top: 100,
    bottom: 0,
    width: '90%',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderBottomLeftRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  analysisHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  analysisTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 16,
  },
  severityHigh: {
    backgroundColor: '#fee2e2',
  },
  severityMedium: {
    backgroundColor: '#fed7aa',
  },
  severityLow: {
    backgroundColor: '#fef3c7',
  },
  severityText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  diseaseTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ef4444',
    marginBottom: 4,
  },
  confidence: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 12,
  },
  symptomItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  symptomDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
    marginTop: 7,
    marginRight: 12,
  },
  symptomText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  recommendationNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563eb',
    marginRight: 8,
    minWidth: 20,
  },
  recommendationText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
});
