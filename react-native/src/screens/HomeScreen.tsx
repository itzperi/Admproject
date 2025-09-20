import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchImageLibrary, launchCamera, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { analyzeImage, getScanHistory } from '../services/api';
import { ScanResult } from '../types';

const { width, height } = Dimensions.get('window');

const HomeScreen = ({ navigation }: any) => {
  const [recentScans, setRecentScans] = useState<ScanResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRecentScans();
  }, []);

  const loadRecentScans = async () => {
    try {
      const history = await getScanHistory(5);
      setRecentScans(history);
    } catch (error) {
      console.error('Error loading recent scans:', error);
    }
  };

  const requestCameraPermission = async (): Promise<boolean> => {
    const permission = Platform.OS === 'ios' 
      ? PERMISSIONS.IOS.CAMERA 
      : PERMISSIONS.ANDROID.CAMERA;

    const result = await request(permission);
    return result === RESULTS.GRANTED;
  };

  const requestStoragePermission = async (): Promise<boolean> => {
    const permission = Platform.OS === 'ios' 
      ? PERMISSIONS.IOS.PHOTO_LIBRARY 
      : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;

    const result = await request(permission);
    return result === RESULTS.GRANTED;
  };

  const handleImagePicker = (response: ImagePickerResponse) => {
    if (response.didCancel || response.errorMessage) {
      return;
    }

    const asset = response.assets?.[0];
    if (!asset) return;

    processImage(asset.uri!, asset.fileName || 'image.jpg');
  };

  const processImage = async (imageUri: string, fileName: string) => {
    setLoading(true);
    try {
      const result = await analyzeImage(imageUri, fileName);
      navigation.navigate('Results', { scanResult: result });
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze image. Please try again.');
      console.error('Analysis error:', error);
    } finally {
      setLoading(false);
    }
  };

  const takePhoto = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Permission Required', 'Camera permission is needed to take photos.');
      return;
    }

    launchCamera(
      {
        mediaType: 'photo' as MediaType,
        quality: 0.8,
        maxWidth: 1024,
        maxHeight: 1024,
      },
      handleImagePicker
    );
  };

  const selectFromGallery = async () => {
    const hasPermission = await requestStoragePermission();
    if (!hasPermission) {
      Alert.alert('Permission Required', 'Storage permission is needed to access photos.');
      return;
    }

    launchImageLibrary(
      {
        mediaType: 'photo' as MediaType,
        quality: 0.8,
        maxWidth: 1024,
        maxHeight: 1024,
      },
      handleImagePicker
    );
  };

  const navigateToCamera = () => {
    navigation.navigate('Camera');
  };

  const navigateToHistory = () => {
    navigation.navigate('History');
  };

  const navigateToResults = (scanResult: ScanResult) => {
    navigation.navigate('Results', { scanResult });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Icon name="camera-alt" size={60} color="#ffffff" />
          <Text style={styles.title}>AI Photo Scanner</Text>
          <Text style={styles.subtitle}>Discover what's in your photos</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.cameraButton]}
            onPress={takePhoto}
            disabled={loading}
          >
            <LinearGradient
              colors={['#ff6b6b', '#ee5a52']}
              style={styles.buttonGradient}
            >
              <Icon name="camera-alt" size={30} color="#ffffff" />
              <Text style={styles.buttonText}>Take Photo</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.galleryButton]}
            onPress={selectFromGallery}
            disabled={loading}
          >
            <LinearGradient
              colors={['#4ecdc4', '#44a08d']}
              style={styles.buttonGradient}
            >
              <Icon name="photo-library" size={30} color="#ffffff" />
              <Text style={styles.buttonText}>Gallery</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Analyzing image...</Text>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Scans</Text>
            <TouchableOpacity onPress={navigateToHistory}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          {recentScans.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {recentScans.map((scan) => (
                <TouchableOpacity
                  key={scan.id}
                  style={styles.scanCard}
                  onPress={() => navigateToResults(scan)}
                >
                  <Image source={{ uri: scan.imageUrl }} style={styles.scanImage} />
                  <View style={styles.scanInfo}>
                    <Text style={styles.scanTitle} numberOfLines={1}>
                      {scan.analysis?.objects?.[0] || 'Unknown Object'}
                    </Text>
                    <Text style={styles.scanDate}>
                      {new Date(scan.timestamp).toLocaleDateString()}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyState}>
              <Icon name="history" size={50} color="#cbd5e0" />
              <Text style={styles.emptyText}>No scans yet</Text>
              <Text style={styles.emptySubtext}>Take your first photo to get started!</Text>
            </View>
          )}
        </View>

        <View style={styles.featuresSection}>
          <Text style={styles.sectionTitle}>Features</Text>
          <View style={styles.featuresGrid}>
            <View style={styles.featureItem}>
              <Icon name="visibility" size={30} color="#667eea" />
              <Text style={styles.featureText}>Object Detection</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="text-fields" size={30} color="#667eea" />
              <Text style={styles.featureText}>Text Recognition</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="palette" size={30} color="#667eea" />
              <Text style={styles.featureText}>Color Analysis</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="face" size={30} color="#667eea" />
              <Text style={styles.featureText}>Face Detection</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 15,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#e2e8f0',
    marginTop: 8,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
  },
  actionButton: {
    width: (width - 60) / 2,
    height: 120,
    borderRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  cameraButton: {
    marginRight: 10,
  },
  galleryButton: {
    marginLeft: 10,
  },
  buttonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#667eea',
    fontWeight: '500',
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2d3748',
  },
  seeAllText: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '500',
  },
  scanCard: {
    width: 120,
    marginRight: 15,
    backgroundColor: '#ffffff',
    borderRadius: 15,
    padding: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  scanImage: {
    width: '100%',
    height: 80,
    borderRadius: 10,
    marginBottom: 8,
  },
  scanInfo: {
    flex: 1,
  },
  scanTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2d3748',
    marginBottom: 2,
  },
  scanDate: {
    fontSize: 10,
    color: '#718096',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#ffffff',
    borderRadius: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#a0aec0',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#cbd5e0',
    marginTop: 5,
    textAlign: 'center',
  },
  featuresSection: {
    marginBottom: 20,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureItem: {
    width: (width - 60) / 2,
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  featureText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2d3748',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default HomeScreen;
