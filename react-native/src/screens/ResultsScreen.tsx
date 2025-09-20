import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  Share,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Share from 'react-native-share';

import { ScanResult } from '../types';

const { width } = Dimensions.get('window');

const ResultsScreen = ({ route, navigation }: any) => {
  const { scanResult } = route.params;
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    checkIfSaved();
  }, []);

  const checkIfSaved = async () => {
    try {
      const savedScans = await AsyncStorage.getItem('savedScans');
      if (savedScans) {
        const scans = JSON.parse(savedScans);
        setSaved(scans.some((scan: ScanResult) => scan.id === scanResult.id));
      }
    } catch (error) {
      console.error('Error checking saved status:', error);
    }
  };

  const saveScan = async () => {
    try {
      const savedScans = await AsyncStorage.getItem('savedScans');
      let scans = savedScans ? JSON.parse(savedScans) : [];
      
      if (!saved) {
        scans.push(scanResult);
        await AsyncStorage.setItem('savedScans', JSON.stringify(scans));
        setSaved(true);
        Alert.alert('Success', 'Scan saved to favorites!');
      } else {
        scans = scans.filter((scan: ScanResult) => scan.id !== scanResult.id);
        await AsyncStorage.setItem('savedScans', JSON.stringify(scans));
        setSaved(false);
        Alert.alert('Success', 'Scan removed from favorites!');
      }
    } catch (error) {
      console.error('Error saving scan:', error);
      Alert.alert('Error', 'Failed to save scan');
    }
  };

  const shareResults = async () => {
    try {
      const shareOptions = {
        title: 'AI Photo Scanner Results',
        message: `Check out what I found in this photo!\n\n${scanResult.analysis?.description || 'Analysis results'}`,
        url: scanResult.imageUrl,
      };

      await Share.open(shareOptions);
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return '#48bb78';
    if (confidence >= 0.6) return '#ed8936';
    return '#e53e3e';
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Icon name="check-circle" size={40} color="#ffffff" />
          <Text style={styles.headerTitle}>Analysis Complete</Text>
          <Text style={styles.headerSubtitle}>
            Confidence: {Math.round(scanResult.confidence * 100)}%
          </Text>
        </View>
      </LinearGradient>

      {/* Image */}
      <View style={styles.imageContainer}>
        <Image source={{ uri: scanResult.imageUrl }} style={styles.image} />
        <View style={styles.imageOverlay}>
          <Text style={styles.imageInfo}>
            {scanResult.originalName} • {formatDate(scanResult.timestamp)}
          </Text>
        </View>
      </View>

      {/* Confidence Meter */}
      <View style={styles.confidenceContainer}>
        <Text style={styles.sectionTitle}>Confidence Level</Text>
        <View style={styles.confidenceBar}>
          <View 
            style={[
              styles.confidenceFill, 
              { 
                width: `${scanResult.confidence * 100}%`,
                backgroundColor: getConfidenceColor(scanResult.confidence)
              }
            ]} 
          />
        </View>
        <Text style={styles.confidenceText}>
          {Math.round(scanResult.confidence * 100)}% confident
        </Text>
      </View>

      {/* Analysis Results */}
      <View style={styles.resultsContainer}>
        <Text style={styles.sectionTitle}>What I See</Text>
        <View style={styles.descriptionCard}>
          <Text style={styles.description}>
            {scanResult.analysis?.description || 'No description available'}
          </Text>
        </View>

        {/* Objects */}
        {scanResult.analysis?.objects && scanResult.analysis.objects.length > 0 && (
          <View style={styles.objectsContainer}>
            <Text style={styles.subsectionTitle}>Objects Detected</Text>
            <View style={styles.objectsList}>
              {scanResult.analysis.objects.map((object, index) => (
                <View key={index} style={styles.objectTag}>
                  <Text style={styles.objectText}>{object}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Tags */}
        {scanResult.analysis?.tags && scanResult.analysis.tags.length > 0 && (
          <View style={styles.tagsContainer}>
            <Text style={styles.subsectionTitle}>Tags</Text>
            <View style={styles.tagsList}>
              {scanResult.analysis.tags.map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Colors */}
        {scanResult.analysis?.dominantColors && scanResult.analysis.dominantColors.length > 0 && (
          <View style={styles.colorsContainer}>
            <Text style={styles.subsectionTitle}>Dominant Colors</Text>
            <View style={styles.colorsList}>
              {scanResult.analysis.dominantColors.map((color, index) => (
                <View key={index} style={styles.colorItem}>
                  <View style={[styles.colorSwatch, { backgroundColor: color }]} />
                  <Text style={styles.colorText}>{color}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Text Detection */}
        {scanResult.analysis?.text && scanResult.analysis.text.length > 0 && (
          <View style={styles.textContainer}>
            <Text style={styles.subsectionTitle}>Text Found</Text>
            <View style={styles.textList}>
              {scanResult.analysis.text.map((text, index) => (
                <Text key={index} style={styles.textItem}>• {text}</Text>
              ))}
            </View>
          </View>
        )}

        {/* Face Detection */}
        {scanResult.analysis?.faces && scanResult.analysis.faces.count > 0 && (
          <View style={styles.facesContainer}>
            <Text style={styles.subsectionTitle}>Faces Detected</Text>
            <Text style={styles.facesText}>
              {scanResult.analysis.faces.count} face(s) found
              {scanResult.analysis.faces.emotions.length > 0 && 
                ` • Emotions: ${scanResult.analysis.faces.emotions.join(', ')}`
              }
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.actionButton} onPress={shareResults}>
          <LinearGradient
            colors={['#48bb78', '#38a169']}
            style={styles.buttonGradient}
          >
            <Icon name="share" size={20} color="#ffffff" />
            <Text style={styles.buttonText}>Share</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={saveScan}>
          <LinearGradient
            colors={saved ? ['#e53e3e', '#c53030'] : ['#667eea', '#764ba2']}
            style={styles.buttonGradient}
          >
            <Icon name={saved ? "favorite" : "favorite-border"} size={20} color="#ffffff" />
            <Text style={styles.buttonText}>{saved ? 'Saved' : 'Save'}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => navigation.navigate('Home')}
        >
          <LinearGradient
            colors={['#ed8936', '#dd6b20']}
            style={styles.buttonGradient}
          >
            <Icon name="home" size={20} color="#ffffff" />
            <Text style={styles.buttonText}>Home</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Processing Info */}
      <View style={styles.processingInfo}>
        <Text style={styles.processingText}>
          Processed in {scanResult.processingTime}ms
        </Text>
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
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 10,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#e2e8f0',
    marginTop: 5,
  },
  imageContainer: {
    margin: 20,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  image: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 15,
  },
  imageInfo: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  confidenceContainer: {
    margin: 20,
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2d3748',
    marginBottom: 15,
  },
  confidenceBar: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 4,
  },
  confidenceText: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'right',
  },
  resultsContainer: {
    margin: 20,
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  descriptionCard: {
    backgroundColor: '#f7fafc',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  description: {
    fontSize: 16,
    color: '#4a5568',
    lineHeight: 24,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2d3748',
    marginBottom: 10,
    marginTop: 15,
  },
  objectsContainer: {
    marginBottom: 15,
  },
  objectsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  objectTag: {
    backgroundColor: '#667eea',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  objectText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
  tagsContainer: {
    marginBottom: 15,
  },
  tagsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  tagText: {
    color: '#4a5568',
    fontSize: 12,
    fontWeight: '500',
  },
  colorsContainer: {
    marginBottom: 15,
  },
  colorsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7fafc',
    padding: 8,
    borderRadius: 8,
  },
  colorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 8,
  },
  colorText: {
    fontSize: 12,
    color: '#4a5568',
    fontWeight: '500',
  },
  textContainer: {
    marginBottom: 15,
  },
  textList: {
    backgroundColor: '#f7fafc',
    padding: 15,
    borderRadius: 10,
  },
  textItem: {
    fontSize: 14,
    color: '#4a5568',
    marginBottom: 5,
  },
  facesContainer: {
    marginBottom: 15,
  },
  facesText: {
    fontSize: 14,
    color: '#4a5568',
    backgroundColor: '#f7fafc',
    padding: 15,
    borderRadius: 10,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    margin: 20,
    gap: 10,
  },
  actionButton: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
    gap: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  processingInfo: {
    alignItems: 'center',
    padding: 20,
  },
  processingText: {
    fontSize: 12,
    color: '#a0aec0',
  },
});

export default ResultsScreen;
