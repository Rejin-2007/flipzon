import { useState } from 'react'
import { useAppContext } from '../../context/AppContext'
import toast from 'react-hot-toast';

const SellerLogin = () => {
    const { setIsSeller, navigate, axios } = useAppContext();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const onSubmitHandler = async (event) => {
        event.preventDefault();
        try {
            const { data } = await axios.post(
                "/api/seller/login",
                { email, password }
            );

            if (!data.success) {
                toast.error(data.message || 'Seller login failed.');
                return;
            }

            if (!data.token) {
                toast.error('The backend deployment is missing the token-auth update. Deploy the latest backend, then try again.');
                return;
            }
            window.localStorage.setItem("sellerToken", data.token);
            setIsSeller(true);
            navigate('/seller', { replace: true });
        } catch (error) {
            toast.error(error.response?.data?.message || error.message || 'Unable to connect to the seller service.');
        }
    }

    return (
        <form onSubmit={onSubmitHandler} className='min-h-screen flex items-center text-sm text-gray-600' >
            <div className='flex flex-col gap-5 m-auto items-start p-8 py-12 min-w-80 sm:min-w-88 rounded-lg shadow-xl border border-gray-200' >
                <p className='text-2xl font-medium m-auto' ><span className='text-primary'>Seller</span> Login</p>
                <div className='w-full ' >
                    <p>Email</p>
                    <input onChange={(e) => setEmail(e.target.value)} value={email} type="email" placeholder='Email' className='border border-gray-200 rounded w-full mt-1 outline-primary ' required />
                </div>
                <div className='w-full ' >
                    <p>Password</p>
                    <input onChange={(e) => setPassword(e.target.value)} value={password} type="password" placeholder='Password' className='border border-gray-200 rounded w-full p-2 mt-1 outline-primary' required />
                </div>
            <button type="submit" className='bg-primary text-white w-full py-2 rounded-md cursor-pointer'>Login</button>
            </div>
        </form>
    )
}
export default SellerLogin
