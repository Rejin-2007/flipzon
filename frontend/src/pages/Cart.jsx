import { useEffect, useMemo, useState } from "react";
import { useAppContext } from '../context/AppContext.jsx';
import { assets } from "../assets/assets.js";
import toast from "react-hot-toast";

const Cart = () => {
    const { products, currency, cartItems, setCartItems, removeCartItem, getCartCount, updateCartItem,
        navigate, getCartAmount, axios, user, fetchProducts } = useAppContext();

    const [ addresses, setAddresses] = useState([]);
    const [showAddress, setShowAddress] = useState(false);
    const [ selectedAddress, setSelectedAddress] = useState(null);
    const [ paymentOption, setPaymentOption] = useState("COD");

    const placeOrder = async () => {
        try {
            const unavailableItem = cartArray.find((item) =>
                !item.inStock || item.cartQuantity > Number(item.quantity || 0)
            );
            if (unavailableItem) {
                return toast.error(`${unavailableItem.name} no longer has enough stock. Update the quantity to continue.`);
            }
            if(!selectedAddress){
                return toast.error("Please select an address");
            }
            // Place order with COD
            if(paymentOption === 'COD'){
                const { data } = await axios.post('/api/order/cod', {
                    items: cartArray.map(item => ({product: item._id, quantity: item.cartQuantity})),
                    address: selectedAddress._id
                });
                if(data.success){
                    toast.success(data.message);
                    setCartItems({});
                    await fetchProducts();
                    navigate('/my-orders');
                }else{
                    toast.error(data.message);
                }
            }
            // Place order with Stripe
            else{
                const { data } = await axios.post('/api/order/stripe', {
                    items: cartArray.map(item => ({product: item._id, quantity: item.cartQuantity})),
                    address: selectedAddress._id
                });
                if(data.success){
                    setCartItems({});
                    window.location.replace(data.url);
                }else{
                    toast.error(data.message);
                }
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    const cartArray = useMemo(() => Object.entries(cartItems || {}).flatMap(([id, cartQuantity]) => {
        const product = products.find((item) => item._id === id);
        // Keep catalog stock separate from the quantity selected in the cart.
        return product ? [{ ...product, cartQuantity }] : [];
    }), [products, cartItems]);

    const getUserAddress = async () => {
        try {
            const { data } = await axios.get('/api/address/get');
            if(data.success){
                setAddresses(data.addresses);
                if(data.addresses.length > 0){
                    setSelectedAddress(data.addresses[0]);
                }
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    useEffect(() => {
        if(user){
            getUserAddress();
        }
    }, [user]);

    if (!products.length || !cartItems) return null;

    if (cartArray.length === 0) {
        return (
            <main className="flex min-h-[calc(100vh-150px)] w-full items-center justify-center py-12">
                <section className="mx-auto flex max-w-md flex-col items-center px-6 text-center">
                    <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-primary/10">
                        <img src={assets.cart_icon} alt="" className="h-11 w-11 opacity-70" />
                    </div>
                    <h1 className="text-2xl font-semibold text-gray-800 md:text-3xl">Your cart is empty</h1>
                    <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500 md:text-base">
                        Looks like you haven’t added anything yet. Browse our products and find something you’ll love.
                    </p>
                    <button
                        type="button"
                        onClick={() => { navigate("/products"); scrollTo(0, 0); }}
                        className="mt-7 rounded-md bg-primary px-7 py-3 font-medium text-white transition hover:bg-primary-dull focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                        Continue Shopping
                    </button>
                </section>
            </main>
        );
    }

    return (
        <div className="flex flex-col md:flex-row mt-12">
            <div className='flex-1 max-w-4xl'>
                <h1 className="text-3xl font-medium mb-6">
                    Shopping Cart <span className="text-sm text-primary-dull">{getCartCount()} Items</span>
                </h1>

                <div className="grid grid-cols-[2fr_1fr_1fr] text-gray-500 text-base font-medium pb-3">
                    <p className="text-left">Product Details</p>
                    <p className="text-center">Subtotal</p>
                    <p className="text-center">Action</p>
                </div>

                {cartArray.map((product, index) => (
                    <div key={index} className="grid grid-cols-[2fr_1fr_1fr] text-gray-500 items-center text-sm md:text-base font-medium pt-3">
                        <div className="flex items-center md:gap-6 gap-3">
                            <div onClick={() => { navigate(`/products/${product.category.toLowerCase()}/${product._id}`); scrollTo(0,0)}}
                                 className="cursor-pointer w-24 h-24 flex items-center justify-center border border-gray-300 rounded overflow-hidden">
                                <img className="max-w-full h-full object-cover" src={product.images[0]} alt={product.name} />
                            </div>
                            <div>
                                <p className="hidden md:block font-semibold">{product.name}</p>
                                <div className="font-normal text-gray-500/70">
                                    <p>Weight: <span>{product.weight || "N/A"}</span></p>
                                <p className={Number(product.quantity) > 0 ? "text-stock" : "text-out-stock"}>
                                    Available: {product.quantity}
                                </p>
                                    <div className='flex items-center'>
                                        <p>Qty:</p>
                                        <select onChange={e => updateCartItem(product._id, Number(e.target.value))}
                                             value={cartItems[product._id]} className='outline-none'>
                                            {cartItems[product._id] > Number(product.quantity) && (
                                                <option value={cartItems[product._id]} disabled>
                                                    {cartItems[product._id]} (reduce to available stock)
                                                </option>
                                            )}
                                            {Array.from({ length: Number(product.quantity) || 0 }, (_, index) => (
                                                <option key={index} value={index + 1}>{index + 1}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <p className="text-center">{currency}{product.offerPrice * product.cartQuantity}</p>
                        <button onClick={() => removeCartItem(product._id)} className="cursor-pointer mx-auto" aria-label={`Remove ${product.name} from cart`}>
                            <img src={assets.remove_icon} alt="remove icon" className="inline-block w-6 h-6" />
                        </button>
                    </div>)
                )}

                <button onClick={() => { navigate("/products"); scrollTo(0,0);}} className="group cursor-pointer flex items-center mt-8 gap-2 text-primary-dull font-medium">
                    <img src={assets.arrow_right_icon_colored} className="group-hover:-translate-x-1 transition" alt="arrow icon" />
                    Continue Shopping
                </button>

            </div>

            {cartArray.length > 0 && <div className="max-w-[360px] w-full bg-gray-100/40 p-5 max-md:mt-16 border border-gray-300/70">
                <h2 className="text-xl md:text-xl font-medium">Order Summary</h2>
                <hr className="border-gray-300 my-5" />

                <div className="mb-6">
                    <p className="text-sm font-medium uppercase">Delivery Address</p>
                    <div className="relative flex justify-between items-start mt-2">
                        <p className="text-gray-500"> {selectedAddress ? `${selectedAddress.street},
                            ${selectedAddress.city}, ${selectedAddress.state}, ${selectedAddress.country}`
                             : "No address found" }
                        </p>
                        <button onClick={() => setShowAddress(!showAddress)} className="text-primary-dull hover:underline cursor-pointer">
                            Change
                        </button>
                        {showAddress && (
                            <div className="absolute top-12 py-1 bg-white border border-gray-300 text-sm w-full">
                                {addresses.map((address, index) => (
                                    <p onClick={() => {setSelectedAddress(address); setShowAddress(false)}}
                                        className="text-gray-500 p-2 hover:bg-gray-100">
                                        {address.street}, {address.city}, {address.state}, {address.country}.
                                    </p>))}
                                <p onClick={() => navigate("/add-address")} className="text-primary text-center cursor-pointer p-2 hover:bg-primary-dull">
                                    Add address
                                </p>
                            </div>
                        )}
                    </div>

                    <p className="text-sm font-medium uppercase mt-6">Payment Method</p>

                    <select onChange={e => setPaymentOption(e.target.value)} className="w-full border border-gray-300 bg-white px-3 py-2 mt-2 outline-none">
                        <option value="COD">Cash On Delivery</option>
                        <option value="Online">Online Payment</option>
                    </select>
                </div>

                <hr className="border-gray-300" />

                <div className="text-gray-500 mt-4 space-y-2">
                    <p className="flex justify-between">
                        <span>Price</span><span>{currency}{getCartAmount()}</span>
                    </p>
                    <p className="flex justify-between">
                        <span>Shipping Fee</span><span className="text-green-600">Free</span>
                    </p>
                    <p className="flex justify-between">
                        <span>Tax (2%)</span><span>{currency}{getCartAmount() * 2 / 100}</span>
                    </p>
                    <p className="flex justify-between text-lg font-medium mt-3">
                        <span>Total Amount:</span>
                        <span>{currency}{getCartAmount() + getCartAmount() * 2 / 100}</span>
                    </p>
                </div>

                <button onClick={placeOrder} className="w-full py-3 mt-6 cursor-pointer bg-primary text-white font-medium hover:bg-primary-dull transition">
                    {paymentOption === "COD" ? "Place Order" : "Proceed to Checkout" }
                </button>
            </div>}
        </div>
    );
}

export default Cart;
