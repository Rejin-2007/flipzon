import React, {useEffect, useRef} from 'react'
import { useAppContext } from '../context/AppContext.jsx';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';

function Loading() {
    const { navigate, axios, fetchProducts } = useAppContext();
    const { search } = useLocation();
    const query = new URLSearchParams(search);
    const nextUrl = query.get('next');
    const sessionId = query.get('session_id');
    const fetchProductsRef = useRef(fetchProducts);

    useEffect(() => {
        fetchProductsRef.current = fetchProducts;
    }, [fetchProducts]);

    useEffect(() => {
        let active = true;
        const finishCheckout = async () => {
            if (sessionId) {
                try {
                    const { data } = await axios.post('/api/order/stripe/verify', { sessionId });
                    if (!data.success) throw new Error(data.message || 'Payment could not be verified');
                    await fetchProductsRef.current();
                    if (active) navigate(`/${nextUrl || 'my-orders'}`, { replace: true });
                } catch (error) {
                    toast.error(error.response?.data?.message || error.message || 'Payment could not be verified');
                    if (active) navigate('/cart', { replace: true });
                }
                return;
            }

            if (active && nextUrl) navigate(`/${nextUrl}`, { replace: true });
        };

        finishCheckout();
        return () => { active = false; };
    }, [axios, navigate, nextUrl, sessionId]);

  return (
    <div className='flex justify-center items-center h-screen'>
      <div className='animate-spin rounded-full h-24 w-24 border-4 border-gray-300 border-t-primary'></div>
    </div>
  )
}

export default Loading
