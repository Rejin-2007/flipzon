import React, { useEffect, useState } from "react";
import { useAppContext } from "../../context/AppContext";
import { toast } from "react-hot-toast";

function ProductList() {
  const { products, currency, axios, fetchProducts } = useAppContext();
  const [updatingProducts, setUpdatingProducts] = useState({});
  const [deletingProducts, setDeletingProducts] = useState({});
  const [quantityDrafts, setQuantityDrafts] = useState({});

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleStockChange = async (product, inStock) => {
    if (inStock && Number(product.quantity) < 1) {
      toast.error("Add stock quantity before enabling this product.");
      return;
    }
    setUpdatingProducts((current) => ({ ...current, [product._id]: true }));
    try {
      const { data } = await axios.post("/api/product/stock", {
        id: product._id,
        inStock,
      });

      if (!data.success) {
        toast.error(data.message || "Unable to update product availability");
        return;
      }

      toast.success(inStock ? "Product marked in stock" : "Product marked out of stock");
      await fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to update stock");
    } finally {
      setUpdatingProducts((current) => ({ ...current, [product._id]: false }));
    }
  };

  const handleQuantityChange = async (product) => {
    const quantity = Number(quantityDrafts[product._id]);
    if (!Number.isInteger(quantity) || quantity < 0) {
      toast.error("Stock quantity must be a whole number of zero or more.");
      return;
    }

    setUpdatingProducts((current) => ({ ...current, [product._id]: true }));
    try {
      const { data } = await axios.post("/api/product/stock", { id: product._id, quantity });
      if (!data.success) {
        toast.error(data.message || "Unable to update stock quantity");
        return;
      }
      setQuantityDrafts((current) => {
        const next = { ...current };
        delete next[product._id];
        return next;
      });
      toast.success("Stock quantity updated");
      await fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to update stock quantity");
    } finally {
      setUpdatingProducts((current) => ({ ...current, [product._id]: false }));
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    setDeletingProducts((current) => ({ ...current, [product._id]: true }));
    try {
      const { data } = await axios.delete("/api/product/delete", { data: { id: product._id } });
      if (!data.success) {
        toast.error(data.message || "Unable to delete product");
        return;
      }
      toast.success("Product deleted");
      await fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to delete product");
    } finally {
      setDeletingProducts((current) => ({ ...current, [product._id]: false }));
    }
  };

  return (
    <main className="seller-product-list no-scrollbar flex-1 h-[95vh] overflow-y-auto">
      <section className="w-full p-4 md:p-10">
        <h1 className="mb-4 text-lg font-medium text-gray-900">All Products</h1>
        <div className="w-full max-w-4xl overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[36%]" />
              <col className="w-[16%]" />
              <col className="w-[15%]" />
              <col className="w-[13%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
            </colgroup>
            <thead className="text-sm text-gray-900">
              <tr className="border-b border-gray-200">
                <th scope="col" className="px-3 py-3 font-semibold md:px-4">Product</th>
                <th scope="col" className="px-2 py-3 font-semibold md:px-4">Category</th>
                <th scope="col" className="px-2 py-3 font-semibold md:px-4">Selling Price</th>
                <th scope="col" className="px-2 py-3 font-semibold md:px-4">Stock Qty</th>
                <th scope="col" className="px-2 py-3 font-semibold md:px-4">In Stock</th>
                <th scope="col" className="px-2 py-3 font-semibold md:px-4">Action </th>
              </tr>
            </thead>
            <tbody className="text-sm text-gray-600">
              {products.map((product) => {
                const inStock = Boolean(product.inStock);
                const isUpdating = Boolean(updatingProducts[product._id]);
                const quantityValue = quantityDrafts[product._id] ?? product.quantity ?? 0;
                const quantityChanged = Number(quantityValue) !== Number(product.quantity ?? 0);

                return (
                  <tr key={product._id} className="h-[81px] border-b border-gray-200 last:border-b-0">
                    <td className="px-3 py-2 md:px-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-[61px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded border border-gray-300 bg-white">
                          {product.images?.[0] ? (
                            <img src={product.images[0]} alt={product.name} className="h-full w-full object-contain p-1" />
                          ) : (
                            <span className="text-xs text-gray-400">No image</span>
                          )}
                        </div>
                        <div className="min-w-0 truncate">
                          <span className="block truncate">{product.name}</span>
                        </div>
                      </div>
                    </td>
                    <td className="truncate px-2 py-3 md:px-4">{product.category}</td>
                    <td className="px-2 py-3 md:px-4">{currency}{product.offerPrice}</td>
                    <td className="px-2 py-3 md:px-4">
                      <div className="flex flex-col items-start gap-1">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={quantityValue}
                          onChange={(event) => setQuantityDrafts((current) => ({ ...current, [product._id]: event.target.value }))}
                          aria-label={`Stock quantity for ${product.name}`}
                          disabled={isUpdating}
                          className="w-[68px] rounded border border-gray-300 bg-white px-2 py-1 text-sm text-body outline-none focus:border-primary disabled:opacity-60"
                        />
                        {quantityChanged && (
                          <button
                            type="button"
                            onClick={() => handleQuantityChange(product)}
                            disabled={isUpdating}
                            className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
                          >
                            Save
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-3 md:px-4">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={inStock}
                        aria-label={`Mark ${product.name} ${inStock ? "out of stock" : "in stock"}`}
                        disabled={isUpdating}
                        onClick={() => handleStockChange(product, !inStock)}
                        className={`relative inline-flex h-6 w-[42px] shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${inStock ? "bg-stock" : "bg-out-stock"}`}
                      >
                        <span className={`inline-block h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform ${inStock ? "translate-x-[21px]" : "translate-x-[3px]"}`} />
                      </button>
                    </td>
                    <td className="px-2 py-3 md:px-4">
                      <button
                        type="button"
                        disabled={Boolean(deletingProducts[product._id])}
                        onClick={() => handleDelete(product)}
                        className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 md:text-sm"
                        aria-label={`Delete ${product.name}`}
                      >
                        {deletingProducts[product._id] ? "Deleting…" : "Delete"}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-gray-500">No products found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

export default ProductList;
