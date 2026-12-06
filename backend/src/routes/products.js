import express from 'express';
import { Product } from '../models/Product.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products.map(p => p.toJSON()));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, modelCode, category, unit, defaultPrice, isActive } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Product name is required' });
    }
    const price = Number(defaultPrice);
    if (Number.isNaN(price) || price < 0) {
      return res.status(400).json({ error: 'Valid default price is required' });
    }

    const product = await Product.create({
      name: String(name).trim(),
      modelCode: modelCode ? String(modelCode).trim() : '',
      category: category || 'Dry Iron',
      unit: unit || 'Piece',
      defaultPrice: price,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json(product.toJSON());
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, modelCode, category, unit, defaultPrice, isActive } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (name !== undefined) product.name = String(name).trim();
    if (modelCode !== undefined) product.modelCode = String(modelCode).trim();
    if (category !== undefined) product.category = category;
    if (unit !== undefined) product.unit = unit;
    if (defaultPrice !== undefined) {
      const price = Number(defaultPrice);
      if (Number.isNaN(price) || price < 0) {
        return res.status(400).json({ error: 'Valid default price is required' });
      }
      product.defaultPrice = price;
    }
    if (isActive !== undefined) product.isActive = Boolean(isActive);

    await product.save();
    res.json(product.toJSON());
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
