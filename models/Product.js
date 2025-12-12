const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  public_id: { type: String }, // For Cloudinary
  alt: { type: String, default: 'Perfume image' }
});

const priceSchema = new mongoose.Schema({
  value: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  final_price: { type: Number }
});

const stockSchema = new mongoose.Schema({
  available: { type: Boolean, default: true },
  quantity: { type: Number, default: 0, min: 0 }
});

const ratingSchema = new mongoose.Schema({
  average: { type: Number, default: 0, min: 0, max: 5 },
  count: { type: Number, default: 0 }
});

const deliverySchema = new mongoose.Schema({
  free_shipping: { type: Boolean, default: false },
  estimated_days: { type: String, default: '5-7' }
});

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true
  },
  brand: {
    type: String,
    required: [true, 'Brand is required'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    default: 'Men'
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  size: {
    type: String,
    required: [true, 'Size is required'],
    default: '100ml'
  },
  type: {
    type: String,
    default: 'Eau de Parfum'
  },
  gender: {
    type: String,
    default: 'Unisex'
  },
  price: {
    type: priceSchema,
    required: [true, 'Price is required']
  },
  stock: {
    type: stockSchema,
    default: () => ({ available: true, quantity: 0 })
  },
  images: {
    type: [imageSchema],
    validate: {
      validator: function(v) {
        return v.length <= 5; // Max 5 images
      },
      message: 'Cannot upload more than 5 images'
    },
    default: []
  },
  rating: {
    type: ratingSchema,
    default: () => ({ average: 0, count: 0 })
  },
  tags: {
    type: [String],
    default: []
  },
  fragrance_family: {
    type: String,
    default: 'Fresh'
  },
  delivery: {
    type: deliverySchema,
    default: () => ({ free_shipping: false, estimated_days: '5-7' })
  }
}, {
  timestamps: true
});

productSchema.pre('save', function(next) {
  if (this.price && this.price.value) {
    const discount = this.price.discount || 0;
    this.price.final_price = this.price.value * (1 - discount / 100);
  }

  if (typeof next === 'function') {
    return next();
  }
  return undefined;
});

module.exports = mongoose.model('Product', productSchema);