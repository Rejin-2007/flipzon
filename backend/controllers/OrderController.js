import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Stripe from 'stripe';
import User from '../models/user.js';

// Resolve Stripe when a request runs so dotenv has loaded the backend environment first.
const getStripeClient = () => process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null;

// Place Order COD : /api/order/cod
export const placeOrderCOD = async (req, res) => {
    try {
        const { address, items } = req.body;
        const userId = req.userId;
        if (!address || items.length === 0) {
            return res.json({ success: false, message: "Invalid data" });
        }

        // Calculate total amount
        let amount = await items.reduce(async (acc, item) => {
            const product = await Product.findById(item.product);
            return (await acc) + product.offerPrice * item.quantity;
        }, 0);

        amount += Math.floor(amount * 0.02); // Tax

        await Order.create({
            userId,
            items,
            amount,
            address,
            paymentType: "COD",
            isPaid: false
        });

        return res.json({ success: true, message: "Order placed successfully!" });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// Place Order Stripe : /api/order/stripe
export const placeOrderStripe = async (req, res) => {
    try {
        const stripe = getStripeClient();
        if (!stripe) {
            return res.status(503).json({ success: false, message: "Stripe is not configured." });
        }
        const userId = req.userId;
        const { address, items } = req.body;
        const { origin } = req.headers;

        if (!address || items.length === 0) {
            return res.json({ success: false, message: "Invalid data" });
        }

        let productData = [];

        const subtotal = await items.reduce(async (acc, item) => {
            const product = await Product.findById(item.product);
            if (!product) throw new Error("A product in your cart could not be found.");
            productData.push({
                name: product.name,
                price: product.offerPrice,
                quantity: item.quantity
            });
            return (await acc) + product.offerPrice * item.quantity;
        }, 0);

        const subtotalCents = Math.round(subtotal * 100);
        const taxCents = Math.round(subtotalCents * 0.02);
        const amount = (subtotalCents + taxCents) / 100;

        const order = await Order.create({
            userId,
            items,
            amount,
            address,
            paymentType: "Online",
            isPaid: false
        });

        // Stripe line items
        const line_items = productData.map(item => ({
            price_data: {
                currency: "usd",
                product_data: { name: item.name },
                unit_amount: Math.round(item.price * 100)
            },
            quantity: item.quantity
        }));
        if (taxCents > 0) {
            line_items.push({
                price_data: {
                    currency: "usd",
                    product_data: { name: "Tax (2%)" },
                    unit_amount: taxCents
                },
                quantity: 1
            });
        }

        const session = await stripe.checkout.sessions.create({
            line_items,
            mode: "payment",
            success_url: `${origin}/loader?next=my-orders&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/cart`,
            metadata: {
                orderId: order._id.toString(),
                userId: userId.toString(),
            },
            payment_intent_data: {
                metadata: {
                    orderId: order._id.toString(),
                    userId: userId.toString(),
                }
            }
        });

        return res.json({ success: true, url: session.url });

    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// Verify Stripe Checkout with Stripe directly before exposing an online order.
export const verifyStripePayment = async (req, res) => {
    try {
        const stripe = getStripeClient();
        if (!stripe) {
            return res.status(503).json({ success: false, message: "Stripe is not configured." });
        }

        const { sessionId } = req.body;
        if (!sessionId) {
            return res.status(400).json({ success: false, message: "Checkout session id is required." });
        }

        const session = await stripe.checkout.sessions.retrieve(sessionId);
        const userId = req.userId.toString();
        if (session.payment_status !== "paid" || session.metadata?.userId !== userId) {
            return res.status(409).json({ success: false, message: "Stripe has not confirmed this payment." });
        }

        const orderId = session.metadata?.orderId;
        if (!orderId) {
            return res.status(400).json({ success: false, message: "Checkout session is missing its order reference." });
        }

        const order = await Order.findOneAndUpdate(
            { _id: orderId, userId, paymentType: "Online" },
            { isPaid: true },
            { returnDocument: "after" }
        );
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found for this payment." });
        }

        await User.findByIdAndUpdate(userId, { cartItems: {} });
        return res.json({ success: true, message: "Payment verified", orderId: order._id });
    } catch (error) {
        console.error("Stripe payment verification failed:", error.message);
        return res.status(500).json({ success: false, message: "Unable to verify Stripe payment." });
    }
}

// Stripe Webhooks to verify payments : /stripe
export const stripeWebhooks = async (req, res) => {
    const stripe = getStripeClient();
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
        return res.status(503).json({ success: false, message: "Stripe webhooks are not configured." });
    }
    const sig = req.headers["stripe-signature"];
    let event;
    try {
        // Stripe requires raw body
        event = stripe.webhooks.constructEvent(
            req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    try {
        if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
            return res.status(200).json({ received: true });
        }
        const session = event.data.object;
        if (session.payment_status !== "paid") return res.status(200).json({ received: true });
        const orderId = session.metadata?.orderId;
        const userId = session.metadata?.userId;
        if (!orderId || !userId) {
            console.error("Missing metadata for orderId or userId");
            return res.status(400).send("Missing metadata");
        }
        // Update order to mark as paid
        const updatedOrder = await Order.findOneAndUpdate(
            { _id: orderId, userId, paymentType: "Online" },
            { isPaid: true },
            { returnDocument: 'after' } // return the updated document
        );
        if (!updatedOrder) {
            return res.status(404).send("Order not found");
        }
        // Clear user's cart
        await User.findByIdAndUpdate(userId, { cartItems: {} });
        res.status(200).json({ received: true });
    } catch (err) {
        console.error("Error handling webhook:", err.message);
        res.status(500).send("Internal server error");
    }
};


// Get Orders by userId : /api/order/user
export const getUserOrders = async (req, res) => {
    try {
        const userId = req.userId;
        const orders = await Order.find({
            userId,
            $or: [{ paymentType: "COD" }, { paymentType: "Online", isPaid: true }],
        }).populate("items.product address").sort({ createdAt: -1 });
        res.json({ success: true, orders });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// Get all orders (for seller / admin) : /api/order/seller
export const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            $or: [{ paymentType: "COD" }, { paymentType: "Online", isPaid: true }],
        }).populate("items.product address").sort({ createdAt: -1 });
        res.json({ success: true, orders });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}
