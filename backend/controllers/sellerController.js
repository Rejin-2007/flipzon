import jwt from "jsonwebtoken";


//Seller Login : /api/seller/login

export const sellerLogin = async (req, res) => {
    const { email, password } = req.body;

    try {
        if (password === process.env.SELLER_PASSWORD && email === process.env.SELLER_EMAIL) {
            const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '7d' })
            res.cookie("sellerToken", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
                maxAge: 7 * 24 * 60 * 60 * 1000
            });
            return res.json({ success: true, message: "Logged In " })
        } else {
            return res.json({ success: false, message: "Invaild Credrentials " })
        }
    } catch (error) {
        console.error("Logout Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Seller Authentication api/seller/is-auth

export const isSellerAuth = async (req, res) => {
    try {

        return res.json({ success: true, });

    } catch (error) {
        console.error("Auth Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

//Seller Logout api/seller/logout

export const sellerLogout = async (req, res) => {
    try {
        res.clearCookie("sellerToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            path: "/"
        });

        return res.status(200).json({
            success: true,
            message: "Logged Out Successfully"
        });

    } catch (error) {
        console.error("Logout Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};