
import jwt from "jsonwebtoken";

const authSeller = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization;
        const bearerToken = authorization?.startsWith("Bearer ")
            ? authorization.slice(7)
            : null;
        const sellerToken = req.cookies?.sellerToken || bearerToken;

        if (!sellerToken) {
            return res.status(401).json({
                success: false,
                message: "Not Authorized. Please Login."
            });
        }

        if (!process.env.JWT_SECRET || !process.env.SELLER_EMAIL) {
            console.error("Seller authentication environment is incomplete.");
            return res.status(500).json({
                success: false,
                message: "Seller authentication is not configured."
            });
        }

        const tokenDecode = jwt.verify(
            sellerToken,
            process.env.JWT_SECRET
        );

        const tokenEmail = typeof tokenDecode.email === "string"
            ? tokenDecode.email.trim().toLowerCase()
            : "";
        if (tokenEmail !== process.env.SELLER_EMAIL.trim().toLowerCase()) {
            return res.status(401).json({
                success: false,
                message: "Invalid Seller Token"
            });
        }

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or Expired Token"
        });
    }
};

export default authSeller;
