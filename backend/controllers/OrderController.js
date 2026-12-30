

// Place Order COD  : /api/order/cod

import Order from "../models/Order.js";
import Product from "../models/Product.js";

export const placeOrderCOD = async (req, res) => {
    try {
        const { userId, items, address } = req.body;
        if (!address || items.length === 0) {
            return res.json({ sucess: true, message: "Invaild Data" })
        }
        // Calculate Amount Using Items 
        let amount = await items.reduce(async (acc, item) => {
            const product = await Product.findById(item.product);
            return (await acc) + product.offerPrice * item.quantity
        }, 0)
        //Add TAX
        amount += Math.floor(amount * 0.02)

        await Order.create({
            userId,
            items,
            amount,
            address,
            paymentType: "COD"
        })

        return res.json({ sucess: true, message: "Order Placed Sucessfully" })
    } catch (error) {
        return res.json({ sucess: false, message: error.message })
    }
}

// Get Order By UserId  : /api/order/user

export const getUserOrders = async (req, res) => {
    try {
        const { userId } = req.body
        const orders = await Order.find({
            userId,
            $or: [{ paymentType: "COD" }, { isPaid: true }]
        }).populate("items.product address").sort({ createdAt: -1 })
        return res.json({ sucess: true, orders })
    } catch (error) {
        return res.json({ sucess: false, message: error.message })
    }
}


// GET ALL Orders (for Seller / Admin) : api/order/seller

export const getAllOrders = async (req, res) => {
    try {
        
        const orders = await Order.find({
            $or: [{ paymentType: "COD" }, { isPaid: true }]
        }).populate("items.product address").sort({ createdAt: -1 })
        return res.json({ sucess: true, orders })
    } catch (error) {
        return res.json({ sucess: false, message: error.message })
    }
}
