
import { useState } from "react";
import { useAppContext } from "../context/AppContext";
import { assets, dummyAddress } from "../assets/assets";

const Cart = () => {
    const {
        products,
        currency,
        cartItems,
        removeFromCart,
        updateCartItem,
        navigate,
    } = useAppContext();

    const [showAddress, setShowAddress] = useState(false);

    const [selectedAddress, setSelectedAddress] = useState(
        dummyAddress?.[0] || null
    );

    const [paymentOption, setPaymentOption] = useState("COD");

    // Currency symbol
    const currencySymbol =
        typeof currency === "string" ? currency : "₹";

    // Prepare cart products
    const cartArray = Object.entries(cartItems || {})
        .map(([id, quantity]) => {
            const product = products?.find(
                (item) => item._id === id
            );

            if (!product || Number(quantity) <= 0) return null;

            return {
                ...product,
                quantity: Number(quantity),
            };
        })
        .filter(Boolean);

    // Calculate total quantity
    const cartCount = cartArray.reduce(
        (sum, product) => sum + product.quantity,
        0
    );

    // Calculate subtotal
    const total = cartArray.reduce(
        (sum, product) =>
            sum +
            Number(product.offerPrice || 0) * product.quantity,
        0
    );

    // Tax calculation (2%)
    const tax = total * 0.02;

    // Final amount
    const finalTotal = total + tax;

    // Handle order
    const placeOrder = async () => {
        if (cartArray.length === 0) {
            alert("Your cart is empty.");
            return;
        }

        if (!selectedAddress) {
            alert("Please select a delivery address.");
            return;
        }

        const orderDetails = {
            products: cartArray,
            address: selectedAddress,
            paymentOption,
            subtotal: total,
            tax,
            total: finalTotal,
        };

        // Connect your order API here
        console.log("Order Details:", orderDetails);
    };

    if (!products || !cartItems) return null;

    return (
        <div className="flex flex-col md:flex-row mt-12 gap-10">

            {/* CART SECTION */}
            <div className="flex-1 max-w-4xl">

                <h1 className="text-2xl md:text-3xl font-semibold mb-7">
                    Shopping Cart{" "}
                    <span className="text-sm font-medium text-indigo-500">
                        {cartCount} Items
                    </span>
                </h1>

                {/* Table Heading */}
                <div className="grid grid-cols-[2fr_1fr_1fr] text-gray-500 text-sm md:text-base font-medium pb-4 border-b border-gray-200">
                    <p>Product Details</p>
                    <p className="text-center">Subtotal</p>
                    <p className="text-center">Action</p>
                </div>

                {/* Cart Products */}
                {cartArray.length > 0 ? (
                    cartArray.map((product) => (
                        <div
                            key={product._id}
                            className="grid grid-cols-[2fr_1fr_1fr] items-center text-gray-600 text-sm md:text-base py-5 border-b border-gray-100"
                        >

                            {/* Product Details */}
                            <div className="flex items-center gap-3 md:gap-5">

                                <div
                                    onClick={() => {
                                        navigate(
                                            `/products/${product.category?.toLowerCase()}/${product._id}`
                                        );
                                        window.scrollTo(0, 0);
                                    }}
                                    className="cursor-pointer w-16 h-16 md:w-24 md:h-24 flex-shrink-0 flex items-center justify-center border border-gray-200 rounded-lg overflow-hidden"
                                >
                                    <img
                                        src={product.image?.[0]}
                                        alt={product.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>

                                <div className="min-w-0">
                                    <p className="font-semibold text-gray-800 truncate">
                                        {product.name}
                                    </p>

                                    <p className="text-xs md:text-sm text-gray-500 mt-1">
                                        Weight: {product.weight || "N/A"}
                                    </p>

                                    <div className="flex items-center gap-2 mt-2">
                                        <span className="text-xs text-gray-500">
                                            Qty:
                                        </span>

                                        <select
                                            value={product.quantity}
                                            onChange={(e) =>
                                                updateCartItem(
                                                    product._id,
                                                    Number(e.target.value)
                                                )
                                            }
                                            className="border border-gray-300 rounded px-2 py-1 text-sm outline-none bg-white"
                                        >
                                            {Array.from(
                                                {
                                                    length: Math.max(
                                                        9,
                                                        product.quantity
                                                    ),
                                                },
                                                (_, index) => (
                                                    <option
                                                        key={index + 1}
                                                        value={index + 1}
                                                    >
                                                        {index + 1}
                                                    </option>
                                                )
                                            )}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Product Subtotal */}
                            <p className="text-center font-medium text-gray-700">
                                {currencySymbol}
                                {(
                                    Number(product.offerPrice || 0) *
                                    product.quantity
                                ).toFixed(2)}
                            </p>

                            {/* Remove Product */}
                            <button
                                onClick={() =>
                                    removeFromCart(product._id)
                                }
                                className="mx-auto cursor-pointer hover:opacity-70 transition"
                                title="Remove product"
                            >
                                <img
                                    src={assets.remove_icon}
                                    alt="Remove"
                                    className="w-6 h-6"
                                />
                            </button>
                        </div>
                    ))
                ) : (
                    <div className="py-16 text-center">
                        <p className="text-gray-500 mb-4">
                            Your shopping cart is empty.
                        </p>

                        <button
                            onClick={() => {
                                navigate("/products");
                                window.scrollTo(0, 0);
                            }}
                            className="bg-indigo-500 text-white px-6 py-2 rounded hover:bg-indigo-600 transition"
                        >
                            Start Shopping
                        </button>
                    </div>
                )}

                {/* Continue Shopping */}
                {cartArray.length > 0 && (
                    <button
                        onClick={() => {
                            navigate("/products");
                            window.scrollTo(0, 0);
                        }}
                        className="group flex items-center mt-8 gap-2 text-indigo-500 font-medium cursor-pointer"
                    >
                        <img
                            src={assets.arrow_right_icon_colored}
                            alt="Arrow"
                            className="rotate-180 group-hover:-translate-x-1 transition"
                        />
                        Continue Shopping
                    </button>
                )}
            </div>

            {/* ORDER SUMMARY */}
            <div className="w-full md:max-w-[360px] h-fit bg-gray-50 p-5 md:p-6 border border-gray-200 rounded-lg">

                <h2 className="text-xl font-semibold text-gray-800">
                    Order Summary
                </h2>

                <hr className="border-gray-200 my-5" />

                {/* DELIVERY ADDRESS */}
                <div className="mb-6">

                    <p className="text-sm font-semibold uppercase text-gray-700">
                        Delivery Address
                    </p>

                    <div className="relative flex justify-between items-start mt-3 gap-3">

                        <p className="text-sm text-gray-500 leading-relaxed">
                            {selectedAddress
                                ? `${selectedAddress.street}, ${selectedAddress.city}, ${selectedAddress.state}, ${selectedAddress.country}`
                                : "No address found"}
                        </p>

                        <button
                            onClick={() =>
                                setShowAddress(!showAddress)
                            }
                            className="text-indigo-500 text-sm font-medium hover:underline cursor-pointer flex-shrink-0"
                        >
                            Change
                        </button>

                        {/* Address Dropdown */}
                        {showAddress && (
                            <div className="absolute top-10 left-0 z-20 w-full bg-white border border-gray-200 rounded-md shadow-lg">

                                {dummyAddress?.map(
                                    (addressItem, index) => (
                                        <div
                                            key={
                                                addressItem._id || index
                                            }
                                            onClick={() => {
                                                setSelectedAddress(
                                                    addressItem
                                                );
                                                setShowAddress(false);
                                            }}
                                            className="p-3 text-sm text-gray-600 hover:bg-gray-100 cursor-pointer"
                                        >
                                            {addressItem.street},{" "}
                                            {addressItem.city},{" "}
                                            {addressItem.state},{" "}
                                            {addressItem.country}
                                        </div>
                                    )
                                )}

                                <div
                                    onClick={() => {
                                        navigate("/add-address");
                                        window.scrollTo(0, 0);
                                    }}
                                    className="p-3 text-sm text-indigo-500 font-medium text-center border-t cursor-pointer hover:bg-indigo-50"
                                >
                                    + Add New Address
                                </div>
                            </div>
                        )}
                    </div>

                    {/* PAYMENT METHOD */}
                    <p className="text-sm font-semibold uppercase text-gray-700 mt-6">
                        Payment Method
                    </p>

                    <select
                        value={paymentOption}
                        onChange={(e) =>
                            setPaymentOption(e.target.value)
                        }
                        className="w-full border border-gray-300 bg-white px-3 py-3 mt-3 rounded-md outline-none text-sm"
                    >
                        <option value="COD">
                            Cash On Delivery
                        </option>

                        <option value="Online">
                            Online Payment
                        </option>
                    </select>
                </div>

                <hr className="border-gray-200" />

                {/* PRICE BREAKDOWN */}
                <div className="text-gray-600 mt-5 space-y-4">

                    <p className="flex justify-between text-sm">
                        <span>Price ({cartArray.length} products)</span>

                        <span className="font-medium text-gray-800">
                            {currencySymbol}
                            {total.toFixed(2)}
                        </span>
                    </p>

                    <p className="flex justify-between text-sm">
                        <span>Shipping Fee</span>

                        <span className="text-green-600 font-medium">
                            Free
                        </span>
                    </p>

                    <p className="flex justify-between text-sm">
                        <span>Tax (2%)</span>

                        <span className="font-medium text-gray-800">
                            {currencySymbol}
                            {tax.toFixed(2)}
                        </span>
                    </p>

                    <hr className="border-gray-200" />

                    {/* FINAL TOTAL */}
                    <div className="flex justify-between items-center">
                        <span className="text-base font-semibold text-gray-800">
                            Total Amount
                        </span>

                        <span className="text-xl font-bold text-gray-900">
                            {currencySymbol}
                            {finalTotal.toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* PLACE ORDER */}
                <button
                    onClick={placeOrder}
                    disabled={cartArray.length === 0}
                    className="w-full py-3 mt-7 cursor-pointer bg-indigo-500 text-white font-semibold rounded-md hover:bg-indigo-600 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                    {paymentOption === "COD"
                        ? "Place Order"
                        : "Proceed To Checkout"}
                </button>
            </div>
        </div>
    );
};

export default Cart;
