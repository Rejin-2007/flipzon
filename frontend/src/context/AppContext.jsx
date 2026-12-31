import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast'
import axios from 'axios';

axios.defaults.withCredentials = true;
axios.defaults.baseURL = import.meta.env.VITE_BACKEND_URL || "";
axios.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
        const isSellerRequest = config.url?.startsWith("/api/seller")
            || config.url?.startsWith("/api/product")
            || config.url === "/api/order/seller";
        const token = window.localStorage.getItem(isSellerRequest ? "sellerToken" : "userToken");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

export const AppContext = createContext();

export const AppContextProvider = ( {children} ) => {

    const currency = import.meta.env.VITE_CURRENCY;

    const navigate = useNavigate();
    const [user, setUser] = useState(false);
    const [isSeller, setIsSeller] = useState(false);
    const [sellerAuthLoading, setSellerAuthLoading] = useState(true);
    const [userAuthLoading, setUserAuthLoading] = useState(true);
    const [showUserLogin, setShowUserLogin] = useState(false);
    const [products, setProducts] = useState([]);

    const [cartItems, setCartItems] = useState({});
    const [searchQuery, setSearchQuery] = useState("");

    // Fetch seller status
    const fetchSeller = async () => {
        try {
            const { data } = await axios.get('/api/seller/is-auth');
            setIsSeller(Boolean(data.success));
        } catch {
            setIsSeller(false);
        } finally {
            setSellerAuthLoading(false);
        }
    }

    // Fetch User Auth Status, User Data and Cart Items
    const fetchUser = async () => {
        try {
            const { data } = await axios.get('/api/user/is-auth');
            if(data.success){
                setUser(data.user);
                setCartItems(data.user.cartItems);
            }
        } catch (error) {
            setUser(null);
        } finally {
            setUserAuthLoading(false);
        }
    }

    // Fetch all products
    const fetchProducts = async () => {
        try {
            const { data } = await axios.get('/api/product/list');
            if(data.success){
                setProducts(data.products);
            }
            else{
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    // Add product to cart
    const addToCart = (itemId) => {
        const product = products.find((item) => item._id === itemId);
        const currentQuantity = cartItems[itemId] || 0;
        if (!product || !product.inStock || Number(product.quantity) <= currentQuantity) {
            toast.error("This product is out of stock");
            return false;
        }

        let cartData = structuredClone(cartItems);

        if(cartData[itemId]){
            cartData[itemId] += 1;
        }
        else{
            cartData[itemId] = 1;
        }
        setCartItems(cartData);
        toast.success("Added To Cart");
        return true;
    }

    // Get cart Item count
    const getCartCount = () => {
        let totalCount = 0;
        for(const item in cartItems){
            totalCount += cartItems[item];
        }
        return totalCount;
    }

    // Get cart total amount
    const getCartAmount = () => {
        let totalAmount = 0;
        for(const items in cartItems){
            let itemInfo = products.find((product) => product._id === items);
            if(cartItems[items] > 0){
                totalAmount += itemInfo.offerPrice * cartItems[items];
            }
        }
        return Math.floor(totalAmount * 100) / 100;
    }

    // Update cart item quantity
    const updateCartItem = (itemId, quantity) => {
        let cartData = structuredClone(cartItems);
        cartData[itemId] = quantity;
        setCartItems(cartData);
        toast.success("Cart updated");
    }

    // Remove product from cart
    const removeFromCart = (itemId) => {
        let cartData = structuredClone(cartItems);
        if(cartData[itemId]){
            cartData[itemId] -= 1;
            if(cartData[itemId] === 0){
                delete cartData[itemId];
            }
        }
        toast.success("Removed from cart");
        setCartItems(cartData);
    }

    // The cart page's trash action removes the whole line; product card minus buttons still decrement by one.
    const removeCartItem = (itemId) => {
        setCartItems((current) => {
            const cartData = { ...current };
            delete cartData[itemId];
            return cartData;
        });
        toast.success("Product removed from cart");
    }

    useEffect(() => {
        fetchUser();
        fetchSeller();
        fetchProducts();
    }, []);

    // Update Database Cart Items
    useEffect(() => {
        const updateCart = async () => {
            try {
                const { data } = await axios.post('/api/cart/update', {cartItems});
                if(!data.success){
                    toast.error(data.message);
                }
            } catch (error) {
                toast.error(error.message);
            }
        }
        if(user){
            updateCart();
        }
    }, [cartItems]);

    const value = { navigate, user, setUser, isSeller, setIsSeller, showUserLogin, setCartItems,
            setShowUserLogin, products, currency, addToCart, updateCartItem,
            removeFromCart, removeCartItem, cartItems, searchQuery, setSearchQuery, getCartAmount, getCartCount, axios,
            fetchProducts, fetchUser, sellerAuthLoading, userAuthLoading };

    return <AppContext.Provider value={value}>
        {children}
    </AppContext.Provider>
}

export const useAppContext = () => {
    return useContext(AppContext);
}
