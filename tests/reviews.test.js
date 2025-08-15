const request = require('supertest');
const app = require('../server');

// Mock the database models
jest.mock('../src/models/Review', () => ({
  create: jest.fn(),
  findAll: jest.fn(),
  findByPk: jest.fn(),
  update: jest.fn(),
  destroy: jest.fn()
}));

jest.mock('../src/models/User', () => ({
  findOne: jest.fn(),
  findByPk: jest.fn()
}));

jest.mock('../src/models/Product', () => ({
  findByPk: jest.fn()
}));

describe('Review API Tests', () => {
  let mockReview;
  let mockUser;
  let mockProduct;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Setup mock data
    mockUser = {
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      password: 'hashedpassword',
      role: 'user'
    };

    mockProduct = {
      id: 1,
      name: 'Test Product',
      description: 'Test Description',
      price: 99.99,
      stock: 10,
      category: 'Test Category',
      images: ['test.jpg'],
      seller: 1
    };

    mockReview = {
      id: 1,
      productId: 1,
      userId: 1,
      rating: 5,
      comment: 'Excellent product!',
      helpful: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });

  describe('POST /api/reviews', () => {
    it('should create a new review successfully', async () => {
      const Review = require('../src/models/Review');
      const Product = require('../src/models/Product');
      const User = require('../src/models/User');

      User.findByPk.mockResolvedValue(mockUser);
      Product.findByPk.mockResolvedValue(mockProduct);
      Review.create.mockResolvedValue(mockReview);

      const res = await request(app)
        .post('/api/reviews')
        .send({
          productId: 1,
          rating: 5,
          comment: 'Excellent product!'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.review).toBeDefined();
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .send({});

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should validate rating range', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .send({
          productId: 1,
          rating: 6,
          comment: 'Invalid rating'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/reviews/product/:productId', () => {
    it('should get all reviews for a product', async () => {
      const Review = require('../src/models/Review');
      Review.findAll.mockResolvedValue([mockReview]);

      const res = await request(app)
        .get('/api/reviews/product/1');

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
    });

    it('should return empty array for product with no reviews', async () => {
      const Review = require('../src/models/Review');
      Review.findAll.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/reviews/product/1');

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(0);
    });
  });

  describe('PUT /api/reviews/:id', () => {
    it('should update a review', async () => {
      const Review = require('../src/models/Review');
      const updatedReview = { ...mockReview, rating: 4, comment: 'Updated review' };
      
      Review.findByPk.mockResolvedValue(mockReview);
      Review.update.mockResolvedValue([1]);

      const res = await request(app)
        .put('/api/reviews/1')
        .send({
          rating: 4,
          comment: 'Updated review'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/reviews/:id', () => {
    it('should delete a review', async () => {
      const Review = require('../src/models/Review');
      
      Review.findByPk.mockResolvedValue(mockReview);
      Review.destroy.mockResolvedValue(1);

      const res = await request(app)
        .delete('/api/reviews/1');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('POST /api/reviews/:id/helpful', () => {
    it('should mark review as helpful', async () => {
      const Review = require('../src/models/Review');
      
      Review.findByPk.mockResolvedValue(mockReview);
      Review.update.mockResolvedValue([1]);

      const res = await request(app)
        .post('/api/reviews/1/helpful')
        .send({ helpful: true });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('POST /api/reviews/:id/reply', () => {
    it('should allow seller to reply to review', async () => {
      const Review = require('../src/models/Review');
      
      Review.findByPk.mockResolvedValue(mockReview);
      Review.update.mockResolvedValue([1]);

      const res = await request(app)
        .post('/api/reviews/1/reply')
        .send({
          reply: 'Thank you for your feedback!'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
