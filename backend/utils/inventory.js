import Product from "../models/Product.js";

export class InventoryError extends Error {
    constructor(message) {
        super(message);
        this.name = "InventoryError";
        this.statusCode = 409;
    }
}

// Apply each item's stock change inside the caller's MongoDB transaction.
export const consumeInventory = async (items, session) => {
    const quantities = new Map();
    for (const item of items) {
        const productId = item.product?._id || item.product;
        const quantity = Number(item.quantity);
        if (!productId || !Number.isInteger(quantity) || quantity < 1) {
            throw new InventoryError("Order contains an invalid product quantity.");
        }
        const key = productId.toString();
        quantities.set(key, (quantities.get(key) || 0) + quantity);
    }

    for (const [productId, quantity] of quantities) {
        const product = await Product.findOneAndUpdate(
            { _id: productId, inStock: true, quantity: { $gte: quantity } },
            { $inc: { quantity: -quantity } },
            { returnDocument: "after", session }
        );
        if (!product) {
            throw new InventoryError("One or more products no longer have enough stock.");
        }
        if (product.quantity === 0) {
            product.inStock = false;
            await product.save({ session });
        }
    }
};
