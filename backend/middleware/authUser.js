import jwt from 'jsonwebtoken';


const authUser = async (req, res, next) => {
    const authorization = req.headers.authorization;
    const bearerToken = authorization?.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;
    const userToken = req.cookies?.userToken || bearerToken;
    if (!userToken) {
        return res.status(401).json({ success: false, message: "Not Authorized" });
    }
    try {
        const tokenDecode = jwt.verify(userToken, process.env.JWT_SECRET);
        if(tokenDecode.id){
            req.userId = tokenDecode.id;
        }else{
            return res.status(401).json({ success: false, message: "Not Authorized" });
        }
        next();
    } catch {
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
}

export default authUser;
