import User from "../models/user.js"


//Update User CartData : /api/cart/update
export const updateCart = async (req, res) => {
    try {
        const { userId, cartItems } = req.body
        await User.findByIdAndUpdate(userId, { cartItems })
        res.json({ sucess: true, message: "Cart Updated" })
    } catch (error) {
        console.error("Logout Error:", error);

        return res.json({
            success: false,
            message: error.message
        });
    }
}