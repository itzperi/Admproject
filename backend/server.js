const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:8081', 'http://localhost:19006'],
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// In-memory storage for demo (replace with database in production)
let scanHistory = [];

// AI Image Analysis Service (Mock implementation - replace with actual AI service)
class AIImageAnalyzer {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || 'demo-key';
  }

  async analyzeImage(imagePath) {
    try {
      // Mock AI analysis - replace with actual AI service like OpenAI Vision, Google Vision, etc.
      const mockAnalysis = this.generateMockAnalysis();
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return {
        success: true,
        analysis: mockAnalysis,
        confidence: Math.random() * 0.3 + 0.7, // 70-100% confidence
        processingTime: Math.random() * 1000 + 500
      };
    } catch (error) {
      console.error('AI Analysis Error:', error);
      return {
        success: false,
        error: 'Failed to analyze image',
        analysis: null
      };
    }
  }

  generateMockAnalysis() {
    const objects = [
      'a person', 'a dog', 'a cat', 'a car', 'a building', 'a tree', 'a flower',
      'a book', 'a phone', 'a laptop', 'a chair', 'a table', 'food', 'a landscape'
    ];
    
    const descriptions = [
      'This image shows a beautiful scene with vibrant colors and good lighting.',
      'The composition is well-balanced with interesting visual elements.',
      'I can see multiple objects that create an engaging visual narrative.',
      'The image has excellent clarity and shows various textures and details.',
      'This appears to be a well-captured moment with good photographic quality.'
    ];

    const tags = [
      'photography', 'nature', 'urban', 'portrait', 'landscape', 'object',
      'colorful', 'bright', 'detailed', 'clear', 'modern', 'artistic'
    ];

    const selectedObjects = this.getRandomItems(objects, Math.floor(Math.random() * 3) + 1);
    const selectedDescription = descriptions[Math.floor(Math.random() * descriptions.length)];
    const selectedTags = this.getRandomItems(tags, Math.floor(Math.random() * 5) + 3);

    return {
      description: `I can see ${selectedObjects.join(', ')}. ${selectedDescription}`,
      objects: selectedObjects,
      tags: selectedTags,
      dominantColors: this.generateDominantColors(),
      text: this.generateTextDetection(),
      faces: this.generateFaceDetection()
    };
  }

  getRandomItems(array, count) {
    const shuffled = [...array].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  generateDominantColors() {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];
    return this.getRandomItems(colors, 3);
  }

  generateTextDetection() {
    const hasText = Math.random() > 0.7;
    if (hasText) {
      return ['Sample Text', 'Welcome', 'Hello World'];
    }
    return [];
  }

  generateFaceDetection() {
    const hasFaces = Math.random() > 0.6;
    if (hasFaces) {
      return {
        count: Math.floor(Math.random() * 3) + 1,
        emotions: ['happy', 'neutral', 'surprised']
      };
    }
    return { count: 0, emotions: [] };
  }
}

const aiAnalyzer = new AIImageAnalyzer();

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Upload and analyze image
app.post('/api/analyze', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        error: 'No image file provided' 
      });
    }

    const imagePath = req.file.path;
    const imageUrl = `/uploads/${req.file.filename}`;

    // Resize image for better processing
    const resizedPath = path.join(uploadsDir, `resized-${req.file.filename}`);
    await sharp(imagePath)
      .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(resizedPath);

    // Analyze image with AI
    const analysisResult = await aiAnalyzer.analyzeImage(resizedPath);

    if (!analysisResult.success) {
      return res.status(500).json({
        success: false,
        error: analysisResult.error
      });
    }

    // Create scan record
    const scanRecord = {
      id: uuidv4(),
      imageUrl: imageUrl,
      originalName: req.file.originalname,
      analysis: analysisResult.analysis,
      confidence: analysisResult.confidence,
      processingTime: analysisResult.processingTime,
      timestamp: new Date().toISOString(),
      fileSize: req.file.size
    };

    // Add to history
    scanHistory.unshift(scanRecord);
    
    // Keep only last 100 scans
    if (scanHistory.length > 100) {
      scanHistory = scanHistory.slice(0, 100);
    }

    res.json({
      success: true,
      data: scanRecord
    });

  } catch (error) {
    console.error('Upload/Analysis Error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Get scan history
app.get('/api/history', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    
    const paginatedHistory = scanHistory.slice(offset, offset + limit);
    
    res.json({
      success: true,
      data: {
        scans: paginatedHistory,
        total: scanHistory.length,
        hasMore: offset + limit < scanHistory.length
      }
    });
  } catch (error) {
    console.error('History Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch history'
    });
  }
});

// Get specific scan
app.get('/api/scan/:id', (req, res) => {
  try {
    const scanId = req.params.id;
    const scan = scanHistory.find(s => s.id === scanId);
    
    if (!scan) {
      return res.status(404).json({
        success: false,
        error: 'Scan not found'
      });
    }
    
    res.json({
      success: true,
      data: scan
    });
  } catch (error) {
    console.error('Get Scan Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch scan'
    });
  }
});

// Delete scan
app.delete('/api/scan/:id', (req, res) => {
  try {
    const scanId = req.params.id;
    const scanIndex = scanHistory.findIndex(s => s.id === scanId);
    
    if (scanIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Scan not found'
      });
    }
    
    const scan = scanHistory[scanIndex];
    
    // Delete file from filesystem
    const filePath = path.join(__dirname, 'uploads', path.basename(scan.imageUrl));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    // Remove from history
    scanHistory.splice(scanIndex, 1);
    
    res.json({
      success: true,
      message: 'Scan deleted successfully'
    });
  } catch (error) {
    console.error('Delete Scan Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete scan'
    });
  }
});

// Clear all history
app.delete('/api/history', (req, res) => {
  try {
    // Delete all files
    scanHistory.forEach(scan => {
      const filePath = path.join(__dirname, 'uploads', path.basename(scan.imageUrl));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });
    
    scanHistory = [];
    
    res.json({
      success: true,
      message: 'All history cleared successfully'
    });
  } catch (error) {
    console.error('Clear History Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear history'
    });
  }
});

// Serve uploaded images
app.use('/uploads', express.static(uploadsDir));

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Error:', error);
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large. Maximum size is 10MB.'
      });
    }
  }
  
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 AI Photo Scanner Backend running on port ${PORT}`);
  console.log(`📱 Health check: http://localhost:${PORT}/health`);
  console.log(`📸 Upload endpoint: http://localhost:${PORT}/api/analyze`);
});

module.exports = app;
