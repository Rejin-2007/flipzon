// Add Address : /api/address/add

import Address from "../models/Address.js"

export const addAddress = async (req, res) => {
    try {
        const { address, userId } = req.body
        await Address.create({ ...address, userId })
        res.json({ sucess: true, message: "Address Is Sucessfully Added" })
    } catch (error) {
        console.error("Logout Error:", error);

        return res.json({
            success: false,
            message: error.message
        });
    }
}

// Get Address : api/address/get

export const getAddress = async (req, res) => {
    try {
        const { userId } = req.body
        const addresses = await Address.find({ userId })
        res.json({ sucess: true, message: addresses })
    } catch (error) {
        console.error("Logout Error:", error);

        return res.json({
            success: false,
            message: error.message
        });
    }
}