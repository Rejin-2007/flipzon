import { v2 as cloudinary } from 'cloudinary';
import Product from '../models/Product.js';

// Add Product : /api/product/add
export const addProduct = async (req, res) => {
    try {
        const productData = JSON.parse(req.body.productData || "{}");
        const { name, description, category, price, offerPrice, quantity } = productData;
        if (!name?.trim() || !category || !Array.isArray(description) ||
            !Number.isFinite(Number(price)) || !Number.isFinite(Number(offerPrice)) ||
            !Number.isInteger(Number(quantity)) || Number(quantity) < 0) {
            return res.status(400).json({ success: false, message: "Enter valid product details and stock quantity" });
        }

        const images = req.files || [];
        if (images.length === 0) {
            return res.status(400).json({ success: false, message: "Upload at least one product image" });
        }
        let imagesUrl = await Promise.all(images.map(async (item) =>{
            let result = await cloudinary.uploader.upload(item.path, {resource_type: 'image'});
            return result.secure_url;
        }));
        await Product.create({
            ...productData,
            name: name.trim(),
            price: Number(price),
            offerPrice: Number(offerPrice),
            quantity: Number(quantity),
            inStock: Number(quantity) > 0,
            images: imagesUrl,
        });
        res.json({success: true, message: "Product Added"});
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

// Delete Product : /api/product/delete
export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) {
            return res.status(400).json({ success: false, message: "Product id is required" });
        }

        const deletedProduct = await Product.findByIdAndDelete(id);
        if (!deletedProduct) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        res.json({ success: true, message: "Product deleted" });
    } catch (error) {
        console.log(error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

// Get Product : /api/product/list
export const productList = async (req, res) => {
    try {
        const products = await Product.find({});
        res.json({success: true, products});
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

// Get Single Product : /api/product/id
export const productById = async (req, res) => {
    try {
        const { id } = req.body;
        const product = await Product.findById(id);
        res.json({success: true, product});
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

// Change Product inStock : /api/product/stock
export const changeStock = async (req, res) => {
    try {
        const { id, quantity, inStock } = req.body;
        let update;

        // Availability toggles preserve positive inventory; enabling a zero-quantity product makes one unit available.
        // Existing quantity updates keep their original behavior for stock editor/API clients.
        if (typeof inStock === "boolean") {
            // Turning availability on with zero inventory needs one sellable unit to make the toggle useful.
            update = inStock
                ? { $set: { inStock: true }, $max: { quantity: 1 } }
                : { inStock: false };
        } else if (Number.isInteger(quantity) && quantity >= 0) {
            update = { quantity, inStock: quantity > 0 };
        } else {
            return res.json({ success: false, message: "Provide a valid stock status or quantity" });
        }

        const updatedProduct = await Product.findByIdAndUpdate(id, update, { returnDocument: 'after' });
        if (!updatedProduct) {
            return res.json({ success: false, message: "Product not found" });
        }

        res.json({ success: true, message: "Stock Updated", product: updatedProduct });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
