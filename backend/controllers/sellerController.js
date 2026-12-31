
import jwt from "jsonwebtoken";

// Seller Login: POST /api/seller/login
export const sellerLogin = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const sellerEmail = process.env.SELLER_EMAIL?.trim().toLowerCase();
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!normalizedEmail || typeof password !== "string" || !password) {
            return res.status(400).json({ success: false, message: "Email and password are required." });
        }

        if (!process.env.JWT_SECRET || !sellerEmail || !process.env.SELLER_PASSWORD) {
            console.error("Seller authentication environment is incomplete.");
            return res.status(500).json({ success: false, message: "Seller authentication is not configured." });
        }

        if (
            normalizedEmail !== sellerEmail ||
            password !== process.env.SELLER_PASSWORD
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid Credentials"
            });
        }

        const token = jwt.sign(
            { email: sellerEmail },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.cookie("sellerToken", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: "/"
        });

        return res.status(200).json({
            success: true,
            message: "Logged In Successfully",
            token
        });

    } catch (error) {
        console.error("Seller Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete seller login."
        });
    }
};

// Seller Authentication: GET /api/seller/is-auth
export const isSellerAuth = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            message: "Seller Authenticated"
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Seller Logout: GET /api/seller/logout (as used by the reference client)
export const sellerLogout = async (req, res) => {
    try {
        res.clearCookie("sellerToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            path: "/"
        });

        return res.status(200).json({
            success: true,
            message: "Logged Out Successfully"
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
